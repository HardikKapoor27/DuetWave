# Duetwave
A shared listening room. Static site: no build step, no build step. Accounts need a free Supabase project.

## Deploy
- Vercel: run `npx vercel --prod` in this folder, or push it to GitHub and import it (framework: Other).
- Netlify: drag this folder onto https://app.netlify.com/drop
- Local test: `python3 -m http.server 8000`, then open http://localhost:8000

## Check after deploying
Open the site in two browsers, join the same room, add a YouTube link, then try pause, seek and chat.

## Limits
- Rooms use PeerJS's public server (peer to peer). Strict networks may block it.
- Only YouTube and YouTube Music video links play in sync. Other services are shared as links.
- History and Wrapped save only for signed-in users; songs and minutes need the host signed in.
- Signed-in users who know a room code (and password, if set) can read its history.
- Voice chat has no dedicated TURN server, so some networks will block it.
- Lyrics open on Genius; showing them in the app needs a licensed provider.

## Accounts and saved history
1. Create a project at https://supabase.com
2. Run `supabase.sql` in its SQL Editor.
3. Put the project URL and anon key in `config.js`, then redeploy.

## MP4 video
Paste a direct https link ending in .mp4 or .webm (a file you have the right to share). YouTube links play as video in the app but are not downloaded.
