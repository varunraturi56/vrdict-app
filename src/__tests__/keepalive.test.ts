import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/keepalive/route";

const h = vi.hoisted(() => ({ error: null as null | { message: string }, tables: [] as string[] }));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: (table: string) => {
      h.tables.push(table);
      return { select: () => ({ limit: () => Promise.resolve({ data: [], error: h.error }) }) };
    },
  }),
}));

vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://localhost");
vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test");

describe("keepalive route", () => {
  beforeEach(() => {
    h.error = null;
    h.tables = [];
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("queries the database and reports success", async () => {
    const response = await GET();
    expect(h.tables).toEqual(["entries"]);
    expect(response.status).toBe(200);
  });

  it("reports failure, without leaking the error, so a dead database shows in the cron log", async () => {
    h.error = { message: "secret detail" };
    const response = await GET();
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("secret detail");
  });
});
