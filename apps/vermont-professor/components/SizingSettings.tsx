"use client";
import { LoadingState } from "./LoadingState";
import { useId, useEffect, useState } from "react";
import { retailSizeOptions, sizingSystems } from "../lib/retail-sizes";
import { SizeSelect } from "./SizeSelect";
import {
  bodyFields,
  sizeGroups,
  displayMeasure,
  measurementCm,
  type Sizing,
} from "../lib/sizing";
import {
  Button,
  ButtonContainer,
  Dialog,
  ErrorNote,
  Grid,
  Paragraph,
  SelectField,
  Stack,
  TextField,
  TextareaField,
  jsonPost,
  useAction,
  type Api,
} from "./ui";
function displayBody(profile: Sizing) {
  return Object.fromEntries(
    Object.entries(profile.measurements).map(([k, n]) => [
      k,
      displayMeasure(n, profile.unit),
    ]),
  );
}
function SizingEditor({
  profile,
  api,
  onSave,
  close,
}: {
  profile: Sizing;
  api: Api;
  onSave: (p: Sizing) => void;
  close: () => void;
}) {
  const formId = useId();
  const [draft, setDraft] = useState(profile),
    [body, setBody] = useState(() => displayBody(profile));
  const [group, setGroup] = useState<string>("Shirts and outerwear");
  const task = useAction();
  function currentBody() {
    const values = { ...draft.measurements };
    for (const [k, v] of Object.entries(body)) {
      if (!v.trim()) {
        delete values[k];
        continue;
      }
      if (
        values[k] !== undefined &&
        displayMeasure(values[k], draft.unit) === v
      )
        continue;
      const cm = measurementCm(v, draft.unit);
      if (!Number.isFinite(cm) || cm <= 0 || cm > 400)
        throw Error("Enter a positive body measurement of up to 400 cm.");
      values[k] = cm;
    }
    return values;
  }
  function units(unit: Sizing["unit"]) {
    void task.run(async () => {
      const next = { ...draft, unit, measurements: currentBody() };
      setBody(displayBody(next));
      setDraft(next);
    });
  }
  return (
    <Dialog
      open
      title="Edit measurements and sizes"
      aria-label="Edit measurements and sizes"
      onClose={task.pending ? undefined : close}
      footer={
        <ButtonContainer align="end">
          <Button type="submit" form={formId} loading={task.pending}>
            Save measurements and sizes
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={close}
            disabled={task.pending}
          >
            Cancel
          </Button>
        </ButtonContainer>
      }
    >
      <form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault();
          void task.run(async () => {
            const value = await api<Sizing>(
              "sizing",
              jsonPost({
                ...draft,
                other: draft.other.filter(
                  (r) => r.name.trim() || r.value.trim(),
                ),
                measurements: currentBody(),
              }),
            );
            onSave(value);
          });
        }}
      >
        <Stack gap={16}>
          <SelectField
            label="Sizing section"
            value={group}
            onChange={(e) => setGroup(e.target.value)}
          >
            {[
              ...Object.keys(sizeGroups),
              "Body measurements",
              "Other sizes and fit",
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </SelectField>
          {group in sizeGroups && (
            <>
              {group === "Footwear" ? (
                <SizeSelect
                  key="shoe-system"
                  label="Shoe sizing system"
                  options={sizingSystems}
                  value={draft.shoeSystem}
                  maxLength={40}
                  onChange={(shoeSystem) => setDraft({ ...draft, shoeSystem })}
                />
              ) : (
                <SizeSelect
                  key="clothing-system"
                  label="Clothing sizing system"
                  options={sizingSystems}
                  value={draft.clothingSystem}
                  maxLength={40}
                  onChange={(clothingSystem) =>
                    setDraft({ ...draft, clothingSystem })
                  }
                />
              )}
              <Grid columns={{ xs: 1, sm: 2 }} gap={12}>
                {Object.entries(
                  sizeGroups[group as keyof typeof sizeGroups],
                ).map(([k, label]) => (
                  <SizeSelect
                    key={k}
                    label={label}
                    options={retailSizeOptions(
                      k,
                      group === "Footwear"
                        ? draft.shoeSystem
                        : draft.clothingSystem,
                    )}
                    value={draft.sizes[k] ?? ""}
                    onChange={(v) =>
                      setDraft({
                        ...draft,
                        sizes: { ...draft.sizes, [k]: v },
                      })
                    }
                  />
                ))}
              </Grid>
            </>
          )}
          {group === "Body measurements" && (
            <>
              <SelectField
                label="Measurement units"
                value={draft.unit}
                onChange={(e) => units(e.target.value as Sizing["unit"])}
              >
                <option value="in">Inches</option>
                <option value="cm">Centimeters</option>
              </SelectField>
              <Grid columns={{ xs: 1, sm: 2 }} gap={12}>
                {Object.entries(bodyFields).map(([k, label]) => (
                  <TextField
                    key={k}
                    type="number"
                    step="any"
                    min={0.01}
                    label={label + " (" + draft.unit + ")"}
                    value={body[k] ?? ""}
                    onChange={(e) => setBody({ ...body, [k]: e.target.value })}
                  />
                ))}
              </Grid>
            </>
          )}
          {group === "Other sizes and fit" && (
            <>
              <TextareaField
                label="Fit preferences"
                hint="For example, room in the shoulders or a shorter jacket length."
                value={draft.notes}
                maxLength={1000}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              />
              {draft.other.map((r, i) => (
                <Stack key={i} gap={8}>
                  <TextField
                    label={"Other size " + (i + 1) + " name"}
                    value={r.name}
                    maxLength={80}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        other: draft.other.map((v, n) =>
                          n === i ? { ...v, name: e.target.value } : v,
                        ),
                      })
                    }
                  />
                  <TextField
                    label={"Other size " + (i + 1) + " value and unit"}
                    value={r.value}
                    maxLength={100}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        other: draft.other.map((v, n) =>
                          n === i ? { ...v, value: e.target.value } : v,
                        ),
                      })
                    }
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        other: draft.other.filter((_, n) => n !== i),
                      })
                    }
                  >
                    Remove size {i + 1}
                  </Button>
                </Stack>
              ))}
              {draft.other.length < 24 && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      other: [...draft.other, { name: "", value: "" }],
                    })
                  }
                >
                  Add custom size
                </Button>
              )}
            </>
          )}
          <ErrorNote message={task.error} />
        </Stack>
      </form>
    </Dialog>
  );
}
export function SizingSettings({ api }: { api: Api }) {
  const [profile, setProfile] = useState<Sizing>(),
    [editing, setEditing] = useState(false),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setError("");
    api<Sizing>("sizing")
      .then((p) => {
        if (active) setProfile(p);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [api, retry]);
  const summary = profile && [
    ...Object.values(sizeGroups).flatMap((g) =>
      Object.entries(g).flatMap(([k, name]) =>
        profile.sizes[k] ? [name + " " + profile.sizes[k]] : [],
      ),
    ),
    ...Object.entries(profile.measurements).map(
      ([k, v]) =>
        bodyFields[k as keyof typeof bodyFields] +
        " " +
        displayMeasure(v, profile.unit) +
        " " +
        profile.unit,
    ),
    ...profile.other.map((v) => v.name + " " + v.value),
  ];
  if (!profile && !error)
    return <LoadingState title="Loading your measurements and sizes" />;
  return (
    <Stack
      as="section"
      id="sizing"
      aria-label="Measurements and sizes"
      gap={12}
      align="start"
    >
      <Paragraph>
        {summary?.length
          ? summary.join(" · ")
          : "Save the sizes you shop for. The evaluator can compare garment labels and measurements with yours."}
      </Paragraph>
      {profile?.notes && <Paragraph>{profile.notes}</Paragraph>}
      <ErrorNote message={error} />
      {error ? (
        <Button variant="secondary" onClick={() => setRetry((i) => i + 1)}>
          Retry loading sizes
        </Button>
      ) : (
        <Button
          variant="secondary"
          disabled={!profile}
          onClick={() => {
            setEditing(true);
            setSaved(false);
          }}
        >
          Edit measurements and sizes
        </Button>
      )}
      {saved && (
        <Paragraph role="status">Measurements and sizes saved.</Paragraph>
      )}
      {profile && editing && (
        <SizingEditor
          api={api}
          profile={profile}
          close={() => setEditing(false)}
          onSave={(p) => {
            setProfile(p);
            setEditing(false);
            setSaved(true);
          }}
        />
      )}
    </Stack>
  );
}
