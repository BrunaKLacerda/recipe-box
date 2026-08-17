/* ============================================
   Recipe box — data loading and rendering

   Everything on the site is driven by JSON in
   /data. To add a recipe you never touch this
   file: drop a new JSON in data/recipes/ and
   add its id to data/manifest.json.

   Bilingual: any prose field in a recipe may be
   either a plain string (used for both languages)
   or an object like { "en": "…", "pt": "…" }.
   ============================================ */

const DATA = "./data";
const LANGS = ["en", "pt"];
const DEFAULT_LANG = "en";

/* --- interface strings -------------------------------------- */

const UI = {
  en: {
    docTitle: "Recipe box",
    eyebrow: "Bruna's kitchen",
    tagline: "My favorite vegetarian recipes, collected in one place so they're easy to find mid-cook and easy to send to whoever asks.",
    searchLabel: "Search recipes",
    searchPlaceholder: "Search recipes or ingredients…",
    loading: "Loading…",
    empty: "Nothing matches that.",
    foot: "Nutrition figures are approximate.",
    back: "All recipes",
    ingredients: "Ingredients",
    method: "Method",
    notes: "Notes",
    servings: "Servings",
    totalTime: "Total time",
    keeps: "Keeps",
    protein: "protein",
    switchTo: "Português",
    switchLabel: "Ver em português",
    loadError: "Couldn't load the recipe list. Reload the page to try again.",
    noRecipe: "No recipe specified.",
    notFound: id => `Couldn't find a recipe called "${id}".`
  },
  pt: {
    docTitle: "Livro de receitas",
    eyebrow: "Cozinha da Bruna",
    tagline: "Minhas receitas vegetarianas favoritas, reunidas num lugar só — fáceis de achar no meio do preparo e fáceis de mandar para quem pedir.",
    searchLabel: "Buscar receitas",
    searchPlaceholder: "Buscar receitas ou ingredientes…",
    loading: "Carregando…",
    empty: "Nada corresponde a essa busca.",
    foot: "Os valores nutricionais são aproximados.",
    back: "Todas as receitas",
    ingredients: "Ingredientes",
    method: "Modo de preparo",
    notes: "Observações",
    servings: "Porções",
    totalTime: "Tempo total",
    keeps: "Dura",
    protein: "de proteína",
    switchTo: "English",
    switchLabel: "View in English",
    loadError: "Não foi possível carregar a lista de receitas. Recarregue a página para tentar de novo.",
    noRecipe: "Nenhuma receita indicada.",
    notFound: id => `Não encontrei uma receita chamada "${id}".`
  }
};

// Tags stay as English keys in the data so filtering never breaks.
// Only the label shown on the button is translated.
const TAG_LABELS = {
  "breakfast":    { en: "breakfast",    pt: "café da manhã" },
  "dinner":       { en: "dinner",       pt: "jantar" },
  "snack":        { en: "snack",        pt: "lanche" },
  "pasta":        { en: "pasta",        pt: "massa" },
  "high-protein": { en: "high-protein", pt: "rico em proteína" },
  "meal prep":    { en: "meal prep",    pt: "marmita" },
  "vegetarian":   { en: "vegetarian",   pt: "vegetariano" },
  "air fryer":    { en: "air fryer",    pt: "air fryer" }
};

const NUTRITION_LABELS = {
  "Calories": { en: "Calories", pt: "Calorias" },
  "Protein":  { en: "Protein",  pt: "Proteína" },
  "Carbs":    { en: "Carbs",    pt: "Carboidratos" },
  "Fiber":    { en: "Fiber",    pt: "Fibras" },
  "Fat":      { en: "Fat",      pt: "Gorduras" },
  "Sugar":    { en: "Sugar",    pt: "Açúcares" },
  "Per":      { en: "Per",      pt: "Por" }
};

/* --- language ----------------------------------------------- */

// Priority: ?lang= in the URL, then a previous choice, then the
// browser's own language, then English.
function pickLang() {
  const fromURL = new URLSearchParams(location.search).get("lang");
  if (LANGS.includes(fromURL)) return fromURL;

  try {
    const saved = localStorage.getItem("lang");
    if (LANGS.includes(saved)) return saved;
  } catch (e) { /* private mode, no storage — fine */ }

  const nav = (navigator.language || "").toLowerCase();
  if (nav.startsWith("pt")) return "pt";

  return DEFAULT_LANG;
}

const LANG = pickLang();
const T = UI[LANG];

function setLang(next) {
  try { localStorage.setItem("lang", next); } catch (e) { /* ignore */ }
  const url = new URL(location.href);
  url.searchParams.set("lang", next);
  location.href = url.toString();
}

// Pull the right language out of a field that may be a plain string
// or a { en, pt } object. Falls back rather than rendering nothing.
function t(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value === "object") {
    return String(value[LANG] ?? value[DEFAULT_LANG] ?? Object.values(value)[0] ?? "");
  }
  return String(value);
}

function tagLabel(tag) {
  const entry = TAG_LABELS[tag];
  return entry ? (entry[LANG] || tag) : tag;
}

function nutritionLabel(key) {
  const entry = NUTRITION_LABELS[key];
  return entry ? (entry[LANG] || key) : key;
}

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

// Keep the chosen language when moving between pages.
function withLang(href) {
  const sep = href.includes("?") ? "&" : "?";
  return `${href}${sep}lang=${LANG}`;
}

/* --- shared page furniture ---------------------------------- */

