/* ============================================
   Recipe box — data loading and rendering

   Everything on the site is driven by JSON in
   /data. To add a recipe you never touch this
   file: drop a new JSON in data/recipes/ and
   add its id to data/manifest.json.
   ============================================ */

const DATA = "./data";

/* --- tiny helpers ------------------------------------------ */

// Escape anything that came from a data file before it touches innerHTML.
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

async function getJSON(path) {
  const res = await fetch(path, { cache: "no-cache" });
  if (!res.ok) throw new Error(`${path} → ${res.status}`);
  return res.json();
}

// Load the manifest, then every recipe it names, in parallel.
async function loadAll() {
  const ids = await getJSON(`${DATA}/manifest.json`);
  const results = await Promise.allSettled(
    ids.map(id => getJSON(`${DATA}/recipes/${id}.json`))
  );
  results.forEach((r, i) => {
    if (r.status === "rejected") console.error(`Skipped ${ids[i]}:`, r.reason);
  });
  return results.filter(r => r.status === "fulfilled").map(r => r.value);
}

function showError(el, msg) {
  el.innerHTML = `<p class="status error">${esc(msg)}</p>`;
}

/* --- index page -------------------------------------------- */

async function initIndex() {
  const list = document.getElementById("list");
  const search = document.getElementById("search");
  const tagbar = document.getElementById("tagbar");

  let recipes = [];
  try {
    recipes = await loadAll();
  } catch (e) {
    showError(list, "Couldn't load the recipe list. If you're opening this file directly, run a local server instead — see the README.");
    return;
  }

  recipes.sort((a, b) => a.title.localeCompare(b.title));

  // Build the tag filter from whatever tags actually exist.
  const tags = [...new Set(recipes.flatMap(r => r.tags || []))].sort();
  let activeTag = null;

  tagbar.innerHTML = tags.map(t =>
    `<button type="button" data-tag="${esc(t)}" aria-pressed="false">${esc(t)}</button>`
  ).join("");

  tagbar.addEventListener("click", e => {
    const btn = e.target.closest("button[data-tag]");
    if (!btn) return;
    activeTag = activeTag === btn.dataset.tag ? null : btn.dataset.tag;
    tagbar.querySelectorAll("button").forEach(b =>
      b.setAttribute("aria-pressed", String(b.dataset.tag === activeTag))
    );
    render();
  });

  search.addEventListener("input", render);

  function matches(r) {
    if (activeTag && !(r.tags || []).includes(activeTag)) return false;
    const q = search.value.trim().toLowerCase();
    if (!q) return true;
    const hay = [
      r.title, r.lede, (r.tags || []).join(" "),
      (r.ingredients || []).flatMap(g => (g.items || []).map(i => i.item)).join(" ")
    ].join(" ").toLowerCase();
    return hay.includes(q);
  }

  function render() {
    const shown = recipes.filter(matches);
    if (!shown.length) {
      list.innerHTML = `<li class="empty">Nothing matches that.</li>`;
      return;
    }
    list.innerHTML = shown.map(r => {
      const protein = r.nutrition?.Protein;
      const meta = [
        protein ? `<span><b>${esc(protein)}</b> protein</span>` : "",
        r.time ? `<span>${esc(r.time)}</span>` : ""
      ].filter(Boolean).join("");
      return `
        <li>
          <a href="recipe.html?r=${encodeURIComponent(r.id)}">
            <div>
              ${r.kicker ? `<p class="card-kicker">${esc(r.kicker)}</p>` : ""}
              <h2 class="card-title">${esc(r.title)}</h2>
              ${r.lede ? `<p class="card-lede">${esc(r.lede)}</p>` : ""}
            </div>
            <div class="card-meta">${meta}</div>
          </a>
        </li>`;
    }).join("");
  }

  render();
}

/* --- single recipe page ------------------------------------ */

async function initRecipe() {
  const root = document.getElementById("recipe");
  const id = new URLSearchParams(location.search).get("r");

  if (!id) {
    showError(root, "No recipe specified.");
    return;
  }

  let r;
  try {
    r = await getJSON(`${DATA}/recipes/${encodeURIComponent(id)}.json`);
  } catch (e) {
    showError(root, `Couldn't find a recipe called "${id}".`);
    return;
  }

  document.title = `${r.title} — Recipe box`;

  const stats = [];
  if (r.servings) {
    stats.push({ b: r.servings, s: r.serving_label || "Servings" });
  }
  for (const [k, v] of Object.entries(r.nutrition || {})) {
    stats.push({ b: v, s: k, hero: k.toLowerCase() === "protein" });
  }
  if (r.time) stats.push({ b: r.time, s: "Total time" });
  if (r.keeps) stats.push({ b: r.keeps, s: "Keeps" });

  const statsHTML = stats.map(s =>
    `<div class="stat${s.hero ? " hero" : ""}"><b>${esc(s.b)}</b><span>${esc(s.s)}</span></div>`
  ).join("");

  const ingHTML = (r.ingredients || []).map(g => {
    const head = g.group ? `<li class="group">${esc(g.group)}</li>` : "";
    const items = (g.items || []).map(i =>
      `<li><q>${esc(i.qty || "—")}</q>${esc(i.item)}</li>`
    ).join("");
    return head + items;
  }).join("");

  const methodHTML = (r.method || []).map(s =>
    `<li>${s.title ? `<strong>${esc(s.title)}.</strong> ` : ""}${esc(s.text)}</li>`
  ).join("");

  const notesHTML = (r.notes || []).length
    ? `<div class="note"><b>Notes</b><ul>${
        r.notes.map(n => `<li>${esc(n)}</li>`).join("")
      }</ul></div>`
    : "";

  root.innerHTML = `
    <header class="recipe-head">
      ${r.kicker ? `<p class="eyebrow">${esc(r.kicker)}</p>` : ""}
      <h1>${esc(r.title)}</h1>
      ${r.lede ? `<p class="lede">${esc(r.lede)}</p>` : ""}
    </header>
    <div class="stats">${statsHTML}</div>
    <div class="cols">
      <section class="ing">
        <h2>Ingredients</h2>
        <ul>${ingHTML}</ul>
      </section>
      <section class="method">
        <h2>Method</h2>
        <ol>${methodHTML}</ol>
        ${notesHTML}
      </section>
    </div>`;
}

/* --- boot -------------------------------------------------- */

document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("list")) initIndex();
  if (document.getElementById("recipe")) initRecipe();
});
