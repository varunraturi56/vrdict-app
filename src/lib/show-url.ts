/**
 * Changes the address within the current screen (for example ?tab=tv) without asking the server for
 * the screen again. Next.js keeps useSearchParams and the back button in step.
 */
export function showUrl(url: string) {
  window.history.pushState(null, "", url);
}
