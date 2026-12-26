import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js';
import { MATERIAL_CATALOG } from '../materials/materialLibrary.js';
import { formatLength, formatArea } from '../core/units.js';
import { getElevationMetrics } from '../core/designState.js';

function triggerDownload(blobOrUrl, filename) {
  const isUrl = typeof blobOrUrl === 'string';
  const url = isUrl ? blobOrUrl : URL.createObjectURL(blobOrUrl);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  if (!isUrl) setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function slug(name) {
  return (name || 'aakar-villa')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'aakar-villa';
}

/**
 * Exports a crisp architectural PNG render with optional minimal title block footer.
 */
export function exportPNG(sceneManager, state, { includeSpecBar = true } = {}) {
  const rawDataUrl = sceneManager.captureDataUrl('image/png');
  const fname = `${slug(state.meta.name)}-elevation.png`;

  if (!includeSpecBar) {
    triggerDownload(rawDataUrl, fname);
    return Promise.resolve(fname);
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const footerH = Math.max(76, Math.round(img.height * 0.085));
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height + footerH;
      const ctx = canvas.getContext('2d');

      ctx.drawImage(img, 0, 0);

      // Clean warm alabaster architectural sheet footer
      ctx.fillStyle = '#f8f5ef';
      ctx.fillRect(0, img.height, canvas.width, footerH);
      ctx.fillStyle = '#ded8cc';
      ctx.fillRect(0, img.height, canvas.width, 2);

      const unit = state.meta.unit;
      const metrics = getElevationMetrics(state);
      const padX = Math.max(24, Math.round(canvas.width * 0.025));

      ctx.fillStyle = '#1c1b19';
      ctx.font = `600 ${Math.round(footerH * 0.31)}px "DM Sans", sans-serif`;
      ctx.fillText(state.meta.name || 'Front Elevation', padX, img.height + footerH * 0.44);

      ctx.fillStyle = '#6c665c';
      ctx.font = `400 ${Math.round(footerH * 0.21)}px "JetBrains Mono", monospace`;
      const specs = `${state.dimensions.floors}F  ·  W ${formatLength(state.dimensions.width, unit)}  ·  H ${formatLength(metrics.totalHeight, unit)}  ·  ${formatArea(metrics.builtUpArea, unit)}`;
      ctx.fillText(specs, padX, img.height + footerH * 0.77);

      // Material swatches on right
      const swatches = [
        state.materials.primaryWall,
        state.materials.accentWall,
        state.materials.wood,
        state.materials.metal,
      ];
      const swSize = Math.round(footerH * 0.28);
      const rightStart = canvas.width - padX - swatches.length * (swSize + 8) - 120;
      swatches.forEach((id, idx) => {
        const def = MATERIAL_CATALOG[id];
        if (!def) return;
        const sx = rightStart + idx * (swSize + 8);
        const sy = img.height + (footerH - swSize) / 2;
        ctx.fillStyle = def.swatch;
        ctx.fillRect(sx, sy, swSize, swSize);
        ctx.strokeStyle = 'rgba(28,27,25,0.22)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sx, sy, swSize, swSize);
      });

      ctx.fillStyle = '#b3633c';
      ctx.font = `600 ${Math.round(footerH * 0.2)}px "DM Sans", sans-serif`;
      ctx.textAlign = 'right';
      ctx.fillText('AAKAR STUDIO', canvas.width - padX, img.height + footerH * 0.56);

      triggerDownload(canvas.toDataURL('image/png'), fname);
      resolve(fname);
    };
    img.src = rawDataUrl;
  });
}

export function exportJSON(state) {
  const payload = JSON.stringify(
    {
      app: 'Aakar Studio 3D Elevation Designer',
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      design: state,
    },
    null,
    2
  );
  const fname = `${slug(state.meta.name)}.json`;
  triggerDownload(new Blob([payload], { type: 'application/json' }), fname);
  return fname;
}

export function importJSONFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const design = parsed.design || parsed;
        if (!design.dimensions || !design.materials) {
          throw new Error('Invalid elevation JSON file.');
        }
        resolve(design);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsText(file);
  });
}

