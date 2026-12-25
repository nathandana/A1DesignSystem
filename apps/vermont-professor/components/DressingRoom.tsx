"use client";
import { createClient, type Session } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import { localDay, type Workspace } from "../lib/wardrobe";
import {
  Button,
  EditorialPhoto,
  ErrorNote,
  Grid,
  Heading,
  IconButton,
  Link,
  Paragraph,
  Section,
  Stack,
  TextField,
  TopHeader,
  useAction,
  type Api,
} from "./ui";
import { ReportForm, Reports } from "./Reports";
import { Today } from "./Today";
import { FitCheck } from "./FitCheck";
import { Planner } from "./Planner";
import { StyleQuiz } from "./StyleQuiz";
import { readQuiz } from "../lib/style-quiz";
import { Wardrobe } from "./Wardrobe";
import { History } from "./History";
import { Settings } from "./Settings";
import { Shopping, Wishlist } from "./Shopping";

type Props = {
  section:
    | "today"
    | "wardrobe"
    | "history"
    | "wishlist"
    | "shopping"
    | "onboarding"
    | "planner"
    | "fit-check"
    | "reports"
    | "settings";
  garmentId?: string;
  config: { url: string; key: string };
};
const account = "https://a1design.app/account";
export function DressingRoom({ section, config, garmentId }: Props) {
  const [client] = useState(() =>
    config.url && config.key ? createClient(config.url, config.key) : null,
  );
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<Workspace | null>(null);
  const [loadError, setLoadError] = useState("");
  const sequence = useRef(0);
  const uid = useRef<string | undefined>(undefined);
  const action = useAction();
  const [reportOpen, setReportOpen] = useState(false),
    [reportRevision, setReportRevision] = useState(0);
  useEffect(() => {
    if (!client) {
      setReady(true);
      return;
    }
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, next) => {
      if (uid.current !== next?.user.id) {
        uid.current = next?.user.id;
        sequence.current++;
        setData(null);
        setLoadError("");
      }
      setSession(next);
      setReady(true);
    });
    return () => subscription.unsubscribe();
  }, [client]);
  const api: Api = useCallback(
    async <T,>(path: string, options: RequestInit = {}) => {
      const active = await client?.auth.getSession();
      const token = active?.data.session?.access_token;
      if (!token) throw new Error("Sign in with your A1 account to continue.");
      const headers = new Headers(options.headers);
      headers.set("Authorization", "Bearer " + token);
      headers.set(
        "X-Wardrobe-Time-Zone",
        Intl.DateTimeFormat().resolvedOptions().timeZone,
      );
      const result = await fetch("/api/" + path, {
        ...options,
        headers,
        cache: "no-store",
      }).catch(() => {
        throw new Error(
          "Couldn’t reach Professor. Check your connection and refresh to see the last saved state before retrying.",
        );
      });
      const parsed = await result.json().catch(() => ({
        error:
          "The server returned an unreadable response. Refresh to check the saved state and retry.",
      }));
      if (!result.ok) {
        const ref = parsed.reference || result.headers.get("x-nf-request-id");
        throw new Error(
          (parsed.error || "Professor could not finish this request.") +
            " (" +
            ["HTTP " + result.status, parsed.code, ref && "reference " + ref]
              .filter(Boolean)
              .join(" · ") +
            ")",
        );
      }
      return parsed as T;
    },
    [client],
  );
  const refresh = useCallback(async () => {
    const version = ++sequence.current;
    try {
      const next = await api<Workspace>("workspace?day=" + localDay());
      if (version === sequence.current) {
        setData(next);
        setLoadError("");
      }
    } catch (e) {
      if (version === sequence.current) {
        setData(null);
        setLoadError(
          e instanceof Error ? e.message : "Couldn’t load the wardrobe.",
        );
      }
    }
  }, [api]);
  useEffect(() => {
    if (!session) return;
    void refresh();
    const resume = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", resume);
    // Renew private photo links and pick up the new local day on an open tab.
    const timer = window.setInterval(resume, 30 * 60 * 1000);
    let midnight: number;
    function refreshAtMidnight() {
      const next = new Date();
      next.setHours(24, 0, 0, 0);
      midnight = window.setTimeout(
        () => {
          resume();
          refreshAtMidnight();
        },
        Math.max(1, next.getTime() - Date.now()),
      );
    }
    refreshAtMidnight();
    return () => {
      document.removeEventListener("visibilitychange", resume);
      window.clearInterval(timer);
      window.clearTimeout(midnight);
    };
  }, [session?.access_token, refresh]);
  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await action.run(async () => {
      if (!client)
        throw new Error(
          "A1 sign-in needs to be configured for this deployment.",
        );
      const { error } = await client.auth.signInWithPassword({
        email: String(form.get("email")).trim(),
        password: String(form.get("password")),
      });
      if (error)
        throw new Error(
          error.status === 400
            ? "Check your A1 email and password, then try again."
            : "A1 sign-in is unavailable. Try again in a moment.",
        );
    });
  }
  function signOut() {
    void action.run(async () => {
      const result = await client?.auth.signOut({ scope: "local" });
      if (result?.error) throw new Error("Couldn’t sign out. Try again.");
    });
  }
  const leadImage = Boolean(
    session && section === "today" && data?.outfit?.preview_url,
  );
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <TopHeader
        key={session?.user.id ?? "signed-out"}
        logoText={<span className="wordmark">Vermont Professor</span>}
        navIconPosition={session && data ? "start" : "hidden"}
        navItems={
          session && data
            ? [
                {
                  id: "today",
                  label: "Today",
                  href: "/",
                  active: section === "today",
                },
                {
                  id: "wardrobe",
                  label: "Wardrobe",
                  href: "/wardrobe",
                  active: section === "wardrobe",
                },
                {
                  id: "history",
                  label: "History",
                  href: "/history",
                  active: section === "history",
                },
                {
                  id: "planner",
                  label: "Planner",
                  href: "/planner",
                  active: section === "planner",
                },
                {
                  id: "fit-check",
                  label: "Fit check",
                  href: "/fit-check",
                  active: section === "fit-check",
                },
                {
                  id: "wishlist",
                  label: "Wishlist",
                  href: "/wishlist",
                  active: section === "wishlist",
                },
                {
                  id: "shopping",
                  label: "Shopping",
                  href: "/shopping",
                  active: section === "shopping",
                },
              ]
            : []
        }
        actions={
          session
            ? [
                {
                  id: "settings",
                  icon: "settings",
                  label: "Settings menu",
                  active: section === "settings",
                  items: [
                    { label: "Settings", href: "/settings" },
                    { label: "My reports", href: "/reports" },
                    { label: "Sign out", onClick: signOut },
                  ],
                },
              ]
            : []
        }
        endContent={
          session ? (
            <IconButton
              size="sm"
              variant="secondary"
              icon="edit"
              label="Report"
              title="Report a bug or request a feature"
              aria-haspopup="dialog"
              onClick={() => setReportOpen(true)}
            />
          ) : (
            <Link size="sm" href={account}>
              A1 account
            </Link>
          )
        }
      />
      {session && reportOpen && (
        <ReportForm
          key={`report-${session.user.id}`}
          api={api}
          close={() => setReportOpen(false)}
          onSaved={() => setReportRevision((n) => n + 1)}
        />
      )}
      <Section
        as="main"
        id="main"
        contentWidth="2xl"
        className={leadImage ? "today-with-lead" : undefined}
        padding={{ xs: leadImage ? "none" : "xs", md: "md" }}
      >
        {section === "onboarding" ? (
          !ready ? (
            <Paragraph role="status">Opening your style quiz…</Paragraph>
          ) : (
            <StyleQuiz
              key={session?.user.id || "guest"}
              client={client}
              signedIn={Boolean(session)}
              initial={readQuiz(session?.user.user_metadata?.vp_style_quiz)}
              onSaved={() => window.location.assign("/settings")}
            />
          )
        ) : !session ? (
          <Section padding="none" surface="page" borderSize="xs">
            <Grid
              columns={{ xs: 1, md: 2 }}
              gap="none"
              className="login-layout"
            >
              <div className="login-photo">
                <EditorialPhoto />
              </div>
              <Stack align="center" justify="center" className="login-panel">
                <Stack className="login-copy" gap={24}>
                  <Heading
                    as="h1"
                    size={{ xs: "xl", lg: "xxl" }}
                    textWrap="balance"
                  >
                    Your wardrobe
                  </Heading>
                  <Paragraph size={{ xs: "md", md: "lg" }} color="muted">
                    Sign in with your A1 account to dress for the day with the
                    clothes you own.
                  </Paragraph>
                  <form onSubmit={login}>
                    <Stack gap={20}>
                      <TextField
                        type="email"
                        name="email"
                        label="Email address"
                        autoComplete="username"
                        required
                      />
                      <TextField
                        type="password"
                        name="password"
                        label="Password"
                        autoComplete="current-password"
                        required
                      />
                      <ErrorNote
                        message={
                          action.error ||
                          (!client
                            ? "A1 sign-in needs to be configured for this deployment."
                            : "")
                        }
                      />
                      <Button
                        type="submit"
                        fullWidth
                        size="lg"
                        loading={action.pending}
                        disabled={!ready || !client}
                      >
                        Sign in
                      </Button>
                    </Stack>
                  </form>
                  <Link href="/onboarding">
                    Take the style quiz and create an account
                  </Link>
                  <Link size="sm" href={account}>
                    Forgot your password?
                  </Link>
                </Stack>
              </Stack>
            </Grid>
          </Section>
        ) : (
          <>
            <ErrorNote message={action.error} />
            {!data ? (
              <Stack as="section" gap={16} align="start">
                <Heading as="h1">
                  {loadError ? "Wardrobe access" : "Opening your wardrobe"}
                </Heading>
                {loadError ? (
                  <>
                    <ErrorNote message={loadError} />
                    {readQuiz(session?.user.user_metadata?.vp_style_quiz) && (
                      <Paragraph>
                        Your style quiz is saved to your A1 account.
                      </Paragraph>
                    )}
                    <Button variant="secondary" onClick={refresh}>
                      Try again
                    </Button>
                  </>
                ) : (
                  <Paragraph role="status">
                    Loading your private wardrobe…
                  </Paragraph>
                )}
              </Stack>
            ) : section === "today" ? (
              <Today data={data} api={api} refresh={refresh} />
            ) : section === "reports" ? (
              <Reports
                api={api}
                revision={reportRevision}
                open={() => setReportOpen(true)}
              />
            ) : section === "history" ? (
              <History refresh={refresh} data={data} api={api} />
            ) : section === "planner" ? (
              <Planner data={data} api={api} />
            ) : section === "fit-check" ? (
              <FitCheck data={data} api={api} />
            ) : section === "wishlist" ? (
              <Wishlist api={api} refresh={refresh} data={data} />
            ) : section === "shopping" ? (
              <Shopping api={api} refresh={refresh} data={data} />
            ) : section === "settings" ? (
              <Settings data={data} api={api} refresh={refresh} />
            ) : (
              <Wardrobe
                data={data}
                api={api}
                refresh={refresh}
                garmentId={garmentId}
              />
            )}
          </>
        )}
      </Section>
    </>
  );
}
