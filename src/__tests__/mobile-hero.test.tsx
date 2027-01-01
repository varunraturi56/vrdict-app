import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MobileHero } from "@/components/ui/mobile-hero";
import { ROTATION_INTERVAL_MS, useHeroRotation } from "@/hooks/use-hero-rotation";

const hero = (id: string) => ({ id, title: `Film ${id}`, poster: `/${id}.jpg` });

describe("moving banner", () => {
  afterEach(() => vi.useRealTimers());

  it("slides the old title out as the new one comes in", () => {
    const props = { eyebrow: "From your collection", rgb: "1,2,3", facts: null, onSelect: vi.fn() };
    const { rerender, container } = render(<MobileHero {...props} item={hero("1")} />);
    rerender(<MobileHero {...props} item={hero("2")} />);
    expect(screen.getByRole("button", { name: /Film 2/ })).toBeInTheDocument();
    const leaving = container.querySelector("[aria-hidden=true][data-slide]");
    expect(leaving).toHaveTextContent("Film 1");
    rerender(<MobileHero {...props} item={hero("3")} />);
    expect(container.querySelectorAll("[data-slide]")).toHaveLength(2);
  });

  it("opens the title on show", () => {
    const onSelect = vi.fn();
    render(<MobileHero item={hero("1")} eyebrow="" rgb="1,2,3" facts={null} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("button"));
    expect(onSelect).toHaveBeenCalledOnce();
  });

  it("always moves on to a different title", () => {
    vi.useFakeTimers();
    const films = [hero("1"), hero("2")];
    const { result } = renderHook(() => useHeroRotation(films));
    for (let i = 0; i < 12; i++) {
      const before = result.current;
      act(() => { vi.advanceTimersByTime(ROTATION_INTERVAL_MS); });
      expect(result.current).not.toBe(before);
    }
  });
});
