import {
  editPieces,
  proposedGarments,
  type PlanChange,
} from "../../../lib/plan-edits";
import { readSizing } from "../../../lib/sizing-record";
import { fitContext } from "../../../lib/sizing";
import { applyShoppingRequest } from "../../../lib/store-changes";
import { discoverStores } from "../../../lib/store-discovery";
import {
  buyingPreferences,
  type BuyingPreferences,
} from "../../../lib/store-preferences";
import { readBuying } from "../../../lib/store-search";
import { suggestedRole } from "../../../lib/item-catalog";
import {
  importWishlist,
  saveWishlistSuggestion,
} from "../../../lib/catalog-lists";
import { shoppingAdvice } from "../../../lib/shopping";
import {
  addRecord,
  privateRecord,
  recentRecords,
} from "../../../lib/private-records";
import {
  bucket,
  check,
  endpoint,
  getGarments,
  requestTimeZone,
  usageClient,
} from "../../../lib/server";
import {
  completePlan,
  draftFields,
  planFields,
  studioAdvice,
  type Plan,
} from "../../../lib/studio";
import {
  AppError,
  dateField,
  field,
  garmentSelection,
  slots,
  wearerDay,
  uuidField,
  type Garment,
} from "../../../lib/wardrobe";
import { getForecast } from "../../../lib/weather";

