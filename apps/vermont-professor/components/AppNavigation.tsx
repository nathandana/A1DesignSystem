"use client";
import { useState } from "react";
import { SiteSearch } from "./SiteSearch";
import { useMobile } from "./useMobile";
import {
  BottomDrawer,
  IconButton,
  Link,
  Menu,
  MenuItem,
  MenuSection,
  TopHeader,
  Stack,
  type Api,
} from "./ui";

export const accountUrl = "https://a1design.app/account";

const stylistLink = {
  id: "stylist",
  label: "Stylist",
  href: "/",
  icon: "calendar_today",
};
const primaryLinks = [
  stylistLink,
  { id: "wardrobe", label: "Wardrobe", href: "/wardrobe", icon: "checkroom" },
  { id: "wishlist", label: "Wishlist", href: "/wishlist", icon: "favorite" },
];
const accountLinks = [
  { id: "settings", label: "Settings", href: "/settings" },
  { id: "reports", label: "My reports", href: "/reports" },
];

type Props = {
  api: Api;
  workspace?: import("../lib/wardrobe").Workspace;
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
            active: section === "stylist",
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

  const destinations = hasWorkspace ? primaryLinks : [stylistLink];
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
            active: accountLinks.some((link) => section === link.id),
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
          {accountLinks.map((link) => (
            <MenuItem
              key={link.id}
              href={link.href}
              onClick={() => setMoreOpen(false)}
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
  const mobile = useMobile();
  return (
    <>
      <TopHeader
        className="vp-app-header"
        logoText={<span className="wordmark">Vermont Professor</span>}
        navIconPosition={hasWorkspace && !mobile ? "start" : "hidden"}
        navItems={
          hasWorkspace && !mobile
            ? primaryLinks.map(({ id, label, href }) => ({
                id,
                label,
                href,
                active: section === id,
              }))
            : []
        }
        actions={
          signedIn && !mobile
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
            <Stack direction="row" align="center" gap={8}>
              {props.workspace && (
                <SiteSearch api={props.api} data={props.workspace} />
              )}
              {!mobile && (
                <IconButton
                  size="sm"
                  variant="secondary"
                  icon="edit"
                  label="Report"
                  title="Report a bug or request a feature"
                  aria-haspopup="dialog"
                  onClick={openReport}
                />
              )}
            </Stack>
          ) : mobile ? null : (
            <Link size="sm" href={accountUrl}>
              A1 account
            </Link>
          )
        }
      />
      {mobile && <MobileNavigation {...props} />}
    </>
  );
}
