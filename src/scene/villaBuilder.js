import * as THREE from 'three';

function makeBox(w, h, d, mat, { castShadow = true, receiveShadow = true, name = '' } = {}) {
  const geo = new THREE.BoxGeometry(Math.max(0.01, w), Math.max(0.01, h), Math.max(0.01, d));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  if (name) mesh.name = name;
  return mesh;
}

function addBox(parent, w, h, d, x, y, z, mat, opts = {}) {
  const m = makeBox(w, h, d, mat, opts);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

function createArchShape(width, height) {
  const r = width / 2;
  const rectH = Math.max(0.2, height - r);
  const shape = new THREE.Shape();
  shape.moveTo(-r, 0);
  shape.lineTo(-r, rectH);
  shape.absarc(0, rectH, r, Math.PI, 0, true);
  shape.lineTo(r, 0);
  shape.closePath();
  return shape;
}

/**
 * Generates sculptural low-poly architectural foliage (tropical palm/areca & courtyard shrubs)
 * using tapered stems and curved leaf blades so they read as modern landscape art.
 */
function buildArecaClump(matLeaf, matStem, scale = 1.0) {
  const g = new THREE.Group();
  const stems = 5;
  for (let s = 0; s < stems; s++) {
    const angle = (s / stems) * Math.PI * 2 + 0.3;
    const h = (1.1 + (s % 2) * 0.45) * scale;
    const lean = 0.08 + (s % 3) * 0.05;

    const stemGeo = new THREE.CylinderGeometry(0.022 * scale, 0.036 * scale, h, 6);
    const stem = new THREE.Mesh(stemGeo, matStem);
    stem.position.set(Math.cos(angle) * 0.08 * scale, h / 2, Math.sin(angle) * 0.08 * scale);
    stem.rotation.z = Math.cos(angle) * lean;
    stem.rotation.x = Math.sin(angle) * lean;
    stem.castShadow = true;
    g.add(stem);

    // 4 arching palm frond blades per stem
    for (let f = 0; f < 4; f++) {
      const fAng = angle + f * 1.45 + s * 0.5;
      const bladeLen = (0.55 + (f % 2) * 0.18) * scale;
      const bladeGeo = new THREE.ConeGeometry(0.085 * scale, bladeLen, 4);
      bladeGeo.scale(1.2, 1, 0.22);
      bladeGeo.translate(0, bladeLen / 2, 0);
      const blade = new THREE.Mesh(bladeGeo, matLeaf);
      blade.position.set(
        Math.cos(angle) * (0.08 + lean * h) * scale,
        h * 0.92,
        Math.sin(angle) * (0.08 + lean * h) * scale
      );
      blade.rotation.order = 'YXZ';
      blade.rotation.y = fAng;
      blade.rotation.x = 0.65 + (f % 2) * 0.32;
      blade.castShadow = true;
      g.add(blade);
    }
  }
  return g;
}

function buildSculpturalTree(matTrunk, matLeafDark, matLeafLight, scale = 1.0) {
  const g = new THREE.Group();
  // Tapered angled trunk
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08 * scale, 0.16 * scale, 2.5 * scale, 8),
    matTrunk
  );
  trunk.position.y = 1.25 * scale;
  trunk.rotation.z = 0.06;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Two sculptural secondary branches
  const bConfigs = [
    { pos: [-0.18, 2.25, 0.06], rot: [0.2, 0, 0.58], len: 1.5 },
    { pos: [0.16, 2.1, -0.08], rot: [-0.24, 0, -0.52], len: 1.3 },
    { pos: [0.0, 2.45, 0.14], rot: [0.46, 0, 0.08], len: 1.25 },
  ];
  bConfigs.forEach((b, idx) => {
    const br = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035 * scale, 0.075 * scale, b.len * scale, 6),
      matTrunk
    );
    br.position.set(b.pos[0] * scale, b.pos[1] * scale, b.pos[2] * scale);
    br.rotation.set(b.rot[0], b.rot[1], b.rot[2]);
    br.castShadow = true;
    g.add(br);

    // Layered botanical canopy discs (clean architectural frangipani / rain-tree silhouette)
    const canopyY = (b.pos[1] + Math.cos(b.rot[2]) * b.len * 0.58) * scale;
    const canopyX = (b.pos[0] - Math.sin(b.rot[2]) * b.len * 0.55) * scale;
    const canopyZ = (b.pos[2] + Math.sin(b.rot[0]) * b.len * 0.48) * scale;

    const puff = new THREE.Mesh(
      new THREE.DodecahedronGeometry((0.78 + (idx % 2) * 0.18) * scale, 1),
      idx === 1 ? matLeafLight : matLeafDark
    );
    puff.scale.set(1.38, 0.58, 1.18);
    puff.position.set(canopyX, canopyY, canopyZ);
    puff.castShadow = true;
    puff.receiveShadow = true;
    g.add(puff);
  });

  // Top crown layer
  const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95 * scale, 1), matLeafLight);
  crown.scale.set(1.42, 0.55, 1.22);
  crown.position.set(-0.08 * scale, 3.6 * scale, 0.1 * scale);
  crown.castShadow = true;
  crown.receiveShadow = true;
  g.add(crown);

  return g;
}

function buildPlanterBox(parent, w, h, d, x, y, z, matBox, matSoil, matLeafDark, matLeafLight) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  addBox(g, w, h, d, 0, h / 2, 0, matBox, { name: 'PlanterWall' });
  addBox(g, Math.max(0.1, w - 0.14), 0.05, Math.max(0.1, d - 0.14), 0, h - 0.01, 0, matSoil, { castShadow: false });

  // Neat sculptural hedge tufts
  const count = Math.max(2, Math.floor(w / 0.55));
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : (i / (count - 1) - 0.5) * (w - 0.42);
    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.2 + (i % 2) * 0.045, 1),
      i % 2 === 0 ? matLeafDark : matLeafLight
    );
    bush.scale.set(1.28, 0.72, 0.92);
    bush.position.set(t, h + 0.13, ((i % 3) - 1) * 0.04);
    bush.castShadow = true;
    bush.receiveShadow = true;
    g.add(bush);
  }
  parent.add(g);
  return g;
}

/**
 * Builds a recessed architectural window unit with frame, mullions, interior depth glow,
 * optional arch shape, and matching chajja sunshade.
 */
