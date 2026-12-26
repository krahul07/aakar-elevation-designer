import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MaterialLibrary } from '../materials/materialLibrary.js';
import { buildVilla } from './villaBuilder.js';

const LIGHTING_MOODS = {
  morning: {
    zenith: '#6d9ed1',
    horizon: '#f7e5d0',
    ground: '#c7bcae',
    fog: '#ebdccc',
    sunColor: '#fff1db',
    sunIntensity: 2.3,
    sunElev: 24,
    sunAzimuthOffset: -28,
    hemiSky: '#a8c8f0',
    hemiGround: '#8b7b66',
    hemiIntensity: 0.9,
    exposure: 1.06,
    interiorEmissive: 0.14,
    soffitEmissive: 0.35,
    pointIntensity: 0.0,
    envIntensity: 0.72,
  },
  daylight: {
    zenith: '#5b8ec9',
    horizon: '#e4eef7',
    ground: '#bfc8be',
    fog: '#e2ebf3',
    sunColor: '#fffaf0',
    sunIntensity: 2.75,
    sunElev: 44,
    sunAzimuthOffset: 0,
    hemiSky: '#b7d4f2',
    hemiGround: '#847e6c',
    hemiIntensity: 0.95,
    exposure: 1.02,
    interiorEmissive: 0.08,
    soffitEmissive: 0.22,
    pointIntensity: 0.0,
    envIntensity: 0.8,
  },
  golden: {
    zenith: '#3e5e8c',
    horizon: '#f4b078',
    ground: '#7e6352',
    fog: '#e8b38c',
    sunColor: '#ffba73',
    sunIntensity: 2.55,
    sunElev: 16,
    sunAzimuthOffset: 34,
    hemiSky: '#98a6c4',
    hemiGround: '#7a5942',
    hemiIntensity: 0.72,
    exposure: 1.05,
    interiorEmissive: 0.72,
    soffitEmissive: 1.85,
    pointIntensity: 3.4,
    envIntensity: 0.65,
  },
  evening: {
    zenith: '#141f35',
    horizon: '#354566',
    ground: '#1b2029',
    fog: '#26334c',
    sunColor: '#7a96c7',
    sunIntensity: 0.65,
    sunElev: 22,
    sunAzimuthOffset: -45,
    hemiSky: '#3b4f78',
    hemiGround: '#1e1c1a',
    hemiIntensity: 0.42,
    exposure: 1.15,
    interiorEmissive: 1.9,
    soffitEmissive: 3.6,
    pointIntensity: 7.5,
    envIntensity: 0.35,
  },
};

