# Luisa compatibility on every release

UI-142, PWA-142 and QA-142 are global requirements from [#294](https://github.com/vyr66mbzmh-debug/Luisa/issues/294). Apply them to both deployments and every new page. Keep the course packs separate and observe the permissions of each edition.

## Release checks

1. Use Teaching Resources as the reference for library navigation. Reuse its header, logo, gold chevron, tabs, spacing, colours, type and permitted tools. Preserve each parent destination and keep sign out at the far right. Home has no back chevron. Keep specialised slide, game and assessment controls and the Pirate Game wheel exception.
2. Check each built edition with check-artifact. Check the Home Screen icon on Home, Resources, Extensions, Finance and sign-in. Require image bytes at the icon URLs and one manifest with the correct site scope. Launch from Home, then test returning to a saved page. Existing shortcuts can retain old artwork. Test a new installation without removing the old offline copy.
3. In the worktree run Wrangler Pages dev against dist with the functions directory available. Run `python scripts/release/compatibility.py http://127.0.0.1:18742` with the preview on port 18742. Repeat against the live Cloudflare URL. Use isolated Chrome and Brave profiles and Playwright WebKit. The test checks rendered headers in each engine at portrait and landscape tablet, laptop, desktop and board sizes. It requires online access to the separate course service. The normal live release checks also compare the actual published banners in the owner, staff and pupil sessions.
4. Check a fresh installation and an upgrade with an existing pack. Test offline reopening, interrupted download recovery and reuse of unchanged files. Never clear an owner's storage to make a check pass. Verify that Finance stays under the same origin, its online files stay outside the offline catalogue and that guest, pupil, teacher and bound-room access remains correct. Check the opening lesson and topics 1–20.
5. Verify the live course, parent navigation, full-screen enter and exit, legibility of equations and diagrams, resizing, reveals, scrolling, keyboard, mouse, touch and pen. Check that controls remain reachable. Block publication on regressions and record fixes.

## Evidence in the release issue

Record the site, edition, browser, device, display mode and result. For iPad, MacBook and Mac check Safari, Brave and Chrome in browser and installed modes where supported. Include both tablet orientations. Retain the existing iiyama configuration. Record physical pen, touch and offline checks separately. Distinguish a native browser, a test engine, viewport emulation and an actual device. State what was unavailable and carry it forward. Do not claim physical acceptance from automation.
