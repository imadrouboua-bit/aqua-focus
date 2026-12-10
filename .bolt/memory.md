# Project memory

## Product intent & audience

- App started from an extracted Archive.zip: a Vite + React PWA template.
- Includes components suggesting a mobile-oriented experience: 3D game canvas, maps, barcode scanning, and Supabase-based authentication.

## Brand personality & voice

- Not yet inferred; no user-specified brand guidance so far.

## Visual design & UX direction

- No custom styling decisions yet; inherits whatever the template ships with.
- PWA structure implies mobile-first, installable app expectations.

## Decisions, constraints & rationale

- Archive.zip contents (from `code/` folder) were moved to project root; that layout is now canonical — the app lives at the root, not in a subfolder.
- Dependencies installed; production build verified passing.
- Known issue (non-blocking): large JS bundle warnings driven mostly by game and 3D libraries. Code-splitting/lazy-loading could be considered if bundle size matters.
- Dev server runs automatically for browser preview.

## Open questions & assumptions

- Assumption: the extracted template is the intended starting point; no user-defined product goals or feature scope yet.
- Unconfirmed whether Supabase is actually wired to a backend (credentials/env vars not yet discussed).
- Unknown whether barcode scanning, maps, and 3D game features are all in scope or leftover template boilerplate.