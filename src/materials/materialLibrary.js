import * as THREE from 'three';
import {
  createPlasterMaps,
  createStoneMaps,
  createWoodMaps,
  createMetalMaps,
  createJaliAlphaMap,
  createPavingMaps,
  createGrassTexture,
} from './proceduralTextures.js';

export const MATERIAL_CATALOG = {
  // === EXTERIOR PAINT & STUCCO ===
  paint_warm_ivory: {
    id: 'paint_warm_ivory',
    name: 'Warm Ivory',
    category: 'paint',
    swatch: '#efeae0',
    roughness: 0.88,
    metalness: 0.0,
    bumpScale: 0.015,
    buildMaps: () => createPlasterMaps('#efeae0', { contrast: 12, seed: 11 }),
  },
  paint_limestone_white: {
    id: 'paint_limestone_white',
    name: 'Alabaster White',
    category: 'paint',
    swatch: '#f6f4ef',
    roughness: 0.9,
    metalness: 0.0,
    bumpScale: 0.012,
    buildMaps: () => createPlasterMaps('#f6f4ef', { contrast: 9, seed: 12 }),
  },
  paint_greige_mist: {
    id: 'paint_greige_mist',
    name: 'Greige Mist',
    category: 'paint',
    swatch: '#cfc8bc',
    roughness: 0.88,
    metalness: 0.0,
    bumpScale: 0.016,
    buildMaps: () => createPlasterMaps('#cfc8bc', { contrast: 14, seed: 13 }),
  },
  paint_sandstone_beige: {
    id: 'paint_sandstone_beige',
    name: 'Sandstone Beige',
    category: 'paint',
    swatch: '#dcc7a6',
    roughness: 0.89,
    metalness: 0.0,
    bumpScale: 0.018,
    buildMaps: () => createPlasterMaps('#dcc7a6', { contrast: 16, seed: 14 }),
  },
  paint_terracotta_clay: {
    id: 'paint_terracotta_clay',
    name: 'Terracotta Clay',
    category: 'paint',
    swatch: '#ba6c48',
    roughness: 0.9,
    metalness: 0.0,
    bumpScale: 0.022,
    buildMaps: () => createPlasterMaps('#ba6c48', { contrast: 18, seed: 15 }),
  },
  paint_sage_plaster: {
    id: 'paint_sage_plaster',
    name: 'Sage Plaster',
    category: 'paint',
    swatch: '#9ca899',
    roughness: 0.89,
    metalness: 0.0,
    bumpScale: 0.017,
    buildMaps: () => createPlasterMaps('#9ca899', { contrast: 15, seed: 16 }),
  },
  paint_architectural_concrete: {
    id: 'paint_architectural_concrete',
    name: 'Fair Concrete',
    category: 'paint',
    swatch: '#9e9f9d',
    roughness: 0.82,
    metalness: 0.02,
    bumpScale: 0.032,
    buildMaps: () => createPlasterMaps('#9e9f9d', { contrast: 20, boardForm: true, pores: 1600, seed: 17 }),
  },
  paint_charcoal_slate: {
    id: 'paint_charcoal_slate',
    name: 'Charcoal Slate',
    category: 'paint',
    swatch: '#3e4144',
    roughness: 0.84,
    metalness: 0.02,
    bumpScale: 0.018,
    buildMaps: () => createPlasterMaps('#3e4144', { contrast: 13, seed: 18 }),
  },

  // === NATURAL STONE ===
  stone_jaisalmer: {
    id: 'stone_jaisalmer',
    name: 'Jaisalmer Sandstone',
    category: 'stone',
    swatch: '#cca266',
    roughness: 0.82,
    metalness: 0.0,
    bumpScale: 0.045,
    repeatBase: [2, 2],
    buildMaps: () => createStoneMaps('#cca266', { mortarHex: '#b3956c', rows: 6, cols: 3, variation: 20, seed: 21 }),
  },
  stone_travertine: {
    id: 'stone_travertine',
    name: 'Travertine',
    category: 'stone',
    swatch: '#d6c8b2',
    roughness: 0.72,
    metalness: 0.0,
    bumpScale: 0.03,
    repeatBase: [2, 2],
    buildMaps: () => createStoneMaps('#d6c8b2', { mortarHex: '#beb09a', rows: 6, cols: 2, porous: true, variation: 14, seed: 22 }),
  },
  stone_quartzite_stack: {
    id: 'stone_quartzite_stack',
    name: 'Stacked Quartzite',
    category: 'stone',
    swatch: '#7d756b',
    roughness: 0.88,
    metalness: 0.02,
    bumpScale: 0.075,
    repeatBase: [2, 2],
    buildMaps: () => createStoneMaps('#7d756b', { mortarHex: '#3f3a34', rows: 14, cols: 4, stacked: true, variation: 28, seed: 23 }),
  },
  stone_kota_slate: {
    id: 'stone_kota_slate',
    name: 'Kota Slate',
    category: 'stone',
    swatch: '#5d6566',
    roughness: 0.65,
    metalness: 0.04,
    bumpScale: 0.028,
    repeatBase: [2, 2],
    buildMaps: () => createStoneMaps('#5d6566', { mortarHex: '#43484a', rows: 5, cols: 3, variation: 16, seed: 24 }),
  },
  stone_laterite_red: {
    id: 'stone_laterite_red',
    name: 'Kerala Laterite',
    category: 'stone',
    swatch: '#9c4c38',
    roughness: 0.92,
    metalness: 0.0,
    bumpScale: 0.068,
    repeatBase: [2, 2],
    buildMaps: () => createStoneMaps('#9c4c38', { mortarHex: '#7f5e4e', rows: 7, cols: 3, porous: true, variation: 24, seed: 25 }),
  },
  stone_dark_basalt: {
    id: 'stone_dark_basalt',
    name: 'Dark Basalt',
    category: 'stone',
    swatch: '#3a3d40',
    roughness: 0.72,
    metalness: 0.06,
    bumpScale: 0.042,
    repeatBase: [2, 2],
    buildMaps: () => createStoneMaps('#3a3d40', { mortarHex: '#252729', rows: 7, cols: 3, variation: 15, seed: 26 }),
  },
  stone_basalt_paver: {
    id: 'stone_basalt_paver',
    name: 'Basalt Pavers',
    category: 'stone',
    swatch: '#6b6d6c',
    roughness: 0.82,
    metalness: 0.02,
    bumpScale: 0.045,
    repeatBase: [5, 5],
    buildMaps: () => createPavingMaps('#717372', { tileSize: 128, jointColor: '#434643', seed: 27 }),
  },

  // === WOOD & WPC LOUVERS ===
  wood_burma_teak: {
    id: 'wood_burma_teak',
    name: 'Burma Teak',
    category: 'wood',
    swatch: '#8e5732',
    roughness: 0.56,
    metalness: 0.0,
    bumpScale: 0.024,
    buildMaps: () => createWoodMaps('#8e5732', { plankCount: 8, grainStrength: 24, seed: 31 }),
  },
  wood_warm_walnut: {
    id: 'wood_warm_walnut',
    name: 'Warm Walnut',
    category: 'wood',
    swatch: '#5a3a28',
    roughness: 0.52,
    metalness: 0.0,
    bumpScale: 0.024,
    buildMaps: () => createWoodMaps('#5a3a28', { plankCount: 8, grainStrength: 22, seed: 32 }),
  },
  wood_natural_oak: {
    id: 'wood_natural_oak',
    name: 'Honey Oak',
    category: 'wood',
    swatch: '#c09362',
    roughness: 0.58,
    metalness: 0.0,
    bumpScale: 0.022,
    buildMaps: () => createWoodMaps('#c09362', { plankCount: 8, grainStrength: 20, seed: 33 }),
  },
  wood_charcoal_cedar: {
    id: 'wood_charcoal_cedar',
    name: 'Charcoal Cedar',
    category: 'wood',
    swatch: '#3a332e',
    roughness: 0.62,
    metalness: 0.0,
    bumpScale: 0.026,
    buildMaps: () => createWoodMaps('#3a332e', { plankCount: 10, grainStrength: 18, seed: 34 }),
  },

  // === ARCHITECTURAL GLASS ===
  glass_clear_lowe: {
    id: 'glass_clear_lowe',
    name: 'Clear Low-E',
    category: 'glass',
    swatch: '#9cc2cf',
    color: '#c4e0e8',
    opacity: 0.42,
    roughness: 0.06,
    metalness: 0.14,
    reflectivity: 0.92,
  },
  glass_bronze_lowe: {
    id: 'glass_bronze_lowe',
    name: 'Tinted Bronze',
    category: 'glass',
    swatch: '#6b5a4b',
    color: '#735f4d',
    opacity: 0.52,
    roughness: 0.05,
    metalness: 0.18,
    reflectivity: 0.95,
  },
  glass_smoked_grey: {
    id: 'glass_smoked_grey',
    name: 'Smoked Grey',
    category: 'glass',
    swatch: '#465058',
    color: '#3c4750',
    opacity: 0.58,
    roughness: 0.05,
    metalness: 0.22,
    reflectivity: 0.95,
  },
  glass_sky_reflective: {
    id: 'glass_sky_reflective',
    name: 'Mirror Blue',
    category: 'glass',
    swatch: '#5d8ca8',
    color: '#5a8fad',
    opacity: 0.64,
    roughness: 0.03,
    metalness: 0.36,
    reflectivity: 1.0,
  },
  glass_frosted: {
    id: 'glass_frosted',
    name: 'Frosted Privacy',
    category: 'glass',
    swatch: '#d5dde0',
    color: '#dde5e8',
    opacity: 0.78,
    roughness: 0.42,
    metalness: 0.05,
    reflectivity: 0.55,
  },

  // === METALS ===
  metal_matte_black: {
    id: 'metal_matte_black',
    name: 'Matte Black MS',
    category: 'metal',
    swatch: '#242628',
    roughness: 0.38,
    metalness: 0.78,
    bumpScale: 0.008,
    buildMaps: () => createMetalMaps('#26282a', { brushed: false, seed: 41 }),
  },
  metal_champagne_brass: {
    id: 'metal_champagne_brass',
    name: 'Champagne Brass',
    category: 'metal',
    swatch: '#c4a46b',
    roughness: 0.28,
    metalness: 0.9,
    bumpScale: 0.01,
    buildMaps: () => createMetalMaps('#c4a46b', { brushed: true, seed: 42 }),
  },
  metal_anodized_bronze: {
    id: 'metal_anodized_bronze',
    name: 'Anodized Bronze',
    category: 'metal',
    swatch: '#5b4638',
    roughness: 0.32,
    metalness: 0.82,
    bumpScale: 0.01,
    buildMaps: () => createMetalMaps('#5b4638', { brushed: true, seed: 43 }),
  },
  metal_corten_steel: {
    id: 'metal_corten_steel',
    name: 'Corten Steel',
    category: 'metal',
    swatch: '#944e32',
    roughness: 0.72,
    metalness: 0.35,
    bumpScale: 0.028,
    buildMaps: () => createPlasterMaps('#944e32', { contrast: 32, pores: 1800, seed: 44 }),
  },
  metal_satin_steel: {
    id: 'metal_satin_steel',
    name: 'Satin Steel',
    category: 'metal',
    swatch: '#adb2b5',
    roughness: 0.24,
    metalness: 0.92,
    bumpScale: 0.008,
    buildMaps: () => createMetalMaps('#b4b9bc', { brushed: true, seed: 45 }),
  },
};

