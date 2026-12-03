import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { engineApi, queryKeys } from "@/api";
import { setAuthTokenGetter } from "./tokenBridge";
import { useAppAuth } from "./useAppAuth";

/**
 * Keeps the HTTP client token getter, backend user registration (GET /me),
 * and user-scoped React Query cache synchronized with Clerk auth state.
 */
export function ClerkSync() {
  const { isConfigured, isLoaded, isSignedIn, userId, getToken } = useAppAuth();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null>(null);
  const syncedUserIdRef = useRef<string | null>(null);
  const getTokenRef = useRef(getToken);
  useEffect(() => {
    getTokenRef.current = getToken;
  }, [getToken]);

  useEffect(() => {
    setAuthTokenGetter(isConfigured && isSignedIn ? (opts) => getTokenRef.current(opts) : null);
  }, [isConfigured, isSignedIn]);

  useEffect(() => () => setAuthTokenGetter(null), []);

  useEffect(() => {
    if (!isConfigured || !isLoaded) return;

    const prevUserId = prevUserIdRef.current;
    if (prevUserId && prevUserId !== userId) {
      queryClient.removeQueries({ queryKey: queryKeys.kundlis.all });
      queryClient.removeQueries({ queryKey: queryKeys.me });
    }
    prevUserIdRef.current = userId;

    if (!isSignedIn || !userId) {
      syncedUserIdRef.current = null;
      return;
    }

    if (syncedUserIdRef.current === userId) return;

    let cancelled = false;
    (async () => {
      const token = await getTokenRef.current();
      if (!token || cancelled) return;
      const profile = await queryClient.fetchQuery({
        queryKey: queryKeys.me,
        queryFn: ({ signal }) => engineApi.auth.me({ signal }),
        staleTime: 5 * 60_000,
      });
      if (cancelled) return;
      syncedUserIdRef.current = userId;
      queryClient.setQueryData(queryKeys.me, profile);
      const hasLoadedNonEmptyKundlis = queryClient
        .getQueryCache()
        .findAll({ queryKey: queryKeys.kundlis.all })
        .some((q) => q.state.status === "success" && Array.isArray(q.state.data) && q.state.data.length > 0);
      const isFetchingKundlis = queryClient.isFetching({ queryKey: queryKeys.kundlis.all }) > 0;
      if (!hasLoadedNonEmptyKundlis && !isFetchingKundlis) {
        queryClient.invalidateQueries({ queryKey: queryKeys.kundlis.all }).catch(() => {});
      }
    })().catch(() => {
      // Non-fatal: retry on next session update or explicit profile read.
    });

    return () => {
      cancelled = true;
    };
  }, [isConfigured, isLoaded, isSignedIn, queryClient, userId]);

  return null;
}
