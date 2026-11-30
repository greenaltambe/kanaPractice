import { getAllKana } from '../data/index.js';
import { words } from '../data/words.js';

const kanaByText = new Map(getAllKana().map(k => [k.kana, k]));
const isSmallTsu = token => token === 'っ' || token === 'ッ';
const LONG_MARK = 'ー';

/**
 * Split a word into kana, taking two-character combinations such as きょ as one
 * @returns {string[]|null} null if the word contains an unknown character
 */
export function tokenizeWord(word) {
  const tokens = [];
  for (let i = 0; i < word.length;) {
    const pair = word.slice(i, i + 2);
    const token = pair.length === 2 && kanaByText.has(pair) ? pair : word[i];
    if (!kanaByText.has(token) && !isSmallTsu(token) && token !== LONG_MARK) return null;
    tokens.push(token);
    i += token.length;
  }
  return tokens;
}

// Small っ doubles the consonant that follows: こ "ko" -> "kko", ち "chi" -> "tchi" or "cchi"
function doubled(romaji) {
  return romaji.startsWith('ch') ? [`t${romaji}`, `c${romaji}`] : [romaji[0] + romaji];
}

/**
 * Every accepted romaji spelling of a word, most standard first
 */
export function getWordSpellings(word) {
  let spellings = [''];
  let double = false;

  for (const token of tokenizeWord(word) ?? []) {
    if (isSmallTsu(token)) {
      double = true;
      continue;
    }
    spellings = spellings.flatMap(start => {
      let endings;
      if (token === LONG_MARK) {
        // Repeat the vowel, or type the mark itself as "-". A long o is also often written "ou".
        const vowel = start.at(-1);
        endings = vowel === 'o' ? [vowel, 'u', '-'] : [vowel, '-'];
      } else {
        endings = kanaByText.get(token).romaji;
        if (double) endings = endings.flatMap(doubled);
      }
      return endings.map(end => start + end);
    });
    double = false;
  }
  return spellings;
}

/**
 * Words spelled only with the given kana, shaped like practice cards
 * @param {Array<{kana: string}>} knownKana
 */
export function getReadableWords(knownKana) {
  const known = new Set(knownKana.map(k => k.kana));
  const result = [];
  for (const [word, meaning] of words) {
    const tokens = tokenizeWord(word);
    if (tokens.every(t => known.has(t) || isSmallTsu(t) || t === LONG_MARK)) {
      result.push({ kana: word, romaji: getWordSpellings(word), meaning, length: tokens.length });
    }
  }
  return result;
}

/**
 * A reminder about the marks that change how a word is read
 */
export function getWordHint(word) {
  const hints = [];
  if (/[っッ]/.test(word)) hints.push('Small っ doubles the next consonant.');
  if (word.includes(LONG_MARK)) hints.push('ー makes the vowel long, so type it twice.');
  return hints.join(' ');
}