function buildWindowUnit(parent, opts) {
  const {
    w, h, x, y, z,
    rotY = 0,
    style = 'floor_to_ceiling',
    frameThick = 0.08,
    recessDepth = 0.24,
    mullions = true,
    matFrame,
    matGlass,
    matInterior,
    matInteriorWarm,
    matChajja,
    matWood,
    chajjas,
    skipChajja = false,
  } = opts;

  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const isArch = style === 'arched_modern';

  if (isArch) {
    // Arched dark interior recess backing
    const innerShape = createArchShape(Math.max(0.4, w - frameThick * 1.4), Math.max(0.6, h - frameThick));
    const backGeo = new THREE.ShapeGeometry(innerShape, 24);
    const back = new THREE.Mesh(backGeo, matInteriorWarm);
    back.position.set(0, -h / 2 + frameThick * 0.4, -recessDepth * 0.72);
    g.add(back);

    // Outer extruded arch frame
    const outerShape = createArchShape(w, h);
    const hole = createArchShape(Math.max(0.3, w - frameThick * 2.2), Math.max(0.4, h - frameThick * 1.6));
    const holePath = new THREE.Path(hole.getPoints(24));
    outerShape.holes.push(holePath);
    const frameGeo = new THREE.ExtrudeGeometry(outerShape, {
      depth: recessDepth * 0.85,
      bevelEnabled: false,
      curveSegments: 24,
    });
    const frame = new THREE.Mesh(frameGeo, matFrame);
    frame.position.set(0, -h / 2, -recessDepth * 0.85);
    frame.castShadow = true;
    frame.receiveShadow = true;
    g.add(frame);

    // Glass pane
    const glassGeo = new THREE.ShapeGeometry(innerShape, 24);
    const glass = new THREE.Mesh(glassGeo, matGlass);
    glass.position.set(0, -h / 2 + frameThick * 0.4, -recessDepth * 0.25);
    g.add(glass);

    // Slim vertical & horizontal center mullions
    if (mullions) {
      addBox(g, frameThick * 0.45, h - frameThick * 1.2, 0.04, 0, -frameThick * 0.2, -recessDepth * 0.22, matFrame);
      addBox(g, w - frameThick * 1.8, frameThick * 0.45, 0.04, 0, -h * 0.05, -recessDepth * 0.22, matFrame);
    }
  } else {
    // Interior depth box (warm wall behind window so glass never looks flat)
    addBox(g, w - frameThick * 0.6, h - frameThick * 0.6, 0.04, 0, 0, -recessDepth * 0.9, matInteriorWarm, {
      castShadow: false,
      receiveShadow: false,
    });
    // Subtle dark recessed side reveals
    addBox(g, 0.05, h, recessDepth, -w / 2 + 0.025, 0, -recessDepth / 2, matInterior, { castShadow: false });
    addBox(g, 0.05, h, recessDepth, w / 2 - 0.025, 0, -recessDepth / 2, matInterior, { castShadow: false });
    addBox(g, w, 0.05, recessDepth, 0, h / 2 - 0.025, -recessDepth / 2, matInterior, { castShadow: false });
    addBox(g, w, 0.06, recessDepth + 0.06, 0, -h / 2 + 0.02, -recessDepth / 2 + 0.03, matChajja, { name: 'WindowSill' });

    // Outer perimeter metal frame
    const fZ = -recessDepth * 0.28;
    const fD = 0.08;
    addBox(g, w, frameThick, fD, 0, h / 2 - frameThick / 2, fZ, matFrame);
    addBox(g, w, frameThick, fD, 0, -h / 2 + frameThick / 2, fZ, matFrame);
    addBox(g, frameThick, h, fD, -w / 2 + frameThick / 2, 0, fZ, matFrame);
    addBox(g, frameThick, h, fD, w / 2 - frameThick / 2, 0, fZ, matFrame);

    // Architectural glass sheet
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.max(0.1, w - frameThick * 1.6), Math.max(0.1, h - frameThick * 1.6)),
      matGlass
    );
    glass.position.set(0, 0, fZ);
    glass.name = 'WindowGlass';
    g.add(glass);

    // Subtle interior curtain hint bars for photorealism
    const curtainL = makeBox(Math.min(0.28, w * 0.16), h - frameThick * 2, 0.02, matInterior, { castShadow: false });
    curtainL.position.set(-w / 2 + frameThick + Math.min(0.28, w * 0.16) * 0.55, 0, -recessDepth * 0.72);
    g.add(curtainL);

    // Style-specific mullions
    if (mullions) {
      const mT = frameThick * 0.52;
      if (style === 'sliding_wide' || style === 'floor_to_ceiling') {
        const panels = w > 2.8 ? 3 : 2;
        for (let i = 1; i < panels; i++) {
          const mx = -w / 2 + (w / panels) * i;
          addBox(g, mT, h - frameThick * 1.8, 0.06, mx, 0, fZ + 0.01, matFrame);
        }
        if (h > 2.35 && style === 'floor_to_ceiling') {
          addBox(g, w - frameThick * 1.8, mT * 0.9, 0.055, 0, h * 0.24, fZ + 0.01, matFrame);
        }
      } else if (style === 'casement_grid') {
        const cols = Math.max(2, Math.round(w / 0.85));
        const rows = Math.max(2, Math.round(h / 0.95));
        for (let i = 1; i < cols; i++) {
          const mx = -w / 2 + (w / cols) * i;
          addBox(g, mT * 0.85, h - frameThick * 1.5, 0.05, mx, 0, fZ + 0.01, matFrame);
        }
        for (let j = 1; j < rows; j++) {
          const my = -h / 2 + (h / rows) * j;
          addBox(g, w - frameThick * 1.5, mT * 0.85, 0.05, 0, my, fZ + 0.01, matFrame);
        }
      } else if (style === 'tall_slits') {
        addBox(g, w - frameThick * 1.6, mT * 0.8, 0.05, 0, h * 0.16, fZ + 0.01, matFrame);
      }
    }
  }

  // Modular Chajja (Indian weather projection / sunshade)
  if (chajjas && chajjas.enabled && !skipChajja) {
    buildChajja(g, {
      w: w + (chajjas.style === 'framed_box' ? 0.36 : 0.42),
      h,
      depth: chajjas.depth,
      thickness: chajjas.thickness,
      style: chajjas.style,
      wrapSides: chajjas.wrapSides,
      matChajja,
      matWood,
      matFrame,
    });
  }

  parent.add(g);
  return g;
}

function buildChajja(parent, { w, h, depth, thickness, style, wrapSides, matChajja, matWood, matFrame }) {
  const topY = h / 2 + thickness / 2;

  if (style === 'flat') {
    addBox(parent, w, thickness, depth, 0, topY, depth / 2, matChajja, { name: 'ChajjaFlat' });
    // Thin front metal drip lip
    addBox(parent, w + 0.02, 0.025, 0.03, 0, topY - thickness / 2 + 0.01, depth - 0.01, matFrame);
  } else if (style === 'framed_box') {
    addBox(parent, w, thickness, depth, 0, topY, depth / 2, matChajja, { name: 'ChajjaBoxTop' });
    if (wrapSides) {
      addBox(parent, thickness, h + thickness, depth * 0.92, -w / 2 + thickness / 2, 0, depth * 0.46, matChajja, { name: 'ChajjaCheekL' });
      addBox(parent, thickness, h + thickness, depth * 0.92, w / 2 - thickness / 2, 0, depth * 0.46, matChajja, { name: 'ChajjaCheekR' });
      addBox(parent, w, thickness * 0.85, depth * 0.65, 0, -h / 2 - thickness * 0.4, depth * 0.325, matChajja, { name: 'ChajjaBottomLip' });
    }
  } else if (style === 'slatted_pergola') {
    // Perimeter steel frame + warm wood louver blades
    const rim = 0.06;
    addBox(parent, w, rim * 1.4, rim, 0, topY, depth - rim / 2, matFrame, { name: 'ChajjaPergolaFront' });
    addBox(parent, rim, rim * 1.4, depth, -w / 2 + rim / 2, topY, depth / 2, matFrame);
    addBox(parent, rim, rim * 1.4, depth, w / 2 - rim / 2, topY, depth / 2, matFrame);
    const bladeCount = Math.max(4, Math.floor((w - 0.16) / 0.16));
    for (let i = 0; i < bladeCount; i++) {
      const bx = -w / 2 + 0.12 + (i / (bladeCount - 1 || 1)) * (w - 0.24);
      addBox(parent, 0.04, rim * 1.1, depth - 0.08, bx, topY, depth / 2, matWood);
    }
  } else if (style === 'tapered') {
    // Clean tapered cantilevered overhang (classic modernist & Kerala rain-shedding profile)
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(depth, -thickness * 0.55);
    shape.lineTo(depth, thickness * 0.18);
    shape.lineTo(0, thickness * 1.05);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
    geo.rotateY(Math.PI / 2);
    const mesh = new THREE.Mesh(geo, matChajja);
    mesh.position.set(-w / 2, topY - thickness * 0.35, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'ChajjaTapered';
    parent.add(mesh);
    // Warm timber soffit inlay under tapered chajja
    addBox(parent, w - 0.12, 0.025, depth * 0.85, 0, topY - thickness * 0.28, depth * 0.42, matWood, { castShadow: false });
  }
}

/**
 * Builds a structural architectural pillar in selected style.
 */
function buildPillar(parent, { h, width, shape, x, z, yBase, matPillar, matMetal, matPlinth, basePlinth }) {
  const g = new THREE.Group();
  g.position.set(x, yBase, z);

  const plinthH = basePlinth ? 0.18 : 0;
  const colH = Math.max(0.4, h - plinthH);

  if (basePlinth) {
    if (shape === 'round') {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.58, width * 0.62, plinthH, 24), matPlinth);
      ped.position.y = plinthH / 2;
      ped.castShadow = true;
      ped.receiveShadow = true;
      g.add(ped);
    } else {
      addBox(g, width * 1.18, plinthH, width * 1.18, 0, plinthH / 2, 0, matPlinth);
    }
  }

  if (shape === 'square') {
    addBox(g, width, colH, width, 0, plinthH + colH / 2, 0, matPillar, { name: 'PillarSquare' });
    // Sleek capital shadow reveal band
    addBox(g, width + 0.04, 0.05, width + 0.04, 0, plinthH + colH - 0.025, 0, matMetal);
  } else if (shape === 'round') {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.48, width * 0.5, colH, 28), matPillar);
    col.position.y = plinthH + colH / 2;
    col.castShadow = true;
    col.receiveShadow = true;
    col.name = 'PillarRound';
    g.add(col);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.56, width * 0.52, 0.06, 28), matMetal);
    cap.position.y = plinthH + colH - 0.03;
    g.add(cap);
  } else if (shape === 'twin_slim') {
    const slimW = Math.max(0.11, width * 0.38);
    const gap = Math.max(0.14, width * 0.48);
    addBox(g, slimW, colH, slimW, -gap / 2, plinthH + colH / 2, 0, matMetal, { name: 'PillarTwinL' });
    addBox(g, slimW, colH, slimW, gap / 2, plinthH + colH / 2, 0, matMetal, { name: 'PillarTwinR' });
    // Horizontal tie braces
    for (let i = 1; i <= 2; i++) {
      addBox(g, gap + slimW * 0.5, 0.045, slimW * 0.65, 0, plinthH + (colH * i) / 3, 0, matPillar);
    }
  } else if (shape === 'tapered') {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.38, width * 0.62, colH, 4), matPillar);
    col.rotation.y = Math.PI / 4;
    col.position.y = plinthH + colH / 2;
    col.castShadow = true;
    col.receiveShadow = true;
    col.name = 'PillarTapered';
    g.add(col);
  }

  parent.add(g);
  return g;
}

/**
 * Builds balcony railing along front edge (and optional left/right return edges).
 */