export const MATERIAL_SLOTS = [
  { key: 'primaryWall', label: 'Primary Wall', categories: ['paint', 'stone'] },
  { key: 'accentWall', label: 'Accent Stone / Bay', categories: ['stone', 'paint', 'wood'] },
  { key: 'wood', label: 'Wood / Louvers & Door', categories: ['wood', 'metal', 'paint'] },
  { key: 'pillar', label: 'Pillars & Columns', categories: ['stone', 'paint', 'wood', 'metal'] },
  { key: 'chajja', label: 'Chajjas & Coping', categories: ['paint', 'stone', 'metal'] },
  { key: 'metal', label: 'Frames, Gate & Railings', categories: ['metal', 'wood'] },
  { key: 'glass', label: 'Architectural Glass', categories: ['glass'] },
  { key: 'plinth', label: 'Plinth & Steps', categories: ['stone', 'paint'] },
  { key: 'paving', label: 'Driveway Paving', categories: ['stone', 'paint'] },
];

export function getMaterialsByCategory(categories) {
  const catSet = new Set(categories);
  return Object.values(MATERIAL_CATALOG).filter((m) => catSet.has(m.category));
}

export class MaterialLibrary {
  constructor() {
    this.cache = new Map();
    this.jaliAlphaMap = null;
    this.grassTex = null;
  }

