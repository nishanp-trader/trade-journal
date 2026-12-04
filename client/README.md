# Trade Journal

Next.js App Router project migrated from the original Vite app.

## Project layout

- `src/app`: route entry points and route layouts.
- `src/components`: landing, auth, and dashboard UI.
- `src/lib`: shared TypeScript business logic, storage, and Supabase access.
- `src/styles`: dashboard compatibility styles while its Tailwind migration is in progress.
- `public`: static assets.

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`, then run `bun run dev` from this directory.
