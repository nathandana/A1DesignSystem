"use client";
import { useEffect, useState } from "react";
import { type Workspace, maxStyleNotes } from "../lib/wardrobe";
import { SizingSettings } from "./SizingSettings";
import { StyleSettings } from "./StyleSettings";
import { WeatherLocation } from "./DailyStylist";
import { ReferencePhotos } from "./ReferencePhotos";
import {
  Button,
  ButtonContainer,
  Dialog,
  ErrorNote,
  Grid,
  Heading,
  Paragraph,
  Link,
  Stack,
  TextareaField,
  jsonPost,
  useAction,
  type Actions,
} from "./ui";

type Props = Actions & { data: Workspace };
function Preferences({
  data,
  api,
  refresh,
  close,
}: Props & { close: () => void }) {
  const task = useAction();
  const [value, setValue] = useState(data.profile);
  const [learned, setLearned] = useState(data.learnedStyle);
  const [previousLearnedStyle] = useState(data.learnedStyle);
  function submit(e: React.FormEvent) {
    e.preventDefault();
    void task.run(async () => {
      try {
        await api("workspace", {
          ...jsonPost({
            profile: value,
            learnedStyle: learned,
            previousLearnedStyle,
          }),
          method: "PATCH",
        });
      } finally {
        await refresh();
      }
      close();
    });
  }
  return (
    <Dialog
      open
      title="Your style preferences"
      onClose={task.pending ? undefined : close}
    >
      <form onSubmit={submit}>
        <Stack gap={16}>
          <TextareaField
            label="What do you enjoy wearing?"
            required
            value={value}
            onChange={(e) => setValue(e.target.value)}
            maxLength={maxStyleNotes}
            showCount={false}
            rows={6}
          />
          <TextareaField
            label="Learned outfit preferences"
            hint="The stylist keeps lasting preferences from your outfit adjustments here. Edit or clear them anytime."
            value={learned}
            onChange={(e) => setLearned(e.target.value)}
            rows={4}
            maxLength={maxStyleNotes}
          />
          <ErrorNote message={task.error} />
          <ButtonContainer align="end">
            <Button type="submit" loading={task.pending}>
              Save preferences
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
        </Stack>
      </form>
    </Dialog>
  );
}

export function Settings(props: Props) {
  const { data } = props;
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    const section = window.location.hash.slice(1);
    if (
      section === "reference-photos" ||
      section === "shopping-preferences" ||
      section === "sizing"
    )
      document.getElementById(section)?.scrollIntoView();
  }, []);
  return (
    <Stack gap={32}>
      <Heading as="h1" size={{ xs: "xl", lg: "xxl" }}>
        Settings
      </Heading>
      <Grid columns={{ xs: 1, md: 2 }} gap={32} alignItems="start">
        <Stack
          as="section"
          className="details-section"
          aria-label="Your style"
          gap={12}
          align="start"
        >
          <Heading as="h2">Your style</Heading>
          {data.quiz && (
            <Stack gap={4}>
              <Paragraph>{data.quiz.brief}</Paragraph>
              <Paragraph size="sm" color="muted">
                {[data.quiz.age, data.quiz.range]
                  .filter((v) => v !== "Open")
                  .join(" · ")}
              </Paragraph>
            </Stack>
          )}
          <Link href="/onboarding">
            {data.quiz ? "Retake style quiz" : "Take style quiz"}
          </Link>
          <Paragraph className="personal-notes">{data.profile}</Paragraph>
          {data.learnedStyle && (
            <Stack gap={4}>
              <Heading as="h3" size="sm">
                Learned outfit preferences
              </Heading>
              <Paragraph className="personal-notes">
                {data.learnedStyle}
              </Paragraph>
            </Stack>
          )}
          <Button variant="secondary" onClick={() => setEditing(true)}>
            Edit preferences
          </Button>
        </Stack>
        <Stack
          as="section"
          className="details-section"
          aria-label="Weather location"
          gap={12}
        >
          <Heading as="h2">Weather location</Heading>
          <WeatherLocation {...props} />
        </Stack>
      </Grid>
      <SizingSettings api={props.api} />
      <StyleSettings {...props} />
      <ReferencePhotos {...props} />
      {editing && <Preferences {...props} close={() => setEditing(false)} />}
    </Stack>
  );
}
