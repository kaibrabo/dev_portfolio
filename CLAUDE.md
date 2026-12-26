# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Purpose
Four tabs, two readers. `/` (web and IT business), `/store/` and `/book/` are for clients; `/resume/` is for hiring managers. Judge changes to each page by its reader.

## Stack
Static HTML/CSS, a little vanilla JS. No package manager, no build, no tests, no linter.
Hosting: Firebase Hosting, project `portfolio-fd31e` (`firebase.json`, `.firebaserc`). GitHub Pages does not allow business or store sites (https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), so until the kainoabrabo.com DNS records point at Firebase, do not push the tabbed site to `main`: that still publishes to GitHub Pages.

## Commands
- Preview locally: `python3 -m http.server 8000` from the repo root (also the `portfolio` entry in `.claude/launch.json`), then open http://localhost:8000/ (root-relative links like `/waimea/guide/` need the repo root as server root).
- Re-export the resume PDF (with the server running), then check it is still one page. If the server is down, Chrome fails silently and leaves the old PDF in place, so confirm the file's modified time changed:
  `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --no-pdf-header-footer --virtual-time-budget=5000 --print-to-pdf=Kainoa-Brabo-Resume.pdf http://localhost:8000/resume/`
- Preview deploy (temporary address, expires in 7 days): `firebase hosting:channel:deploy preview --expires 7d`
- Live deploy: `firebase deploy --only hosting`. A push does not deploy. Firebase uploads the files on disk, committed or not, so deploy from a clean checkout.
- `ignore` in `firebase.json` keeps private and repo-only files (`tailored/`, `CLAUDE.md`) off the site. The local emulator does not apply it, so check it on a preview deploy.

## Structure
- Tab pages: `index.html` (Web/IT), `book/` (Book time), `store/`, `resume/`, in that order, plus `privacy/` and `404.html`, which have no tab. There is no templating: the left column (name, `.tabs`, socials) is repeated in each file, so change it in all six. `aria-current="page"` marks the current tab. Paths are root-relative.
- New public pages also go in `sitemap.xml`.
- `resume/index.html` is both the web resume and the PDF. One HTML source, two layouts in `assets/styles.css`:
  - Screen: dark two-column layout. Mobile-first base styles; wider layouts sit in `@media screen and (min-width: ...)` so they never apply in print.
  - Print: the `@media print` block plus `@page` turn the same HTML into a one-page Letter resume (10.5pt body, white, single column). Elements only for print use `.print-only` (the plain-text contact line).
- Print gotchas: keep `color-scheme: light` in print (else Chrome paints dark page margins), and don't use absolute positioning or `z-index` on resume content in print. Positioned boxes paint out of DOM order, which scrambles the PDF's extracted text for ATS parsers. Cards use a grid with `.card-body { display: contents }` instead.
- `Kainoa-Brabo-Resume.pdf` (linked as "view CV") is generated from the print layout with the command above. After any content change to `resume/index.html`, re-export it, or it goes stale. Then bump the `?v=N` on the "view CV" link there, since GitHub Pages lets browsers cache the PDF for 10 minutes.
- `book/`: the form (`js/book.js`) posts to a Google Apps Script web app, whose URL is the form's `action`. The script emails each request to Kai. Its source is `apps-script/booking.gs`, which is not uploaded to the site: after editing it, paste it into the project at script.google.com, then Deploy > Manage deployments > Edit > New version, which keeps the same URL. If the form's fields change, update `privacy/index.html` too.
- `js/main.js`: screen-only extras (nav highlight via `IntersectionObserver`, cursor spotlight gated on `pointer: fine` and `prefers-reduced-motion: no-preference`). The page must work without it.
- Stylesheet is cache-busted by query string (`styles.css?v=N`); bump N in all six pages when changing it.
- `waimea/`, `waqt/`: public pages for the iOS apps. Each page is self-contained (inline `<style>`, inline SVG favicon, light/dark via CSS variables on `:root` with `prefers-color-scheme` and `data-theme`). They share nothing with `assets/styles.css`.
- Root `main.js` is an unused stub.
- `tailored/` (git-ignored, never published): job-specific resumes. Each is a copy of `resume/index.html` with paths pointed at `../assets/` and `../js/`, edited for one posting, then exported the same way to `tailored/Kainoa-Brabo-Resume-<Company>.pdf` from `http://localhost:8000/tailored/<company>.html`. Keep each to one page.

## Coupling with the app repos (read before moving or renaming anything)
- `waimea/config.json` and `waqt/config.json` are read at app launch by `../../waimea/src/lib/iap.ts` and `../../waqt/src/lib/iap.ts`. Shape: `{"offer": "sub" | "off", "founderMaxBuild": <number>}`. `off` hides the paywall and unlocks Pro. Changing this file changes live app behavior.
- The apps and App Store listings hardcode these URLs: `/waimea/`, `/waimea/privacy/`, `/waimea/support/`, `/waimea/changelog/`, `/waimea/guide/`, `/waqt/`, `/waqt/privacy/`, `/waqt/support/`, `/waqt/changelog/`. Do not move them.
- `waimea/changelog/index.html` mirrors `../../waimea/CHANGELOG.md`; keep them in step. Privacy pages mirror each app's `store/privacy-policy.*`.

## Conventions
- Commit subject prefix: `portfolio:` for the root page/resume, `waimea:` / `waqt:` for app pages.
- Pages directory-per-route (`<route>/index.html`) so URLs end in `/`.
- All Waimea pages carry Open Graph tags using `https://kainoabrabo.com/waimea/og.png`; the landing, guide and changelog pages also set a canonical URL. Waqt pages have neither yet.

## Platform developer docs
- Hosting: Firebase Hosting, https://firebase.google.com/docs/hosting
- Booking email: Google Apps Script web apps, https://developers.google.com/apps-script/guides/web
- HTML/CSS/JS: MDN Web Docs, https://developer.mozilla.org/
- Hosting, custom domain, HTTPS: GitHub Pages, https://docs.github.com/en/pages
- App pages (`waimea/`, `waqt/`): App Store Review Guidelines, https://developer.apple.com/app-store/review/guidelines/ (privacy policy and support URL requirements)
