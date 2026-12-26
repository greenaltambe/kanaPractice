import { getAllKana, getCumulativeKanaForStage, getKanaForStage, stages } from '../src/lib/data/index.js';
import { RomajiTrie } from '../src/lib/utils/trie.js';
import { getInitialCard, updateOnCorrect, updateOnWrong } from '../src/lib/engine/scoring.js';
import { selectNextCard, tickCooldowns, FOCUS_SHARE } from '../src/lib/engine/weightedRandom.js';
import { checkStageUnlock, getFocusKana } from '../src/lib/engine/progression.js';
import { mergeWithHistory } from '../src/lib/engine/scoring.js';
import { Session } from '../src/lib/engine/session.js';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    passed++;
    console.log(`  ✓ ${message}`);
  } else {
    failed++;
    console.error(`  ✗ FAIL: ${message}`);
  }
}

console.log('--- Testing Kana Dataset ---');
const allKana = getAllKana();
assert(allKana.length === 250, `Expected exactly 250 kana entries, found ${allKana.length}`);

// Verify extended katakana are present
const vi = allKana.find(k => k.kana === 'ヴィ');
assert(vi && vi.romaji.includes('vi'), 'Extended katakana ヴィ (vi) is present');
const ti = allKana.find(k => k.kana === 'ティ');
assert(ti && ti.romaji.includes('ti'), 'Extended katakana ティ (ti) is present');
const fa = allKana.find(k => k.kana === 'ファ');
assert(fa && fa.romaji.includes('fa'), 'Extended katakana ファ (fa) is present');

console.log('\n--- Testing Balanced Stage Curriculum ---');
assert(stages.length === 46, `Curriculum has 46 bite-sized stages (found ${stages.length})`);
const mappedKana = new Set();
let maxInStage = 0;
let minInStage = 999;
for (const s of stages) {
  const chars = getKanaForStage(s.id);
  if (chars.length > maxInStage) maxInStage = chars.length;
  if (chars.length < minInStage) minInStage = chars.length;
  for (const c of chars) mappedKana.add(c.kana);
}
assert(minInStage >= 3 && maxInStage <= 9, `All stages are bite-sized (min: ${minInStage}, max: ${maxInStage})`);
assert(mappedKana.size === 250, `All 250 characters are covered without gaps (found ${mappedKana.size})`);

console.log('\n--- Testing Trie Auto-Submit ---');
const stage1Chars = getCumulativeKanaForStage(1); // a, i, u, e, o
const trie = new RomajiTrie();
trie.buildFromKana(stage1Chars);

// Single vowel: 'a' should be unambiguous exact match
const lookupA = trie.lookup('a');
assert(lookupA.isExactMatch === true, 'Single vowel "a" is unambiguous exact match in stage 1');

// Non-existent prefix: 'z' should return 0 completions
const lookupZ = trie.lookup('z');
assert(lookupZ.possibleCompletions === 0, 'Invalid prefix "z" returns 0 possible completions');

// Stage 2: add k-row (ka, ki, ku, ke, ko)
const stage2Chars = getCumulativeKanaForStage(2);
trie.buildFromKana(stage2Chars);

// Typing 'k' is ambiguous (could be ka, ki, ku, ke, ko)
const lookupK = trie.lookup('k');
assert(lookupK.isExactMatch === false && lookupK.possibleCompletions === 5, '"k" prefix has 5 completions and is not exact');

// Typing 'ka' becomes unambiguous
const lookupKa = trie.lookup('ka');
assert(lookupKa.isExactMatch === true, '"ka" becomes an unambiguous exact match');

console.log('\n--- Testing Scoring & Weight Mechanics ---');
const card = getInitialCard(vi);
assert(card.weight === 5 && card.box === 1, 'Initial card starts at weight 5, box 1');

// Fast correct answer (<2000ms)
const cardCorrect = updateOnCorrect(card, 1200);
assert(cardCorrect.box === 2, 'Fast correct promotes box to 2');
assert(cardCorrect.weight < 5, 'Weight decreases on correct');
assert(cardCorrect.cooldown === 6, 'Cooldown set to box * 3 = 6');

