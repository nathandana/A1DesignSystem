"use client";
import { useId, useEffect, useState } from "react";
import { type Workspace, maxStyleNotes } from "../lib/wardrobe";
import { SizingSettings } from "./SizingSettings";
import {
  QuizOutfit,
  ShoppingPreferences,
  StyleCorrections,
} from "./StyleSettings";
import { useRouter } from "next/navigation";
import {
  settingsPages,
  isSettingsPage,
  type SettingsPage,
} from "../lib/settings-pages";
import { ImageInstructions } from "./ImageInstructions";
import { WeatherLocation } from "./DailyStylist";
import { ReferencePhotos } from "./ReferencePhotos";
import {
  Button,
  ButtonContainer,
  Card,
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
  const formId = useId();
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
      footer={
        <ButtonContainer align="end">
          <Button type="submit" form={formId} loading={task.pending}>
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
      }
    >
      <form id={formId} onSubmit={submit}>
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
        </Stack>
      </form>
    </Dialog>
  );
}

function SettingsIndex() {
  const router = useRouter();
  useEffect(() => {
    function followBookmark() {
      const topic = window.location.hash.slice(1);
      if (isSettingsPage(topic)) router.replace("/settings/" + topic);
    }
    followBookmark();
    window.addEventListener("hashchange", followBookmark);
    return () => window.removeEventListener("hashchange", followBookmark);
  }, [router]);
  return (
    <Stack gap={24}>
      <Heading as="h1" size={{ xs: "xl", lg: "xxl" }}>
        Settings
      </Heading>
      <nav aria-label="Settings sections">
        <Grid columns={{ xs: 1, md: 2 }} gap={12}>
          {Object.entries(settingsPages).map(([topic, label]) => (
            <Card variant="navigation" href={"/settings/" + topic} key={topic}>
              <Paragraph as="span" weight="semibold">
                {label}
              </Paragraph>
            </Card>
          ))}
        </Grid>
      </nav>
    </Stack>
  );
}

export function Settings({ page, ...props }: Props & { page?: SettingsPage }) {
  const { data } = props;
  const [editing, setEditing] = useState(false);
  if (!page) return <SettingsIndex />;
  return (
    <Stack gap={24}>
      <Link href="/settings">All settings</Link>
      <Heading as="h1" size={{ xs: "xl", lg: "xxl" }}>
        {settingsPages[page]}
      </Heading>
      {page === "style" && (
        <Stack gap={12} align="start">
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
              <Heading as="h2" size="sm">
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
          <QuizOutfit data={data} />
          {editing && (
            <Preferences {...props} close={() => setEditing(false)} />
          )}
        </Stack>
      )}
      {page === "weather-location" && <WeatherLocation {...props} />}
      {page === "sizing" && <SizingSettings api={props.api} />}
      {page === "shopping-preferences" && <ShoppingPreferences {...props} />}
      {page === "style-corrections" && <StyleCorrections {...props} />}
      {page === "reference-photos" && <ReferencePhotos {...props} />}
      {page === "image-instructions" && (
        <Stack gap={12} align="start">
          <Paragraph className="personal-notes">
            {data.previewInstructions ||
              "Save directions for how you and your surroundings should look in outfit previews."}
          </Paragraph>
          <ImageInstructions
            {...props}
            instructions={data.previewInstructions}
          />
        </Stack>
      )}
    </Stack>
  );
}
