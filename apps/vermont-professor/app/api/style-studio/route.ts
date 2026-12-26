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
  draftFields,
  planFields,
  studioAdvice,
  type FitAdvice,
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
  return endpoint(request, async ({ owner }) => {
    const collection = new URL(request.url).searchParams.get("collection");
    if (collection === "gaps") {
      const day = dateField(new URL(request.url).searchParams.get("day"));
      const list = await usageClient()
        .storage.from("vp-history-imports")
        .list(owner + "/gaps/" + day);
      check(list.error);
      return (list.data ?? []).map((f) => f.name.replace(/\\.json$/, ""));
    }
    if (collection === "plans") return recentRecords(owner, "plans", 100);
    if (collection === "corrections")
      return recentRecords(owner, "corrections", 30);
    if (collection === "shopping")
      return privateRecord(owner, "shopping-preferences.json");
    throw new AppError(
      400,
      "Choose plans, corrections or shopping preferences.",
    );
  });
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
      const context = {
        today,
        chosenDate: chosen,
        forecast: chosen
          ? await getForecast(session.forecastLocation, chosen)
          : null,
        garment: g?.name,
        buyingPreferences:
          mode === "evaluate"
            ? await privateRecord(owner, "shopping-preferences.json")
            : undefined,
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
      if (mode === "evaluate")
        return {
          ...draftFields(row),
          size: field(row.size, "the size", 100),
          condition: field(row.condition, "the condition", 200),
          fit: field(row.fit, "the fit assessment", 1200),
          advice: field(row.advice, "the purchase assessment", 1200),
        };
      if (mode === "plan")
        return planFields({ ...row, day: chosen || row.day }, catalog, today);
      if (mode === "fit")
        return {
          works: field(row.works, "what works", 1000, true),
          adjustment: field(row.adjustment, "the adjustment", 1000, true),
          uncertainty: field(row.uncertainty, "the photo limitations", 800),
          swapId:
            catalog.find((g) => g.available && g.id === row.swapId)?.id ?? "",
        } satisfies FitAdvice;
      return buyingPreferences(row);
    }
    const body = await request.json();
    if (body.action === "shopping_chat" || body.action === "wardrobe_review") {
      await importWishlist(session);
      const [catalog, preferences] = await Promise.all([
        getGarments(session, "stylist"),
        body.action === "wardrobe_review"
          ? privateRecord(owner, "shopping-preferences.json")
          : undefined,
      ]);
      return shoppingAdvice(
        session,
        body.action,
        catalog as Garment[],
        body,
        preferences,
      );
    }
    if (body.action === "shopping") {
      const prefs = buyingPreferences(body.preferences);
      const saved = await usageClient()
        .storage.from("vp-history-imports")
        .upload(owner + "/shopping-preferences.json", JSON.stringify(prefs), {
          contentType: "application/json",
          upsert: true,
        });
      check(saved.error);
      return prefs;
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
    if (body.action === "save-plan") {
      const catalog = (await getGarments(session)) as Garment[];
      const today = wearerDay(requestTimeZone(request, session));
      const plan = planFields(body.plan, catalog, today);
      await addRecord(owner, "plans", id, { id, ...plan });
      for (const name of plan.wishlistInterest ?? [])
        await saveWishlistSuggestion(
          session,
          name,
          suggestedRole(name),
          "planner",
        );
      return { id };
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
        const ids = garmentSelection(
          plan.ids,
          (await getGarments(session)) as Garment[],
        );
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
function buyingPreferences(raw: Record<string, unknown>) {
  const amount = (v: unknown) => {
    if (v === "" || v == null) return "";
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0 || n > 1e7)
      throw new AppError(400, "Use a positive price in USD.");
    return String(n);
  };
  const minPrice = amount(raw.minPrice),
    maxPrice = amount(raw.maxPrice);
  if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice))
    throw new AppError(
      400,
      "Maximum price must be at least the minimum price.",
    );
  const terms = (v: unknown) =>
    Array.isArray(v)
      ? [...new Set(v.map((s) => field(s, "the preference", 100, true)))].slice(
          0,
          24,
        )
      : [];
  return {
    condition: ["Used", "New", "Either", "Prefer used"].includes(
      String(raw.condition),
    )
      ? String(raw.condition)
      : "Either",
    minPrice,
    maxPrice,
    brands: terms(raw.brands),
    stores: terms(raw.stores),
  };
}
