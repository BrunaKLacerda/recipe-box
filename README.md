# Recipe box

A static recipe site. No build step, no framework, no database — just HTML, one CSS file, one JS file, and a folder of JSON.

The whole point of the structure: **you never edit HTML to add a recipe.** Every recipe is a self-contained JSON file. The site reads them at load time and renders itself.

```
recipe-site/
├── index.html                 # recipe list + search + tag filter
├── recipe.html                # single recipe view (?r=recipe-id)
├── assets/
│   ├── styles.css             # all styling
│   └── app.js                 # loads JSON, renders pages
└── data/
    ├── manifest.json          # the list of recipe ids to load
    └── recipes/
        ├── green-goddess-pasta.json
        └── protein-egg-muffins.json
```

---

## Part 1 — Get it running locally

You need a local server. Opening `index.html` by double-clicking will **not** work, because browsers block `fetch()` on `file://` URLs. This is the single most common way to think the site is broken when it isn't.

```bash
cd recipe-site
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Ctrl+C to stop.

---

## Part 2 — Put it on GitHub Pages

You already have Pages working on `brunaklacerda.github.io`, so this is the same dance with a new repo.

**1. Make the repo**

```bash
cd recipe-site
git init
git add .
git commit -m "Recipe box: initial two recipes"
git branch -M main
```

**2. Create an empty repo on GitHub** named `recipes` (no README, no .gitignore — you already have files).

**3. Push**

```bash
git remote add origin https://github.com/brunaklacerda/recipes.git
git push -u origin main
```

**4. Turn on Pages**

Repo → **Settings** → **Pages** → Source: **Deploy from a branch** → Branch: `main`, folder: `/ (root)` → Save.

Give it a minute or two. Your site lands at:

```
https://brunaklacerda.github.io/recipes/
```

Every `git push` from here on redeploys automatically.

> **Alternative:** if you'd rather have it at `brunaklacerda.github.io/recipes` as part of your existing site, drop this folder into that repo instead of making a new one. Same result, one less repo to think about.

---

## Part 3 — The workflow you actually asked for

This is the loop: **figure the recipe out in chat → get a JSON file → drop it in → push.**

### Adding a new recipe

1. **In chat**, paste the recipe however you have it — a screenshot, a link, a half-remembered list, or just "help me figure out a high-protein X." Work it out conversationally, adjust quantities, argue about whether it needs more lemon.
2. **Ask for the JSON.** Say something like *"ok, give me the recipe JSON for the site."* You get back a complete file plus the id to add.
3. **Save it** as `data/recipes/<id>.json`.
4. **Add the id** to `data/manifest.json`:
   ```json
   [
     "green-goddess-pasta",
     "protein-egg-muffins",
     "your-new-recipe"
   ]
   ```
   Mind the commas — a trailing comma breaks the file silently and the recipe just won't appear.
5. **Push:**
   ```bash
   git add . && git commit -m "Add your-new-recipe" && git push
   ```

### Editing an existing recipe

Same loop, shorter. *"Bump the pasta to 8 servings and drop the pine nuts"* → you get the updated JSON → overwrite the file → push. Because each recipe is its own file, an edit never risks the others.

### Changing how the site looks or works

Say what you want changed and roughly where — *"make the ingredient column wider,"* *"add a servings scaler,"* *"I want a print button."* You get back either the specific CSS/JS to swap in or the full replacement file, whichever is less error-prone.

---

## The recipe JSON format

Only `id`, `title`, `ingredients`, and `method` are required. Everything else is optional and simply doesn't render if absent.

```json
{
  "id": "kebab-case-matching-the-filename",
  "title": "What it's called",
  "kicker": "Small label above the title",
  "lede": "A sentence or two on why it's good.",
  "tags": ["dinner", "high-protein"],
  "servings": 4,
  "serving_label": "muffins",
  "time": "35 min",
  "keeps": "5 days",
  "nutrition": { "Calories": "~406", "Protein": "26 g" },
  "ingredients": [
    {
      "group": "The sauce",
      "items": [
        { "qty": "1 cup", "item": "cottage cheese" }
      ]
    }
  ],
  "method": [
    { "title": "Short step name", "text": "What to actually do." }
  ],
  "notes": ["Things worth knowing after you've made it once."],
  "updated": "2026-08-16"
}
```

Notes on the fields:

- **`id`** must match the filename exactly and must match the manifest entry. This is the one thing that will bite you.
- **`group`** can be `""` when a recipe doesn't need sub-headed ingredient sections.
- **`nutrition`** keys are freeform and render in the order you write them. A key of `Protein` gets highlighted in green.
- **`serving_label`** overrides the word "Servings" — useful for things counted in muffins or jars.

---

## Things you might want later

Not built, deliberately — the site is small on purpose. Easy to add when it's actually annoying not to have:

- A servings scaler that multiplies quantities (needs numeric amounts, so the ingredient format would change)
- Photos per recipe
- A printable view stripped to ingredients and method
- Cooking mode with tap-to-check-off steps
- Search across notes as well as ingredients
