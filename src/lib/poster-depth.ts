/** The strengths of the 3D motion: degrees, pixels and opacity at the very edge of the screen. */
const ARRIVING = { lean: 40, back: -85, shade: 0.42 };
const LEAVING = { lean: 26, back: -50, shade: 0.3 };
const INWARDS = 7;
const FLICK = 16;
const PRESS = { lift: 42, tilt: 12, shine: 0.6 };
const PERSPECTIVE = 700;
/** Posters whose centres lie between these shares of the screen's height are flat and easy to read. */
const FLAT_FROM = 0.34, FLAT_TO = 0.56;
/** Over this many pixels from either end of the list the lean fades out, so its ends rest flat. */
const END_ZONE = 140;
/** Scrolling faster than this, in pixels per millisecond, is a flick and not a press. */
const TOO_FAST_TO_PRESS = 0.35;

const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));

/**
 * How a poster leans, from where its centre is on the screen. `side` runs from -1 in the left column to 1
 * in the right. `before` and `after` are how far the list can still scroll up and down.
 */
export function tiltAt({ centre, height, view, side, speed, before, after }: {
  centre: number; height: number; view: number; side: number; speed: number; before: number; after: number;
}) {
  const arriving = clamp((centre - view * FLAT_TO) / (view * (1 - FLAT_TO) + height / 2)) * clamp(after / END_ZONE);
  const leaving = clamp((view * FLAT_FROM - centre) / (view * FLAT_FROM + height / 2)) * clamp(before / END_ZONE);
  const edge = Math.max(arriving, leaving);
  if (edge === 0) return { x: 0, y: 0, z: 0, shade: 0 };
  const flick = clamp(Math.abs(speed) / 1.5) * FLICK * edge;
  return {
    x: arriving * ARRIVING.lean - leaving * LEAVING.lean + (arriving > leaving ? flick : -flick),
    y: -side * INWARDS * edge,
    z: arriving * ARRIVING.back + leaving * LEAVING.back,
    shade: arriving * ARRIVING.shade + leaving * LEAVING.shade,
  };
}

interface Cell { element: HTMLElement; poster: HTMLElement; top: number; height: number; side: number; drawn: string }
interface Spring { at: number; speed: number }

/** Moves a spring one 60th of a second on. Returns whether it is still moving. */
function step(spring: Spring, target: number) {
  spring.speed = (spring.speed + (target - spring.at) * 0.16) * 0.68;
  spring.at += spring.speed;
  return Math.abs(target - spring.at) > 0.01 || Math.abs(spring.speed) > 0.01;
}

const scrollerOf = (element: HTMLElement): HTMLElement | null => {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) return parent;
  }
  return null;
};

/**
 * Gives a grid of posters depth: rows tip up into place as they scroll in, and a pressed poster lifts
 * towards the finger. Each child of the grid needs one [data-poster] element inside, which is what moves.
 * `gloss` is the CSS class of the shine laid over the pressed poster. Returns a function that undoes it all.
 */
