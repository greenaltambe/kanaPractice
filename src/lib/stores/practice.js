import { writable, get } from 'svelte/store';
import { getCumulativeKanaForStage, getKanaForStage, getKanaByGroups, getConfusablePartners } from '../data/index.js';
import { stages } from '../data/stages.js';
import { getInitialCard, mergeWithHistory, updateOnCorrect, updateOnWrong } from '../engine/scoring.js';
import { selectNextCard, tickCooldowns } from '../engine/weightedRandom.js';
import { checkStageUnlock, addStageCards, getFocusKana, meetsCriteria } from '../engine/progression.js';
import { Session } from '../engine/session.js';
import { RomajiTrie } from '../utils/trie.js';
import { statsStore } from './stats.js';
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
};

function createPracticeStore() {
  const { subscribe, set, update } = writable(initialState);
  let session = new Session();
  // Every romaji spelling in the current pool, to tell an unfinished syllable from a wrong one
  const trie = new RomajiTrie();

  return {
    subscribe,

    /**
     * Start a new practice session
     */
    startPractice: (mode = 'guided', selectedGroups = []) => {
      session = new Session();
      const currentSettings = get(settings);
      const historyStats = get(statsStore);

      let initialChars = [];
      let stageId = currentSettings.currentStageId || 1;

      if (mode === 'guided') {
        initialChars = getCumulativeKanaForStage(stageId);
      } else {
        const groupsToLoad = selectedGroups.length > 0 ? selectedGroups : currentSettings.selectedGroups;
        initialChars = getKanaByGroups(groupsToLoad);
      }

      if (!stages.some(s => s.id === stageId)) {
        stageId = 1;
        if (mode === 'guided') initialChars = getCumulativeKanaForStage(stageId);
      }

      if (initialChars.length === 0) {
        initialChars = getCumulativeKanaForStage(1);
        stageId = 1;
      }

      const cards = initialChars.map(k => {
        const fresh = getInitialCard(k);
        return mergeWithHistory(fresh, historyStats[k.kana]);
      });

      trie.buildFromKana(cards);

      const focusKana = mode === 'guided' ? getFocusKana(cards, stageId) : null;
      const firstCard = selectNextCard(cards, [], null, focusKana);
      const unlockStatus = mode === 'guided' ? checkStageUnlock(cards, stageId) : { progress: 0 };

      set({
        isActive: true,
        mode,
        cards,
        currentCard: firstCard,
        lastShownKana: firstCard ? [firstCard.kana] : [],
        currentCorrection: null,
        cardHadMistake: false,
        currentStageId: stageId,
        stageProgress: unlockStatus.progress,
        stageJustUnlocked: false,
        sessionStats: session.getStats(),
        cardShownAt: Date.now(),
        forcedPartner: null,
        cardKey: 1,
        extraNPending: false,
      });
    },

    /**
     * Rapid keystroke validation on every typed character.
     * @param {string} rawInput - What is currently in the text box
     * 'trim' means a surplus "n" was dropped and the input should be set to `value`.
     * @returns {{ status: 'correct'|'typing'|'wrong'|'trim', correction?: string, value?: string }}
     */
    checkInput: (rawInput) => {
      const state = get(practiceStore);
      if (!state.isActive || !state.currentCard) {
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
        const responseTimeMs = Math.max(100, Date.now() - state.cardShownAt);

        let updatedCard;
        if (!state.cardHadMistake) {
          // Clean correct on first attempt!
          session.recordAnswer(card.kana, true, responseTimeMs);
          updatedCard = updateOnCorrect(card, responseTimeMs);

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
        statsStore.saveCardStats(card.kana, updatedCard);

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
        const focusKana = state.mode === 'guided' ? getFocusKana(updatedCards, newStageId) : null;
        const nextCard = selectNextCard(updatedCards, state.lastShownKana, state.forcedPartner, focusKana);
        const lastShown = [...state.lastShownKana, nextCard ? nextCard.kana : ''].filter(Boolean).slice(-3);

        update(s => ({
          ...s,
          cards: updatedCards,
          currentCard: nextCard,
          lastShownKana: lastShown,
          currentCorrection: null,
          cardHadMistake: false,
          currentStageId: newStageId,
          stageProgress,
          stageJustUnlocked,
          sessionStats: session.getStats(),
          cardShownAt: Date.now(),
          forcedPartner: null,
          cardKey: (s.cardKey || 0) + 1,
          extraNPending: clean === 'n' && accepted.includes('nn'),
        }));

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
        // First mistake on this card
        session.recordAnswer(card.kana, false, Date.now() - state.cardShownAt);
        const updatedCard = updateOnWrong(card, clean);
        statsStore.saveCardStats(card.kana, updatedCard);

        let nextForcedPartner = null;
        const partners = getConfusablePartners(card.kana);
        if (partners.length > 0) {
          const activePartner = state.cards.find(c => 
            partners.includes(c.kana) && c.romaji.some(r => r.toLowerCase() === clean)
          );
          if (activePartner) {
            nextForcedPartner = activePartner.kana;
          }
        }

        const updatedCards = state.cards.map(c => c.kana === card.kana ? updatedCard : c);

        update(s => ({
          ...s,
          cards: updatedCards,
          currentCorrection: correction,
          cardHadMistake: true,
          sessionStats: session.getStats(),
          forcedPartner: nextForcedPartner,
        }));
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

      const card = state.currentCard;
      if (!state.cardHadMistake) {
        session.recordAnswer(card.kana, false, Date.now() - state.cardShownAt);
        const updatedCard = updateOnWrong(card, '(skipped)');
        statsStore.saveCardStats(card.kana, updatedCard);

        update(s => ({
          ...s,
          cards: s.cards.map(c => c.kana === card.kana ? updatedCard : c),
          currentCorrection: `${card.kana} = ${card.romaji[0]}`,
          cardHadMistake: true,
          extraNPending: false,
          sessionStats: session.getStats(),
        }));

        return { status: 'revealed' };
      }

      const focusKana = state.mode === 'guided' ? getFocusKana(state.cards, state.currentStageId) : null;
      const updatedCards = tickCooldowns(state.cards);
      const nextCard = selectNextCard(updatedCards, state.lastShownKana, state.forcedPartner, focusKana);
      const lastShown = [...state.lastShownKana, nextCard ? nextCard.kana : ''].filter(Boolean).slice(-3);

      update(s => ({
        ...s,
        extraNPending: false,
        cards: updatedCards,
        currentCard: nextCard,
        lastShownKana: lastShown,
        currentCorrection: null,
        cardHadMistake: false,
        sessionStats: session.getStats(),
        cardShownAt: Date.now(),
        forcedPartner: null,
        cardKey: (s.cardKey || 0) + 1,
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
