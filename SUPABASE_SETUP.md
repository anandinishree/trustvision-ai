# Connect TrustVision AI to Supabase

## 1. Create the project and configure the web app

Create or select a Supabase project. Copy its Project URL and publishable key into a root `.env.local` file:

```dotenv
VITE_API_BASE_URL=http://localhost:8000
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

Use the publishable/anon key only in the browser. Never put a Supabase secret or service-role key in a `VITE_` variable. Restart Vite after changing environment variables.

## 2. Create the tables and row-level security policies

Run `supabase/migrations/202612180001_initial_schema.sql` in the Supabase SQL Editor. It creates `profiles` and `analyses`, installs the profile-on-signup trigger, and enables owner-only row-level security. The migration inserts no example rows. Contact email is deliberately non-unique; usernames are unique.

## 3. Account identity choice

This app accepts shared contact email addresses and authenticates with unique usernames. Supabase Auth uses email as its password identity and expects unique email identities; the app therefore creates a deterministic internal sign-in address from each username. Hosted Auth must have email confirmation disabled for these internal addresses because they cannot receive mail. The contact email is stored as profile data and is not verified or used for password recovery. This is suitable for local academic evaluation only until a real username recovery/verification flow is added. Do not use it for sensitive production accounts.

To configure local/hosted Auth, enable sign-ups and disable email confirmation under Supabase Authentication settings. Standard Supabase guidance recommends confirming real email identities; this project’s shared-contact-email choice means that confirmation and email recovery are unavailable with the current username flow.

## 4. Saved analysis data

After a backend analysis completes, the browser writes its record to `public.analyses` with the signed-in user's ID. RLS limits listing, reading, updating and deleting rows to that user. Existing browser-local sample records are cleared on app load; no sample rows are inserted into Supabase. Raw media remains on the FastAPI server's configured upload directory and is not copied to Supabase Storage by this phase.

## 5. Current requirements

- A Supabase project URL and publishable key must be entered in `.env.local`.
- The SQL migration must be applied.
- Supabase Auth email confirmation must be disabled for the internal username identities.
- FastAPI must be reachable at the configured `VITE_API_BASE_URL` for image analysis.
