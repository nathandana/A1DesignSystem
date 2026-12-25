"use client";
import { useEffect, useState } from "react";
import {
  BottomDrawer,
  IconButton,
  Link,
  Menu,
  MenuItem,
  MenuSection,
  TopHeader,
} from "./ui";

export const accountUrl = "https://a1design.app/account";

const todayLink = {
  id: "today",
  label: "Today",
  href: "/",
  icon: "calendar_today",
};
const primaryLinks = [
  todayLink,
  { id: "wardrobe", label: "Wardrobe", href: "/wardrobe", icon: "checkroom" },
  { id: "history", label: "History", href: "/history", icon: "history" },
  { id: "planner", label: "Planner", href: "/planner", icon: "event_note" },
];
const moreLinks = [
  { id: "fit-check", label: "Fit check", href: "/fit-check" },
  { id: "wishlist", label: "Wishlist", href: "/wishlist" },
  { id: "shopping", label: "Shopping", href: "/shopping" },
];
const accountLinks = [
  { id: "settings", label: "Settings", href: "/settings" },
  { id: "reports", label: "My reports", href: "/reports" },
];

type Props = {
  section: string;
  signedIn: boolean;
  hasWorkspace: boolean;
  openReport: () => void;
  signOut: () => void;
};

function MobileNavigation({
  section,
  signedIn,
  hasWorkspace,
  openReport,
  signOut,
}: Props) {
  const [moreOpen, setMoreOpen] = useState(false);
  if (!signedIn)
    return (
      <BottomDrawer
        items={[
          {
            id: "home",
            label: "Vermont Professor",
            href: "/",
            icon: "home",
            active: section === "today",
          },
          {
            id: "account",
            label: "A1 account",
            href: accountUrl,
            icon: "account_circle",
          },
        ]}
      />
    );

  const destinations = hasWorkspace ? primaryLinks : [todayLink];
  const extraLinks = hasWorkspace
    ? [...moreLinks, ...accountLinks]
    : accountLinks;
  return (
    <>
      <BottomDrawer
        items={[
          ...destinations.map((link) => ({
            ...link,
            active: section === link.id,
          })),
          {
            id: "more",
            label: "More",
            icon: "menu",
            active: extraLinks.some((link) => section === link.id),
            onClick: () => setMoreOpen((open) => !open),
          },
        ]}
      />
      <Menu
        open={moreOpen}
        aria-label="More"
        onClose={() => setMoreOpen(false)}
      >
        <MenuSection>
          {extraLinks.map((link) => (
            <MenuItem
              key={link.id}
              href={link.href}
              active={section === link.id}
            >
              {link.label}
            </MenuItem>
          ))}
        </MenuSection>
        <MenuSection>
          <MenuItem
            icon="edit"
            aria-haspopup="dialog"
            onClick={() => {
              setMoreOpen(false);
              openReport();
            }}
          >
            Report
          </MenuItem>
          <MenuItem
            onClick={() => {
              setMoreOpen(false);
              signOut();
            }}
          >
            Sign out
          </MenuItem>
        </MenuSection>
      </Menu>
    </>
  );
}

export function AppNavigation(props: Props) {
  const { section, signedIn, hasWorkspace, openReport, signOut } = props;
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const max = getComputedStyle(document.documentElement).getPropertyValue(
      "--breakpoint-sm-max",
    );
    const query = window.matchMedia(`screen and (max-width: ${max.trim()})`);
    const sync = () => setMobile(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  if (mobile) return <MobileNavigation {...props} />;
  return (
    <TopHeader
      className="vp-desktop-header"
      logoText={<span className="wordmark">Vermont Professor</span>}
      navIconPosition={hasWorkspace ? "start" : "hidden"}
      navItems={
        hasWorkspace
          ? [...primaryLinks, ...moreLinks].map(({ id, label, href }) => ({
              id,
              label,
              href,
              active: section === id,
            }))
          : []
      }
      actions={
        signedIn
          ? [
              {
                id: "settings",
                icon: "settings",
                label: "Settings menu",
                active: section === "settings",
                items: [
                  ...accountLinks,
                  { label: "Sign out", onClick: signOut },
                ],
              },
            ]
          : []
      }
      endContent={
        signedIn ? (
          <IconButton
            size="sm"
            variant="secondary"
            icon="edit"
            label="Report"
            title="Report a bug or request a feature"
            aria-haspopup="dialog"
            onClick={openReport}
          />
        ) : (
          <Link size="sm" href={accountUrl}>
            A1 account
          </Link>
        )
      }
    />
  );
}
