"use client";

import { Suspense, useEffect } from "react";
import { usePathname } from "next/navigation";
import { BottomNav, TopNav } from "./navigation";
import { ToastViewport } from "@/components/ui/toast";
import { LibraryCountsProvider } from "@/lib/library-context";
import { EntriesProvider } from "@/lib/entries-context";
import { WatchlistProvider } from "@/lib/watchlist-context";
import { clearSavedLists } from "@/lib/use-saved-list";

function AppShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isTvLayoutPage = pathname === "/" || pathname === "/favourites" || pathname === "/watchlist" || pathname === "/discover" || pathname === "/stats";

  return (
    <>
      <Suspense><TopNav /></Suspense>
      <main
        className={`pt-[env(safe-area-inset-top)] lg:pt-[52px] ${
          isTvLayoutPage
            ? "h-[100dvh] overflow-hidden flex flex-col lg:h-screen"
            : "pb-20 lg:pb-0 flex-1"
        }`}
      >
        {children}
      </main>
      <Suspense><BottomNav /></Suspense>
      <ToastViewport />

      {/* Wall zone — darkened bottom edge so ambient glow reads against it */}
      <div className="wall-zone hidden lg:block" />

{/* Search FAB removed — search is inline on each page */}
    </>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const isLoginPage = usePathname() === "/login";

  useEffect(() => {
    if (isLoginPage) clearSavedLists();
  }, [isLoginPage]);

  // No lists on the login page: they start loading once someone is signed in.
  if (isLoginPage) {
    return <>{children}<ToastViewport /></>;
  }

  return (
    <EntriesProvider>
      <WatchlistProvider>
        <LibraryCountsProvider>
          <AppShellInner>{children}</AppShellInner>
        </LibraryCountsProvider>
      </WatchlistProvider>
    </EntriesProvider>
  );
}
