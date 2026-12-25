# Vermont Professor delivery plan

Reviewed Dec. 25, 2026. The private morning stylist is live. The next release should make the wearer’s existing garment records more useful across Today, fit feedback, planning and shopping. [Feature checklist](vermont-professor-todo.md) · [Application and deployment](vermont-professor.md)

## What changed since the first plan

| Earlier milestone | Evidence | Decision |
| --- | --- | --- |
| Try styling with 12 garments | The wearer found all three sample outfits viable. The live pilot has confirmed wears on one distinct date. | Keep the five-morning field trial running. The proposed measure is three of five suggestions worn with at most one swap each. Count verified wear on real mornings. |
| Ship the Wardrobe and Today screens | The app now has Wardrobe, Today, History and Settings, a private catalog with spreadsheet import, and illustrations for garments and outfits. | Treat the morning app and its account, storage, backup and monthly spending controls as the foundation. |
| Remove daily friction from weather, swaps and tracking | Today uses the saved location’s forecast and weekday, accepts natural-language adjustments and tracks individual layers, basics and accessories. History records what was worn and how it felt. | Keep date-specific planning and shopping as separate upcoming work. Device-assisted location setup is a small remaining improvement. |
| Add conversation and visualization | Outfit adjustments and image corrections work. One saved look can use several reference photos and produce a zoomable portrait. | Extend these capabilities to garment entry, fit assessment and additional output angles. The broader wardrobe question-and-answer idea remains optional. |
| Add check-ins, planning and shopping later | History verification covers changes, skipped outfits, garment notes and feedback on combinations. The wearer has now requested a planner, wishlist, store search and thrift advice. | Give those features named phases. Wishlist items need an identity before plans or store results can link to them. |

## Revised phases

| Phase | Scope | How to know it is ready |
| --- | --- | --- |
| **0. Daily stylist and wear history** · Live | Automatic suggestions, editable forecast location, full outfits, zoomable previews, natural-language or manual adjustments, fresh suggestions, outfit version history, wear verification, garment feedback and editable preferences. | Restore a previous suggestion with its pieces and illustration. Confirm an actual outfit, find it in History and see its feedback inform a later recommendation. Track the five-morning result separately. |
| **1. Garment records and entry** · Next | Add editable materials, subcategories and style tags, carry spreadsheet values across imports, and add a garment page with a large photo. Make a natural-language prompt with an optional photo the default way to add a garment, with manual entry available. | Import a blend, add a custom material, classify a sweater and find the same details after a repeat import. Create a garment by prompt and open it from its quick preview. |
| **2. Fit guidance and preview angles** | Assess one garment against the wearer’s fit and style, then assess a worn outfit and suggest a concrete adjustment. Let the wearer correct the advice. Compare reference inputs for likeness and generate switchable front, side and back outfit views. | Evaluate a real garment and outfit, save a correction, and recognize the same garments and layers in each view. |
| **3. Wishlist and future outfit planning** | Import items under consideration from the spreadsheet, retain their identity and include generated images. Use a natural-language planner to suggest owned items for a future date and offer missing pieces for the wishlist. | Plan an event, accept one proposed wishlist addition, and see it once after another spreadsheet import. The plan becomes a wear when the wearer confirms it. |
| **4. Shopping and thrifting** | Add editable preferences for used or new, price range, brands and stores, with AI help defining them. Search stores for a wishlist item. At a thrift store, use photos, label details, condition and asking price to advise on a purchase. | Compare relevant listings against saved preferences. Evaluate a photographed thrift find, with a clear account of which details the photo or lookup establishes. |
| **5. Style guidance and training evaluation** | Add the visual style quiz and editable style brief. Collect examples the wearer approves, then evaluate fine-tuning against the existing feedback-based stylist when enough examples exist. | Compare both approaches on held-out corrections and keep the one that better follows the wearer’s preferences. |

Phase 2 and the wishlist portion of Phase 3 can proceed independently once garment records support them. Store search depends on wishlist identity and shopping preferences. The image aspect ratios and generation placeholder can ship alongside Phase 1. Device-assisted forecast setup can ship separately.

## Suggested next step

**Ship editable materials from the spreadsheet as the first Phase 1 change.** The live wardrobe has 102 garments. Only 28 have a nonblank material in the imported material field, and the current importer stores it as one string. Materials already matter when choosing layers, assessing a garment and comparing a purchase.

1. Bring the existing material text into an editable multi-select. Offer common fibers such as cotton and wool, accept custom values, and preserve source descriptions such as blend percentages.
2. Verify an imported blend, a custom material and a garment with no material listed. Reimport the same rows and check that wearer corrections survive and values do not duplicate.
3. Pass the saved materials to the stylist and use the garment details workflow to check a real recommendation.

Keep gathering History verifications during this release. After five distinct mornings, review repeated swaps, skipped looks and comfort notes to decide whether fit guidance or wishlist planning should follow the catalog work.

## Revisit when the routine calls for it

The earlier plan also identified wardrobe-wide questions, evening reminders, calendar integration, iOS installation, a second pilot wearer, shared wardrobes, packing lists, subscriptions and a native client. Keep these as candidates when daily use demonstrates a need. [Original styling trial](../../../reports/vermont-professor/phase-0-styling-trial.md)
