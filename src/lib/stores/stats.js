import { writable } from 'svelte/store';
import { loadFromStorage, saveToStorage, STORAGE_KEYS } from '../utils/storage.js';

// The part of a card that persists between sessions
function toRecord(card) {
  return {
    box: card.box || 1,
    consecutiveCorrect: card.consecutiveCorrect || 0,
    mastered: Boolean(card.mastered),
    totalSeen: card.totalSeen || 0,
    totalCorrect: card.totalCorrect || 0,
    totalWrong: card.totalWrong || 0,
    avgResponseTime: card.avgResponseTime || 0,
    confusionMap: { ...(card.confusionMap || {}) },
    lastPracticed: card.lastPracticed || Date.now(),
  };
}

function createStatsStore(storageKey) {
  // Mapping of kana string -> { consecutiveCorrect, mastered, box, totalSeen, totalCorrect, totalWrong, avgResponseTime, confusionMap, lastPracticed }
  const initial = loadFromStorage(storageKey, {});
  const { subscribe, set, update } = writable(initial);

  return {
    subscribe,
    set: (val) => {
      saveToStorage(storageKey, val);
      set(val);
    },
    saveCardStats: (kana, card) => {
      update((current) => {
        const next = { ...current, [kana]: toRecord(card) };
        saveToStorage(storageKey, next);
        return next;
      });
    },
    /**
     * Clear stage progress (streak and mastery) so these kana can be re-learned.
     * Accuracy history is kept.
     */
    resetMastery: (kanaList) => {
      update((current) => {
        const next = { ...current };
        for (const kana of kanaList) {
          if (next[kana]) {
            next[kana] = { ...next[kana], consecutiveCorrect: 0, mastered: false };
          }
        }
        saveToStorage(storageKey, next);
        return next;
      });
    },
    resetStats: () => {
      saveToStorage(storageKey, {});
      set({});
    },
  };
}

export const statsStore = createStatsStore(STORAGE_KEYS.STATS);
// Kept apart so other kinds of practice don't change kana progress
export const wordStatsStore = createStatsStore(STORAGE_KEYS.WORD_STATS);
export const reverseStatsStore = createStatsStore(STORAGE_KEYS.REVERSE_STATS);
