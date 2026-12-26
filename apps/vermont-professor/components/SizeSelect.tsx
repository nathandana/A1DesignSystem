"use client";
import { useState } from "react";
import { SelectField, Stack, TextField } from "./ui";

export function SizeSelect({
  label,
  options,
  value,
  onChange,
  maxLength = 80,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
}) {
  const [enteringCustom, setEnteringCustom] = useState(() =>
    Boolean(value && !options.includes(value)),
  );
  const custom = enteringCustom || Boolean(value && !options.includes(value));
  const customKey = "__custom__";
  return (
    <Stack gap={4}>
      <SelectField
        label={label}
        value={custom ? customKey : value}
        onChange={(e) => {
          const next = e.target.value;
          setEnteringCustom(next === customKey);
          onChange(next === customKey ? "" : next);
        }}
      >
        <option value="">Choose an option</option>
        {options.map((v) => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
        <option value={customKey}>Enter a custom value…</option>
      </SelectField>
      {custom && (
        <TextField
          label={"Custom " + label.toLowerCase()}
          value={value}
          maxLength={maxLength}
          onChange={(e) => {
            setEnteringCustom(true);
            onChange(e.target.value);
          }}
        />
      )}
    </Stack>
  );
}