// Wrong answer demotes to box 1 and boosts weight
const cardWrong = updateOnWrong(cardCorrect, 'bi');
assert(cardWrong.box === 1, 'Wrong demotes box back to 1');
assert(cardWrong.weight > 5, 'Wrong increases weight significantly');
assert(cardWrong.confusionMap['bi'] === 1, 'Records confusion pattern for "bi"');

let repeatedlyMissed = card;
for (let i = 0; i < 50; i++) repeatedlyMissed = updateOnWrong(repeatedlyMissed, 'x');
assert(repeatedlyMissed.weight === 30, 'Weight is capped after repeated misses');

console.log('\n--- Testing Stage Progression Engine ---');
const cardsStage1 = stage1Chars.map(k => getInitialCard(k));
// Initially stage 1 is not unlocked
const unlock1 = checkStageUnlock(cardsStage1, 1);
assert(unlock1.unlocked === false, 'Initially stage 1 is not unlocked');

// Simulate mastering all 5 cards in stage 1
const masteredCards = cardsStage1.map(c => ({
  ...c,
  totalSeen: 4,
  consecutiveCorrect: 3,
  avgResponseTime: 1500,
}));
const unlock2 = checkStageUnlock(masteredCards, 1);
assert(unlock2.unlocked === true && unlock2.nextStageId === 2, 'Stage 1 unlocks stage 2 when criteria met');

console.log('\n--- Testing Current Stage Focus ---');
const cards24 = getCumulativeKanaForStage(24).map(k => getInitialCard(k));
const stage24 = new Set(getKanaForStage(24).map(k => k.kana));
const focus24 = getFocusKana(cards24.map(c => stage24.has(c.kana) ? c : { ...c, mastered: true }), 24);
assert(focus24.size === 5, 'Focus is the 5 unmastered kana of the current stage');

let focusPicks = 0;
let repeats = 0;
let shown = [];
for (let i = 0; i < 10000; i++) {
  const picked = selectNextCard(cards24, shown, null, focus24);
  if (focus24.has(picked.kana)) focusPicks++;
  if (picked.kana === shown[shown.length - 1]) repeats++;
  shown = [...shown, picked.kana].slice(-3);
}
assert(Math.abs(focusPicks / 10000 - FOCUS_SHARE) < 0.03, `Focus kana get about ${FOCUS_SHARE * 100}% of picks (got ${(focusPicks / 100).toFixed(1)}%)`);
assert(repeats === 0, 'No back-to-back repeats');

const missed = updateOnWrong({ ...cards24[0], mastered: true }, 'x');
assert(getFocusKana([missed], 1).size === 0, 'Mastery is kept after a later mistake');

const restored = mergeWithHistory(getInitialCard(vi), { consecutiveCorrect: 2, mastered: true, totalSeen: 2, totalCorrect: 2 });
assert(restored.consecutiveCorrect === 2 && restored.mastered === true, 'Streak and mastery are restored from history');

console.log('\n--- Testing Practice Store ---');
const memory = new Map();
globalThis.localStorage = {
  getItem: k => memory.get(k) ?? null,
  setItem: (k, v) => memory.set(k, v),
  removeItem: k => memory.delete(k),
};
const { practiceStore } = await import('../src/lib/stores/practice.js');
const { statsStore } = await import('../src/lib/stores/stats.js');
const read = (store) => { let value; store.subscribe(v => value = v)(); return value; };
const cardFor = kana => read(practiceStore).cards.find(c => c.kana === kana);

practiceStore.startPractice('guided');
let current = read(practiceStore).currentCard;
practiceStore.checkInput('x');
practiceStore.checkInput(current.romaji[0]);
assert(cardFor(current.kana).totalWrong === 1 && cardFor(current.kana).confusionMap.x === 1, 'Penalty survives typing the correct answer afterwards');
assert(read(statsStore)[current.kana].totalWrong === 1, 'Penalty is saved to history');

current = read(practiceStore).currentCard;
const missesBefore = cardFor(current.kana).totalWrong;
assert(practiceStore.skipCard().status === 'revealed', 'First Enter reveals instead of skipping');
assert(read(practiceStore).currentCard.kana === current.kana, 'The revealed card stays on screen');
assert(read(practiceStore).currentCorrection === `${current.kana} = ${current.romaji[0]}`, 'The answer is shown');
assert(cardFor(current.kana).totalWrong === missesBefore + 1, 'Skip penalty is kept in the session');
assert(practiceStore.skipCard().status === 'skipped' && read(practiceStore).currentCard.kana !== current.kana, 'Second Enter moves on');
assert(cardFor(current.kana).totalWrong === missesBefore + 1, 'A skipped card is penalized once');

