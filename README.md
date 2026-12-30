# MistakeLab V63.1 — Complete Android source update

This is a **complete Android source repository**, based on the saved
`MistakeLab-Android-Quiz-Source.zip` (V63.1, versionCode 67), the saved Ultimate web
source, and the six saved personal-tests/dashboard/alignment/reschedule/confirmation/result-time
patches. The older README files and QA logs are historical. This README and
`qa/evidence-complete/QA_REPORT.md` describe the current package.

## Included

- Native Compose home: exam countdown, motivational headline, Upcoming tests with live/locked/release-pending states, actual India-time opening/closing/release dates, and official-entry button. Shows four nearest personal schedules plus View all; released practice remains in Protected Tests. The study calendar is shown separately, only where source dates explicitly contain tests.
- Protected Tests in the embedded Test Library and tools: create/edit/remove a schedule, ten-minute official entry window, full selected test duration, separate practice release, repeated practice, attempt history, confirmation and rescheduling.
- Existing quiz toolbar, total/per-question timers and next-question navigation; real start/submitted timestamps on new results; previous results say Not recorded if the timestamp was absent.
- CSAT extraction improvements: shared passage context, missing passage review flag, superscripts, mismatched test-pair rejection and corroborated answer-key corrections. Retains Android local PDF module paths and first-question recovery. Review every imported question. Complex diagrams, OCR, and unusual formatting can still require manual correction.
- Existing Batch 3 plan, daily planner, spaced revision, backlog, mocks, smart practice, analytics, multiple exam goals, local database, PDF storage/backup, cloud sync, and reminders are retained.
- Warm ivory Ultimate-inspired light palette for the native cards and bundled workspace; native dark palette retained, compact mobile controls, reduced-motion aware CSS, contextual study sessions and subject labels on workload dates. PYQ Converter external link; no iframe. No self-download Android banner inside the installed app.
- Credits: Made by Adarsh Tripathi with love ❤️.

## Important limitations

Personal Protected Tests are self-discipline scheduling, not a tamper-proof exam system.
Device time and local data can be changed, and material may be accessible through other
app functions. No server-side lock or database schema change was introduced.
Cloud sync transports the existing whole-workspace payload, including schedule records;
live account/network sync and cross-device official-attempt enforcement have not been verified.

This archive includes source, not a signed APK. Build, lint and hardware testing require
Android SDK 35, Java 17 and Gradle 8.9 (the included GitHub Actions workflow installs
them). Native Compose/device rendering is not verified in this environment. The old
Android version's app IDs, debug suffix and signing policy are unchanged. versionCode
is increased to 68, versionName remains 63.1-library-fix.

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
   git commit -m "Update MistakeLab Android V63.1 with upcoming tests"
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