function buildBalconyRailing(parent, { w, d, h, style, matGlass, matMetal, matWood, matJali, matWall, leftSide = true, rightSide = true }) {
  const railGroup = new THREE.Group();

  const buildRun = (len, x, z, rotY) => {
    const r = new THREE.Group();
    r.position.set(x, 0, z);
    r.rotation.y = rotY;

    if (style === 'glass') {
      // Base shoe channel
      addBox(r, len, 0.075, 0.06, 0, 0.0375, 0, matMetal);
      // Frameless laminated glass panel
      const glass = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.08, len - 0.04), h - 0.1, 0.025), matGlass);
      glass.position.set(0, 0.075 + (h - 0.1) / 2, 0);
      glass.name = 'BalconyGlass';
      r.add(glass);
      // Ultra-slim top cap handrail
      addBox(r, len + 0.01, 0.035, 0.055, 0, h - 0.017, 0, matMetal);
    } else if (style === 'vertical_louvers') {
      addBox(r, len, 0.05, 0.05, 0, 0.04, 0, matMetal);
      addBox(r, len, 0.045, 0.06, 0, h - 0.02, 0, matMetal);
      const count = Math.max(4, Math.floor(len / 0.14));
      for (let i = 0; i < count; i++) {
        const px = -len / 2 + 0.06 + (i / (count - 1 || 1)) * (len - 0.12);
        addBox(r, 0.035, h - 0.07, 0.055, px, h / 2, 0, matWood);
      }
    } else if (style === 'horizontal_bars') {
      const posts = Math.max(2, Math.floor(len / 1.45) + 1);
      for (let i = 0; i < posts; i++) {
        const px = -len / 2 + 0.03 + (i / (posts - 1 || 1)) * (len - 0.06);
        addBox(r, 0.045, h, 0.045, px, h / 2, 0, matMetal);
      }
      addBox(r, len, 0.045, 0.055, 0, h - 0.02, 0, matMetal);
      const rails = 4;
      for (let j = 1; j <= rails; j++) {
        addBox(r, len, 0.024, 0.024, 0, (h * j) / (rails + 1), 0, matMetal);
      }
    } else if (style === 'jali') {
      const jaliMesh = new THREE.Mesh(new THREE.PlaneGeometry(len, h - 0.08), matJali);
      jaliMesh.position.set(0, (h - 0.08) / 2 + 0.04, 0);
      jaliMesh.castShadow = true;
      jaliMesh.receiveShadow = true;
      r.add(jaliMesh);
      addBox(r, len + 0.02, 0.06, 0.09, 0, h - 0.03, 0, matMetal);
      addBox(r, len, 0.06, 0.09, 0, 0.03, 0, matMetal);
    } else {
      // Minimalist solid parapet with crisp coping stone
      addBox(r, len, h - 0.06, 0.14, 0, (h - 0.06) / 2, 0, matWall);
      addBox(r, len + 0.04, 0.06, 0.19, 0, h - 0.03, 0, matMetal);
    }

    railGroup.add(r);
  };

  buildRun(w, 0, d / 2 - 0.06, 0);
  if (leftSide) buildRun(d - 0.06, -w / 2 + 0.06, 0, Math.PI / 2);
  if (rightSide) buildRun(d - 0.06, w / 2 - 0.06, 0, Math.PI / 2);

  parent.add(railGroup);
}

/**
 * Builds the signature main entrance door with portal frame, sidelight, and metallic bar handle.
 */
function buildMainDoor(parent, { doors, x, yBase, zFront, matWood, matMetal, matAccent, matGlass, matInteriorWarm, matHandle, matSoffitLight }) {
  const { style, width: dw, height: dh, sidelight, portalFrame } = doors;
  const g = new THREE.Group();
  g.position.set(x, yBase, zFront);

  // Subtle recessed wall niche
  const portalW = dw + (sidelight ? 0.65 : 0) + 0.56;
  const portalH = dh + 0.44;
  const portalD = 0.72;

  if (portalFrame) {
    // Bold projecting architectural portal around main door
    addBox(g, portalW, 0.24, portalD, 0, portalH - 0.12, portalD / 2 - 0.04, matAccent, { name: 'EntrancePortalTop' });
    addBox(g, 0.24, portalH, portalD, -portalW / 2 + 0.12, portalH / 2, portalD / 2 - 0.04, matAccent, { name: 'EntrancePortalL' });
    addBox(g, 0.24, portalH, portalD, portalW / 2 - 0.12, portalH / 2, portalD / 2 - 0.04, matAccent, { name: 'EntrancePortalR' });
    // Wood clad ceiling soffit inside portal
    addBox(g, portalW - 0.46, 0.04, portalD - 0.08, 0, portalH - 0.26, portalD / 2 - 0.04, matWood, { castShadow: false });
    // Recessed ceiling spotlight puck
    const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 16), matSoffitLight);
    spot.position.set(0, portalH - 0.285, portalD * 0.52);
    g.add(spot);
  }

  const doorOffsetX = sidelight ? -0.28 : 0;

  if (style === 'arched_timber') {
    const outerShape = createArchShape(dw, dh);
    const frameGeo = new THREE.ExtrudeGeometry(outerShape, { depth: 0.14, bevelEnabled: false, curveSegments: 24 });
    const frame = new THREE.Mesh(frameGeo, matMetal);
    frame.position.set(doorOffsetX, 0, -0.04);
    g.add(frame);

    const panelShape = createArchShape(dw - 0.12, dh - 0.08);
    const panelGeo = new THREE.ExtrudeGeometry(panelShape, { depth: 0.07, bevelEnabled: false, curveSegments: 24 });
    const panel = new THREE.Mesh(panelGeo, matWood);
    panel.position.set(doorOffsetX, 0.02, 0.04);
    panel.castShadow = true;
    panel.name = 'MainDoorLeaf';
    g.add(panel);

    // Brass arch studs / double leaf seam
    addBox(g, 0.022, dh - 0.14, 0.02, doorOffsetX, (dh - 0.14) / 2, 0.12, matHandle);
    addBox(g, 0.032, 0.72, 0.04, doorOffsetX - 0.12, dh * 0.42, 0.14, matHandle);
    addBox(g, 0.032, 0.72, 0.04, doorOffsetX + 0.12, dh * 0.42, 0.14, matHandle);
  } else {
    // Frame surround
    addBox(g, dw + 0.16, 0.09, 0.16, doorOffsetX, dh + 0.045, 0.02, matMetal);
    addBox(g, 0.08, dh, 0.16, doorOffsetX - dw / 2 - 0.04, dh / 2, 0.02, matMetal);
    addBox(g, 0.08, dh, 0.16, doorOffsetX + dw / 2 + 0.04, dh / 2, 0.02, matMetal);

    if (style === 'glass_foyer') {
      addBox(g, dw - 0.06, dh - 0.04, 0.05, doorOffsetX, dh / 2, 0.02, matInteriorWarm, { castShadow: false });
      const glass = new THREE.Mesh(new THREE.BoxGeometry(dw - 0.04, dh - 0.04, 0.03), matGlass);
      glass.position.set(doorOffsetX, dh / 2, 0.06);
      g.add(glass);
      addBox(g, 0.05, dh, 0.07, doorOffsetX, dh / 2, 0.06, matMetal);
      addBox(g, 0.035, 0.95, 0.045, doorOffsetX - 0.13, dh * 0.44, 0.11, matHandle);
      addBox(g, 0.035, 0.95, 0.045, doorOffsetX + 0.13, dh * 0.44, 0.11, matHandle);
    } else if (style === 'double_panel') {
      addBox(g, dw, dh, 0.08, doorOffsetX, dh / 2, 0.04, matWood, { name: 'MainDoorLeaf' });
      addBox(g, 0.025, dh - 0.08, 0.025, doorOffsetX, dh / 2, 0.085, matMetal);
      // Coffered architectural relief panels
      [-1, 1].forEach((side) => {
        const px = doorOffsetX + side * (dw * 0.24);
        addBox(g, dw * 0.34, dh * 0.34, 0.025, px, dh * 0.72, 0.086, matMetal);
        addBox(g, dw * 0.34, dh * 0.36, 0.025, px, dh * 0.28, 0.086, matMetal);
      });
      addBox(g, 0.03, 0.85, 0.045, doorOffsetX - 0.14, dh * 0.44, 0.11, matHandle);
      addBox(g, 0.03, 0.85, 0.045, doorOffsetX + 0.14, dh * 0.44, 0.11, matHandle);
    } else if (style === 'modern_slats') {
      addBox(g, dw, dh, 0.06, doorOffsetX, dh / 2, 0.03, matMetal);
      const slats = Math.max(8, Math.floor(dw / 0.11));
      for (let i = 0; i < slats; i++) {
        const sx = doorOffsetX - dw / 2 + 0.055 + (i / (slats - 1)) * (dw - 0.11);
        addBox(g, 0.065, dh - 0.08, 0.035, sx, dh / 2, 0.075, matWood);
      }
      // Horizontal metallic lock band
      addBox(g, dw + 0.02, 0.12, 0.04, doorOffsetX, dh * 0.42, 0.085, matMetal);
      addBox(g, 0.032, 1.2, 0.05, doorOffsetX + dw * 0.32, dh * 0.46, 0.12, matHandle);
    } else {
      // Grand pivot teak door (default Indian luxury modernist look)
      addBox(g, dw, dh, 0.085, doorOffsetX, dh / 2, 0.04, matWood, { name: 'MainDoorLeaf' });
      // Crisp horizontal brass inlay grooves
      for (let i = 1; i <= 5; i++) {
        addBox(g, dw - 0.06, 0.022, 0.014, doorOffsetX, (dh * i) / 6, 0.086, matHandle);
      }
      // Signature vertical full-height metallic pull bar
      addBox(g, 0.036, dh * 0.62, 0.05, doorOffsetX + dw * 0.28, dh * 0.46, 0.125, matHandle);
      addBox(g, 0.03, 0.03, 0.055, doorOffsetX + dw * 0.28, dh * 0.68, 0.095, matHandle);
      addBox(g, 0.03, 0.03, 0.055, doorOffsetX + dw * 0.28, dh * 0.24, 0.095, matHandle);
    }
  }

  // Tall architectural sidelight glazing
  if (sidelight) {
    const slW = 0.48;
    const slX = doorOffsetX + dw / 2 + 0.12 + slW / 2;
    addBox(g, slW, dh, 0.04, slX, dh / 2, 0.0, matInteriorWarm, { castShadow: false });
    const slGlass = new THREE.Mesh(new THREE.BoxGeometry(slW - 0.04, dh - 0.08, 0.025), matGlass);
    slGlass.position.set(slX, dh / 2, 0.05);
    g.add(slGlass);
    addBox(g, slW + 0.04, 0.06, 0.12, slX, dh + 0.03, 0.03, matMetal);
    addBox(g, 0.05, dh, 0.12, slX + slW / 2 + 0.02, dh / 2, 0.03, matMetal);
    // Frosted horizontal privacy bars
    for (let i = 1; i <= 3; i++) {
      addBox(g, slW - 0.02, 0.025, 0.035, slX, (dh * i) / 4, 0.065, matMetal);
    }
  }

  // Brass house nameplate beside door
  addBox(g, 0.34, 0.18, 0.025, portalW / 2 + 0.32, 1.55, 0.03, matMetal);
  addBox(g, 0.30, 0.14, 0.015, portalW / 2 + 0.32, 1.55, 0.045, matHandle);

  parent.add(g);
}

