# Vermont Professor to-do list

The checkboxes track shipped behavior and remaining work. The delivery plan explains the order, dependencies and the next release. [Delivery plan](vermont-professor-roadmap.md)

## Phase 0 — Daily stylist and wear history

- [x] **Daily outfit.** Prepare a suggestion using the local weekday and the forecast for the wearer’s editable city or ZIP code.
- [x] **Automatic daily weather.** Fetch the forecast for the wearer’s saved location and use it for the daily suggestion without asking them to enter weather conditions.
- [x] **Complete outfits.** Track underwear, socks, accessories, multiple pieces per category and their layering order.
- [x] **Catalog and History.** Import owned spreadsheet rows, store original and generated images, sort the wardrobe by wear, rating or name, and see the exact garments and illustration for a confirmed wear.
- [x] **Multiple reference photos.** Upload, name, replace and remove private reference photos. Choose a default full-length photo and select additional views for each preview.
- [x] **Daily wear preview.** Today opens with a full-body AI illustration and all selected garments. The portrait spans the screen on phones and has overlaid zoom, edit and refresh controls. It uses the default wearer photo and generates a new image after a swap. Refresh the preview to choose different reference views.
- [x] **Outfit and preview corrections.** Adjust the current outfit in natural language. Save persistent image instructions and refresh a preview with the correction.
- [x] **Outfit versions.** Start a fresh suggestion with New outfit, edit individual pieces in either Adjust outfit tab and restore an earlier version with its garments and saved illustration.
- [x] **Edit a piece from Today.** Select any item in the outfit to open its own dialog. From there, edit the garment’s wardrobe record or replace just that item. Preserve the other pieces and their layer order, and make the outfit change reversible in version history.
- [x] **Image aspect ratios.** Standardize the proportions of garment images and outfit previews across Today, Wardrobe and History. Preserve the full outfit in the lead image.
- [x] **Image generation placeholder.** Reserve the image space and show a loading animation while a garment or outfit illustration is generating. Respect the wearer’s reduced-motion setting.
- [x] **Remember preferences.** Carry explicit lasting clothing preferences forward and let the wearer review or clear them in Your style.
- [x] **Wear verification.** Record whether a suggestion was worn, changed or skipped, the actual pieces and how it felt. Carry garment notes and combination feedback into future suggestions.
- [ ] **Five real mornings.** Review five distinct days of confirmed outcomes and the reasons for swaps or skips. The initial pilot has one distinct confirmed date as of Dec. 25.

## Phase 1 — Garment records and entry

- [x] **Materials.** Let the wearer select multiple materials from common choices such as cotton, wool and linen, and type a custom material. Import materials from the wardrobe spreadsheet and update them on subsequent imports.
- [x] **Subcategories and tags.** Support subcategories such as Top → Sweater and Top → Tee. Let a garment carry multiple style tags, such as casual and formal.
- [x] **Garment details page.** Keep the dialog as a quick preview. Add an “Open full details” action leading to a dedicated page with a large garment photo and the complete record.
- [x] **Add a garment with AI.** Open Add garment with a natural-language prompt and an optional photo. Let the wearer review the proposed details before saving. Keep manual entry available as a secondary action.
- [x] **Weather setup without typing.** Offer to use the device’s location for a first forecast. Keep the city or ZIP editable in Settings.

- [x] **Private garment photos.** Upload several photos, choose a cover and remove individual images.
- [x] **Wardrobe organization.** Outerwear and personal categories are available on individual garment records.

## Phase 2 — Fit guidance and preview angles

- [x] **Garment evaluator.** Analyze an individual garment’s fit and style from a photo and the wearer’s style preferences. Explain what suits them and where the fit or styling could improve.
- [x] **Fit check.** Add a screen where you can take or upload a photo of what you’re wearing. Point out what works and suggest one concrete adjustment. When recommending a swap, name a piece from your wardrobe.
- [x] **Fit check feedback.** Extend corrections to fit checks when that screen is available.
- [ ] **Check likeness and fit.** Compare a preview using your full-length photo with one using the same photo plus a face or side view. Record which better matches your proportions and the garments.
- [x] **Multiple preview angles.** Generate front, side and back views of the same outfit and let the wearer switch between them while preserving the garments, layers and likeness across views.

## Phase 3 — Wishlist and future outfit planning

- [x] **Wishlist.** Give items the wearer is considering their own section. Import wishlist entries from the spreadsheet and include generated images for those items.
- [x] **Suggestions for gaps in a wardrobe.** When the available pieces leave a need unmet, such as shoes for rain, offer an optional new item or a generic suggestion such as waterproof shoes. Identify which pieces the wearer owns. From the suggestion, let them add the item to Wardrobe, save it to Wishlist or delete the suggestion from the outfit. Count it in wear history only when the wearer confirms what they wore.
- [x] **Future outfit planner.** Let the wearer describe a future date, event or activity in natural language. Suggest an outfit, distinguish owned pieces from suggested additions, and ask which additions to save to the wishlist.

- [x] **Item movement.** Put a proposed outfit piece on Wishlist, add wishlist entries to Shopping or Wardrobe, and move or delete wardrobe items. Preserve date added, tags, category and photos.

## Phase 4 — Shopping and thrifting

- [x] **Shopping preferences.** Add Settings for used versus new, price range, preferred brands and preferred stores. Let the AI help the wearer work out those preferences, and save them. Apply them to live Wishlist searches.
- [x] **Sizing and upgrades.** Save regional clothing and shoe sizes, body measurements and fit preferences in Settings. Use them in Shopping and photo evaluations. Tag an owned garment as an upgrade candidate to track a preferred replacement with a link to the original.
- [x] **Store search.** Compare linked product listings from the wearer's selected stores. Settings offers Poshmark, eBay and Depop for resale, Amazon for new items and custom stores. Searches respect the selected condition, brands and price range.
- [x] **Photo shopping evaluator.** Photograph the item or label, review visible brand, size, condition, fit and purchase advice, and save the reviewed garment and photo to Wardrobe.
- [ ] **External thrift lookup.** Let the wearer photograph an item in a store, including its label. Look up identifying details, help assess the brand, size and visible condition, and advise whether it is worth buying at the asking price for their style and wardrobe. Ask for details the photo or listing cannot establish.

- [x] **Garment care.** Save private wash tags, reviewed label text, custom care and material guidance. Count confirmed outfit and individual wear days, record cleaning and show an editable wear-based reminder.

## Phase 5 — Style guidance and training evaluation

- [x] **Style advisor.** Create a short visual quiz with a repeatable scoring method. Use the same five-point scales for formality, silhouette, color contrast and pattern. Map the scores to an editable style brief and an example outfit from your wardrobe. Use ongoing feedback to propose specific updates you can accept or undo.
- [x] **Approved examples.** Store the original fit request, response and preferred answer with opt-in training consent. Export separate training and evaluation groups.
- [ ] **Train from corrections.** Keep examples you approve for training, including the original request, the AI response and your preferred response. Once enough examples accumulate, try supervised fine-tuning. Compare it with the current stylist on a separate set of examples and adopt it only if it follows your preferences more reliably.

## Reports

- [x] Submit bugs and features from the header and follow the status in My reports. The owner-scoped local monitor evaluates new requests, tests changes on a draft and publishes verified release batches.
