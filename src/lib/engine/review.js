import { getCumulativeKanaForStage, getAllKana } from '../data/index.js';

const DAY_MS = 24 * 60 * 60 * 1000;

// Days a card in each Leitner box can rest before it is due again
const REVIEW_INTERVAL_DAYS = { 1: 1, 2: 1, 3: 3, 4: 7, 5: 14 };

/**
 * Extra selection weight for a card that hasn't been seen in a while.
 * 1 for a card just practiced, 3 when it falls due, at most 7.
 */
export function reviewBoost(card, now = Date.now()) {
  if (!card.lastPracticed) return 1;

  // recallBox is the saved box; card.box starts lower at the beginning of a session
  const interval = REVIEW_INTERVAL_DAYS[card.recallBox || card.box || 1] ?? 1;
  const overdue = Math.max(0, now - card.lastPracticed) / (interval * DAY_MS);
  return 1 + 2 * Math.min(overdue, 3);
}

/**
 * The kana with the lowest accuracy, worst first
 * @returns {Array<{kana: string, romaji: string[], accuracy: number, seen: number, wrong: number}>}
 */
export function getWeakKana(stats, limit = 10) {
  const list = [];
  for (const item of getAllKana()) {
    const s = stats[item.kana];
    if (s && s.totalSeen >= 2 && s.totalCorrect < s.totalSeen) {
      list.push({
        ...item,
        accuracy: Math.round((s.totalCorrect / s.totalSeen) * 100),
        seen: s.totalSeen,
        wrong: s.totalWrong || 0,
      });
    }
  }
  return list.sort((a, b) => a.accuracy - b.accuracy || b.wrong - a.wrong).slice(0, limit);
}

/**
 * Kana the learner has met: every stage up to the current one, plus anything practiced
 */
export function getUnlockedKana(stats, stageId) {
  const unlocked = new Set(getCumulativeKanaForStage(stageId).map(k => k.kana));
  return getAllKana().filter(k => unlocked.has(k.kana) || stats[k.kana]?.totalSeen > 0);
}
