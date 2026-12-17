// Sites that have been tested but are off by default, because the blocker
// only covers part of what they do to logged-out visitors. Turn them on from
// the options page, or with "Enable on this site" in the toolbar panel.
const OPTIONAL_SITES = [
  {
    name: "Facebook",
    origin: "*://*.facebook.com/*",
    note: 'Hides the "See more from…" login popup on pages. Posts may still not load when logged out.',
  },
  {
    name: "LinkedIn",
    origin: "*://*.linkedin.com/*",
    note: 'Hides "Sign in to view more jobs". Company and profile pages send you to a sign-up page instead, which it can\'t undo.',
  },
];

// Does a match pattern's host part ("*", "*.example.com", "example.com") cover host?
function patternCoversHost(pattern, host) {
  const h = pattern.split("://")[1].split("/")[0];
  if (h === "*") return true;
  if (h.startsWith("*.")) return host === h.slice(2) || host.endsWith(h.slice(1));
  return host === h;
}
