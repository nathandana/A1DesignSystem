"use client";
import { createClient, type Session } from "@supabase/supabase-js";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import type { Workspace } from "../lib/wardrobe";
import {
  Button,
  EditorialPhoto,
  ErrorNote,
  Grid,
  Heading,
  Link,
  Paragraph,
  Section,
  Stack,
  TextField,
  useAction,
  type Api,
} from "./ui";
import { accountUrl, AppNavigation } from "./AppNavigation";
import { ReportForm, Reports } from "./Reports";
import { Stylist, stylistTab } from "./Stylist";
import { LoadingState } from "./LoadingState";
import { StyleQuiz } from "./StyleQuiz";
import { readQuiz } from "../lib/style-quiz";
import { Wardrobe } from "./Wardrobe";
import { History } from "./History";
import { Settings } from "./Settings";
import { Shopping, Wishlist } from "./Shopping";
import { ShoppingEvaluator } from "./ShoppingEvaluator";
import type { SettingsPage } from "../lib/settings-pages";

type Props = {
  section:
    | "stylist"
    | "wardrobe"
    | "history"
    | "wishlist"
    | "shopping"
    | "evaluate"
    | "onboarding"
    | "reports"
    | "settings";
  garmentId?: string;
  settingsPage?: SettingsPage;
  editGarment?: boolean;
  config: { url: string; key: string };
};
export function DressingRoom({
  section,
  config,
  garmentId,
  editGarment,
  settingsPage,
}: Props) {
  const [client] = useState(() =>
    config.url && config.key ? createClient(config.url, config.key) : null,
  );
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const query = useSearchParams();
  const tab = section === "stylist" ? stylistTab(query.get("tab")) : null;
  const workspacePath =
    tab === "today" || tab === "tomorrow"
      ? "workspace?day=" + tab
      : "workspace";
  const activePath = useRef(workspacePath);
  const [workspace, setWorkspace] = useState<{
    path: string;
    data: Workspace;
  } | null>(null);
  const data = workspace?.data;
  const current = workspace?.path === workspacePath;
  const [loadError, setLoadError] = useState("");
  const sequence = useRef(0);
  const uid = useRef<string | undefined>(undefined);
  const action = useAction();
  const [reportOpen, setReportOpen] = useState(false),
    [reportRevision, setReportRevision] = useState(0);
  useLayoutEffect(() => {
    activePath.current = workspacePath;
    sequence.current++;
    setLoadError("");
  }, [workspacePath]);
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
        setWorkspace(null);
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
    const path = activePath.current;
    try {
      const next = await api<Workspace>(path);
      if (version === sequence.current) {
        setWorkspace({ path, data: next });
        setLoadError("");
      }
    } catch (e) {
      if (version === sequence.current) {
        setLoadError(
          e instanceof Error ? e.message : "Couldn’t load the wardrobe.",
        );
      }
    }
  }, [api]);
  useEffect(() => {
    if (!session) return;
    void refresh();
    let boundary: number;
    function scheduleOutfitRefresh() {
      window.clearTimeout(boundary);
      const next = new Date();
      next.setHours(next.getHours() < 12 ? 12 : 24, 0, 0, 0);
      boundary = window.setTimeout(
        resume,
        Math.max(1, next.getTime() - Date.now()),
      );
    }
    function resume() {
      if (document.visibilityState !== "visible") return;
      void refresh();
      scheduleOutfitRefresh();
    }
    scheduleOutfitRefresh();
    document.addEventListener("visibilitychange", resume);
    // Renew private photo links while the tab stays open.
    const timer = window.setInterval(resume, 30 * 60 * 1000);
    return () => {
      document.removeEventListener("visibilitychange", resume);
      window.clearInterval(timer);
      window.clearTimeout(boundary);
    };
  }, [session?.access_token, refresh, workspacePath]);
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
    session &&
    section === "stylist" &&
    tab !== "future" &&
    tab !== "fit-check" &&
    current &&
    data?.outfit?.preview_url,
  );
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <AppNavigation
        key={session?.user.id ?? "signed-out"}
        section={
          section === "evaluate" || section === "shopping"
            ? "wishlist"
            : section
        }
        signedIn={Boolean(session)}
        hasWorkspace={Boolean(session && data)}
        openReport={() => setReportOpen(true)}
        signOut={signOut}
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
        contentWidth={
          section === "settings" && settingsPage !== "reference-photos"
            ? "md"
            : "2xl"
        }
        className={leadImage ? "today-with-lead" : undefined}
        padding={{ xs: leadImage ? "none" : "xs", md: "md" }}
      >
        {!ready ? (
          <LoadingState
            title={
              section === "onboarding"
                ? "Opening your style quiz"
                : "Opening Vermont Professor"
            }
          />
        ) : section === "onboarding" ? (
          <StyleQuiz
            key={session?.user.id || "guest"}
            client={client}
            signedIn={Boolean(session)}
            initial={readQuiz(session?.user.user_metadata?.vp_style_quiz)}
            onSaved={() => window.location.assign("/settings/style")}
          />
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
                  <Link size="sm" href={accountUrl}>
                    Forgot your password?
                  </Link>
                </Stack>
              </Stack>
            </Grid>
          </Section>
        ) : (
          <>
            <ErrorNote message={action.error} />
            {data && section !== "stylist" && <ErrorNote message={loadError} />}
            {!data && !loadError ? (
              <LoadingState
                title="Opening your wardrobe"
                description="Loading your garments and saved outfits."
              />
            ) : !data ? (
              <Stack as="section" gap={16} align="start">
                <Heading as="h1">Wardrobe access</Heading>
                <ErrorNote message={loadError} />
                {readQuiz(session?.user.user_metadata?.vp_style_quiz) && (
                  <Paragraph>
                    Your style quiz is saved to your A1 account.
                  </Paragraph>
                )}
                <Button variant="secondary" onClick={refresh}>
                  Try again
                </Button>
              </Stack>
            ) : section === "stylist" ? (
              <Stylist
                tab={tab}
                data={data}
                current={current}
                error={loadError}
                api={api}
                refresh={refresh}
              />
            ) : section === "reports" ? (
              <Reports
                api={api}
                revision={reportRevision}
                open={() => setReportOpen(true)}
              />
            ) : section === "history" ? (
              <History refresh={refresh} data={data} api={api} />
            ) : section === "wishlist" ? (
              <Wishlist
                editId={editGarment ? garmentId : undefined}
                api={api}
                refresh={refresh}
                data={data}
              />
            ) : section === "shopping" ? (
              <Shopping
                editId={editGarment ? garmentId : undefined}
                api={api}
                refresh={refresh}
                data={data}
              />
            ) : section === "evaluate" ? (
              <ShoppingEvaluator api={api} refresh={refresh} data={data} />
            ) : section === "settings" ? (
              <Settings
                key={settingsPage ?? "index"}
                page={settingsPage}
                data={data}
                api={api}
                refresh={refresh}
              />
            ) : (
              <Wardrobe
                data={data}
                api={api}
                refresh={refresh}
                garmentId={garmentId}
                editGarment={editGarment}
              />
            )}
          </>
        )}
      </Section>
    </>
  );
}
