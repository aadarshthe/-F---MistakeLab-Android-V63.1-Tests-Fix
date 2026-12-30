# Current source QA — December 30, 2026

| Test | Result |
| --- | --- |
| Static asset links, hashes, JS syntax | PASS (52 scripts, 82 HTML paths, 6 CSS asset references) |
| Bundled Node regression suite | PASS: 68/68 |
| Mocked sync stress | PASS: 12/12 |
| Native home snapshot and route guards | PASS (JavaScript bridge fixtures) |
| Upcoming/live/release-pending ordering, entry window, exclusions, no fake entries | PASS |
| CSAT shared passage/missing context/superscript | PASS (synthetic fixtures) |
| Concurrent submit, confirmation cancellation, auto-expiration, failed save and recovery | PASS |
| Existing quiz and library indexing, 50,000 synthetic questions | PASS |
| Revision, goal switching, import and legacy first-question recovery | PASS |
| Android Gradle build, Kotlin compile and lint | PENDING — Android SDK and Gradle unavailable |
| Real Chromium mobile smoke | PENDING — installed Chromium launcher has no browser binary, Playwright browsers absent |
| Actual Android/iOS visual rendering, touch and FPS | PENDING — no device/emulator |
| Live Supabase account and installed APK upgrade | PENDING — not accessed |
| Real-world CSAT PDF format coverage | PENDING — no new original CSAT PDF supplied for this merge |

The current source is based on saved archives, not an independently fetched current
GitHub checkout. This is not a claim that every possible PDF format or every UI state
has been tested. Source code is complete for the existing Android project. The six
web patches were applied cleanly to the saved Ultimate web source, then their behavior
was ported into the Android implementation without replacing Android's durable save
and offline PDF handling. Existing repository deployment was not resumed.

See the full current logs in this directory. Earlier reports in other directories are
from historical builds, not this revision.
