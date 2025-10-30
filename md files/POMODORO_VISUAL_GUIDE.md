# Pomodoro Section - Before & After Comparison

## BEFORE: Static Quick Stats Panel

### Layout

```
┌─────────────────────────┬─────────────────────────┐
│   POMODORO TIMER        │    QUICK STATS          │
│                         │                         │
│   ┌───────────┐         │   ┌─────┬─────┐        │
│   │  25:00    │         │   │ 12  │  8  │        │
│   │ Focus Time│         │   │Total│Done │        │
│   └───────────┘         │   ├─────┼─────┤        │
│                         │   │  3  │ 67% │        │
│   [Start] [Reset]       │   │Prog │Comp │        │
│                         │   └─────┴─────┘        │
│   Today's Focus: 50 min │                         │
└─────────────────────────┴─────────────────────────┘
```

### Issues:

- ❌ Quick Stats duplicated information from top of dashboard
- ❌ No context about which task is being worked on
- ❌ No live countdown visible during active session
- ❌ User must look at Pomodoro clock to see time remaining
- ❌ Wasted space that could show actionable information

---

## AFTER: Live Task Detail Panel

### Layout

```
┌─────────────────────────┬─────────────────────────┐
│   POMODORO TIMER        │   CURRENT TASK  [Active]│
│                         │                         │
│   ┌───────────┐         │   Review Code PR #123   │
│   │  24:45    │         │   Fix authentication    │
│   │ Focus Time│         │   bugs in login flow    │
│   └───────────┘         │                         │
│                         │   🔴 Critical Priority  │
│   [Pause] [Reset]       │                         │
│                         │   ┌─────────────────┐   │
│   🏆 2                  │   │ TIME REMAINING  │   │
│   Today's Focus: 50 min │   │    24:45        │   │
│                         │   │ ████████░░░     │   │
│                         │   └─────────────────┘   │
│                         │                         │
│                         │   ⏱️ Duration: 30 min  │
│                         │   #bug #urgent #auth    │
└─────────────────────────┴─────────────────────────┘
```

### Improvements:

- ✅ Shows task title and description for context
- ✅ Displays priority level with color coding
- ✅ Live countdown timer (large, readable format)
- ✅ Animated progress bar showing session progress
- ✅ Task tags for quick identification
- ✅ "Active" status badge with pulse animation
- ✅ Motivational messages during focus session
- ✅ Empty state when no task selected

---

## Interactive Elements

### When Timer is NOT Active:

```
┌────────────────────────────────┐
│   CURRENT TASK                 │
├────────────────────────────────┤
│   Finish Dashboard Redesign    │
│   Update the task board layout │
│   with new card design         │
│                                │
│   🟡 Medium Priority           │
│                                │
│   ⏱️ Duration: 45 min          │
│   #design #ui #frontend        │
│                                │
│   ┌──────────────────────────┐ │
│   │ 💪 Ready to tackle this  │ │
│   │    task? Hit Start!      │ │
│   └──────────────────────────┘ │
└────────────────────────────────┘
```

### When Timer IS Active:

```
┌────────────────────────────────┐
│   CURRENT TASK      [Active]🟣 │
├────────────────────────────────┤
│   Finish Dashboard Redesign    │
│   Update the task board layout │
│   with new card design         │
│                                │
│   🟡 Medium Priority           │
│                                │
│   ┌──────────────────────────┐ │
│   │   TIME REMAINING         │ │
│   │                          │ │
│   │      42:17               │ │ <- Large, bold
│   │                          │ │
│   │   ████████████░░░        │ │ <- Progress bar
│   │                          │ │
│   │   Stay focused! You're   │ │
│   │   doing great! 🎯        │ │
│   └──────────────────────────┘ │
│                                │
│   ⏱️ Duration: 45 min          │
│   #design #ui #frontend        │
└────────────────────────────────┘
```

### When NO Task is Selected:

```
┌────────────────────────────────┐
│   CURRENT TASK                 │
├────────────────────────────────┤
│                                │
│        ┌─────┐                 │
│        │ 🏷️  │                 │
│        └─────┘                 │
│                                │
│   No Task Selected             │
│                                │
│   Select a task from your      │
│   task board to start a        │
│   focused Pomodoro session     │
│                                │
└────────────────────────────────┘
```

---

## Color Scheme & Styling

### Task Detail Panel:

- **Background**: Gradient from indigo-50 to purple-50
- **Border**: 2px indigo-200
- **Shadow**: Large shadow (shadow-lg)

### Countdown Timer Box (when active):

- **Background**: White
- **Border**: 2px purple-300
- **Time Display**: 5xl purple-600 font (48px)
- **Progress Bar**: Gradient purple-500 to pink-500

### Priority Badges:

- **Very Low** (1): Gray background, gray text
- **Low** (2): Blue background, blue text
- **Medium** (3): Yellow background, yellow text
- **High** (4): Orange background, orange text
- **Critical** (5): Red background, red text

### Active Badge:

- **Background**: Purple-600
- **Text**: White
- **Animation**: Pulse effect (animated-pulse)

### Tag Badges:

- **Background**: Indigo-100
- **Text**: Indigo-700
- **Font**: Small, medium weight

---

## Animation Details

### Active Status Badge:

```css
/* Pulse animation - built-in Tailwind */
@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}
```

### Progress Bar:

```css
/* Smooth width transition */
transition: width 1000ms linear;
/* Updates every second as timeLeft decreases */
```

### Countdown Display:

- Updates every second
- Font: Monospace for consistent digit width
- Format: MM:SS with leading zeros (e.g., 04:05, 23:59)

---

## Technical Implementation

### Data Flow:

```
Dashboard (Parent)
    │
    ├─> pomodoroState = { timeLeft, isActive, focusDuration }
    │
    ├─> PomodoroTimer (Child)
    │   │
    │   └─> onStateChange() -> Updates pomodoroState in Dashboard
    │
    └─> TaskDetailPanel (Child)
        │
        └─> Receives pomodoroState & selectedTask as props
            Displays live countdown using timeLeft
```

### Props Passed:

**To PomodoroTimer:**

- `taskId`: ID of selected task
- `taskTitle`: Task title for notification
- `taskDescription`: Full task description
- `taskPriority`: Priority level (1-5)
- `taskTags`: Array of tag strings
- `onComplete`: Callback when session completes
- `onStateChange`: Callback for state updates

**To TaskDetailPanel:**

- `task`: Full selected task object
- `timeLeft`: Seconds remaining in session
- `isActive`: Boolean if timer is running
- `focusDuration`: Length of focus session in minutes
- `formatTime`: Utility function to format seconds

---

## Responsive Behavior

### Desktop (lg breakpoint and above):

```
┌────────────────────────────────────────────────┐
│  [Pomodoro Timer]  │  [Task Detail Panel]      │
│  50% width         │  50% width                │
└────────────────────────────────────────────────┘
```

### Mobile/Tablet:

```
┌────────────────────────────────┐
│  [Pomodoro Timer]              │
│  Full width                    │
├────────────────────────────────┤
│  [Task Detail Panel]           │
│  Full width                    │
└────────────────────────────────┘
```

Grid class: `grid-cols-1 lg:grid-cols-2`
