import { GameState } from '../types/game';

const SAVE_KEY_PREFIX = 'rajneeti_mh_save_';
const AUTOSAVE_KEY = 'rajneeti_mh_autosave';

export interface SaveSlotSummary {
  slotId: string;
  label: string;
  savedAt: string;
  partyShortName: string;
  phase: string;
  electionMode: string;
}

export function saveGameToSlot(slotId: string, label: string, state: GameState): void {
  try {
    const playerParty = state.parties.find((p) => p.id === state.playerPartyId);
    const payload = {
      slotId,
      label,
      savedAt: new Date().toISOString(),
      partyShortName: playerParty?.shortName || 'Party',
      phase: state.phase,
      electionMode: state.electionMode,
      state,
    };
    localStorage.setItem(`${SAVE_KEY_PREFIX}${slotId}`, JSON.stringify(payload));
  } catch (e) {
    console.warn('Failed to save game:', e);
  }
}

export function autoSaveGame(state: GameState): void {
  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function loadAutoSavedGame(): GameState | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as GameState;
  } catch {
    return null;
  }
}

export function loadGameFromSlot(slotId: string): GameState | null {
  try {
    const raw = localStorage.getItem(`${SAVE_KEY_PREFIX}${slotId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed.state as GameState;
  } catch {
    return null;
  }
}

export function listSaveSlots(): SaveSlotSummary[] {
  const slots: SaveSlotSummary[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(SAVE_KEY_PREFIX)) {
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        slots.push({
          slotId: parsed.slotId,
          label: parsed.label,
          savedAt: parsed.savedAt,
          partyShortName: parsed.partyShortName,
          phase: parsed.phase,
          electionMode: parsed.electionMode,
        });
      }
    }
  } catch {
    // ignore
  }
  return slots.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

export function deleteSaveSlot(slotId: string): void {
  try {
    localStorage.removeItem(`${SAVE_KEY_PREFIX}${slotId}`);
  } catch {
    // ignore
  }
}