/**
 * Main parametric builder — constructs the entire 3D residential front elevation scene graph.
 */
export function buildVilla(state, materialLibrary) {
  const root = new THREE.Group();
  root.name = 'VillaRoot';

  const d = state.dimensions;
  const m = state.massing;
  const b = state.balconies;
  const wCfg = state.windows;
  const drCfg = state.doors;
  const pCfg = state.pillars;
  const cCfg = state.chajjas;
  const mats = state.materials;

  const W = d.width;
  const D = d.depth;
  const F = d.floors;
  const fH = d.floorHeight;
  const plinthH = d.plinthHeight;
  const slabT = d.slabThickness;
  const paraH = d.parapetHeight;
  const cantOff = m.staggeredUpper ? d.cantileverOffset : 0;

  // Fetch modular PBR materials
  const matPrimary = materialLibrary.getMaterial(mats.primaryWall, Math.max(1.5, W / 5), Math.max(1, fH / 3.2));
  const matPrimarySide = materialLibrary.getMaterial(mats.primaryWall, Math.max(1.5, D / 5), Math.max(1, fH / 3.2));
  const matAccent = materialLibrary.getMaterial(mats.accentWall, 2.2, 2.2);
  const matWood = materialLibrary.getMaterial(mats.wood, 1.6, 1.6);
  const matWoodSoffit = materialLibrary.getMaterial(mats.wood, 2.2, 1.2);
  const matGlass = materialLibrary.getMaterial(mats.glass);
  const matMetal = materialLibrary.getMaterial(mats.metal, 1.4, 1.4);
  const matChajja = materialLibrary.getMaterial(mats.chajja, 2, 1);
  const matPillar = materialLibrary.getMaterial(mats.pillar, 1.2, 2.2);
  const matPlinth = materialLibrary.getMaterial(mats.plinth, 3, 0.8);
  const matPaving = materialLibrary.getMaterial(mats.paving, 5, 4);
  const matLawn = materialLibrary.getLawnMaterial();

  const handleMatId =
    drCfg.handleFinish === 'brass'
      ? 'metal_champagne_brass'
      : drCfg.handleFinish === 'steel'
        ? 'metal_satin_steel'
        : 'metal_matte_black';
  const matHandle = materialLibrary.getMaterial(handleMatId);
  const matJali = materialLibrary.getJaliMaterial(mats.accentWall.includes('laterite') || mats.chajja.includes('terracotta') ? 'paint_terracotta_clay' : mats.chajja);

  // Subtle architectural helper materials
  const matInterior = materialLibrary.getStaticMaterial('interiorDark', { color: '#272420', roughness: 0.95 });
  const matInteriorWarm = new THREE.MeshStandardMaterial({
    color: '#e8d7bd',
    emissive: new THREE.Color('#ffbd6e'),
    emissiveIntensity: state.environment.lightingMood === 'evening' ? 1.55 : state.environment.lightingMood === 'golden' ? 0.45 : 0.08,
    roughness: 0.9,
  });
  const matSoffitLight = new THREE.MeshStandardMaterial({
    color: '#fff6e4',
    emissive: new THREE.Color('#ffd392'),
    emissiveIntensity: state.environment.lightingMood === 'evening' ? 3.2 : state.environment.lightingMood === 'golden' ? 1.2 : 0.25,
    roughness: 0.2,
  });
  const matStepLed = new THREE.MeshStandardMaterial({
    color: '#ffe8bf',
    emissive: new THREE.Color('#ffbe66'),
    emissiveIntensity: state.environment.lightingMood === 'evening' ? 2.8 : state.environment.lightingMood === 'golden' ? 0.9 : 0.12,
    roughness: 0.3,
  });
  const matLeafDark = materialLibrary.getStaticMaterial('leafDark', { color: '#3b5932', roughness: 0.82 });
  const matLeafLight = materialLibrary.getStaticMaterial('leafLight', { color: '#5d8144', roughness: 0.8 });
  const matStem = materialLibrary.getStaticMaterial('treeStem', { color: '#645443', roughness: 0.92 });
  const matSoil = materialLibrary.getStaticMaterial('soil', { color: '#3c2e22', roughness: 0.98 });
  const matAsphalt = materialLibrary.getStaticMaterial('road', { color: '#45484c', roughness: 0.92 });
  const matCurb = materialLibrary.getStaticMaterial('curb', { color: '#aba79e', roughness: 0.86 });

  const nightLightAnchors = [];

  // ==========================================================
  // 1. SITE, ROAD, LAWN & DRIVEWAY (seamless horizon grounding)
  // ==========================================================
  const siteGroup = new THREE.Group();
  siteGroup.name = 'Site';

  const plotW = W + 6.4;
  const frontZ = D / 2;
  const setbackZ = d.setbackFront;

  // Vast surrounding ground lawn fading into atmospheric sky fog
  const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), matLawn);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.02;
  outerGround.receiveShadow = true;
  siteGroup.add(outerGround);

  // Clean street / approach road in front of compound wall
  const roadZ = frontZ + setbackZ + 3.2;
  addBox(siteGroup, 140, 0.04, 5.2, 0, -0.015, roadZ, matAsphalt, { castShadow: false });
  addBox(siteGroup, 140, 0.11, 0.24, 0, 0.055, roadZ - 2.65, matCurb, { castShadow: false });

  // Paved courtyard & driveway apron
  const driveW = W * 0.56;
  const driveX = -W * 0.22;
  addBox(siteGroup, driveW, 0.05, setbackZ + 1.4, driveX, 0.025, frontZ + setbackZ / 2 - 0.1, matPaving, { castShadow: false });

  // Right pedestrian stone stepping walkway leading to main door
  const walkX = W * 0.24;
  const stepsCount = Math.max(3, Math.floor((setbackZ - 0.5) / 0.95));
  for (let i = 0; i < stepsCount; i++) {
    const sz = frontZ + 0.85 + i * 0.92;
    addBox(siteGroup, 1.95, 0.06, 0.62, walkX, 0.03, sz, matPaving, { castShadow: false });
  }

  root.add(siteGroup);

  // ==========================================================
  // 2. PLINTH & FLOATING ENTRANCE STEPS
  // ==========================================================
  const plinthGroup = new THREE.Group();
  plinthGroup.name = 'Plinth';
  addBox(plinthGroup, W + 0.36, plinthH, D + 0.36, 0, plinthH / 2, 0, matPlinth, { name: 'MainPlinth' });

  // Subtle recessed LED shadow strip under top plinth nosing
  if (m.exteriorLighting) {
    addBox(plinthGroup, W + 0.42, 0.03, D + 0.42, 0, plinthH - 0.02, 0, matPlinth);
  }

  // Wide floating entrance steps in front of main door bay
  const stepNum = Math.max(2, Math.round(plinthH / 0.17));
  const stepH = plinthH / stepNum;
  const entryCenterX = W * 0.24;
  for (let s = 0; s < stepNum; s++) {
    const sw = 2.65 + (stepNum - 1 - s) * 0.22;
    const sd = 0.42 + (stepNum - 1 - s) * 0.38;
    const sy = stepH * (s + 0.5);
    addBox(plinthGroup, sw, stepH * 0.84, sd, entryCenterX, sy + stepH * 0.08, frontZ + sd / 2 + 0.12, matPlinth, { name: `EntryStep_${s}` });
    if (m.exteriorLighting) {
      addBox(plinthGroup, sw - 0.16, 0.022, 0.03, entryCenterX, sy - stepH * 0.36, frontZ + sd + 0.08, matStepLed, { castShadow: false });
    }
  }

  // Soft carport ramp sloping down to driveway
  if (m.parkingBay) {
    const rampW = W * 0.42;
    const rampX = -W * 0.27;
    const rampGeo = new THREE.BoxGeometry(rampW, plinthH, 1.35);
    const ramp = new THREE.Mesh(rampGeo, matPaving);
    ramp.position.set(rampX, plinthH * 0.2, frontZ + 0.65);
    ramp.rotation.x = Math.atan2(plinthH, 2.2);
    ramp.receiveShadow = true;
    plinthGroup.add(ramp);
  }

  root.add(plinthGroup);

  // ==========================================================
  // 3. GROUND FLOOR (y = plinthH .. plinthH + fH)
  // ==========================================================
  const gfGroup = new THREE.Group();
  gfGroup.name = 'GroundFloor';

  const leftBayW = W * 0.44;
  const rightBayW = W - leftBayW;
  const rightBayX = leftBayW / 2;
  const leftBayX = -rightBayW / 2;
  const gfMidY = plinthH + fH / 2;

  // Main right foyer & living room volume (solid full depth)
  addBox(gfGroup, rightBayW, fH, D, rightBayX, gfMidY, 0, matPrimary, { name: 'GF_RightVolume' });

  // Feature accent stone cladding wrapping main entry facade bay
  addBox(gfGroup, rightBayW * 0.68, fH - 0.06, 0.14, rightBayX - rightBayW * 0.14, gfMidY, frontZ + 0.07, matAccent, {
    name: 'GF_AccentStoneWall',
  });

  // Left bay: open covered parking/verandah bay OR enclosed room
  const porchRecess = m.parkingBay ? Math.min(3.8, D * 0.38) : 0;
  const leftSolidD = D - porchRecess;
  addBox(gfGroup, leftBayW + 0.02, fH, leftSolidD, leftBayX, gfMidY, -porchRecess / 2, matPrimary, {
    name: 'GF_LeftVolume',
  });

  if (m.parkingBay) {
    // Covered porch soffit ceiling slab extending flush to front
    const beamH = 0.28;
    addBox(gfGroup, leftBayW + 0.16, beamH, porchRecess + 0.2, leftBayX, plinthH + fH - beamH / 2, frontZ - porchRecess / 2, matPrimary, {
      name: 'GF_PorchBeam',
    });
    // Warm timber clad soffit underside
    addBox(gfGroup, leftBayW - 0.1, 0.035, porchRecess + 0.04, leftBayX, plinthH + fH - beamH - 0.01, frontZ - porchRecess / 2, matWoodSoffit, {
      castShadow: false,
    });
    // Recessed porch downlights
    if (m.exteriorLighting) {
      [-leftBayW * 0.28, leftBayW * 0.16].forEach((lx) => {
        const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.02, 16), matSoffitLight);
        puck.position.set(leftBayX + lx, plinthH + fH - beamH - 0.032, frontZ - porchRecess * 0.35);
        gfGroup.add(puck);
        nightLightAnchors.push([leftBayX + lx, plinthH + fH - beamH - 0.22, frontZ - porchRecess * 0.35, 3.2]);
      });
    }
  }

  // Horizontal reveal grooves on primary stucco
  if (m.wallGrooves) {
    for (let g = 1; g <= 3; g++) {
      const gy = plinthH + (fH * g) / 4;
      addBox(gfGroup, rightBayW + 0.02, 0.022, 0.03, rightBayX, gy, frontZ + 0.005, matMetal, { castShadow: false });
      addBox(gfGroup, 0.03, 0.022, D + 0.02, W / 2 + 0.005, gy, 0, matMetal, { castShadow: false });
      addBox(gfGroup, 0.03, 0.022, leftSolidD + 0.02, -W / 2 - 0.005, gy, -porchRecess / 2, matMetal, { castShadow: false });
    }
  }

  // Grand main entrance door inside right bay
  buildMainDoor(gfGroup, {
    doors: drCfg,
    x: entryCenterX,
    yBase: plinthH,
    zFront: frontZ + 0.12,
    matWood,
    matMetal,
    matAccent,
    matGlass,
    matInteriorWarm,
    matHandle,
    matSoffitLight,
  });
  if (m.exteriorLighting) {
    nightLightAnchors.push([entryCenterX, plinthH + drCfg.height + 0.15, frontZ + 0.85, 4.5]);
  }

  // Large ground-floor living room glazing inside left bay (or rear of porch)
  const gfWinZ = frontZ - porchRecess;
  const gfWinH = Math.min(fH * wCfg.heightRatio, fH - 0.45);
  const gfWinW = Math.min(leftBayW * 0.68 * wCfg.widthScale, leftBayW - 0.9);
  buildWindowUnit(gfGroup, {
    w: gfWinW,
    h: gfWinH,
    x: leftBayX + 0.15,
    y: plinthH + Math.max(0.22, (fH - gfWinH) * 0.32) + gfWinH / 2,
    z: gfWinZ + 0.03,
    style: wCfg.style,
    frameThick: wCfg.frameThickness,
    recessDepth: wCfg.recessDepth,
    mullions: wCfg.mullions,
    matFrame: matMetal,
    matGlass,
    matInterior,
    matInteriorWarm,
    matChajja,
    matWood,
    chajjas: cCfg,
    skipChajja: m.parkingBay && porchRecess > 1.2,
  });

  // Additional right-edge tall foyer accent window
  if (wCfg.perFloor >= 2 && rightBayW > 5.8) {
    const rw = Math.min(1.8 * wCfg.widthScale, rightBayW * 0.24);
    const rh = gfWinH * 0.88;
    buildWindowUnit(gfGroup, {
      w: rw,
      h: rh,
      x: W / 2 - rw / 2 - 0.55,
      y: plinthH + 0.55 + rh / 2,
      z: frontZ + 0.04,
      style: wCfg.style === 'sliding_wide' ? 'tall_slits' : wCfg.style,
      frameThick: wCfg.frameThickness,
      recessDepth: wCfg.recessDepth,
      mullions: wCfg.mullions,
      matFrame: matMetal,
      matGlass,
      matInterior,
      matInteriorWarm,
      matChajja,
      matWood,
      chajjas: cCfg,
    });
  }

  // Structural ground-to-upper slab band
  addBox(gfGroup, W + 0.26, slabT, D + 0.24, 0, plinthH + fH + slabT / 2, 0.06, matChajja, { name: 'Slab_1' });

  // Ground floor side facade windows (both left & right sides finished for 360° inspection!)
  [-1, 1].forEach((side) => {
    const sx = side * (W / 2 + 0.02);
    const rotY = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    const zCenter = side < 0 ? -porchRecess * 0.48 : 0;
    buildWindowUnit(gfGroup, {
      w: 2.1,
      h: fH * 0.58,
      x: sx,
      y: plinthH + fH * 0.52,
      z: zCenter + 1.0 * (side > 0 ? 1 : 0),
      rotY,
      style: wCfg.style === 'arched_modern' ? 'arched_modern' : 'sliding_wide',
      frameThick: wCfg.frameThickness,
      recessDepth: wCfg.recessDepth,
      mullions: wCfg.mullions,
      matFrame: matMetal,
      matGlass,
      matInterior,
      matInteriorWarm,
      matChajja,
      matWood,
      chajjas: cCfg,
    });
    // Rainwater downpipe accent on rear side corner
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, plinthH + F * fH, 10), matMetal);
    pipe.position.set(side * (W / 2 + 0.06), (plinthH + F * fH) / 2, -D / 2 + 0.22);
    gfGroup.add(pipe);
  });

  // Rear facade simple architectural window pair so spinning 180° looks clean
  [-W * 0.24, W * 0.24].forEach((rx) => {
    buildWindowUnit(gfGroup, {
      w: 2.2,
      h: fH * 0.6,
      x: rx,
      y: plinthH + fH * 0.52,
      z: -D / 2 - 0.02,
      rotY: Math.PI,
      style: 'sliding_wide',
      frameThick: wCfg.frameThickness,
      recessDepth: wCfg.recessDepth,
      mullions: true,
      matFrame: matMetal,
      matGlass,
      matInterior,
      matInteriorWarm,
      matChajja,
      matWood,
      chajjas: cCfg,
    });
  });

  root.add(gfGroup);

  // ==========================================================
  // 4. UPPER FLOORS (modular stacking for 1, 2, 3, or 4 floors)
  // ==========================================================
  for (let f = 1; f < F; f++) {
    const floorGroup = new THREE.Group();
    floorGroup.name = `Floor_${f + 1}`;
    const yBase = plinthH + f * fH + slabT * 0.5;
    const yMid = yBase + fH / 2;

    // Alternating sculptural cantilevers for rich shadow relief
    const shiftZ = f % 2 === 1 ? cantOff : cantOff * 0.35;
    const upperFrontZ = frontZ + shiftZ;
    const upperD = D + shiftZ;

    // Main upper floor structural mass
    addBox(floorGroup, W, fH, upperD, 0, yMid, shiftZ / 2, matPrimary, { name: `FloorVolume_${f + 1}` });

    // Wood soffit under cantilevered front belly
    if (shiftZ > 0.15) {
      addBox(floorGroup, W - 0.18, 0.035, shiftZ, 0, yBase + 0.01, frontZ + shiftZ / 2, matWoodSoffit, { castShadow: false });
      if (m.exteriorLighting) {
        const lightCount = Math.max(2, Math.floor(W / 3.8));
        for (let l = 0; l < lightCount; l++) {
          const lx = -W * 0.36 + (l / (lightCount - 1 || 1)) * (W * 0.72);
          const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.02, 16), matSoffitLight);
          puck.position.set(lx, yBase - 0.01, frontZ + shiftZ * 0.55);
          floorGroup.add(puck);
        }
      }
    }

    // Accent frame bay on alternating upper side
    const accentW = W * 0.38;
    const accentX = f % 2 === 1 ? -W / 2 + accentW / 2 : W / 2 - accentW / 2;
    addBox(floorGroup, accentW, fH - 0.06, 0.14, accentX, yMid, upperFrontZ + 0.07, matAccent, { name: `UpperAccent_${f}` });

    // Subtle crisp reveal lines
    if (m.wallGrooves) {
      for (let g = 1; g <= 2; g++) {
        const gy = yBase + (fH * g) / 3;
        addBox(floorGroup, W + 0.02, 0.02, 0.025, 0, gy, upperFrontZ + 0.01, matMetal, { castShadow: false });
      }
    }

    // Modular upper-floor front windows (distributed cleanly by perFloor count)
    const winCount = wCfg.perFloor;
    const usableW = W - 1.5;
    const slotW = usableW / winCount;
    const wH = Math.min(fH * wCfg.heightRatio, fH - 0.45);
    const wW = Math.min(slotW * 0.72 * wCfg.widthScale, Math.min(3.5, slotW - 0.36));

    for (let i = 0; i < winCount; i++) {
      const wx = -usableW / 2 + slotW * (i + 0.5);
      // Avoid collision with right-edge corner window
      if (wCfg.cornerGlass && i === winCount - 1 && f === 1 && winCount > 1) {
        // Place sleek L-corner glazing at right front corner!
        const cW = Math.min(2.15, wW * 0.85);
        buildWindowUnit(floorGroup, {
          w: cW,
          h: wH,
          x: W / 2 - cW / 2 - 0.02,
          y: yBase + Math.max(0.24, (fH - wH) * 0.3) + wH / 2,
          z: upperFrontZ + 0.03,
          style: 'floor_to_ceiling',
          frameThick: wCfg.frameThickness,
          recessDepth: 0.16,
          mullions: false,
          matFrame: matMetal,
          matGlass,
          matInterior,
          matInteriorWarm,
          matChajja,
          matWood,
          chajjas: cCfg,
          skipChajja: b.enabled && b.style === 'full',
        });
        buildWindowUnit(floorGroup, {
          w: Math.min(1.85, upperD * 0.2),
          h: wH,
          x: W / 2 + 0.02,
          y: yBase + Math.max(0.24, (fH - wH) * 0.3) + wH / 2,
          z: upperFrontZ - Math.min(1.85, upperD * 0.2) / 2 - 0.02,
          rotY: Math.PI / 2,
          style: 'floor_to_ceiling',
          frameThick: wCfg.frameThickness,
          recessDepth: 0.16,
          mullions: false,
          matFrame: matMetal,
          matGlass,
          matInterior,
          matInteriorWarm,
          matChajja,
          matWood,
          chajjas: cCfg,
          skipChajja: true,
        });
      } else {
        buildWindowUnit(floorGroup, {
          w: wW,
          h: wH,
          x: wx,
          y: yBase + Math.max(0.22, (fH - wH) * 0.32) + wH / 2,
          z: upperFrontZ + 0.04,
          style: wCfg.style,
          frameThick: wCfg.frameThickness,
          recessDepth: wCfg.recessDepth,
          mullions: wCfg.mullions,
          matFrame: matMetal,
          matGlass,
          matInterior,
          matInteriorWarm,
          matChajja,
          matWood,
          chajjas: cCfg,
          skipChajja: b.enabled && (b.style === 'full' || (b.style === 'cantilevered' && wx < 0)),
        });
      }
    }

    // Side & rear windows on upper floor
    [-1, 1].forEach((side) => {
      const sx = side * (W / 2 + 0.02);
      const rotY = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      buildWindowUnit(floorGroup, {
        w: 2.0,
        h: fH * 0.56,
        x: sx,
        y: yMid,
        z: -D * 0.14,
        rotY,
        style: wCfg.style === 'arched_modern' ? 'arched_modern' : 'sliding_wide',
        frameThick: wCfg.frameThickness,
        recessDepth: wCfg.recessDepth,
        mullions: wCfg.mullions,
        matFrame: matMetal,
        matGlass,
        matInterior,
        matInteriorWarm,
        matChajja,
        matWood,
        chajjas: cCfg,
      });
    });
    [-W * 0.24, W * 0.24].forEach((rx) => {
      buildWindowUnit(floorGroup, {
        w: 2.2,
        h: fH * 0.56,
        x: rx,
        y: yMid,
        z: -D / 2 - 0.02,
        rotY: Math.PI,
        style: 'sliding_wide',
        frameThick: wCfg.frameThickness,
        recessDepth: wCfg.recessDepth,
        mullions: true,
        matFrame: matMetal,
        matGlass,
        matInterior,
        matInteriorWarm,
        matChajja,
        matWood,
        chajjas: cCfg,
      });
    });

    // Modular Balconies per floor
    if (b.enabled) {
      const balD = b.depth;
      const balT = slabT * 0.92;
      const makeBalcony = (bw, bx, leftSide = true, rightSide = true) => {
        const bg = new THREE.Group();
        bg.position.set(bx, yBase, upperFrontZ + balD / 2);

        // Slab deck
        addBox(bg, bw, balT, balD, 0, -balT / 2 + 0.04, 0, matChajja, { name: `BalconySlab_${f}` });
        // Warm wood ceiling soffit under balcony
        if (b.woodSoffit) {
          addBox(bg, bw - 0.12, 0.03, balD - 0.08, 0, -balT + 0.02, 0, matWoodSoffit, { castShadow: false });
        }
        // Railing assembly
        buildBalconyRailing(bg, {
          w: bw,
          d: balD,
          h: b.railingHeight,
          style: b.railingStyle,
          matGlass,
          matMetal,
          matWood,
          matJali,
          matWall: matPrimary,
          leftSide,
          rightSide,
        });
        // Built-in green planter edge trough
        if (b.planterEdge && bw > 2.2) {
          buildPlanterBox(
            bg,
            Math.min(bw * 0.42, 2.2),
            0.34,
            0.4,
            -bw / 2 + Math.min(bw * 0.21, 1.1) + 0.18,
            0.04,
            balD / 2 - 0.28,
            matAccent,
            matSoil,
            matLeafDark,
            matLeafLight
          );
        }

        // Bold framing box wing walls for 'recessed' style
        if (b.style === 'recessed') {
          addBox(bg, 0.24, fH - 0.05, balD, -bw / 2 + 0.12, fH / 2 - 0.04, 0, matAccent);
          addBox(bg, 0.24, fH - 0.05, balD, bw / 2 - 0.12, fH / 2 - 0.04, 0, matAccent);
          addBox(bg, bw, 0.22, balD, 0, fH - 0.12, 0, matAccent);
        }

        floorGroup.add(bg);
      };

      if (b.style === 'full') {
        makeBalcony(W - 0.1, 0, true, true);
      } else if (b.style === 'cantilevered') {
        const bw = W * 0.56;
        const bx = f % 2 === 1 ? -W / 2 + bw / 2 + 0.18 : W / 2 - bw / 2 - 0.18;
        makeBalcony(bw, bx, true, true);
      } else if (b.style === 'split') {
        const bw = W * 0.36;
        makeBalcony(bw, -W * 0.28, true, true);
        makeBalcony(bw, W * 0.28, true, true);
      } else if (b.style === 'recessed') {
        makeBalcony(W * 0.62, -W * 0.12, false, false);
      } else if (b.style === 'corner') {
        const bw = W * 0.54;
        makeBalcony(bw, W / 2 - bw / 2 + 0.5, true, true);
        // Side wrap return balcony
        const sideReturn = new THREE.Group();
        sideReturn.position.set(W / 2 + 0.5 + balD / 2 - 0.5, yBase, upperFrontZ - 1.45);
        addBox(sideReturn, balD, balT, 3.2, -0.5, -balT / 2 + 0.04, 0, matChajja);
        if (b.woodSoffit) {
          addBox(sideReturn, balD - 0.08, 0.03, 3.1, -0.5, -balT + 0.02, 0, matWoodSoffit, { castShadow: false });
        }
        buildBalconyRailing(sideReturn, {
          w: 3.15,
          d: balD,
          h: b.railingHeight,
          style: b.railingStyle,
          matGlass,
          matMetal,
          matWood,
          matJali,
          matWall: matPrimary,
          leftSide: false,
          rightSide: false,
        });
        sideReturn.rotation.y = Math.PI / 2;
        floorGroup.add(sideReturn);
      }
    }

    // Inter-floor roof/slab band
    addBox(floorGroup, W + 0.32, slabT, upperD + 0.28, 0, yBase + fH + slabT / 2, shiftZ / 2 + 0.05, matChajja, {
      name: `Slab_${f + 1}`,
    });

    root.add(floorGroup);
  }

  // ==========================================================
  // 5. STRUCTURAL PILLARS (single / double / full height modes)
  // ==========================================================
  if (pCfg.enabled && pCfg.count > 0) {
    const pGroup = new THREE.Group();
    pGroup.name = 'Pillars';

    const spanFloors =
      pCfg.heightMode === 'full' ? F : pCfg.heightMode === 'double' ? Math.min(2, F) : 1;
    const pHeight = spanFloors * fH + (spanFloors > 1 ? slabT * 0.5 : 0);

    // Place pillars cleanly along the left verandah / porch frontage or across full elevation
    const placeAcross = pCfg.count >= 4 || !m.parkingBay;
    const startX = placeAcross ? -W * 0.44 : -W / 2 + 0.36;
    const endX = placeAcross ? W * 0.44 : -W / 2 + leftBayW - 0.36;
    const pZ = frontZ + (spanFloors > 1 && m.staggeredUpper ? Math.min(cantOff, 0.38) : -0.14);

    for (let i = 0; i < pCfg.count; i++) {
      const t = pCfg.count === 1 ? 0.5 : i / (pCfg.count - 1);
      const px = startX + t * (endX - startX);
      buildPillar(pGroup, {
        h: pHeight,
        width: pCfg.width,
        shape: pCfg.shape,
        x: px,
        z: pZ,
        yBase: plinthH,
        matPillar,
        matMetal,
        matPlinth,
        basePlinth: pCfg.basePlinth,
      });
    }
    root.add(pGroup);
  }

  // ==========================================================
  // 6. SIGNATURE INDIAN ARCHITECTURAL FEATURES (Louvers & Jali)
  // ==========================================================
  const featureGroup = new THREE.Group();
  featureGroup.name = 'ArchitecturalFeatures';
  const totalWallH = F * fH;
  const featureTopZ = frontZ + (F > 1 ? cantOff : 0);

  // Vertical teak / WPC timber louver fins
  if (m.sideFins) {
    const finStartY = plinthH + (F > 1 ? fH * 0.92 : 0.2);
    const finH = F > 1 ? totalWallH - fH * 0.84 : fH - 0.3;
    const finXBase = -W / 2 + 0.28;
    const finCount = 8;
    const finSpan = 1.55;
    for (let i = 0; i < finCount; i++) {
      const fx = finXBase + (i / (finCount - 1)) * finSpan;
      addBox(featureGroup, 0.065, finH, 0.28, fx, finStartY + finH / 2, featureTopZ + 0.14, matWood, {
        name: `LouverFin_${i}`,
      });
    }
    // Crisp dark top & bottom fin rails
    addBox(featureGroup, finSpan + 0.14, 0.06, 0.32, finXBase + finSpan / 2, finStartY + finH, featureTopZ + 0.14, matMetal);
    addBox(featureGroup, finSpan + 0.14, 0.06, 0.32, finXBase + finSpan / 2, finStartY, featureTopZ + 0.14, matMetal);
  }

  // Geometric Laser-Cut Jali Privacy Screen
  if (m.jaliScreen) {
    const jW = F === 1 ? 1.55 : 1.75;
    const jH = F === 1 ? fH - 0.45 : fH * 1.15;
    const jY = plinthH + (F > 1 ? fH + slabT * 0.6 : 0.22) + jH / 2;
    const jX =
      m.jaliPosition === 'left'
        ? -W * 0.36
        : m.jaliPosition === 'center'
          ? 0
          : W * 0.38;
    const jZ = featureTopZ + 0.36;

    // Outer steel frame around jali screen
    const ft = 0.07;
    addBox(featureGroup, jW + ft * 2, ft, 0.12, jX, jY + jH / 2 + ft / 2, jZ, matMetal);
    addBox(featureGroup, jW + ft * 2, ft, 0.12, jX, jY - jH / 2 - ft / 2, jZ, matMetal);
    addBox(featureGroup, ft, jH, 0.12, jX - jW / 2 - ft / 2, jY, jZ, matMetal);
    addBox(featureGroup, ft, jH, 0.12, jX + jW / 2 + ft / 2, jY, jZ, matMetal);

    const jaliMesh = new THREE.Mesh(new THREE.PlaneGeometry(jW, jH), matJali);
    jaliMesh.position.set(jX, jY, jZ);
    jaliMesh.castShadow = true;
    jaliMesh.receiveShadow = true;
    jaliMesh.name = 'JaliFeatureScreen';
    featureGroup.add(jaliMesh);
  }

  // Exterior architectural up-down wall washer sconces
  if (m.exteriorLighting) {
    const sconceXs = [-W * 0.42, W * 0.44];
    sconceXs.forEach((sx) => {
      addBox(featureGroup, 0.08, 0.26, 0.09, sx, plinthH + 2.05, frontZ + 0.06, matMetal);
      addBox(featureGroup, 0.06, 0.02, 0.06, sx, plinthH + 2.18, frontZ + 0.06, matSoffitLight, { castShadow: false });
      addBox(featureGroup, 0.06, 0.02, 0.06, sx, plinthH + 1.92, frontZ + 0.06, matSoffitLight, { castShadow: false });
      nightLightAnchors.push([sx, plinthH + 2.05, frontZ + 0.35, 3.0]);
    });
  }

  root.add(featureGroup);

  // ==========================================================
  // 7. ROOF, PARAPET, PERGOLA & STAIR HEADROOM (Indian rooftop authenticity)
  // ==========================================================
  const roofGroup = new THREE.Group();
  roofGroup.name = 'Roofline';

  const topShiftZ = F > 1 ? (F - 1) % 2 === 1 ? cantOff : cantOff * 0.35 : 0;
  const topD = D + topShiftZ;
  const roofY = plinthH + F * fH + slabT;
  const overhang = cCfg.roofOverhang;

  // Dramatic cantilevered roof fascia cornice
  addBox(roofGroup, W + overhang * 1.1, 0.26, topD + overhang * 1.2, 0, roofY + 0.06, topShiftZ / 2 + overhang * 0.24, matChajja, {
    name: 'RoofFascia',
  });
  // Warm wood soffit under roof front overhang
  addBox(roofGroup, W + overhang * 0.9, 0.03, overhang + 0.2, 0, roofY - 0.075, frontZ + topShiftZ + overhang * 0.32, matWoodSoffit, {
    castShadow: false,
  });

  // Parapet walls (with front glass insert option for sleek penthouse feel)
  const pThick = 0.2;
  const pCenterY = roofY + 0.19 + paraH / 2;
  addBox(roofGroup, W, paraH, pThick, 0, pCenterY, -D / 2 + pThick / 2, matPrimary);
  addBox(roofGroup, pThick, paraH, topD, -W / 2 + pThick / 2, pCenterY, topShiftZ / 2, matPrimary);
  addBox(roofGroup, pThick, paraH, topD, W / 2 - pThick / 2, pCenterY, topShiftZ / 2, matPrimary);
  // Crisp metal parapet coping cap
  addBox(roofGroup, W + 0.08, 0.055, pThick + 0.08, 0, roofY + 0.19 + paraH, -D / 2 + pThick / 2, matMetal);
  addBox(roofGroup, pThick + 0.08, 0.055, topD + 0.08, -W / 2 + pThick / 2, roofY + 0.19 + paraH, topShiftZ / 2, matMetal);
  addBox(roofGroup, pThick + 0.08, 0.055, topD + 0.08, W / 2 - pThick / 2, roofY + 0.19 + paraH, topShiftZ / 2, matMetal);

  // Front parapet split: solid half + laminated glass terrace edge
  addBox(roofGroup, W * 0.56, paraH, pThick, -W * 0.22, pCenterY, frontZ + topShiftZ - pThick / 2, matPrimary);
  addBox(roofGroup, W * 0.56 + 0.06, 0.055, pThick + 0.08, -W * 0.22, roofY + 0.19 + paraH, frontZ + topShiftZ - pThick / 2, matMetal);
  const tGlassW = W * 0.44 - 0.12;
  const tGlass = new THREE.Mesh(new THREE.BoxGeometry(tGlassW, paraH - 0.08, 0.03), matGlass);
  tGlass.position.set(W * 0.28, roofY + 0.19 + (paraH - 0.08) / 2, frontZ + topShiftZ - pThick / 2);
  roofGroup.add(tGlass);
  addBox(roofGroup, tGlassW + 0.04, 0.045, 0.06, W * 0.28, roofY + 0.19 + paraH - 0.02, frontZ + topShiftZ - pThick / 2, matMetal);

  // Rooftop planter strip
  if (m.planters) {
    buildPlanterBox(roofGroup, Math.min(3.4, W * 0.34), 0.42, 0.48, -W * 0.24, roofY + 0.18, frontZ + topShiftZ - 0.55, matAccent, matSoil, matLeafDark, matLeafLight);
  }

  // Signature Floating Steel + Timber Terrace Pergola
  if (m.roofPergola) {
    const pergW = W * 0.52;
    const pergD = Math.min(4.0, topD * 0.48);
    const pergH = 2.45;
    const pergX = W * 0.18;
    const pergZ = frontZ + topShiftZ - pergD / 2 - 0.25;
    const pergTopY = roofY + 0.19 + pergH;

    // 4 slim steel corner posts
    [
      [-pergW / 2, -pergD / 2],
      [pergW / 2, -pergD / 2],
      [-pergW / 2, pergD / 2],
      [pergW / 2, pergD / 2],
    ].forEach(([ox, oz]) => {
      addBox(roofGroup, 0.11, pergH, 0.11, pergX + ox, roofY + 0.19 + pergH / 2, pergZ + oz, matMetal);
    });
    // Perimeter steel pergola ring beams
    addBox(roofGroup, pergW + 0.34, 0.18, 0.14, pergX, pergTopY, pergZ + pergD / 2, matMetal, { name: 'PergolaFrontBeam' });
    addBox(roofGroup, pergW + 0.34, 0.18, 0.14, pergX, pergTopY, pergZ - pergD / 2, matMetal);
    addBox(roofGroup, 0.14, 0.18, pergD + 0.2, pergX - pergW / 2, pergTopY, pergZ, matMetal);
    addBox(roofGroup, 0.14, 0.18, pergD + 0.2, pergX + pergW / 2, pergTopY, pergZ, matMetal);

    // Warm timber rafters casting crisp shadow stripes!
    const rafters = Math.max(8, Math.floor(pergW / 0.42));
    for (let i = 0; i < rafters; i++) {
      const rx = pergX - pergW / 2 + 0.18 + (i / (rafters - 1)) * (pergW - 0.36);
      addBox(roofGroup, 0.065, 0.14, pergD + 0.42, rx, pergTopY + 0.02, pergZ, matWood);
    }
  }

  // Authentic setback Staircase Headroom / Mumty architectural volume
  if (m.stairHeadroom && F >= 1) {
    const mhW = Math.min(3.8, W * 0.32);
    const mhD = Math.min(3.6, D * 0.38);
    const mhH = 2.65;
    const mhX = -W * 0.26;
    const mhZ = -D / 2 + mhD / 2 + 0.9;
    addBox(roofGroup, mhW, mhH, mhD, mhX, roofY + 0.18 + mhH / 2, mhZ, matPrimarySide, { name: 'StairHeadroom' });
    addBox(roofGroup, mhW + 0.42, 0.18, mhD + 0.42, mhX, roofY + 0.18 + mhH + 0.08, mhZ + 0.06, matChajja);
    addBox(roofGroup, mhW * 0.45, mhH * 0.62, 0.08, mhX + mhW * 0.16, roofY + 0.18 + mhH * 0.56, mhZ + mhD / 2 + 0.04, matWood);
  }

  root.add(roofGroup);

  // ==========================================================
  // 8. COMPOUND WALL, SLIDING GATE & LANDSCAPING
  // ==========================================================
  if (m.compoundWall) {
    const cwGroup = new THREE.Group();
    cwGroup.name = 'CompoundWall';
    const wallZ = frontZ + setbackZ - 0.1;
    const wallH = 1.38;
    const gateW = Math.min(4.6, driveW * 0.88);
    const gateCenterX = driveX;

    // Gate left & right masonry piers with warm cap lights
    const leftPierX = gateCenterX - gateW / 2 - 0.28;
    const rightPierX = gateCenterX + gateW / 2 + 0.28;
    const pedPierX = walkX + 1.15;

    [leftPierX, rightPierX, pedPierX].forEach((px, idx) => {
      const pH = idx === 2 ? wallH + 0.24 : wallH + 0.36;
      addBox(cwGroup, 0.46, pH, 0.46, px, pH / 2, wallZ, matAccent, { name: `GatePier_${idx}` });
      addBox(cwGroup, 0.54, 0.07, 0.54, px, pH + 0.035, wallZ, matMetal);
      if (m.exteriorLighting) {
        addBox(cwGroup, 0.16, 0.12, 0.16, px, pH + 0.12, wallZ, matSoffitLight, { castShadow: false });
        nightLightAnchors.push([px, pH + 0.35, wallZ + 0.1, 3.2]);
      }
    });

    // Right wall stretch between gate pier and pedestrian pier
    const midSpan = pedPierX - rightPierX - 0.46;
    if (midSpan > 0.3) {
      const cx = (rightPierX + pedPierX) / 2;
      addBox(cwGroup, midSpan, wallH, 0.24, cx, wallH / 2, wallZ, matPrimary);
      addBox(cwGroup, midSpan + 0.04, 0.06, 0.3, cx, wallH + 0.03, wallZ, matMetal);
      // Stylish wood/metal top grille inset
      addBox(cwGroup, midSpan * 0.72, 0.32, 0.08, cx, wallH - 0.28, wallZ + 0.09, matWood);
    }

    // Far left short return wall
    const outerL = -plotW / 2;
    const leftSpan = leftPierX - 0.23 - outerL;
    if (leftSpan > 0.3) {
      addBox(cwGroup, leftSpan, wallH, 0.24, outerL + leftSpan / 2, wallH / 2, wallZ, matPrimary);
      addBox(cwGroup, leftSpan + 0.04, 0.06, 0.3, outerL + leftSpan / 2, wallH + 0.03, wallZ, matMetal);
    }

    // Far right wing wall beyond pedestrian gate
    const outerR = plotW / 2;
    const rightSpan = outerR - (pedPierX + 0.23);
    if (rightSpan > 0.3) {
      addBox(cwGroup, rightSpan, wallH, 0.24, pedPierX + 0.23 + rightSpan / 2, wallH / 2, wallZ, matPrimary);
      addBox(cwGroup, rightSpan + 0.04, 0.06, 0.3, pedPierX + 0.23 + rightSpan / 2, wallH + 0.03, wallZ, matMetal);
    }

    // Contemporary Horizontal Wood + Steel Sliding Gate
    const openOffset = m.gateOpen * (gateW * 0.78);
    const gateX = gateCenterX - openOffset;
    const gateH = wallH + 0.14;
    addBox(cwGroup, gateW, 0.07, 0.08, gateX, 0.12, wallZ, matMetal);
    addBox(cwGroup, gateW, 0.07, 0.08, gateX, gateH, wallZ, matMetal);
    addBox(cwGroup, 0.08, gateH, 0.08, gateX - gateW / 2 + 0.04, gateH / 2 + 0.04, wallZ, matMetal);
    addBox(cwGroup, 0.08, gateH, 0.08, gateX + gateW / 2 - 0.04, gateH / 2 + 0.04, wallZ, matMetal);
    const slats = 7;
    for (let s = 0; s < slats; s++) {
      const sy = 0.24 + (s / (slats - 1)) * (gateH - 0.36);
      addBox(cwGroup, gateW - 0.12, 0.11, 0.045, gateX, sy, wallZ, matWood, { name: `GateSlat_${s}` });
    }

    // Pedestrian wicket gate
    const pedW = Math.min(1.05, Math.max(0.8, rightSpan * 0.2));
    if (pedPierX - (rightPierX + 0.23) > 1.2) {
      addBox(cwGroup, 0.02, 0.02, 0.02, pedPierX, 0, wallZ, matMetal);
    }

    // Low side return boundary walls framing the plot gracefully
    const sideWallLen = setbackZ + D * 0.45;
    addBox(cwGroup, 0.22, wallH * 0.88, sideWallLen, outerL + 0.11, wallH * 0.44, wallZ - sideWallLen / 2, matPrimary);
    addBox(cwGroup, 0.22, wallH * 0.88, sideWallLen, outerR - 0.11, wallH * 0.44, wallZ - sideWallLen / 2, matPrimary);

    root.add(cwGroup);
  }

  // ==========================================================
  // 9. SCULPTURAL TROPICAL LANDSCAPING (never blocks the hero facade!)
  // ==========================================================
  if (m.planters) {
    const landGroup = new THREE.Group();
    landGroup.name = 'Landscaping';

    // Courtyard planter beds hugging plinth edges
    buildPlanterBox(
      landGroup,
      Math.max(1.8, rightBayW * 0.44),
      0.38,
      0.72,
      W * 0.36,
      0.02,
      frontZ + 0.56,
      matPlinth,
      matSoil,
      matLeafDark,
      matLeafLight
    );

    // Areca palm clumps framing left and right corners of villa
    const palmR = buildArecaClump(matLeafDark, matStem, 1.05);
    palmR.position.set(W / 2 + 1.15, 0, frontZ + 0.9);
    landGroup.add(palmR);

    const palmL = buildArecaClump(matLeafLight, matStem, 0.95);
    palmL.position.set(-W / 2 - 1.1, 0, frontZ + 0.4);
    landGroup.add(palmL);

    // Sculptural courtyard accent tree framed outside left edge so front elevation stays unobstructed
    const heroTree = buildSculpturalTree(matStem, matLeafDark, matLeafLight, 1.08);
    heroTree.position.set(-W / 2 - 2.9, 0, frontZ - 0.8);
    landGroup.add(heroTree);

    // Smaller balancing side garden tree behind right edge
    const sideTree = buildSculpturalTree(matStem, matLeafDark, matLeafLight, 0.9);
    sideTree.position.set(W / 2 + 3.2, 0, -D * 0.2);
    landGroup.add(sideTree);

    // Low ornamental grass strip right inside compound wall
    buildPlanterBox(
      landGroup,
      Math.max(2.0, W * 0.26),
      0.24,
      0.58,
      W * 0.38,
      0.02,
      frontZ + setbackZ - 0.72,
      matCurb,
      matSoil,
      matLeafDark,
      matLeafLight
    );

    root.add(landGroup);
  }

  return {
    root,
    emissiveRefs: {
      matInteriorWarm,
      matSoffitLight,
      matStepLed,
    },
    nightLightAnchors,
    bounds: {
      width: W,
      depth: D,
      height: plinthH + F * fH + slabT + paraH + (m.roofPergola ? 2.5 : 0.4),
      centerY: (plinthH + F * fH) * 0.52,
    },
  };
}
