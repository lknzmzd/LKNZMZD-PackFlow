# LKNZMZD PackFlow 1.0.0

A browser-based shipping carton planner for small shops, fulfilment teams and anyone packing several products into one or more parcels. Available in English and German.

**[Cloudflare launch instructions](CLOUDFLARE.md) · [Google Search checklist](SEO.md) · [Sample order](PackFlow-example.csv)**

## Plan a shipment

1. Open the planner. The built-in order has six units, a suggested 50 × 36 × 26 cm carton, 73.6% interior utilization and a gross weight of 3.72 kg. Choose **New plan → Start empty** to keep the current box library and clear the draft.
2. Select **Box library**. Enter the inside measurements, tare, gross limit, wall thickness and cost of your available cartons. Disable out-of-stock sizes. The six default cartons and prices are examples.
3. Add items or import a CSV. Measure each product with its own wrapping. Enter the weight per unit. Choose any orientation, upright or fixed. Flag items that cannot support another piece.
4. Choose packing clearance per wall and whether to split the order. Under **Settings**, enter your carrier's divisor, rounding and rates. A zero rate shows just the carton cost. Currency changes the label without converting prices.
5. Use **Optimize packing**. The first priority is always to leave as few units as possible unpacked. Then choose the fewest cartons and smallest combined volume, or the lowest estimated cost. The comparison table also lets you force one size.
6. Drag or use arrow keys to turn the model. Use +, − and Home to zoom or reset. Inspect top and front views, isolate the items, play the packing steps, or select a row in **Packing list**. Check any omitted units before exporting.
7. Save a copy, or export the packing sheet as PDF, the selected carton as PNG, and items, parcel measurements or positions as CSV. Use **Saved plans → Backup & restore** for a full JSON copy.

## How to interpret results

- Coordinates begin at the inside back-left bottom corner. The first, second and third axes follow length, width and height. Displayed orientations are the packed orientations. The drawing leaves small visual seams between pieces.
- Each carton has a padding margin on all faces. There is no automatic gap between units. Space used divides product volume by full internal carton volume, including reserved space in the denominator.
- A deterministic heuristic tries up to four sorting and placement strategies per carton, compares runs using one carton size and may try a mixed-size run. A piece above the padded floor must fit entirely on a single supporting piece. The algorithm can miss feasible or cheaper layouts. Verify stability, real clearances, load limits and protective material physically.
- Estimated outside dimensions add two wall thicknesses per axis. The dimensional weight in kg is outside volume in cm³ divided by the user-supplied divisor. Each parcel uses the larger of gross and dimensional mass rounded up to its billing increment. Total estimate adds the box price, base charge and rate per billable kg for each packed parcel. The default 5,000 divisor and 0.5 kg increment are examples. Include packing material mass in your inputs. There is no live carrier integration.
- The model expects rigid rectangular pieces, an unlimited count of each enabled box and one currency. Maximums are 80 product rows, 250 pieces, 30 carton sizes, 5 m per side and 60 saved copies. Lengths use 0.1 mm resolution, weights use grams and prices use cents. PDF reports switch to tables only above 24 cartons.
- Data stays in this browser profile on this origin. There are no accounts, server-side order storage, ads, analytics or paid subscriptions. Keep a backup before clearing site data or switching browsers or domains. JSON restores replace the current draft and all snapshots. Sensitive data should stay out of public repository files.

## Import and export

Use a UTF-8 CSV with a header and records like those in [PackFlow-example.csv](PackFlow-example.csv). Required fields are `name,length,width,height,quantity`. Optional fields are `unit` (cm, mm, in), `weight`, `weight_unit` (kg, lb), `orientation` (auto, flat, fixed) and `no_stack` (yes, no). Absent weights default to zero and absent units use current settings. Use a file smaller than 1.5 MB. Item CSV is the reimport format. Formula-like text is prefixed with an apostrophe in CSV downloads. The position file explicitly marks any UNPACKED rows. Parcel exports use outside centimeters and kilograms.

## Local development

Use Node.js 24 and npm from the repository root.

```sh
npm ci
npm run check
npm run dry-run
npx wrangler dev
```

Open the local address reported by Wrangler. Re-run `npm run build` after source changes. The static output is in `dist/`. Use an HTTP server rather than opening the generated HTML file directly.

- `packing.mjs` implements geometry, validation and rates. `packing.test.mjs` includes seeded checks across mixed orders.
- `app.jsx`, `planner.jsx`, `editors.jsx`, `library.jsx` and `ui.jsx` provide the Preact interface. `preview.jsx` and `scene.mjs` handle canvas rendering and interaction.
- `files.mjs` handles local data and CSV. `report.mjs` loads the PDF generator on demand.
- `guides.mjs` supplies bilingual text. `build.mjs` bundles assets and generates pages. `verify.mjs` checks links and metadata.
- See `dist/licenses.txt` after building for dependency notices.
