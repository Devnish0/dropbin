# Dropbin mobile plan (static export + Capacitor)

Status: in progress

## Goal

Ship a native Android app for Dropbin while keeping the existing hosted Next.js app at
`https://dropbin.vercel.app` serverful. The mobile app bundles its UI with
`next build` (`output: "export"`) and talks to the hosted API, PostgreSQL, and R2.

## Architecture

- **Web build:** normal `next build` on Vercel. Keeps `/[code]`, API routes, cookies, R2.
- **Mobile build:** `CAP_BUILD=1 next build` -> `out/` -> Capacitor. Single-page UI:
  - `/` = create screen
  - `/?code=...` = local viewer
- **Shared code:** client components, Tailwind theme, fonts, validation, expiry helpers.
- **Mobile API base:** `https://dropbin.vercel.app`.
- **Mobile identity:** device UUID stored locally, sent as `x-dropbin-device-id`.
- **Mobile shell:** Capacitor 9, package `com.devnish.dropbin`, no `server.url`.
- **Share:** receive text/links/files via `@capgo/capacitor-share-target`; share out via
  `@capacitor/share`.
- **One file per drop.** If several files are shared, use the first and show a notice.
  If text and a file arrive together, prefer the file and show a notice.
- **Deep links (follow-up):** Android App Links for `https://dropbin.vercel.app/<code>`.

The mobile build temporarily moves `src/app/api` and `src/app/[code]` out of the way
because static export cannot package server route handlers or arbitrary dynamic routes.
A `trap` restores them on exit.

## Checklist

### P0 - expiry and views

- [x] Fix cleanup predicate: delete only expired or view-exhausted drops.
- [x] Protect cleanup with `CRON_SECRET` and add `?dryRun=1`.
- [x] Make drop reads read-only; add atomic `POST /api/drop/[code]/view`.
- [x] Add a web view tracker so link previews do not consume views.
- [x] Remove drop-content console logs.

### API for mobile

- [ ] Add CORS allowlist and `OPTIONS` handlers for Capacitor origins.
- [ ] Support `x-dropbin-device-id` sessions alongside web cookies.
- [ ] Update R2 bucket CORS for `https://localhost` / `http://localhost`.

### Shared UI

- [ ] Extract `DropViewer` from the server viewer page.
- [ ] Add `getPublicDropUrl()` and use it in success/history UI.
- [ ] Make success/history components accept open/share callbacks.
- [ ] Add `ShareButton` and native-aware `DownloadButton`.

### Static mobile build

- [x] Add conditional `output: "export"` config and `scripts/build-mobile.sh`.
- [x] Add API base + device ID support to the home page.
- [x] Support `/?code=` local viewer and deep-link/share state.
- [x] Add `build:mobile` script and ignore generated output.

### Capacitor Android

- [ ] Scaffold Capacitor 9 Android project and SDK 37 setup.
- [ ] Configure app ID/name, icons, splash, safe areas, back button.
- [ ] Receive shared text/links/images/files, including cold start.
- [ ] Add native share button and download handling.
- [ ] Add App Links/custom scheme handling.
- [ ] Document build, install, test, and limitations.

### Play Store

- [ ] Release keystore and signing config.
- [ ] Build AAB, version code/name.
- [ ] App Links with release fingerprint.
- [ ] Listing, privacy policy, data safety.

## Manual tasks (user)

1. **cron-job.org:** add `Authorization: Bearer <CRON_SECRET>` to the cleanup job.
2. **Vercel env:** set `CRON_SECRET` and `NEXT_PUBLIC_APP_URL=https://dropbin.vercel.app`.
3. **R2 CORS:** allow `https://localhost`, `http://localhost`, and the web origin for
   `GET`, `PUT`, `HEAD` with all headers.
4. **Android SDK 37:** install `platforms;android-37` and `build-tools;37.0.0`.
5. **Release signing:** create a keystore before Play Store submission.

## Commit sequence

1. `docs: add mobile static-export plan and checklist`
2. `fix(cleanup): correct predicate and protect cron route`
3. `fix(views): read-only fetch and atomic consume endpoint`
4. `feat(api): add CORS for Capacitor origins`
5. `feat(api): support device-ID sessions`
6. `refactor(viewer): extract shared DropViewer`
7. `refactor(ui): make success/history components mobile-aware`
8. `feat(mobile): add static export build`
9. `chore(mobile): scaffold Capacitor Android project`
10. `feat(mobile): receive shared text and files`
11. `feat(mobile): native share, downloads, clipboard, back button`
12. `feat(mobile): deep links and assetlinks.json`
13. `docs(mobile): build, install, test, limitations`
14. `chore(release): signing config and AAB`

## Verification

Every commit:

```bash
bun x tsc --noEmit
bun run lint
bun run build
```

Cleanup:

- Create 10m/1h/6h drops; `expires_at - created_at` matches.
- Run cleanup repeatedly; active drops survive.
- Unauthorized cleanup returns 401.
- Expired and view-exhausted drops are removed.

Views:

- Share a 1-view drop to WhatsApp/Slack; views stay 0 until a real open.

Static build:

- `bun run build:mobile` produces `out/index.html`.
- No API routes or `[code]` pages in `out`.
- `/?code=...` viewer works in a browser.

Android:

- Share text from Chrome, image from Photos, PDF from Files.
- Test cold start and warm start.
- Share button opens the Android share sheet with the HTTPS drop link.
- Download from the viewer works.
- App Links open the app.
