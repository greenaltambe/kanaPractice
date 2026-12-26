import { writable } from 'svelte/store';
import { loadFromStorage, saveToStorage, STORAGE_KEYS } from '../utils/storage.js';

export const DAILY_GOAL = 20;

// Local calendar day, so the streak turns over at midnight where the learner is
export function dayKey(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(n => String(n).padStart(2, '0'))
    .join('-');
}

/**
 * Days in a row with at least one right answer. Today only counts once practiced,
 * but an empty today doesn't break the run yet.
 */
export function getDayStreak(days, now = new Date()) {
  const date = new Date(now);
  if (!days[dayKey(date)]) date.setDate(date.getDate() - 1);
  let streak = 0;
  while (days[dayKey(date)]) {
    streak++;
    date.setDate(date.getDate() - 1);
  }
  return streak;
}

function createActivityStore() {
  // { 'YYYY-MM-DD': right answers that day }
  const { subscribe, set, update } = writable(loadFromStorage(STORAGE_KEYS.ACTIVITY, {}));

  return {
    subscribe,
    record: () => update(days => {
      const today = dayKey();
      const next = { ...days, [today]: (days[today] || 0) + 1 };
      saveToStorage(STORAGE_KEYS.ACTIVITY, next);
      return next;
    }),
    reset: () => {
      saveToStorage(STORAGE_KEYS.ACTIVITY, {});
      set({});
    },
  };
}

export const activityStore = createActivityStore();