current = read(practiceStore).currentCard;
practiceStore.skipCard();
practiceStore.checkInput(current.romaji[0]);
assert(read(practiceStore).currentCard.kana !== current.kana && cardFor(current.kana).consecutiveCorrect === 0, 'Typing a revealed answer moves on without credit');

current = read(practiceStore).currentCard;
practiceStore.checkInput(current.romaji[0]);
const streak = cardFor(current.kana).consecutiveCorrect;
practiceStore.stopPractice();
practiceStore.startPractice('guided');
assert(streak > 0 && cardFor(current.kana).consecutiveCorrect === streak, 'Streak survives stopping and restarting');

for (let i = 0; i < 100 && read(practiceStore).currentStageId === 1; i++) {
  practiceStore.checkInput(read(practiceStore).currentCard.romaji[0]);
}
assert(read(practiceStore).currentStageId === 2, 'Correct answers advance to stage 2');
statsStore.resetMastery(stage1Chars.map(k => k.kana));
assert(stage1Chars.every(k => !read(statsStore)[k.kana]?.mastered), 'Replaying a stage clears its mastery');

console.log('\n--- Testing Typing & Mistakes ---');
const { settings } = await import('../src/lib/stores/settings.js');
const { getRowsForGroups, getKanaForRows, getKanaByGroups, allGroups } = await import('../src/lib/data/index.js');
assert(
  allGroups.every(g => getKanaForRows(getRowsForGroups([g.id])).length === getKanaByGroups([g.id]).length),
  'A saved group selection maps to rows with the same kana'
);
const { importAllData } = await import('../src/lib/utils/storage.js');
const type = text => [...text].map((_, i) => practiceStore.checkInput(text.slice(0, i + 1))).at(-1);
// Show a chosen card by skipping until it comes up
const showCard = (kana, quiet = false) => {
  for (let i = 0; i < 5000 && read(practiceStore).currentCard.kana !== kana; i++) practiceStore.skipCard();
  if (!quiet) assert(read(practiceStore).currentCard.kana === kana, `Reached card ${kana}`);
};

statsStore.resetStats();
practiceStore.startPractice('free', getRowsForGroups(['katakana-gojuon']));
showCard('シ');
assert(practiceStore.checkInput('t').status === 'typing', 'Waits for the rest of another syllable');
assert(practiceStore.checkInput('tsu').status === 'wrong', 'A complete other syllable is wrong');
assert(read(statsStore)['シ'].confusionMap.tsu >= 1, 'Records the whole syllable as the confusion');
assert(read(practiceStore).forcedPartner === 'ツ', 'Confusable partner is queued');
const answeredBefore = read(practiceStore).sessionStats.totalAnswered;
practiceStore.skipCard();
assert(read(practiceStore).sessionStats.totalAnswered === answeredBefore, 'A missed card is counted once');
assert(read(practiceStore).currentCard.kana === 'ツ', 'Confusable partner is shown next');
assert(practiceStore.checkInput('q').status === 'wrong', 'An impossible letter is wrong immediately');
assert(practiceStore.checkInput('tsa').status === 'wrong', 'Extra letters are not accepted after a mistake');

showCard('ソ');
assert(practiceStore.checkInput('n').status === 'wrong', '"n" for ソ is wrong immediately');

// Answer ン with "n" until the following card does (or doesn't) start with n
const answerNBefore = startsWithN => {
  for (let i = 0; i < 500; i++) {
    // Fresh weights each time, so ン stays quick to reach
    statsStore.resetStats();
    practiceStore.startPractice('free', getRowsForGroups(['katakana-gojuon']));
    showCard('ン', true);
    type('n');
    if (read(practiceStore).currentCard.romaji[0].startsWith('n') === startsWithN) return true;
  }
  return false;
};
assert(answerNBefore(false), 'Found a non-n card after ン');
assert(practiceStore.checkInput('n').status === 'trim', 'Surplus "n" after ン is dropped');
assert(answerNBefore(true), 'Found an n card after ン');
assert(practiceStore.checkInput('n').status === 'typing', 'First "n" before an n card is kept');
const trimmed = practiceStore.checkInput('nn');
assert(trimmed.status === 'trim' && trimmed.value === 'n', 'Surplus "n" before an n card is dropped');
assert(type(read(practiceStore).currentCard.romaji[0]).status === 'correct', 'The n card is then answered normally');

