# MistakeLab V63.1 — Mobile UX and in-app PYQ Converter update

This complete source is based byte-for-byte on the previously delivered versionCode 68 Android source ZIP. Current QA is in `qa/evidence-mobile-ux/QA_REPORT.md`. Prior README files and QA logs are historical.

## Included

- Single persistent mobile workspace with Home, Plan, Tests, Stats and More fixed at the bottom. The original competing Compose overlay is no longer mounted. Home includes real scheduled and released practice tests, dates in IST, maximum marks, countdown, start and attempt history, plus actual study-plan tests.
- Protected Tests in the embedded Test Library and tools: create/edit/remove a schedule, ten-minute official entry window, full selected test duration, separate practice release, repeated practice, attempt history, confirmation and rescheduling.
- Existing quiz toolbar, total/per-question timers and next-question navigation; real start/submitted timestamps on new results; previous results say Not recorded if the timestamp was absent.
- CSAT extraction improvements: shared passage context, missing passage review flag, superscripts, mismatched test-pair rejection and corroborated answer-key corrections. Retains Android local PDF module paths and first-question recovery. Review every imported question. Complex diagrams, OCR, and unusual formatting can still require manual correction.
- Existing Batch 3 plan, daily planner, spaced revision, backlog, mocks, smart practice, analytics, multiple exam goals, local database, PDF storage/backup, cloud sync, and reminders are retained.
- Warm ivory, white, yellow, pink, blue and mint semantic accents; neutral dark mode. Contextual study metrics, expandable long topics, compact weekly tracker. In-app PYQ Converter uses its original deployed page in an isolated Android WebView Activity, with Android document picker and export save dialog. Requires network access to load the independent converter; processing engine is unchanged. Converter text drafts persist through its existing localStorage mechanism, but re-upload source PDFs after closing/reopening if previews are needed. Exports up to 15 MB per file.
- Credits: Made by Adarsh Tripathi with love ❤️.

## Important limitations

Personal Protected Tests are self-discipline scheduling, not a tamper-proof exam system.
Device time and local data can be changed, and material may be accessible through other
app functions. No server-side lock or database schema change was introduced.
Cloud sync transports the existing whole-workspace payload, including schedule records;
live account/network sync and cross-device official-attempt enforcement have not been verified.

This archive includes source, not a signed APK. Build, lint and hardware testing require
Android SDK 35, Java 17 and Gradle 8.9 (the included GitHub Actions workflow installs
them). Android compilation, emulator and hardware testing are not available in this environment. Chromium execution also failed because its binary was missing; browser viewport checks are provided but not claimed as passed. The old
Android version's app IDs, debug suffix and signing policy are unchanged. versionCode
is increased to 69, versionName is 63.1-mobile-ux.

## Update your existing GitHub repository from VS Code

1. Back up your existing Android source and export your MistakeLab workspace data.
2. Open your **existing cloned Android repository** in VS Code. In Terminal run
   `git remote -v` and confirm the remote is
   `https://github.com/aadarshthe/-F---MistakeLab-Android-V63.1-Tests-Fix.git`.
   Run `git status` and make sure you have saved/committed any local edits.
3. Extract this entire ZIP into a temporary folder. Copy its contents into the existing
   repository, replacing files with matching names (including .github and .gitignore).
   Preserve the existing repository's .git directory. Never copy a .git directory from
   another project. Do not delete user data, local signing keys, or local.properties.
4. In VS Code Terminal, run:
   ```bash
   git status
   git diff --stat
   git add .
   git commit -m "Fix MistakeLab Android navigation and in-app converter"
   git push origin main
   ```
   If your branch is not main, use its actual name. Do not force-push.
5. Only when you're ready to build, the existing GitHub Actions workflow
   "Build and test Android APK" can run (push to main triggers it when enabled).
   If Actions was suspended, enable it yourself or run workflow_dispatch.
   Download the APK artifact from the successful run.
6. Install only after verifying app ID and signing match the installed version. A
   debug APK signed with a different key may not update the existing installation;
   never uninstall the older app without a verified backup.

## Local verification

```bash
cd app/src/main/assets
python3 verify.py
node --test tests/*.test.cjs
cd ../../../..
node --test qa/sync-stress.test.cjs
# When Java 17, Gradle 8.9 and the Android SDK are installed:
gradle --no-daemon -PsideBySide :app:testDebugUnitTest :app:lintDebug :app:assembleDebug
```

The GitHub repository, live web deployment, cloud account and installed Android app
were not modified by preparing this ZIP.
