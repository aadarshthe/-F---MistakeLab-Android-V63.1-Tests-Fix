# MistakeLab Android quiz interface update

This package is based on the V63.1 Batch 3 Android source. It changes the
bundled workspace quiz header and question timer, and positions the next
or selected question at the top of the available viewport instead of
returning to the top of the workspace.

The protected test feature is NOT included: a private server-side question
bank, server-enforced scheduling and access controls, administrator roles,
and server-side attempt enforcement are still required.

Verification: bundled static checks passed, 51 bundled Node tests passed
including two new quiz-navigation/timer checks, and 12 mocked sync tests
passed. Android compilation, lint, device testing, and live sync testing
were not performed; no APK is supplied in this package.

The existing GitHub Actions workflow invokes Gradle with -PsideBySide; check
the application ID and signing before installing. A different application ID
or signing key will not update the old installed app or inherit its data.
Back up data before testing and do not uninstall the original to work
around a signing mismatch.
