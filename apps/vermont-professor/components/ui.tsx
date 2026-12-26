"use client";
import { useRef, useState } from "react";
import { Banner } from "@gtivr4/a1-design-system-react/components/banner/Banner.jsx";
export { Button } from "@gtivr4/a1-design-system-react/components/button/Button.jsx";
export { Blockquote } from "@gtivr4/a1-design-system-react/components/blockquote/Blockquote.jsx";
export { Autocomplete } from "@gtivr4/a1-design-system-react/components/autocomplete/Autocomplete.jsx";
export { ButtonContainer } from "@gtivr4/a1-design-system-react/components/button-container/ButtonContainer.jsx";
export { StepTracker } from "@gtivr4/a1-design-system-react/components/step-tracker/StepTracker.jsx";
export { StickyActions } from "@gtivr4/a1-design-system-react/components/sticky-actions/StickyActions.jsx";
export { Card } from "@gtivr4/a1-design-system-react/components/card/Card.jsx";
export { CheckboxGroup } from "@gtivr4/a1-design-system-react/components/checkbox-group/CheckboxGroup.jsx";
export {
  Chip,
  ChipGroup,
} from "@gtivr4/a1-design-system-react/components/chip/Chip.jsx";
export { ChoiceGroup } from "@gtivr4/a1-design-system-react/components/choice-group/ChoiceGroup.jsx";
export { Dialog } from "@gtivr4/a1-design-system-react/components/dialog/Dialog.jsx";
export { DefinitionList } from "@gtivr4/a1-design-system-react/components/definition-list/DefinitionList.jsx";
export { FieldRow } from "@gtivr4/a1-design-system-react/components/field-row/FieldRow.jsx";
export { TextField } from "@gtivr4/a1-design-system-react/components/field/TextField.jsx";
export { TextareaField } from "@gtivr4/a1-design-system-react/components/field/TextareaField.jsx";
export { SelectField } from "@gtivr4/a1-design-system-react/components/field/SelectField.jsx";
export { SearchField } from "@gtivr4/a1-design-system-react/components/field/SearchField.jsx";
export { SegmentedControl } from "@gtivr4/a1-design-system-react/components/segmented-control/SegmentedControl.jsx";
export {
  Tabs,
  TabList,
  Tab,
  TabPanel,
} from "@gtivr4/a1-design-system-react/components/tabs/Tabs.jsx";
export { Slider } from "@gtivr4/a1-design-system-react/components/slider/Slider.jsx";
export { Switch } from "@gtivr4/a1-design-system-react/components/switch/Switch.jsx";
export { Stack } from "@gtivr4/a1-design-system-react/components/stack/Stack.jsx";
export {
  Grid,
  GridItem,
} from "@gtivr4/a1-design-system-react/components/grid/Grid.jsx";
export { Heading } from "@gtivr4/a1-design-system-react/components/heading/Heading.jsx";
export { OverflowMenu } from "@gtivr4/a1-design-system-react/patterns/overflow-menu/OverflowMenu.jsx";
export { IconButton } from "@gtivr4/a1-design-system-react/components/icon-button/IconButton.jsx";
export { Link } from "@gtivr4/a1-design-system-react/components/link/Link.jsx";
export {
  MessageBadge,
  MessageEmptyState,
} from "@gtivr4/a1-design-system-react/components/message/Message.jsx";
export { Paragraph } from "@gtivr4/a1-design-system-react/components/paragraph/Paragraph.jsx";
export { Section } from "@gtivr4/a1-design-system-react/components/section/Section.jsx";
export { BottomDrawer } from "@gtivr4/a1-design-system-react/components/bottom-drawer/BottomDrawer.jsx";
export {
  Menu,
  MenuItem,
  MenuSection,
} from "@gtivr4/a1-design-system-react/components/menu/Menu.jsx";
export { TopHeader } from "@gtivr4/a1-design-system-react/components/top-header/TopHeader.jsx";

export type Api = <T>(path: string, options?: RequestInit) => Promise<T>;
export const garmentGridColumns = { xs: 2, md: 3, lg: 4 } as const;
export type Actions = { api: Api; refresh: () => Promise<void> };
export function jsonPost(body: unknown): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}
export function useAction() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);
  async function run(task: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError("");
    try {
      await task();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "The request failed. Try again.",
      );
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return { pending, error, run };
}
export function ErrorNote({ message }: { message: string }) {
  return message ? <Banner status="error">{message}</Banner> : null;
}
export function EditorialPhoto({ className = "" }: { className?: string }) {
  return (
    <img
      className={"editorial-photo " + className}
      src="/editorial/wardrobe-study.webp"
      width="1122"
      height="1402"
      alt="Editorial still life of cable-knit, corduroy and waxed cotton on a walnut table"
      fetchPriority="high"
    />
  );
}
export function Swatch({ color }: { color: string }) {
  const tone = /burgundy|oxblood|red/i.test(color)
    ? "burgundy"
    : /navy|blue/i.test(color)
      ? "navy"
      : /green|olive/i.test(color)
        ? "olive"
        : /tan|camel|oatmeal/i.test(color)
          ? "camel"
          : /ivory|white|cream/i.test(color)
            ? "ivory"
            : /brown|chocolate/i.test(color)
              ? "brown"
              : /black/i.test(color)
                ? "black"
                : "neutral";
  return <span aria-hidden="true" className={"swatch swatch-" + tone} />;
}
