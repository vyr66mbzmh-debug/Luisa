# Quantitative Finance release checks

ADA and the Cloudflare backup must work independently. The school gateway authenticates each request. The owner site links to a separate public Pages project. Never redirect between hosts for failover. Never put the course in a Git tree, a static Luisa build or the offline cache.

## ADA

Use the standard release runbook. Staging verifies the pinned inventory and places the pack outside the static editions. Check all 61 Lesson reading links against the pinned files. FIN-148 replaces the old summaries and teacher extracts. Every authorised reader can open the same lesson PDF in the course and from the current slide, including the introduction. Reject old summary, teacher chapter and textbook URLs even when stale files exist. Guests must sign in. Keep worked practice and the teacher catalogue restricted to teachers and signed-in bound rooms. Verify that a device loses that access when unbound.

## Public Cloudflare backup

P140-04 supersedes the initial owner sign-in rule. The public companion has teaching access. FIN-148 replaces the original extracts with shared readings. Opening the course must work with a fresh browser and no cookies. The companion has no ADA dependency or account controls. Its one Practice chapter button opens the version with answers.

Verify the clean owner build, revision and file hashes before running `python scripts/release/finance_backup.py` with cryptography installed. The command prints the new site directory name in the private staging area. Deploy only that directory to the dedicated companion project. Keep all course files and keys out of Git and the main static editions.

FINANCE_SECRET is now only an encryption key for stored objects. Preserve its value and the private local key file when updating the worker. Removing the binding prevents the worker from decrypting the pack. Keep the key out of the deployment directory and logs. Never send it to a browser.

Before and after deployment test the course entry, direct lesson, reading and practice access and the link from the main Cloudflare site. Verify a fresh browser can use the companion with all other hosts blocked. Do not apply these changes to ADA.

## Shared navigation from v1.42
The main Cloudflare link now opens a same-origin Pages Function for the two course directories. The separate public companion remains the online source. Keep the functions directory in the Pages build and verify the actual course from the main site as well as the direct companion. Only GET and HEAD are needed. Never forward browser cookies, credentials or redirects. The proxy takes its current header from the packaged finance-course fallback. ADA uses its own edition of Teaching Resources under its own path. Preserve the offline exclusion for all lesson files.
