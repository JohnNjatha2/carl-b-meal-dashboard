# CARL-B MEAL Dashboard — Setup Instructions

This gets the empty shell (login, roles, 5-page navigation, database) running
on your machine in VS Code. No prior Supabase experience needed.

## 1. Install Node.js
Download and install the **LTS** version from https://nodejs.org (just click
through the installer). Confirm it worked — open a terminal and run:
```
node -v
```
You should see a version number like `v20.x.x`.

## 2. Create your Supabase project
1. Go to https://supabase.com, sign up (free tier is fine), click **New project**.
2. Give it a name (e.g. `carl-b-meal`), set a database password (save it
   somewhere), pick a region close to Kenya (e.g. Frankfurt or Cape Town).
3. Wait ~2 minutes for it to finish setting up.

## 3. Run the database schema
1. In your Supabase project, open **SQL Editor** (left sidebar) → **New query**.
2. Open `supabase/schema.sql` from this project folder, copy the whole file,
   paste it into the SQL Editor, and click **Run**.
3. You should see "Success. No rows returned." This creates all the tables,
   the 5 fixed Result Areas, and the security rules.

## 4. Get your project's API keys
1. In Supabase: **Project Settings** (gear icon) → **API**.
2. Copy the **Project URL** and the **anon public** key.

## 5. Set up the code in VS Code
1. Unzip this project folder and open it in VS Code (**File → Open Folder**).
2. Open a terminal in VS Code (**Terminal → New Terminal**).
3. Install dependencies:
   ```
   npm install
   ```
4. Create your local environment file:
   ```
   cp .env.example .env.local
   ```
   (On Windows, just copy/rename the file in File Explorer instead.)
5. Open `.env.local` and paste in your Project URL and anon key from step 4.
6. Start the app:
   ```
   npm run dev
   ```
7. Open the link it shows (usually http://localhost:5173) in your browser.

You'll land on a login screen — that's expected, you don't have a user yet.

## 6. Create your 3 test users (one per role)
1. In Supabase: **Authentication** → **Users** → **Add user** → **Create new user**.
2. Create three users, e.g.:
   - `field@test.com`
   - `meal@test.com`
   - `board@test.com`
   Set a password for each (e.g. `Password123!`), untick "auto confirm" only
   if you want to test email confirmation — for testing, leave it confirmed.
3. Every new user automatically gets a row in the `profiles` table with
   role `field_staff` by default. To change a role: go to **Table Editor**
   → `profiles`, find the user's row, and edit the `role` cell to
   `field_staff`, `project_staff`, or `board`.
4. Now log in with each account in the app and confirm:
   - The role shown next to your name in the top bar matches what you set.
   - All 5 nav destinations load (Home, Indicators, Activities, Log an
     Entry, Reports) — they're placeholders for now, that's expected.

## Troubleshooting
- **Blank page / console error about Supabase config** → you forgot step 4/5,
  or `.env.local` still has the placeholder text.
- **"relation does not exist" errors** → the schema didn't fully run; go back
  to step 3 and check the SQL Editor for a red error message.
- **Login works but nothing loads / role missing** → check the `profiles`
  table has a row for your user (Table Editor → profiles).

## What happens next
This shell only sets up navigation, login, roles, and the database — the
screens are placeholders. The next prompts build, in this order:
1. Home Dashboard (on-track view)
2. Indicators screen (live achieved-vs-target)
3. Activities screen
4. Log an Entry (mobile-first field form)
5. Reports (exportable)
