# Project memory

## Product intent & audience

- AquaFocus — Vite + React PWA focus/timer app. Core: dashboard with 25:00 timer circle, session-complete celebration (inline state on TimerPage, toast + celebration, no separate modal), focus/break sessions, Deep Dive Strict Mode, zen mode, Flashcards, study rooms.
- Freemium monetization: Free tier sees ads; VIP/Pro tier is ad-free. VIP upgrade flow exists (`PremiumModal` in `Shell`, premium status via `useAqua().premium`).
- Has i18n with English + Arabic bundles (Arabic = RTL language); other languages fall back to English. i18n bundles merged in `src/i18n/index.js`; per-feature bundles (e.g. `ads.js`) merged centrally.

## Brand personality & voice

- Calm, encouraging, non-intrusive tone — e.g. completion card "celebrates the moment" with an upgrade suggestion rather than hard-sell.

## Visual design & UX direction

- Dark "ocean"/coral-reef theme via CSS custom properties; glassmorphism aesthetic; near-white text on dark background.
- Mobile-first PWA; entry mounts via `bootGated` function; app shell has an error screen ("Something went wrong").
- Ads: `AdBanner` component with bar and card variants — labeled "Ad"/"Sponsored", "Upgrade" button, reserved container slot so future ad scripts plug in without layout shift. Glassmorphism-styled to match theme.
- Placement rules: slim ad bar at very bottom of TimerPage only (never over timer circle/controls/nav); one small summary card on session-complete. Ads hidden while running, in zen mode, when Deep Dive armed, on Flashcards/study rooms, and entirely for premium users (banner self-checks premium).
- Ads must support RTL mirroring (labels, spacing, text).

## Decisions, constraints & rationale

- Archive.zip contents (from `code/`) moved to project root — canonical layout.
- Vite dev config relaxed from template's locked proxy settings (`cors: false`, `hmr: false`, host allowlist) to permissive/standard — leading fix for white-screen preview issue.
- Startup path audited: browser storage/audio/network calls guarded; Supabase client lazy-created so missing credentials can't crash load. Build passes.
- Ad system implemented with i18n strings in `src/i18n/ads.js` (EN + AR); placements gated in TimerPage, premium gating inside `AdBanner`.
- Known non-blocking: large JS bundle from game/3D libraries; code-splitting possible later.

## Open questions & assumptions

- White-screen fix (vite.config relaxation) not visually verified — awaiting user confirmation after hard refresh.
- No `.env` exists (only example); Supabase credentials/backend wiring unconfirmed.
- Actual ad network/script for the reserved container slots not yet chosen — slots are placeholders.
- Scope of template features (barcode scanning, maps, 3D game) still unconfirmed.