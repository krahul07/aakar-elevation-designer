import { createIcons, icons } from 'lucide';
import {
  STYLE_PRESETS,
  getElevationMetrics,
} from '../core/designState.js';
import {
  MATERIAL_CATALOG,
  MATERIAL_SLOTS,
  getMaterialsByCategory,
} from '../materials/materialLibrary.js';
import { AI_SUGGESTION_PROMPTS } from '../ai/promptEngine.js';
import { formatLength, formatArea } from '../core/units.js';

const TABS = [
  { id: 'layout', label: 'Layout', icon: 'layout-grid' },
  { id: 'balcony', label: 'Balcony', icon: 'layers' },
  { id: 'openings', label: 'Openings', icon: 'door-open' },
  { id: 'details', label: 'Details', icon: 'columns-3' },
  { id: 'materials', label: 'Finish', icon: 'palette' },
  { id: 'ai', label: 'AI', icon: 'sparkles' },
];

const CAMERA_VIEWS = [
  { id: 'perspective', label: '3D', icon: 'box' },
  { id: 'front', label: 'Front', icon: 'square' },
  { id: 'side', label: 'Side', icon: 'panel-right' },
  { id: 'aerial', label: 'Top', icon: 'compass' },
];

const MOODS = [
  { id: 'morning', label: 'Morning', icon: 'sunrise' },
  { id: 'daylight', label: 'Day', icon: 'sun' },
  { id: 'golden', label: 'Golden', icon: 'sunset' },
  { id: 'evening', label: 'Dusk', icon: 'moon' },
];

export class UIController {
  constructor(appEl, callbacks) {
    this.appEl = appEl;
    this.cb = callbacks;
    this.activeTab = 'layout';
    this.activeMaterialSlot = 'primaryWall';
    this.inspectorOpen = true;
    this.sheetSnap = 'half'; // 'peek' | 'half' | 'full' on mobile
    this.modalOpen = false;
    this.lastPromptFeedback = null;
    this.aiLog = [];
    this.savedDesigns = [];
    this.currentView = 'perspective';
    this.state = null;

    this._buildShell();
    this._bindShellEvents();
    this._setupMobileSheetDrag();
  }

  _buildShell() {
    this.appEl.innerHTML = `
      <div class="viewport" id="viewport"></div>

      <header class="top-bar">
        <div class="brand-pill">
          <div class="brand-mark" aria-hidden="true">
            <i data-lucide="home" style="width:15px;height:15px;"></i>
          </div>
          <div class="brand-text">
            <h1 class="brand-title">Aakar Studio</h1>
            <span class="brand-sub" id="brand-sub">Modern Minimalist Indian Villa</span>
          </div>
        </div>

        <nav class="camera-bar" aria-label="Camera views" id="camera-bar">
          ${CAMERA_VIEWS.map(
            (v) => `
            <button type="button" class="pill-btn ${v.id === 'perspective' ? 'is-active' : ''}" data-camera="${v.id}" id="cam-${v.id}" title="${v.label} view" aria-label="${v.label} camera view">
              <i data-lucide="${v.icon}"></i>
              <span class="cam-label">${v.label}</span>
            </button>`
          ).join('')}
        </nav>

        <div class="top-actions">
          <div class="icon-group">
            <button type="button" class="icon-btn" id="btn-undo" title="Undo (Ctrl+Z)" aria-label="Undo">
              <i data-lucide="undo-2"></i>
            </button>
            <button type="button" class="icon-btn" id="btn-redo" title="Redo (Ctrl+Y)" aria-label="Redo">
              <i data-lucide="redo-2"></i>
            </button>
            <button type="button" class="icon-btn" id="btn-dims" title="Toggle dimensions" aria-label="Toggle dimensions">
              <i data-lucide="ruler"></i>
            </button>
          </div>
          <button type="button" class="cta-btn accent save-trigger-btn" id="btn-open-export" aria-label="Save and export design">
            <i data-lucide="download"></i>
            <span class="hide-xs">Save</span>
          </button>
          <button type="button" class="icon-btn" id="btn-toggle-inspector" style="background:var(--surface-glass);backdrop-filter:var(--blur-glass);border:1px solid var(--border-subtle);box-shadow:var(--shadow-pill);" title="Toggle design panel" aria-label="Toggle design panel">
            <i data-lucide="sliders-horizontal"></i>
          </button>
        </div>
      </header>

      <div class="mood-strip" role="group" aria-label="Lighting mood" id="mood-strip">
        ${MOODS.map(
          (m) => `
          <button type="button" class="pill-btn ${m.id === 'daylight' ? 'is-active' : ''}" data-mood="${m.id}" id="mood-${m.id}" title="${m.label} lighting" aria-label="${m.label} lighting">
            <i data-lucide="${m.icon}"></i>
            <span class="mood-btn-label">${m.label}</span>
          </button>`
        ).join('')}
      </div>

      <div class="specs-badge" id="specs-badge" aria-live="polite"></div>

      <div class="ai-dock" id="ai-dock">
        <div id="prompt-feedback-slot"></div>
        <form class="prompt-box" id="dock-prompt-form" autocomplete="off">
          <span class="prompt-icon"><i data-lucide="sparkles" style="width:17px;height:17px;"></i></span>
          <input
            type="text"
            class="prompt-input"
            id="dock-prompt-input"
            placeholder="Describe changes… e.g. 3-floor Kerala villa, brass trim, evening lights"
            aria-label="AI elevation design prompt"
          />
          <button type="submit" class="prompt-submit" id="dock-prompt-submit" aria-label="Apply AI design prompt">
            <i data-lucide="arrow-up" style="width:16px;height:16px;"></i>
          </button>
        </form>
      </div>

      <aside class="inspector sheet-half" id="inspector" aria-label="Design Inspector">
        <div class="sheet-handle-bar" id="sheet-handle-bar" title="Tap or drag to resize panel">
          <div class="sheet-handle"></div>
        </div>
        <div class="inspector-tabs scroll-area" role="tablist" id="inspector-tabs">
          ${TABS.map(
            (t) => `
            <button type="button" role="tab" class="tab-btn ${t.id === this.activeTab ? 'is-active' : ''}" data-tab="${t.id}" id="tab-${t.id}" aria-selected="${t.id === this.activeTab}">
              <i data-lucide="${t.icon}"></i>
              <span>${t.label}</span>
            </button>`
          ).join('')}
        </div>
        <div class="inspector-body scroll-area" id="inspector-body"></div>
      </aside>

      <div class="modal-backdrop" id="export-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div class="modal-card">
          <div class="modal-head">
            <h2 class="modal-title" id="modal-title">Save &amp; Export Elevation</h2>
            <button type="button" class="icon-btn" id="btn-close-modal" aria-label="Close modal">
              <i data-lucide="x"></i>
            </button>
          </div>
          <div class="modal-body scroll-area" id="modal-body"></div>
        </div>
      </div>

      <div class="toast-container" id="toast-container" aria-live="polite"></div>
    `;

    this.viewportEl = this.appEl.querySelector('#viewport');
    this.inspectorEl = this.appEl.querySelector('#inspector');
    this.inspectorBodyEl = this.appEl.querySelector('#inspector-body');
    this.specsBadgeEl = this.appEl.querySelector('#specs-badge');
    this.brandSubEl = this.appEl.querySelector('#brand-sub');
    this.modalEl = this.appEl.querySelector('#export-modal');
    this.modalBodyEl = this.appEl.querySelector('#modal-body');
    this.toastContainerEl = this.appEl.querySelector('#toast-container');
    this.dockFeedbackEl = this.appEl.querySelector('#prompt-feedback-slot');

    this._syncInspectorLayoutClass();
    this._refreshIcons();
  }

