# Complete staging and release workflow

Staging is the whole Daily Undead application plus pending changes. It uses the same source and real account/API/database code as production. Test data and environment configuration differ. See [WEBSITE-WORKFLOW.md](WEBSITE-WORKFLOW.md) for the plain-English prompting guide.

## Environments

| | Local | Staging | Production |
|---|---|---|---|
| Website | http://localhost:8080 | https://daily-undead-staging.pages.dev | https://thedailyundead.com |
| API | localhost:8787 | daily-undead-staging-api.charlieharrisondavies.workers.dev | api.thedailyundead.com |
| D1 | local daily-undead-development | daily-undead-staging | daily-undead-stats |
| Supabase Auth | staging project | zsnnvzhimtlhpvwhwxpy | bhqhfxwdcpujfxxvcoeo |
| Source | local staging work | committed staging | main |

Public frontend configuration lives in `config/environments.json`; no server secrets belong there. Worker bindings/variables live in the corresponding Wrangler configs. Cloudflare retains existing secrets. Staging is still password protected with its existing `STAGING_PASSWORD`; no password is embedded in a build. Only the non-sensitive commit/hash manifest is public at `/.well-known/release.json` so automation can verify release identity without credentials.

## Start work

Use Node 24 and `pnpm install --frozen-lockfile`. Wrangler is pinned in the lockfile. Existing npm/pnpm script commands are interchangeable.

1. Inspect `git status`; preserve local edits and unrelated files.
2. `git fetch origin`, switch to `staging`, then `npm run release:sync`.
3. If there is divergent history, incorporate `origin/staging` and `origin/main` deliberately, preserving all pending changes. The sync command only performs safe fast-forwards and refuses conflicts.
4. Edit the shared source. Use `npm run dev` for a complete local app: it starts the real Worker, applies migrations to local-only D1, seeds fictional activity and serves the real page. Both stats and accounts use port 8787. It uses staging Supabase for email-code authentication; saves remain in local D1. Add new source files to Git's index before local preview; refresh to rebuild.

The local server is a developer preview and can stop whenever you like. Hosted staging/live do not depend on it. `npm start` remains a lightweight static-only option; without the API it is not a full staging check. The legacy social demo and read-only leaderboard commands remain optional development tools, not release environments.

Browser puzzle data is packaged from the existing map index, map JSON and word bank into two content-addressed files in `data/catalogues/`. Run `npm run generate:browser-catalogues` after editing those sources and add the newly generated files plus `js/puzzle-catalogue-assets.js` deliberately before local preview. `release:prepare` also regenerates them; automated checks reject stale or missing packages. Keep previously released catalogue hashes so older open pages can still load their matching data. Browser caching applies only to these public, content-addressed catalogues; account saves and release checks retain their existing behaviour.

## Put a complete candidate on staging

