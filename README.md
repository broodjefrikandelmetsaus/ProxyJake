# ProxyJake

ProxyJake is a laptop-style web workspace with a searchable app launcher, personal account, history, favorites, and an isolated temporary Chromium browser.

## Current implementation

- Supabase email/password accounts.
- Per-account browsing history and favorites, protected by Supabase Row Level Security.
- A disposable Chromium browser running inside the user's own GitHub Codespace.
- The browser is displayed inside ProxyJake through noVNC; the session broker verifies the Supabase access token before starting, navigating, or stopping the browser.
- Website cookies and local storage exist only in the temporary Chromium profile at `/tmp/proxyjake-session`. The profile is deleted when the user stops the browser or closes the ProxyJake page (best-effort page lifecycle cleanup).
- The browser worker does not persist third-party website logins between separate ProxyJake sessions. Sign in again in a new session.
- The browser session is single-user per Codespace. A second account cannot take over an active session.

## Run it with the free GitHub Codespaces allowance

1. Open the repository on GitHub: https://github.com/broodjefrikandelmetsaus/ProxyJake
2. Switch to the `codespaces-temporary-browser` branch.
3. Choose **Code → Codespaces → Create codespace on codespaces-temporary-browser**.
4. Wait for the devcontainer setup to finish. It installs Chromium, Xvfb, x11vnc, and noVNC.
5. In the Codespaces terminal, run:
   ```bash
   npm run dev
   ```
6. Open the forwarded **5173** port. Sign in to ProxyJake and choose **Start tijdelijke browser**.

The Codespace port is configured as **private**. Do not change it to public. The browser-control broker listens only on localhost and is reached through the Vite proxy. Do not share the Codespace URL or viewer link.\n\nIn Supabase Dashboard → Authentication → URL Configuration, add `https://*.app.github.dev/**` to the allowed Redirect URLs so email-confirmation links can return to the Codespace. Keep the existing Site URL unchanged.

### €0 usage guardrails

- Use a **2-core** Codespace. GitHub Free personal accounts currently include 120 core-hours and 15 GB-month storage per billing cycle. A 2-core Codespace uses 2 core-hours per actual active hour. Four hours per week is roughly 32–36 core-hours in a typical month, before any additional development time.
- GitHub documents that Codespaces usage is blocked after the free allowance is exhausted if no valid payment method is on file. Do not add a payment method or enable spending.
- Check **GitHub → Settings → Billing and licensing → Usage** occasionally. Stop the Codespace when you finish; stopping it saves compute usage.
- Codespaces has a default 30-minute idle timeout. It is a development environment, not guaranteed always-on production hosting. A stopped Codespace must be resumed manually.
- Do not create prebuilds or choose a larger machine. If GitHub shows any paid usage or asks for a payment method, stop and do not continue.

## Local development

Requires Node.js 22+, Chromium system dependencies, and the same X11/noVNC packages:

```bash
npm install
npx playwright install --with-deps chromium
npm run dev
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the Codespace environment if the configured Supabase project changes. Never put a Supabase service-role key in the frontend or Codespace environment.

## Security and limitations

- The browser session is temporary and isolated to one Codespace. It is not a multi-tenant production browser service.
- The session broker validates the Supabase access token and binds the live session to the first authenticated user who starts it. The noVNC viewer URL contains a random, short-lived bearer token; treat it as private.
- Browser ports must remain private. The broker and VNC service bind to localhost; VNC has no password because it is not directly exposed.
- Closing a browser tab triggers best-effort cleanup. If the device loses power or the network disappears before cleanup, the Codespace process may remain until the Codespace stops or is shut down. Stop the browser explicitly when finished.
- This is an experimental Codespaces setup, not a hardened public service. Do not use it for banking, sensitive accounts, or confidential data.
- Third-party websites can block remote browsers, embedded viewing, or sign-ins. ProxyJake does not bypass school controls, CAPTCHAs, DRM, anti-bot checks, device-integrity checks, or site security headers.
- Browsing history records URLs opened through the ProxyJake address bar or app launcher. It does not yet capture every click and redirect inside third-party pages.
