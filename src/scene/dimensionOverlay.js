import * as THREE from 'three';
import { formatLength } from '../core/units.js';

/**
 * Crisp 3D-to-2D projected SVG architectural dimension overlay.
 * Shows Total Width, Total Height, Plinth, and Floor-to-Floor levels when toggled on.
 */
export class DimensionOverlay {
  constructor(container) {
    this.container = container;
    this.enabled = false;
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.svg.setAttribute('class', 'dimension-overlay');
    this.svg.setAttribute('aria-hidden', 'true');
    this.svg.style.display = 'none';
    container.appendChild(this.svg);
    this.vec = new THREE.Vector3();
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    this.svg.style.display = enabled ? 'block' : 'none';
  }

  project(x, y, z, camera, width, height) {
    this.vec.set(x, y, z).project(camera);
    if (this.vec.z < -1 || this.vec.z > 1) return null;
    return {
      x: (this.vec.x * 0.5 + 0.5) * width,
      y: (-this.vec.y * 0.5 + 0.5) * height,
    };
  }

  update(camera, state) {
    if (!this.enabled || !state) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (!width || !height) return;

    this.svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

    const d = state.dimensions;
    const unit = state.meta.unit;
    const frontZ = d.depth / 2 + (state.massing.staggeredUpper && d.floors > 1 ? d.cantileverOffset : 0) + 0.9;
    // Ensure totalH matches getElevationMetrics (plinth + floors*floorHeight + slabThickness + parapetHeight)
    const totalH = d.plinthHeight + d.floors * d.floorHeight + d.slabThickness + d.parapetHeight;

    const lines = [];

    const addDim = (p1, p2, label, offsetDir = 'down') => {
      if (!p1 || !p2) return;
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;
      const pillW = Math.max(54, label.length * 7.2 + 14);
      const pillH = 22;
      const ly = offsetDir === 'down' ? my + 18 : my;
      const lx = offsetDir === 'right' ? mx + pillW * 0.58 : mx;

      lines.push(`
        <line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="rgba(24,23,21,0.75)" stroke-width="1.35" stroke-dasharray="4 3" />
        <circle cx="${p1.x}" cy="${p1.y}" r="3.2" fill="#b3633c" stroke="#fff" stroke-width="1.2" />
        <circle cx="${p2.x}" cy="${p2.y}" r="3.2" fill="#b3633c" stroke="#fff" stroke-width="1.2" />
        <g transform="translate(${lx}, ${ly})">
          <rect x="${-pillW / 2}" y="${-pillH / 2}" width="${pillW}" height="${pillH}" rx="11" fill="rgba(252,250,246,0.94)" stroke="rgba(24,23,21,0.16)" />
          <text text-anchor="middle" dominant-baseline="central" font-family="JetBrains Mono, monospace" font-size="11" font-weight="500" fill="#1c1b19">${label}</text>
        </g>
      `);
    };

    // Total Width line along front base
    addDim(
      this.project(-d.width / 2, 0.25, frontZ, camera, width, height),
      this.project(d.width / 2, 0.25, frontZ, camera, width, height),
      `W ${formatLength(d.width, unit)}`,
      'down'
    );

    // Total Height line along right facade edge
    addDim(
      this.project(d.width / 2 + 1.05, 0, frontZ - 0.5, camera, width, height),
      this.project(d.width / 2 + 1.05, totalH, frontZ - 0.5, camera, width, height),
      `H ${formatLength(totalH, unit)}`,
      'right'
    );

    // Floor level ticks on left edge
    let yCursor = d.plinthHeight;
    for (let f = 0; f < d.floors; f++) {
      const nextY = yCursor + d.floorHeight;
      const pTop = this.project(-d.width / 2 - 0.9, nextY, frontZ - 0.8, camera, width, height);
      const pBot = this.project(-d.width / 2 - 0.9, yCursor, frontZ - 0.8, camera, width, height);
      if (pTop && pBot) {
        const tag = f === 0 ? 'GF' : `F${f}`;
        lines.push(`
          <line x1="${pBot.x}" y1="${pBot.y}" x2="${pTop.x}" y2="${pTop.y}" stroke="rgba(179,99,60,0.85)" stroke-width="1.35" />
          <circle cx="${pTop.x}" cy="${pTop.y}" r="2.6" fill="#1c1b19" />
          <g transform="translate(${pTop.x - 36}, ${(pTop.y + pBot.y) / 2})">
            <rect x="-32" y="-10" width="64" height="20" rx="10" fill="rgba(28,27,25,0.84)" />
            <text text-anchor="middle" dominant-baseline="central" font-family="JetBrains Mono, monospace" font-size="10" fill="#faf7f2">${tag} ${formatLength(d.floorHeight, unit, 1)}</text>
          </g>
        `);
      }
      yCursor = nextY;
    }

    this.svg.innerHTML = lines.join('');
  }
}
