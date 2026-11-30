import { getAllKana, getConfusablePartners } from '../data/index.js';

export const CHOICE_COUNT = 6;

function shuffle(list) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * The answer plus distractors in the same script: look-alikes first, then other
 * kana from the pool. Anything else that could be read as the prompt is left out.
 * @param {object} answer - Kana card being asked for
 * @param {Array} pool - Kana the learner has met
 * @returns {Array<{kana: string, romaji: string[]}>}
 */
export function getChoices(answer, pool) {
  const prompt = answer.romaji[0];
  const everyKana = getAllKana();
  const { script } = everyKana.find(k => k.kana === answer.kana);
  const usable = list => list.filter(k =>
    k.kana !== answer.kana && k.script === script && !k.romaji.includes(prompt)
  );

  const inPool = new Set(pool.map(k => k.kana));
  const known = usable(everyKana.filter(k => inPool.has(k.kana)));
  const lookAlikes = new Set(getConfusablePartners(answer.kana));

  const ordered = [
    ...shuffle(known.filter(k => lookAlikes.has(k.kana))),
    ...shuffle(known.filter(k => !lookAlikes.has(k.kana))),
    // Early on the pool is too small, so borrow the next kana from the chart
    ...usable(everyKana.filter(k => !inPool.has(k.kana))),
  ];

  const answerChoice = everyKana.find(k => k.kana === answer.kana);
  return shuffle([answerChoice, ...ordered.slice(0, CHOICE_COUNT - 1)]);
}
