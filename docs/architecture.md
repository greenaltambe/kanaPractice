# Architecture & Engine Overview

This document details the internal design, algorithms, and reactive store architecture powering the Kana Practice app.

---

## 1. Core Principles

The app is built as a **zero-click, keyboard-first training tool** designed to build rapid visual-to-phonetic muscle memory for Japanese kana.

- **Instant Keystroke Validation**: Typing the correct romanization immediately validates and advances to the next character without requiring an `Enter` keypress. A wrong entry is flagged as soon as it can't be completed into another syllable in the pool (`utils/trie.js`), or once it spells one, so the mistake is logged as what you meant (`tsu`, not `t`).
- **Micro-Leitner Dynamic Spaced Repetition**: Instead of rigid "review tomorrow" intervals, card difficulty adapts within active practice sessions across 5 Leitner boxes.
- **Speed Sensitivity**: High accuracy at slow speeds indicates hesitation; promotion requires quick recall.
- **Confusable Discrimination**: Making an error on visually similar characters (e.g. `シ` vs `ツ`) triggers immediate review of the confusable partner.
- **Anti-Repetition Cooldown**: Prevents back-to-back repetitions of the same character.

---

## 2. Engine Logic (`src/lib/engine/`)

### 2.1 Micro-Leitner Scoring (`scoring.js`)
Every kana item has an associated Leitner box ($1$ to $5$):

- **Correct & Fast ($< 2.0\text{s}$)**: Advances $+1$ box (capped at Box 5), weight $\times 0.6$.
- **Correct & Moderate ($2.0\text{s} - 4.0\text{s}$)**: Advances $+1$ box, weight $\times 0.75$.
- **Correct & Hesitant ($> 4.0\text{s}$)**: Stays in the current box, weight $\times 0.9$.
- **Incorrect**: Immediately resets to **Box 1**, boosts the weight (capped at 30), records the mistake, and logs what was typed.

Response times above 10 seconds count as 10 seconds in the average.

### 2.2 Weighted Random Selection (`weightedRandom.js`)
In Guided Mode the next card comes from one of two pools:

1. **Focus (60% of picks, `FOCUS_SHARE`)**: Unmastered kana of the current stage. Weight is $\max(1, 3 - \text{streak})$, and recently shown cards are skipped.
2. **Review (the rest)**: Every other card, picked by card weight $\times$ box multiplier (Box 1: $3$, 2: $2$, 3: $1$, 4: $0.5$, 5: $0.2$), respecting cooldowns.

**Review over days** (`review.js`): review picks are also multiplied by $1 + 2 \times \min(\text{overdue}, 3)$, where overdue is the time since the card was last seen divided by its box's interval (Boxes 1 and 2: 1 day, 3: 3 days, 4: 7 days, 5: 14 days). A card just seen gets $1\times$; a long-neglected one up to $7\times$.

The fixed share keeps new kana frequent however large the review pool grows. Free Mode uses the review rule for all cards. In either mode, answering a kana with the reading of a confusable partner shows that partner next.

### 2.3 Stage Progression (`progression.js`)
A kana is mastered when it meets all of these:
- Seen count $\ge 3$
- Consecutive correct $\ge 3$
- Average response time $\le 4.0\text{s}$, or at least 5 correct answers in total

Mastery is kept once earned and saved between sessions. The next stage unlocks when every kana in the current stage is mastered, and its kana start with no streak. Selecting an earlier stage clears mastery from that stage onward.

### 2.4 Other Practice Modes

| Mode | Cards | Answer | History |
| :--- | :--- | :--- | :--- |
| **Weak kana** | The 10 least accurate kana with at least one miss | Typed | Kana history |
| **Words** | Words from `data/words.js` spelled with unlocked kana | Typed whole; a typo can be edited | `kana_practice_words` |
| **Reverse** | Unlocked kana | Pick 1 of 6 (`reverse.js`) | `kana_practice_reverse` |

Unlocked kana are those of every stage up to the current one, plus any already practiced. Only Guided Mode earns mastery and unlocks stages. Word spellings (`words.js`) double the consonant after small `っ`, and accept a doubled vowel or `-` for `ー`. Reverse choices put look-alikes first and never include a second kana that could be read as the prompt.

### 2.5 Session Analytics (`session.js`)
Calculates real-time session metrics:
- Overall accuracy percentage
- Current streak and best streak
- Characters per minute (CPM)
- The 3 kana missed most in this session

---

## 3. State Management (`src/lib/stores/`)

- **`practice.js`**: Orchestrates the active session: card pool, current card, inline correction, response timing, stage unlocks, and card key transitions.
- **`stats.js`**: Persists history (streak, mastery, Leitner box, totals, average speed, confusions, last practiced) to `localStorage` after every answer, in separate stores for kana, words and reverse mode.
- **`settings.js`**: Persists preferences: mode, selected groups (Free Mode), current stage (Guided Mode), theme, alternate fonts, sound effects, and pronunciation.

---

## 4. UI Architecture & Styling

- **Framework**: Svelte 5 with runes / stores.
- **Component Hierarchy**:
  - `App.svelte`: Main layout, view switching (Setup, Practice, Analytics), global keys.
  - `Setup.svelte`: Mode tabs, with `Deck.svelte` and `StageOverview.svelte` (Guided) or the same rows as a multi-select (Custom).
  - `Practice.svelte`: Full-screen practice view, sized to the visible area so it fits above a phone keyboard.
  - `Plate.svelte`: The round dish with its brush circle (*ensō*). The outer ring shows progress for each kana of the current stage. In practice, kana from earlier rows are labelled Review.
  - `KanaDisplay.svelte`: The character on the plate, in handwritten, gothic or mincho type.
  - `InputField.svelte`: Controlled input with immediate validation, inline red correction (`ソ = so`) and the Show answer button. It stays mounted between cards so phone keyboards stay open.
  - `ChoiceGrid.svelte`: The six answers in Reverse mode.
  - `Deck.svelte`, `DailyProgress.svelte`, `Summary.svelte`, `Petals.svelte`, `Mascot.svelte` (Koro): the current row as karuta cards, the week of stamps and daily goal, the end-of-session screen and falling sakura. See [ui-design.md](ui-design.md).
  - `PracticeModes.svelte`: Home screen entry points for Weak kana, Words and Reverse.
  - `SessionBar.svelte`: Flat footer showing accuracy, streak, CPM, and most-missed kana.
  - `Stats.svelte`: Analytics view, including `Heatmap.svelte` (accuracy per kana).
  - `Settings.svelte`: Preferences, JSON backup and restore.
  - `ThemeToggle.svelte`, `lib/components/Icon.svelte`: Theme switch and SVG icons.
- **Design Tokens** (`app.css`): Vermilion on warm paper in light mode, sumi ink charcoal in dark mode. Sumi ink draws structure (the brush circle, answer box and word dish); vermilion is for progress and actions. Indigo marks mistakes, always alongside a ✕; green marks the right choice in Reverse, with a 〇.
- **Motifs**: *Ensō* brush circle, *hanko* seals, karuta cards, the *hanamaru* and sakura petals.
- **Type**: Klee One (handwritten kana), Zen Kaku Gothic New (interface), Shippori Mincho (serif kana), loaded from Google Fonts with system fallbacks.
- **Small Screens**: Below 700px the navigation moves to a bottom bar and Settings becomes a bottom sheet.