export function GET(request: Request) {
  return endpoint(request, async (session) => {
    const { owner } = session;
    const collection = new URL(request.url).searchParams.get("collection");
    if (collection === "gaps") {
      const day = dateField(new URL(request.url).searchParams.get("day"));
      const list = await usageClient()
        .storage.from("vp-history-imports")
        .list(owner + "/gaps/" + day);
      check(list.error);
      return (list.data ?? []).map((f) => f.name.replace(/\\.json$/, ""));
    }
    if (collection === "plans") {
      type Record = Plan & { id: string; createdAt?: string };
      const [saved, suggestions] = await Promise.all([
        recentRecords<Record>(owner, "plans", 100),
        recentRecords<Record>(owner, "plan-ideas", 100),
      ]);
      const confirmed = new Set(saved.map((p) => p.id));
      const plans = [
        ...saved,
        ...suggestions
          .filter((p) => !confirmed.has(p.id))
          .map((p) => ({ ...p, suggestion: true })),
      ].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
      const today = wearerDay(requestTimeZone(request, session));
      if (!plans.some((p) => p.day >= today && !p.additionCategories))
        return plans;
      const catalog = (await getGarments(session)) as Garment[];
      return plans.map((p) =>
        p.day >= today && !p.additionCategories ? completePlan(p, catalog) : p,
      );
    }
    if (collection === "corrections")
      return recentRecords(owner, "corrections", 30);
    if (collection === "shopping") return readBuying(owner);
    throw new AppError(
      400,
      "Choose plans, corrections or shopping preferences.",
    );
  });
}
async function rememberIdea(owner: string, plan: Plan) {
  const idea = {
    ...plan,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  // Retain the suggestion before the tab can close. Only an explicit save creates wishlist items.
  await addRecord(owner, "plan-ideas", idea.id, idea);
  return { ...idea, suggestion: true };
}

export function POST(request: Request) {
  return endpoint(request, async (session) => {
    const { owner, db } = session;
    if (request.headers.get("content-type")?.includes("multipart/form-data")) {
      const form = await request.formData(),
        mode = form.get("mode");
      if (
        mode !== "garment" &&
        mode !== "fit" &&
        mode !== "plan" &&
        mode !== "evaluate" &&
        mode !== "shopping_preferences"
      )
        throw new AppError(400, "Choose a stylist tool.");
      const brief = field(
        form.get("prompt") ?? "",
        "your prompt",
        1200,
        mode !== "fit" && mode !== "evaluate",
      );
      const image = form.get("photo");
      let photo = image instanceof File && image.size ? image : undefined;
      const catalog = (
        mode === "plan" || mode === "fit" || mode === "evaluate"
          ? await getGarments(session)
          : []
      ) as Garment[];
      const target = form.get("garment");
      const g = target ? catalog.find((g) => g.id === uuidField(target)) : null;
      if (target && !g) throw new AppError(404, "This garment is unavailable.");
      if (!photo && g?.photo_path) {
        const saved = await db.storage.from(bucket).download(g.photo_path);
        check(saved.error);
        photo = saved.data
          ? new File([saved.data], "garment", { type: saved.data.type })
          : undefined;
      }
      if ((mode === "fit" || mode === "evaluate") && !photo)
        throw new AppError(
          400,
          "Add a photo of the garment or outfit to evaluate it.",
        );
      const today = wearerDay(requestTimeZone(request, session));
      const chosen = form.get("day") ? dateField(form.get("day")) : null;
      let currentBuying;
      if (mode === "shopping_preferences") {
        const draft = form.get("preferences");
        if (typeof draft === "string" && draft.length > 18000)
          throw new AppError(400, "Shorten the shopping preferences.");
        currentBuying =
          typeof draft === "string"
            ? buyingPreferences(JSON.parse(draft))
            : await readBuying(owner);
      }
      const context = {
        currentShoppingPreferences: currentBuying,
        wearerSizing:
          mode === "fit" || mode === "evaluate"
            ? fitContext(await readSizing(owner))
            : undefined,
        today,
        chosenDate: chosen,
        forecast: chosen
          ? await getForecast(session.forecastLocation, chosen)
          : null,
        garment: g?.name,
        buyingPreferences:
          mode === "evaluate" ? await readBuying(owner) : undefined,
        corrections:
          mode === "fit" ? await recentRecords(owner, "corrections", 5) : [],
      };
      const row = await studioAdvice(
        session,
        mode,
        brief,
        catalog,
        context,
        photo,
      );
      if (mode === "garment") return draftFields(row);
      if (mode === "plan") {
        const plan = planFields(
          { ...row, day: chosen || row.day },
          catalog,
          today,
        );
        return rememberIdea(owner, plan);
      }
      if (mode === "fit" || mode === "evaluate") return row;
      return applyShoppingRequest(currentBuying!, row);
    }
    const body = await request.json();
    if (body.action === "shopping_chat" || body.action === "wardrobe_review") {
      await importWishlist(session, request);
      const [catalog, preferences, sizing] = await Promise.all([
        getGarments(session, "stylist"),
        readBuying(owner),
        readSizing(owner),
      ]);
      return shoppingAdvice(
        session,
        body.action,
        catalog as Garment[],
        body,
        preferences,
        undefined,
        fitContext(sizing),
      );
    }
    if (body.action === "shopping") {
      if (
        !body.preferences ||
        typeof body.preferences !== "object" ||
        Array.isArray(body.preferences)
      )
        throw new AppError(400, "Check your shopping preferences.");
      const prior =
        body.preferences.customStores === undefined
          ? await privateRecord<BuyingPreferences>(
              owner,
              "shopping-preferences.json",
            )
          : null;
      const draft = buyingPreferences({
        ...body.preferences,
        customStores:
          body.preferences.customStores ?? prior?.customStores ?? [],
      });
      const { prefs, message } = await discoverStores(session, draft);
      const saved = await usageClient()
        .storage.from("vp-history-imports")
        .upload(owner + "/shopping-preferences.json", JSON.stringify(prefs), {
          contentType: "application/json",
          upsert: true,
        });
      check(saved.error);
      return { ...prefs, lookupMessage: message };
    }
    if (body.action === "dismiss-gap") {
      const day = dateField(body.day);
      if (!slots.includes(body.slot))
        throw new AppError(400, "Choose a wardrobe category.");
      await addRecord(owner, "gaps/" + day, body.slot, { slot: body.slot });
      return { saved: true };
    }
    const id = uuidField(body.id);
    if (body.action === "likeness") {
      const outfit = uuidField(body.outfit);
      const checked = await db
        .from("vp_outfits")
        .select("id")
        .eq("owner_id", owner)
        .eq("id", outfit)
        .maybeSingle();
      check(checked.error);
      if (
        !checked.data ||
        !["Original references", "Additional references"].includes(body.choice)
      )
        throw new AppError(400, "Choose a view of an available outfit.");
      await addRecord(owner, "likeness", id, {
        id,
        outfit,
        choice: body.choice,
      });
      return { id };
    }
    if (body.action === "correct") {
      const correction = {
        id,
        prompt: field(body.prompt, "the original request", 1200),
        answer: field(body.answer, "the original advice", 3200, true),
        preferred: field(body.preferred, "your correction", 1200, true),
        approvedForTraining: body.approvedForTraining === true,
      };
      await addRecord(owner, "corrections", id, correction);
      return { id };
    }
    if (body.action === "remove-correction") {
      check(
        (
          await usageClient()
            .storage.from("vp-history-imports")
            .remove([owner + "/corrections/" + id + ".json"])
        ).error,
      );
      return { id };
    }
    if (body.action === "revise-plan") {
      const original =
        (await privateRecord<Plan>(owner, "plans/" + id + ".json")) ??
        (await privateRecord<Plan>(owner, "plan-ideas/" + id + ".json"));
      if (!original)
        throw new AppError(404, "This outfit plan is unavailable.");
      const today = wearerDay(requestTimeZone(request, session));
      const catalog = (await getGarments(session)) as Garment[];
      const base = planFields(
        { ...original, day: body.day, wishlistInterest: body.wishlistInterest },
        catalog,
        today,
      );
      const change: PlanChange = body.change ?? {};
      const prompt = field(change.prompt ?? "", "the adjustment", 600);
      let advice: Plan | undefined;
      if (change.fresh || prompt || change.swapIds?.length) {
        const pieces = [
          ...catalog.filter((g) => base.ids.includes(g.id)),
          ...proposedGarments(base),
        ];
        const names = (ids: string[]) =>
          pieces.filter((g) => ids.includes(g.id)).map((g) => g.name);
        const selected = change.ids
          ? [...catalog, ...proposedGarments(base)]
              .filter((g) => change.ids!.includes(g.id))
              .map((g) => g.name)
          : [];
        const request = change.fresh
          ? "Create a different outfit for this same occasion and date."
          : "Revise the current outfit. Change only what was requested. Keep selected pieces and replace each targeted item in its own category. " +
            prompt;
        advice = await studioAdvice(session, "plan", request, catalog, {
          today,
          chosenDate: base.day,
          occasion: base.occasion,
          forecast: await getForecast(session.forecastLocation, base.day),
          currentOutfit: pieces.map(({ name, category, color }) => ({
            name,
            category,
            color,
          })),
          keep: selected,
          replace: names(change.swapIds ?? []),
        });
      }
      const edited = editPieces(base, catalog, change, advice);
      const omitted = new Set(
        base.ids.filter((id) => !edited.ids.includes(id)),
      );
      const revised = planFields(
        edited,
        catalog.filter((g) => !omitted.has(g.id)),
        today,
      );
      return rememberIdea(owner, revised);
    }
    if (body.action === "save-plan") {
      const catalog = (await getGarments(session)) as Garment[];
      const today = wearerDay(requestTimeZone(request, session));
      const plan = planFields(body.plan, catalog, today);
      const draft = await privateRecord<Plan & { createdAt?: string }>(
        owner,
        "plan-ideas/" + id + ".json",
      );
      const saved = {
        id,
        ...plan,
        ...(draft?.createdAt && { createdAt: draft.createdAt }),
      };
      await addRecord(owner, "plans", id, saved);
      for (const name of plan.wishlistInterest ?? [])
        await saveWishlistSuggestion(
          request,
          session,
          name,
          plan.additionCategories?.[name] ?? suggestedRole(name),
          "planner",
        );
      return saved;
    }
    if (body.action === "schedule") {
      const plan = await privateRecord<Plan>(owner, "plans/" + id + ".json");
      if (!plan) throw new AppError(404, "This plan is unavailable.");
      if (plan.day < wearerDay(requestTimeZone(request, session)))
        throw new AppError(400, "A past plan can no longer be scheduled.");
      const existing = await db
        .from("vp_outfits")
        .select("id")
        .eq("owner_id", owner)
        .eq("id", id)
        .maybeSingle();
      check(existing.error);
      if (!existing.data) {
        const catalog = (await getGarments(session)) as Garment[];
        const planned = plan.additionCategories
          ? plan
          : completePlan(plan, catalog);
        const ids = garmentSelection(planned.ids, catalog);
        const saved = await usageClient().rpc("vp_store_outfit", {
          p_owner: owner,
          p_id: id,
          p_day: plan.day,
          p_occasion: plan.occasion,
          p_explanation: plan.reason,
          p_source: "stylist",
          p_ids: ids,
          p_forecast: await getForecast(session.forecastLocation, plan.day),
        });
        if (saved.error?.code !== "23505") check(saved.error);
      }
      return { id };
    }
    throw new AppError(400, "Choose a valid stylist action.");
  });
}
