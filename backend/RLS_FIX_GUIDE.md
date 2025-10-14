# RLS Policy Fix Guide

## Problem

Backend getting error: `new row violates row-level security policy for table "scheduled_tasks"`

This happens because:

1. Backend is using the **anon key** (public key) which respects RLS policies
2. RLS policies require `auth.uid() = user_id`, but backend doesn't have auth context
3. Backend needs either service role key OR modified policies

---

## Solution 1: Quick Fix (Use This First) ⚡

Run the `quick_fix_rls.sql` script in your Supabase SQL Editor:

### Steps:

1. Open Supabase Dashboard → Your Project
2. Go to **SQL Editor** (left sidebar)
3. Click **New Query**
4. Copy and paste contents of `quick_fix_rls.sql`
5. Click **Run**

This adds permissive policies that allow backend operations.

**Pros:**

- Works immediately
- No need to change environment variables
- No need to restart backend

**Cons:**

- Less secure (allows all operations)
- Should be improved for production

---

## Solution 2: Use Service Role Key (Recommended for Production) 🔐

The service role key bypasses RLS policies entirely.

### Steps:

#### Step 1: Get Service Role Key

1. Open Supabase Dashboard → Your Project
2. Go to **Settings** → **API**
3. Find **Service Role Key** (secret, don't expose publicly!)
4. Copy it

#### Step 2: Update .env file

```env
# Old (using anon key)
SUPABASE_KEY=your_anon_key_here

# New (add service role key)
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

#### Step 3: Update main.py

Change line 44-45 from:

```python
SUPABASE_KEY = os.environ.get("SUPABASE_KEY")
```

To:

```python
# Use service role key for backend operations (bypasses RLS)
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
```

#### Step 4: Apply better RLS policies (optional)

Run `fix_rls_policies.sql` in Supabase SQL Editor to add policies that work with both user auth AND service role.

#### Step 5: Restart backend

```cmd
cd c:\Users\dhili\Desktop\TaskZen\backend
# Stop uvicorn (Ctrl+C) then restart:
uvicorn main:app --reload
```

**Pros:**

- Most secure approach
- Backend can perform admin operations
- RLS still protects user data on frontend

**Cons:**

- Need to manage service role key securely
- Must restart backend

---

## Solution 3: Mixed Approach (Best of Both) 🎯

Use service role key for backend + keep user-level RLS policies.

### Steps:

1. Do **Solution 2** (use service role key)
2. Run `fix_rls_policies.sql` to add dual policies
3. Keep frontend using anon key

This ensures:

- Backend can perform all operations (using service role key)
- Frontend still respects user-level security (using anon key)
- Best security model for production

---

## Quick Test

After applying any solution, test the auto-schedule feature:

1. Go to TaskZen frontend
2. Click **Schedule** tab
3. Click **Auto-Schedule Tasks**
4. Should see success message!

---

## Verification Queries

Run these in Supabase SQL Editor to check policies:

```sql
-- Check existing policies
SELECT
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE tablename IN ('scheduled_tasks', 'schedule_blocks')
ORDER BY tablename, policyname;

-- Check if RLS is enabled
SELECT
    tablename,
    rowsecurity
FROM pg_tables
WHERE tablename IN ('scheduled_tasks', 'schedule_blocks');
```

---

## Recommended Path

**For immediate testing:** Use Solution 1 (quick_fix_rls.sql)  
**For production deployment:** Use Solution 3 (service role key + proper policies)

---

## Notes

- **Anon Key**: Safe to expose in frontend, respects RLS
- **Service Role Key**: NEVER expose in frontend, bypasses RLS
- **RLS Policies**: Protect data at database level
- Backend should use service role key, frontend should use anon key
