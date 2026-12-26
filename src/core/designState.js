/**
 * Parametric Design State for Aakar Studio 3D Front Elevation Designer.
 * All geometry dimensions are in meters and strictly modular so changes rebuild cleanly.
 */

export const DEFAULT_DESIGN_STATE = {
  meta: {
    name: 'Minimalist Bengaluru Villa',
    styleTag: 'Modern Minimalist Indian Villa',
    unit: 'm', // 'm' | 'ft'
  },

  dimensions: {
    width: 12.6,       // Total facade width (8.0 - 20.0 m)
    depth: 9.8,        // Building depth (6.5 - 15.0 m)
    floors: 2,         // 1 - 4 floors
    floorHeight: 3.35, // Clear floor-to-floor height (2.8 - 4.4 m)
    plinthHeight: 0.65,// Raised plinth above driveway (0.3 - 1.4 m)
    slabThickness: 0.24,
    parapetHeight: 0.95,
    cantileverOffset: 0.85, // Upper volume projection forward
    setbackFront: 4.6, // Driveway + lawn setback depth
  },

  massing: {
    staggeredUpper: true,   // Cantilevered upper floor composition
    compoundWall: true,     // Modern Indian boundary wall & sliding gate
    gateOpen: 0.32,         // 0 = closed, 1 = wide open
    roofPergola: true,      // Floating steel & timber terrace pergola
    stairHeadroom: true,    // Architectural setback stair tower / overhead tank screen
    sideFins: true,         // Vertical teak/WPC louver privacy screen
    jaliScreen: true,       // Geometric laser-cut privacy jali feature panel
    jaliPosition: 'right',  // 'left' | 'right' | 'center'
    planters: true,         // Built-in balcony & courtyard planter boxes with tropical greenery
    exteriorLighting: true, // Recessed soffit, step LED, gate & wall washer fixtures
    wallGrooves: true,      // Subtle horizontal architectural reveal lines
    parkingBay: true,       // Open ground-floor porch/carport bay on left side
  },

  balconies: {
    enabled: true,
    style: 'cantilevered',   // 'cantilevered' | 'full' | 'split' | 'recessed' | 'corner'
    depth: 1.55,             // 0.8 - 2.6 m
    railingStyle: 'glass',   // 'glass' | 'vertical_louvers' | 'horizontal_bars' | 'jali' | 'solid_parapet'
    railingHeight: 1.02,     // 0.9 - 1.25 m
    woodSoffit: true,        // Warm wood ceiling underside on cantilevered balconies
    planterEdge: true,       // Integrated green edge trough
  },

  windows: {
    style: 'floor_to_ceiling', // 'floor_to_ceiling' | 'sliding_wide' | 'casement_grid' | 'tall_slits' | 'arched_modern'
    perFloor: 2,               // 1 - 4 main openings per bay
    widthScale: 1.0,           // 0.65 - 1.35
    heightRatio: 0.78,         // 0.45 - 0.88 of floor height
    mullions: true,            // Slim vertical/horizontal mullions
    frameThickness: 0.08,      // 0.05 - 0.14 m
    recessDepth: 0.24,         // Real recessed wall reveal depth
    cornerGlass: true,         // Modern wrap-around corner window on upper floor
  },

  doors: {
    style: 'pivot_teak',    // 'pivot_teak' | 'double_panel' | 'modern_slats' | 'arched_timber' | 'glass_foyer'
    width: 1.75,            // 1.1 - 2.6 m
    height: 2.55,           // 2.1 - 3.1 m
    sidelight: true,        // Tall glass sidelight beside main entrance
    portalFrame: true,      // Bold projecting architectural portal around door
    handleFinish: 'brass',  // 'brass' | 'black' | 'steel'
  },

  pillars: {
    enabled: true,
    count: 2,               // 1 - 6 front structural pillars
    shape: 'square',        // 'square' | 'round' | 'twin_slim' | 'tapered'
    width: 0.40,            // 0.22 - 0.68 m
    heightMode: 'double',   // 'single' | 'double' | 'full'
    basePlinth: true,       // Clean stone/metal pedestal base
  },

  chajjas: {
    enabled: true,
    style: 'framed_box',    // 'flat' | 'framed_box' | 'slatted_pergola' | 'tapered'
    depth: 0.85,            // 0.35 - 1.55 m projection
    thickness: 0.16,        // 0.08 - 0.28 m
    wrapSides: true,        // Side drop cheeks for framed box sunshade
    roofOverhang: 0.9,      // 0.3 - 1.6 m main roofline projection
  },

  materials: {
    primaryWall: 'paint_warm_ivory',
    accentWall: 'stone_jaisalmer',
    wood: 'wood_burma_teak',
    glass: 'glass_bronze_lowe',
    metal: 'metal_matte_black',
    chajja: 'paint_limestone_white',
    pillar: 'stone_travertine',
    plinth: 'stone_kota_slate',
    paving: 'stone_basalt_paver',
  },

  environment: {
    lightingMood: 'daylight', // 'morning' | 'daylight' | 'golden' | 'evening'
    showDimensions: false,
    showGrid: false,
    sunAzimuth: 38,           // degrees
  },
};

