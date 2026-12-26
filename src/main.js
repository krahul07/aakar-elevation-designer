import './styles/tokens.css';
import './styles/layout.css';
import './styles/components.css';

import {
  DEFAULT_DESIGN_STATE,
  STYLE_PRESETS,
  DesignHistory,
  deepMerge,
  cloneState,
} from './core/designState.js';
import { SceneManager } from './scene/sceneManager.js';
import { DimensionOverlay } from './scene/dimensionOverlay.js';
import { applyDesignPrompt } from './ai/promptEngine.js';
import {
  loadSavedDesigns,
  saveDesignSlot,
  deleteDesignSlot,
  saveAutosave,
  loadAutosave,
} from './io/storage.js';
import {
  exportPNG,
  exportJSON,
  importJSONFile,
  exportGLB,
  exportOBJ,
  exportSpecSheetHTML,
} from './io/exporter.js';
import { UIController } from './ui/uiController.js';

function bootstrap() {
  const appEl = document.getElementById('app');

  // Restore last autosaved state if valid, otherwise default modern minimalist Indian villa
  const autosaved = loadAutosave();
  const initialState =
    autosaved && autosaved.dimensions && autosaved.materials
      ? deepMerge(DEFAULT_DESIGN_STATE, autosaved)
      : cloneState(DEFAULT_DESIGN_STATE);

  const history = new DesignHistory(initialState);
  let savedDesigns = loadSavedDesigns();
  let sceneManager = null;
  let dimOverlay = null;
  let rebuildTimer = null;

  const ui = new UIController(appEl, {
    onPatch: (patch, recordHistory = true, isLiveRange = false) => {
      const next = deepMerge(history.present, patch);
      history.push(next, recordHistory);
      saveAutosave(history.present);

      // Fast path when only lighting / sun / dimensions overlay changed
      const keys = Object.keys(patch);
      if (keys.length === 1 && keys[0] === 'environment') {
        const env = history.present.environment;
        sceneManager.applyLighting(env.lightingMood, env.sunAzimuth);
        sceneManager.gridHelper.visible = Boolean(env.showGrid);
        dimOverlay.setEnabled(Boolean(env.showDimensions));
        ui.setHistoryFlags(history.canUndo, history.canRedo);
        if (!isLiveRange) ui.update(history.present, savedDesigns);
        return;
      }

      if (isLiveRange) {
        // Coalesce live slider drag rebuilds for smooth 60fps on iPhone/iPad
        clearTimeout(rebuildTimer);
        rebuildTimer = setTimeout(() => {
          sceneManager.rebuild(history.present);
        }, 32);
      } else {
        sceneManager.rebuild(history.present);
        ui.update(history.present, savedDesigns);
      }
      ui.setHistoryFlags(history.canUndo, history.canRedo);
      dimOverlay.setEnabled(Boolean(history.present.environment.showDimensions));
    },

    onPreset: (presetKey) => {
      const preset = STYLE_PRESETS[presetKey];
      if (!preset) return;
      const base = cloneState(DEFAULT_DESIGN_STATE);
      const next = deepMerge(base, preset.patch);
      history.push(next, true);
      saveAutosave(next);
      sceneManager.rebuild(next);
      sceneManager.setCameraView('perspective');
      ui.setActiveCamera('perspective');
      ui.setHistoryFlags(history.canUndo, history.canRedo);
      ui.update(next, savedDesigns);
      ui.showToast(`Loaded ${preset.label}`);
    },

    onPrompt: (promptText) => {
      const res = applyDesignPrompt(promptText, history.present);
      if (res.ok) {
        history.push(res.nextState, true);
        saveAutosave(res.nextState);
        sceneManager.rebuild(res.nextState);
        dimOverlay.setEnabled(Boolean(res.nextState.environment.showDimensions));
        if (res.recommendedView) {
          sceneManager.setCameraView(res.recommendedView);
          ui.setActiveCamera(res.recommendedView);
        }
        ui.setHistoryFlags(history.canUndo, history.canRedo);
        ui.update(res.nextState, savedDesigns);
      }
      ui.recordPromptResult(promptText, res);
    },

    onCameraView: (viewId) => {
      sceneManager.setCameraView(viewId);
    },

    onUndo: () => {
      const prev = history.undo();
      if (!prev) return;
      saveAutosave(prev);
      sceneManager.rebuild(prev);
      dimOverlay.setEnabled(Boolean(prev.environment.showDimensions));
      ui.setHistoryFlags(history.canUndo, history.canRedo);
      ui.update(prev, savedDesigns);
      ui.showToast('Undid last change');
    },

    onRedo: () => {
      const next = history.redo();
      if (!next) return;
      saveAutosave(next);
      sceneManager.rebuild(next);
      dimOverlay.setEnabled(Boolean(next.environment.showDimensions));
      ui.setHistoryFlags(history.canUndo, history.canRedo);
      ui.update(next, savedDesigns);
      ui.showToast('Redid change');
    },

    onSaveSlot: (name) => {
      const nextState = deepMerge(history.present, { meta: { name: name || history.present.meta.name } });
      history.push(nextState, false);
      const thumb = sceneManager.captureThumbnail();
      const { ok, list } = saveDesignSlot(nextState.meta.name, nextState, thumb);
      savedDesigns = list;
      ui.update(nextState, savedDesigns);
      ui.showToast(ok ? `Saved “${nextState.meta.name}”` : 'Storage full — remove old snapshots');
    },

    onLoadSlot: (id) => {
      const match = savedDesigns.find((item) => item.id === id);
      if (!match) return;
      const merged = deepMerge(DEFAULT_DESIGN_STATE, match.state);
      history.push(merged, true);
      saveAutosave(merged);
      sceneManager.rebuild(merged);
      sceneManager.setCameraView('perspective');
      dimOverlay.setEnabled(Boolean(merged.environment.showDimensions));
      ui.setHistoryFlags(history.canUndo, history.canRedo);
      ui.update(merged, savedDesigns);
      ui.closeExportModal();
      ui.showToast(`Loaded “${match.name}”`);
    },

    onDeleteSlot: (id) => {
      savedDesigns = deleteDesignSlot(id);
      ui.update(history.present, savedDesigns);
      ui.showToast('Deleted saved snapshot');
    },

    onExport: async (format) => {
      try {
        if (format === 'png') {
          const fname = await exportPNG(sceneManager, history.present, { includeSpecBar: true });
          ui.showToast(`Exported ${fname}`);
        } else if (format === 'json') {
          const fname = exportJSON(history.present);
          ui.showToast(`Exported ${fname}`);
        } else if (format === 'glb') {
          const fname = await exportGLB(sceneManager.villaRoot, history.present.meta.name);
          ui.showToast(`Exported 3D model ${fname}`);
        } else if (format === 'obj') {
          const fname = exportOBJ(sceneManager.villaRoot, history.present.meta.name);
          ui.showToast(`Exported 3D mesh ${fname}`);
        } else if (format === 'spec') {
          const fname = exportSpecSheetHTML(sceneManager, history.present);
          ui.showToast(`Exported ${fname}`);
        }
      } catch (err) {
        console.error(err);
        ui.showToast(`Export failed: ${err.message}`);
      }
    },

    onImportJSON: async (file) => {
      try {
        const imported = await importJSONFile(file);
        const merged = deepMerge(DEFAULT_DESIGN_STATE, imported);
        history.push(merged, true);
        saveAutosave(merged);
        sceneManager.rebuild(merged);
        dimOverlay.setEnabled(Boolean(merged.environment.showDimensions));
        ui.setHistoryFlags(history.canUndo, history.canRedo);
        ui.update(merged, savedDesigns);
        ui.closeExportModal();
        ui.showToast(`Imported “${merged.meta.name}”`);
      } catch (err) {
        ui.showToast(err.message || 'Invalid JSON blueprint');
      }
    },
  });

  // Mount Three.js scene & SVG architectural dimension overlay
  dimOverlay = new DimensionOverlay(ui.viewportEl);
  sceneManager = new SceneManager(ui.viewportEl, () => {
    if (sceneManager) {
      dimOverlay.update(sceneManager.camera, history.present);
    }
  });

  sceneManager.rebuild(history.present);
  sceneManager.setCameraView('perspective', true);
  dimOverlay.setEnabled(Boolean(history.present.environment.showDimensions));

  ui.setHistoryFlags(history.canUndo, history.canRedo);
  ui.update(history.present, savedDesigns);

  // Keyboard shortcuts for desktop/iPad external keyboards
  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) ui.cb.onRedo();
      else ui.cb.onUndo();
    } else if (e.key === '1') {
      ui.setActiveCamera('perspective');
      sceneManager.setCameraView('perspective');
    } else if (e.key === '2') {
      ui.setActiveCamera('front');
      sceneManager.setCameraView('front');
    } else if (e.key === '3') {
      ui.setActiveCamera('side');
      sceneManager.setCameraView('side');
    } else if (e.key === '4') {
      ui.setActiveCamera('aerial');
      sceneManager.setCameraView('aerial');
    }
  });
}

bootstrap();
