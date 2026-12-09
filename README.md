# ApplyFlow

ApplyFlow is a job application tracker for organizing opportunities, tracking progress, and managing resume files.

## Features

- Supabase authentication for sign up, sign in, password recovery, and sign out.
- Private application records with create, edit, delete, search, filtering, and status updates.
- Kanban board with drag and drop status changes.
- Dashboard statistics, application activity, status distribution, and upcoming interviews.
- Private PDF resume storage with upload, listing, signed view and download links, and deletion.

Application data is protected by Supabase Row Level Security. Resume files use the private `resumes` Storage bucket and are accessed through short-lived signed URLs.

## Requirements

- Node.js supported by the installed Next.js version.
- A Supabase project with the applications table and private `resumes` bucket configured.
- Supabase public project URL and publishable/anonymous key.

Add these variables to `.env.local` in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Keep `.env.local` private and do not commit credentials.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use `npm run build` to create a production build and `npm start` to serve it.