export const STYLE_PRESETS = {
  minimalist_villa: {
    label: 'Minimalist Indian Villa',
    subtitle: 'Ivory stucco, teak louvers & Jaisalmer stone',
    patch: structuredClone(DEFAULT_DESIGN_STATE),
  },
  contemporary_concrete: {
    label: 'Brutalist Concrete',
    subtitle: 'Exposed slate concrete, black steel & glass',
    patch: {
      meta: { name: 'Raw Concrete Residence', styleTag: 'Contemporary Brutalist' },
      dimensions: { floors: 2, floorHeight: 3.5, cantileverOffset: 1.15, width: 13.4 },
      massing: { roofPergola: true, sideFins: false, jaliScreen: false, wallGrooves: true, staggeredUpper: true },
      balconies: { style: 'cantilevered', railingStyle: 'glass', depth: 1.85, woodSoffit: false, planterEdge: true },
      windows: { style: 'floor_to_ceiling', heightRatio: 0.84, cornerGlass: true, widthScale: 1.15 },
      doors: { style: 'modern_slats', handleFinish: 'black', portalFrame: true },
      pillars: { shape: 'twin_slim', count: 2, width: 0.28, heightMode: 'double' },
      chajjas: { style: 'flat', depth: 1.1, thickness: 0.14 },
      materials: {
        primaryWall: 'paint_architectural_concrete',
        accentWall: 'stone_dark_basalt',
        wood: 'wood_charcoal_cedar',
        glass: 'glass_smoked_grey',
        metal: 'metal_matte_black',
        chajja: 'paint_charcoal_slate',
        pillar: 'stone_dark_basalt',
        plinth: 'stone_kota_slate',
        paving: 'stone_basalt_paver',
      },
    },
  },
  kerala_modern: {
    label: 'Modern Kerala Villa',
    subtitle: 'Laterite warmth, deep teak eaves & courtyard',
    patch: {
      meta: { name: 'Tropical Kerala Villa', styleTag: 'Tropical Contemporary' },
      dimensions: { floors: 2, floorHeight: 3.45, width: 13.2, plinthHeight: 0.85 },
      massing: { roofPergola: true, sideFins: true, jaliScreen: true, jaliPosition: 'left', planters: true, compoundWall: true },
      balconies: { style: 'full', railingStyle: 'vertical_louvers', depth: 1.65, woodSoffit: true, planterEdge: true },
      windows: { style: 'casement_grid', heightRatio: 0.74, widthScale: 1.0 },
      doors: { style: 'double_panel', width: 2.0, handleFinish: 'brass', portalFrame: true },
      pillars: { shape: 'round', count: 4, width: 0.36, heightMode: 'single', basePlinth: true },
      chajjas: { style: 'tapered', depth: 1.25, thickness: 0.16, roofOverhang: 1.35 },
      materials: {
        primaryWall: 'paint_limestone_white',
        accentWall: 'stone_laterite_red',
        wood: 'wood_burma_teak',
        glass: 'glass_clear_lowe',
        metal: 'metal_anodized_bronze',
        chajja: 'paint_warm_ivory',
        pillar: 'wood_burma_teak',
        plinth: 'stone_laterite_red',
        paving: 'stone_kota_slate',
      },
    },
  },
  rajasthani_neo: {
    label: 'Neo-Rajasthani',
    subtitle: 'Sandstone jali, arches & warm brass trim',
    patch: {
      meta: { name: 'Jaipur Courtyard Villa', styleTag: 'Neo-Rajasthani Modern' },
      dimensions: { floors: 2, floorHeight: 3.6, width: 13.8, parapetHeight: 1.1 },
      massing: { jaliScreen: true, jaliPosition: 'center', sideFins: false, roofPergola: true, staggeredUpper: false },
      balconies: { style: 'split', railingStyle: 'jali', depth: 1.45, woodSoffit: false, planterEdge: true },
      windows: { style: 'arched_modern', heightRatio: 0.76, perFloor: 3, widthScale: 0.9 },
      doors: { style: 'arched_timber', width: 1.95, height: 2.8, handleFinish: 'brass' },
      pillars: { shape: 'round', count: 3, width: 0.42, heightMode: 'double', basePlinth: true },
      chajjas: { style: 'framed_box', depth: 0.95, thickness: 0.2 },
      materials: {
        primaryWall: 'paint_sandstone_beige',
        accentWall: 'stone_jaisalmer',
        wood: 'wood_warm_walnut',
        glass: 'glass_bronze_lowe',
        metal: 'metal_champagne_brass',
        chajja: 'paint_terracotta_clay',
        pillar: 'stone_jaisalmer',
        plinth: 'stone_jaisalmer',
        paving: 'stone_travertine',
      },
      environment: { lightingMood: 'golden' },
    },
  },
  luxury_penthouse: {
    label: '3-Floor Luxury',
    subtitle: 'Triple-height drama, bronze glass & walnut',
    patch: {
      meta: { name: 'Jubilee Hills Residence', styleTag: 'Luxury 3-Storey Villa' },
      dimensions: { floors: 3, floorHeight: 3.45, width: 14.2, depth: 10.6, cantileverOffset: 1.0 },
      massing: { roofPergola: true, sideFins: true, jaliScreen: true, jaliPosition: 'right', stairHeadroom: true, staggeredUpper: true },
      balconies: { style: 'corner', railingStyle: 'glass', depth: 1.75, woodSoffit: true, planterEdge: true },
      windows: { style: 'floor_to_ceiling', heightRatio: 0.82, perFloor: 3, cornerGlass: true },
      doors: { style: 'pivot_teak', width: 2.1, height: 2.75, handleFinish: 'brass', sidelight: true },
      pillars: { shape: 'square', count: 3, width: 0.44, heightMode: 'double' },
      chajjas: { style: 'slatted_pergola', depth: 1.05, thickness: 0.16 },
      materials: {
        primaryWall: 'paint_charcoal_slate',
        accentWall: 'stone_quartzite_stack',
        wood: 'wood_warm_walnut',
        glass: 'glass_bronze_lowe',
        metal: 'metal_champagne_brass',
        chajja: 'paint_greige_mist',
        pillar: 'stone_dark_basalt',
        plinth: 'stone_dark_basalt',
        paving: 'stone_kota_slate',
      },
      environment: { lightingMood: 'evening' },
    },
  },
  compact_bungalow: {
    label: '1-Floor Bungalow',
    subtitle: 'Airy sit-out verandah, sage & honey oak',
    patch: {
      meta: { name: 'Garden Verandah Bungalow', styleTag: 'Minimalist Bungalow' },
      dimensions: { floors: 1, floorHeight: 3.6, width: 12.2, depth: 9.2, plinthHeight: 0.72 },
      massing: { roofPergola: true, sideFins: true, jaliScreen: false, stairHeadroom: false, staggeredUpper: false, planters: true },
      balconies: { enabled: false },
      windows: { style: 'sliding_wide', heightRatio: 0.78, perFloor: 2, widthScale: 1.15 },
      doors: { style: 'glass_foyer', width: 1.9, height: 2.5, handleFinish: 'black' },
      pillars: { shape: 'square', count: 3, width: 0.34, heightMode: 'single' },
      chajjas: { style: 'flat', depth: 1.25, thickness: 0.15, roofOverhang: 1.25 },
      materials: {
        primaryWall: 'paint_sage_plaster',
        accentWall: 'stone_travertine',
        wood: 'wood_natural_oak',
        glass: 'glass_clear_lowe',
        metal: 'metal_matte_black',
        chajja: 'paint_warm_ivory',
        pillar: 'paint_warm_ivory',
        plinth: 'stone_kota_slate',
        paving: 'stone_travertine',
      },
      environment: { lightingMood: 'morning' },
    },
  },
};

