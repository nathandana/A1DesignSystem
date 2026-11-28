import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Paragraph } from "../paragraph/Paragraph.jsx";
import { SearchField } from "../field/SearchField.jsx";
import { SegmentedControl } from "../segmented-control/SegmentedControl.jsx";
import { TopHeader } from "./TopHeader.jsx";

// ── Shared example data ────────────────────────────────────────────────────────

const NAV_ITEMS = [
  {
    id: "home",
    label: "Home",
    icon: "home",
    iconOnly: true,
    href: "/",
    active: true,
  },
  {
    id: "products",
    label: "Products",
    icon: "inventory_2",
    href: "/products",
  },
  {
    id: "analytics",
    label: "Analytics",
    icon: "analytics",
    href: "/analytics",
    items: [
      { label: "Overview",    href: "/analytics" },
      { divider: true },
      {
        label: "Reports",
        href: "/analytics/reports",
        items: [
          { label: "Revenue", href: "/analytics/reports/revenue" },
          { label: "Engagement", href: "/analytics/reports/engagement" },
          { label: "Retention", href: "/analytics/reports/retention" },
        ],
      },
      { label: "Forecasting", href: "/analytics/forecast" },
    ],
  },
  {
    id: "docs",
    label: "Documentation",
    icon: "article",
    href: "/docs",
  },
];

const ACTIONS = [
  {
    id: "notifications",
    icon: "notifications",
    label: "Notifications",
    badge: 3,
    items: [
      { isHeader: true, label: "Notifications" },
      { divider: true },
      { label: "New comment on Transform",  icon: "chat_bubble",  href: "#" },
      { label: "Build passed",              icon: "check_circle", href: "#" },
      { label: "Review requested",          icon: "rate_review",  href: "#" },
      { divider: true },
      { label: "See all notifications",     href: "#" },
    ],
  },
  {
    id: "settings",
    icon: "settings",
    label: "Settings",
    items: [
      { label: "Preferences", icon: "settings", href: "#" },
      { label: "Appearance",  icon: "palette", href: "#" },
      { label: "API Keys",    icon: "key",     href: "#" },
    ],
  },
  {
    id: "user",
    icon: "account_circle",
    label: "Account",
    items: [
      { isHeader: true, label: "Nathan Dana", description: "nathan.dana@gmail.com" },
      { divider: true },
      { label: "Profile",        icon: "person",     href: "#" },
      { label: "Switch account", icon: "swap_horiz", href: "#" },
      { divider: true },
      { label: "Sign out", icon: "logout", danger: true, onClick: () => {} },
    ],
  },
];

const SEARCHABLE_COMPONENT_CATEGORIES = [
  {
    label: "Layout",
    icon: "dashboard",
    items: [
      { label: "Card", icon: "article", href: "#" },
      { label: "Grid", icon: "grid_view", href: "#" },
      { label: "Stack", icon: "view_agenda", href: "#" },
    ],
  },
  {
    label: "Inputs",
    icon: "edit_note",
    items: [
      { label: "Search field", icon: "search", href: "#" },
      { label: "Text field", icon: "text_fields", href: "#" },
      { label: "Select", icon: "arrow_drop_down_circle", href: "#" },
    ],
  },
  {
    label: "Navigation",
    icon: "near_me",
    items: [
      { label: "Menu", icon: "menu", href: "#" },
      { label: "Side nav", icon: "view_sidebar", href: "#" },
      { label: "Top header", icon: "web_asset", href: "#" },
    ],
  },
];

const PAGE_CONTENT = (
  <div
    style={{
      padding: "var(--base-spacing-40) var(--base-spacing-40)",
      fontFamily: "var(--component-paragraph-font-family)",
      fontSize: "var(--semantic-font-size-body-md)",
      color: "var(--semantic-color-text-muted)",
    }}
  >
    Page content
  </div>
);

// ── Meta ───────────────────────────────────────────────────────────────────────

const meta = {
  title: "Components/Navigation/TopHeader",
  component: TopHeader,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  argTypes: {
    logoText: { control: "text" },
    logoHref: { control: "text" },
    navIconPosition: {
      control: "inline-radio",
      options: ["start", "above", "hidden"],
    },
    endContent: {
      control: false,
      description:
        "Custom content in the end zone after the actions, inside the header's surface and bottom border — e.g. an inline appearance switcher. Runtime-only (ReactNode).",
    },
    loginButton: {
      control: "text",
      description:
        'Sign-in affordance after the actions: `{ label, onClick }` or a plain string used as the label (the JSON-safe form). Label defaults to "Log in".',
    },
  },
};

export default meta;

// ── Stories ────────────────────────────────────────────────────────────────────

