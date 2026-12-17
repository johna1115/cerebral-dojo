# Security

Cerebral Dojo is a static web app with no server, no accounts and no third-party code. Progress is stored only on the user's device.

## Reporting a problem
Please email cerebraldojo.feedback@gmail.com with "Security" in the subject. Don't post details publicly first. We aim to reply within 7 days.

## Rules for contributors
- No secrets, keys or personal details in the repo (it is public). The app's feedback mailto address lives only in `CONFIG.feedbackEmail` (the same business address also appears in this file and privacy.html). Never use a personal address.
- No third-party scripts, fonts, analytics or network calls. CSP (`index.html` and `_headers`) must stay `default-src 'self'`.
- Escape every user-controlled string with `esc()` before it goes into `innerHTML`. Clean every restored backup field through `cleanMe` / `cleanProgress`.
- Bump `VERSION` in `sw.js` with `APP_VERSION` on every release.
- Commit with the project noreply identity, never a personal address. Turn on GitHub "keep my email private".
- Production branch is `main`; it should be protected (no force-push, review before merge).

## Security review checklist (per sprint)
1. Dependency and network audit: grep for `http`, `fetch`, `XMLHttpRequest`, `<script src`.
2. Injection: every `innerHTML` with user data uses `esc()`; hash routes validated.
3. Backup restore: oversized, malformed, wrong-schema and hostile-string files are rejected or cleaned.
4. Headers live: check securityheaders.com style output on the deployed address.
5. Service worker: cache scope, version bump, no caching of non-GET or cross-origin.
6. Privacy text still matches what the app really does (store forms depend on it).
7. Repo hygiene: no secrets, no personal emails, 2FA on GitHub and Cloudflare.

## Hosting notes
- Cloudflare Workers build: set the Build command to `echo ok` (the app has no build step; an empty box kept an old value). Deploy command `npx wrangler deploy`; preview command `npx wrangler versions upload`.
- Official address is set in `CONFIG.officialAddress` in `js/app.js`.
