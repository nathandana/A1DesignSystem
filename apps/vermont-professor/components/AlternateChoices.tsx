"use client";
import { ChoiceGroup, Paragraph, Stack } from "./ui";

export type AlternateChoice = {
  value: string;
  label: string;
  subtext: string;
  photos: { id: string; name: string; url: string }[];
  explanation?: string;
};

export function AlternateChoices({
  label,
  choices,
  value,
  choose,
  disabled,
}: {
  label: string;
  choices: AlternateChoice[];
  value: string;
  choose: (value: string) => void;
  disabled: boolean;
}) {
  if (!choices.length) return null;
  const selected = choices.find((c) => c.value === value);
  return (
    <Stack gap={8}>
      <ChoiceGroup
        label={label}
        columns={1}
        size="compact"
        value={selected?.value ?? null}
        options={choices.map(({ value, label, subtext }) => ({
          value,
          label,
          subtext,
          disabled,
        }))}
        onChange={(next) => {
          if (typeof next === "string") choose(next);
        }}
      />
      {selected && selected.photos.length > 0 && (
        <Stack direction="row" wrap gap={4}>
          {selected.photos.map((photo) => (
            <img
              className="piece-photo"
              key={photo.id}
              src={photo.url}
              alt={photo.name}
            />
          ))}
        </Stack>
      )}
      {selected?.explanation && (
        <Paragraph size="sm">{selected.explanation}</Paragraph>
      )}
    </Stack>
  );
}
