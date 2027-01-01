import { expect, it } from "vitest";
import manifest from "../../public/manifest.json";

it("opens over the whole phone screen, falling back to a normal app window", () => {
  expect(manifest.display_override).toEqual(["fullscreen", "standalone"]);
  expect(manifest.display).toBe("standalone");
});
