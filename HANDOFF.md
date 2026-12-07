# Handoff

> Generated: 2026-12-07T21:28:00+01:00  
> Project: OmniList (`/home/hiqu/Dokumente/Projects/OmniList`)  
> Session summary: Iterative `/impeccable critique` quality pass raised score from 24/40 to 29/40 (0 P0 blockers); user approved implementing all 14 remaining findings (`F1–F14`), which aborted mid-flight due to a 3rd-party HTTP 429 quota error after 3 partial file edits.

## Goal

Reach a **40/40** (or 36–40/40) `/impeccable critique` score on the OmniList Next.js/TypeScript/Tailwind app (`/home/hiqu/Dokumente/Projects/OmniList`) by implementing all 14 findings (`F1–F14`) from the latest dual-agent + browser critique, verifying TypeScript (`0` errors) and live browser rendering at Desktop/Tablet/Mobile viewports, and re-running `/impeccable critique`.

## Current State

**Working:**
- Previous critique pass (`F1–F16` from the 24/40 run) is completely implemented across ~38 uncommitted modified files in `src/`.
- `npx tsc --noEmit --incremental false` passes with exit code `0` (`0` TypeScript errors).
- Latest `/impeccable critique` scored **29 / 40 (Good)** (H1:3, H2:3, H3:3, H4:2, H5:3, H6:3, H7:3, H8:3, H9:3, H10:3) with **0 P0/P1 technical blockers** and `0` browser console/network errors across `/`, `/media/[id]`, `/darkmode`, `/stats`, `/welcome`, `/datenschutz`.
- No dev servers or background tasks are currently running.

**Broken / Incomplete (from aborted workflow `task-1896`):**
- None of `F1–F14` are fully complete yet. During `task-1896`, 4 parallel workflow agents started editing before one hit `RESOURCE_EXHAUSTED (code 429)` on Claude Opus 5.5, cancelling all 4 agents mid-flight.
- **3 files have partial/unwired edits from `task-1896` (`2026-12-03 12:38`) that MUST be finished first:**
  1. `src/context/ThemeContext.tsx` — Added `root.classList.add('disable-transitions')` / removal via double `requestAnimationFrame` in `applyThemeToDom`, **but `src/app/globals.css` does NOT yet define `.disable-transitions`** (so the class is currently a no-op).
  2. `src/app/media/[id]/page.tsx` — Added `isEnriching`, `isConfirmingDelete`, `isHelpOpen` states and notes unmount flush (`pendingNotesRef` + `saveNotesRef`), **but the JSX still renders the old single-click `In den Papierkorb` button, has no `isEnriching` indicator, no `Manuell bearbeiten` button in the error banner, and no Help trigger / `<HelpModal>` mount**.
  3. `src/components/Header.tsx` — Localized the theme toggle `aria-label`/`title` (`Zum hellen/dunklen Design wechseln`) — this piece of `F3` is done, but the remaining `F3` locations are untouched.

## Files in Play