export function cloneState(state) {
  return JSON.parse(JSON.stringify(state));
}

function mergeRaw(target, patch) {
  const result = cloneState(target);
  if (!patch || typeof patch !== 'object') return result;

  for (const key of Object.keys(patch)) {
    const val = patch[key];
    if (val && typeof val === 'object' && !Array.isArray(val) && result[key] && typeof result[key] === 'object') {
      result[key] = mergeRaw(result[key], val);
    } else if (val !== undefined) {
      result[key] = val;
    }
  }
  return result;
}

export function deepMerge(target, patch) {
  return clampState(mergeRaw(target, patch));
}

export function clampState(state) {
  const d = state.dimensions;
  d.width = clamp(Number(d.width) || 12.6, 8.0, 20.0);
  d.depth = clamp(Number(d.depth) || 9.8, 6.5, 15.0);
  d.floors = Math.round(clamp(Number(d.floors) || 2, 1, 4));
  d.floorHeight = clamp(Number(d.floorHeight) || 3.35, 2.8, 4.4);
  d.plinthHeight = clamp(Number(d.plinthHeight) || 0.65, 0.3, 1.4);
  d.slabThickness = clamp(Number(d.slabThickness) || 0.24, 0.16, 0.38);
  d.parapetHeight = clamp(Number(d.parapetHeight) || 0.95, 0.5, 1.45);
  d.cantileverOffset = clamp(Number(d.cantileverOffset) || 0.85, 0.0, 1.8);
  d.setbackFront = clamp(Number(d.setbackFront) || 4.6, 2.5, 7.5);

  const b = state.balconies;
  b.depth = clamp(Number(b.depth) || 1.55, 0.8, 2.6);
  b.railingHeight = clamp(Number(b.railingHeight) || 1.02, 0.85, 1.3);

  const w = state.windows;
  w.perFloor = Math.round(clamp(Number(w.perFloor) || 2, 1, 4));
  w.widthScale = clamp(Number(w.widthScale) || 1.0, 0.65, 1.35);
  w.heightRatio = clamp(Number(w.heightRatio) || 0.78, 0.45, 0.88);
  w.frameThickness = clamp(Number(w.frameThickness) || 0.08, 0.04, 0.16);
  w.recessDepth = clamp(Number(w.recessDepth) || 0.24, 0.12, 0.45);

  const dr = state.doors;
  dr.width = clamp(Number(dr.width) || 1.75, 1.1, 2.6);
  dr.height = clamp(Number(dr.height) || 2.55, 2.1, Math.min(3.15, d.floorHeight - 0.32));

  const p = state.pillars;
  p.count = Math.round(clamp(Number(p.count) || 2, 1, 6));
  p.width = clamp(Number(p.width) || 0.4, 0.22, 0.7);

  const c = state.chajjas;
  c.depth = clamp(Number(c.depth) || 0.85, 0.35, 1.6);
  c.thickness = clamp(Number(c.thickness) || 0.16, 0.08, 0.3);
  c.roofOverhang = clamp(Number(c.roofOverhang) || 0.9, 0.25, 1.7);

  state.massing.gateOpen = clamp(Number(state.massing.gateOpen) ?? 0.32, 0, 1);

  return state;
}