export const Default = {
  name: "Default",
  parameters: { controls: { include: [] } },
  render: () => (
    <div style={{ background: "var(--semantic-color-surface-page)", minHeight: 300 }}>
      <TopHeader
        logoText="A1 Design"
        logoHref="#"
        navItems={NAV_ITEMS}
        actions={ACTIONS}
      />
      {PAGE_CONTENT}
    </div>
  ),
};

export const WithLoginButton = {
  name: "With login button",
  parameters: { controls: { include: [] } },
  render: () => (
    <div style={{ background: "var(--semantic-color-surface-page)", minHeight: 300 }}>
      <TopHeader
        logoText="A1 Design"
        logoHref="#"
        navItems={NAV_ITEMS}
        actions={[ACTIONS[0]]}
        loginButton={{ label: "Log in", onClick: () => {} }}
      />
      {PAGE_CONTENT}
    </div>
  ),
};

const COLOR_MODES = [
  { value: "light", label: "Light", icon: "light_mode", ariaLabel: "Light mode" },
  { value: "dark", label: "Dark", icon: "dark_mode", ariaLabel: "Dark mode" },
  { value: "system", label: "System", icon: "desktop_windows", ariaLabel: "System mode" },
];

function EndContentExample() {
  const [mode, setMode] = useState("system");
  return (
    <div style={{ background: "var(--semantic-color-surface-page)", minHeight: 300 }}>
      <TopHeader
        logoText="A1 Labs"
        logoHref="#"
        navItems={[
          { id: "experiments", label: "All experiments", href: "#", active: true },
          { id: "about", label: "About", href: "#" },
        ]}
        actions={[{ id: "search", icon: "search", iconOnly: true, label: "Search", onClick: () => {} }]}
        endContent={
          <SegmentedControl options={COLOR_MODES} value={mode} onChange={setMode} aria-label="Color scheme" size="md" />
        }
      />
      {PAGE_CONTENT}
    </div>
  );
}

/** `endContent` places composed controls inside the bar, so the bottom border spans them. */
export const EndContent = {
  name: "End content",
  parameters: { controls: { include: [] } },
  render: () => <EndContentExample />,
};

export const LoginButtonStringLabel = {
  name: "Login button with string label",
  parameters: { controls: { include: [] } },
  render: () => (
    <div style={{ background: "var(--semantic-color-surface-page)", minHeight: 300 }}>
      <TopHeader
        logoText="A1 Design"
        logoHref="#"
        navItems={NAV_ITEMS}
        actions={[ACTIONS[0]]}
        loginButton="Create account"
      />
      {PAGE_CONTENT}
    </div>
  ),
};

export const NoIcons = {
  name: "Nav items without icons",
  parameters: { controls: { include: [] } },
  render: () => (
    <div style={{ background: "var(--semantic-color-surface-page)", minHeight: 300 }}>
      <TopHeader
        logoText="Acme"
        logoHref="#"
        navItems={[
          { id: "home",      label: "Home",      href: "/",        active: true },
          { id: "products",  label: "Products",  href: "/products" },
          { id: "pricing",   label: "Pricing",   href: "/pricing" },
          {
            id: "company",
            label: "Company",
            items: [
              { label: "About us", href: "/about" },
              { label: "Blog",     href: "/blog" },
              { label: "Careers",  href: "/careers" },
            ],
          },
        ]}
        actions={ACTIONS.slice(2)}
      />
      {PAGE_CONTENT}
    </div>
  ),
};

export const ActiveInSubmenu = {
  name: "Active item in secondary/tertiary menu",
  parameters: {
    controls: { include: [] },
    docs: { description: { story: "Category flyouts open on hover, click, Enter or ArrowRight. Clicking a category that hover already opened keeps it open." } },
  },
  render: () => (
    <div style={{ background: "var(--semantic-color-surface-page)", minHeight: 300 }}>
      <TopHeader
        logoText="A1 Design"
        logoHref="#"
        navItems={[
          { id: "home", label: "Home", icon: "home", iconOnly: true, href: "/" },
          { id: "products", label: "Products", icon: "inventory_2", href: "/products" },
          {
            id: "analytics",
            label: "Analytics",
            icon: "analytics",
            href: "/analytics",
            active: true,
            items: [
              { label: "Overview", href: "/analytics" },
              { divider: true },
              {
                label: "Reports",
                href: "/analytics/reports",
                icon: "assessment",
                active: true,
                items: [
                  { label: "Revenue", href: "/analytics/reports/revenue", active: true },
                  { label: "Engagement", href: "/analytics/reports/engagement" },
                  { label: "Retention", href: "/analytics/reports/retention" },
                ],
              },
              { label: "Forecasting", href: "/analytics/forecast" },
            ],
          },
          { id: "docs", label: "Documentation", icon: "article", href: "/docs" },
        ]}
        actions={ACTIONS}
      />
      {PAGE_CONTENT}
    </div>
  ),
};

