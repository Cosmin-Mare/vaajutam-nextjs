import { useEffect, useState } from "react";

/**
 * False on the server and during the first client render, true once React runs.
 * Forms keep their submit button disabled until then, so a click before the page's
 * JavaScript loads cannot fall back to a native GET that puts the fields in the URL.
 */
export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return hydrated;
}
