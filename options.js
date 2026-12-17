// Options page: switch the tested-but-optional sites on or off, and list any
// other sites turned on from the toolbar panel.
(() => {
  const $ = (id) => document.getElementById(id);
  const status = (text) => ($("status").textContent = text);
  const defaults = chrome.runtime.getManifest().content_scripts.flatMap((cs) => cs.matches);
  const optionalOrigins = OPTIONAL_SITES.map((s) => s.origin);

  for (const site of OPTIONAL_SITES) {
    const div = document.createElement("div");
    div.className = "site";
    const label = document.createElement("label");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.dataset.origin = site.origin;
    label.append(box, site.name);
    const note = document.createElement("div");
    note.className = "note";
    note.textContent = site.note;
    div.append(label, note);
    $("optional").append(div);

    box.addEventListener("change", async () => {
      if (box.checked) {
        const granted = await chrome.permissions.request({ origins: [site.origin] });
        box.checked = granted;
        status(granted ? `${site.name} turned on. Reload its tabs to start blocking.` : `${site.name} not turned on.`);
      } else {
        await chrome.permissions.remove({ origins: [site.origin] });
        status(`${site.name} turned off. Reload its tabs to get popups back.`);
      }
    });
  }

  async function render() {
    const { origins = [] } = await chrome.permissions.getAll();
    for (const box of document.querySelectorAll("input[data-origin]")) {
      box.checked = origins.includes(box.dataset.origin);
    }
    const others = origins.filter((o) => !defaults.includes(o) && !optionalOrigins.includes(o));
    $("others-box").hidden = others.length === 0;
    $("others").replaceChildren(
      ...others.map((o) => {
        const li = document.createElement("li");
        li.textContent = o.split("://")[1].replace(/\/\*$/, "");
        const btn = document.createElement("button");
        btn.textContent = "Remove";
        btn.addEventListener("click", async () => {
          await chrome.permissions.remove({ origins: [o] });
          status(`Removed ${li.firstChild.textContent}.`);
        });
        li.append(btn);
        return li;
      })
    );
  }

  chrome.permissions.onAdded.addListener(render);
  chrome.permissions.onRemoved.addListener(render);
  render();
})();