function SearchableMenuExample() {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const results = term
    ? SEARCHABLE_COMPONENT_CATEGORIES
        .flatMap((category) => category.items)
        .filter((item) => item.label.toLowerCase().includes(term))
    : SEARCHABLE_COMPONENT_CATEGORIES;

  const componentItems = query.trim()
    ? results
    : SEARCHABLE_COMPONENT_CATEGORIES;

  return (
    <div style={{ background: "var(--semantic-color-surface-page)", minHeight: 300 }}>
      <TopHeader
        logoText="A1 Design"
        logoHref="#"
        navItems={[
          { id: "home", label: "Home", icon: "home", href: "#" },
          {
            id: "components",
            label: "Components",
            icon: "widgets",
            active: true,
            menuHeader: ({ onClose }) => (
              <SearchField
                aria-label="Search components"
                autoComplete="off"
                name="top-header-components-search"
                size="compact"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onSearch={() => onClose()}
              />
            ),
            items: [
              { label: "Overview", icon: "widgets", href: "#" },
              { divider: true },
              ...componentItems,
            ],
          },
          { id: "docs", label: "Documentation", icon: "article", href: "#" },
        ]}
        actions={ACTIONS.slice(0, 2)}
      />
      {PAGE_CONTENT}
    </div>
  );
}

export const SearchableMenu = {
  name: "Searchable submenu",
  parameters: { controls: { include: [] } },
  render: () => <SearchableMenuExample />,
};

export const IconAbove = {
  name: "Icon above label",
  parameters: { controls: { include: [] } },
  render: () => (
    <div style={{ background: "var(--semantic-color-surface-page)", minHeight: 300 }}>
      <TopHeader
        logoText="A1 Design"
        logoHref="#"
        navIconPosition="above"
        navItems={NAV_ITEMS}
        actions={ACTIONS}
      />
      {PAGE_CONTENT}
    </div>
  ),
};

export const IconAboveResponsive = {
  name: "Icon above — responsive",
  parameters: { controls: { include: [] } },
  render: () => (
    <div style={{ background: "var(--semantic-color-surface-page)", minHeight: 300 }}>
      <TopHeader
        logoText="A1 Design"
        logoHref="#"
        navIconPosition={{ xs: "above", lg: "start" }}
        navItems={NAV_ITEMS}
        actions={ACTIONS}
      />
      <div
        style={{
          padding: "var(--base-spacing-24) var(--base-spacing-40)",
          fontFamily: "var(--component-paragraph-font-family)",
          fontSize: "var(--semantic-font-size-body-sm)",
          color: "var(--semantic-color-text-muted)",
        }}
      >
        Icon above at xs–md (compact stacked nav, no hamburger). Inline icon+label from lg up.
        Resize the viewport to see the transition.
      </div>
    </div>
  ),
};

export const LogoSlot = {
  name: "Custom logo node",
  parameters: { controls: { include: [] } },
  render: () => (
    <div style={{ background: "var(--semantic-color-surface-page)", minHeight: 300 }}>
      <TopHeader
        logo={
          <span
            style={{
              fontWeight: 900,
              fontSize: "var(--semantic-font-size-heading-sm)",
              letterSpacing: "-0.02em",
            }}
          >
            A1
            <span style={{ color: "var(--semantic-color-text-accent)" }}>.</span>
          </span>
        }
        logoHref="#"
        navItems={NAV_ITEMS}
        actions={ACTIONS}
      />
      {PAGE_CONTENT}
    </div>
  ),
};

// A portal keeps the React runtime in the host window, while the header belongs
// to the iframe viewport. Its menu must stay open even on a desktop host.
function EmbeddedHeaderExample() {
  const [frameDocument, setFrameDocument] = useState(null);
  const [selected, setSelected] = useState("Overview");
  useEffect(() => {
    if (!frameDocument) return undefined;
    const styles = [...document.querySelectorAll('style, link[rel="stylesheet"]')].map(node => node.cloneNode(true));
    styles.forEach(node => frameDocument.head.appendChild(node));
    frameDocument.documentElement.className = document.documentElement.className;
    return () => styles.forEach(node => node.remove());
  }, [frameDocument]);
  return <>
    <iframe title="Phone header preview" width="390" height="640"
      srcDoc={'<!doctype html><html lang="en"><head><title>Phone header preview</title></head><body></body></html>'}
      onLoad={event => setFrameDocument(event.currentTarget.contentDocument)} />
    {frameDocument && createPortal(<>
      <TopHeader logoText="Preview" logoHref="#"
        navItems={["Overview", "Details"].map(label => ({ id: label, label, onClick: () => setSelected(label) }))} />
      <main><Paragraph>{selected}</Paragraph></main>
    </>, frameDocument.body)}
  </>;
}

export const EmbeddedPhoneViewport = {
  name: "Embedded phone viewport",
  render: () => <EmbeddedHeaderExample />,
};