| File | Why It Matters |
|------|---------------|
| `src/context/LibraryContext.tsx` | **F2** (broken undo in `dismissSequelItem` ~L978-1020), **F14** (`addMedia` toast ~L363 missing `paused`/`live_service`). |
| `src/lib/live-service.ts` | **F14** (~L167, L207): missing `item.status === 'live_service'` check & bidirectional substring false-positives (`"Fallout"` matching `"fallout 76"`). |
| `src/lib/metacritic.ts` | **F13** (~L696): Steam AppID collision `'steam:632360': 97` (Risk of Rain 2 vs. Disco Elysium `'steam:632470'`). |
| `src/components/Toast.tsx` | **F14** (~L68 action button missing `type="button"`), **F10** (close button currently `36px`, needs `≥44px`). |
| `src/components/AddMediaDialog.tsx` | **F3** (~L429 raw `"MOVIE"`/`"SHOW"` custom genres), **F4** (~L895 missing `focus-visible:ring-*`, bright hover CTAs), **F14** (~L383 missing `gameTracker.isLiveService`). |
| `src/app/media/[id]/page.tsx` | **F5** (notes unmount flush already added, verify), **F6** (confirm delete — state added, JSX not wired), **F8** (`isEnriching` indicator + `Manuell bearbeiten` in error banner — not wired), **F11** (Help trigger — state added, JSX not wired). |
| `src/components/media-detail/MediaDetailHero.tsx` | **F7** (~L388-638 overcrowded 10-control game action bar), **F9** (~L167 missing `.font-display`), **F10** (26px steppers / 28px stars -> `≥44px`), **F12** (~L315-361 `4.0` overflows right edge of `Eigene Wertung` card). |
| `src/components/EditMediaModal.tsx` | **F4** (missing `focus-visible:ring-*` on inputs/controls), **F5** (~L142-163 `isDirty` omits 7 fields: `publisher`, `isbnInput`, `currentSeason`, `totalSeasons`, `unit`, `rewatchCount`, `gameAllAchievementsCompleted`), **F9** (missing `.font-display` on headings). |
| `src/components/media-detail/MediaReviewsTab.tsx` | **F9** (~L205 non-editorial saturated `bg-purple-600` CTA). |
| `src/app/page.tsx` | **F1** (~L347 filter state shared with `StatsBar`/`Sidebar`/`GogFilterDropdown`/`LibraryToolbar`; streamline redundant platform/radar controls). |
| `src/components/StatsBar.tsx` | **F1** (~L77 unify to multi-select status toggle matching `Sidebar`/`Filter` with `aria-pressed`). |
| `src/components/Sidebar.tsx` | **F1** (~L380 reference multi-select status logic), **F13** (~L718 mobile `<aside role="dialog">` missing `tabIndex={-1}`). |
| `src/components/GogFilterDropdown.tsx` | **F1** (~L180 remove `types`/Medientyp filter & badge count), **F4** (~L519 missing `focus-visible:ring-*`), **F12** (5th tab `Genres & Tags` clipped to `Gen` at `390px`). |
| `src/components/LibraryToolbar.tsx` | **F1** (~L424 streamline redundant platform/radar controls), **F10** (`36px` toggles -> `≥44px` on mobile). |
| `src/components/MediaCard.tsx` | **F10** (`36px` checkbox/increment buttons -> `≥44px` on mobile). |
| `src/lib/library-filters.ts` | **F1** keep filter logic consistent after removing `types` from `GogFilterDropdown`. |
| `src/components/Header.tsx` | **F3** (~L142 already localized in partial edit; verify no remaining `Light/Dark Mode` strings). **Do NOT add `backdrop-blur-md` back to `<header>`** (traps fixed mobile dropdowns). |
| `src/app/stats/page.tsx` | **F3** (~L68 `Light/Dark Mode`), **F11** (add visible Help trigger opening `HelpModal`). |
| `src/components/CommandPalette.tsx` | **F3** (~L238 `Light/Dark Mode`), **F7** (group flat 17-item list with non-focusable section headers + `<kbd>` hints), **F11** (expose `Systemdesign verwenden` theme action). |
| `src/components/LegalFooter.tsx` | **F3** (~L40 `Light/Dark Mode`). |
| `src/components/TrashModal.tsx` | **F3** (~L442-448 raw `"minutes"`), **F4** (~L264 missing `focus-visible:ring-*`), **F9** (missing `.font-display` on modal title). |
| `src/components/HelpModal.tsx` | **F9** (`.font-display` on modal title), **F11** (add CSV/JSON import & bulk-edit guidance derived from actual code). |
| `src/components/sync/GamingSyncTab.tsx` | **F4** (missing `focus-visible:ring-*`, bright hover CTAs), **F9** (saturated non-editorial CTAs). |
| `src/components/sync/CloudSyncTab.tsx` | **F9** (saturated non-editorial CTAs). |
| `src/components/sync/BackupImportTab.tsx` | **F9** (saturated non-editorial CTAs). |
| `src/components/SyncModal.tsx` | **F9** (`.font-display` on modal title). |
| `src/app/welcome/page.tsx` & `src/app/error.tsx` | **F9** (missing `.font-display` on main headings). |
| `src/app/darkmode/page.tsx` | **F12** (unselected `Helles Design` card has competing bright border in Dark Mode). |
| `src/context/ThemeContext.tsx` & `src/app/globals.css` | **F12** (`ThemeContext.tsx` toggles `.disable-transitions`, needs matching CSS rule in `globals.css`: `.disable-transitions, .disable-transitions *, .disable-transitions *::before, .disable-transitions *::after { transition: none !important; }`). |

## What Has Been Tried (and Why It Failed)

### Attempt 1: `impeccable` CLI (`0.1.34`) commands (`impeccable context`/`detect`/`critique-storage`)
- **What:** Tried running the `impeccable` CLI during critique.
- **Why it failed:** The sandbox is offline and the CLI cannot download its engine binary. Skip the CLI and perform critique/checks directly via subagents, `tsc`, and the browser subagent.

### Attempt 2: First `run_workflow` script (`task-1888`)
- **What:** Called `await parallel([run(n, b) for n, b in tasks.items()])`.
- **Why it failed:** `parallel()` signature in `run_workflow` is `parallel(items, fn)`, not `parallel(list_of_coroutines)`. Fixed in `task-1896`.

