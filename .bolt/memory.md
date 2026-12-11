# Project memory

## Product intent & audience

- AquaFocus — Vite + React PWA focus/timer app. Core: dashboard with 25:00 timer circle, session-complete celebration (inline state on TimerPage, toast + celebration, no separate modal), focus/break sessions, Deep Dive Strict Mode, zen mode, Flashcards, study rooms.
- Freemium monetization: Free tier sees ads; VIP/Pro tier is ad-free. VIP upgrade flow exists (`PremiumModal` in `Shell`, premium status via `useAqua().premium`).
- Has i18n with 7 languages: English, Arabic (RTL), French, Spanish, German, Japanese, Portuguese; i18n bundles merged in `src/i18n/index.js`; per-feature bundles (e.g. `ads.js`) merged centrally.

## Brand personality & voice

- Calm, encouraging, non-intrusive tone — e.g. completion card "celebrates the moment" with an upgrade suggestion rather than hard-sell.

## Visual design & UX direction

- Dark "ocean"/coral-reef theme via CSS custom properties; glassmorphism aesthetic; near-white text on dark background.
- Mobile-first PWA; entry mounts via `bootGated` function; app shell has an error screen ("Something went wrong").
- Ads: reusable `AdBanner` component (accepts `className`) with bar and card variants — labeled "Ad"/"Sponsored", "Upgrade" button opening `PremiumModal`, reserved container slot for future ad scripts without layout shift. Glassmorphism-styled to match theme; premium gating self-checked inside `AdBanner`.
- Placements: (1) slim bar at very bottom of TimerPage, (2) compact card at bottom of left nav sidebar below the "Depth Progress" level card / bottom of mobile drawer, (3) one small summary card on session-complete. Never over timer circle/controls/nav.
- Ad visibility rules: hidden while a focus countdown runs, in zen mode, when Deep Dive armed, on Flashcards/study rooms, and entirely for premium users. Timer running state is broadcast app-wide through the lockdown context so the sidebar can react.
- Sidebar must remain clean and scrollable on short viewports; ads never crowd nav links.
- All ad UI must support RTL mirroring (labels, spacing, text).

## Decisions, constraints & rationale

- Archive.zip contents (from `code/`) moved to project root — canonical layout.
- Vite dev config relaxed from template's locked proxy settings (`cors: false`, `hmr: false`, host allowlist) to permissive/standard — leading fix for white-screen preview issue.
- Startup path audited: browser storage/audio/network calls guarded; Supabase client lazy-created so missing credentials can't crash load. Build passes.
- Ad strings live in `src/i18n/ads.js`, now covering all 7 languages.
- Timer "running" state shared via lockdown context rather than lifting TimerPage state — minimal-invasion approach for cross-component ad gating.
- Known non-blocking: large JS bundle from game/3D libraries; code-splitting possible later.

## Open questions & assumptions

- White-screen fix (vite.config relaxation) not visually verified — awaiting user confirmation after hard refresh.
- Sidebar ad placement implemented but not yet visually verified by user.
- No `.env` exists (only example); Supabase credentials/backend wiring unconfirmed.
- Actual ad network/script for the reserved container slots not yet chosen — slots are placeholders.
- Scope of template features (barcode scanning, maps, 3D game) still unconfirmed.