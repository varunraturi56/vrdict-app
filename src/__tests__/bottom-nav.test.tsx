import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { BottomNav } from "@/components/layout/navigation";

const at = vi.hoisted(() => ({ path: "/", params: new URLSearchParams() }));
vi.mock("next/navigation", () => ({ usePathname: () => at.path, useSearchParams: () => at.params, useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/app/login/actions/auth", () => ({ logout: vi.fn() }));

it.each([["/", "", "Home"], ["/", "view=library", "Library"], ["/", "tab=tv", "Library"], ["/watchlist", "", "Watchlist"]])(
  "marks %s?%s as %s, and only that", (path, query, label) => {
    at.path = path; at.params = new URLSearchParams(query);
    render(<BottomNav />);
    const current = screen.getAllByRole("link").filter((link) => link.getAttribute("aria-current") === "page");
    expect(current.map((link) => link.textContent)).toEqual([label]);
  });