  _refreshIcons() {
    createIcons({ icons, root: this.appEl });
  }

  _syncInspectorLayoutClass() {
    if (this.inspectorOpen) {
      this.appEl.classList.add('inspector-open');
      this.inspectorEl.classList.remove('is-collapsed');
    } else {
      this.appEl.classList.remove('inspector-open');
      this.inspectorEl.classList.add('is-collapsed');
    }
  }

  _bindShellEvents() {
    // Camera buttons
    this.appEl.querySelector('#camera-bar').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-camera]');
      if (!btn) return;
      this.setActiveCamera(btn.dataset.camera);
      this.cb.onCameraView(btn.dataset.camera);
    });

    // Mood strip
    this.appEl.querySelector('#mood-strip').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-mood]');
      if (!btn) return;
      this.cb.onPatch({ environment: { lightingMood: btn.dataset.mood } }, true);
    });

    // Undo / Redo / Dimensions / Save / Inspector Toggle
    this.appEl.querySelector('#btn-undo').addEventListener('click', () => this.cb.onUndo());
    this.appEl.querySelector('#btn-redo').addEventListener('click', () => this.cb.onRedo());
    this.appEl.querySelector('#btn-dims').addEventListener('click', () => {
      this.cb.onPatch({ environment: { showDimensions: !this.state.environment.showDimensions } }, false);
    });
    this.appEl.querySelector('#btn-toggle-inspector').addEventListener('click', () => {
      this.inspectorOpen = !this.inspectorOpen;
      this._syncInspectorLayoutClass();
      if (this.inspectorOpen && window.innerWidth <= 640 && this.sheetSnap === 'peek') {
        this._setSheetSnap('half');
      }
    });
    this.appEl.querySelector('#btn-open-export').addEventListener('click', () => this.openExportModal());
    this.appEl.querySelector('#btn-close-modal').addEventListener('click', () => this.closeExportModal());
    this.modalEl.addEventListener('click', (e) => {
      if (e.target === this.modalEl) this.closeExportModal();
    });

    // Tabs
    this.appEl.querySelector('#inspector-tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tab]');
      if (!btn) return;
      this.activeTab = btn.dataset.tab;
      this.appEl.querySelectorAll('#inspector-tabs .tab-btn').forEach((el) => {
        const active = el.dataset.tab === this.activeTab;
        el.classList.toggle('is-active', active);
        el.setAttribute('aria-selected', String(active));
      });
      if (window.innerWidth <= 640 && this.sheetSnap === 'peek') {
        this._setSheetSnap('half');
      }
      this._renderTabContent();
    });

    // Desktop AI prompt dock
    this.appEl.querySelector('#dock-prompt-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = this.appEl.querySelector('#dock-prompt-input');
      const val = input.value.trim();
      if (!val) return;
      this.cb.onPrompt(val);
      input.value = '';
    });

    // Delegated Inspector interactions
    this.inspectorBodyEl.addEventListener('click', (e) => this._handleInspectorClick(e));
    this.inspectorBodyEl.addEventListener('input', (e) => this._handleInspectorRange(e, false));
    this.inspectorBodyEl.addEventListener('change', (e) => this._handleInspectorRange(e, true));
    this.inspectorBodyEl.addEventListener('submit', (e) => {
      if (e.target.id === 'tab-prompt-form') {
        e.preventDefault();
        const ta = e.target.querySelector('#tab-prompt-input');
        const val = ta?.value.trim();
        if (!val) return;
        this.cb.onPrompt(val);
        ta.value = '';
      }
    });

    // Modal delegated events
    this.modalBodyEl.addEventListener('click', (e) => this._handleModalClick(e));
    this.modalBodyEl.addEventListener('change', (e) => {
      if (e.target.id === 'import-json-input' && e.target.files?.[0]) {
        this.cb.onImportJSON(e.target.files[0]);
        e.target.value = '';
      }
    });
  }

  _setupMobileSheetDrag() {
    const handle = this.appEl.querySelector('#sheet-handle-bar');
    let startY = 0;
    let moved = false;

    handle.addEventListener('pointerdown', (e) => {
      if (window.innerWidth > 640) return;
      startY = e.clientY;
      moved = false;
      handle.setPointerCapture(e.pointerId);
    });

    handle.addEventListener('pointermove', (e) => {
      if (!startY) return;
      if (Math.abs(e.clientY - startY) > 16) moved = true;
    });

    handle.addEventListener('pointerup', (e) => {
      if (!startY) return;
      const dy = e.clientY - startY;
      startY = 0;
      if (!moved || Math.abs(dy) < 28) {
        const next = this.sheetSnap === 'peek' ? 'half' : this.sheetSnap === 'half' ? 'full' : 'peek';
        this._setSheetSnap(next);
      } else if (dy < -40) {
        this._setSheetSnap(this.sheetSnap === 'peek' ? 'half' : 'full');
      } else if (dy > 40) {
        this._setSheetSnap(this.sheetSnap === 'full' ? 'half' : 'peek');
      }
    });
  }

  _setSheetSnap(snap) {
    this.sheetSnap = snap;
    this.inspectorEl.classList.remove('sheet-peek', 'sheet-half', 'sheet-full');
    this.inspectorEl.classList.add(`sheet-${snap}`);
  }

  setActiveCamera(viewId) {
    this.currentView = viewId;
    this.appEl.querySelectorAll('#camera-bar .pill-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.camera === viewId);
    });
  }

  setHistoryFlags(canUndo, canRedo) {
    this.appEl.querySelector('#btn-undo').disabled = !canUndo;
    this.appEl.querySelector('#btn-redo').disabled = !canRedo;
  }

  showToast(message) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    this.toastContainerEl.innerHTML = '';
    this.toastContainerEl.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.remove();
    }, 2800);
  }

  recordPromptResult(promptText, result) {
    this.lastPromptFeedback = result;
    if (result.ok) {
      this.aiLog.unshift({
        prompt: promptText,
        summary: result.message,
        changes: result.changes.slice(0, 6),
      });
      this.aiLog = this.aiLog.slice(0, 8);
    }

    if (this.lastPromptFeedback) {
      const chips = (this.lastPromptFeedback.changes || [])
        .slice(0, 5)
        .map((c) => `<span class="change-pill">${c}</span>`)
        .join('');
      this.dockFeedbackEl.innerHTML = `
        <div class="prompt-feedback">
          <span>${this.lastPromptFeedback.message}</span>
          ${chips}
          <button type="button" class="icon-btn" id="dismiss-feedback" style="width:20px;height:20px;margin-left:auto;" aria-label="Dismiss">×</button>
        </div>
      `;
      this.dockFeedbackEl.querySelector('#dismiss-feedback')?.addEventListener('click', () => {
        this.dockFeedbackEl.innerHTML = '';
      });
    }

    if (this.activeTab === 'ai') this._renderTabContent();
  }

  update(state, savedDesigns = null) {
    this.state = state;
    if (savedDesigns !== null) this.savedDesigns = savedDesigns;

    const unit = state.meta.unit;
    const metrics = getElevationMetrics(state);
    this.brandSubEl.textContent = state.meta.name || state.meta.styleTag;

    this.specsBadgeEl.innerHTML = `
      <strong>${state.dimensions.floors}F</strong>
      <span class="specs-dot"></span>
      <span>W <strong>${formatLength(state.dimensions.width, unit)}</strong></span>
      <span class="specs-dot"></span>
      <span>H <strong>${formatLength(metrics.totalHeight, unit)}</strong></span>
      <span class="specs-dot"></span>
      <span>${formatArea(metrics.builtUpArea, unit)}</span>
    `;

    // Sync mood pills
    this.appEl.querySelectorAll('#mood-strip .pill-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.mood === state.environment.lightingMood);
    });

    // Sync dims toggle
    this.appEl.querySelector('#btn-dims').classList.toggle('is-active', Boolean(state.environment.showDimensions));

    this._renderTabContent();
    if (this.modalOpen) this._renderModalContent();
  }

  _sliderHTML(path, label, value, min, max, step, displayStr) {
    return `
      <div class="control-row">
        <div class="control-label">
          <span>${label}</span>
          <span class="control-value" data-val-for="${path}">${displayStr}</span>
        </div>
        <input
          type="range"
          class="studio-slider"
          data-path="${path}"
          min="${min}"
          max="${max}"
          step="${step}"
          value="${value}"
          aria-label="${label}"
        />
      </div>
    `;
  }

  _toggleHTML(path, label, isOn) {
    return `
      <button type="button" class="toggle-row" data-toggle="${path}" aria-pressed="${Boolean(isOn)}">
        <span class="toggle-label">${label}</span>
        <span class="switch ${isOn ? 'is-on' : ''}"></span>
      </button>
    `;
  }

  _chipsHTML(path, current, options, cols = 2) {
    return `
      <div class="option-grid ${cols === 3 ? 'cols-3' : ''}">
        ${options
          .map(
            (opt) => `
            <button type="button" class="chip-btn ${opt.id === current ? 'is-active' : ''}" data-set="${path}" data-value="${opt.id}">
              ${opt.label}
            </button>`
          )
          .join('')}
      </div>
    `;
  }

  _renderTabContent() {
    if (!this.state) return;
    const s = this.state;
    const u = s.meta.unit;
    let html = '';

    if (this.activeTab === 'layout') {
      html = `
        <div class="section-group">
          <div class="section-header">
            <span class="section-title">Dimensions &amp; Floors</span>
            <div class="segmented" style="width:94px;">
              <button type="button" class="seg-btn ${u === 'm' ? 'is-active' : ''}" data-set="meta.unit" data-value="m">m</button>
              <button type="button" class="seg-btn ${u === 'ft' ? 'is-active' : ''}" data-set="meta.unit" data-value="ft">ft</button>
            </div>
          </div>

          <div class="control-row">
            <div class="control-label">
              <span>Number of Floors</span>
              <span class="control-value">G + ${s.dimensions.floors - 1}</span>
            </div>
            <div class="segmented">
              ${[1, 2, 3, 4]
                .map(
                  (n) => `<button type="button" class="seg-btn ${s.dimensions.floors === n ? 'is-active' : ''}" data-set-num="dimensions.floors" data-value="${n}">${n}F</button>`
                )
                .join('')}
            </div>
          </div>

          ${this._sliderHTML('dimensions.width', 'Facade Width', s.dimensions.width, 8, 20, 0.2, formatLength(s.dimensions.width, u))}
          ${this._sliderHTML('dimensions.depth', 'Building Depth', s.dimensions.depth, 6.5, 15, 0.2, formatLength(s.dimensions.depth, u))}
          ${this._sliderHTML('dimensions.floorHeight', 'Floor Height', s.dimensions.floorHeight, 2.8, 4.4, 0.05, formatLength(s.dimensions.floorHeight, u))}
          ${this._sliderHTML('dimensions.plinthHeight', 'Plinth Elevation', s.dimensions.plinthHeight, 0.3, 1.4, 0.05, formatLength(s.dimensions.plinthHeight, u))}
          ${this._sliderHTML('dimensions.cantileverOffset', 'Upper Cantilever', s.dimensions.cantileverOffset, 0, 1.8, 0.05, formatLength(s.dimensions.cantileverOffset, u))}
          ${this._sliderHTML('dimensions.parapetHeight', 'Parapet Height', s.dimensions.parapetHeight, 0.5, 1.45, 0.05, formatLength(s.dimensions.parapetHeight, u))}
        </div>

        <div class="section-group">
          <span class="section-title">Site &amp; Massing</span>
          ${this._toggleHTML('massing.staggeredUpper', 'Staggered Upper Volume', s.massing.staggeredUpper)}
          ${this._toggleHTML('massing.parkingBay', 'Covered Porch / Parking Bay', s.massing.parkingBay)}
          ${this._toggleHTML('massing.compoundWall', 'Compound Wall & Gate', s.massing.compoundWall)}
          ${s.massing.compoundWall ? this._sliderHTML('massing.gateOpen', 'Sliding Gate Opening', s.massing.gateOpen, 0, 1, 0.05, `${Math.round(s.massing.gateOpen * 100)}%`) : ''}
          ${this._toggleHTML('massing.roofPergola', 'Rooftop Timber Pergola', s.massing.roofPergola)}
          ${this._toggleHTML('massing.stairHeadroom', 'Terrace Stair Headroom', s.massing.stairHeadroom)}
          ${this._toggleHTML('massing.planters', 'Planters & Tropical Greenery', s.massing.planters)}
          ${this._toggleHTML('environment.showGrid', 'Show Reference Grid', s.environment.showGrid)}
        </div>

        <div class="section-group">
          <span class="section-title">Architectural Style Presets</span>
          <div class="preset-list">
            ${Object.entries(STYLE_PRESETS)
              .map(
                ([key, p]) => `
                <button type="button" class="preset-card" data-preset="${key}">
                  <strong>${p.label}</strong>
                  <span>${p.subtitle}</span>
                </button>`
              )
              .join('')}
          </div>
        </div>
      `;
    } else if (this.activeTab === 'balcony') {
      html = `
        <div class="section-group">
          <span class="section-title">Upper Floor Balconies</span>
          ${this._toggleHTML('balconies.enabled', 'Enable Balconies', s.balconies.enabled)}
          ${
            s.dimensions.floors < 2
              ? '<div class="empty-note">Switch to 2+ floors in Layout to view upper balconies.</div>'
              : ''
          }
          <div class="control-row">
            <span class="control-label">Balcony Composition</span>
            ${this._chipsHTML('balconies.style', s.balconies.style, [
              { id: 'cantilevered', label: 'Cantilevered' },
              { id: 'full', label: 'Full Width' },
              { id: 'split', label: 'Split Dual' },
              { id: 'recessed', label: 'Recessed Loggia' },
              { id: 'corner', label: 'Corner Wrap' },
            ])}
          </div>
          ${this._sliderHTML('balconies.depth', 'Projection Depth', s.balconies.depth, 0.8, 2.6, 0.05, formatLength(s.balconies.depth, u))}
        </div>

        <div class="section-group">
          <span class="section-title">Railing &amp; Finishes</span>
          ${this._chipsHTML('balconies.railingStyle', s.balconies.railingStyle, [
            { id: 'glass', label: 'Laminated Glass' },
            { id: 'vertical_louvers', label: 'Wood Louvers' },
            { id: 'horizontal_bars', label: 'MS Steel Bars' },
            { id: 'jali', label: 'Jali Screen' },
            { id: 'solid_parapet', label: 'Solid Parapet' },
          ])}
          ${this._sliderHTML('balconies.railingHeight', 'Railing Height', s.balconies.railingHeight, 0.85, 1.3, 0.05, formatLength(s.balconies.railingHeight, u))}
          ${this._toggleHTML('balconies.woodSoffit', 'Wood Ceiling Soffit', s.balconies.woodSoffit)}
          ${this._toggleHTML('balconies.planterEdge', 'Planter Edge Trough', s.balconies.planterEdge)}
        </div>
      `;
    } else if (this.activeTab === 'openings') {
      html = `
        <div class="section-group">
          <span class="section-title">Windows &amp; Glazing</span>
          ${this._chipsHTML('windows.style', s.windows.style, [
            { id: 'floor_to_ceiling', label: 'Floor-to-Ceiling' },
            { id: 'sliding_wide', label: 'Wide Sliding' },
            { id: 'casement_grid', label: 'Casement Grid' },
            { id: 'tall_slits', label: 'Tall Slits' },
            { id: 'arched_modern', label: 'Arched Modern' },
          ])}
          <div class="control-row">
            <div class="control-label">
              <span>Main Windows per Floor</span>
              <span class="control-value">${s.windows.perFloor}</span>
            </div>
            <div class="segmented">
              ${[1, 2, 3, 4]
                .map(
                  (n) => `<button type="button" class="seg-btn ${s.windows.perFloor === n ? 'is-active' : ''}" data-set-num="windows.perFloor" data-value="${n}">${n}</button>`
                )
                .join('')}
            </div>
          </div>
          ${this._sliderHTML('windows.widthScale', 'Opening Width Scale', s.windows.widthScale, 0.65, 1.35, 0.05, `${Math.round(s.windows.widthScale * 100)}%`)}
          ${this._sliderHTML('windows.heightRatio', 'Window Height Ratio', s.windows.heightRatio, 0.45, 0.88, 0.02, `${Math.round(s.windows.heightRatio * 100)}%`)}
          ${this._sliderHTML('windows.recessDepth', 'Wall Reveal Recess', s.windows.recessDepth, 0.12, 0.45, 0.02, formatLength(s.windows.recessDepth, u))}
          ${this._toggleHTML('windows.mullions', 'Window Mullions', s.windows.mullions)}
          ${this._toggleHTML('windows.cornerGlass', 'Corner Wrap Window', s.windows.cornerGlass)}
        </div>

        <div class="section-group">
          <span class="section-title">Main Entrance Door</span>
          ${this._chipsHTML('doors.style', s.doors.style, [
            { id: 'pivot_teak', label: 'Pivot Teak' },
            { id: 'double_panel', label: 'Double Panel' },
            { id: 'modern_slats', label: 'Modern Slats' },
            { id: 'arched_timber', label: 'Arched Timber' },
            { id: 'glass_foyer', label: 'Glass Foyer' },
          ])}
          ${this._sliderHTML('doors.width', 'Door Width', s.doors.width, 1.1, 2.6, 0.05, formatLength(s.doors.width, u))}
          ${this._sliderHTML('doors.height', 'Door Height', s.doors.height, 2.1, Math.min(3.15, s.dimensions.floorHeight - 0.32), 0.05, formatLength(s.doors.height, u))}
          <div class="control-row">
            <span class="control-label">Handle Finish</span>
            <div class="segmented">
              ${[
                { id: 'brass', label: 'Brass' },
                { id: 'black', label: 'Black' },
                { id: 'steel', label: 'Steel' },
              ]
                .map(
                  (h) => `<button type="button" class="seg-btn ${s.doors.handleFinish === h.id ? 'is-active' : ''}" data-set="doors.handleFinish" data-value="${h.id}">${h.label}</button>`
                )
                .join('')}
            </div>
          </div>
          ${this._toggleHTML('doors.sidelight', 'Glass Sidelight', s.doors.sidelight)}
          ${this._toggleHTML('doors.portalFrame', 'Architectural Portal Frame', s.doors.portalFrame)}
        </div>
      `;
    } else if (this.activeTab === 'details') {
      html = `
        <div class="section-group">
          <span class="section-title">Structural Pillars</span>
          ${this._toggleHTML('pillars.enabled', 'Show Pillars', s.pillars.enabled)}
          ${this._sliderHTML('pillars.count', 'Pillar Count', s.pillars.count, 1, 6, 1, `${s.pillars.count}`)}
          ${this._chipsHTML('pillars.shape', s.pillars.shape, [
            { id: 'square', label: 'Square Clad' },
            { id: 'round', label: 'Round Column' },
            { id: 'twin_slim', label: 'Twin Slim Steel' },
            { id: 'tapered', label: 'Tapered Modern' },
          ])}
          <div class="control-row">
            <span class="control-label">Column Height Mode</span>
            <div class="segmented">
              ${[
                { id: 'single', label: '1 Floor' },
                { id: 'double', label: 'Double' },
                { id: 'full', label: 'Full' },
              ]
                .map(
                  (h) => `<button type="button" class="seg-btn ${s.pillars.heightMode === h.id ? 'is-active' : ''}" data-set="pillars.heightMode" data-value="${h.id}">${h.label}</button>`
                )
                .join('')}
            </div>
          </div>
          ${this._sliderHTML('pillars.width', 'Pillar Thickness', s.pillars.width, 0.22, 0.68, 0.02, formatLength(s.pillars.width, u))}
          ${this._toggleHTML('pillars.basePlinth', 'Stone Base Pedestal', s.pillars.basePlinth)}
        </div>

        <div class="section-group">
          <span class="section-title">Chajjas &amp; Sunshades</span>
          ${this._toggleHTML('chajjas.enabled', 'Show Window Chajjas', s.chajjas.enabled)}
          ${this._chipsHTML('chajjas.style', s.chajjas.style, [
            { id: 'framed_box', label: 'Framed L-Box' },
            { id: 'flat', label: 'Flat Cantilever' },
            { id: 'slatted_pergola', label: 'Slatted Louver' },
            { id: 'tapered', label: 'Tapered Modern' },
          ])}
          ${this._sliderHTML('chajjas.depth', 'Chajja Projection', s.chajjas.depth, 0.35, 1.55, 0.05, formatLength(s.chajjas.depth, u))}
          ${this._sliderHTML('chajjas.thickness', 'Slab Thickness', s.chajjas.thickness, 0.08, 0.28, 0.02, formatLength(s.chajjas.thickness, u))}
          ${this._sliderHTML('chajjas.roofOverhang', 'Roofline Overhang', s.chajjas.roofOverhang, 0.25, 1.65, 0.05, formatLength(s.chajjas.roofOverhang, u))}
          ${this._toggleHTML('chajjas.wrapSides', 'Framed Side Cheeks', s.chajjas.wrapSides)}
        </div>

        <div class="section-group">
          <span class="section-title">Indian Facade Accents</span>
          ${this._toggleHTML('massing.sideFins', 'Vertical Timber Louver Fins', s.massing.sideFins)}
          ${this._toggleHTML('massing.jaliScreen', 'Perforated Jali Screen', s.massing.jaliScreen)}
          ${
            s.massing.jaliScreen
              ? `<div class="segmented">
                  ${['left', 'center', 'right']
                    .map(
                      (pos) => `<button type="button" class="seg-btn ${s.massing.jaliPosition === pos ? 'is-active' : ''}" data-set="massing.jaliPosition" data-value="${pos}">${pos[0].toUpperCase() + pos.slice(1)}</button>`
                    )
                    .join('')}
                </div>`
              : ''
          }
          ${this._toggleHTML('massing.wallGrooves', 'Horizontal Reveal Grooves', s.massing.wallGrooves)}
          ${this._toggleHTML('massing.exteriorLighting', 'Architectural LED Fixtures', s.massing.exteriorLighting)}
          ${this._sliderHTML('environment.sunAzimuth', 'Sun Angle', s.environment.sunAzimuth, -80, 80, 2, `${s.environment.sunAzimuth}°`)}
        </div>
      `;
    } else if (this.activeTab === 'materials') {
      const slotDef = MATERIAL_SLOTS.find((x) => x.key === this.activeMaterialSlot) || MATERIAL_SLOTS[0];
      const compatible = getMaterialsByCategory(slotDef.categories);
      const currentMatId = s.materials[slotDef.key];

      html = `
        <div class="section-group">
          <span class="section-title">1. Select Surface</span>
          <div class="slot-pills">
            ${MATERIAL_SLOTS.map((slot) => {
              const matDef = MATERIAL_CATALOG[s.materials[slot.key]];
              return `
                <button type="button" class="slot-item ${slot.key === this.activeMaterialSlot ? 'is-active' : ''}" data-mat-slot="${slot.key}">
                  <span class="slot-item-left">
                    <span class="swatch-dot" style="background:${matDef?.swatch || '#ccc'}"></span>
                    <span>
                      <span class="slot-name" style="display:block;">${slot.label}</span>
                      <span class="slot-mat">${matDef?.name || 'Custom'}</span>
                    </span>
                  </span>
                  <i data-lucide="chevron-right" style="width:14px;height:14px;color:var(--ink-tertiary);"></i>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <div class="section-group">
          <span class="section-title">2. Choose ${slotDef.label}</span>
          <div class="swatch-grid">
            ${compatible
              .map(
                (m) => `
                <button type="button" class="mat-card ${m.id === currentMatId ? 'is-active' : ''}" data-set="materials.${slotDef.key}" data-value="${m.id}">
                  <span class="mat-chip" style="background:${m.swatch}"></span>
                  <span class="mat-meta">
                    <strong>${m.name}</strong>
                    <small>${m.category}</small>
                  </span>
                </button>`
              )
              .join('')}
          </div>
        </div>
      `;
    } else if (this.activeTab === 'ai') {
      html = `
        <div class="section-group">
          <span class="section-title">AI Elevation Designer</span>
          <form id="tab-prompt-form" style="display:flex;flex-direction:column;gap:8px;">
            <textarea
              class="ai-textarea"
              id="tab-prompt-input"
              placeholder="Describe your dream facade — style, floors, stone/wood/paint, balconies, pillars, chajjas, lighting mood..."
            ></textarea>
            <button type="submit" class="cta-btn accent" id="tab-prompt-submit" style="width:100%;">
              <i data-lucide="sparkles"></i>
              <span>Apply Design Prompt</span>
            </button>
          </form>
        </div>

        <div class="section-group">
          <span class="section-title">Quick Prompt Ideas</span>
          <div class="prompt-chips">
            ${AI_SUGGESTION_PROMPTS.map(
              (p) => `<button type="button" class="prompt-chip" data-quick-prompt="${p.replace(/"/g, '&quot;')}">${p}</button>`
            ).join('')}
          </div>
        </div>

        ${
          this.aiLog.length
            ? `<div class="section-group">
                <span class="section-title">Recent Changes</span>
                ${this.aiLog
                  .map(
                    (entry) => `
                    <div class="ai-log-item">
                      <div class="ai-log-prompt">“${entry.prompt}”</div>
                      <div class="ai-log-summary">${entry.summary}</div>
                    </div>`
                  )
                  .join('')}
              </div>`
            : ''
        }
      `;
    }

    this.inspectorBodyEl.innerHTML = html;
    this._refreshIcons();
  }

  _handleInspectorClick(e) {
    const toggleBtn = e.target.closest('[data-toggle]');
    if (toggleBtn) {
      const path = toggleBtn.dataset.toggle;
      const cur = this._getPath(this.state, path);
      this.cb.onPatch(this._buildPatch(path, !cur), true);
      return;
    }

    const setBtn = e.target.closest('[data-set]');
    if (setBtn) {
      this.cb.onPatch(this._buildPatch(setBtn.dataset.set, setBtn.dataset.value), true);
      return;
    }

    const setNumBtn = e.target.closest('[data-set-num]');
    if (setNumBtn) {
      this.cb.onPatch(this._buildPatch(setNumBtn.dataset.setNum, Number(setNumBtn.dataset.value)), true);
      return;
    }

    const presetBtn = e.target.closest('[data-preset]');
    if (presetBtn) {
      this.cb.onPreset(presetBtn.dataset.preset);
      return;
    }

    const matSlotBtn = e.target.closest('[data-mat-slot]');
    if (matSlotBtn) {
      this.activeMaterialSlot = matSlotBtn.dataset.matSlot;
      this._renderTabContent();
      return;
    }

    const qpBtn = e.target.closest('[data-quick-prompt]');
    if (qpBtn) {
      this.cb.onPrompt(qpBtn.dataset.quickPrompt);
      return;
    }
  }

  _handleInspectorRange(e, commitHistory) {
    const input = e.target.closest('input[type="range"][data-path]');
    if (!input) return;
    const path = input.dataset.path;
    const val = Number(input.value);
    const valLabel = this.inspectorBodyEl.querySelector(`[data-val-for="${path}"]`);
    if (valLabel) {
      const u = this.state.meta.unit;
      if (path === 'massing.gateOpen' || path.endsWith('Scale') || path.endsWith('Ratio')) {
        valLabel.textContent = `${Math.round(val * 100)}%`;
      } else if (path === 'pillars.count') {
        valLabel.textContent = `${val}`;
      } else if (path === 'environment.sunAzimuth') {
        valLabel.textContent = `${val}°`;
      } else {
        valLabel.textContent = formatLength(val, u);
      }
    }
    this.cb.onPatch(this._buildPatch(path, val), commitHistory, true);
  }

  openExportModal() {
    this.modalOpen = true;
    this.modalEl.classList.add('is-open');
    this._renderModalContent();
  }

  closeExportModal() {
    this.modalOpen = false;
    this.modalEl.classList.remove('is-open');
  }

  _renderModalContent() {
    const saved = this.savedDesigns || [];
    this.modalBodyEl.innerHTML = `
      <div class="section-group">
        <span class="section-title">Save Snapshot to Device</span>
        <div class="save-row">
          <input type="text" class="text-input" id="save-name-input" value="${(this.state?.meta?.name || '').replace(/"/g, '&quot;')}" placeholder="Design name (e.g. Indiranagar Villa v2)" />
          <button type="button" class="cta-btn accent" id="btn-save-slot">
            <i data-lucide="bookmark-plus"></i>
            <span>Save</span>
          </button>
        </div>
      </div>

      <div class="section-group">
        <span class="section-title">Export Deliverables</span>
        <div class="export-grid">
          <button type="button" class="export-card" data-export="png">
            <strong><i data-lucide="image" style="width:15px;height:15px;color:var(--accent);"></i> PNG Render Sheet</strong>
            <span>High-res snapshot with specs &amp; palette footer</span>
          </button>
          <button type="button" class="export-card" data-export="glb">
            <strong><i data-lucide="box" style="width:15px;height:15px;color:var(--accent);"></i> 3D Model (.GLB)</strong>
            <span>Open in Blender, Rhino, or iOS Quick Look</span>
          </button>
          <button type="button" class="export-card" data-export="obj">
            <strong><i data-lucide="layers" style="width:15px;height:15px;color:var(--accent);"></i> 3D Mesh (.OBJ)</strong>
            <span>Standard CAD &amp; SketchUp import format</span>
          </button>
          <button type="button" class="export-card" data-export="spec">
            <strong><i data-lucide="file-text" style="width:15px;height:15px;color:var(--accent);"></i> Printable Spec Sheet</strong>
            <span>HTML sheet with dimensions &amp; materials</span>
          </button>
          <button type="button" class="export-card" data-export="json">
            <strong><i data-lucide="code-2" style="width:15px;height:15px;color:var(--accent);"></i> JSON Blueprint</strong>
            <span>Save editable parameters for later reload</span>
          </button>
          <label class="export-card" style="cursor:pointer;">
            <strong><i data-lucide="upload" style="width:15px;height:15px;color:var(--accent);"></i> Import Blueprint</strong>
            <span>Load a previously exported .json design</span>
            <input type="file" id="import-json-input" accept="application/json,.json" hidden />
          </label>
        </div>
      </div>

      <div class="section-group">
        <span class="section-title">Saved Designs (${saved.length})</span>
        ${
          saved.length
            ? `<div class="saved-list">
                ${saved
                  .map(
                    (item) => `
                    <div class="saved-item">
                      ${
                        item.thumbnail
                          ? `<img src="${item.thumbnail}" alt="${item.name}" class="saved-thumb" />`
                          : `<div class="saved-thumb"></div>`
                      }
                      <div class="saved-info">
                        <strong>${item.name}</strong>
                        <small>${item.floors}F · ${item.width}m · ${new Date(item.updatedAt).toLocaleDateString()}</small>
                      </div>
                      <div class="saved-actions">
                        <button type="button" class="cta-btn secondary" style="height:30px;padding:0 10px;font-size:11px;" data-load-id="${item.id}">Load</button>
                        <button type="button" class="icon-btn" style="width:30px;height:30px;" data-delete-id="${item.id}" aria-label="Delete ${item.name}">
                          <i data-lucide="trash-2"></i>
                        </button>
                      </div>
                    </div>`
                  )
                  .join('')}
              </div>`
            : `<div class="empty-note">No saved designs yet. Save your current elevation above to keep snapshots on this device.</div>`
        }
      </div>
    `;
    this._refreshIcons();
  }

  _handleModalClick(e) {
    if (e.target.closest('#btn-save-slot')) {
      const nameInput = this.modalBodyEl.querySelector('#save-name-input');
      this.cb.onSaveSlot(nameInput?.value || this.state.meta.name);
      return;
    }

    const expBtn = e.target.closest('[data-export]');
    if (expBtn) {
      this.cb.onExport(expBtn.dataset.export);
      return;
    }

    const loadBtn = e.target.closest('[data-load-id]');
    if (loadBtn) {
      this.cb.onLoadSlot(loadBtn.dataset.loadId);
      return;
    }

    const delBtn = e.target.closest('[data-delete-id]');
    if (delBtn) {
      this.cb.onDeleteSlot(delBtn.dataset.deleteId);
    }
  }

  _buildPatch(path, value) {
    const parts = path.split('.');
    const root = {};
    let cur = root;
    for (let i = 0; i < parts.length - 1; i++) {
      cur[parts[i]] = {};
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = value;
    return root;
  }

  _getPath(obj, path) {
    return path.split('.').reduce((acc, k) => (acc ? acc[k] : undefined), obj);
  }
}
