# Login Nag Blocker

A small Brave/Chrome extension that hides "log in / sign up to continue" popups on sites you read while logged out (Reddit, Quora, Medium, Pinterest, Instagram, X and others). It also removes the dimmed background behind them, turns scrolling back on, and blocks Google's "Sign in with Google" One Tap prompt.

## Install in Brave

1. Open `brave://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose this folder (`~/Projects/login-nag-blocker`).
4. Reload any tabs that are already open.

## How it works

- Every couple of seconds, and whenever the page changes or you scroll, it looks for popups: dialogs, and panels fixed on top of the page. It also looks inside the shadow DOM and slots Reddit uses.
- A popup is hidden when its text has a clear login phrase ("Continue with Google", "I already have an account", "Log in to continue", and so on), or at least two login words when it's a real dialog or a large panel.
- A sign-up card inside a fixed sidebar (Reddit's left "Join…" panel) is hidden on its own, without the menu around it.
- Site headers and nav bars are never hidden, so the site's own Log In / Sign Up buttons stay where they are.
- If **you** click a Log in / Sign up button, the box that opens in the next 4 seconds is left alone. Pages whose address looks like `/login`, `/signin` or `/register` are skipped.
- To switch it off for one site, click the toolbar icon and untick the box.

## Files

- `manifest.json`: the extension manifest (Manifest V3)
- `content.js`: finds and hides the popups
- `content.css`: blocks Google One Tap
- `popup.html`, `popup.js`: the on/off switch for each site
- `tools/diagnose-popup.js`: not part of the extension. If a popup gets through, open the page, paste this into the DevTools console (⌥⌘J) and it copies a report of how the popup is built to your clipboard.