function applyChrome() {
  document.documentElement.lang = LANG === "pt" ? "pt-BR" : "en";

  const set = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  set("ui-eyebrow", T.eyebrow);
  set("ui-title", T.docTitle);
  set("ui-tagline", T.tagline);
  set("ui-foot", T.foot);
  set("ui-search-label", T.searchLabel);
  set("ui-back", `← ${T.back}`);

  const search = document.getElementById("search");
  if (search) search.placeholder = T.searchPlaceholder;

  const back = document.getElementById("ui-back");
  if (back) back.setAttribute("href", withLang("index.html"));

  const toggle = document.getElementById("lang-toggle");
  if (toggle) {
    const other = LANG === "en" ? "pt" : "en";
    toggle.textContent = T.switchTo;
    toggle.setAttribute("aria-label", T.switchLabel);
    toggle.addEventListener("click", () => setLang(other));
  }
}

/* --- index page -------------------------------------------- */

async function initIndex() {
  const list = document.getElementById("list");
  const search = document.getElementById("search");
  const tagbar = document.getElementById("tagbar");

  document.title = T.docTitle;
  list.innerHTML = `<li class="status">${esc(T.loading)}</li>`;

  let recipes = [];
  try {
    recipes = await loadAll();
  } catch (e) {
    showError(list, T.loadError);
    return;
  }

  recipes.sort((a, b) => t(a.title).localeCompare(t(b.title), LANG));

  // Build the tag filter from whatever tags actually exist.
  const tags = [...new Set(recipes.flatMap(r => r.tags || []))]
    .sort((a, b) => tagLabel(a).localeCompare(tagLabel(b), LANG));
  let activeTag = null;

  tagbar.innerHTML = tags.map(tag =>
    `<button type="button" data-tag="${esc(tag)}" aria-pressed="false">${esc(tagLabel(tag))}</button>`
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
      t(r.title),
      t(r.lede),
      (r.tags || []).map(tagLabel).join(" "),
      (r.ingredients || []).flatMap(g => (g.items || []).map(i => t(i.item))).join(" ")
    ].join(" ").toLowerCase();
    return hay.includes(q);
  }

  function render() {
    const shown = recipes.filter(matches);
    if (!shown.length) {
      list.innerHTML = `<li class="empty">${esc(T.empty)}</li>`;
      return;
    }
    list.innerHTML = shown.map(r => {
      const protein = r.nutrition?.Protein;
      const meta = [
        protein ? `<span><b>${esc(t(protein))}</b> ${esc(T.protein)}</span>` : "",
        r.time ? `<span>${esc(t(r.time))}</span>` : ""
      ].filter(Boolean).join("");
      const href = withLang(`recipe.html?r=${encodeURIComponent(r.id)}`);
      return `
        <li>
          <a href="${esc(href)}">
            <div>
              ${r.kicker ? `<p class="card-kicker">${esc(t(r.kicker))}</p>` : ""}
              <h2 class="card-title">${esc(t(r.title))}</h2>
              ${r.lede ? `<p class="card-lede">${esc(t(r.lede))}</p>` : ""}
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
    showError(root, T.noRecipe);
    return;
  }

  let r;
  try {
    r = await getJSON(`${DATA}/recipes/${encodeURIComponent(id)}.json`);
  } catch (e) {
    showError(root, T.notFound(id));
    return;
  }

  document.title = `${t(r.title)} — ${T.docTitle}`;

  const stats = [];
  if (r.servings) {
    stats.push({ b: t(r.servings), s: r.serving_label ? t(r.serving_label) : T.servings });
  }
  for (const [k, v] of Object.entries(r.nutrition || {})) {
    stats.push({ b: t(v), s: nutritionLabel(k), hero: k.toLowerCase() === "protein" });
  }
  if (r.time) stats.push({ b: t(r.time), s: T.totalTime });
  if (r.keeps) stats.push({ b: t(r.keeps), s: T.keeps });

  const statsHTML = stats.map(s =>
    `<div class="stat${s.hero ? " hero" : ""}"><b>${esc(s.b)}</b><span>${esc(s.s)}</span></div>`
  ).join("");

  const ingHTML = (r.ingredients || []).map(g => {
    const label = t(g.group);
    const head = label ? `<li class="group">${esc(label)}</li>` : "";
    const items = (g.items || []).map(i =>
      `<li><q>${esc(t(i.qty) || "—")}</q>${esc(t(i.item))}</li>`
    ).join("");
    return head + items;
  }).join("");

  const methodHTML = (r.method || []).map(s =>
    `<li>${s.title ? `<strong>${esc(t(s.title))}.</strong> ` : ""}${esc(t(s.text))}</li>`
  ).join("");

  const notesHTML = (r.notes || []).length
    ? `<div class="note"><b>${esc(T.notes)}</b><ul>${
        r.notes.map(n => `<li>${esc(t(n))}</li>`).join("")
      }</ul></div>`
    : "";

  root.innerHTML = `
    <header class="recipe-head">
      ${r.kicker ? `<p class="eyebrow">${esc(t(r.kicker))}</p>` : ""}
      <h1>${esc(t(r.title))}</h1>
      ${r.lede ? `<p class="lede">${esc(t(r.lede))}</p>` : ""}
    </header>
    <div class="stats">${statsHTML}</div>
    <div class="cols">
      <section class="ing">
        <h2>${esc(T.ingredients)}</h2>
        <ul>${ingHTML}</ul>
      </section>
      <section class="method">
        <h2>${esc(T.method)}</h2>
        <ol>${methodHTML}</ol>
        ${notesHTML}
      </section>
    </div>`;
}

/* --- boot -------------------------------------------------- */

document.addEventListener("DOMContentLoaded", () => {
  applyChrome();
  if (document.getElementById("list")) initIndex();
  if (document.getElementById("recipe")) initRecipe();
});
