// Login Nag Blocker: hides "log in / sign up" overlays that sites push on
// logged-out readers, removes their dimmed backdrops and undoes scroll locks.
(() => {
  "use strict";

  // Phrases that on their own mark a login/sign-up nag.
  const STRONG = [
    /continue with (google|apple|email|phone|facebook|microsoft)/i,
    /already have an account/i,
    /(log|sign) ?in to (continue|keep reading|read|view|see|comment)/i,
    /create (a|an|your)( free)? account/i,
    /join the most real place on the internet/i, // Reddit
    /see more on (reddit|instagram|facebook|pinterest)/i,
    /(never miss|don.t miss) what.s happening/i, // X / Twitter
    /sign up to (continue|keep reading|read|see|view)/i,
    /(don.t|do not) have an account\?/i,
    /by continuing with an account/i, // TikTok
  ];
  // Weaker words: a nag needs at least two different ones.
  const WEAK = [
    /\blog ?in\b/i,
    /\bsign ?in\b/i,
    /\bsign ?up\b/i,
    /\bget started\b/i,
    /\bregister\b/i,
    /\bjoin (now|free|today|us)\b/i,
    /\bcreate account\b/i,
    /\bpassword\b/i,
  ];
  const MAX_TEXT = 1500; // bigger than this is page content, not a popup
  const USER_INTENT_MS = 4000;

  let enabled = true;
  let lastLoginClick = 0;
  let hiddenCount = 0;

  // ---- settings: per-site off switch (set from the toolbar popup) ----
  const host = location.hostname;
  try {
    chrome.storage.sync.get({ disabledSites: [] }, ({ disabledSites }) => {
      enabled = !disabledSites.includes(host);
      if (enabled) schedule();
    });
    chrome.storage.onChanged.addListener((changes) => {
      if (changes.disabledSites) {
        enabled = !changes.disabledSites.newValue.includes(host);
        if (!enabled) restoreAll();
        else schedule();
      }
    });
    chrome.runtime.onMessage.addListener((msg, _s, reply) => {
      if (msg === "lnb:count") reply({ count: hiddenCount, enabled });
    });
  } catch (_) {
    // Not running as an extension (e.g. pasted into a console for testing).
  }

  // ---- respect deliberate logins: if you click "Log in" yourself, leave it ----
  const deepTarget = (e) => (e.composedPath && e.composedPath()[0]) || e.target;
  addEventListener(
    "click",
    (e) => {
      const t = deepTarget(e);
      const el = t && t.closest ? t.closest("a,button,[role=button]") : null;
      if (!el) return;
      const label = textOf(el, 80);
      if (label.length < 60 && [...STRONG, ...WEAK].some((r) => r.test(label))) lastLoginClick = Date.now();
    },
    true
  );

  // ---- helpers ----
  function textOf(root, cap = MAX_TEXT + 1) {
    // Visible-ish text including open shadow roots, capped for speed.
    let out = "";
    const walk = (node) => {
      if (out.length > cap) return;
      if (node.nodeType === 3) {
        out += node.nodeValue + " ";
        return;
      }
      if (node.nodeType !== 1 && node.nodeType !== 11) return;
      if (node.nodeType === 1) {
        const tag = node.tagName;
        if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEMPLATE") return;
        const lbl = node.getAttribute("aria-label");
        if (lbl) out += lbl + " ";
        // A shadow root renders instead of the light children; those come back in via <slot>s.
        if (node.shadowRoot) return walk(node.shadowRoot);
        // A <slot> shows content passed in from outside (Reddit's popups work this way).
        if (tag === "SLOT") {
          for (const a of node.assignedNodes({ flatten: true })) walk(a);
          return;
        }
      }
      for (let c = node.firstChild; c; c = c.nextSibling) walk(c);
    };
    walk(root);
    return out.replace(/\s+/g, " ").trim();
  }

  function isDialog(el) {
    return (el.tagName === "DIALOG" && el.open) || el.getAttribute("aria-modal") === "true" ||
      /^(alert)?dialog$/.test(el.getAttribute("role") || "");
  }

  // Site headers, menus and footers carry "Log in" / "Sign up" buttons: never
  // hide them, or anything wrapping them (Pinterest's fixed top bar wraps a <header>).
  const CHROME = "header,nav,footer,[role=banner],[role=navigation],[role=contentinfo]";
  function isChrome(el) {
    if (el.matches(CHROME) || el.closest(CHROME)) return true;
    if (isDialog(el)) return false; // a popup may have a <header> of its own
    return !!el.querySelector(CHROME);
  }

  function looksLikeNag(el) {
    if (isChrome(el)) return false;
    const text = textOf(el);
    if (!text || text.length > MAX_TEXT) return false;
    if (STRONG.some((r) => r.test(text))) return true;
    // Weak words only count for real dialogs or big floating panels. A wide
    // but short bar across the top or bottom is not a panel.
    const r = el.getBoundingClientRect();
    const big = (r.width * r.height) / (innerWidth * innerHeight) > 0.12 && r.height > innerHeight * 0.25;
    return (isDialog(el) || big) && WEAK.filter((w) => w.test(text)).length >= 2;
  }

  function isVisible(el) {
    if (el.hasAttribute("data-lnb-hidden")) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) return false;
    const cs = getComputedStyle(el);
    return cs.display !== "none" && cs.visibility !== "hidden" && cs.opacity !== "0";
  }

  function isOverlayish(el) {
    if (el.tagName === "DIALOG" && el.open) return true;
    if (el.getAttribute("aria-modal") === "true") return true;
    if (el.getAttribute("role") === "dialog" || el.getAttribute("role") === "alertdialog") return true;
    const cs = getComputedStyle(el);
    if (cs.position !== "fixed" && cs.position !== "sticky") return false;
    const r = el.getBoundingClientRect();
    const area = (r.width * r.height) / (innerWidth * innerHeight);
    const z = parseInt(cs.zIndex, 10) || 0;
    return area > 0.08 || z >= 100;
  }

  // Every element in the document, descending into open shadow roots.
  function* allElements(root = document) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    for (let n = w.currentNode; n; n = w.nextNode()) {
      if (n.nodeType === 1) {
        yield n;
        if (n.shadowRoot) yield* allElements(n.shadowRoot);
      }
    }
  }

  // If the popup layer lives inside a component that's only a wrapper (no box
  // of its own, like Reddit's <div class="rpl-dialog">), hide the whole component
  // so its backdrop and focus trap go too.
  function nagTarget(el) {
    let t = el;
    for (let i = 0; i < 5; i++) {
      const root = t.getRootNode();
      if (!(root instanceof ShadowRoot)) break;
      const host = root.host;
      if (host === document.body || host === document.documentElement) break;
      const r = host.getBoundingClientRect();
      if (getComputedStyle(host).display !== "contents" && r.width * r.height > 0) break;
      t = host;
    }
    return t;
  }

  const hidden = new Set();
  function hide(el, why, inner = el) {
    // A modal <dialog> left open makes the rest of the page unclickable, even when hidden.
    for (const d of [el, inner]) {
      if (d.tagName === "DIALOG" && d.open) {
        try { d.close(); } catch (_) {}
      }
    }
    el.setAttribute("data-lnb-hidden", why);
    el.dataset.lnbPrevDisplay = el.style.getPropertyValue("display");
    el.dataset.lnbPrevPrio = el.style.getPropertyPriority("display");
    el.style.setProperty("display", "none", "important");
    hidden.add(el);
    hiddenCount++;
  }

  function restoreAll() {
    for (const el of hidden) {
      el.style.setProperty("display", el.dataset.lnbPrevDisplay || "", el.dataset.lnbPrevPrio || "");
      el.removeAttribute("data-lnb-hidden");
    }
    hidden.clear();
    for (const el of [document.documentElement, document.body]) {
      if (el) for (const p of ["overflow", "position", "filter"]) el.style.removeProperty(p);
    }
  }

  // A fixed element that covers most of the screen, has almost no text and is
  // see-through or blurred: the dimmed backdrop behind a popup.
  function isBackdrop(el) {
    const cs = getComputedStyle(el);
    if (cs.position !== "fixed") return false;
    const r = el.getBoundingClientRect();
    if (r.width < innerWidth * 0.9 || r.height < innerHeight * 0.9) return false;
    if (textOf(el, 40).length > 20) return false;
    const bg = cs.backgroundColor;
    const translucent = /rgba\(.*,\s*0?\.\d+\)/.test(bg) || parseFloat(cs.opacity) < 1;
    return translucent || (cs.backdropFilter && cs.backdropFilter !== "none");
  }

  function unlockScroll() {
    for (const el of [document.documentElement, document.body]) {
      if (!el) continue;
      const cs = getComputedStyle(el);
      if (cs.overflow === "hidden" || cs.overflowY === "hidden") {
        el.style.setProperty("overflow", "auto", "important");
      }
      if (el === document.body && cs.position === "fixed") {
        el.style.setProperty("position", "static", "important");
      }
      if (cs.filter && cs.filter !== "none") el.style.setProperty("filter", "none", "important");
    }
  }

  // A sign-up card sitting inside a fixed sidebar that also holds the site's
  // menu: hide just the card. Starts from an element whose own text is a strong
  // login phrase and climbs while the box stays small and menu-free.
  function hideSidebarCards() {
    let any = false;
    for (const el of allElements()) {
      if (el.closest("[data-lnb-hidden],[data-lnb-allowed]")) continue;
      let own = "";
      for (let c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3) own += c.nodeValue;
      if (own.length < 8 || own.length > 120 || !STRONG.some((r) => r.test(own))) continue;
      const r0 = el.getBoundingClientRect();
      if (r0.width === 0 || r0.height === 0) continue;
      let card = el, floating = false;
      for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
        const pos = getComputedStyle(a).position;
        if (pos === "fixed" || pos === "sticky") { floating = true; break; }
        if (isChrome(a) || textOf(a, 600).length > 500) break;
        card = a;
      }
      if (!floating) {
        // keep climbing (without moving the card) to see if it floats at all
        for (let a = card.parentElement; a && a !== document.body; a = a.parentElement) {
          const pos = getComputedStyle(a).position;
          if (pos === "fixed" || pos === "sticky") { floating = true; break; }
        }
      }
      if (floating && !card.hasAttribute("data-lnb-hidden")) {
        hide(card, "sidebar-card");
        any = true;
      }
    }
    return any;
  }

  // ---- main pass ----
  // Don't fight a page whose whole point is logging in.
  const LOGIN_PAGE = /\/(log-?in|sign-?in|sign-?up|register|auth|account\/login)\b/i;

  function scan() {
    if (!enabled || !document.body) return;
    if (LOGIN_PAGE.test(location.pathname)) return;
    // Popups that open just after you click "Log in" yourself are yours: keep them for good.
    const userAsked = Date.now() - lastLoginClick < USER_INTENT_MS;

    let found = false;
    const seen = [];
    for (const el of allElements()) {
      if (el.hasAttribute("data-lnb-allowed")) continue;
      if (!isOverlayish(el) || !isVisible(el)) continue;
      // Skip anything inside an overlay we already chose (hide the outermost).
      if (seen.some((s) => s.contains(el))) continue;
      if (looksLikeNag(el)) {
        const target = nagTarget(el);
        if (userAsked) {
          el.setAttribute("data-lnb-allowed", "");
          target.setAttribute("data-lnb-allowed", "");
          seen.push(el);
          continue;
        }
        hide(target, "nag", el);
        seen.push(el);
        found = true;
      }
    }
    if (!userAsked && hideSidebarCards()) found = true;
    if (found || hidden.size) {
      for (const el of allElements()) {
        if (isVisible(el) && isBackdrop(el)) hide(el, "backdrop");
      }
      // Only touch scrolling when no other real dialog is still open.
      const stillModal = [...allElements()].some(
        (el) => isVisible(el) && (el.getAttribute("aria-modal") === "true" || (el.tagName === "DIALOG" && el.open))
      );
      if (!stillModal) {
        unlockScroll();
        for (const el of allElements()) if (el.hasAttribute("inert")) el.removeAttribute("inert");
      }
    }
  }

  // Debounced re-scan on DOM changes, scrolling and a slow heartbeat
  // (shadow-DOM popups don't always show up as document mutations).
  let timer = 0;
  function schedule() {
    if (timer) return;
    timer = setTimeout(() => {
      timer = 0;
      scan();
    }, 150);
  }
  new MutationObserver(schedule).observe(document, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["open", "aria-modal", "role", "style", "class"],
  });
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("load", schedule);
  setInterval(() => document.visibilityState === "visible" && scan(), 2000);
})();