practiceStore.startPractice('free', getRowsForGroups(['hiragana-dakuten']));
showCard('づ');
assert(type('dzu').status === 'correct', 'づ accepts "dzu"');

console.log('\n--- Testing Saved Progress ---');
statsStore.set({ 'ア': { box: 5, totalSeen: 9, totalCorrect: 9, lastPracticed: 1 } });
practiceStore.startPractice('free', getRowsForGroups(['katakana-gojuon']));
practiceStore.stopPractice();
assert(read(statsStore)['ア'].box === 5 && Object.keys(read(statsStore)).length === 1, 'Stopping leaves unpracticed history alone');

statsStore.set({ 'か': { consecutiveCorrect: 9, mastered: true, totalSeen: 9, totalCorrect: 9 } });
settings.update(s => ({ ...s, currentStageId: 1 }));
practiceStore.startPractice('guided');
for (let i = 0; i < 100 && read(practiceStore).currentStageId === 1; i++) {
  type(read(practiceStore).currentCard.romaji[0]);
}
assert(cardFor('か').mastered === false && read(statsStore)['か'].consecutiveCorrect === 0, 'A newly unlocked stage starts unmastered');

const finalCards = getCumulativeKanaForStage(46).map(k => getInitialCard(k));
assert(checkStageUnlock(finalCards, 46).progress === 0, 'Final stage shows real progress');
assert(checkStageUnlock(finalCards.map(c => ({ ...c, mastered: true })), 46).unlocked === false, 'Final stage unlocks nothing');
assert(updateOnCorrect(getInitialCard(vi), 600000).avgResponseTime === 10000, 'Idle time is capped in the speed average');
assert(importAllData('{"foo":1}').success === false, 'Import rejects unrelated JSON');
settings.update(s => ({ ...s, currentStageId: 999 }));
practiceStore.startPractice('guided');
assert(read(practiceStore).currentStageId === 1, 'Unknown stage id falls back to stage 1');

console.log('\n--- Testing Review Over Days ---');
const { reviewBoost, getWeakKana, getUnlockedKana } = await import('../src/lib/engine/review.js');
const NOW = 1_700_000_000_000;
const DAY = 86_400_000;
const seenAgo = (days, recallBox = 3) => ({ lastPracticed: NOW - days * DAY, recallBox });
assert(reviewBoost({ lastPracticed: null }, NOW) === 1, 'A never-seen card gets no boost');
assert(reviewBoost(seenAgo(0), NOW) === 1, 'A just-seen card gets no boost');
assert(reviewBoost(seenAgo(3), NOW) === 3, 'A card that is due gets 3x');
assert(reviewBoost(seenAgo(300), NOW) === 7, 'The boost is capped at 7x');
assert(reviewBoost(seenAgo(3, 1), NOW) > reviewBoost(seenAgo(3, 5), NOW), 'Weaker cards fall due sooner');
assert(reviewBoost({ lastPracticed: NOW + DAY, box: 1 }, NOW) === 1, 'A clock set backwards gives no boost');
const history = { box: 5, totalSeen: 9, totalCorrect: 9, lastPracticed: NOW };
assert(mergeWithHistory(getInitialCard(vi), history).recallBox === 5, 'The saved box is kept for spacing');
const pair = [
  { kana: 'old', box: 3, weight: 3, lastPracticed: Date.now() - 30 * DAY },
  { kana: 'new', box: 3, weight: 3, lastPracticed: Date.now() },
];
let oldPicks = 0;
for (let i = 0; i < 4000; i++) if (selectNextCard([...pair, { kana: 'x', box: 3, weight: 3, cooldown: 9 }]).kana === 'old') oldPicks++;
assert(Math.abs(oldPicks / 4000 - 7 / 8) < 0.03, `A long-unseen card is picked far more often (${(oldPicks / 40).toFixed(0)}%)`);

