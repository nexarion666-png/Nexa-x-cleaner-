# Nexa X Cleaner

Private, single-account X post cleanup dashboard built with Next.js, TypeScript and Supabase.

## Setup
1. Create a Supabase project and run `supabase/schema.sql` in SQL Editor.
2. Copy `.env.example` to `.env.local`.
3. Configure X OAuth 2.0 with Read and Write permissions and scopes `tweet.read tweet.write users.read offline.access`.
4. Set all environment variables, including `OWNER_X_USER_ID` (your numeric X user ID, so only your account can authenticate). Generate `TOKEN_ENCRYPTION_KEY` with `openssl rand -hex 32`.
5. Run `npm install && npm run dev`.
6. Register callback `https://YOUR-DOMAIN/api/x/callback` in the X Developer Portal.
7. Deploy to Vercel and configure the same environment variables.

## Usage
Connect X, scan accessible timeline posts, download your official X archive, extract `tweets.js`, import it, review the queue and explicitly confirm deletion.

## Coverage note
The timeline endpoint does not guarantee a complete lifetime archive. Import the official X archive for broader historical coverage. The app does not claim an API scan found every post.

## Security
Never commit secrets. The Supabase service-role key is server-only. OAuth tokens are encrypted using AES-256-GCM. This is a personal single-operator app, not a multi-user service.

## Operations
Deletion uses X's official API one post at a time. Keep the dashboard open during a run. Large jobs may need to be resumed after rate limits or hosting execution limits. Test with a small queue before bulk deletion.