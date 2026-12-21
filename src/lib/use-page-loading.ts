import { useEffect, useState } from "react";
import { useRouter } from "next/router";

const pathOf = (url: string) => url.split(/[?#]/)[0];

/**
 * True while a client-side navigation to another page has taken longer than `delayMs`.
 * Fast (prefetched) navigations never flash a skeleton; hash links on the same page are ignored.
 */
export function usePageLoading(delayMs = 250): boolean {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onStart = (url: string, { shallow }: { shallow: boolean }) => {
      if (shallow || pathOf(url) === pathOf(router.asPath)) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        setLoading(true);
        window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      }, delayMs);
    };
    const onDone = () => {
      clearTimeout(timer);
      setLoading(false);
    };
    router.events.on("routeChangeStart", onStart);
    router.events.on("routeChangeComplete", onDone);
    router.events.on("routeChangeError", onDone);
    return () => {
      clearTimeout(timer);
      router.events.off("routeChangeStart", onStart);
      router.events.off("routeChangeComplete", onDone);
      router.events.off("routeChangeError", onDone);
    };
  }, [router, delayMs]);

  return loading;
}
