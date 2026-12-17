// Toolbar panel: pause the blocker on a site, turn it on for a new site, or
// remove a site you added.
(async () => {
  const $ = (id) => document.getElementById(id);
  const status = (text) => ($("status").textContent = text);

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let url = null;
  try { url = new URL(tab.url); } catch (_) {}
  if (!url || !/^https?:$/.test(url.protocol)) {
    status("Open a web page to use this.");
    return;
  }
  const host = url.hostname;
  const origin = `*://${host}/*`; // what "Enable on this site" asks for
  $("host").textContent = host;

  // Default sites come from manifest.json's content_scripts.
  const isDefault = chrome.runtime
    .getManifest()
    .content_scripts.flatMap((cs) => cs.matches)
    .some((pattern) => {
      const h = pattern.split("://")[1].split("/")[0];
      if (h === "*") return true;
      if (h.startsWith("*.")) return host === h.slice(2) || host.endsWith(h.slice(1));
      return host === h;
    });
  const isAdded = !isDefault && (await chrome.permissions.contains({ origins: [origin] }));

  if (!isDefault && !isAdded) {
    // Not covered yet: offer to turn it on. The browser asks you to approve the site.
    $("enable").hidden = false;
    status("Not active on this site.");
    $("enable").addEventListener("click", async () => {
      const granted = await chrome.permissions.request({ origins: [origin] });
      if (!granted) return status("Not enabled.");
      // background.js registers the script for future visits; run it on this tab now.
      try {
        await chrome.scripting.insertCSS({ target: { tabId: tab.id }, files: ["content.css"] });
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
        status("Enabled. Popups on this site will be hidden from now on.");
      } catch (_) {
        status("Enabled. Reload the page to start blocking.");
      }
      $("enable").hidden = true;
    });
    return;
  }

  // Covered: pause switch, plus "Remove" for sites you added yourself.
  $("toggle").hidden = false;
  const box = $("on");
  const { disabledSites } = await chrome.storage.sync.get({ disabledSites: [] });
  box.checked = !disabledSites.includes(host);
  box.addEventListener("change", async () => {
    const { disabledSites } = await chrome.storage.sync.get({ disabledSites: [] });
    const next = disabledSites.filter((h) => h !== host);
    if (!box.checked) next.push(host);
    await chrome.storage.sync.set({ disabledSites: next });
    status(box.checked ? "On for this site." : "Paused on this site. Reload to get popups back.");
  });

  if (isAdded) {
    $("remove").hidden = false;
    $("remove").addEventListener("click", async () => {
      await chrome.permissions.remove({ origins: [origin] });
      status("Removed. Reload the page to get popups back.");
      $("remove").hidden = true;
      $("toggle").hidden = true;
    });
  }

  chrome.tabs.sendMessage(tab.id, "lnb:count", (r) => {
    if (chrome.runtime.lastError || !r) return;
    status(`Hidden on this page: ${r.count}`);
  });
})();
