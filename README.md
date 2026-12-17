# Login Nag Blocker

A small browser extension for Brave and Chrome. It hides the "log in / sign up" popups that sites push on you when you're reading while logged out.

It runs on **Reddit, Medium, Pinterest, X and TikTok** out of the box. **Facebook** and **LinkedIn** are tested but off by default; you can switch them on in its options. You can turn it on for any other site with one click from its toolbar icon. The detection doesn't depend on any one site's layout; it recognises popups by their wording.

## What it does

- Hides login and sign-up popups, such as Reddit's "Join the most real place on the internet" dialog with "Get Started" and "I already have an account".
- Hides sign-up cards in sidebars, such as Reddit's left-hand "Continue with Google" panel or X's "Log in or sign up for X" box, without hiding the menu around them.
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

Click the extension's toolbar icon to see what it's doing on the current site:

- **On a site it already covers:** untick **Block popups here** to pause it on that domain. The panel also shows how many popups it has hidden on the page.
- **On any other site:** click **Enable on this site**. The browser asks you to approve access to that one site (for example `blog.example.com`), then the extension starts blocking right away and on every later visit.
- **On a site you enabled yourself:** **Remove this site** takes the access back.
- **More sites…** opens the options page (also under **Extension options** in `brave://extensions`). It has switches for Facebook and LinkedIn and lists the other sites you've enabled, each with a **Remove** button.

### Sites covered by default

| Site | Tested (December 2026) |
| --- | --- |
| Reddit (`*.reddit.com`) | The "Join the most real place on the internet" popup and the left sidebar sign-up card are hidden. |
| Medium (`*.medium.com`) | The "Join Medium" / "Be the first to hear about new stories" popup is hidden. |
| Pinterest (`*.pinterest.com`) | The "Welcome to Pinterest" login popup is hidden; the header's Log in button stays. |
| TikTok (`*.tiktok.com`) | The "Log in to TikTok" popup and the "What would you like to watch on TikTok?" picker are hidden, and videos keep playing. |
| X (`*.x.com`, `*.twitter.com`) | The "Log in or sign up for X" sidebar card is hidden. X's bottom "See full profile" bar isn't, and X only shows a few posts to logged-out readers anyway. |

### Sites you can switch on

These are off by default because the extension only handles part of what they do to logged-out visitors. Switch them on in the options page, or click **Enable on this site** while you're on them; either way the browser asks you to approve the whole site, including subdomains.

| Site | Tested (December 2026) |
| --- | --- |
| Facebook (`*.facebook.com`) | The "See more from…" login popup on pages, and its grey backdrop, are hidden and the page scrolls. Posts further down may still not load for logged-out visitors. |
| LinkedIn (`*.linkedin.com`) | The "Sign in to view more jobs" popup on job searches is hidden. Company and profile pages redirect logged-out visitors to a sign-up page instead, which it can't undo. |

Medium writers often publish on their own domains (for example `blog.example.com`). Those aren't covered by default: use **Enable on this site** on them.

It can't help with sites that send you to a separate login page instead of showing a popup, such as Instagram, or with paywalls where the rest of the article isn't sent to your browser at all (Medium's member-only stories).

## How it works

`content.js` runs on the default sites and the ones you've enabled. It checks for popups when the page changes, when you scroll, and every two seconds:

1. It collects elements that look like overlays: open `<dialog>`s, `role="dialog"` / `aria-modal` elements, and large or high-z-index `position: fixed` panels. It searches inside shadow DOM too, and reads text passed in through `<slot>`s, which is how Reddit builds its popups.
2. It hides an overlay when its text has a clear login phrase ("Continue with Google", "I already have an account", "Log in to continue", and so on). It also hides a real dialog or large panel that has two or more login words ("log in", "sign up", "password", and so on).
3. When the popup sits inside a wrapper component, it hides the whole component, so the backdrop goes too.
4. It hides leftover full-screen backdrops, then removes `overflow: hidden`, `inert` and blur from the page.

`content.css` blocks Google One Tap by its known element IDs.

`background.js` keeps the script registered for sites you enable from the toolbar panel or the options page, so it also runs on later visits.

`sites.js` lists the optional sites (Facebook and LinkedIn) for the toolbar panel and the options page.

## Permissions and privacy

- **Runs on Reddit, Medium, Pinterest, X and TikTok** when installed. It has no access to any other site, Facebook and LinkedIn included, until you switch it on (**Enable on this site** or the options page) and approve it. You can see and revoke those grants in the extension's details page, or with **Remove this site**.
- **Optional access to any site (`*://*/*`)** is declared so that **Enable on this site** can ask for the site you're on. Nothing is granted until you approve a specific site.
- **`scripting`** registers the script for sites you enable, and runs it on the current tab straight after you enable it.
- **`storage`** saves the list of domains you've paused it on, in your browser's own synced storage.
- **`activeTab`** lets the toolbar panel see which site you're on.

It makes no network requests, collects no data and sends nothing anywhere.

## When a popup gets through

The detection is a heuristic, so a site can occasionally slip past it. To see how a popup is built:

1. Open the page and wait for the popup.
2. Open the DevTools console (⌥⌘J on Mac, Ctrl+Shift+J on Windows/Linux).
3. Paste in [`tools/diagnose-popup.js`](tools/diagnose-popup.js) and press Enter. If the browser blocks pasting, type `allow pasting` first.
4. The script only reads the page. It copies a short JSON report (tags, sizes and text of the popup and its parents) to your clipboard, which you can use to adjust the rules in `content.js`.

If the extension hides something you wanted, pause it on that site from the toolbar icon.

## Changing the default sites

The default sites are the match patterns in `content_scripts.matches` in `manifest.json`:

```json
"matches": ["https://*.reddit.com/*", "https://*.medium.com/*", "https://*.quora.com/*"]
```

After editing it, click the reload arrow (↻) on the extension's card in `brave://extensions`. For a site you only use now and then, **Enable on this site** is simpler.

## Files

| File | Purpose |
| --- | --- |
| `manifest.json` | Extension manifest (Manifest V3) |
| `content.js` | Finds and hides the popups |
| `content.css` | Blocks Google One Tap |
| `background.js` | Registers the script for sites you enable from the toolbar panel |
| `popup.html`, `popup.js` | Toolbar panel: pause, enable on this site, remove site |
| `options.html`, `options.js` | Options page: Facebook and LinkedIn switches, list of sites you've enabled |
| `sites.js` | The optional sites and their notes |
| `icons/` | Extension icons: PNGs at 16, 32, 48 and 128 px, drawn from `icon.svg` (48 and 128) and `icon-small.svg` (16 and 32) |
| `tools/diagnose-popup.js` | Console script for inspecting a popup (not part of the extension) |

## Tips

- If you use uBlock Origin, its **Annoyances** filter lists work well alongside this extension. They cover many of Reddit's "open in app" banners.
- Sites change their popups often, so the rules may need updating over time.

## License

Licensed under the [GNU General Public License v3.0](LICENSE). You can use, change and share it, but if you distribute a modified version it must also be released under the GPL v3.