console.log('\n--- Testing Words & Reverse Logic ---');
const { tokenizeWord, getWordSpellings, getReadableWords, getWordHint } = await import('../src/lib/engine/words.js');
const { words: wordList } = await import('../src/lib/data/words.js');
const { getChoices, CHOICE_COUNT } = await import('../src/lib/engine/reverse.js');
assert(wordList.every(([w]) => tokenizeWord(w) && getWordSpellings(w).length > 0), `All ${wordList.length} words can be spelled`);
assert(wordList.every(([w]) => tokenizeWord(w).length >= 2 && w.length <= 6), 'Words are 2 or more kana and fit the plate');
assert(new Set(wordList.map(([w]) => w)).size === wordList.length, 'No word is listed twice');
assert(tokenizeWord('でんしゃ').join('|') === 'で|ん|しゃ', 'Combinations are read as one kana');
assert(getWordSpellings('ねこ')[0] === 'neko', 'ねこ reads neko');
assert(getWordSpellings('がっこう')[0] === 'gakkou', 'Small っ doubles the consonant');
assert(getWordSpellings('いっちゃ').includes('itcha') && getWordSpellings('いっちゃ').includes('iccha'), 'っ before ch accepts tch and cch');
const coffee = getWordSpellings('コーヒー');
assert(coffee[0] === 'koohii' && coffee.includes('kouhii') && coffee.includes('ko-hi-'), 'Long vowels accept doubling, ou and a hyphen');
assert(getWordSpellings('てんき').includes('tenki') && getWordSpellings('てんき').includes('tennki'), 'ん accepts n and nn');
assert(getWordHint('がっこう').includes('っ') && getWordHint('ねこ') === '', 'Hints appear only where needed');
const vowelWords = getReadableWords(getCumulativeKanaForStage(1));
assert(vowelWords.length >= 5 && vowelWords.every(w => /^[あいうえお]+$/.test(w.kana)), `Stage 1 can already read ${vowelWords.length} words`);
assert(getReadableWords([]).length === 0, 'No kana, no words');
assert(getUnlockedKana({}, 2).length === 10 && getUnlockedKana({ 'ア': { totalSeen: 1 } }, 1).length === 6, 'Unlocked kana include earlier stages and practiced kana');
assert(getWeakKana({ 'あ': { totalSeen: 4, totalCorrect: 1 }, 'い': { totalSeen: 4, totalCorrect: 4 }, 'う': { totalSeen: 4, totalCorrect: 3 } }).map(k => k.kana).join('') === 'あう', 'Weak kana are listed worst first');

const everyKana = getAllKana();
let ambiguous = 0, badSize = 0;
for (const target of everyKana) {
  const choices = getChoices(target, everyKana);
  if (choices.length !== CHOICE_COUNT || new Set(choices.map(c => c.kana)).size !== CHOICE_COUNT) badSize++;
  if (choices.filter(c => c.romaji.includes(target.romaji[0])).length !== 1) ambiguous++;
}
assert(badSize === 0, 'Every kana gets six distinct choices');
assert(ambiguous === 0, 'Only one choice can be read as the prompt');
const shi = everyKana.find(k => k.kana === 'シ');
assert(['シ', 'ツ', 'ソ', 'ン'].every(k => getChoices(shi, everyKana).some(c => c.kana === k)), 'Look-alikes are offered');
assert(getChoices(shi, [shi]).length === CHOICE_COUNT, 'A tiny pool is padded from the chart');

console.log('\n--- Testing New Practice Modes ---');
const { wordStatsStore, reverseStatsStore } = await import('../src/lib/stores/stats.js');
const { exportAllData } = await import('../src/lib/utils/storage.js');
settings.update(s => ({ ...s, currentStageId: 2 }));
statsStore.resetStats();
assert(practiceStore.startPractice('weak') === false, 'Weak practice needs some misses first');
const weakStats = { 'シ': { totalSeen: 4, totalCorrect: 1, totalWrong: 3 }, 'ぬ': { totalSeen: 4, totalCorrect: 2, totalWrong: 2 } };
statsStore.set(weakStats);
assert(practiceStore.startPractice('weak') === true && read(practiceStore).cards.map(c => c.kana).sort().join('') === 'ぬシ', 'Weak practice drills the weak kana');
showCard('シ');
assert(practiceStore.checkInput('t').status === 'typing', 'Weak practice waits for a syllable outside the pool');
practiceStore.checkInput('tsu');
assert(read(statsStore)['シ'].confusionMap.tsu === 1, 'Weak practice updates kana history');
assert(read(settings).currentStageId === 2, 'Weak practice leaves the stage alone');

