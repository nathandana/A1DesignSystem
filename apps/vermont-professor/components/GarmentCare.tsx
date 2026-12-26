"use client";
import { LoadingState } from "./LoadingState";
import { useId, useEffect, useState } from "react";
import {
  garmentCare,
  type CareRecord,
  type GarmentCareData,
} from "../lib/garment-care";
import type { Garment } from "../lib/wardrobe";
import { resizePhoto } from "./resize-photo";
import {
  Button,
  ButtonContainer,
  DefinitionList,
  Dialog,
  ErrorNote,
  Heading,
  Link,
  Paragraph,
  Stack,
  TextField,
  TextareaField,
  jsonPost,
  useAction,
  type Actions,
} from "./ui";

export function GarmentCare({
  garment,
  api,
  refresh,
  aiEnabled,
}: Actions & { garment: Garment; aiEnabled: boolean }) {
  const formId = useId();
  const [data, setData] = useState<GarmentCareData>(),
    [loadError, setLoadError] = useState(""),
    [reload, setReload] = useState(0);
  const [edit, setEdit] = useState<CareRecord>(),
    [notice, setNotice] = useState(""),
    [reading, setReading] = useState(""),
    [date, setDate] = useState(""),
    [upload, setUpload] = useState<{ file: File; id: string }>(),
    [fileKey, setFileKey] = useState(0);
  const task = useAction(),
    id = garment.id;
  useEffect(() => {
    let active = true;
    setLoadError("");
    setData(undefined);
    setEdit(undefined);
    setUpload(undefined);
    setNotice("");
    api<GarmentCareData>("garment-care?id=" + id)
      .then((value) => {
        if (active) {
          setData(value);
          setDate(value.today);
        }
      })
      .catch((e) => {
        if (active) setLoadError(e.message);
      });
    return () => {
      active = false;
    };
  }, [id, api, reload]);
  async function load() {
    setData(await api<GarmentCareData>("garment-care?id=" + id));
  }
  function mark(action: "wash" | "wear") {
    void task.run(async () => {
      await api(
        "garment-care",
        jsonPost({
          action,
          day: date,
          event: crypto.randomUUID(),
          garment: id,
        }),
      );
      await load();
      if (action === "wear") await refresh();
      setNotice(action === "wash" ? "Cleaning recorded." : "Wear recorded.");
    });
  }
  const rules = data && garmentCare(garment, data.record),
    stats = data?.stats,
    remaining = rules && stats ? rules.wears - stats.sinceWash : 0;
  return (
    <Stack
      as="section"
      className="details-section"
      gap={12}
      aria-label="Washing care and wear"
    >
      <Heading as="h2" size="md">
        Washing care and wear
      </Heading>
      <ErrorNote message={loadError} />
      {loadError && (
        <Button variant="secondary" onClick={() => setReload((v) => v + 1)}>
          Retry loading care
        </Button>
      )}
      {!data && !loadError && <LoadingState title="Loading garment care" />}
      {data && rules && stats && (
        <>
          <Paragraph>
            <strong>
              {stats.sinceWash} {stats.sinceWash === 1 ? "wear" : "wears"} since{" "}
              {stats.lastWashed ? "cleaning" : "tracking began"}.
            </strong>{" "}
            {remaining <= 0
              ? "Check whether it needs cleaning now."
              : "Check after " +
                remaining +
                " more " +
                (remaining === 1 ? "wear." : "wears.")}
          </Paragraph>
          <DefinitionList
            size="sm"
            items={[
              { label: "Washing or cleaning", value: rules.wash },
              ...(rules.dry ? [{ label: "Drying", value: rules.dry }] : []),
              ...(rules.label && rules.label !== rules.wash
                ? [
                    {
                      label: "Tag or imported instructions",
                      value: rules.label,
                    },
                  ]
                : []),
              { label: "Care source", value: rules.source },
              ...(rules.notes
                ? [{ label: "Care notes", value: rules.notes }]
                : []),
              {
                label: "Cleaning reminder",
                value:
                  "Every " +
                  rules.wears +
                  " " +
                  (rules.wears === 1 ? "wear" : "wears"),
              },
              {
                label: "Last cleaned",
                value: stats.lastWashed || "No cleaning recorded",
              },
              {
                label: "Wear history",
                value: stats.total
                  ? stats.total +
                    " " +
                    (stats.total === 1 ? "day" : "days") +
                    " worn · " +
                    stats.recentDays.join(", ")
                  : "No wear recorded",
              },
            ]}
          />
          <Paragraph size="sm" color="muted">
            Confirmed outfits count automatically. Each date counts once. Check
            sooner after spills or heavy wear.
          </Paragraph>
          <TextField
            type="date"
            label="Care log date"
            value={date}
            max={data.today}
            onChange={(e) => setDate(e.target.value)}
          />
          <ButtonContainer>
            <Button
              size="sm"
              variant="secondary"
              disabled={!date || task.pending}
              onClick={() => mark("wear")}
            >
              Mark worn
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={!date || task.pending}
              onClick={() => mark("wash")}
            >
              Mark cleaned
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setReading("");
                setEdit({ ...data.record });
                setNotice("");
              }}
            >
              Edit care instructions
            </Button>
          </ButtonContainer>
          {notice && <Paragraph role="status">{notice}</Paragraph>}
          {!edit && <ErrorNote message={task.error} />}
          {edit && (
            <Dialog
              open
              title="Edit care instructions"
              aria-label="Edit care instructions"
              onClose={task.pending ? undefined : () => setEdit(undefined)}
              footer={
                <ButtonContainer align="end">
                  <Button type="submit" form={formId} loading={task.pending}>
                    Save care instructions
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={task.pending}
                    onClick={() => setEdit(undefined)}
                  >
                    Cancel
                  </Button>
                </ButtonContainer>
              }
            >
              <Stack gap={16}>
                <TextField
                  key={fileKey}
                  label="Wash-tag photo"
                  type="file"
                  accept="image/*"
                  hint="Add a clear photo of either side of the care label."
                  disabled={task.pending}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    setUpload(
                      file ? { file, id: crypto.randomUUID() } : undefined,
                    );
                  }}
                />
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!upload || task.pending}
                  onClick={() =>
                    void task.run(async () => {
                      if (!upload) return;
                      const body = new FormData();
                      body.set("garment", id);
                      body.set("tag", upload.id);
                      body.set("photo", await resizePhoto(upload.file));
                      await api("garment-care", { method: "POST", body });
                      setUpload(undefined);
                      setFileKey((v) => v + 1);
                      await load();
                      setReading("Wash-tag photo saved.");
                    })
                  }
                >
                  Save wash-tag photo
                </Button>
                {data.tags.map((tag, i) => (
                  <Stack key={tag.id} gap={8} align="start">
                    <Link
                      href={tag.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <img
                        className="care-tag-photo"
                        src={tag.url}
                        alt={"Open wash tag " + (i + 1)}
                      />
                    </Link>
                    <ButtonContainer>
                      {aiEnabled && (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={task.pending}
                          onClick={() =>
                            void task.run(async () => {
                              const response = await api<{
                                instructions: string;
                                uncertain: string;
                              }>(
                                "garment-care",
                                jsonPost({
                                  action: "read-tag",
                                  garment: id,
                                  tag: tag.id,
                                }),
                              );
                              if (response.instructions)
                                setEdit(
                                  (v) =>
                                    v && {
                                      ...v,
                                      label: [v.label, response.instructions]
                                        .filter(Boolean)
                                        .filter((s, i, a) => a.indexOf(s) === i)
                                        .join("\n")
                                        .slice(0, 1600),
                                    },
                                );
                              setReading(
                                [
                                  response.instructions
                                    ? "Review the tag text before saving."
                                    : "No instructions could be read.",
                                  response.uncertain,
                                ]
                                  .filter(Boolean)
                                  .join(" "),
                              );
                            })
                          }
                        >
                          Read tag {i + 1}
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="tertiary"
                        disabled={task.pending}
                        onClick={() =>
                          void task.run(async () => {
                            await api(
                              "garment-care",
                              jsonPost({
                                action: "remove-tag",
                                garment: id,
                                tag: tag.id,
                              }),
                            );
                            await load();
                            setReading("Tag photo removed.");
                          })
                        }
                      >
                        Remove tag {i + 1}
                      </Button>
                    </ButtonContainer>
                  </Stack>
                ))}
                {reading && <Paragraph role="status">{reading}</Paragraph>}
                <form
                  id={formId}
                  onSubmit={(e) => {
                    e.preventDefault();
                    void task.run(async () => {
                      await api(
                        "garment-care",
                        jsonPost({
                          action: "save",
                          garment: id,
                          previous: edit.updated_at,
                          record: edit,
                        }),
                      );
                      await load();
                      setEdit(undefined);
                      setNotice("Care instructions saved.");
                    });
                  }}
                >
                  <Stack gap={12}>
                    <TextareaField
                      label="Reviewed wash-tag instructions"
                      value={edit.label}
                      rows={3}
                      maxLength={1600}
                      onChange={(e) =>
                        setEdit({ ...edit, label: e.target.value })
                      }
                    />
                    <TextareaField
                      label="Custom washing instructions"
                      value={edit.wash}
                      rows={2}
                      maxLength={1000}
                      onChange={(e) =>
                        setEdit({ ...edit, wash: e.target.value })
                      }
                    />
                    <TextareaField
                      label="Custom drying instructions"
                      value={edit.dry}
                      rows={2}
                      maxLength={1000}
                      onChange={(e) =>
                        setEdit({ ...edit, dry: e.target.value })
                      }
                    />
                    <TextField
                      type="number"
                      min={1}
                      max={100}
                      step={1}
                      label="Remind me after this many wears"
                      hint="Leave blank to use the garment’s suggested interval."
                      value={edit.interval_wears ?? ""}
                      onChange={(e) =>
                        setEdit({
                          ...edit,
                          interval_wears: e.target.value
                            ? Number(e.target.value)
                            : null,
                        })
                      }
                    />
                    <TextareaField
                      label="Care notes"
                      value={edit.notes}
                      rows={2}
                      maxLength={1000}
                      onChange={(e) =>
                        setEdit({ ...edit, notes: e.target.value })
                      }
                    />
                    <ErrorNote message={task.error} />
                  </Stack>
                </form>
              </Stack>
            </Dialog>
          )}
        </>
      )}
    </Stack>
  );
}
