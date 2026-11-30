import { stages } from '../data/stages.js';
import { getKanaForStage } from '../data/index.js';
import { getInitialCard, mergeWithHistory } from './scoring.js';

/**
 * Whether a card currently satisfies a stage's unlock criteria
 */
export function meetsCriteria(card, criteria) {
  const { minSeen, consecutiveCorrect, maxAvgTime } = criteria;
  const seenOk = (card.totalSeen || 0) >= minSeen;
  const streakOk = (card.consecutiveCorrect || 0) >= consecutiveCorrect;
  const timeOk = (card.avgResponseTime || 0) <= maxAvgTime || (card.totalCorrect || 0) >= 5;
  return seenOk && streakOk && timeOk;
}

/**
 * Mastery is kept once earned, even if the card is missed later
 */
export function isCardMastered(card, criteria) {
  return Boolean(card.mastered) || meetsCriteria(card, criteria);
}

/**
 * Kana of the given stage that still need to be mastered
 * @returns {Set<string>}
 */
export function getFocusKana(cards, stageId) {
  const stage = stages.find(s => s.id === stageId);
  if (!stage) return new Set();

  const stageChars = new Set(getKanaForStage(stageId).map(k => k.kana));
  return new Set(
    cards
      .filter(c => stageChars.has(c.kana) && !isCardMastered(c, stage.unlockCriteria))
      .map(c => c.kana)
  );
}

/**
 * How far each kana of a stage is towards mastery, for display
 * @param {object} records - Cards or saved stats keyed by kana
 * @returns {Array<{kana: string, mastered: boolean, fill: number}>} fill is 0 to 1
 */
export function getStageSegments(records, stageId) {
  const stage = stages.find(s => s.id === stageId);
  if (!stage) return [];

  const needed = stage.unlockCriteria.consecutiveCorrect;
  return getKanaForStage(stageId).map(({ kana }) => {
    const record = records[kana] || {};
    const mastered = isCardMastered(record, stage.unlockCriteria);
    // A full streak that is still too slow stops short of a full segment
    const fill = mastered ? 1 : Math.min(record.consecutiveCorrect || 0, needed - 0.5) / needed;
    return { kana, mastered, fill };
  });
}

/**
 * Check if the active cards corresponding to the current stage have fulfilled unlock criteria.
 * @param {Array} cards - All active cards in the practice pool
 * @param {number} currentStageId
 * @returns {{ unlocked: boolean, nextStageId: number|null, progress: number, details: Array }}
 */
export function checkStageUnlock(cards, currentStageId) {
  const currentStage = stages.find(s => s.id === currentStageId);
  if (!currentStage) {
    return { unlocked: false, nextStageId: null, progress: 1, details: [] };
  }

  // null on the final stage, where progress still counts but nothing unlocks
  const nextStageId = stages.find(s => s.id === currentStageId + 1)?.id ?? null;

  // Get the kana that belong specifically to this current stage
  const stageKanaObjs = getKanaForStage(currentStageId);
  const stageKanaChars = new Set(stageKanaObjs.map(k => k.kana));

  const relevantCards = cards.filter(c => stageKanaChars.has(c.kana));
  if (relevantCards.length === 0) {
    return { unlocked: false, nextStageId, progress: 0, details: [] };
  }

  const { minSeen, consecutiveCorrect } = currentStage.unlockCriteria;

  let masteredCount = 0;
  const details = [];

  for (const card of relevantCards) {
    const isMastered = isCardMastered(card, currentStage.unlockCriteria);
    if (isMastered) masteredCount++;

    details.push({
      kana: card.kana,
      seen: card.totalSeen || 0,
      minSeen,
      streak: card.consecutiveCorrect || 0,
      minStreak: consecutiveCorrect,
      avgTime: card.avgResponseTime || 0,
      isMastered,
    });
  }

  const progress = masteredCount / relevantCards.length;
  const unlocked = progress >= 1 && nextStageId !== null;

  return {
    unlocked,
    nextStageId: unlocked ? nextStageId : null,
    progress,
    details,
  };
}

/**
 * Unlock next stage: returns new array of cards with next stage cards added
 * @param {Array} currentCards
 * @param {number} nextStageId
 * @param {object} historyStats - Persistent historical stats mapping kana to stats
 * @returns {Array} Updated cards array
 */
export function addStageCards(currentCards, nextStageId, historyStats = {}) {
  const nextChars = getKanaForStage(nextStageId);
  const existingKana = new Set(currentCards.map(c => c.kana));

  const newCards = nextChars
    .filter(k => !existingKana.has(k.kana))
    .map(k => {
      const history = historyStats[k.kana];
      // Keep accuracy history, but a new stage starts with no streak or mastery
      return mergeWithHistory(
        getInitialCard(k),
        history && { ...history, consecutiveCorrect: 0, mastered: false }
      );
    });

  return [...currentCards, ...newCards];
}
