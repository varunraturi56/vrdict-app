import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MobilePosterGrid } from "@/components/ui/mobile-poster-grid";
import { tiltAt } from "@/lib/poster-depth";

const at = (centre: number, extra = {}) => tiltAt({ centre, height: 170, view: 600, side: 0, speed: 0, before: 999, after: 999, ...extra });

describe("how far a poster leans", () => {
  it("is flat in the middle of the screen", () => {
    expect(at(280)).toEqual({ x: 0, y: 0, z: 0, shade: 0 });
  });

  it("leans back more, and sits deeper and darker, the lower it is", () => {
    const low = at(450), lower = at(600);
    expect(low.x).toBeGreaterThan(0);
    expect(lower.x).toBeGreaterThan(low.x);
    expect(lower.z).toBeLessThan(low.z);
    expect(lower.shade).toBeGreaterThan(low.shade);
  });

  it("leans the other way, more gently, as it leaves at the top", () => {
    expect(at(0).x).toBeLessThan(0);
    expect(Math.abs(at(0).x)).toBeLessThan(at(600).x);
  });

  it("is flat for the first row of a list that has not been scrolled", () => {
    expect(at(87, { before: 0 })).toEqual({ x: 0, y: 0, z: 0, shade: 0 });
  });

  it("is flat for the last row once the list has ended", () => {
    expect(at(560, { after: 0 })).toEqual({ x: 0, y: 0, z: 0, shade: 0 });
  });

  it("turns the outer columns inwards", () => {
    expect(at(560, { side: -1 }).y).toBe(-at(560, { side: 1 }).y);
    expect(at(560, { side: -1 }).y).toBeGreaterThan(0);
  });

  it("leans further during a quick flick", () => {
    expect(at(560, { speed: 2 }).x).toBeGreaterThan(at(560).x);
  });
});

describe("the phone poster grid", () => {
  const ROW = 170;
  let reduced = false;
  beforeEach(() => {
    reduced = false;
    vi.stubGlobal("matchMedia", () => ({ matches: reduced }));
    // jsdom lays nothing out: three posters to a row, in a view 600 high.
    const gridIndex = (element: HTMLElement) => [...(element.parentElement?.children ?? [])].indexOf(element);
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (this: HTMLElement) { return Math.floor(gridIndex(this) / 3) * ROW; });
    vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(function (this: HTMLElement) { return (gridIndex(this) % 3) * 120; });
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(120);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(ROW);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(4000);
  });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  const films = Array.from({ length: 60 }, (_, i) => ({ id: String(i), title: `Film ${i}`, poster: `/${i}.jpg` }));
  const setup = (onSelect = vi.fn()) => {
    render(<div style={{ overflowY: "auto" }}><MobilePosterGrid items={films} onSelect={onSelect} /></div>);
    return onSelect;
  };
  const poster = (i: number) => screen.getByRole("button", { name: `Film ${i}` }).querySelector<HTMLElement>("[data-poster]")!;

  it("leans the row arriving at the bottom and leaves the first row flat", () => {
    setup();
    expect(poster(1).style.transform).toBe("");
    expect(poster(10).style.transform).toContain("rotateX");
  });

  it("lifts a poster while it is pressed, and settles it afterwards", async () => {
    setup();
    const button = screen.getByRole("button", { name: "Film 1" });
    fireEvent.pointerDown(button, { clientX: 130, clientY: 10, pointerId: 1, button: 0 });
    await waitFor(() => expect(poster(1).style.transform).toContain("translateZ"));
    fireEvent.pointerUp(button, { pointerId: 1 });
    await waitFor(() => expect(poster(1).style.transform).toBe(""), { timeout: 2000 });
  });

  it("still opens the title when tapped", () => {
    const onSelect = setup();
    fireEvent.click(screen.getByRole("button", { name: "Film 4" }));
    expect(onSelect).toHaveBeenCalledWith(films[4]);
  });

  it("stays flat for people who have turned motion off", () => {
    reduced = true;
    setup();
    expect(poster(10).style.transform).toBe("");
  });
});
