import { reviewBoost } from './review.js';

// Share of picks reserved for the current stage's unmastered kana in guided mode.
// The rest is review of everything else.
export const FOCUS_SHARE = 0.6;

const BOX_MULTIPLIERS = {
  1: 3.0,
  2: 2.0,
  3: 1.0,
  4: 0.5,
  5: 0.2,
};

/**
 * Decrement cooldowns for all cards in place or return updated copies
 */
export function tickCooldowns(cards) {
  return cards.map(c => ({
    ...c,
    cooldown: Math.max(0, (c.cooldown || 0) - 1),
  }));
}

/**
 * Pick one item with probability proportional to weightOf(item)
 */
function pickWeighted(items, weightOf) {
  const weights = items.map(weightOf);
  let roll = Math.random() * weights.reduce((sum, w) => sum + w, 0);
  for (let i = 0; i < items.length; i++) {
    if (roll < weights[i]) return items[i];
    roll -= weights[i];
  }
  return items[items.length - 1];
}

/**
 * Cards still far from the 3-correct streak (new or just missed) come up more often
 */
function focusWeight(card) {
  return Math.max(1, 3 - (card.consecutiveCorrect || 0));
}

/**
 * Adaptive weighted selection: micro-Leitner box weighting, cooldowns, and
 * extra weight for cards that are due after a break
 */
function selectByWeight(cards, lastShownKana) {
  const lastShownSet = new Set(lastShownKana);

  // Filter candidates: cooldown == 0 and not in lastShown
  let candidates = cards.filter(c => (c.cooldown || 0) === 0 && !lastShownSet.has(c.kana));

  // If pool is small and filtering left no candidates:
  if (candidates.length === 0) {
    // Relax lastShown filter, only require not being the immediately previous one
    const immediateLast = lastShownKana[lastShownKana.length - 1];
    candidates = cards.filter(c => c.kana !== immediateLast);
  }

  // If still empty (e.g. pool has 1-2 cards):
  if (candidates.length === 0) {
    candidates = [...cards];
  }

  const now = Date.now();
  return pickWeighted(candidates, card => {
    const boxMultiplier = BOX_MULTIPLIERS[card.box || 1] ?? 1.0;
    return Math.max(0.1, (card.weight || 1) * boxMultiplier) * reviewBoost(card, now);
  });
}

/**
 * Select the next card to practice.
 *
 * When focus kana are given, FOCUS_SHARE of the picks go to them regardless of
 * how large the review pool is. Box cooldowns apply to review cards only.
 *
 * @param {Array} cards - All active practice cards
 * @param {string[]} lastShownKana - Array of last 2-3 shown kana
 * @param {string|null} forcedKana - Optional kana to force next (e.g. confusable drill partner)
 * @param {Set<string>|null} focusKana - Unmastered kana of the current stage
 * @returns {object} Selected card
 */
export function selectNextCard(cards, lastShownKana = [], forcedKana = null, focusKana = null) {
  if (!cards || cards.length === 0) return null;
  if (cards.length === 1) return cards[0];

  // A forced kana (from a confusable pair drill) takes priority
  if (forcedKana) {
    const forcedCard = cards.find(c => c.kana === forcedKana);
    if (forcedCard) return forcedCard;
  }

  const focus = focusKana ? cards.filter(c => focusKana.has(c.kana)) : [];
  if (focus.length === 0) return selectByWeight(cards, lastShownKana);

  // Avoid the last two shown if there are enough focus cards, else just the last one
  const blocked = new Set(lastShownKana.slice(focus.length >= 3 ? -2 : -1));
  const eligibleFocus = focus.filter(c => !blocked.has(c.kana));

  const immediateLast = lastShownKana[lastShownKana.length - 1];
  const review = cards.filter(c => !focusKana.has(c.kana) && c.kana !== immediateLast);

  if (eligibleFocus.length > 0 && (review.length === 0 || Math.random() < FOCUS_SHARE)) {
    return pickWeighted(eligibleFocus, focusWeight);
  }

  return selectByWeight(review.length > 0 ? review : cards, lastShownKana);
}
