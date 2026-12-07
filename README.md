# GrazingTrack — Vite + React rewrite

This is now a **faithful port**, not just a scaffold — rebuilt directly
against your original `GrazeTrack-V2` source (`gt-map.js`, `gt-events.js`,
`gt-dashboard.js`, `gt-utils.js`, `gt-data.js`, `style.css`, `index.html`),
not reinvented from scratch. Where the two disagree, this README says so
explicitly.

## What's real (ported 1:1 from your source, not approximated)

- **Visuals**: `style.css` is copied wholesale from your repo — same
  light theme, same Inter font, same sidebar layout, same colours. Tailwind
  was removed; it was never part of the original and would have fought
  these styles.
- **Data model**: `Field`, `GrazingEvent`, `AnimalGroup` types match
  `gt-data.js` exactly (`areaHa`, `restTarget`, `maxAUperHa`, GeoJSON
  `geometry`, etc.). Fields include optional notes that are editable and
  included in GeoJSON and event CSV exports. Daily `MilkRecord` entries link a milking group, camp,
  date, litres produced, and number milked for per-animal comparisons.
- **Storage**: separate local records for fields, grazing events, animal
  groups, milk production, and the farm profile. Signed-in records are
  namespaced by Supabase Auth user ID.
- **Farm-specific workspace**: onboarding records the main farm type and a
  separate milk-tracking preference. Dairy farms enable milk tools by default;
  sheep, beef, goat, mixed, and other farms can opt in when relevant. Turning
  milk tracking off hides milk screens and farm-facing exports without deleting
  saved milk records; JSON backups continue to preserve all data.
- **Status/readiness logic**: `getStatus()` / `getReadinessPct()` in
  `src/lib/status.ts` share status classes (`grazing`/`ready`/`resting`/
  `danger`/`none`) and account for planned future events.
- **Area math**: `calcAreaHa()` in `src/lib/geo.ts` is the same spherical
  approximation formula as the original, not a Turf.js estimate.
- **Draw flow**: sidebar-driven Leaflet-Draw polygon tool (`Select`/`Draw`
  buttons arm/disarm a real `L.Control.Draw`, same shape options,
  dashed-while-drawing), name-the-field-after-drawing modal, same
  `Ctrl+Z`-simulated undo-last-vertex trick as the original.
- **Every modal**: Name field, Edit field (with the colour-swatch picker),
  Log Grazing Event (group-picker cards + manual entry + live stocking
  warning), Grazing History, Export/Backup, About, Animal Groups — all
  built from the actual markup/logic in `gt-map.js` / `gt-events.js` /
  `gt-dashboard.js`, using the real CSS class names throughout.
- **Dashboard**: KPI row, field-status grid, recent events table, stocking
  rates — ported from `renderDashboard()`. Dashboard density, weather, recent
  events, and stocking-rate visibility can be adjusted in System & data
  settings.
- **Farm weather**: current conditions and a three-day forecast with rain
  probability and rainfall amounts, fetched for the saved farm coordinates.
- **Farm map startup**: opens at the saved farm location instead of zooming
  to field bounds; location changes recenter the map immediately.
- **Export/import**: complete JSON backup and restore (including farm profile
  and workspace preferences), GeoJSON fields, events CSV, import, clear all
  data — ported from `gt-dashboard.js`.
- **Configurable PDF reports**: choose a date range and report sections, with
  monthly grazing and milk-production charts where applicable.

### One real bug fixed along the way
The original's "End Grazing" button has class `end-graze`, but its CSS rule
is `.end-graze-btn` — a typo that leaves the button unstyled in your live
app. Fixed here to `end-graze-btn` so it actually picks up the styling.

## Farm workflow and available tools

The workspace includes first-run farm setup, automatic paddock splitting,
boundary editing, a NASA GIBS/MODIS vegetation layer, grazing-pressure
visualization, a rest-based rotation planner, farm analytics, and printable PDF
reports. Milk tracking is configurable for the farm type; it can be hidden for
non-dairy operations without deleting saved records.

## Offline + sync architecture

- `src/lib/localStore.ts` is the only source of truth the UI reads from —
  every write is instant, synchronous `localStorage`, no network involved.
- `src/lib/sync.ts` debounces (2.5s) pushes and merges fields, events, groups,
  and milk records per record using `updatedAt`/`deletedAt`. Supabase RLS
  restricts each farm-data row to its owner; a database RPC checks the last-seen
  version before saving and the client merges stale edits before retrying.
- The Milk screen records a daily group total against a camp and compares
  animal-weighted litres per day. Camp averages are observational: feed,
  weather, herd composition, health and lactation stage can also affect yield.
  JSON backups, milk CSV exports, analytics and the PDF report include milk
  records.
- Farm data renders from local storage immediately. Network requests time out,
  and sync pulls run on reconnect and when a tab becomes visible.
- Supabase Auth handles email/password registration, login, recovery, OAuth
  provider sign-in and session refresh. Supabase Postgres stores farm data
  behind row-level security, with no Django API required by the frontend.
- Account settings show the signed-in email and farm, allow password updates,
  and provide sign-out.
- `vite-plugin-pwa` precaches the app shell and includes 192 px / 512 px
  install icons. Map tiles are not bulk-downloaded or cached because the
  configured public tile services do not grant offline download rights.
- A Supabase project and a reachable connection are required to sign in. Once signed in,
  farm data remains available offline and syncs when connectivity returns.

## Setup

1. In Supabase, create or select a project.
2. In **SQL Editor**, run [`sql/supabase_setup.sql`](./sql/supabase_setup.sql).
   It creates the farm-data table, owner-only RLS policies and the sync RPC.
   If the old Django tables are still in this same project, it also attempts to
   copy records to matching Supabase Auth users by email.
3. In **Project Settings → API**, copy the Project URL and publishable (or
   legacy `anon`) key into `.env.local` using the names in
   [`.env.local.example`](./.env.local.example). These browser values are
   publishable; **never use a service-role key in the frontend**.
4. In **Authentication → URL Configuration**, set the local Site URL to
   `http://localhost:5173` and add `http://localhost:5173/auth/callback` and
   `http://localhost:5173/reset-password` to the allowed redirect URLs. Add
   equivalent production HTTPS URLs before deployment.
5. In **Authentication → Sign In / Providers**, enable email/password and any
   desired OAuth providers. Google, Apple, and Microsoft (listed as Azure) are
   supported by the login screen. Add the Supabase callback URL shown on the
   provider settings page to the OAuth app at Google, Apple, or Microsoft.
   Provider secrets stay in Supabase; they do not belong in the frontend env.
6. Run the frontend:

   ```bash
   npm install
   cp .env.local.example .env.local
   # Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local
   npm run dev
   ```

The app no longer needs the Django server for authentication or data sync. The
`backend/` directory remains as the legacy backend during migration; don't
start it for the Supabase-backed frontend.

Before switching an existing installation, export a JSON backup from the app.
The SQL setup can copy old Django farm records only when the legacy Django tables
and matching Supabase Auth users already exist in the same project. Django
accounts do not automatically become Supabase Auth accounts. If the old data is
only in browser storage or a separate/local Django database, sign in with the
new Supabase account and restore the JSON backup from **System & data**.

## Notes

- Map tiles use public OSM and Esri services. Configure a provider with an
  explicit offline license before adding farm-area tile downloads.
- Map, analytics, and report views are lazy-loaded to keep the initial bundle
  smaller.
