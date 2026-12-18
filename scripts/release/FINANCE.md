# Quantitative Finance release checks

ADA and the Cloudflare backup must work independently. The school gateway authenticates each request. The owner site links to a different, locked Pages project. Never redirect between hosts for failover. Never put the course in a Git tree, a public artefact, the offline cache or an unprotected Pages project.

## ADA

Use the standard release runbook. Staging verifies the pinned inventory and places the pack outside the static editions. Validate the opening lesson followed by topics 1–20. Check both practice versions, the viewer and booklets as a pupil. Check direct requests for the restricted catalogue and both kinds of extract, including after switching from staff to a pupil. Expect a sign-in redirect for guests, a missing resource for pupils and access for current teachers and signed-in, device-bound rooms. Verify the same resource becomes unavailable when the room binding is removed. Use isolated fixtures for device binding.

## Personal backup

Use the owner build at the reviewed revision. Run `python scripts/release/finance_backup.py` with cryptography installed in the private environment. The command prints the new site directory name inside the private state folder under `finance-backup`. Only that directory is deployable. It contains the worker and authenticated ciphertext. Never upload the parent folder. Keep the randomly generated owner password file private, with a secure separate copy for the owner.

Test the site with local Wrangler Pages over HTTPS. Supply the password file as the FINANCE_SECRET binding outside the upload directory. On the dedicated project set that binding as a production secret from standard input. Keep preview deployments unconfigured. Never expose it in command arguments or use a school credential. Verify the production project matches the owner link in scripts/luisa.py before deploying the sealed directory to its production branch. Do not deploy it to the main Luisa project.

Test wrong credentials and direct URLs before sign-in. After sign-in verify lesson content, worked practice and original PDFs with all other hosts blocked. Sign out and repeat direct-link denials. Check the ordinary Cloudflare edition has no private assets. For rotation, rebuild all ciphertext with a fresh random credential and replace the production binding. Keep the service closed on mismatch. Remove obsolete deployments before retiring an old credential.

Run the normal review, publication and notification steps for the website. Record outcomes without paths to private files, keys, cookies, lesson content or pupil details.