export function exportGLB(villaRoot, name) {
  return new Promise((resolve, reject) => {
    if (!villaRoot) return reject(new Error('No 3D model to export.'));
    const exporter = new GLTFExporter();
    exporter.parse(
      villaRoot,
      (result) => {
        const fname = `${slug(name)}.glb`;
        const blob = new Blob([result], { type: 'model/gltf-binary' });
        triggerDownload(blob, fname);
        resolve(fname);
      },
      (err) => reject(err),
      { binary: true, onlyVisible: true }
    );
  });
}

export function exportOBJ(villaRoot, name) {
  if (!villaRoot) throw new Error('No 3D model to export.');
  const exporter = new OBJExporter();
  const objText = exporter.parse(villaRoot);
  const fname = `${slug(name)}.obj`;
  triggerDownload(new Blob([objText], { type: 'text/plain;charset=utf-8' }), fname);
  return fname;
}

export function exportSpecSheetHTML(sceneManager, state) {
  const thumb = sceneManager.captureDataUrl('image/jpeg', 0.88);
  const unit = state.meta.unit;
  const m = getElevationMetrics(state);
  const matRows = Object.entries(state.materials)
    .map(([slot, id]) => {
      const def = MATERIAL_CATALOG[id];
      if (!def) return '';
      return `<tr>
        <td>${slot.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())}</td>
        <td><span class="sw" style="background:${def.swatch}"></span>${def.name}</td>
        <td>${def.category.toUpperCase()}</td>
      </tr>`;
    })
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${state.meta.name} — Elevation Specification Sheet</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #1c1b19; margin: 0; padding: 36px; background: #f8f5ef; }
  .sheet { max-width: 920px; margin: 0 auto; background: #fff; padding: 32px; border: 1px solid #dfd8cb; }
  header { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #1c1b19; padding-bottom: 12px; margin-bottom: 24px; }
  h1 { font-size: 26px; margin: 0; font-weight: 600; }
  .brand { color: #b3633c; font-weight: 700; letter-spacing: 0.14em; font-size: 12px; }
  img { width: 100%; border-radius: 6px; margin-bottom: 22px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
  .kpi { background: #f6f3ec; padding: 12px 14px; border-radius: 6px; }
  .kpi small { display: block; font-size: 11px; color: #6e675c; text-transform: uppercase; letter-spacing: 0.06em; }
  .kpi strong { font-size: 18px; font-weight: 600; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { text-align: left; padding: 9px 10px; border-bottom: 1px solid #ece7dc; }
  th { font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #70695d; }
  .sw { display: inline-block; width: 14px; height: 14px; border-radius: 3px; vertical-align: middle; margin-right: 8px; border: 1px solid rgba(0,0,0,0.18); }
  @media print { body { background: #fff; padding: 0; } .sheet { border: none; } }
</style>
</head>
<body>
  <div class="sheet">
    <header>
      <div>
        <h1>${state.meta.name}</h1>
        <div style="font-size:13px;color:#6c665c;margin-top:4px">${state.meta.styleTag}</div>
      </div>
      <div class="brand">AAKAR STUDIO</div>
    </header>
    <img src="${thumb}" alt="3D Elevation Render" />
    <div class="grid">
      <div class="kpi"><small>Width</small><strong>${formatLength(state.dimensions.width, unit)}</strong></div>
      <div class="kpi"><small>Depth</small><strong>${formatLength(state.dimensions.depth, unit)}</strong></div>
      <div class="kpi"><small>Total Height</small><strong>${formatLength(m.totalHeight, unit)}</strong></div>
      <div class="kpi"><small>Est. Built-Up</small><strong>${formatArea(m.builtUpArea, unit)}</strong></div>
    </div>
    <table>
      <thead><tr><th>Surface Slot</th><th>Material Specification</th><th>Category</th></tr></thead>
      <tbody>${matRows}</tbody>
    </table>
    <p style="font-size:11px;color:#827a6d;margin-top:20px;">Generated ${new Date().toLocaleString()} · Floors: ${state.dimensions.floors} · Balcony: ${state.balconies.enabled ? state.balconies.style : 'None'} · Windows: ${state.windows.style} · Chajja: ${state.chajjas.enabled ? state.chajjas.style : 'None'}</p>
  </div>
</body>
</html>`;

  const fname = `${slug(state.meta.name)}-spec-sheet.html`;
  triggerDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), fname);
  return fname;
}
