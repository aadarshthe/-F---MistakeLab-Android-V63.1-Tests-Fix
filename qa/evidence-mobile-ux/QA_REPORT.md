# MistakeLab Android V63.1 mobile UX update — validation

## Baseline and decisions

Based on the exact previously delivered `MistakeLab-V63.1-Complete-Android-Source.zip` (versionCode 68). Compared each baseline ZIP file to the working baseline; zero mismatches. Existing Android application ID, debug suffix, account storage, Supabase configuration, IndexedDB data, exam calculations, CSAT parsing, revision intervals and GitHub Actions build configuration are unchanged.

### Navigation root cause
The previous native Compose overlay only covered eligible dashboard/plan/backlog views, while other routes used the embedded workspace. The web fallback dock was inside a sticky/filtered ancestor, which can establish a containing block for fixed descendants and shift the dock. The mobile workspace now uses one WebView throughout, with its dock a direct body child, fixed to the viewport. Native Compose source and snapshot adapter remain for maintenance but the overlay is not mounted. More is a proper route with searchable tools; scroll position is remembered per route, and test-start navigation is guarded. During an active examination the dock stays in place, the other destinations are disabled, and Android Back advises submitting before navigation. The normal auth gate and modal sheets intentionally take precedence over nav.

### Design and converter
Warm ivory, white, yellow, sky blue, pink and mint-success accents, neutral charcoal dark mode; restrained surfaces and reduced-motion handling. No forest-green theme. Existing original syllabus data is preserved; long Home task titles can expand to the full text. Real test schedules show max marks, IST windows, status, countdown, start/practice and attempt history. Personal Protected Tests remain self-discipline schedules, not a server-enforced lock.

Live converter page/source inspected at the supplied URL (HTTP 200). Its UI includes source PDF inputs, optional local OCR, review, source preview, draft restoration and validated PDF/JSON/ZIP exports. Its actual app.mjs uses Blob + anchor.download. The existing engine is loaded in an isolated non-exported Activity; no main workspace JS bridge, auth or data is shared. Same converter-origin/path HTTPS navigation and resources only; the inspected converter serves modules, PDF/OCR workers and fonts from that path. Android-only CSS is injected against verified converter CSS variables. Android file picker and SAF save dialog support source PDF/JSON and export blobs; 15 MB per file export bound. Existing converter auto-saved text drafts persist in its origin storage, but original PDF files are not persisted by its engine. Network is needed for initial converter load; workflow on a real Android WebView must be verified.

## Executed checks

- Baseline ZIP file comparison: PASS, no mismatches.
- Bundled asset/link validation, JS syntax, manifest checks including native converter CSS/JS: PASS.
- Workspace Node suite: 72 passed, 0 failed (includes 4 added tests for schedule presentation, dock structure, Blob capture/bytes, and foreign export rejection).
- Mocked sync stress suite: 12 passed, 0 failed.
- Git diff whitespace validation: PASS.
- Playwright mobile browser script attempted. FAILED TO LAUNCH: installed Chromium wrapper refers to missing /usr/lib/chromium/chromium. No rendered viewport assertion executed.
- Android Gradle build, lint, emulator and physical device tests: NOT RUN; Android SDK, Gradle and emulator unavailable here.
- Real PDF upload/OCR/preview/export through Android's file picker and real account sync: NOT RUN. Source inspection and Node export adapter test are not a substitute for device testing.

## Device acceptance checklist before distribution

1. Build from the existing GitHub Actions workflow. Install as update only with matching signing key; otherwise export data before considering any install change.
2. Sign in or use guest; verify Home/Plan/Tests/Stats/More at 320–430 dp. Scroll each tab, switch back, check dock fixed above Android navigation. Open keyboard, dismiss it, rotate, background/foreground, check Back.
3. In light and dark mode, confirm legibility, selected tab, date timeline and full topic expansion.
4. Schedule a dummy test, confirm locked status; enter official window, cancel/submit, verify start/practice/history and saved results.
5. From Home and More, open PYQ Converter. Verify it stays in the app, select an actual question and solution PDF (or combined PDF), extract, preview, verify, export one PDF and ZIP to Downloads via save dialog. Restore a JSON draft. Check no external app opens. Disconnect network on initial load and retry. Check back from preview and converter.
6. Verify sync, backup/restore, reminders and existing revision and analytics screens on an actual account or disposable guest data.
7. Verify apk package ID/signature match the installed version before installing. Never uninstall the old app without a verified exported backup.

This package was not pushed, deployed or installed, and does not contain a compiled APK.