  getMaterial(id, repeatX = null, repeatY = null) {
    const def = MATERIAL_CATALOG[id] || MATERIAL_CATALOG.paint_warm_ivory;
    const key = `${def.id}_${repeatX ?? 'd'}_${repeatY ?? 'd'}`;
    if (this.cache.has(key)) return this.cache.get(key);

    let mat;
    if (def.category === 'glass') {
      mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(def.color),
        transparent: true,
        opacity: def.opacity,
        roughness: def.roughness,
        metalness: def.metalness,
        reflectivity: def.reflectivity,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
    } else {
      const maps = def.buildMaps();
      const rx = repeatX ?? (def.repeatBase ? def.repeatBase[0] : 1);
      const ry = repeatY ?? (def.repeatBase ? def.repeatBase[1] : 1);

      maps.map.repeat.set(rx, ry);
      maps.bumpMap.repeat.set(rx, ry);

      mat = new THREE.MeshStandardMaterial({
        map: maps.map,
        bumpMap: maps.bumpMap,
        bumpScale: def.bumpScale ?? 0.02,
        roughness: def.roughness ?? 0.85,
        metalness: def.metalness ?? 0.0,
      });
    }

    mat.name = def.id;
    this.cache.set(key, mat);
    return mat;
  }

  getJaliMaterial(baseId) {
    const def = MATERIAL_CATALOG[baseId] || MATERIAL_CATALOG.paint_terracotta_clay;
    if (!this.jaliAlphaMap) {
      this.jaliAlphaMap = createJaliAlphaMap();
    }
    const key = `jali_${def.id}`;
    if (this.cache.has(key)) return this.cache.get(key);

    const maps = def.buildMaps ? def.buildMaps() : null;
    const mat = new THREE.MeshStandardMaterial({
      color: maps ? '#ffffff' : def.swatch,
      map: maps ? maps.map : null,
      bumpMap: maps ? maps.bumpMap : null,
      bumpScale: 0.025,
      alphaMap: this.jaliAlphaMap,
      alphaTest: 0.45,
      roughness: def.roughness ?? 0.78,
      metalness: def.metalness ?? 0.05,
      side: THREE.DoubleSide,
    });
    mat.name = key;
    this.cache.set(key, mat);
    return mat;
  }

  getLawnMaterial() {
    if (this.cache.has('__lawn')) return this.cache.get('__lawn');
    this.grassTex = createGrassTexture();
    const mat = new THREE.MeshStandardMaterial({
      map: this.grassTex,
      roughness: 0.96,
      metalness: 0.0,
    });
    this.cache.set('__lawn', mat);
    return mat;
  }

  getStaticMaterial(name, opts) {
    const key = `__static_${name}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const mat = new THREE.MeshStandardMaterial(opts);
    mat.name = name;
    this.cache.set(key, mat);
    return mat;
  }

  dispose() {
    for (const mat of this.cache.values()) {
      mat.map?.dispose?.();
      mat.bumpMap?.dispose?.();
      mat.alphaMap?.dispose?.();
      mat.dispose?.();
    }
    this.cache.clear();
  }
}