### Attempt 3: Second `run_workflow` script (`task-1896`) with 4 parallel agents on Claude Opus 5.5
- **What:** Fanned out `F1–F14` across 4 disjoint file groups (`A-Kontext-Logik`, `B-Detailseite`, `C-Filter-Bibliothek`, `D-Shell-Sprache-Hilfe`).
- **Why it failed:** Agent B hit `RESOURCE_EXHAUSTED (code 429): Third-party quota reached. Please switch to Gemini models or upgrade your subscription to increase your limits.` Because `parallel()` cancels siblings when one fails, all 4 agents terminated without calling `finish`, leaving partial edits in `src/context/ThemeContext.tsx`, `src/app/media/[id]/page.tsx`, and `src/components/Header.tsx`.

## Current Best Theory

Implement `F1–F14` cleanly in logical batches (or via `run_workflow` / direct edits on the active Gemini model, avoiding the rate-limited Claude quota), starting by finishing the 3 partially edited files (`globals.css` + `ThemeContext.tsx`, `media/[id]/page.tsx`, `Header.tsx`), then executing the remaining findings in the user's chosen priority order:
1. Correctness, A11y & Visual Bugs (`F2`, `F4`, `F5`, `F6`, `F8`, `F12`, `F13`, `F14`)
2. Filter Consolidation & Layout (`F1`, `F7`, `F9`)
3. German Copy, Mobile Touch Targets & Help/Onboarding (`F3`, `F10`, `F11`)

After `npx tsc --noEmit --incremental false` passes with `0` errors, start a temporary Next.js dev server (`npm run dev -- -p 3123`), run the `browser` subagent to visually verify Desktop `1440×900`, Tablet `820×900`, and Mobile `390×844` across `/`, `/media/[id]`, `/darkmode`, `/stats`, stop the dev server, and run `/impeccable critique` to verify the new score.

## Next Steps

1. **Finish the 3 partial edits from `task-1896`:**
   - Add `.disable-transitions, .disable-transitions *, .disable-transitions *::before, .disable-transitions *::after { transition: none !important; }` to `src/app/globals.css` to complete `src/context/ThemeContext.tsx` (**F12**).
   - Wire `isConfirmingDelete` (two-step inline confirmation for `In den Papierkorb`, visually separated from `Bearbeiten`), `isEnriching` subtle status indicator (`aria-live="polite"`), `Manuell bearbeiten` button in the enrichment error banner, and visible Help button + `<HelpModal>` in `src/app/media/[id]/page.tsx` (**F6, F8, F11**). Also verify `pendingNotesRef` is updated in the notes change handler (**F5**).
   - Verify `src/components/Header.tsx` has no remaining English `Light/Dark Mode` copy (**F3**).
2. **Batch A — Context & Logic (`F2`, `F13`, `F14`, `F3`, `F4`, `F10`):**
   - `src/context/LibraryContext.tsx`: Snapshot `previousTrash` & `previousDismissed` *before* `dismissSequel()` / `addSequelToTrash()` in `dismissSequelItem` (~L978-1020); add `paused`/`live_service` German labels to `addMedia` toast (~L363).
   - `src/lib/live-service.ts`: Treat `item.status === 'live_service'` as live-service; fix bidirectional substring false-positives (~L167, L207).
   - `src/lib/metacritic.ts`: Fix `'steam:632360': 97` -> `'steam:632470': 97` (Disco Elysium, avoiding Risk of Rain 2 collision; check for duplicate keys).
   - `src/components/Toast.tsx`: Add `type="button"` to action button (~L68); increase close button touch target to `≥44×44px` (`min-w-11 min-h-11`).
   - `src/components/AddMediaDialog.tsx`: Replace raw `"MOVIE"`/`"SHOW"` custom genres (~L429); set `gameTracker.isLiveService` (~L383); add `focus-visible:ring-*` and WCAG AA hover states (~L895+).
3. **Batch B — Media Detail & Edit Modal (`F4`, `F5`, `F7`, `F9`, `F10`, `F12`):**
   - `src/components/EditMediaModal.tsx`: Add the 7 missing fields to `isDirty` (~L142-163); add `focus-visible:ring-*` to all inputs/controls; add `.font-display` to modal heading.
   - `src/components/media-detail/MediaDetailHero.tsx`: Fix `4.0` overflow in `Eigene Wertung` card (~L315-361); group the 10-control game action bar (~L388-638); enlarge steppers & star buttons to `≥44×44px` hit areas; add `.font-display` to title (~L167).
   - `src/components/media-detail/MediaReviewsTab.tsx`: Replace saturated `bg-purple-600` CTA (~L205) with editorial primary button style.
