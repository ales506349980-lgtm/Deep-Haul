import { createInitialSaveState, SAVE_STORAGE_KEY } from './data';
import { SaveState } from './types';

export function loadSaveState(): SaveState {
  const fallback = createInitialSaveState();
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    return {
      ...fallback,
      ...parsed,
      upgrades: {
        ...fallback.upgrades,
        ...(parsed.upgrades || {}),
      },
      crates: {
        ...fallback.crates,
        ...(parsed.crates || {}),
      },
      relics: {
        ...(parsed.relics || {}),
      },
      unlockedBiomes: Array.isArray(parsed.unlockedBiomes) && parsed.unlockedBiomes.length > 0
        ? parsed.unlockedBiomes
        : fallback.unlockedBiomes,
      discoveredCodex: Array.isArray(parsed.discoveredCodex) ? parsed.discoveredCodex : [],
      settings: {
        ...fallback.settings,
        ...(parsed.settings || {}),
      },
    };
  } catch {
    return fallback;
  }
}

export function persistSaveState(state: SaveState): void {
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota or private browsing guard
  }
}

export function clearSaveState(): SaveState {
  const fresh = createInitialSaveState();
  persistSaveState(fresh);
  return fresh;
}
