# ProxyJake

ProxyJake is a laptop-style web workspace with an app launcher and an in-page browser workspace.

## Current status — preview 0.1
- Responsive dark desktop dashboard
- Searchable app launcher and favorites
- Browser chrome (tabs, address bar, navigation shell)
- Clear messaging when a site cannot be embedded
- No external browsing proxy is active yet

## Architecture direction
The browser execution layer must run in an isolated, disposable remote browser session. The Chromebook should receive only a controlled visual/input stream; it must not receive remote browser credentials, server secrets, or direct access to other users' sessions.

**Important platform limitation:** a normal webpage cannot force arbitrary third-party sites into an iframe. Some providers disallow framing, and their authentication, CAPTCHA, DRM, anti-bot, or device-integrity checks must remain intact. ProxyJake will not spoof users, bypass school controls, defeat CAPTCHA, or strip provider security headers. Where embedding is disallowed, use an approved provider integration or clearly explain that the site must open in its supported browser.

## Development
```bash
npm install
npm run dev
npm run build
```

## Next backend milestones
1. Confirm the dedicated Supabase project and environment.
2. Add authenticated session metadata and strict ownership/RLS.
3. Add a short-lived session broker that never exposes service-role secrets.
4. Deploy the isolated browser worker separately from Supabase (Supabase Edge Functions are not long-running Chromium hosts).
5. Add a WebRTC/remote-display client and enforce per-user session isolation, resource limits, timeouts, and cleanup.
6. Verify security policies and run end-to-end tests before enabling live browsing.


## Supabase setup (preview 0.2)
Create a local `.env` file (never commit it) using `.env.example`:
```bash
npm install
npm run dev
```
Set `VITE_SUPABASE_URL` to the ProxyJake project URL and `VITE_SUPABASE_ANON_KEY` to its **publishable/anon** key. These are browser-safe public configuration values; never put a service-role key in the frontend.

The app now supports Supabase email/password accounts and per-user browsing-history records. Row Level Security scopes history and session metadata to the signed-in user. Configure email confirmation and password/security policies in Supabase Auth before inviting other users.

**Persistent third-party logins are not active yet.** Keeping a Snapchat/Google/Spotify login between visits requires a persistent, encrypted browser profile on the separate isolated browser worker. The worker must store each user's cookies and local storage in a separate protected profile, never in the frontend or ordinary history table. Do not promise that third-party sign-ins survive until that worker is deployed and tested.

Browsing history currently records navigations initiated through the ProxyJake interface. It does not record every click or redirect inside a live remote browser until the browser worker sends authenticated navigation events.
