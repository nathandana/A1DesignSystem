# Vermont Professor

The private morning stylist is a standalone Next.js and TypeScript application in `apps/vermont-professor`. The daily tabs in Stylist give the zoomable outfit illustration 40% of the column space and the outfit details 60%. Phones show the illustration first, followed by the details. The forecast sits directly under the dated headline. Each garment has its own row in the pieces list, including inner layers, hats and accessories. The description follows the pieces. History shows each confirmed wear with its own zoomable illustration, garment names by category and feedback. Open older entries by date. If a historical outfit has no image, **Create illustration** uses its logged pieces and the selected reference photos. Settings holds personal style, learned preferences, weather location, image instructions and reference photos. Wardrobe manages the owned inventory, availability, notes, private photo galleries, cover photos and personal categories. [Delivery plan](vermont-professor-roadmap.md)

## Design system

The application uses the published A1 React library and its Heritage theme. Top Header provides navigation on tablets and desktops. Its Settings menu includes Settings, My reports and Sign out. On phones, the A1 Bottom Drawer has direct links to Stylist, Wardrobe and History. More opens Wishlist, Shopping, Settings, My reports, Report and Sign out. Guests have links to the Professor home page and their A1 account. Wishlist reads the signed-in wearer’s spreadsheet candidates with larger product images. Each card’s overflow menu offers Edit item, Search stores, Add to wardrobe, Add to shopping list and Delete item. Shopping stores purchase checkmarks. The photo evaluator estimates brand, size, fit and condition from the evidence supplied, then offers to save the reviewed garment to Wardrobe. History uses a Card for each worn or skipped outfit. Today shows the stylist’s note beneath the garments in a small blockquote. Wardrobe and Wishlist share a responsive grid with two cards per row on phones, three on tablets and four on desktop. Their square product photos are capped at 15rem and show the whole garment. Cards in each row share a height. The form fields, dialogs, buttons, status messages, headings and responsive grids use the shared components. The Next.js root imports A1 tokens, themes and color-scheme CSS in package order. PostCSS resolves the package’s breakpoint definitions.

On phones, the daily Stylist tabs show a full-width portrait immediately below the tab strip when an outfit preview is available. Zoom, edit image instructions and refresh use small A1 icon buttons at the bottom right of the portrait on all screen sizes. The image description identifies it as AI-generated. The outfit actions follow the pieces and stylist’s note. They scroll with the details and keep their text labels at every screen size. Mobile pages reserve space for the navigation bar and the device’s bottom safe area. The browser tab uses the Heritage olive and cream V favicon.

The local stylesheet handles the wordmark, editorial image crops and fabric swatches. These depend on the wardrobe’s photography, so they live in the app. Its olive and burgundy accents derive from Heritage color tokens. The browser smoke test checks the rendered A1 components and garment-photo flow across phone, tablet and desktop sizes. [A1 React setup guide](../guidelines/setup.md)

## Accounts and data

Use the same Supabase project and email/password account as a1design.app. The Professor subdomain establishes its own session. Password recovery opens the A1 account page. A verified A1 identity also needs an enrolled `vp_members.user_id`. Sign-in alone grants no wardrobe access.

The Next.js API verifies the bearer token with Supabase Auth and uses the caller’s token for wardrobe queries and private storage operations. Supabase enforces membership and ownership on the rows and the `vp-garments` bucket. Photos use signed URLs valid for an hour. New uploads from the form are resized in the browser. Public editorial photography is independent of the garment catalog. Wardrobe cards use the selected cover photo, with a color swatch for a garment awaiting photography.

History can also display a private import from the wearer’s ChatGPT conversations. Fit checks, plans and ideas retain their source dates and piece names. Only confirmed wears count toward garment wear totals. Store the account’s outfits.json under its user ID in the private vp-history-imports bucket. Photos belong in its history-preview folder in vp-garments. The authenticated History endpoint reads the signed-in member’s import and issues short-lived image links.

