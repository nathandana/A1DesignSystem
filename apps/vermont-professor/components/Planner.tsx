"use client";
import { useSearchParams } from "next/navigation";
import { useMobile } from "./useMobile";
import { AdjustOutfit } from "./DailyStylist";
import { OutfitAlternates } from "./OutfitAlternates";
import { OutfitPicker } from "./OutfitPicker";
import { proposedGarments, type PlanChange } from "../lib/plan-edits";
import { PlanPreview } from "./PlanPreview";
import { StylistSplit } from "./StylistSplit";
import { suggestedRole } from "../lib/garment-role";
import { wornCategory } from "../lib/outfit-overlaps";
import { LoadingState } from "./LoadingState";
import { useEffect, useState } from "react";
import {
  localDay,
  missingSlots,
  slotLabels,
  type Slot,
  type Workspace,
  type Outfit,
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
  IconButton,
  OverflowMenu,
  Grid,
  Swatch,
  MessageEmptyState,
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

type Saved = Plan & { id: string; suggestion?: boolean; createdAt?: string };
function eventDate(day: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(day + "T12:00:00"));
}
export function Planner({ data, api, refresh }: Actions & { data: Workspace }) {
  const mobile = useMobile();
  const [dialog, setDialog] = useState<"adjust" | "alternates" | null>(null);
  const [only, setOnly] = useState<string>();
  const [plans, setPlans] = useState<Saved[] | null>(null);
  const [draft, setDraft] = useState<Saved | null>(null);
  // Undefined opens the latest upcoming plan. Null explicitly starts a new one.
  const [selected, setSelected] = useState<string | null | undefined>(
    useSearchParams().get("plan") ?? undefined,
  );
  const [notice, setNotice] = useState(""),
    [loadError, setLoadError] = useState("");
  const generation = useAction(),
    management = useAction();
  const catalog = new Map(data.garments.map((g) => [g.id, g]));
  useEffect(() => {
    let active = true;
    api<Saved[]>("style-studio?collection=plans")
      .then((rows) => {
        if (active)
          setPlans((current) =>
            current
              ? [
                  ...current,
                  ...rows.filter((p) => !current.some((v) => v.id === p.id)),
                ]
              : rows,
          );
      })
      .catch((e) => {
        if (active) setLoadError(e.message);
      });
    return () => {
      active = false;
    };
  }, [api]);
  const plan =
    draft ||
    (selected === undefined
      ? plans?.find((p) => p.day >= localDay())
      : plans?.find((p) => p.id === selected));
  const editable =
    plan?.suggestion && (plan.day >= localDay() || draft?.id === plan.id)
      ? plan
      : null;
  const history = [...(plans ?? [])].sort((a, b) => b.day.localeCompare(a.day));
  function generate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    form.set("mode", "plan");
    setSelected(null);
    void generation.run(async () => {
      const generated = await api<Saved>("style-studio", {
        method: "POST",
        body: form,
      });
      openSuggestion(generated);
    });
  }
  function openSuggestion(generated: Saved) {
    setPlans((rows) => [
      generated,
      ...(rows ?? []).filter((p) => p.id !== generated.id),
    ]);
    setDraft(generated);
    setSelected(generated.id);
    setNotice("Saved to plan history.");
    requestAnimationFrame(() => document.getElementById("plan-title")?.focus());
  }
  const upcoming = plan && (editable || plan.day >= localDay()) ? plan : null;
  const proposals = upcoming ? proposedGarments(upcoming) : [];
  const outfit: Outfit | null = upcoming && {
    id: upcoming.id,
    day: upcoming.day,
    occasion: upcoming.occasion,
    explanation: upcoming.reason,
    source: "stylist",
    vp_outfit_pieces: [
      ...upcoming.ids.map((id) => ({
        garment_id: id,
        category: catalog.get(id)?.category ?? ("other" as const),
      })),
      ...proposals.map((g) => ({ garment_id: g.id, category: g.category })),
    ],
  };
  async function revise(change: PlanChange) {
    if (!upcoming) return;
    const generated = await api<Saved>(
      "style-studio",
      jsonPost({
        action: "revise-plan",
        id: upcoming.id,
        day: upcoming.day,
        wishlistInterest: upcoming.wishlistInterest,
        change,
      }),
    );
    openSuggestion(generated);
  }
  function alternates(id?: string) {
    setOnly(id);
    setDialog("alternates");
  }
  function reroll() {
    setNotice("");
    void management.run(() => revise({ fresh: true }));
  }
  function viewHistory() {
    document.getElementById("plan-history")?.focus();
  }
  const busy = management.pending || generation.pending;
  const adjustLabel = data.aiEnabled ? "Adjust outfit" : "Swap pieces";
  function newPlan() {
    setDraft(null);
    setSelected(null);
    setNotice("");
    requestAnimationFrame(() => document.getElementById("plan-title")?.focus());
  }
  const dialogProps =
    outfit && dialog
      ? {
          api,
          refresh,
          data: { ...data, day: outfit.day, proposedItems: proposals },
          close: () => setDialog(null),
        }
      : null;
  const editor = (
    <Card>
      <form onSubmit={generate}>
        <Stack gap={12}>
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
            loading={generation.pending}
            disabled={!data.aiEnabled}
          >
            Suggest an outfit
          </Button>
        </Stack>
      </form>
    </Card>
  );
  return (
    <Stack gap={24}>
      <Stack direction="row" align="center" justify="between" gap={8}>
        <Heading
          as="h1"
          id="plan-title"
          tabIndex={-1}
          size={{ xs: "lg", sm: "xl", lg: "xxl" }}
        >
          Outfit planner
        </Heading>
        {plan &&
          (mobile ? (
            <IconButton
              label="Plan another outfit"
              icon="add"
              variant="secondary"
              onClick={newPlan}
              disabled={busy}
            />
          ) : (
            <Button variant="secondary" onClick={newPlan} disabled={busy}>
              Plan another outfit
            </Button>
          ))}
      </Stack>
      {plan ? (
        <StylistSplit>
          <PlanPreview key={plan.id} plan={plan} api={api} />
          <Stack as="section" aria-label="Planned outfit" gap={16}>
            <Stack direction="row" justify="between" align="center" gap={8}>
              <Heading as="h2" size="lg">
                {plan.occasion}
              </Heading>
              {mobile && upcoming && (
                <OverflowMenu
                  label="Outfit options"
                  size="sm"
                  disabled={busy}
                  actions={[
                    { id: "adjust", label: adjustLabel, icon: "tune" },
                    ...(data.aiEnabled
                      ? [{ id: "new", label: "New outfit", icon: "add" }]
                      : []),
                    { id: "history", label: "Plan history", icon: "history" },
                  ]}
                  onAction={({ id }) => {
                    if (id === "adjust") setDialog("adjust");
                    else if (id === "new") reroll();
                    else viewHistory();
                  }}
                />
              )}
            </Stack>
            {editable ? (
              <TextField
                label="Planned date"
                disabled={busy}
                type="date"
                min={localDay()}
                value={editable.day}
                onChange={(e) => setDraft({ ...editable, day: e.target.value })}
              />
            ) : (
              <time dateTime={plan.day}>{eventDate(plan.day)}</time>
            )}
            <Grid
              role="list"
              aria-label="Planned outfit pieces"
              columns={{ xs: 1, sm: 2 }}
              gap={8}
            >
              {[
                ...plan.ids.map((id) => {
                  const g = catalog.get(id);
                  return {
                    key: id,
                    name: g?.name || "Unavailable wardrobe piece",
                    category: g ? slotLabels[wornCategory(g)] : "Wardrobe",
                    photo: g?.photo_url || g?.generated_url,
                    color: g?.color ?? "",
                    href: g ? "/wardrobe/" + id : "",
                    proposed: false,
                  };
                }),
                ...plan.additions.map((name) => ({
                  key: "addition:" + name,
                  name,
                  category:
                    slotLabels[
                      plan.additionCategories?.[name] ?? suggestedRole(name)
                    ],
                  photo: null,
                  color: "",
                  href: "",
                  proposed: true,
                })),
              ].map((piece) => (
                <Card
                  key={piece.key}
                  role="listitem"
                  className="outfit-piece-card"
                  actionsLabel={"Actions for " + piece.name}
                  actions={
                    upcoming && (
                      <OverflowMenu
                        label={"More actions for " + piece.name}
                        size="sm"
                        disabled={busy}
                        actions={[
                          {
                            id: "replace",
                            label: "Replace",
                            icon: "swap_horiz",
                          },
                          {
                            id: "remove",
                            label: "Remove",
                            icon: "remove_circle_outline",
                          },
                        ]}
                        onAction={({ id }) => {
                          if (id === "replace") alternates(piece.key);
                          else
                            void management.run(() =>
                              revise({
                                ids: outfit!.vp_outfit_pieces
                                  .map((p) => p.garment_id)
                                  .filter((id) => id !== piece.key),
                              }),
                            );
                        }}
                      />
                    )
                  }
                >
                  <Stack
                    className="outfit-piece-summary"
                    direction="row"
                    align="center"
                    gap={8}
                  >
                    {piece.photo ? (
                      <img className="piece-photo" src={piece.photo} alt="" />
                    ) : (
                      <Swatch color={piece.color} />
                    )}
                    <Stack gap={0} className="outfit-piece-label">
                      <Paragraph as="span" size="sm" color="muted">
                        {piece.category}
                        {piece.proposed ? " · Suggested addition" : ""}
                      </Paragraph>
                      {piece.href ? (
                        <Link href={piece.href}>{piece.name}</Link>
                      ) : (
                        <Paragraph as="strong" weight="semibold">
                          {piece.name}
                        </Paragraph>
                      )}
                    </Stack>
                  </Stack>
                </Card>
              ))}
            </Grid>
            <Paragraph>{plan.reason}</Paragraph>
            {upcoming && (
              <ButtonContainer>
                {!mobile && (
                  <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={() => setDialog("adjust")}
                    aria-haspopup="dialog"
                  >
                    {adjustLabel}
                  </Button>
                )}
                <Button
                  variant="secondary"
                  disabled={busy}
                  aria-haspopup="dialog"
                  onClick={() => alternates()}
                >
                  Alternates
                </Button>
                {!mobile && data.aiEnabled && (
                  <Button variant="secondary" disabled={busy} onClick={reroll}>
                    New outfit
                  </Button>
                )}
                {!mobile && (
                  <Button variant="secondary" onClick={viewHistory}>
                    Plan history
                  </Button>
                )}
              </ButtonContainer>
            )}
            {management.pending && (
              <Paragraph role="status">Updating your plan…</Paragraph>
            )}

            {editable && editable.additions.length > 0 && (
              <CheckboxGroup
                label="Which additions should be saved to Wishlist?"
                disabled={busy}
                hint="Selected additions are saved when you save the plan."
                options={editable.additions.map((a) => ({
                  value: a,
                  label: a,
                }))}
                value={editable.wishlistInterest ?? []}
                onChange={(choices) =>
                  setDraft({ ...editable, wishlistInterest: choices })
                }
              />
            )}
            {!editable && !!plan.wishlistInterest?.length && (
              <Paragraph size="sm">
                Wishlist interests · {plan.wishlistInterest.join(", ")}
              </Paragraph>
            )}
            <ButtonContainer>
              {editable ? (
                <Button
                  loading={management.pending}
                  onClick={() =>
                    void management.run(async () => {
                      const saved = await api<Saved>(
                        "style-studio",
                        jsonPost({
                          action: "save-plan",
                          id: editable.id,
                          plan: editable,
                        }),
                      );
                      setPlans((rows) => [
                        saved,
                        ...(rows ?? []).filter((p) => p.id !== saved.id),
                      ]);
                      setSelected(saved.id);
                      setDraft(null);
                      setNotice("Plan saved.");
                    })
                  }
                >
                  Save plan
                </Button>
              ) : (
                plan.day >= localDay() && (
                  <Button
                    variant="secondary"
                    disabled={
                      management.pending ||
                      plan.day < localDay() ||
                      Boolean(
                        missingSlots(
                          plan.ids.flatMap((id) =>
                            catalog.has(id) ? [catalog.get(id)!] : [],
                          ),
                        ).length,
                      )
                    }
                    onClick={() =>
                      void management.run(async () => {
                        await api(
                          "style-studio",
                          jsonPost({ action: "schedule", id: plan.id }),
                        );
                        setNotice("Outfit scheduled for " + plan.day + ".");
                      })
                    }
                  >
                    Use outfit on this date
                  </Button>
                )
              )}
            </ButtonContainer>
          </Stack>
        </StylistSplit>
      ) : (
        <StylistSplit>
          {editor}
          <section aria-label="Planned outfit">
            {generation.pending ? (
              <LoadingState title="Planning your outfit" />
            ) : !plans && !loadError && selected === undefined ? (
              <LoadingState title="Loading saved plans" />
            ) : (
              <MessageEmptyState
                scale="section"
                icon="calendar_today"
                title="No outfit planned yet"
                description="Describe an occasion to see an illustrated outfit and the pieces to wear."
              />
            )}
          </section>
        </StylistSplit>
      )}
      {notice && <Paragraph role="status">{notice}</Paragraph>}
      <ErrorNote message={generation.error || management.error || loadError} />
      {!!plans?.length && (
        <Stack as="section" gap={12} aria-label="Plan history">
          <Heading as="h2" id="plan-history" tabIndex={-1} size="md">
            Plan history
          </Heading>
          {history.map((p) => (
            <Card key={p.id}>
              <Stack
                direction="row"
                justify="between"
                align="center"
                gap={12}
                wrap
              >
                <Stack gap={0}>
                  <time dateTime={p.day}>{eventDate(p.day)}</time>
                  <Paragraph size="sm" color="muted">
                    {p.day < localDay()
                      ? "Past"
                      : p.day === localDay()
                        ? "Today"
                        : "Upcoming"}
                    {p.suggestion ? " · Suggested" : " · Saved"}
                    {p.createdAt &&
                      " · " +
                        new Date(p.createdAt).toLocaleString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                  </Paragraph>
                  <Heading as="h3" size="sm">
                    {p.occasion}
                  </Heading>
                </Stack>
                <Button
                  variant="secondary"
                  size="sm"
                  aria-label={"View plan for " + p.occasion}
                  disabled={
                    p.id === plan?.id ||
                    management.pending ||
                    generation.pending
                  }
                  onClick={() => {
                    setDraft(null);
                    setSelected(p.id);
                    document.getElementById("plan-title")?.focus();
                    setNotice("");
                  }}
                >
                  View plan
                </Button>
              </Stack>
            </Card>
          ))}
        </Stack>
      )}
      {outfit && dialogProps && dialog === "alternates" && (
        <OutfitAlternates
          {...dialogProps}
          outfit={outfit}
          only={only}
          onApply={(swaps) => revise({ swaps })}
        />
      )}
      {outfit &&
        dialogProps &&
        dialog === "adjust" &&
        (data.aiEnabled ? (
          <AdjustOutfit {...dialogProps} outfit={outfit} revisePlan={revise} />
        ) : (
          <OutfitPicker
            {...dialogProps}
            initial={outfit}
            occasion={outfit.occasion}
            saveSelection={(ids, prompt) => revise({ ids, prompt })}
          />
        ))}
    </Stack>
  );
}