The current Blood Ties trial uses content v5 from **31 October 2026 UTC**: slightly easier boards with mostly two related category pairs, more recognisable connections and fewer overlaps. Its successful score scale is **100–80–60–40–30–20–10** for zero through six total mistakes. Three consecutive strikes still fail the round for zero points. Issued dates through 30 October retain their boards and original scoring: production keeps v3 through that date, while staging/local keep their issued v4 trial for 30 October. The existing environment options select isolated generator histories, and both activate v5 on 31 October. See [BLOOD-TIES.md](BLOOD-TIES.md#softer-paired-trial-content-v5-31-october-2026). Use **Advance a day** to preview the new dates; **2 November** is the first official Blood Ties day after this revision. Other dates offer Blood Ties just for fun after the official round. Preview progress stays isolated, and **Return to today** restores normal staging progress. All categories and original answers remain available. The owner's Excel copy will be updated only after the trial is accepted.

The third-game demo is documented in [BLOOD-TIES.md](BLOOD-TIES.md). Local/staging use a balanced random daily schedule from 26 October 2026 UTC: no consecutive game repeats, all three games in every rolling five days, and weighted selection favouring games played less in the preceding 14 days. The shared date-seeded v1 selector gives every player the same daily game and puzzle, independent of device, refresh or query order. Assignments through 25 October retain the previous rotation. Its seed/rules and historical boundaries must stay fixed; future changes need a new dated schedule version. Production uses its separate immutable production-v1 schedule: all issued dates through 25 October retain the live two-game assignments (25 October is Last Words, Fire Works), and Blood Ties starts the balanced three-game schedule on 26 October 2026 UTC. Its preceding 14 days come from actual production history. The browser, API and marketing pack share the same environment-specific options. Preview controls and fixtures remain restricted to local/staging. Migrations 0015 and 0016 were explicitly included in the reviewed live release plan and require preservation checks before application.

```sh
npm run release:prepare
# Review the diff and commit intended files explicitly.
npm run deploy:staging
```

The command refuses dirty tracked files or stale/divergent branches. It snapshots the commit, runs the complete automated suite once, builds production and staging from the same tracked source, applies only staging migrations, deploys the matching staging Worker when code/configuration changed, backs up the source to GitHub staging and deploys the full website. Unrelated untracked diagrams/drafts are excluded.

Release commands give each invocation its own temporary snapshot under `.release-work/` and remove that snapshot when the command finishes, including after a reported failure. Concurrent commands never share snapshot folders. Test receipts, deployment records, logs and review files remain in `.releases/`; source, Git history and `backups/` are preserved. The generated `.staging-dist/`, `.production-dist/` and `.local-dist/` folders can be removed while no preview or deployment is running and are recreated by the next build.

A release manifest identifies the source commit, application asset hashes, API source hash, environment-specific API configuration hash and migration checksums. HTML differences are limited to environment configuration, noindex metadata and a small environment badge; browser JavaScript, CSS, data and rendering are shared. The obsolete `/staging-demo.html` redirects to the real app.

After upload, the command verifies the hosted release identity, API identity, current-day community activity, both yesterday statistics, current/all-time leaderboards, public profiles and unauthenticated account protection. `.releases/staging.json` stores the result locally. `npm run release:status` reports local/GitHub/deployed status and every pending commit.

Review the normal staging address. Use the cumulative diff to select browser checks under AGENTS.md. Later edits accumulate on the same branch and site. Commit-based checks cannot silently include unfinished local files. Ordinary copy changes do not require a new full manual game walkthrough.

## Cryo / Toxic unlock swap (4 November 2026)

Theme selection now follows **Default → Cryo (50 solves) → Toxic (100 solves) → Napalm (250) → Blood (500) → Aether (1,000)**. The real profile editor and server enforce the same thresholds. Locked themes remain available to preview, but cannot be saved, including by a browser still running the old client.

Additive migration `0017_swap_cryo_toxic_unlocks.sql` changes every currently equipped Toxic profile (`afterlife`) to Cryo (`outbreak`) once. This includes players already above 100 solves; they can select Toxic again after release. Existing Cryo and other themes remain equipped. Only the affected profile's theme and update timestamp change: usernames, avatars, memories, scores, solves, rounds, revisions, daily saves, results and account identities are preserved. Account reads and both leaderboards immediately use the stored replacement without requiring a player to edit their profile. Fictional fixture refreshes remain restricted to reserved IDs and show all six themes.

This migration is applied to local/staging for review. Production data is untouched by staging deployment. The requested future live release must include review/application of this exact migration to production D1 before exact-commit promotion; `release:promote` refuses it while pending. Do not rerun the SQL outside the migration runner after players start choosing the newly unlocked Toxic theme. No staging player data is copied to production.

## Sound library

The current sound collection is available at `https://daily-undead-staging.pages.dev/assets/audio/library/` behind the usual staging password. It reads the runtime cue list, with individual previews, current WAV/AAC downloads, filters and a local experimentation workbench. Replacement uploads and effect settings are saved only in this browser's dedicated IndexedDB store. Download a draft WAV or export all drafts as a ZIP with cue IDs, settings and notes. This page never updates the game, account progress or server-side audio assets; integrating approved replacements is a separate website change.

Gameplay preloads all 17 smaller AAC exports with WAV fallback, using four background fetch/decode slots and prioritising the box and frequent controls. Actual interactions bypass the background queue; repeated warming shares an in-flight batch. Warmed cues schedule synchronously before puzzle rendering and always start at the beginning of the file. Failed loads retry after a short cooldown; stalled fetch/body/decode attempts have a deadline. Returning online or restoring the visible page warms and recovers audio, including Safari's interrupted state. A replacement closed context reuses decoded buffers. Muting, hiding and navigation cancel pending gameplay cues; stale cold-loaded ticks are discarded rather than played together later. The authenticated staging gateway gives successful content-hashed audio private, immutable browser caching; the rest of the application keeps its existing policy. See [AUDIO-PERFORMANCE.md](AUDIO-PERFORMANCE.md) for measured file sizes, memory estimates and tradeoffs.

## Persistent, current fictional activity

The footer's **Advance a day** and **Return to today** controls are injected only into staging/local builds. Production source and output omit their HTML, and shared JavaScript additionally requires a local host or the exact staging host with staging metadata. A preview keeps each puzzle in its own browser save and carries totals across days in the same run. A signed-in run starts with the account’s verified totals. Preview results can trigger reward pop-ups and unlock choices in the profile editor. Profile saves, account progress uploads and result uploads are disabled in previews. **Fresh preview** starts a separate run from the account’s current totals. Server result-date validation still rejects future results. Return to today restores the ordinary game and account sync. Future-day community statistics can legitimately be unavailable until that real UTC day.

The real API runs `worker/src/staging-fixtures.js` only with explicit staging/local environment flags and the staging authentication issuer. Reserved `stage_demo_*` players populate real profile, save, verified-result and anonymous-attempt tables. The API uses the same deterministic catalogue to show the correct answers for today/yesterday. Unique database constraints keep seeding idempotent. Activity refreshes on the first request of each UTC day, with the scheduled task also warming it.

The user's actual staging login/account is never reset or overwritten by fixtures. Deployments do not reset the database. Production lacks fixture flags and its issuer is rejected by the fixture guard. The integration tests apply every real migration to SQLite and exercise rollover, deduplication, both puzzle types, accounts, profile saves, signed result verification and revision conflicts. The old fixed-date SQL is retired.

The theme showcase has 72 persistent fictional profiles: 12 each using Default, Cryo, Toxic, Napalm, Blood and Aether, with all avatar choices represented. They appear in the real Today and All time leaderboards and open real public profiles. Fixture version 6 assigns varied, stable showcase handles and themes in the new Cryo-before-Toxic unlock order to reserved `stage_demo_*` IDs and raises only those fictional players' solve totals when needed to meet theme unlocks. Existing fictional scores and real accounts/progress are preserved. All themes share their backgrounds across profiles, editor previews, swatches and leaderboard tiles. Cryo uses a deeper blue with smooth highlights and no lines; Toxic and Blood have more localised glints, and Aether has richer violet/blue depth. These are static backgrounds with no external theme downloads or animation. All time tiles use a single horizontal layout on desktop: rank, avatar/name, supporting statistics, then score. On phones from 368px wide, rank/avatar/name and score share the upper row, with two compact inline supporting-statistic pairs together below. Narrower phones keep the identity full-width and stack the inline statistics beside the score to preserve name space. Supporting labels use the shared condensed display font at true medium (500) weight, while values use semibold Barlow body text with tabular numerals. The quieter Score label shares the medium weight; the gold score retains its size and bold weight. Short viewports (up to 640px high) use a more compact leaderboard heading and spacing without shrinking the tabs or player tiles. The default profile’s Favourite Memory label mixes a little more soft white into its muted blue for readability. Their muted colour and smaller size keep the larger, bold gold Score as the primary metric on every device. Today tiles place the result badge beneath the name beside the avatar. Both layouts retain 40px avatars, full statistic labels and the shared theme backgrounds while reducing tile height. Default leaderboard tiles and public-profile accents share the muted avatar blue (#526d8d); other theme colours are retained. Clickable leaderboard usernames and avatars use a consistent soft-white hover, press and keyboard-focus treatment, including neutral touch highlights. Staging retains the responsive layout and mobile typography refinements. Successful profile saves update that player’s theme and avatar in both already-rendered leaderboard tabs immediately, preserving the active tab and scroll. Responses started before the save cannot restore the old appearance; later opens continue to read fresh server data. Shared dialog close buttons draw a centred cross rather than relying on font glyph spacing.

Account settings support verified email changes and permanent self-service deletion. Migration `0012_account_deletion.sql` adds revoked provider IDs (to block existing JWTs and legacy identity relinking) and a durable auth-deletion retry queue. Deletion atomically removes the player's profile and cascading saves/results/identities, then hard-deletes the Supabase auth user. Failed auth removals retry on the Worker schedule. Only provider IDs remain for session revocation; anonymous aggregate activity is unchanged. The server uses `SUPABASE_SECRET_KEY`, falling back to the existing server-only `SUPABASE_HEARTBEAT_SECRET_KEY` (both are Supabase project secret keys). No key is sent to the browser. Local deletion refuses to mutate the shared staging authentication project: exercise deletion with a disposable account on the normal staging website. Production application of migration 0012 requires explicit review and authorization before promotion.

Player administration is documented in [PLAYER-ADMIN.md](PLAYER-ADMIN.md). Migration `0013_player_admin_views.sql` adds read-only views with usernames beside IDs, progress and daily records, plus a cascading auth-metadata sync checkpoint. The Worker copies usernames/account IDs to Supabase app metadata after account reads, registration and renaming; its 12-hour schedule backfills/retries up to 20 linked players. Local development cannot update shared auth metadata. `supabase/player-lookup.sql` provides the admin-only Supabase lookup without a public view or schema change. Production application of migration 0013 and metadata backfill requires explicit review and authorization before promotion.

The same sync also writes `user_metadata.name` so usernames appear in **Authentication → Users → Display name**. Migration `0014_refresh_auth_display_names.sql` requeues prior sync checkpoints for this additional display field without changing player profiles or progress. Production application requires explicit review and authorization too.

## Promote all approved work

Only after the user explicitly requests live publication:

```sh
npm run release:status
npm run release:promote -- FULL_APPROVED_COMMIT_SHA
# Wait for GitHub Pages deployment, then:
npm run release:verify-live
```

Promotion checks that local/GitHub/hosted staging and the approved commit match, and that all live changes are ancestors of that candidate. It reuses passing automated checks for the same commit, repeats inexpensive service/version checks, checks production migration status read-only, and preserves a remote rollback tag and the previous API identity. It uploads/deploys the approved API code if needed and fast-forwards `main` to the exact staged commit. GitHub Pages continues using its existing main/root hosting; no hosting migration is required.

No staging database/account records are transferred. The command refuses unapplied production migrations: review/apply those explicitly under a separate approved migration before publishing. Historical migrations must not be edited. Frontend/API deployment spans two providers and is not an atomic transaction; API changes must remain compatible with the previous frontend during rollout. Breaking API changes require a deliberate staged migration/release plan.

`release:verify-live` checks normal public entry points, critical assets, every changed website asset and the production API/configuration hashes. A deployment delay or stale response fails verification rather than reporting success. Finish with scoped browser checks. Record the approved commit, rollback tag and outcome in the task. Never force-push main to roll back; use a reviewed source revert/hosting rollback and restore the recorded Worker version as appropriate. Production data is never reset as a release rollback.

The candidate workflow also rehearses the GitHub Pages Jekyll build without publishing. It checks that the output contains only the website files and existing generated URLs, and that every website source file is served byte for byte. For changes to `_config.yml`, wait for this check before promoting. After a live release that changes the exclusions, also check that representative excluded URLs such as `/package.json` and `/tests/site-shell.test.js` return 404, and that the maintenance page, old demo redirect and sound library remain reachable. If the exclusions cause a regression, revert the Pages configuration in a normal commit and verify the rebuilt site.

If an urgent fix is made on main, incorporate it into staging before its next deployment. After normal promotion, main/staging point at the same approved source; further work starts from there.

## Token and transfer efficiency

Prefer `release:status`, committed-snapshot checks and concise pass/fail receipts. The complete fast suite runs once per commit/Node version; identical API code/configuration is not redeployed. Uploads contain only tracked runtime assets, and Cloudflare deduplicates unchanged assets. Browser review is scoped to the change and reused until relevant changes invalidate it. A hundred small changes can accumulate in staging and be promoted once; do not rebuild the site manually from a conversational checklist.
