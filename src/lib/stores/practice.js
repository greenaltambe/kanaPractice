import { writable, get } from 'svelte/store';
import { getAllKana, getCumulativeKanaForStage, getKanaForStage, getKanaByGroups, getConfusablePartners } from '../data/index.js';
import { stages } from '../data/stages.js';
import { getInitialCard, mergeWithHistory, updateOnCorrect, updateOnWrong } from '../engine/scoring.js';
import { selectNextCard, tickCooldowns } from '../engine/weightedRandom.js';
import { checkStageUnlock, addStageCards, getFocusKana, meetsCriteria } from '../engine/progression.js';
import { Session } from '../engine/session.js';
import { getWeakKana, getUnlockedKana } from '../engine/review.js';
import { getReadableWords } from '../engine/words.js';
import { getChoices } from '../engine/reverse.js';
import { RomajiTrie } from '../utils/trie.js';
import { statsStore, wordStatsStore, reverseStatsStore } from './stats.js';
import { settings } from './settings.js';

const initialState = {
  isActive: false,
  mode: 'guided',
  cards: [],
  currentCard: null,
  lastShownKana: [],
  // Current card typing state
  currentCorrection: null,    // e.g. "ソ = so" when an error has occurred
  cardHadMistake: false,      // whether this card had a mistake before being answered
  currentStageId: 1,
  stageProgress: 0,
  stageJustUnlocked: false,
  sessionStats: null,
  cardShownAt: 0,
  forcedPartner: null,
  cardKey: 0,                 // Monotonically increasing key to reset input on each card
  extraNPending: false,       // ん was just answered with "n", so a second "n" may follow
  choices: [],                // Reverse mode: the kana to pick from
  wrongPicks: [],             // Reverse mode: choices already tried on this card
  lastAnswered: null,         // Words mode: the word just read, with its meaning
};

// Where each mode keeps its history. Guided, custom and weak practice share kana stats.
const historyFor = mode =>
  mode === 'words' ? wordStatsStore : mode === 'reverse' ? reverseStatsStore : statsStore;