export function attachPosterDepth(grid: HTMLElement, gloss: string): () => void {
  const scroller = scrollerOf(grid);
  if (!scroller || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return () => {};

  let cells: Cell[] = [];
  let view = 0, end = 0;
  let speed = 0, lastTop = scroller.scrollTop, lastTime = 0, frame = 0;
  let press: {
    cell: Cell; pointer: number; startX: number; startY: number; box: DOMRect; held: boolean;
    aimX: number; aimY: number; lift: Spring; x: Spring; y: Spring; shine: HTMLElement;
  } | null = null;

  // Everything is measured here, once, so that scrolling never has to ask the page for its layout.
  const measure = () => {
    const gridTop = grid.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
    const width = grid.offsetWidth;
    // The space kept clear at the bottom lies behind the app's own bar, so it is not part of the view.
    view = scroller.clientHeight - (parseFloat(getComputedStyle(scroller).paddingBottom) || 0);
    end = scroller.scrollHeight - scroller.clientHeight;
    cells = ([...grid.children] as HTMLElement[]).flatMap((element) => {
      const poster = element.querySelector<HTMLElement>("[data-poster]");
      if (!poster) return [];
      const middle = element.offsetLeft + element.offsetWidth / 2;
      const side = width > element.offsetWidth ? clamp(((middle - width / 2) / (width - element.offsetWidth)) * 2, -1, 1) : 0;
      return [{ element, poster, top: gridTop + element.offsetTop, height: element.offsetHeight, side, drawn: "" }];
    });
  };

  const draw = (cell: Cell, transform: string, shade: number) => {
    const drawn = `${transform}|${shade.toFixed(2)}`;
    if (drawn === cell.drawn) return;
    cell.drawn = drawn;
    cell.poster.style.transform = transform;
    if (shade > 0) cell.poster.style.setProperty("--shade", shade.toFixed(2));
    else cell.poster.style.removeProperty("--shade");
  };

  const paint = () => {
    const top = scroller.scrollTop;
    for (const cell of cells) {
      const centre = cell.top - top + cell.height / 2;
      const offScreen = centre < -cell.height || centre > scroller.clientHeight + cell.height;
      const lean = offScreen
        ? { x: 0, y: 0, z: 0, shade: 0 }
        : tiltAt({ centre, height: cell.height, view, side: cell.side, speed, before: top, after: end - top });
      if (press?.cell === cell) {
        const lift = press.lift.at, rest = 1 - clamp(lift);
        lean.x = lean.x * rest + press.x.at;
        lean.y = lean.y * rest + press.y.at;
        lean.z = lean.z * rest + lift * PRESS.lift;
        lean.shade *= rest;
        press.shine.style.opacity = clamp(lift).toFixed(2);
        press.shine.style.setProperty("--shine", String(PRESS.shine));
        press.shine.style.setProperty("--x", `${(press.aimX * 50).toFixed(1)}%`);
        press.shine.style.setProperty("--y", `${(press.aimY * 50).toFixed(1)}%`);
      }
      const flat = Math.abs(lean.x) + Math.abs(lean.y) + Math.abs(lean.z) < 0.05;
      draw(cell, flat ? "" : `perspective(${PERSPECTIVE}px) translateZ(${lean.z.toFixed(1)}px) rotateX(${lean.x.toFixed(2)}deg) rotateY(${lean.y.toFixed(2)}deg)`, flat ? 0 : lean.shade);
    }
  };

  const drop = () => {
    if (!press) return;
    press.shine.remove();
    delete press.cell.element.dataset.held;
    press = null;
  };

  const tick = (time: number) => {
    frame = 0;
    const elapsed = lastTime ? clamp(time - lastTime, 1, 50) : 16;
    lastTime = time;
    const top = scroller.scrollTop;
    const now = clamp((top - lastTop) / elapsed, -4, 4);
    lastTop = top;
    speed += (now - speed) * (Math.abs(now) > Math.abs(speed) ? 0.3 : 0.12);
    if (now === 0 && Math.abs(speed) < 0.02) speed = 0;
    let moving = speed !== 0;

    for (let i = Math.max(1, Math.round(elapsed / 16.7)); press && i > 0; i--) {
      const { held, lift, x, y, aimX, aimY } = press;
      const springing = [step(lift, held ? 1 : 0), step(x, held ? aimY * 2 * PRESS.tilt : 0), step(y, held ? -aimX * 2 * PRESS.tilt : 0)].some(Boolean);
      if (springing) moving = true;
      else if (!held) drop();
    }
    paint();
    if (moving) wake();
    else lastTime = 0;
  };
  const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };

  const aim = (event: PointerEvent) => {
    if (!press) return;
    press.aimX = clamp((event.clientX - press.box.left) / (press.box.width || 1) - 0.5, -0.5, 0.5);
    press.aimY = clamp((event.clientY - press.box.top) / (press.box.height || 1) - 0.5, -0.5, 0.5);
  };
  const release = () => { if (press) { press.held = false; wake(); } };

  const onDown = (event: PointerEvent) => {
    const cell = cells.find(({ element }) => element.contains(event.target as Node));
    if (!cell || event.button > 0 || Math.abs(speed) > TOO_FAST_TO_PRESS) return;
    drop();
    const shine = document.createElement("i");
    shine.className = gloss;
    cell.poster.append(shine);
    cell.element.dataset.held = "";
    press = {
      cell, pointer: event.pointerId, startX: event.clientX, startY: event.clientY, box: cell.element.getBoundingClientRect(), held: true,
      aimX: 0, aimY: 0, lift: { at: 0, speed: 0 }, x: { at: 0, speed: 0 }, y: { at: 0, speed: 0 }, shine,
    };
    aim(event);
    wake();
  };
  const onMove = (event: PointerEvent) => {
    if (!press?.held || event.pointerId !== press.pointer) return;
    const across = Math.abs(event.clientX - press.startX), along = Math.abs(event.clientY - press.startY);
    if (along > 10 && along > across) return release(); // This is a scroll, not a press.
    aim(event);
    wake();
  };
  const onScroll = () => { release(); wake(); };
  // Otherwise holding a poster opens the phone's own picture menu over the effect.
  const onMenu = (event: Event) => { if (press) event.preventDefault(); };
  const refresh = () => { measure(); paint(); };

  refresh();
  const resized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(refresh);
  resized?.observe(grid);
  resized?.observe(scroller);
  scroller.addEventListener("scroll", onScroll, { passive: true });
  grid.addEventListener("pointerdown", onDown, { passive: true });
  grid.addEventListener("contextmenu", onMenu);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);

  return () => {
    cancelAnimationFrame(frame);
    resized?.disconnect();
    scroller.removeEventListener("scroll", onScroll);
    grid.removeEventListener("pointerdown", onDown);
    grid.removeEventListener("contextmenu", onMenu);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", release);
    window.removeEventListener("pointercancel", release);
    drop();
    for (const cell of cells) draw(cell, "", 0);
  };
}