Each outfit links to actual garment IDs. Saving a swap creates a new outfit. Confirming a wear captures the final garment IDs, names and categories in one transaction. Retrying the same confirmation returns the existing wear. Changing a garment later preserves its historical name. The browser supplies the wearer’s local date.

## Local setup

Use Node.js 24 and npm. From the repository root, install the app’s pinned dependencies.

```sh
cd apps/vermont-professor
npm ci --workspaces=false
cp .env.example .env.local
npm run dev
```

Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` to the A1 project URL and its publishable or anon key. Set `SUPABASE_SERVICE_ROLE_KEY` and `OPENAI_API_KEY` in the local environment and in the dedicated Netlify project’s function environment. Only the Supabase URL and publishable key reach the browser. The service role handles the AI usage ledger and administrative import and recovery commands.

Apply the SQL files under `supabase/migrations` in numerical order to the A1 project. Each migration is transactional. The first creates the namespaced tables, policies, outfit operations and private storage bucket. The second adds administrative export and restore. The third adds full inventory imports, hats and accessories, separate AI illustrations and private image jobs. The fourth adds editable brand and star rating fields and fills them from previously imported inventory. Apply each file once through the linked Supabase CLI or SQL editor.

## Inventory and garment images

In Wardrobe, **Import wardrobe** accepts a CSV export of the Inventory tab. It matches rows marked Owned by Item ID, adds new garments and refreshes source descriptions and materials. Reimporting preserves the wearer’s saved names, notes, availability, original photos and illustrations. The wardrobe includes underwear, socks, one-pieces and other items. Migration 010 stores each distinct garment in dressing order and allows any number of pieces in the same category. A complete outfit has footwear and either a top and bottom or a one-piece. Each confirmed wear keeps its full item list.

In **Add garment** and **Edit garment**, **Brand** suggests existing brands from the wearer’s wardrobe and accepts a custom name. **Star rating** uses a slider with an **Unrated** stop and half-star detents from one to five stars. **Category** offers the wardrobe categories as a single-select A1 Choice Group. Import reads the spreadsheet’s Brand and Garment affinity columns, including labels such as “4 Favorite” and half-star scores such as 3.5. Blank and unassessed scores appear as **Unrated**. Reimport updates each field if it still matches the last imported value. It preserves local corrections and skips a preference column omitted from the CSV. Wardrobe search includes the saved brand. **Sort wardrobe** orders the filtered garments by name, rating or most recent confirmed wear, in either direction. Never-worn garments lead the oldest-first order. Unrated garments follow rated ones. Migration 009 calculates last-worn dates from the wearer’s full history.

**Open full details** opens the large photo gallery, materials, subcategory, style tags and fit feedback. Upload multiple private photos and choose the cover. Both detail views use the cover, another gallery photo or an existing saved garment image, in that order. For a saved illustration, **Suggest illustration edits** accepts a correction, a reference photo or both from the quick preview and the full gallery. The image worker uses the existing illustration and replaces it after the correction succeeds. Uploaded photos keep their original files. Add garment starts with a description and an optional photo, then an editable review. Manual entry is also available. **Create category** adds a private category that can be assigned to a garment while retaining its outfit role. Outerwear covers coats and outdoor jackets. Spreadsheet reimports preserve local material corrections, tags, gallery and category choices.

Run the administrative CSV import with the enrolled owner in `VP_OWNER_ID` and `node --env-file=.env.local scripts/import-inventory.mjs /private/path/inventory.csv`.

## Onboarding, fit and planning

At `/onboarding`, guests choose whom they are styling and answer four visual questions. They review and edit the brief before creating an account. Supabase attaches the answers to the new account at sign-up, including when confirmation happens on another device. Enrolled wearers can retake it in Settings. The daily stylist, Planner and Fit check read the saved preferences.

Fit check accepts a photo and offers a practical adjustment. Correct the advice, optionally approve the example for future training, or apply and undo it in Settings. The planner checks for footwear and a top and bottom or a one-piece before showing an outfit. It fills gaps with available garments or named suggestions the wearer can select for Wishlist. Today and Planner choose one pair of shoes and one waist belt per suggestion while retaining compatible layers. Confirmed wears can be corrected in History. Scheduling a plan places it on the chosen date. Confirm the wear separately. Migration 015 keeps additional private wearer documents behind the authenticated application routes.

## Personal reference photos and outfit previews

**Reference photos** in **Settings** is the wearer’s private library. The original reference photo URL opens this section. **Add photos** accepts one or several images and resizes them in the browser. Label each photo as full length, face, side, back or another view. The first upload becomes the default. Open any photo to rename it, replace it, make it the default or remove it. Removing the default selects another full-length view first. Library changes use A1 account ownership and private Supabase Storage.

**Today** automatically creates a full-length AI preview when the stylist suggests an outfit or the wearer saves or swaps pieces. OpenAI receives the default reference and the outfit’s garment images and details under the shared monthly budget. Adding the first reference also starts the current outfit’s missing preview. Opening Today picks up an existing outfit that still needs its first image. Reloads and concurrent visits share the same job and saved image. A saved future outfit becomes eligible for an automatic preview when its date is available in the Today or Tomorrow tab.

The worker uses original garment photos when available and falls back to saved illustrations. It keeps the main wearer photo at its uploaded resolution and groups supporting images. **Refresh preview** lets the wearer choose another main photo or additional views. A failed job shows the reason and a retry action.

Tap or click a detail in the saved **Outfit preview** to see it at actual size. Scroll or swipe to inspect other details, or choose **Fit image** to see the whole outfit. Keyboard users can open the magnifier, pan with the arrow keys and press Escape to return to Today.

**Image instructions** is available on the preview and on **Reference photos**. Save, revise or clear directions for future portraits, such as a preferred expression or a setting that fits the activity. **Save and refresh preview** applies the instructions to the current outfit using the named default photo. Saving instructions alone does not start another generation. The preview worker reads the wearer’s saved directions and the outfit’s occasion each time it prepares an image.

The fifth database migration adds the personal photo library, owner-scoped preview jobs and version 2 backups. The sixth coordinates automatic generation for the latest outfit of the day. Recovery includes the reference photos, default selection and saved outfit previews. Version 1 archives can still be restored. Use `--live-preview` to verify automatic generation for an existing outfit and a new combination with synthetic wearer photos. Add `--compare-views` for a manual refresh with two views.

## AI recommendations and spending

**Stylist** opens on **Today** before local noon and **Tomorrow** from noon onward. The four tabs use a large segmented control with a filled active tab. Both daily tabs are available all day. Choosing a tab keeps it selected on refresh and supports the browser’s Back button. **Future** opens the outfit planner and **Fit check** opens the photo evaluator. The previous planner and fit-check URLs open their corresponding tabs. At midnight the same outfit becomes today’s, and the wearer can log it as worn. A Netlify schedule runs at five minutes past the hour and starts checking at 5 a.m. in the wearer’s last known browser time zone. Until the wearer visits, the schedule uses their saved forecast city's time zone when available. Opening Today requests an outfit for the displayed date if one is missing. A per-member, per-day database claim coordinates concurrent visits and workers. An existing outfit takes precedence. The stylist uses the weekday, actual available pieces, preferences, ratings, recent wear feedback and the forecast. If the forecast is unavailable, the stylist skips weather claims. If the text model or its budget is unavailable, the daily worker can still choose available pieces using ratings and the forecast.

Future starts with a planning card and an empty result. A suggestion opens in the daily 40/60 layout with its illustration on the left and each owned or proposed piece on the right. The illustration starts automatically and stays with the saved plan. Migration 021 connects planner illustrations to the private image queue. The worker uses a wearer reference when available and makes a flat lay otherwise. Fit check starts with the same split, then shows the assessment and a **Redo fit check** action.

Wishlist and Shopping share a tabbed workspace at `/wishlist`. Shopping opens at `/wishlist?tab=shopping`. Both use the same responsive item cards and overflow menus. Shopping keeps its purchase checkboxes on the cards. The garment Brand field offers existing wardrobe brands and retains custom text through typing, focus changes and saving.

In **Settings**, use **Change weather location** to search for a city or US ZIP code and save a result. Today displays the saved location, forecast, temperatures and precipitation chance as plain text. Each account stores its own choice. [Open-Meteo forecast API](https://open-meteo.com/en/docs) · [Location search](https://open-meteo.com/en/docs/geocoding-api)

**Adjust outfit** opens on **Describe a change**. Quick changes add editable instructions to the draft. Checking one or more garments restricts replacements to those positions and clothing categories. Saving a change closes the dialog and returns focus to the updated outfit on Today. Today displays each piece in a compact card. Its overflow menu offers **Replace** and **Remove** on proposed outfits. Cards open garment details. The stylist receives the saved outfit and its ordered garments before the wearer’s latest request. When an inherited garment has been deleted or marked unavailable, an edit drops it from the new version. The stylist fills a missing essential with an available garment or a wishlist proposal. In **Choose pieces**, the wearer can select just a few garments and add optional instructions. The stylist keeps those garments and fills the remaining essentials. A complete manual selection saves directly unless the wearer includes instructions. Changes create an outfit version and leave the garment record intact. Naming a sweater changes that piece. If it is already selected, the correction updates the illustration and preserves the saved wear. **Choose pieces** opens the same outfit for manual editing, including multiple items per category and layer order. **New outfit** starts a fresh suggestion for the day using the forecast and learned preferences. An explicit recurring preference can update **Learned outfit preferences**. The wearer can review, edit or clear their notes in **Settings → Your style**. Image instructions are stored separately. Migrations 007, 008 and 013 support these flows.

**Alternates** groups replacement items by garment category. Each worn piece has its own selectors, including multiple pieces in the same category. It shows up to three alternatives using category, clothing role, rating and recent wear. When the wardrobe offers fewer than two choices, clearly labeled proposed items fill the gap. The wearer can pick several swaps and apply them together. The other pieces keep their order and only selected proposals enter Wishlist. Replace shows the same suggestions above its full category selector. Browsing suggestions requires no AI request.

Loading views use A1’s page-scale MessageEmptyState with a heading that identifies the work in progress. The daily stylist includes Choose pieces as an action while preparing an outfit.

**Version history** on Today lists the day’s saved suggestions, manual choices, adjustments, refreshed illustrations and restores. Each version includes its time, pieces and available illustration. Restoring creates a new version and reuses the saved illustration when available. Confirmed wears keep their original outfit. Migration 014 captures changes and adds earlier individually saved outfits to the list. Version 3 backups include version records and their image files. The restore command also reads earlier backups. Failed requests show the operation’s reason and a reference that can be matched to server logs.

The server sends the occasion, weekday, available forecast, style preferences, available garments with their brands and ratings, recent distinct days’ outfit requests and seven recent wear records to the OpenAI Responses API with `store: false`. For a new suggestion, the stylist supplies up to three distinct outfits that fit the brief. An explicitly requested available garment belongs in every option. The server validates the pieces and chooses one outfit with its own explanation. A manual outfit can be composed if the stylist is unavailable.

Only slots that differ between options affect the draw. With one differing slot and equal recent use, a one-star advantage doubles a garment’s selection weight. Unrated garments use the neutral three-star weight. Each appearance in the last four stylist suggestions reduces the score for this draw by a quarter star. When several slots differ, the server averages their scores. An outfit that is the only suitable choice is selected regardless of its rating. Availability is checked again when saving.

The pilot defaults to `gpt-4.1-mini` and a **$2 monthly limit per member**. The per-member limit can be overridden in the Netlify function environment for the UTC calendar month. Configure `VP_TEXT_MODEL`, `VP_MONTHLY_LIMIT_USD`, `VP_INPUT_USD_PER_MILLION` and `VP_OUTPUT_USD_PER_MILLION` in the function environment. Set both prices when changing models. The default pricing is $0.40 per million input tokens and $1.60 per million output tokens. Each request reserves a conservative upper bound before contacting OpenAI. The server settles the estimate using returned token counts and retains the reservation for an ambiguous provider timeout. [OpenAI model pricing](https://developers.openai.com/api/docs/models/gpt-4.1-mini)

History’s **Verify an outfit** action covers saved suggestions for a selected date, including outfits the wearer never logged. The wearer can accept the suggestion, record the garments actually worn, or skip the outfit. Garment-specific notes appear in the garment editor. Verification updates the confirmed wear and its last-worn dates together. A changed combination keeps its own illustration and uses the saved reference photo to generate one when needed. The stylist receives recent verified combinations and recent observations about each available garment. Migrations 011 and 012 add these capabilities. Existing suggestions and historical wear snapshots remain readable.

## Verify and publish

Run `npm test` and `npm run build` in the app directory. The opt-in smoke test below creates two temporary A1 test accounts, enrolls one, exercises the real API and removes both. The browser flag uses Chrome and runs keyboard-accessible form flows and focused accessibility scans on desktop and phone layouts. The live AI flag makes one billable outfit recommendation. Add `--live-images` to exercise CSV imports, live OpenAI generation and regeneration with text and a reference photo using the temporary account.

```sh
VP_VERIFY_URL=https://professor.a1design.app node --env-file=.env.local scripts/verify-pilot.mjs --live-ai --browser
```

For a focused live daily-stylist check, run `node --env-file=.env.local scripts/verify-daily-stylist.mjs` with `VP_VERIFY_URL` set to the draft or production URL. It creates a disposable wardrobe, exercises real forecast and text requests, checks concurrent daily visits and both kinds of preference, and removes its fixtures. Add `--image` to verify a billable image refresh with saved directions. Run `scripts/verify-outfit-reviews.mjs` with the same environment to check verification, garment feedback and its use in a future outfit. Its `--image` option generates an illustration of the actual historical combination.

Run `scripts/verify-outfit-edits.mjs all --ratio --compact` in the same environment to check the sweater correction, a fresh suggestion, manual editing, responsive column widths, the full garment list and an exact version restore. Add `--image` to generate a corrected illustration. The focused `versions` check also covers image reuse and stale or repeated restore requests.

Group small changes and test the batch locally. Publish verified logical batches to the dedicated Professor project and share the production link after each release. The dedicated Netlify project is `a1design-professor` (`54e9b1b2-3b75-4234-8b2c-c635111fc3c8`). For an authorized release, create a draft from the repository root and verify it before promoting the same deploy. The Netlify Next.js adapter packages the server routes.

```sh
netlify deploy --filter vermont-professor --site 54e9b1b2-3b75-4234-8b2c-c635111fc3c8 --context production
```

## Export and recovery

From the app directory, supply the verified A1 UUID in `VP_OWNER_ID`. Choose a new private directory for each export. The archive contains a consistent database snapshot and the bytes and checksums of its original photos and generated illustrations. A completed export contains `wardrobe.json`. Preserve the complete directory.

```sh
npm run backup -- export /private/path/new-backup
npm run backup -- restore /private/path/new-backup
```

Restore into an empty wardrobe for the original A1 identity after applying all migrations. The restore verifies ownership and photo checksums and restores relational data in one transaction. The live verification script checks this round trip using a temporary account, including a byte comparison of the restored photo.

The archive also includes garment galleries, private category and planning records, history and wishlist imports, extra preview views and the account style quiz. Run `scripts/verify-roadmap.mjs` against a draft with `VP_VERIFY_URL` to exercise guest sign-up, account isolation and the garment workflow. Its `--ai` and `--views` options exercise the live providers with a disposable account.

## Member reports

Report accepts a bug or feature request with the current page. Open it from More on a phone or from the header on a larger screen. My reports is available from the report dialog, the mobile More menu and the desktop Settings menu. Migration 016 stores submissions under the enrolled member and protects triage and release status from client writes. The local report monitor takes its authorized member from the private VP_REPORT_OWNER setting. It claims open reports, runs the coding agent in a dedicated checkout, runs tests, verifies the Netlify draft, pushes the release branch and promotes the verified site. If another release lands during verification, the monitor integrates it and tests a fresh draft before publishing. The report displays the release result. The LaunchAgent checks every five minutes when the signed-in Mac is awake. Check the queue without claiming a report with `node --env-file=.env.local scripts/report-monitor.mjs --check`.

## Item lifecycle

In Shopping, **Evaluate an item** opens the photo evaluator at `/shopping/evaluate`. The stylist recommends buying or skipping the item and explains why. If a key detail is missing, the stylist can suggest skipping it for now and say what to check. The purchase score ranges from 0 to 10 and reflects how well the piece suits the wearer’s wardrobe and buying preferences. The identification confidence percentage estimates how sure the stylist is of the item’s identity and includes the evidence for that estimate. **Add to wardrobe** opens the garment and its photo for review, with the recommendation and assessment in the editable notes.

Migration 017 gives every garment a date added and a catalog state. The wardrobe, wishlist, shopping checklist and evaluator share item IDs, private photos, categories and tags. A stylist suggestion can include proposed pieces. Saving the outfit and its new wishlist entries is transactional. Purchasing a piece keeps its identity, and a confirmed wear requires actual available pieces. A deletion removes an item from active lists and retains its historical snapshots. Migration 018 restores report and preview metadata in the same transaction as the catalog.

To install or refresh the macOS report monitor, set the private VP_REPORT_OWNER in the app environment and run `python3 scripts/install-report-monitor.py` with Node, Codex and Netlify on the path. Run `node --env-file=.env.local scripts/verify-report-monitor.mjs` to exercise the installed worker with a disposable member and a request that needs clarification. Each worker checks out the Professor app and its project guides.

Shopping preferences and custom store websites are private per member. Wishlist displays product links returned by a live search of the selected domains. Members can also open a retailer search directly. The listing search uses one web lookup with GPT-5.4 mini under the existing member spending limit. Its fee and model token usage are settled together. Check the flow with `VP_VERIFY_URL=<draft-url> node --env-file=.env.local scripts/verify-store-search.mjs --live`. [Web search pricing](https://developers.openai.com/api/docs/pricing#built-in-tools) · [Model pricing](https://developers.openai.com/api/docs/models/gpt-5.4-mini)

The Settings index links to individual pages for style, sizing, reference photos, image instructions, style corrections, shopping preferences and weather location. Existing Settings bookmarks open the matching page. In sizing, retail sizes and systems have preset choices with custom entry. Body measurements accept exact values in inches or centimeters. Garment entry and editing use size choices for the garment type.

Settings supports online stores, local locations and shops with both. Review natural-language changes before saving. Online store discovery verifies official sources and uses a native keyword search when one is available. The shopping search uses relevant retail sizes and the evaluator can compare supplied measurements and labels with the private sizing profile. An explicit shopping size takes precedence. Migration 019 links upgrade shopping requests to their original wardrobe garments and preserves the wear history of each piece.

Professor dialogs place their main actions in the A1 Dialog footer inside an end-aligned ButtonContainer. Footer submit buttons reference the active form, including when switching tabs.

Wardrobe cards, previews and full records use the same available image, with the uploaded cover first. Quick previews use the dialog width. Edit opens a dedicated page with a direct URL, and Save or Cancel returns to the originating view. File pickers use the Heritage field and secondary action tokens.

Migration 020 stores private per-garment care records, label photos and dated cleaning events. History confirmations and individual wear entries count once per day. A cleaning event resets the reminder, preserving earlier wear history. User instructions and reviewed care tags take precedence over imported care and material guidance. Cleaning intervals are editable reminders. Backups include label images and the care log. [Laundry basics](https://www.cleaninginstitute.org/cleaning-tips/clothes/laundry-basics) · [Denim care](https://help.levi.com/hc/en-us/articles/15463553339917-Denim-care-and-washing)
