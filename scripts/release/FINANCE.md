# Quantitative Finance release checks

ADA and the Cloudflare backup must work independently. The school gateway authenticates each request. The owner site links to a separate public Pages project. Never redirect between hosts for failover. Never put the course in a Git tree, a static Luisa build or the offline cache.

## ADA

Use the standard release runbook. Staging verifies the pinned inventory and places the pack outside the static editions. Validate the opening lesson followed by topics 1–20. Check that every lesson offers one Practice chapter button. On ADA the button opens questions alone for a pupil and includes the answers for a teacher or a device-bound room. Pupils must not be able to retrieve worked practice by direct URL. Check the viewer and booklets as a pupil. Check direct requests for the restricted catalogue and both kinds of extract, including after switching from staff to a pupil. Expect a sign-in redirect for guests, a missing resource for pupils and access for current teachers and signed-in, device-bound rooms. Verify the same resource becomes unavailable when the room binding is removed. Use isolated fixtures for device binding.

## Public Cloudflare backup

P140-04 supersedes the initial owner sign-in rule. The owner explicitly authorised direct access to all lessons and original textbook extracts on this companion. Opening the course must work with a fresh browser and no cookies. The companion has no ADA dependency or account controls. Its one Practice chapter button opens the version with answers.

Verify the clean owner build, revision and file hashes before running `python scripts/release/finance_backup.py` with cryptography installed. The command prints the new site directory name in the private staging area. Deploy only that directory to the dedicated companion project. Keep all course files and keys out of Git and the main static editions.

FINANCE_SECRET is now only an encryption key for stored objects. Preserve its value and the private local key file when updating the worker. Removing the binding prevents the worker from decrypting the pack. Keep the key out of the deployment directory and logs. Never send it to a browser.

Before and after deployment test the course entry, direct lesson and PDF access and the link from the main Cloudflare site. Verify a fresh browser can use the companion with all other hosts blocked. Do not apply these changes to ADA.

## Shared navigation from v1.42
The main Cloudflare link now opens a same-origin Pages Function for the two course directories. The separate public companion remains the online source. Keep the functions directory in the Pages build and verify the actual course from the main site as well as the direct companion. Only GET and HEAD are needed. Never forward browser cookies, credentials or redirects. The proxy takes its current header from the packaged finance-course fallback. ADA uses its own edition of Teaching Resources under its own path. Preserve the offline exclusion for all lesson files.
