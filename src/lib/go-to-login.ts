/** A full page load, so nothing from the previous sign-in stays in memory. */
export function goToLogin() {
  window.location.assign("/login");
}
