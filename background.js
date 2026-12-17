// Keeps a content script registered for every site you've turned the
// extension on for from its toolbar panel. The default sites are listed in
// manifest.json and need nothing here.

const DEFAULT_MATCHES = chrome.runtime
  .getManifest()
  .content_scripts.flatMap((cs) => cs.matches);

const ID_PREFIX = "site:";

async function syncSiteScripts() {
  const { origins = [] } = await chrome.permissions.getAll();
  const wanted = new Map(
    origins
      .filter((o) => !DEFAULT_MATCHES.includes(o))
      .map((o) => [ID_PREFIX + o, o])
  );

  const registered = await chrome.scripting.getRegisteredContentScripts();
  const have = new Set(registered.map((s) => s.id).filter((id) => id.startsWith(ID_PREFIX)));

  const stale = [...have].filter((id) => !wanted.has(id));
  if (stale.length) await chrome.scripting.unregisterContentScripts({ ids: stale });

  const missing = [...wanted]
    .filter(([id]) => !have.has(id))
    .map(([id, origin]) => ({
      id,
      matches: [origin],
      js: ["content.js"],
      css: ["content.css"],
      runAt: "document_start",
      persistAcrossSessions: true,
    }));
  if (missing.length) await chrome.scripting.registerContentScripts(missing);
}

chrome.runtime.onInstalled.addListener(syncSiteScripts);
chrome.runtime.onStartup.addListener(syncSiteScripts);
chrome.permissions.onAdded.addListener(syncSiteScripts);
chrome.permissions.onRemoved.addListener(syncSiteScripts);