export function getElevationMetrics(state) {
  const { width, depth, floors, floorHeight, plinthHeight, slabThickness = 0.24, parapetHeight } = state.dimensions;
  const totalHeight = plinthHeight + floors * floorHeight + slabThickness + parapetHeight;
  const builtUpArea = width * depth * floors;
  const footprintArea = width * depth;
  return { totalHeight, builtUpArea, footprintArea };
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

/**
 * Simple Undo / Redo History manager
 */
export class DesignHistory {
  constructor(initialState, maxSteps = 40) {
    this.past = [];
    this.present = cloneState(initialState);
    this.future = [];
    this.maxSteps = maxSteps;
  }

  push(nextState, recordHistory = true) {
    if (recordHistory) {
      this.past.push(cloneState(this.present));
      if (this.past.length > this.maxSteps) {
        this.past.shift();
      }
      this.future = [];
    }
    this.present = clampState(cloneState(nextState));
    return this.present;
  }

  undo() {
    if (!this.past.length) return null;
    this.future.push(cloneState(this.present));
    this.present = this.past.pop();
    return cloneState(this.present);
  }

  redo() {
    if (!this.future.length) return null;
    this.past.push(cloneState(this.present));
    this.present = this.future.pop();
    return cloneState(this.present);
  }

  get canUndo() {
    return this.past.length > 0;
  }

  get canRedo() {
    return this.future.length > 0;
  }
}
