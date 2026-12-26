"use client";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  createClient,
  type SupabaseClient,
  type Session,
} from "@supabase/supabase-js";
import { WorkspaceCache } from "../lib/workspace-cache";
type Account = {
  client: SupabaseClient | null;
  session: Session | null;
  ready: boolean;
  cache: WorkspaceCache;
};
const AccountContext = createContext<Account | null>(null);
export const useOptionalProfessorSession = () => useContext(AccountContext);
export function useProfessorSession() {
  const account = useOptionalProfessorSession();
  if (!account) throw new Error("Missing Professor session.");
  return account;
}
export function ProfessorSession({
  config,
  children,
}: {
  config: { url: string; key: string };
  children: ReactNode;
}) {
  const [client] = useState(() =>
    config.url && config.key ? createClient(config.url, config.key) : null,
  );
  const [session, setSession] = useState<Session | null>(null),
    [ready, setReady] = useState(!client);
  const cache = useMemo(() => new WorkspaceCache(), [session?.user.id]);
  const router = useRouter();
  useEffect(() => {
    if (!client) return;
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setReady(true);
    });
    return () => subscription.unsubscribe();
  }, [client]);
  useEffect(() => {
    if (session) router.prefetch("/");
  }, [router, session?.user.id]);
  function follow(e: MouseEvent<HTMLDivElement>) {
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.shiftKey ||
      !(e.target instanceof Element)
    )
      return;
    const anchor = e.target.closest<HTMLAnchorElement>("a[href]");
    if (
      !anchor ||
      anchor.hasAttribute("download") ||
      (anchor.target && anchor.target !== "_self")
    )
      return;
    const dest = new URL(anchor.href);
    if (
      dest.origin !== window.location.origin ||
      !["http:", "https:"].includes(dest.protocol) ||
      !/^\/(?:$|(?:wardrobe|settings|stylist|history|wishlist|shopping|reports|onboarding|planner|fit-check|reference-photos)(?:\/|$))/.test(
        dest.pathname,
      )
    )
      return;
    if (
      dest.hash &&
      dest.pathname === location.pathname &&
      dest.search === location.search
    )
      return;
    e.preventDefault();
    if (dest.href !== location.href)
      router.push(dest.pathname + dest.search + dest.hash);
  }
  return (
    <AccountContext.Provider value={{ client, session, ready, cache }}>
      <div onClick={follow}>{children}</div>
    </AccountContext.Provider>
  );
}
