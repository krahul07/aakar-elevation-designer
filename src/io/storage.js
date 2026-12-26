const STORAGE_KEY = 'aakar_studio_saved_designs_v1';
const AUTOSAVE_KEY = 'aakar_studio_autosave_v1';

export function loadSavedDesigns() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedDesigns(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export function saveDesignSlot(name, state, thumbnailDataUrl = '') {
  const list = loadSavedDesigns();
  const entry = {
    id: `design_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim() || state.meta?.name || 'Untitled Villa',
    updatedAt: new Date().toISOString(),
    floors: state.dimensions.floors,
    width: state.dimensions.width,
    styleTag: state.meta?.styleTag || 'Custom Elevation',
    thumbnail: thumbnailDataUrl,
    state,
  };
  list.unshift(entry);
  // Keep latest 20 slots so localStorage stays well under quota
  const trimmed = list.slice(0, 20);
  const ok = persistSavedDesigns(trimmed);
  return { ok, entry, list: trimmed };
}

export function deleteDesignSlot(id) {
  const list = loadSavedDesigns().filter((item) => item.id !== id);
  persistSavedDesigns(list);
  return list;
}

export function saveAutosave(state) {
  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function loadAutosave() {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
