// Paste into Brave's DevTools console on the Reddit page while the popup is showing.
// It only reads the page, then copies a short report to your clipboard.
(() => {
  const out = { url: location.href, lnb: { hidden: 0, allowed: 0 }, matches: [], overlays: [], iframes: [] };
  const all = [];
  const walk = (root) => {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    for (let n = w.currentNode; n; n = w.nextNode()) {
      if (n.nodeType !== 1) continue;
      all.push(n);
      if (n.shadowRoot) walk(n.shadowRoot);
    }
  };
  walk(document);
  const desc = (el) => {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    return {
      tag: el.tagName.toLowerCase(), id: el.id || undefined,
      cls: (typeof el.className === "string" ? el.className : "").slice(0, 120) || undefined,
      role: el.getAttribute("role") || undefined, modal: el.getAttribute("aria-modal") || undefined,
      open: el.tagName === "DIALOG" ? el.open : undefined,
      pos: cs.position, z: cs.zIndex, disp: cs.display, vis: cs.visibility, op: cs.opacity,
      rect: [r.x, r.y, r.width, r.height].map(Math.round),
      shadow: el.shadowRoot ? "open" : undefined,
      lnb: el.getAttribute("data-lnb-hidden") || (el.hasAttribute("data-lnb-allowed") ? "allowed" : undefined),
      attrs: [...el.attributes].map((a) => a.name).filter((n) => !/^(class|id|style)$/.test(n)).slice(0, 12).join(" ") || undefined,
    };
  };
  for (const el of all) {
    if (el.hasAttribute("data-lnb-hidden")) out.lnb.hidden++;
    if (el.hasAttribute("data-lnb-allowed")) out.lnb.allowed++;
    // Elements whose own text has the popup's wording, with their ancestor chain.
    const own = [...el.childNodes].filter((c) => c.nodeType === 3).map((c) => c.nodeValue).join(" ");
    if (/already have an account|get started|most real place|continue with google/i.test(own) && out.matches.length < 8) {
      const chain = [];
      for (let a = el; a && chain.length < 40; ) {
        chain.push(desc(a));
        a = a.parentElement || (a.getRootNode() instanceof ShadowRoot ? a.getRootNode().host : null);
      }
      out.matches.push({ text: own.trim().slice(0, 60), chain });
    }
    const cs = getComputedStyle(el);
    if ((cs.position === "fixed" || (el.tagName === "DIALOG" && el.open)) && out.overlays.length < 40) {
      const r = el.getBoundingClientRect();
      if (r.width > 100 && r.height > 100) out.overlays.push({ ...desc(el), text: (el.innerText || "").replace(/\s+/g, " ").slice(0, 80) });
    }
    if (el.tagName === "IFRAME") out.iframes.push({ src: (el.src || "").slice(0, 120), rect: desc(el).rect });
  }
  copy(JSON.stringify(out));
  console.log("Report copied to clipboard:", out);
})();