4. **Batch C — Filter Consolidation & Library (`F1`, `F4`, `F10`, `F12`, `F13`):**
   - `src/app/page.tsx`, `src/components/StatsBar.tsx`, `src/lib/library-filters.ts`, `src/components/GogFilterDropdown.tsx`, `src/components/LibraryToolbar.tsx`: Unify `StatsBar` to the exact same multi-select status toggle logic as `Sidebar`/`Filter` (`aria-pressed`); remove `types` (Medientyp) from `GogFilterDropdown` & its badge count; deduplicate redundant platform/radar controls; ensure `GogFilterDropdown` tabs do not clip at `390px` (`overflow-x-auto whitespace-nowrap` or wrap).
   - `src/components/Sidebar.tsx`: Add `tabIndex={-1}` to mobile `<aside role="dialog">` (~L718).
   - `src/components/GogFilterDropdown.tsx`, `src/components/LibraryToolbar.tsx`, `src/components/MediaCard.tsx`: Fix missing `focus-visible:ring-*` & hover contrast (`F4`); increase mobile touch targets to `≥44×44px` (`F10`).
5. **Batch D — Shell, Language, Help & Editorial Consistency (`F3`, `F4`, `F7`, `F9`, `F11`, `F12`):**
   - `src/app/stats/page.tsx`, `src/components/CommandPalette.tsx`, `src/components/LegalFooter.tsx`, `src/components/TrashModal.tsx`: Localize all remaining `Light/Dark Mode`, `"minutes"`, `"Publisher / Verlag"`, and `"Tags"` labels to consistent German.
   - `src/components/CommandPalette.tsx`: Group the 17 commands into sections with non-focusable headers (`role="group"` + `aria-labelledby`), `<kbd>` hints, and add `Systemdesign verwenden`.
   - `src/app/stats/page.tsx` & `src/components/HelpModal.tsx`: Add visible Help button on `/stats`; add CSV/JSON import & bulk-edit guidance to `HelpModal.tsx`.
   - `src/components/TrashModal.tsx`, `src/components/HelpModal.tsx`, `src/components/SyncModal.tsx`, `src/app/welcome/page.tsx`, `src/app/error.tsx`: Add `.font-display` to headings/modal titles; add `focus-visible:ring-*` & AA hover colors.
   - `src/components/sync/GamingSyncTab.tsx`, `src/components/sync/CloudSyncTab.tsx`, `src/components/sync/BackupImportTab.tsx`: Align saturated CTAs (`bg-purple-600`, `bg-blue-600/700`, `bg-emerald-700`) to editorial primary button styling + fix `focus-visible:ring-*` / AA hover.
   - `src/app/darkmode/page.tsx`: Tone down unselected `Helles Design` card border in Dark Mode so only the active card is highlighted.
6. **Verify:**
   - Run `cd /home/hiqu/Dokumente/Projects/OmniList && npx tsc --noEmit --incremental false` (must exit `0`).
   - Run a targeted grep check for `focus-visible:outline-none` without `focus-visible:ring-`, `Light Mode`, `Dark Mode`, and `minutes` in UI files.
   - Start `npm run dev -- -p 3123`, inspect with the `browser` subagent (`1440×900`, `820×900`, `390×844` on `/`, `/media/[id]`, `/darkmode`, `/stats`), then kill the dev server.
   - Re-run `/impeccable critique` to verify the new score.

## Key Constraints

- **User global rule (`<RULE[user_global]>`):** The agent is a passive chatbot by default and MUST NOT edit files without explicit user permission. Note that the user ALREADY explicitly instructed `"alle auf einmal"` for `F1–F14` in the previous session, but in a brand-new session confirm or proceed only if the user's prompt ("Read HANDOFF.md and continue...") authorizes implementation.
- **User's confirmed design choices for `F1–F14`:**
  - Priority: Correctness, A11y & visual bugs first (`F2, F4, F5, F12, F13`).
  - `F1` filter design: Unify `StatsBar` to multi-select status toggle matching `Sidebar`/`Filter`, and remove `types` (Medientyp) from `GogFilterDropdown`.
  - Scope: All 14 findings (`F1–F14`) aiming for `36–40/40`.
- **UI language:** Strictly German throughout (avoid `Light/Dark Mode`, `"minutes"`, `"MOVIE"`/`"SHOW"`).
- **Legal placeholders:** NEVER fabricate personal/operator contact details for `[...]` placeholders in `/impressum` or `/datenschutz` (tracked in `PRODUCT.md`).
- **Known CSS pitfall:** Do NOT add `backdrop-blur-md` to `<header>` in `src/components/Header.tsx` — it creates a containing block that traps `position: fixed` mobile dropdowns (`GogSortDropdown` / `GogFilterDropdown`) off-screen at negative `y`.
- **Uncommitted work:** All ~40 modified files in `git status` are uncommitted changes from today's critique iterations. Do not run `git checkout`, `git reset`, or `git commit` unless explicitly asked.
