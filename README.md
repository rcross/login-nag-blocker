# Login Nag Blocker

A small browser extension for Brave and Chrome. It hides the "log in / sign up to continue" popups that sites push on you when you're reading while logged out.

Reddit is the main target, along with Quora, Medium, Pinterest, Instagram, X and similar sites. It doesn't depend on any one site's layout; it recognises popups by their wording.

## What it does

- Hides login and sign-up popups, such as Reddit's "Join the most real place on the internet" dialog with "Get Started" and "I already have an account".
- Hides sign-up cards in sidebars, such as Reddit's left-hand "Continue with Google" panel, without hiding the menu around them.
- Removes the dimmed or blurred background behind a popup.
- Turns scrolling and clicking back on when a popup has locked the page.
- Blocks Google's "Sign in with Google" One Tap prompt.

It leaves alone:

- The site's own **Log In** / **Sign Up** buttons in headers and menus.
- Any login box you open yourself: if you click a Log in or Sign up button, the box that appears is kept.
- Pages whose address looks like a login page (`/login`, `/signin`, `/signup`, `/register`).

## Install

The extension isn't on the Chrome Web Store, so you load it in developer mode.

1. Clone this repo somewhere it can stay, for example:
   ```bash
   git clone https://github.com/rcross/login-nag-blocker.git ~/Projects/login-nag-blocker
   ```
2. Open `brave://extensions` (or `chrome://extensions`).
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the cloned folder.
5. Reload any tabs that were already open.

The browser loads the extension straight from that folder. Don't move or delete the folder, and leave Developer mode on.

### Updating

```bash
cd ~/Projects/login-nag-blocker && git pull
```

Then click the reload arrow (↻) on the extension's card in `brave://extensions` and reload your tabs.

## Usage

There's nothing to set up. To turn it off for one site, click the extension's toolbar icon and untick **Block on _site name_**. The same panel shows how many popups it has hidden on the current page.

## How it works

`content.js` runs on every page. It checks for popups when the page changes, when you scroll, and every two seconds:

1. It collects elements that look like overlays: open `<dialog>`s, `role="dialog"` / `aria-modal` elements, and large or high-z-index `position: fixed` panels. It searches inside shadow DOM too, and reads text passed in through `<slot>`s, which is how Reddit builds its popups.
2. It hides an overlay when its text has a clear login phrase ("Continue with Google", "I already have an account", "Log in to continue", and so on). It also hides a real dialog or large panel that has two or more login words ("log in", "sign up", "password", and so on).
3. When the popup sits inside a wrapper component, it hides the whole component, so the backdrop goes too.
4. It hides leftover full-screen backdrops, then removes `overflow: hidden`, `inert` and blur from the page.

`content.css` blocks Google One Tap by its known element IDs.

## Permissions and privacy

- **Runs on all `http`/`https` pages**, because login nags can appear on any site.
- **`storage`** saves the list of sites you've switched it off for, in your browser's own synced storage.
- **`activeTab`** lets the toolbar panel see which site you're on.

It makes no network requests, collects no data and sends nothing anywhere.

## When a popup gets through

The detection is a heuristic, so a site can occasionally slip past it. To see how a popup is built:

1. Open the page and wait for the popup.
2. Open the DevTools console (⌥⌘J on Mac, Ctrl+Shift+J on Windows/Linux).
3. Paste in [`tools/diagnose-popup.js`](tools/diagnose-popup.js) and press Enter. If the browser blocks pasting, type `allow pasting` first.
4. The script only reads the page. It copies a short JSON report (tags, sizes and text of the popup and its parents) to your clipboard, which you can use to adjust the rules in `content.js`.

If the extension hides something you wanted, switch it off for that site from the toolbar icon.

## Files

| File | Purpose |
| --- | --- |
| `manifest.json` | Extension manifest (Manifest V3) |
| `content.js` | Finds and hides the popups |
| `content.css` | Blocks Google One Tap |
| `popup.html`, `popup.js` | Toolbar panel with the per-site on/off switch |
| `tools/diagnose-popup.js` | Console script for inspecting a popup (not part of the extension) |

## Tips

- If you use uBlock Origin, its **Annoyances** filter lists work well alongside this extension. They cover many of Reddit's "open in app" banners.
- Tested in Brave on Reddit (December 2026). Sites change their popups often, so rules may need updating over time.

## License

Licensed under the [GNU General Public License v3.0](LICENSE). You can use, change and share it, but if you distribute a modified version it must also be released under the GPL v3.
