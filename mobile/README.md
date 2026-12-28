# DeuFra Mobile (Flutter)

Cross-platform app for DeuFra. Website stays at repo root (Next.js);
this folder is the Flutter app only. Vercel ignores this folder.

## Design (locked 28 Dec 2026)
- Screens exactly like website: white, red #DC2626, blue accents,
  rounded cards, chunky buttons, Pip fox mascot, monochrome icons
  (German/French flags only colour exception).
- Bottom nav: FLOATING pill, fully rounded, detached with shadow.
  Tabs: Home, Lessons, Speaking, Progress, Profile.
  Speaking in middle: large red circular mic raised out of the bar.
- Pull-to-refresh: custom animated Pip, never default circle spinner.
- Page-specific skeletons matching first-load layout, empty states.

## Backend
- Same Next.js APIs: https://deufra.vercel.app/api/...
- Auth: POST /api/auth/login|register returns { token, expiresAt }.
  Store token in secure storage (Keychain/Keystore), send
  `Authorization: Bearer <token>` on every call.
- POST /api/auth/refresh exchanges valid token for fresh 30-day one.
- Logout: delete stored token.

## Structure
- lib/core/     theme, api client, token storage, config (API base URL)
- lib/features/ home, lessons, speaking, progress, profile, auth
- lib/widgets/  floating nav, Pip pull-to-refresh, skeletons, buttons
- assets/       Pip images, fonts

## Setup (when app code starts)
flutter create . --project-name deufra --org app.deufra
