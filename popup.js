(async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let host = "";
  try { host = new URL(tab.url).hostname; } catch (_) {}
  const box = document.getElementById("on");
  const status = document.getElementById("status");
  document.getElementById("host").textContent = host || "this page";
  if (!host) { box.disabled = true; return; }

  const { disabledSites } = await chrome.storage.sync.get({ disabledSites: [] });
  box.checked = !disabledSites.includes(host);

  box.addEventListener("change", async () => {
    const { disabledSites } = await chrome.storage.sync.get({ disabledSites: [] });
    const next = disabledSites.filter((h) => h !== host);
    if (!box.checked) next.push(host);
    await chrome.storage.sync.set({ disabledSites: next });
    status.textContent = box.checked ? "On for this site." : "Off for this site. Reload to get popups back.";
  });

  chrome.tabs.sendMessage(tab.id, "lnb:count", (r) => {
    if (chrome.runtime.lastError || !r) return;
    status.textContent = `Hidden on this page: ${r.count}`;
  });
})();
