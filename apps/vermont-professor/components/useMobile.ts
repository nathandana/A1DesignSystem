"use client";
import { useEffect, useState } from "react";

export function useMobile() {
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

  return mobile;
}
