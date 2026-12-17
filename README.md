# Cerebral Dojo

Short daily training for your mind: brain games, a daily check, Spanish, French, Tagalog and Korean beginner lessons, advanced English and a daily word game.

A free, installable web app (PWA). No account, no server, no ads: progress is saved only on the device and the app works offline after the first visit.

## Run it locally

Any static file server works, for example:

```
python3 -m http.server 8080
```

Then open http://localhost:8080. (The offline service worker only runs on `https://` or `localhost`.)

## Layout

- `index.html`: the page shell (strict Content Security Policy, no third-party requests)
- `css/app.css`: styles. Sizes are in `rem`. The root is 112.5% (`Match my phone`, default) or 125% (`Larger`, `settings.text` 'm'/'l'), so the phone's own text size or zoom scales everything on top; compact layouts (`data-compact`, set by `fitUI` in app.js) keep one-screen games usable at large sizes
- `js/content.js`: word lists, sentences, drills
- `js/app.js`: the app: setup, Today / Brain / Learn / Me tabs, games, settings, install guide
- `sw.js`: service worker that keeps the app available offline. Bump `VERSION` on every release
- `manifest.webmanifest`, `icons/`: home-screen install
- `fonts/`: Atkinson Hyperlegible (SIL Open Font License, see `fonts/OFL.txt`), bundled so it works offline

## Game feel (optional)

Soft game sounds (made in the app with Web Audio, no sound files) and a short buzz on answers (Android phones only) are both off by default. Turn them on or off on the Me tab; a speaker button on game screens mutes in one tap. They only add to the mark and words, never replace them.

## Accessibility

Target: WCAG 2.2 AA. Colours are colour-blind safe, and right or wrong is always shown with a mark and words, never colour alone.

## Security and privacy

See [SECURITY.md](SECURITY.md) for how to report a problem and the contributor rules, and [privacy.html](privacy.html) for the privacy policy.