function createPracticeStore() {
  const { subscribe, set, update } = writable(initialState);
  let session = new Session();
  // Every romaji spelling in the current pool, to tell an unfinished syllable from a wrong one
  const trie = new RomajiTrie();

  /**
   * The cards a mode draws from. Guided and custom always get at least the first
   * stage; the other modes may have nothing to offer yet.
   */
  function buildPool(mode, stageId, selectedGroups) {
    const kanaStats = get(statsStore);
    switch (mode) {
      case 'weak':
        return getWeakKana(kanaStats);
      case 'words':
        return getReadableWords(getUnlockedKana(kanaStats, stageId));
      case 'reverse':
        return getUnlockedKana(kanaStats, stageId);
      case 'guided':
        return getCumulativeKanaForStage(stageId);
      default: {
        const groups = selectedGroups.length > 0 ? selectedGroups : get(settings).selectedGroups;
        const chosen = getKanaByGroups(groups);
        return chosen.length > 0 ? chosen : getCumulativeKanaForStage(1);
      }
    }
  }

  /**
   * State for showing the next card
   */
  function nextCardState(state, cards, stageId) {
    const focusKana = state.mode === 'guided' ? getFocusKana(cards, stageId) : null;
    const nextCard = selectNextCard(cards, state.lastShownKana, state.forcedPartner, focusKana);

    return {
      cards,
      currentCard: nextCard,
      lastShownKana: [...state.lastShownKana, nextCard ? nextCard.kana : ''].filter(Boolean).slice(-3),
      currentCorrection: null,
      cardHadMistake: false,
      cardShownAt: Date.now(),
      forcedPartner: null,
      cardKey: (state.cardKey || 0) + 1,
      extraNPending: false,
      choices: state.mode === 'reverse' && nextCard ? getChoices(nextCard, cards) : [],
      wrongPicks: [],
    };
  }

  /**
   * Score a correct answer, unlock the next stage if earned, and move on
   */
  function completeCard(state, card, typed) {
    const responseTimeMs = Math.max(100, Date.now() - state.cardShownAt);

    let updatedCard;
    if (!state.cardHadMistake) {
      // Clean correct on first attempt!
      session.recordAnswer(card.kana, true, responseTimeMs);
      // Judge speed per kana, so long words aren't counted as slow
      updatedCard = updateOnCorrect(card, responseTimeMs / (card.length || 1));

      if (state.mode === 'guided') {
        const stage = stages.find(s => s.id === state.currentStageId);
        const inStage = getKanaForStage(state.currentStageId).some(k => k.kana === card.kana);
        if (inStage && meetsCriteria(updatedCard, stage.unlockCriteria)) {
          updatedCard.mastered = true;
        }
      }
    } else {
      // Recovered after error (already scored when the mistake was made)
      updatedCard = { ...card, lastPracticed: Date.now() };
    }

    // Save card stats
    historyFor(state.mode).saveCardStats(card.kana, updatedCard);

    let updatedCards = state.cards.map(c => c.kana === card.kana ? updatedCard : c);
    updatedCards = tickCooldowns(updatedCards);

    // Check guided mode progression
    let newStageId = state.currentStageId;
    let stageJustUnlocked = false;
    let stageProgress = state.stageProgress;

    if (state.mode === 'guided') {
      const unlockCheck = checkStageUnlock(updatedCards, state.currentStageId);
      stageProgress = unlockCheck.progress;

      if (unlockCheck.unlocked && unlockCheck.nextStageId) {
        newStageId = unlockCheck.nextStageId;
        stageJustUnlocked = true;
        const historyStats = get(statsStore);
        updatedCards = addStageCards(updatedCards, newStageId, historyStats);
        // A new stage has to be earned here, whatever was practiced before
        statsStore.resetMastery(getKanaForStage(newStageId).map(k => k.kana));
        trie.buildFromKana(updatedCards);
        settings.update(s => ({ ...s, currentStageId: newStageId }));
      }
    }

    // Pick next card immediately
    update(s => ({
      ...s,
      ...nextCardState(state, updatedCards, newStageId),
      currentStageId: newStageId,
      stageProgress,
      stageJustUnlocked,
      sessionStats: session.getStats(),
      extraNPending: typed.endsWith('n') && card.romaji.includes(`${typed}n`),
      lastAnswered: card.meaning
        ? { word: card.kana, romaji: card.romaji[0], meaning: card.meaning }
        : null,
    }));
  }

  /**
   * Penalize the first mistake on a card and queue a confusable partner if one was meant
   */
  function recordMistake(state, card, typed) {
    session.recordAnswer(card.kana, false, Date.now() - state.cardShownAt);
    const updatedCard = updateOnWrong(card, typed);
    historyFor(state.mode).saveCardStats(card.kana, updatedCard);

    const partners = getConfusablePartners(card.kana);
    const partner = state.cards.find(c =>
      partners.includes(c.kana) && c.romaji.some(r => r.toLowerCase() === typed)
    );

    update(s => ({
      ...s,
      cards: s.cards.map(c => c.kana === card.kana ? updatedCard : c),
      currentCorrection: `${card.kana} = ${card.romaji[0]}`,
      cardHadMistake: true,
      extraNPending: false,
      sessionStats: session.getStats(),
      forcedPartner: partner ? partner.kana : null,
    }));
  }

  return {
    subscribe,

    /**
     * Start a new practice session
     * @param {'guided'|'free'|'weak'|'words'|'reverse'} mode
     * @returns {boolean} false if the mode has nothing to practice yet
     */
    startPractice: (mode = 'guided', selectedGroups = []) => {
      let stageId = get(settings).currentStageId || 1;
      if (!stages.some(s => s.id === stageId)) stageId = 1;

      const pool = buildPool(mode, stageId, selectedGroups);
      if (pool.length === 0) return false;

      session = new Session();
      const history = get(historyFor(mode));
      const cards = pool.map(k => mergeWithHistory(getInitialCard(k), history[k.kana]));

      // Words are typed whole, so a wrong letter is wrong at once. Weak practice
      // recognizes any kana's reading, since the one confused may not be in the pool.
      trie.buildFromKana(mode === 'words' ? [] : mode === 'weak' ? getAllKana() : cards);

      const base = { ...initialState, isActive: true, mode, currentStageId: stageId };
      const unlockStatus = mode === 'guided' ? checkStageUnlock(cards, stageId) : { progress: 0 };

      set({
        ...base,
        ...nextCardState(base, cards, stageId),
        stageProgress: unlockStatus.progress,
        sessionStats: session.getStats(),
      });
      return true;
    },

    /**
     * Reverse mode: the learner picked a kana for the romaji shown
     * @returns {{ status: 'correct'|'wrong' }|undefined}
     */
    choose: (kana) => {
      const state = get(practiceStore);
      if (!state.isActive || state.mode !== 'reverse') return;

      const card = state.cards.find(c => c.kana === state.currentCard.kana);
      if (kana === card.kana) {
        completeCard(state, card, card.romaji[0]);
        return { status: 'correct' };
      }

      const picked = state.choices.find(c => c.kana === kana);
      if (!picked || state.wrongPicks.includes(kana)) return;

      if (!state.cardHadMistake) {
        recordMistake(state, card, picked.romaji[0]);
      }
      update(s => ({ ...s, wrongPicks: [...s.wrongPicks, kana] }));
      return { status: 'wrong' };
    },

    /**
     * Rapid keystroke validation on every typed character.
     * @param {string} rawInput - What is currently in the text box
     * 'trim' means a surplus "n" was dropped and the input should be set to `value`.
     * @returns {{ status: 'correct'|'typing'|'wrong'|'trim', correction?: string, value?: string }}
     */
    checkInput: (rawInput) => {
      const state = get(practiceStore);
      if (!state.isActive || !state.currentCard || state.mode === 'reverse') {
        return { status: 'typing' };
      }

      // currentCard is the snapshot from when the card was shown; the live copy
      // in cards also holds any penalty applied since then
      const card = state.cards.find(c => c.kana === state.currentCard.kana) || state.currentCard;
      const clean = (rawInput || '').toLowerCase().trim();
      if (!clean) {
        return { status: 'typing' };
      }

      const accepted = card.romaji.map(r => r.toLowerCase());

      // People used to typing "nn" for ん send a second "n" after we've already advanced
      if (state.extraNPending) {
        const isSurplus = clean === 'nn' || (clean === 'n' && !accepted.some(r => r.startsWith('n')));
        if (isSurplus || clean !== 'n') {
          update(s => ({ ...s, extraNPending: false }));
        }
        if (isSurplus) {
          return { status: 'trim', value: clean.slice(1) };
        }
      }

      // 1. EXACT MATCH: User finished typing the correct romaji
      if (accepted.includes(clean)) {
        completeCard(state, card, clean);
        return { status: 'correct', kana: card.kana };
      }

      // 2. VALID PREFIX: User is midway through typing (e.g. 's' for 'shi')
      if (accepted.some(r => r.startsWith(clean))) {
        return { status: 'typing' };
      }

      // 3. UNFINISHED: not this card's answer, but the start of another one. Wait for the
      // whole syllable so the mistake is recorded as what the user meant (e.g. "tsu", not "t")
      const { exactWord, possibleCompletions } = trie.lookup(clean);
      if (!exactWord && possibleCompletions > 0) {
        return { status: 'typing' };
      }

      // 4. MISMATCH
      const correction = `${card.kana} = ${card.romaji[0]}`;

      if (!state.cardHadMistake) {
        recordMistake(state, card, clean);
      } else {
        update(s => ({
          ...s,
          currentCorrection: correction,
        }));
      }

      return { status: 'wrong', correction };
    },

    /**
     * Handle Enter. On an unmissed card, count a miss and reveal the answer.
     * Once the answer is showing, move on to the next card.
     * @returns {{ status: 'revealed'|'skipped' }|undefined}
     */
    skipCard: () => {
      const state = get(practiceStore);
      if (!state.isActive || !state.currentCard) return;

      // The live copy, which holds any penalty applied since the card was shown
      const card = state.cards.find(c => c.kana === state.currentCard.kana) || state.currentCard;
      if (!state.cardHadMistake) {
        recordMistake(state, card, '(skipped)');
        return { status: 'revealed' };
      }

      const updatedCards = tickCooldowns(state.cards);
      update(s => ({
        ...s,
        ...nextCardState(state, updatedCards, state.currentStageId),
        sessionStats: session.getStats(),
        lastAnswered: null,
      }));

      return { status: 'skipped' };
    },

    /**
     * Stop active practice session
     */
    stopPractice: () => {
      // Every answer is saved as it happens. Saving the whole pool here would overwrite
      // history for cards that were never shown.
      set({
        ...initialState,
        sessionStats: session.getStats(),
      });
    },
  };
}

export const practiceStore = createPracticeStore();
