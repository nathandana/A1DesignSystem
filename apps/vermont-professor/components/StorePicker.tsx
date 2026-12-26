"use client";
import {
  selectedStores,
  isOnline,
  isPhysical,
  type StoreChannel,
  suggestedStores,
  type BuyingPreferences,
  type ShoppingStore,
  type StoreKind,
} from "../lib/store-preferences";
import {
  Button,
  CheckboxGroup,
  FieldRow,
  SelectField,
  Stack,
  TextField,
} from "./ui";

export type StoreDrafts = { presets: string[]; custom: ShoppingStore[] };
export function storeDrafts(prefs: BuyingPreferences): StoreDrafts {
  const selected = selectedStores(prefs);
  const known = new Set(suggestedStores.map((s) => s.name));
  return {
    presets: selected.filter((s) => known.has(s.name)).map((s) => s.name),
    custom: selected.filter((s) => !known.has(s.name)),
  };
}
export function StorePicker({
  value,
  change,
}: {
  value: StoreDrafts;
  change: (value: StoreDrafts) => void;
}) {
  function edit(index: number, patch: Partial<ShoppingStore>) {
    change({
      ...value,
      custom: value.custom.map((store, i) =>
        i === index
          ? {
              ...store,
              ...(Object.keys(patch).some((k) =>
                ["name", "domain", "channel"].includes(k),
              ) && { checked: false, catalogSearch: undefined }),
              ...patch,
            }
          : store,
      ),
    });
  }
  return (
    <Stack gap={16}>
      {(["resale", "new"] as const).map((kind) => {
        const names = suggestedStores
          .filter((s) => s.kind === kind)
          .map((s) => s.name);
        return (
          <CheckboxGroup
            key={kind}
            label={
              kind === "resale"
                ? "Vintage and resale stores"
                : "Stores for new items"
            }
            options={names.map((name) => ({ value: name, label: name }))}
            value={value.presets.filter((name) => names.includes(name))}
            onChange={(checked) =>
              change({
                ...value,
                presets: [
                  ...value.presets.filter((name) => !names.includes(name)),
                  ...checked,
                ],
              })
            }
          />
        );
      })}
      {value.custom.map((store, i) => (
        <Stack
          key={i}
          gap={8}
          role="group"
          aria-label={"Custom store " + (i + 1)}
        >
          <SelectField
            label="Store type"
            value={store.channel ?? "online"}
            onChange={(e) =>
              edit(i, { channel: e.target.value as StoreChannel })
            }
          >
            <option value="online">Online</option>
            <option value="physical">Brick-and-mortar</option>
            <option value="both">Online and in-store</option>
          </SelectField>
          <FieldRow>
            <TextField
              label="Store name"
              value={store.name}
              maxLength={100}
              onChange={(e) => edit(i, { name: e.target.value })}
            />
            {isOnline(store) && (
              <TextField
                label="Website domain (optional)"
                hint="The app checks for an online catalog when you save."
                value={store.domain}
                maxLength={255}
                onChange={(e) => edit(i, { domain: e.target.value })}
              />
            )}
            {isPhysical(store) && (
              <TextField
                label="Store location (optional)"
                value={store.location ?? ""}
                maxLength={200}
                onChange={(e) => edit(i, { location: e.target.value })}
              />
            )}
          </FieldRow>
          {isOnline(store) && store.checked && (
            <small>
              {store.catalogSearch
                ? "Store catalog search available"
                : store.domain
                  ? "Website listing search available"
                  : "Website unconfirmed"}
            </small>
          )}
          <SelectField
            label="What this store sells"
            value={store.kind}
            onChange={(e) => edit(i, { kind: e.target.value as StoreKind })}
          >
            <option value="both">New and resale</option>
            <option value="resale">Vintage and resale</option>
            <option value="new">New items</option>
          </SelectField>
          <Button
            size="sm"
            variant="tertiary"
            onClick={() =>
              change({
                ...value,
                custom: value.custom.filter((_, n) => n !== i),
              })
            }
          >
            Remove {store.name.trim() || "custom store"}
          </Button>
        </Stack>
      ))}
      <Button
        size="sm"
        variant="secondary"
        disabled={value.presets.length + value.custom.length >= 24}
        onClick={() =>
          change({
            ...value,
            custom: [...value.custom, { name: "", domain: "", kind: "both" }],
          })
        }
      >
        Add custom store
      </Button>
    </Stack>
  );
}
