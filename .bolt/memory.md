# Project memory

## Product intent & audience

- App is "AquaFocus" — extracted from Archive.zip, a Vite + React PWA template with mobile-oriented components: 3D game canvas, maps, barcode scanning, Supabase-based auth, timer screen.
- Exact product scope still unclear; template features may or may not all be in scope.

## Brand personality & voice

- Not yet specified by the user.

## Visual design & UX direction

- Dark "ocean" theme defined via CSS custom properties (theme variables) in the main stylesheet; near-white text on dark background.
- PWA structure implies mobile-first, installable app; entry renders `<App />` via a `bootGated` function that mounts immediately when no project ID is configured.
- App shell includes an error screen ("Something went wrong"); a fully white screen means the crash happens before mount, not in app rendering.

## Decisions, constraints & rationale

- Archive.zip contents (from `code/`) moved to project root — canonical layout.
- Dev server config originally tuned for the template's original platform (locked preview proxy: `cors: false`, `hmr: false`, host allowlist, strict symlink resolution). These were relaxed to permissive/standard settings because they could blank Bolt's preview or load duplicate React copies — the leading fix for the white-screen report.
- Build passes; no missing imports/syntax errors. Startup path audited: all risky calls (browser storage, audio, network) are guarded; Supabase client is lazily created, so missing credentials cannot crash on load.
- Known non-blocking issue: large JS bundle from game/3D libraries; code-splitting possible later.

## Open questions & assumptions

- White-screen fix (vite.config relaxation) not visually verified — awaiting user confirmation after hard refresh.
- Supabase wiring unconfirmed: no `.env` file exists (only an example); credentials/backend not yet discussed.
- Unclear whether barcode scanning, maps, and 3D game are in scope or template boilerplate.