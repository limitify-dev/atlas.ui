"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Never retry a rate-limited request — the backend already told
            // us to back off. Other errors still get a couple of retries
            // for transient network blips.
            retry: (failureCount, error) => {
              if (error instanceof ApiError && error.statusCode === 429) return false;
              return failureCount < 2;
            },
            // Without a staleTime every screen re-mount (tab switch, nav
            // back) refetches over the network instead of serving the
            // cache — 30s keeps data reasonably fresh while actually
            // behaving like a cache.
            staleTime: 1000 * 30,
          },
        },
      }),
  );

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
