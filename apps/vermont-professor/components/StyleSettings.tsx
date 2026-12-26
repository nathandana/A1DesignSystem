"use client";
import { useEffect, useState } from "react";
import {
  defaultBuying,
  type BuyingPreferences as Buying,
} from "../lib/store-preferences";
import { StorePicker, storeDrafts } from "./StorePicker";
import { garmentDetails } from "../lib/garment-details";
import { slotLabels, type Garment, type Workspace } from "../lib/wardrobe";
import {
  Button,
  ButtonContainer,
  Card,
  Heading,
  ErrorNote,
  Link,
  Paragraph,
  SelectField,
  Stack,
  TextField,
  TextareaField,
  jsonPost,
  useAction,
  type Actions,
} from "./ui";

type Correction = {
  id: string;
  prompt: string;
  answer: string;
  preferred: string;
  approvedForTraining: boolean;
};
export function StyleSettings({
  data,
  api,
  refresh,
}: Actions & { data: Workspace }) {
  const [examples, setExamples] = useState<Correction[]>([]),
    [prefs, setPrefs] = useState<Buying>(defaultBuying),
    [stores, setStores] = useState(() => storeDrafts(defaultBuying)),
    [buyingReady, setBuyingReady] = useState(false),
    [description, setDescription] = useState(""),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const task = useAction();
  useEffect(() => {
    let active = true;
    Promise.all([
      api<Correction[]>("style-studio?collection=corrections"),
      api<Buying | null>("style-studio?collection=shopping"),
    ])
      .then(([items, buying]) => {
        if (active) {
          setExamples(items);
          const initial = buying ?? defaultBuying;
          setPrefs(initial);
          setStores(storeDrafts(initial));
          setBuyingReady(true);
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [api]);
  const quiz = data.quiz;
  const outfit: Garment[] = [];
  if (quiz) {
    const rank = (g: Garment) => {
      const d = garmentDetails(g);
      const detail = [g.name, g.note, d.subcategory, ...d.tags]
        .join(" ")
        .toLowerCase();
      const axes = [
        quiz.scores.formality < 3
          ? /casual|tee|jogger|sneaker/
          : quiz.scores.formality > 3
            ? /formal|dress|tailored|blazer/
            : /casual|shirt|smart/,
        quiz.scores.silhouette < 3
          ? /fitted|slim/
          : quiz.scores.silhouette > 3
            ? /loose|relaxed|oversized/
            : /regular|straight/,
        quiz.scores.pattern < 3
          ? /solid|plain|tonal/
          : /stripe|print|check|pattern/,
        quiz.scores.contrast > 3 ? /bright|contrast|bold/ : /muted|tonal|soft/,
      ];
      return axes.filter((re) => re.test(detail)).length * 3 + (g.rating ?? 3);
    };
    const sorted = data.garments
      .filter((g) => g.available)
      .sort((a, b) => rank(b) - rank(a) || a.name.localeCompare(b.name));
    const base = sorted.find((g) => g.category === "one_piece");
    const separates = ["top", "bottom"].map((c) =>
      sorted.find((g) => g.category === c),
    );
    if (
      base &&
      (separates.some((p) => !p) ||
        rank(base) > Math.max(...separates.map((p) => (p ? rank(p) : 0))))
    )
      outfit.push(base);
    else outfit.push(...separates.filter((p): p is Garment => !!p));
    const shoes = sorted.find((g) => g.category === "shoes");
    if (shoes) outfit.push(shoes);
  }
  function apply(c: Correction, undo: boolean) {
    void task.run(async () => {
      const lines = data.learnedStyle.split("\n").filter(Boolean);
      const learned = undo
        ? lines.filter((l) => l !== c.preferred)
        : [...lines, c.preferred];
      await api("workspace", {
        ...jsonPost({
          profile: data.profile,
          previousLearnedStyle: data.learnedStyle,
          learnedStyle: learned.join("\n"),
        }),
        method: "PATCH",
      });
      await refresh();
      setNotice(undo ? "Preference removed." : "Style preference added.");
    });
  }
  return (
    <Stack gap={24}>
      {quiz && outfit.length > 0 && (
        <Stack as="section" gap={8}>
          <Heading as="h2">Your quiz outfit</Heading>
          <ul>
            {outfit.map((g) => (
              <li key={g.id}>
                {slotLabels[g.category]} ·{" "}
                <Link href={"/wardrobe/" + g.id}>{g.name}</Link>
              </li>
            ))}
          </ul>
        </Stack>
      )}
      {examples.length > 0 && (
        <Stack as="section" gap={12}>
          <Heading as="h2">Style corrections</Heading>
          {examples.map((c) => (
            <Card key={c.id}>
              <Stack gap={8} align="start">
                <Paragraph>{c.preferred}</Paragraph>
                <Paragraph size="sm" color="muted">
                  {c.approvedForTraining
                    ? "Approved training example"
                    : "Fit feedback"}
                </Paragraph>
                <ButtonContainer>
                  <Button
                    size="sm"
                    disabled={task.pending}
                    onClick={() =>
                      apply(
                        c,
                        data.learnedStyle.split("\n").includes(c.preferred),
                      )
                    }
                  >
                    {data.learnedStyle.split("\n").includes(c.preferred)
                      ? "Undo style update"
                      : "Use as a lasting preference"}
                  </Button>
                  <Button
                    size="sm"
                    variant="tertiary"
                    onClick={() =>
                      void task.run(async () => {
                        await api(
                          "style-studio",
                          jsonPost({ action: "remove-correction", id: c.id }),
                        );
                        setExamples(examples.filter((v) => v.id !== c.id));
                      })
                    }
                  >
                    Remove example
                  </Button>
                </ButtonContainer>
              </Stack>
            </Card>
          ))}
        </Stack>
      )}
      <Stack
        as="section"
        id="shopping-preferences"
        className="details-section"
        gap={12}
        align="start"
      >
        <Heading as="h2">Shopping preferences</Heading>
        <TextareaField
          label="Shopping request"
          hint="For example, add my local Goodwill for vintage and remove Amazon."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={1200}
          rows={2}
        />
        <Button
          variant="secondary"
          disabled={
            !buyingReady ||
            !description.trim() ||
            !data.aiEnabled ||
            task.pending
          }
          onClick={() =>
            void task.run(async () => {
              const form = new FormData();
              form.set("mode", "shopping_preferences");
              form.set("prompt", description);
              form.set(
                "preferences",
                JSON.stringify({
                  ...prefs,
                  stores: [
                    ...stores.presets,
                    ...stores.custom.map((s) => s.name),
                  ],
                  customStores: stores.custom,
                }),
              );
              const proposal = await api<Buying>("style-studio", {
                method: "POST",
                body: form,
              });
              setPrefs(proposal);
              setStores(storeDrafts(proposal));
              setNotice("Review the suggested preferences before saving.");
            })
          }
        >
          Apply shopping request
        </Button>
        <SelectField
          label="Preferred condition"
          value={prefs.condition}
          onChange={(e) => setPrefs({ ...prefs, condition: e.target.value })}
        >
          {["Either", "Prefer used", "Used", "New"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </SelectField>
        {(["minPrice", "maxPrice"] as const).map((key, i) => (
          <TextField
            key={key}
            type="number"
            min={0}
            step="0.01"
            label={i === 0 ? "Minimum price (USD)" : "Maximum price (USD)"}
            value={prefs[key]}
            onChange={(e) => setPrefs({ ...prefs, [key]: e.target.value })}
          />
        ))}
        <TextField
          label="Preferred brands"
          hint="Separate names with commas."
          value={prefs.brands.join(",")}
          onChange={(e) =>
            setPrefs({ ...prefs, brands: e.target.value.split(",") })
          }
        />
        {buyingReady && <StorePicker value={stores} change={setStores} />}
        <Button
          loading={task.pending}
          disabled={!buyingReady}
          onClick={() =>
            void task.run(async () => {
              const saved = await api<Buying & { lookupMessage?: string }>(
                "style-studio",
                jsonPost({
                  action: "shopping",
                  preferences: {
                    ...prefs,
                    brands: prefs.brands.map((s) => s.trim()).filter(Boolean),
                    stores: [
                      ...stores.presets,
                      ...stores.custom.map((s) => s.name.trim()),
                    ],
                    customStores: stores.custom,
                  },
                }),
              );
              setPrefs(saved);
              setStores(storeDrafts(saved));
              setNotice(saved.lookupMessage || "Shopping preferences saved.");
            })
          }
        >
          Save shopping preferences
        </Button>
      </Stack>
      {notice && <Paragraph role="status">{notice}</Paragraph>}
      <ErrorNote message={task.error || error} />
    </Stack>
  );
}
