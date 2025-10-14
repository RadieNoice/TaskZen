"""
ICS Calendar Import Module for TaskZen

This module handles importing and parsing .ics (iCalendar) files,
converting calendar events into TaskZen schedule blocks.

Supports:
- Google Calendar exports
- Outlook Calendar exports
- Apple Calendar exports
- Any standard iCalendar format
"""

from icalendar import Calendar, Event
from datetime import datetime, date, timedelta
from typing import List, Dict, Optional, Tuple
import logging
from dateutil import rrule
from dateutil.rrule import rrulestr
import pytz

logger = logging.getLogger(__name__)


class ICSParser:
    """Parse and convert ICS calendar files to TaskZen schedule blocks"""
    
    # Map common calendar event categories to TaskZen block types
    CATEGORY_MAPPING = {
        'class': 'class',
        'lecture': 'class',
        'course': 'class',
        'meeting': 'meeting',
        'conference': 'meeting',
        'appointment': 'fixed',
        'personal': 'personal',
        'workout': 'personal',
        'gym': 'personal',
        'exercise': 'personal',
        'break': 'break',
        'lunch': 'break',
        'dinner': 'break',
        'breakfast': 'break',
    }
    
    def __init__(self):
        self.parsed_events = []
        self.errors = []
    
    def parse_ics_file(self, file_content: bytes) -> List[Dict]:
        """
        Parse ICS file content and extract events.
        
        Args:
            file_content: Raw bytes from uploaded .ics file
            
        Returns:
            List of parsed event dictionaries
        """
        try:
            cal = Calendar.from_ical(file_content)
            events = []
            
            for component in cal.walk():
                if component.name == "VEVENT":
                    event = self._parse_event(component)
                    if event:
                        events.append(event)
            
            self.parsed_events = events
            logger.info(f"Successfully parsed {len(events)} events from ICS file")
            return events
            
        except Exception as e:
            error_msg = f"Error parsing ICS file: {str(e)}"
            logger.error(error_msg)
            self.errors.append(error_msg)
            return []
    
    def _parse_event(self, event: Event) -> Optional[Dict]:
        """
        Parse a single calendar event into a dictionary.
        
        Args:
            event: iCalendar Event component
            
        Returns:
            Dictionary with event details or None if parsing fails
        """
        try:
            # Extract basic fields
            summary = str(event.get('summary', 'Untitled Event'))
            description = str(event.get('description', ''))
            
            # Get start and end times
            dtstart = event.get('dtstart')
            dtend = event.get('dtend')
            
            if not dtstart:
                logger.warning(f"Event '{summary}' has no start time, skipping")
                return None
            
            # Handle datetime vs date
            start_dt = dtstart.dt
            end_dt = dtend.dt if dtend else None
            
            # Convert to datetime if it's just a date
            if isinstance(start_dt, date) and not isinstance(start_dt, datetime):
                start_dt = datetime.combine(start_dt, datetime.min.time())
            
            if end_dt and isinstance(end_dt, date) and not isinstance(end_dt, datetime):
                end_dt = datetime.combine(end_dt, datetime.min.time())
            
            # If no end time, assume 1 hour duration
            if not end_dt:
                end_dt = start_dt + timedelta(hours=1)
            
            # Check for recurring events
            rrule_str = event.get('rrule')
            recurrence = self._parse_recurrence(rrule_str, start_dt) if rrule_str else None
            
            # Determine block type from categories or summary
            categories = event.get('categories', [])
            if categories:
                categories = [str(cat).lower() for cat in categories]
            else:
                categories = []
            
            block_type = self._determine_block_type(summary, categories, description)
            
            # Extract location
            location = str(event.get('location', ''))
            
            return {
                'summary': summary,
                'description': description,
                'start_datetime': start_dt,
                'end_datetime': end_dt,
                'start_time': start_dt.strftime('%H:%M'),
                'end_time': end_dt.strftime('%H:%M'),
                'block_type': block_type,
                'location': location,
                'categories': categories,
                'recurrence': recurrence,
                'all_day': isinstance(dtstart.dt, date) and not isinstance(dtstart.dt, datetime),
                'original_event': {
                    'uid': str(event.get('uid', '')),
                    'created': event.get('created'),
                    'last_modified': event.get('last-modified'),
                }
            }
            
        except Exception as e:
            logger.warning(f"Failed to parse event: {str(e)}")
            self.errors.append(f"Event parsing error: {str(e)}")
            return None
    
    def _parse_recurrence(self, rrule_obj, start_dt: datetime) -> Optional[Dict]:
        """
        Parse recurrence rule from event.
        
        Args:
            rrule_obj: RRULE component from event
            start_dt: Start datetime of event
            
        Returns:
            Dictionary with recurrence details
        """
        try:
            # Convert rrule object to string if needed
            if hasattr(rrule_obj, 'to_ical'):
                rrule_str = rrule_obj.to_ical().decode('utf-8')
            else:
                rrule_str = str(rrule_obj)
            
            # Parse the RRULE
            rule = rrulestr(rrule_str, dtstart=start_dt)
            
            # Extract frequency
            freq_map = {
                rrule.DAILY: 'daily',
                rrule.WEEKLY: 'weekly',
                rrule.MONTHLY: 'monthly',
                rrule.YEARLY: 'yearly',
            }
            
            frequency = freq_map.get(rule._freq, 'unknown')
            
            # Extract days of week for weekly recurrence
            days_of_week = []
            if rule._freq == rrule.WEEKLY and rule._byweekday:
                day_map = {
                    0: 'monday',
                    1: 'tuesday',
                    2: 'wednesday',
                    3: 'thursday',
                    4: 'friday',
                    5: 'saturday',
                    6: 'sunday',
                }
                days_of_week = [day_map.get(day, '') for day in rule._byweekday if day in day_map]
            
            return {
                'frequency': frequency,
                'days_of_week': days_of_week,
                'interval': rule._interval if hasattr(rule, '_interval') else 1,
                'count': rule._count if hasattr(rule, '_count') else None,
                'until': rule._until if hasattr(rule, '_until') else None,
                'rrule_string': rrule_str,
            }
            
        except Exception as e:
            logger.warning(f"Failed to parse recurrence: {str(e)}")
            return None
    
    def _determine_block_type(
        self, 
        summary: str, 
        categories: List[str], 
        description: str
    ) -> str:
        """
        Determine the TaskZen block type from event details.
        
        Args:
            summary: Event title
            categories: List of event categories
            description: Event description
            
        Returns:
            Block type string (class, meeting, break, personal, fixed)
        """
        # Combine all text for keyword matching
        combined_text = f"{summary} {description} {' '.join(categories)}".lower()
        
        # Check categories first
        for category in categories:
            if category in self.CATEGORY_MAPPING:
                return self.CATEGORY_MAPPING[category]
        
        # Check keywords in text
        for keyword, block_type in self.CATEGORY_MAPPING.items():
            if keyword in combined_text:
                return block_type
        
        # Default to 'fixed' for unclassified events
        return 'fixed'
    
    def convert_to_schedule_blocks(
        self, 
        events: List[Dict], 
        user_id: str,
        date_range: Optional[Tuple[date, date]] = None,
        skip_all_day: bool = True
    ) -> List[Dict]:
        """
        Convert parsed events to TaskZen schedule blocks format.
        
        Args:
            events: List of parsed event dictionaries
            user_id: User ID to assign blocks to
            date_range: Optional (start_date, end_date) tuple to filter events
            skip_all_day: Whether to skip all-day events (default True)
            
        Returns:
            List of schedule block dictionaries ready for database insertion
        """
        schedule_blocks = []
        
        for event in events:
            # Skip all-day events if requested
            if skip_all_day and event.get('all_day'):
                logger.info(f"Skipping all-day event: {event['summary']}")
                continue
            
            # Handle recurring events
            if event.get('recurrence'):
                blocks = self._expand_recurring_event(event, user_id, date_range)
                schedule_blocks.extend(blocks)
            else:
                # Single event
                block = self._create_schedule_block(event, user_id)
                if block:
                    schedule_blocks.append(block)
        
        logger.info(f"Converted {len(schedule_blocks)} schedule blocks from {len(events)} events")
        return schedule_blocks
    
    def _expand_recurring_event(
        self, 
        event: Dict, 
        user_id: str,
        date_range: Optional[Tuple[date, date]]
    ) -> List[Dict]:
        """
        Expand a recurring event into multiple schedule blocks.
        
        For weekly recurring events, creates one block per day of week.
        For other patterns, creates appropriate blocks.
        """
        blocks = []
        recurrence = event['recurrence']
        
        if recurrence['frequency'] == 'weekly' and recurrence['days_of_week']:
            # Create one block for each day of week
            for day in recurrence['days_of_week']:
                block = {
                    'user_id': user_id,
                    'title': event['summary'],
                    'start_time': event['start_time'],
                    'end_time': event['end_time'],
                    'block_type': event['block_type'],
                    'day_of_week': day,
                    'description': self._format_description(event),
                    'recurring': True,
                }
                blocks.append(block)
        
        elif recurrence['frequency'] == 'daily':
            # Daily recurring - use 'daily' as day_of_week
            block = {
                'user_id': user_id,
                'title': event['summary'],
                'start_time': event['start_time'],
                'end_time': event['end_time'],
                'block_type': event['block_type'],
                'day_of_week': 'daily',
                'description': self._format_description(event),
                'recurring': True,
            }
            blocks.append(block)
        
        else:
            # Other recurrence patterns - treat as recurring with 'daily'
            # User can modify after import
            block = {
                'user_id': user_id,
                'title': event['summary'],
                'start_time': event['start_time'],
                'end_time': event['end_time'],
                'block_type': event['block_type'],
                'day_of_week': 'daily',
                'description': self._format_description(event) + f"\n[Recurrence: {recurrence['frequency']}]",
                'recurring': True,
            }
            blocks.append(block)
        
        return blocks
    
    def _create_schedule_block(self, event: Dict, user_id: str) -> Optional[Dict]:
        """Create a single schedule block from an event."""
        try:
            # Determine day of week from event date
            start_dt = event['start_datetime']
            day_of_week = start_dt.strftime('%A').lower()
            
            return {
                'user_id': user_id,
                'title': event['summary'],
                'start_time': event['start_time'],
                'end_time': event['end_time'],
                'block_type': event['block_type'],
                'day_of_week': day_of_week,
                'description': self._format_description(event),
                'recurring': False,  # Single event, not recurring
            }
        except Exception as e:
            logger.warning(f"Failed to create schedule block: {str(e)}")
            return None
    
    def _format_description(self, event: Dict) -> str:
        """Format event description with additional details."""
        parts = []
        
        if event['description']:
            parts.append(event['description'])
        
        if event['location']:
            parts.append(f"Location: {event['location']}")
        
        if event['categories']:
            parts.append(f"Categories: {', '.join(event['categories'])}")
        
        return '\n'.join(parts)
    
    def get_import_summary(self, schedule_blocks: List[Dict]) -> Dict:
        """
        Generate a summary of the import operation.
        
        Returns:
            Dictionary with import statistics
        """
        block_types = {}
        days_of_week = {}
        recurring_count = 0
        
        for block in schedule_blocks:
            # Count by type
            block_type = block['block_type']
            block_types[block_type] = block_types.get(block_type, 0) + 1
            
            # Count by day
            day = block['day_of_week']
            days_of_week[day] = days_of_week.get(day, 0) + 1
            
            # Count recurring
            if block.get('recurring'):
                recurring_count += 1
        
        return {
            'total_blocks': len(schedule_blocks),
            'recurring_blocks': recurring_count,
            'single_blocks': len(schedule_blocks) - recurring_count,
            'by_type': block_types,
            'by_day': days_of_week,
            'errors': self.errors,
            'error_count': len(self.errors),
        }


