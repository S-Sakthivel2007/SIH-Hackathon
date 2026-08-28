# Farmer Connect — PRD

## Original Problem Statement
Farmer-only procurement booking + queue-management mobile app. Real auth, real DB, atomic bookings, dynamic tokens, persistent notifications, multilingual (EN/TA/HI) voice assistant. No staff/admin, no fake data. Fork task: FIX the existing app's three reported bugs — (1) Voice Assistant not working, (2) Notifications not working, (3) intermittent "Unmatched Route / Page could not be found" — without rebuilding or removing working features.

## Architecture
- Frontend: Expo (SDK 54) + React Native + Expo Router + TypeScript. Contexts: Auth, Farmer, Language (i18n EN/TA/HI), Notification. Service layer for all data access.
- Backend: FastAPI, all routes under `/api`. Real JWT auth (bcrypt), persisted via AsyncStorage on client.
- Database: managed MongoDB (source of truth). NOTE: spec named Supabase but no Supabase keys were provided by the user; app runs fully on the managed backend with real (non-mock) data. Supabase can be wired later if the user provides Project URL + anon key.
- Native voice: `expo-speech-recognition` (STT) + `expo-speech` (TTS). STT works only in a native dev/production build; web preview & Expo Go show a graceful text-only fallback.

## User Persona
- Farmer (only user type). Books procurement slots, gets a dynamic token, tracks live queue, receives notifications, uses a multilingual assistant, calls the helpline.

## Core Requirements (static)
- Real signup/login + persistent session; farmer-only; no staff/admin/role-selection.
- Atomic booking (no overbooking / duplicate active token); dynamic tokens (e.g. KOV-001).
- Live queue math from DB; persistent notifications with real unread badge.
- Multilingual UI + voice (EN/TA/HI); helpline via Linking.

## Implemented (2026-06)
- [Fork, 2026-06] Multilingual voice TTS fix: `TextToSpeechService.speak` explicitly selects a device/browser voice matching the response language (en-IN/ta-IN/hi-IN); web uses Web Speech API async voice load, native uses `Speech.getAvailableVoicesAsync`. If no Tamil/Hindi voice exists, returns `no-voice` and UI shows an honest localized "voice not available" message (never silently English). Each assistant message tagged with its language so "Play Audio" replays in that language. Debug logs `[TTS][web/native] language | locale | voice`. Verified.
- [Fork, 2026-06] Turn Reminders: `/api/queue/status` computes time-anchored estimated turn + recommended-leave + `approaching` flag (within 45m) and creates a one-time APPROACHING_TURN notification; UI banner on Queue + pill on Home.
- [Fork, 2026-06] Live Queue Refresh: Queue polls 15s / Home 20s while focused with cleanup; "LIVE · auto-updating" indicator.
- [Fork, 2026-06] Fixed routing dead-ends: added `app/+not-found.tsx` that redirects (authed→/home, else→/auth/login). Verified no "Unmatched Route" across all tabs, booking flow, and nonexistent paths.
- [Fork, 2026-06] Voice Assistant: text mode fully works in preview (returns real token/queue/arrival/bookings from DB, multilingual). Added real native STT via `expo-speech-recognition` with states IDLE/LISTENING/PROCESSING/RESPONDING/ERROR, mic permission flow + Open-Settings recovery, and graceful "native Android app required" fallback on web/Expo Go. app.json permissions + config plugin added.
- [Fork, 2026-06] Notifications: real persistent list + real unread badge (bell + Alerts tab); tap-to-read decrements badge; mark-all clears it; badge now refreshes after booking creation (success screen) and cancellation.
- [Fork, 2026-06] Made `create_booking_atomic` genuinely atomic (`find_one_and_update` `$inc` + capacity `$expr` filter) — eliminates the read-then-write race.
- Pre-existing (prior session): full auth, home dashboard, multi-step booking, My Bookings, booking detail + cancel, queue screen, profile + edit, help, centres, seed data, EN/TA/HI i18n.
- Testing: 22/22 backend pytest passed; full Playwright frontend regression passed.

## Backlog / Remaining
- P2: migrate deprecated `shadow*` style props → `boxShadow` (web console warning only).
- P2: add explicit testIDs on auth screen buttons; consider splitting server.py into routers.
- P1 (optional, user decision): wire real Supabase (auth + Postgres + RLS + RPC) if the user provides credentials.

## Next Tasks
- Await user direction (deploy, or Supabase migration, or new features).
