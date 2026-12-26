import { DEFAULT_DESIGN_STATE, STYLE_PRESETS, deepMerge, cloneState } from '../core/designState.js';

export const AI_SUGGESTION_PROMPTS = [
  '3-storey luxury dark charcoal villa with walnut louvers, brass trim and evening lights',
  'Warm Kerala modern villa with red laterite stone, round teak pillars and deeper chajjas',
  'Neo-Rajasthani villa with Jaisalmer sandstone, arched windows and jali screen',
  'Minimalist white concrete box house with floating glass balconies and roof pergola',
  'Compact 1-floor garden bungalow with sage plaster, oak wood and morning sun',
  'Widen facade to 15m, add 4 pillars, bronze glass and golden hour lighting',
];

function setPath(obj, path, value) {
  const parts = path.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!cur[parts[i]]) cur[parts[i]] = {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}

/**
 * Instant client-side architectural NLP prompt engine.
 * Parses natural-language instructions into exact parametric patches + readable change log.
 */
export function applyDesignPrompt(promptText, currentState) {
  const raw = (promptText || '').trim();
  const text = raw.toLowerCase();
  if (!raw) {
    return {
      ok: false,
      message: 'Describe a change, e.g. "3-floor terracotta villa with brass trim and pergola".',
      changes: [],
      nextState: currentState,
    };
  }

  // Handle full reset
  if (/\b(reset|default|start over|original)\b/.test(text) && !/\bcolor\b/.test(text)) {
    return {
      ok: true,
      message: 'Reset elevation to the signature Modern Minimalist Indian Villa.',
      changes: ['Minimalist Villa Default'],
      nextState: cloneState(DEFAULT_DESIGN_STATE),
      recommendedView: 'perspective',
    };
  }

  let next = cloneState(currentState);
  const patch = {};
  const changes = [];
  let recommendedView = null;

  const note = (label, path, value) => {
    setPath(patch, path, value);
    if (!changes.includes(label)) changes.push(label);
  };

  // === 1. Style Preset Base Detection ===
  if (/\b(kerala|tropical|malabar|mangalore)\b/.test(text)) {
    next = deepMerge(next, STYLE_PRESETS.kerala_modern.patch);
    changes.push('Style: Kerala Modern');
  } else if (/\b(rajasthani|jaipur|heritage|haveli|jodhpur|mughal)\b/.test(text)) {
    next = deepMerge(next, STYLE_PRESETS.rajasthani_neo.patch);
    changes.push('Style: Neo-Rajasthani');
  } else if (/\b(brutalist|concrete box|raw concrete|industrial)\b/.test(text)) {
    next = deepMerge(next, STYLE_PRESETS.contemporary_concrete.patch);
    changes.push('Style: Brutalist Concrete');
  } else if (/\b(bungalow|cottage|single storey|single floor|1 floor|1-floor|one floor)\b/.test(text)) {
    next = deepMerge(next, STYLE_PRESETS.compact_bungalow.patch);
    changes.push('Style: 1-Floor Bungalow');
  } else if (/\b(penthouse|luxury|mansion|jubilee|grand)\b/.test(text)) {
    next = deepMerge(next, STYLE_PRESETS.luxury_penthouse.patch);
    changes.push('Style: Luxury Villa');
  } else if (/\b(minimalist|bengaluru|contemporary indian|modern indian)\b/.test(text)) {
    next = deepMerge(next, STYLE_PRESETS.minimalist_villa.patch);
    changes.push('Style: Minimalist Indian');
  }

  // === 2. Floor Count Parsing ===
  const floorNumMatch = text.match(/(\d)\s*[-\s]*(floor|floors|storey|storeys|story|stories|level|levels)\b/);
  if (floorNumMatch) {
    const f = Math.min(4, Math.max(1, parseInt(floorNumMatch[1], 10)));
    note(`${f} Floor${f > 1 ? 's' : ''}`, 'dimensions.floors', f);
    if (f === 1) note('No balcony (1F)', 'balconies.enabled', false);
    else note('Balconies enabled', 'balconies.enabled', true);
  } else if (/\b(single|one)\s*(floor|storey|story)\b/.test(text)) {
    note('1 Floor', 'dimensions.floors', 1);
    note('No balcony (1F)', 'balconies.enabled', false);
  } else if (/\b(double|two|g\+1|g \+ 1)\s*(floor|storey|story)?\b/.test(text) && !/double[\s-]*height/.test(text) && !/double[\s-]*panel/.test(text)) {
    note('2 Floors (G+1)', 'dimensions.floors', 2);
    note('Balconies enabled', 'balconies.enabled', true);
  } else if (/\b(triple|three|g\+2|g \+ 2)\s*(floor|storey|story)?\b/.test(text)) {
    note('3 Floors (G+2)', 'dimensions.floors', 3);
    note('Balconies enabled', 'balconies.enabled', true);
  } else if (/\b(four|g\+3|g \+ 3)\s*(floor|storey|story)?\b/.test(text)) {
    note('4 Floors (G+3)', 'dimensions.floors', 4);
    note('Balconies enabled', 'balconies.enabled', true);
  } else if (/\b(add (a |another )?floor|taller house|extra floor)\b/.test(text)) {
    const f = Math.min(4, currentState.dimensions.floors + 1);
    note(`${f} Floors`, 'dimensions.floors', f);
  } else if (/\b(remove (a )?floor|shorter house|fewer floors)\b/.test(text)) {
    const f = Math.max(1, currentState.dimensions.floors - 1);
    note(`${f} Floor${f > 1 ? 's' : ''}`, 'dimensions.floors', f);
  }

  // === 3. Exact Numeric Dimensions (meters or feet) ===
  const widthMatch = text.match(/(?:width|widen|wide|facade)?\s*(?:to|of)?\s*(\d+(?:\.\d+)?)\s*(m|meter|meters|ft|feet|foot)\s*(?:wide|width)?/);
  if (widthMatch && /(wide|width|widen|facade|frontage)/.test(text)) {
    let val = parseFloat(widthMatch[1]);
    if (/^(ft|feet|foot)/.test(widthMatch[2])) val = val / 3.28084;
    val = Math.round(Math.min(20, Math.max(8, val)) * 10) / 10;
    note(`Width ${val}m`, 'dimensions.width', val);
  } else if (/\b(wider|broad|wide facade|spacious)\b/.test(text) && !/door|window|chajja|pillar/.test(text)) {
    const w = Math.min(20, Math.round((currentState.dimensions.width + 1.8) * 10) / 10);
    note(`Wider (${w}m)`, 'dimensions.width', w);
  } else if (/\b(narrow|compact|slim plot|small plot)\b/.test(text)) {
    const w = Math.max(8.5, Math.round((currentState.dimensions.width - 1.8) * 10) / 10);
    note(`Compact (${w}m)`, 'dimensions.width', w);
  }

  const ceilingMatch = text.match(/(\d+(?:\.\d+)?)\s*(m|ft|feet)\s*(?:tall|ceiling|floor height)/);
  if (ceilingMatch) {
    let h = parseFloat(ceilingMatch[1]);
    if (/^(ft|feet)/.test(ceilingMatch[2])) h /= 3.28084;
    h = Math.round(Math.min(4.4, Math.max(2.8, h)) * 100) / 100;
    note(`Floor height ${h}m`, 'dimensions.floorHeight', h);
  }

  // === 4. Material Swaps ===
  // Primary Wall Paints
  if (/\b(pure white|alabaster|bright white|crisp white)\b/.test(text)) {
    note('Alabaster white wall', 'materials.primaryWall', 'paint_limestone_white');
  } else if (/\b(warm ivory|ivory|cream|off white)\b/.test(text)) {
    note('Warm ivory wall', 'materials.primaryWall', 'paint_warm_ivory');
  } else if (/\b(greige|warm grey|warm gray|taupe)\b/.test(text)) {
    note('Greige mist wall', 'materials.primaryWall', 'paint_greige_mist');
  } else if (/\b(fair concrete|exposed concrete|board form|concrete wall|concrete)\b/.test(text)) {
    note('Fair concrete wall', 'materials.primaryWall', 'paint_architectural_concrete');
  } else if (/\b(dark charcoal|charcoal|matte dark|black facade|dark facade|moody|darker)\b/.test(text)) {
    note('Charcoal slate wall', 'materials.primaryWall', 'paint_charcoal_slate');
  } else if (/\b(sage|olive|soft green|earthy green)\b/.test(text)) {
    note('Sage plaster wall', 'materials.primaryWall', 'paint_sage_plaster');
  } else if (/\b(beige|sand color|desert)\b/.test(text)) {
    note('Sandstone beige wall', 'materials.primaryWall', 'paint_sandstone_beige');
  } else if (/\b(terracotta|clay|burnt orange)\b/.test(text)) {
    note('Terracotta accent', 'materials.chajja', 'paint_terracotta_clay');
    if (!/\bstone\b/.test(text)) note('Terracotta wall', 'materials.primaryWall', 'paint_terracotta_clay');
  } else if (/\bwhite\b/.test(text)) {
    note('White stucco wall', 'materials.primaryWall', 'paint_limestone_white');
  } else if (/\b(warmer|warm tone|cozy)\b/.test(text)) {
    note('Warmer sandstone tone', 'materials.primaryWall', 'paint_sandstone_beige');
    note('Teak wood warmth', 'materials.wood', 'wood_burma_teak');
  } else if (/\b(lighter|brighter|airy)\b/.test(text)) {
    note('Lighter ivory facade', 'materials.primaryWall', 'paint_limestone_white');
    note('Clear glass', 'materials.glass', 'glass_clear_lowe');
  }

  // Natural Stones (Accent / Cladding / Pillar / Plinth)
  if (/\b(jaisalmer|yellow sandstone|golden sandstone|sandstone)\b/.test(text)) {
    note('Jaisalmer sandstone', 'materials.accentWall', 'stone_jaisalmer');
    note('Sandstone pillars', 'materials.pillar', 'stone_jaisalmer');
  } else if (/\b(laterite|red stone)\b/.test(text)) {
    note('Kerala laterite stone', 'materials.accentWall', 'stone_laterite_red');
    note('Laterite plinth', 'materials.plinth', 'stone_laterite_red');
  } else if (/\b(quartzite|stacked stone|ledger stone|clad stone|cladding)\b/.test(text)) {
    note('Stacked quartzite', 'materials.accentWall', 'stone_quartzite_stack');
  } else if (/\b(travertine|limestone)\b/.test(text)) {
    note('Travertine stone', 'materials.accentWall', 'stone_travertine');
    note('Travertine pillars', 'materials.pillar', 'stone_travertine');
  } else if (/\b(kota|blue slate|slate)\b/.test(text)) {
    note('Kota slate', 'materials.plinth', 'stone_kota_slate');
    note('Kota paving', 'materials.paving', 'stone_kota_slate');
  } else if (/\b(basalt|black stone|dark stone|granite)\b/.test(text)) {
    note('Dark basalt stone', 'materials.accentWall', 'stone_dark_basalt');
    note('Basalt pillars', 'materials.pillar', 'stone_dark_basalt');
  }

  // Wood / Louvers
  if (/\b(walnut|dark wood)\b/.test(text)) {
    note('Warm walnut wood', 'materials.wood', 'wood_warm_walnut');
  } else if (/\b(oak|honey wood|light wood|ash)\b/.test(text)) {
    note('Honey oak wood', 'materials.wood', 'wood_natural_oak');
  } else if (/\b(charcoal wood|cedar|burnt wood|ebony)\b/.test(text)) {
    note('Charcoal cedar wood', 'materials.wood', 'wood_charcoal_cedar');
  } else if (/\b(teak|burma teak|timber|wpc)\b/.test(text)) {
    note('Burma teak wood', 'materials.wood', 'wood_burma_teak');
  }

  // Glass
  if (/\b(bronze glass|brown glass|tinted bronze)\b/.test(text)) {
    note('Bronze tinted glass', 'materials.glass', 'glass_bronze_lowe');
  } else if (/\b(smoked glass|dark glass|black glass|tinted glass)\b/.test(text)) {
    note('Smoked grey glass', 'materials.glass', 'glass_smoked_grey');
  } else if (/\b(blue glass|mirror glass|reflective glass|sky glass)\b/.test(text)) {
    note('Reflective blue glass', 'materials.glass', 'glass_sky_reflective');
  } else if (/\b(frosted glass|privacy glass)\b/.test(text)) {
    note('Frosted glass', 'materials.glass', 'glass_frosted');
  } else if (/\b(clear glass|transparent glass)\b/.test(text)) {
    note('Clear Low-E glass', 'materials.glass', 'glass_clear_lowe');
  }

  // Metal
  if (/\b(brass|gold|champagne)\b/.test(text)) {
    note('Champagne brass metal', 'materials.metal', 'metal_champagne_brass');
    note('Brass door handle', 'doors.handleFinish', 'brass');
  } else if (/\b(corten|rust steel|weathering steel)\b/.test(text)) {
    note('Corten steel accent', 'materials.metal', 'metal_corten_steel');
  } else if (/\b(bronze metal|anodized bronze)\b/.test(text)) {
    note('Anodized bronze metal', 'materials.metal', 'metal_anodized_bronze');
  } else if (/\b(steel|silver|chrome|stainless)\b/.test(text)) {
    note('Satin steel metal', 'materials.metal', 'metal_satin_steel');
    note('Steel door handle', 'doors.handleFinish', 'steel');
  } else if (/\b(black metal|matte black|black steel|black frame)\b/.test(text)) {
    note('Matte black MS metal', 'materials.metal', 'metal_matte_black');
    note('Black door handle', 'doors.handleFinish', 'black');
  }

  // === 5. Balconies & Railings ===
  if (/\b(no balcony|remove balcony|without balcony)\b/.test(text)) {
    note('Hide balconies', 'balconies.enabled', false);
  } else if (/\b(balcony|balconies|terrace balcony)\b/.test(text)) {
    note('Show balconies', 'balconies.enabled', true);
    if (/\b(full|wide|wrap)\b/.test(text)) note('Full-width balcony', 'balconies.style', 'full');
    else if (/\b(split|dual|two)\b/.test(text)) note('Split dual balconies', 'balconies.style', 'split');
    else if (/\b(corner|l-shape)\b/.test(text)) note('Corner wrap balcony', 'balconies.style', 'corner');
    else if (/\b(recessed|inset|loggia)\b/.test(text)) note('Recessed loggia', 'balconies.style', 'recessed');
    else if (/\b(cantilever|floating)\b/.test(text)) note('Cantilevered balcony', 'balconies.style', 'cantilevered');

    if (/\bdeeper?\b/.test(text)) note('Deep balcony', 'balconies.depth', Math.min(2.4, currentState.balconies.depth + 0.4));
  }

  if (/\b(glass railing|frameless glass|glass balustrade)\b/.test(text)) {
    note('Glass railing', 'balconies.railingStyle', 'glass');
  } else if (/\b(vertical louver|wood railing|louver railing|slat railing)\b/.test(text)) {
    note('Vertical louver railing', 'balconies.railingStyle', 'vertical_louvers');
  } else if (/\b(horizontal bar|metal rail|steel bar|rod railing)\b/.test(text)) {
    note('Horizontal bar railing', 'balconies.railingStyle', 'horizontal_bars');
  } else if (/\b(jali railing|perforated railing)\b/.test(text)) {
    note('Jali railing', 'balconies.railingStyle', 'jali');
  } else if (/\b(solid parapet|solid railing|concrete railing)\b/.test(text)) {
    note('Solid parapet railing', 'balconies.railingStyle', 'solid_parapet');
  }

  // === 6. Windows ===
  if (/\b(arched windows?|arches|arched openings?)\b/.test(text)) {
    note('Arched modern windows', 'windows.style', 'arched_modern');
  } else if (/\b(floor to ceiling|floor-to-ceiling|full height glass|panoramic)\b/.test(text)) {
    note('Floor-to-ceiling glazing', 'windows.style', 'floor_to_ceiling');
    note('Tall window height', 'windows.heightRatio', 0.84);
  } else if (/\b(casement|grid windows?|french windows?|divided light)\b/.test(text)) {
    note('Casement grid windows', 'windows.style', 'casement_grid');
  } else if (/\b(slits?|narrow windows?|vertical slits?)\b/.test(text)) {
    note('Tall narrow slits', 'windows.style', 'tall_slits');
  } else if (/\b(sliding windows?|wide windows?)\b/.test(text)) {
    note('Wide sliding windows', 'windows.style', 'sliding_wide');
  }
  if (/\b(bigger windows?|larger windows?|taller windows?|more glass)\b/.test(text)) {
    note('Larger windows', 'windows.heightRatio', Math.min(0.88, currentState.windows.heightRatio + 0.08));
    note('Wider glazing', 'windows.widthScale', Math.min(1.3, currentState.windows.widthScale + 0.14));
  } else if (/\b(smaller windows?|less glass)\b/.test(text)) {
    note('Smaller windows', 'windows.heightRatio', Math.max(0.5, currentState.windows.heightRatio - 0.1));
  }
  if (/\bcorner windows?|corner glass\b/.test(text)) {
    note('Corner glass enabled', 'windows.cornerGlass', true);
  }

  // === 7. Doors ===
  if (/\b(pivot door|pivot teak|grand door|pivot)\b/.test(text)) {
    note('Pivot teak main door', 'doors.style', 'pivot_teak');
  } else if (/\b(double door|double panel|carved door)\b/.test(text)) {
    note('Double panel main door', 'doors.style', 'double_panel');
  } else if (/\b(slat door|slatted door|fluted door)\b/.test(text)) {
    note('Modern slatted door', 'doors.style', 'modern_slats');
  } else if (/\b(arched door)\b/.test(text)) {
    note('Arched timber door', 'doors.style', 'arched_timber');
  } else if (/\b(glass door|glass foyer)\b/.test(text)) {
    note('Glass foyer door', 'doors.style', 'glass_foyer');
  }
  if (/\b(wider door|grand entrance|double-height entrance|double height entrance)\b/.test(text)) {
    note('Wider entry door', 'doors.width', Math.min(2.4, currentState.doors.width + 0.3));
    note('Portal frame on', 'doors.portalFrame', true);
  }

  // === 8. Pillars / Columns ===
  if (/\b(no pillar|remove pillar|without pillar|pillarless)\b/.test(text)) {
    note('Pillars hidden', 'pillars.enabled', false);
  } else {
    const pCountMatch = text.match(/(\d)\s*(?:more\s*)?(?:pillar|pillars|column|columns)\b/);
    if (pCountMatch) {
      const n = Math.min(6, Math.max(1, parseInt(pCountMatch[1], 10)));
      if (/\bmore\b/.test(text)) {
        const nextC = Math.min(6, currentState.pillars.count + n);
        note(`${nextC} Pillars`, 'pillars.count', nextC);
      } else {
        note(`${n} Pillar${n > 1 ? 's' : ''}`, 'pillars.count', n);
      }
      note('Pillars on', 'pillars.enabled', true);
    } else if (/\b(more pillars|add pillar|add columns)\b/.test(text)) {
      const nextC = Math.min(6, currentState.pillars.count + 1);
      note(`${nextC} Pillars`, 'pillars.count', nextC);
      note('Pillars on', 'pillars.enabled', true);
    }
    if (/\b(round pillar|circular column|cylindrical|round column)\b/.test(text)) {
      note('Round columns', 'pillars.shape', 'round');
      note('Pillars on', 'pillars.enabled', true);
    } else if (/\b(twin pillar|slim pillar|double steel column|twin column)\b/.test(text)) {
      note('Twin slim pillars', 'pillars.shape', 'twin_slim');
      note('Pillars on', 'pillars.enabled', true);
    } else if (/\b(tapered pillar|tapered column)\b/.test(text)) {
      note('Tapered pillars', 'pillars.shape', 'tapered');
      note('Pillars on', 'pillars.enabled', true);
    } else if (/\b(square pillar|square column)\b/.test(text)) {
      note('Square pillars', 'pillars.shape', 'square');
      note('Pillars on', 'pillars.enabled', true);
    }
    if (/\b(double height pillar|double-height pillar|tall pillar|full height column)\b/.test(text)) {
      note('Double-height pillars', 'pillars.heightMode', 'double');
    } else if (/\b(wide pillar|thick pillar|bold column|heavy pillar)\b/.test(text)) {
      note('Wider pillars', 'pillars.width', Math.min(0.66, currentState.pillars.width + 0.1));
    }
  }

  // === 9. Chajjas (Sunshades) ===
  if (/\b(no chajja|remove chajja|without chajja)\b/.test(text)) {
    note('Chajjas hidden', 'chajjas.enabled', false);
  } else if (/\b(chajja|chajjas|sunshade|sunshades|overhang|eave|eaves)\b/.test(text)) {
    note('Chajjas enabled', 'chajjas.enabled', true);
    if (/\b(slatted|pergola|louver)\b/.test(text)) note('Slatted chajjas', 'chajjas.style', 'slatted_pergola');
    else if (/\b(tapered|sloped|angled)\b/.test(text)) note('Tapered chajjas', 'chajjas.style', 'tapered');
    else if (/\b(box|framed|l-box|u-box)\b/.test(text)) note('Framed box chajjas', 'chajjas.style', 'framed_box');
    else if (/\b(flat|sleek|minimal)\b/.test(text)) note('Flat chajjas', 'chajjas.style', 'flat');

    if (/\b(deep|deeper|extend|long|wider)\b/.test(text)) {
      note('Deep chajjas', 'chajjas.depth', Math.min(1.5, currentState.chajjas.depth + 0.35));
      note('Deep roof overhang', 'dimensions.roofOverhang', undefined); // safety skip
      note('Wider roof overhang', 'chajjas.roofOverhang', Math.min(1.55, currentState.chajjas.roofOverhang + 0.3));
    }
  }

  // === 10. Signature Architectural Features ===
  if (/\b(no pergola|remove pergola|without pergola)\b/.test(text)) {
    note('Roof pergola off', 'massing.roofPergola', false);
  } else if (/\b(pergola|rooftop trellis|terrace pergola)\b/.test(text)) {
    note('Roof pergola on', 'massing.roofPergola', true);
  }

  if (/\b(no jali|remove jali|without jali)\b/.test(text)) {
    note('Jali screen off', 'massing.jaliScreen', false);
  } else if (/\b(jali|jaali|lattice|privacy screen|perforated screen)\b/.test(text)) {
    note('Jali screen on', 'massing.jaliScreen', true);
    if (/\bleft\b/.test(text)) note('Jali on left', 'massing.jaliPosition', 'left');
    else if (/\bcenter|middle\b/.test(text)) note('Jali centered', 'massing.jaliPosition', 'center');
    else if (/\bright\b/.test(text)) note('Jali on right', 'massing.jaliPosition', 'right');
  }

  if (/\b(no louver|remove louver|remove fins)\b/.test(text)) {
    note('Vertical fins off', 'massing.sideFins', false);
  } else if (/\b(louver|louvers|louvre|timber fins|vertical fins|wood fins|slats)\b/.test(text)) {
    note('Timber louver fins on', 'massing.sideFins', true);
  }

  if (/\b(no compound|remove compound|no wall|remove gate|no fence)\b/.test(text)) {
    note('Compound wall hidden', 'massing.compoundWall', false);
  } else if (/\b(compound wall|boundary wall|front gate|sliding gate)\b/.test(text)) {
    note('Compound wall on', 'massing.compoundWall', true);
  }
  if (/\bopen gate\b/.test(text)) note('Gate open', 'massing.gateOpen', 0.85);
  else if (/\bclose gate|shut gate\b/.test(text)) note('Gate closed', 'massing.gateOpen', 0.0);

  if (/\b(no plants|remove plants|no greenery|no planters)\b/.test(text)) {
    note('Planters hidden', 'massing.planters', false);
  } else if (/\b(lush|greenery|plants|garden|planters|tropical|trees)\b/.test(text)) {
    note('Lush planters on', 'massing.planters', true);
  }

  // === 11. Lighting Mood & View Shortcuts ===
  if (/\b(evening|night|dusk|warm lights|led|illuminated|twilight)\b/.test(text)) {
    note('Evening lighting', 'environment.lightingMood', 'evening');
    note('Exterior lights on', 'massing.exteriorLighting', true);
  } else if (/\b(golden hour|sunset|sunrise|warm sun)\b/.test(text)) {
    note('Golden hour light', 'environment.lightingMood', 'golden');
  } else if (/\b(morning|crisp morning|early)\b/.test(text)) {
    note('Morning light', 'environment.lightingMood', 'morning');
  } else if (/\b(daylight|noon|bright day|afternoon|sunlight)\b/.test(text)) {
    note('Daylight mood', 'environment.lightingMood', 'daylight');
  }

  if (/\b(show dimensions|measurements|dimension lines)\b/.test(text)) {
    note('Dimensions visible', 'environment.showDimensions', true);
  } else if (/\b(hide dimensions)\b/.test(text)) {
    note('Dimensions hidden', 'environment.showDimensions', false);
  }

  if (/\b(front view|elevation view)\b/.test(text)) recommendedView = 'front';
  else if (/\b(side view|profile view)\b/.test(text)) recommendedView = 'side';
  else if (/\b(aerial|top view|bird)\b/.test(text)) recommendedView = 'aerial';
  else if (/\b(perspective|3\/4|hero)\b/.test(text)) recommendedView = 'perspective';

  // Clean undefined keys
  if (patch.dimensions && patch.dimensions.roofOverhang === undefined) {
    delete patch.dimensions.roofOverhang;
  }

  if (changes.length === 0 && !recommendedView) {
    return {
      ok: false,
      message:
        'Try mentioning style, floors, materials, balconies, windows, pillars, chajjas, jali, pergola, or lighting mood.',
      changes: [],
      nextState: currentState,
    };
  }

  const nextState = deepMerge(next, patch);
  const summary =
    changes.length > 0
      ? `Applied ${changes.length} architectural update${changes.length > 1 ? 's' : ''}: ${changes.slice(0, 4).join(', ')}${changes.length > 4 ? ` +${changes.length - 4} more` : ''}.`
      : `Switched camera to ${recommendedView} view.`;

  return {
    ok: true,
    message: summary,
    changes,
    nextState,
    recommendedView,
  };
}