function createSkyDome() {
  const geo = new THREE.SphereGeometry(120, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#5b8ec9') },
      horizonColor: { value: new THREE.Color('#e4eef7') },
      bottomColor: { value: new THREE.Color('#bfc8be') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = h >= 0.0
          ? mix(horizonColor, topColor, pow(clamp(h, 0.0, 1.0), 0.52))
          : mix(horizonColor, bottomColor, clamp(-h * 3.0, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

export class SceneManager {
  constructor(container, onRenderTick = null) {
    this.container = container;
    this.onRenderTick = onRenderTick;
    this.materialLibrary = new MaterialLibrary();
    this.villaRoot = null;
    this.emissiveRefs = null;
    this.nightLights = [];
    this.bounds = { width: 12.6, depth: 9.8, height: 8.5, centerY: 4.0 };
    this.currentView = 'perspective';
    this.transition = null;
    this.activeState = null;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#e2ebf3', 36, 98);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.2, 240);
    this.camera.position.set(17.5, 9.2, 23.5);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.setAttribute('aria-label', 'Interactive 3D front elevation model');
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';

    container.appendChild(this.renderer.domElement);

    // Physical environment reflections for architectural glass & metals
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // Sky dome
    this.skyDome = createSkyDome();
    this.scene.add(this.skyDome);

    // Lighting rig
    this.hemiLight = new THREE.HemisphereLight('#b7d4f2', '#847e6c', 0.95);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fffaf0', 2.75);
    this.sunLight.position.set(16, 22, 18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 75;
    const sc = 22;
    this.sunLight.shadow.camera.left = -sc;
    this.sunLight.shadow.camera.right = sc;
    this.sunLight.shadow.camera.top = sc;
    this.sunLight.shadow.camera.bottom = -sc;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.032;
    this.scene.add(this.sunLight);

    // Subtle cool sky fill light from opposite side for architectural bevel clarity
    this.fillLight = new THREE.DirectionalLight('#bfd9f5', 0.55);
    this.fillLight.position.set(-18, 9, -14);
    this.scene.add(this.fillLight);

    // Subtle ground reference grid (toggleable)
    this.gridHelper = new THREE.GridHelper(60, 60, '#8d969b', '#b8bec2');
    this.gridHelper.position.y = 0.012;
    this.gridHelper.material.transparent = true;
    this.gridHelper.material.opacity = 0.35;
    this.gridHelper.visible = false;
    this.scene.add(this.gridHelper);

    // OrbitControls tuned for iPhone, iPad, mouse & trackpad
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.minDistance = 7.5;
    this.controls.maxDistance = 56;
    this.controls.maxPolarAngle = Math.PI * 0.488;
    this.controls.minPolarAngle = 0.14;
    this.controls.target.set(0, 4.0, 0.8);
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };

    // Cancel camera tween if user grabs the scene directly
    this.controls.addEventListener('start', () => {
      this.transition = null;
    });

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
    window.addEventListener('resize', this._onWindowResize);

    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this._loop);
  }

  _onWindowResize = () => this.handleResize();

  handleResize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    if (w < 1 || h < 1) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  rebuild(state) {
    this.activeState = state;

    // Dispose old villa geometry cleanly while reusing material cache
    if (this.villaRoot) {
      this.scene.remove(this.villaRoot);
      this.villaRoot.traverse((obj) => {
        if (obj.isMesh && obj.geometry) {
          obj.geometry.dispose();
        }
      });
      this.villaRoot = null;
    }

    // Clear previous warm point lights
    this.nightLights.forEach((l) => this.scene.remove(l));
    this.nightLights = [];

    const built = buildVilla(state, this.materialLibrary);
    this.villaRoot = built.root;
    this.emissiveRefs = built.emissiveRefs;
    this.bounds = built.bounds;
    this.scene.add(this.villaRoot);

    // Mount subtle warm architectural point lights for golden / evening renders
    built.nightLightAnchors.forEach(([x, y, z, dist]) => {
      const pt = new THREE.PointLight('#ffbf73', 0, dist * 2.8, 1.8);
      pt.position.set(x, y, z);
      this.scene.add(pt);
      this.nightLights.push(pt);
    });

    this.gridHelper.visible = Boolean(state.environment.showGrid);
    this.applyLighting(state.environment.lightingMood, state.environment.sunAzimuth);
  }

  applyLighting(moodName = 'daylight', sunAzimuth = 38) {
    const mood = LIGHTING_MOODS[moodName] || LIGHTING_MOODS.daylight;

    const u = this.skyDome.material.uniforms;
    u.topColor.value.set(mood.zenith);
    u.horizonColor.value.set(mood.horizon);
    u.bottomColor.value.set(mood.ground);

    this.scene.fog.color.set(mood.fog);
    this.hemiLight.color.set(mood.hemiSky);
    this.hemiLight.groundColor.set(mood.hemiGround);
    this.hemiLight.intensity = mood.hemiIntensity;

    this.sunLight.color.set(mood.sunColor);
    this.sunLight.intensity = mood.sunIntensity;

    const azRad = THREE.MathUtils.degToRad((sunAzimuth ?? 38) + mood.sunAzimuthOffset);
    const elRad = THREE.MathUtils.degToRad(mood.sunElev);
    const rad = 32;
    this.sunLight.position.set(
      Math.sin(azRad) * Math.cos(elRad) * rad,
      Math.sin(elRad) * rad,
      Math.cos(azRad) * Math.cos(elRad) * rad
    );

    this.renderer.toneMappingExposure = mood.exposure;
    this.scene.environmentIntensity = mood.envIntensity;

    if (this.emissiveRefs) {
      this.emissiveRefs.matInteriorWarm.emissiveIntensity = mood.interiorEmissive;
      this.emissiveRefs.matSoffitLight.emissiveIntensity = mood.soffitEmissive;
      this.emissiveRefs.matStepLed.emissiveIntensity = mood.soffitEmissive * 0.88;
    }

    this.nightLights.forEach((l) => {
      l.intensity = mood.pointIntensity;
    });
  }

  setCameraView(viewName = 'perspective', immediate = false) {
    this.currentView = viewName;
    const b = this.bounds;
    const aspect = this.camera.aspect || 1.5;
    const isPortrait = aspect < 0.85;
    const portraitBoost = isPortrait ? 1.88 : aspect < 1.15 ? 1.24 : 1.0;
    const span = Math.max(b.width * 1.18, b.height * 1.48);
    const dist = span * 1.42 * portraitBoost;
    const cy = isPortrait ? b.centerY - b.height * 0.22 : b.centerY;

    let pos;
    let target = new THREE.Vector3(0, cy, 0.8);

    if (viewName === 'front') {
      pos = new THREE.Vector3(0, cy + 0.35, dist * 1.08);
      target = new THREE.Vector3(0, cy + 0.15, 0);
    } else if (viewName === 'side') {
      pos = new THREE.Vector3(dist * 1.12, cy + 0.65, 2.2);
      target = new THREE.Vector3(0, cy + 0.1, 0.6);
    } else if (viewName === 'aerial') {
      pos = new THREE.Vector3(dist * 0.68, b.height * 1.85 + 6.5, dist * 0.86);
      target = new THREE.Vector3(0, cy * 0.72, 0.8);
    } else {
      // Hero 3/4 architectural perspective
      pos = new THREE.Vector3(dist * 0.62, Math.max(6.2, cy + 2.4), dist * 0.92);
      target = new THREE.Vector3(-0.35, cy, 0.9);
    }

    if (immediate) {
      this.camera.position.copy(pos);
      this.controls.target.copy(target);
      this.controls.update();
      this.transition = null;
      return;
    }

    this.transition = {
      startPos: this.camera.position.clone(),
      endPos: pos,
      startTarget: this.controls.target.clone(),
      endTarget: target,
      elapsed: 0,
      duration: 0.72,
    };
  }

  captureDataUrl(type = 'image/png', quality = 0.92) {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL(type, quality);
  }

  captureThumbnail() {
    this.renderer.render(this.scene, this.camera);
    const src = this.renderer.domElement;
    const tw = 320;
    const th = 200;
    const canvas = document.createElement('canvas');
    canvas.width = tw;
    canvas.height = th;
    const ctx = canvas.getContext('2d');
    const srcRatio = src.width / src.height;
    const dstRatio = tw / th;
    let sx = 0, sy = 0, sw = src.width, sh = src.height;
    if (srcRatio > dstRatio) {
      sw = src.height * dstRatio;
      sx = (src.width - sw) / 2;
    } else {
      sh = src.width / dstRatio;
      sy = (src.height - sh) / 2;
    }
    ctx.drawImage(src, sx, sy, sw, sh, 0, 0, tw, th);
    return canvas.toDataURL('image/jpeg', 0.78);
  }

  _loop = (now) => {
    this.rafId = requestAnimationFrame(this._loop);
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.transition) {
      this.transition.elapsed += dt;
      const t = Math.min(1, this.transition.elapsed / this.transition.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.transition.startPos, this.transition.endPos, ease);
      this.controls.target.lerpVectors(this.transition.startTarget, this.transition.endTarget, ease);
      if (t >= 1) this.transition = null;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    if (this.onRenderTick) this.onRenderTick();
  };

  dispose() {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    window.removeEventListener('resize', this._onWindowResize);
    this.controls.dispose();
    this.materialLibrary.dispose();
    this.envRT?.dispose();
    this.renderer.dispose();
  }
}
