<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1u2bCIn1JfWjwvGUANKFQc1rPoOmDwUOf

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local` to your project URL and public client key.
3. Run the app:
   `npm run dev`

## Supabase setup

For an empty project, run `supabase_schema.sql` once. For an existing installation of the original schema, back up the database and apply `supabase/migrations/20261224000000_harden_access.sql` once. The fresh schema already includes that migration. The migration requires at most one connection per unordered user pair. A duplicate pair aborts the transaction so its conversation history can be reconciled first.

After the intended staff member signs up, copy their UUID from Supabase Authentication and assign the role in the SQL editor.

```sql
insert into public.admin_users (user_id, role)
values ('<UUID from Authentication>', 'admin');
```

The staff login also accepts accounts assigned the `moderator` role. The dashboard directory of moderators is separate from these access grants.
