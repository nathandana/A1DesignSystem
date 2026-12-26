"use client";
import { LoadingState } from "./LoadingState";
import { useEffect, useState } from "react";
import {
  localDay,
  missingSlots,
  slotLabels,
  type Slot,
  type Workspace,
} from "../lib/wardrobe";
import type { Plan } from "../lib/studio";
import { GarmentForm } from "./Wardrobe";
import {
  Button,
  ButtonContainer,
  Card,
  CheckboxGroup,
  ErrorNote,
  Heading,
  Link,
  Paragraph,
  Stack,
  TextareaField,
  TextField,
  jsonPost,
  useAction,
  type Actions,
  type Api,
} from "./ui";

export function WardrobeGaps({
  data,
  api,
  refresh,
  missing,
}: { data: Workspace; missing: Slot[] } & Actions) {
  const [wished, setWished] = useState<Slot[]>([]);
  const [dismissed, setDismissed] = useState<Slot[]>([]),
    [add, setAdd] = useState<Slot | null>(null);
  const task = useAction(),
    day = data.day;
  useEffect(() => {
    let active = true;
    api<Slot[]>("style-studio?collection=gaps&day=" + day)
      .then((v) => {
        if (active) setDismissed(v);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [api, day]);
  const options = [...missing];
  const wet = (data.forecast?.rainChance ?? 0) >= 65;
  if (
    (wet || (data.forecast?.lowF ?? 70) < 40) &&
    data.garments.length > 0 &&
    !data.garments.some((g) => g.available && g.category === "outerwear")
  )
    options.push("outerwear");
  const visible = options.filter((s) => !dismissed.includes(s));
  if (!visible.length) return null;
  const labels: Partial<Record<Slot, string>> = {
    outerwear: wet ? "Rain jacket" : "Warm coat",
    top: "Everyday top",
    bottom: "Everyday trousers or skirt",
    shoes:
      (data.forecast?.rainChance ?? 0) >= 50
        ? "Water-resistant shoes"
        : "Comfortable everyday shoes",
  };
  return (
    <Stack as="section" gap={12}>
      <Heading as="h2" size="md">
        Pieces to consider
      </Heading>
      {visible.map((s) => (
        <Card key={s}>
          <Stack gap={8} align="start">
            <Paragraph weight="semibold">
              {labels[s] ?? slotLabels[s]}
            </Paragraph>
            <Paragraph size="sm">
              Suggested addition · {slotLabels[s]}
            </Paragraph>
            <ButtonContainer>
              <Button size="sm" onClick={() => setAdd(s)}>
                Add to wardrobe
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={wished.includes(s) || task.pending}
                onClick={() =>
                  void task.run(async () => {
                    await api(
                      "catalog-items",
                      jsonPost({
                        action: "propose",
                        name: labels[s] ?? slotLabels[s],
                        category: s,
                      }),
                    );
                    setWished([...wished, s]);
                  })
                }
              >
                {wished.includes(s) ? "On wishlist" : "Save to wishlist"}
              </Button>
              <Button
                size="sm"
                variant="tertiary"
                disabled={task.pending}
                onClick={() =>
                  void task.run(async () => {
                    await api(
                      "style-studio",
                      jsonPost({ action: "dismiss-gap", day, slot: s }),
                    );
                    setDismissed([...dismissed, s]);
                  })
                }
              >
                Dismiss
              </Button>
            </ButtonContainer>
          </Stack>
        </Card>
      ))}
      <ErrorNote message={task.error} />
      {add && (
        <GarmentForm
          api={api}
          refresh={refresh}
          garments={data.garments}
          garment={null}
          customCategories={data.customCategories}
          draft={{ name: labels[add] ?? slotLabels[add], category: add }}
          close={() => setAdd(null)}
        />
      )}
    </Stack>
  );
}

type Saved = Plan & { id: string };
export function Planner({ data, api }: { data: Workspace; api: Api }) {
  const [plans, setPlans] = useState<Saved[] | null>(null),
    [plan, setPlan] = useState<Saved | null>(null),
    [notice, setNotice] = useState(""),
    [loadError, setLoadError] = useState("");
  const task = useAction(),
    catalog = new Map(data.garments.map((g) => [g.id, g]));
  useEffect(() => {
    let active = true;
    api<Saved[]>("style-studio?collection=plans")
      .then((rows) => {
        if (active) setPlans(rows);
      })
      .catch((e) => {
        if (active) setLoadError(e.message);
      });
    return () => {
      active = false;
    };
  }, [api]);
  function generate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    form.set("mode", "plan");
    void task.run(async () => {
      const generated = await api<Plan>("style-studio", {
        method: "POST",
        body: form,
      });
      setPlan({ ...generated, id: crypto.randomUUID() });
      setNotice("");
    });
  }
  const pieces = (p: Plan) => (
    <Stack gap={8}>
      {p.ids.length > 0 && (
        <>
          <Paragraph weight="semibold">From your wardrobe</Paragraph>
          <ul>
            {p.ids.map((id) => (
              <li key={id}>
                {catalog.get(id) ? (
                  <Link href={"/wardrobe/" + id}>{catalog.get(id)!.name}</Link>
                ) : (
                  "Unavailable wardrobe piece"
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {p.additions.length > 0 && (
        <>
          <Paragraph weight="semibold">Suggested additions</Paragraph>
          <ul>
            {p.additions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </>
      )}
    </Stack>
  );
  return (
    <Stack gap={24}>
      <Heading as="h1">Outfit planner</Heading>
      <form onSubmit={generate}>
        <Stack gap={12} align="start">
          <TextareaField
            name="prompt"
            label="What are you planning?"
            hint="For example, an outdoor graduation next Friday with dinner afterward."
            required
            rows={3}
            maxLength={1200}
          />
          <TextField
            type="date"
            name="day"
            min={localDay()}
            label="Use a specific date (optional)"
          />
          <Button
            type="submit"
            loading={task.pending}
            disabled={!data.aiEnabled}
          >
            Suggest an outfit
          </Button>
        </Stack>
      </form>
      {plan && (
        <Card>
          <Stack gap={12} align="start">
            <Heading as="h2" size="md">
              {plan.occasion}
            </Heading>
            <TextField
              label="Planned date"
              type="date"
              min={localDay()}
              value={plan.day}
              onChange={(e) => setPlan({ ...plan, day: e.target.value })}
            />
            {pieces(plan)}
            {plan.additions.length > 0 && (
              <CheckboxGroup
                label="Which additions should be saved to Wishlist?"
                hint="Selected additions are saved when you save the plan."
                options={plan.additions.map((a) => ({ value: a, label: a }))}
                value={plan.wishlistInterest ?? []}
                onChange={(choices) =>
                  setPlan({ ...plan, wishlistInterest: choices })
                }
              />
            )}
            <Paragraph>{plan.reason}</Paragraph>
            <Button
              loading={task.pending}
              onClick={() =>
                void task.run(async () => {
                  const saved = await api<Saved>(
                    "style-studio",
                    jsonPost({ action: "save-plan", id: plan.id, plan }),
                  );
                  setPlans([
                    saved,
                    ...(plans ?? []).filter((p) => p.id !== saved.id),
                  ]);
                  setPlan(null);
                  setNotice("Plan saved.");
                })
              }
            >
              Save plan
            </Button>
          </Stack>
        </Card>
      )}
      <Heading as="h2">Saved plans</Heading>
      {!plans && !loadError && <LoadingState title="Loading saved plans" />}
      {plans?.length === 0 && (
        <Paragraph color="muted">
          Your saved outfits for upcoming occasions will appear here.
        </Paragraph>
      )}
      {plans?.map((p) => (
        <Card key={p.id}>
          <Stack gap={12} align="start">
            <time dateTime={p.day}>{p.day}</time>
            <Heading as="h3" size="md">
              {p.occasion}
            </Heading>
            {pieces(p)}
            {!!p.wishlistInterest?.length && (
              <Paragraph size="sm">
                Wishlist interests · {p.wishlistInterest.join(", ")}
              </Paragraph>
            )}
            <Paragraph>{p.reason}</Paragraph>
            <Button
              variant="secondary"
              disabled={
                task.pending ||
                p.day < localDay() ||
                Boolean(
                  missingSlots(
                    p.ids.flatMap((id) =>
                      catalog.has(id) ? [catalog.get(id)!] : [],
                    ),
                  ).length,
                )
              }
              onClick={() =>
                void task.run(async () => {
                  await api(
                    "style-studio",
                    jsonPost({ action: "schedule", id: p.id }),
                  );
                  setNotice("Outfit scheduled for " + p.day + ".");
                })
              }
            >
              Use outfit on this date
            </Button>
          </Stack>
        </Card>
      ))}
      {notice && <Paragraph role="status">{notice}</Paragraph>}
      <ErrorNote message={task.error || loadError} />
    </Stack>
  );
}