def validate_ics_file(file_content: bytes) -> Tuple[bool, str]:
    """
    Validate if the uploaded file is a valid ICS file.
    
    Args:
        file_content: Raw file bytes
        
    Returns:
        Tuple of (is_valid, error_message)
    """
    try:
        # Try to parse as calendar
        cal = Calendar.from_ical(file_content)
        
        # Check if it has any events
        has_events = any(component.name == "VEVENT" for component in cal.walk())
        
        if not has_events:
            return False, "No calendar events found in file"
        
        return True, ""
        
    except Exception as e:
        return False, f"Invalid ICS file: {str(e)}"


def merge_schedule_blocks(
    existing_blocks: List[Dict],
    new_blocks: List[Dict],
    strategy: str = 'skip_duplicates'
) -> Tuple[List[Dict], int]:
    """
    Merge new imported blocks with existing schedule blocks.
    
    Args:
        existing_blocks: Current schedule blocks from database
        new_blocks: New blocks from ICS import
        strategy: Merge strategy - 'skip_duplicates', 'replace', or 'merge_all'
        
    Returns:
        Tuple of (blocks_to_insert, duplicates_skipped)
    """
    if strategy == 'merge_all':
        # Insert all new blocks regardless of duplicates
        return new_blocks, 0
    
    # Build set of existing block signatures for duplicate detection
    existing_signatures = set()
    for block in existing_blocks:
        signature = (
            block.get('title', '').lower(),
            block.get('start_time'),
            block.get('end_time'),
            block.get('day_of_week'),
        )
        existing_signatures.add(signature)
    
    blocks_to_insert = []
    duplicates_skipped = 0
    
    for new_block in new_blocks:
        signature = (
            new_block['title'].lower(),
            new_block['start_time'],
            new_block['end_time'],
            new_block['day_of_week'],
        )
        
        if strategy == 'skip_duplicates':
            if signature not in existing_signatures:
                blocks_to_insert.append(new_block)
            else:
                duplicates_skipped += 1
        
        elif strategy == 'replace':
            # Always add (backend will handle replacement)
            blocks_to_insert.append(new_block)
    
    return blocks_to_insert, duplicates_skipped