const kanaBefore = JSON.stringify(read(statsStore));
wordStatsStore.resetStats();
assert(practiceStore.startPractice('words') === true, 'Word reading starts');
let word = read(practiceStore).currentCard;
assert(type(word.romaji[0]).status === 'correct', `Typing ${word.romaji[0]} reads ${word.kana}`);
assert(read(wordStatsStore)[word.kana].totalCorrect === 1, 'Word results are saved apart');
assert(read(practiceStore).lastAnswered.meaning === word.meaning, 'The meaning is shown after answering');
word = read(practiceStore).currentCard;
assert(practiceStore.checkInput('q').status === 'wrong', 'A wrong letter in a word is flagged at once');
assert(practiceStore.checkInput(word.romaji[0].slice(0, 1)).status === 'typing', 'The word can then be corrected');
type(word.romaji[0]);
assert(read(wordStatsStore)[word.kana].totalWrong === 1 && read(wordStatsStore)[word.kana].totalCorrect === 0, 'A corrected word counts as a miss');
assert(JSON.stringify(read(statsStore)) === kanaBefore, 'Words leave kana progress alone');

reverseStatsStore.resetStats();
assert(practiceStore.startPractice('reverse') === true && read(practiceStore).choices.length === CHOICE_COUNT, 'Reverse offers choices');
assert(practiceStore.checkInput('a').status === 'typing', 'Typing does nothing in reverse mode');
let target = read(practiceStore).currentCard;
assert(practiceStore.choose(target.kana).status === 'correct', 'Picking the right kana is correct');
assert(read(reverseStatsStore)[target.kana].totalCorrect === 1, 'Reverse results are saved apart');
target = read(practiceStore).currentCard;
const wrongChoice = read(practiceStore).choices.find(c => c.kana !== target.kana);
assert(practiceStore.choose(wrongChoice.kana).status === 'wrong' && read(practiceStore).wrongPicks.length === 1, 'A wrong pick is marked');
assert(practiceStore.choose(wrongChoice.kana) === undefined, 'The same wrong pick is ignored');
assert(read(practiceStore).currentCard.kana === target.kana, 'The card stays until answered');
practiceStore.choose(target.kana);
assert(read(reverseStatsStore)[target.kana].totalWrong === 1 && read(reverseStatsStore)[target.kana].consecutiveCorrect === 0, 'A reverse miss counts once');
assert(JSON.stringify(read(statsStore)) === kanaBefore, 'Reverse leaves kana progress alone');
target = read(practiceStore).currentCard;
assert(practiceStore.skipCard().status === 'revealed' && practiceStore.skipCard().status === 'skipped', 'Show answer and Next work in reverse');
assert(read(practiceStore).wrongPicks.length === 0 && read(practiceStore).choices.some(c => c.kana === read(practiceStore).currentCard.kana), 'Choices follow the new card');

const backup = exportAllData();
wordStatsStore.resetStats();
assert(importAllData(backup).success && Object.keys(JSON.parse(memory.get('kana_practice_words'))).length > 0, 'Backups include word results');

console.log('\n--- Testing Session Stats ---');
const session = new Session();
session.recordAnswer('あ', true, 1200);
session.recordAnswer('い', true, 1100);
session.recordAnswer('う', false, 2500);
const sStats = session.getStats();
assert(sStats.totalAnswered === 3 && sStats.totalCorrect === 2, 'Session tracks totals');
assert(sStats.accuracy === 67, 'Accuracy calculated correctly (67%)');
assert(sStats.weakest[0].kana === 'う', 'Weakest kana identified as "う"');

console.log(`\n========================================`);
console.log(`RESULTS: ${passed} passed, ${failed} failed`);
console.log(`========================================`);

if (failed > 0) process.exit(1);
