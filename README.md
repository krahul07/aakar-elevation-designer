# Aakar Studio — 3D Front Elevation Designer

A mobile-friendly 3D residential front elevation designer built with **Three.js** and **Vite**, starting with a modern minimalist Indian villa using modular parametric geometry.

## Features

- **Parametric Indian Villa Facade**: Edit width, depth, floors (`1–4`), floor/plinth/parapet heights, staggered cantilevers, balconies (5 compositions, 5 railing styles), windows (5 styles incl. arched modern & corner wrap glass), main doors (5 styles), pillars (`square`, `round`, `twin_slim`, `tapered`, single/double/full height), chajjas (`flat`, `framed_box`, `slatted_pergola`, `tapered`), vertical timber louvers, perforated jali screen, rooftop pergola, stair headroom, compound wall with sliding gate, and tropical landscaping.
- **6 Architectural Style Presets**: Minimalist Indian Villa, Brutalist Concrete, Modern Kerala Villa, Neo-Rajasthani, 3-Floor Luxury, and 1-Floor Bungalow.
- **Procedural Exterior PBR Materials**: Paint/Stucco, Natural Stone (Jaisalmer sandstone, travertine, stacked quartzite, Kota slate, Kerala laterite, basalt), Wood/WPC (Burma teak, walnut, oak, charcoal cedar), Glass (clear Low-E, bronze, smoked, reflective, frosted), and Metal (matte black MS, champagne brass, anodized bronze, corten, satin steel) — zero external image dependencies.
- **AI Prompt Design Interface**: Instant offline natural-language prompt bar supporting dimensions (`m`/`ft`), floor count, materials, openings, pillars, chajjas, jali/pergola toggles, and lighting moods with change pills and full Undo/Redo history.
- **Interactive Camera & Lighting**: Touch-friendly `OrbitControls` (pinch zoom, orbit, pan), smooth **3D / Front / Side / Top** transitions, 4 lighting moods (**Morning**, **Day**, **Golden**, **Dusk** with warm recessed porch/step/gate/interior glow), and toggleable SVG dimension callouts.
- **Responsive for iPhone, iPad & Desktop**: Translucent side rail and floating AI dock on desktop/iPad; draggable snap-height bottom sheet (`peek` / `half` / `full`) with 6 equal-width tabs on iPhone.
- **Save & Export**: `localStorage` autosave and named snapshot slots with thumbnails, high-res **PNG render sheet**, **GLB / OBJ** 3D model export, **JSON blueprint** import/export, and printable HTML specification sheet.

## Run Locally

```bash
npm install
npm run dev -- --host
```

Open the printed local network URL on your iPhone, iPad, or desktop browser.

## Build

```bash
npm run build
```

Includes a GitHub Actions workflow (`.github/workflows/deploy.yml`) for automatic deployment to **GitHub Pages**.
