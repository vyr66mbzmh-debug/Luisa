# Editing Luisa Extensions

Open the private Mac launcher under the authorised publishing account. It starts a temporary local session with the three familiar pages. Use **Edit**, select a series or resource, enter the classroom title and paste an HTTPS link or choose a PDF, PNG or JPEG up to 20 MiB. Preview the result. Open each new link and check video playback. **Publish** lists the visible content across all series. Confirm only public teaching materials. The website receives no credentials, drafts or pupil records. The owner-style public interface alone grants no rights.

Close the launcher window when finished. Drafts, removed entries, source files, published history and upload logs stay in the private state folder under `extension-library`. Use **History** to restore a revision as a draft, inspect it, then publish. Hiding or removing a resource changes the current listing. Old deployments and downloaded copies may remain accessible. Treat all published files as permanently public.

## Operations

Use the bootstrapped Python and an authenticated Cloudflare Pages CLI. Set LUISA_WRANGLER to the path of the installed Wrangler executable if needed. Start with `python3 scripts/library/publisher.py`. The first deployment is already seeded. Do not initialise it again. Keep one publishing Mac and one running editor. It checks local draft versions and the last live revision before uploading. A second Mac is not a supported concurrent writer. If interrupted, reopen the draft and retry the identical publication before editing it further. Check the live revision and upload log if the conflict persists.

Cloudflare Pages serves only a visible manifest and its referenced immutable files. Wrangler reuses unchanged assets. Cached pages check the manifest on open and reconnect. A missing or corrupt download leaves the previous complete revision in place. Video playback and external links require internet access. New series share the Number Theory layout. The named series keep their original URLs, credits and interactive lesson.

Back up the private folder independently of Git and the site release archive. To recover, stop the launcher, preserve the current folder, copy back a verified backup and compare published.json with the live library before enabling edits. Never upload the private folder. Use only the publisher's temporary staging directory. Make corrections by restoring and republishing a revision. For a rollback of the application itself leave the independent library intact.
