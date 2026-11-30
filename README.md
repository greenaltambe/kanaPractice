# Kana Practice

A fast, zero-click, keyboard-only Japanese Kana drill app inspired by the DJT Guide kana drill, designed to build instant visual-to-phonetic muscle memory.

---

## Features

- **Full 250-Kana Inventory**: Complete Hiragana, Katakana, Dakuten, Handakuten, Yōon, and extended foreign Katakana (`vi`, `ti`, `fa`, `wi`, `di`, `she`, `che`, `je`, etc.).
- **Zero-Click Keyboard Flow**: Keystrokes are validated instantly as you type with zero advance latency—no `Enter` key required.
- **Micro-Leitner Dynamic Spaced Repetition**: In-session 5-box Leitner engine that adapts in real time to your speed and accuracy.
- **Confusable Pair Detection**: Mixing up visually similar characters (e.g. `シ` vs `ツ`, `ソ` vs `ン`, `わ` vs `れ`) shows the counterpart card next.
- **Current-Stage Focus**: In Guided Mode, about 60% of cards come from the kana you are still learning.
- **Review Over Days**: Kana you haven't seen for a while come back more often, sooner for the ones you know less well.
- **Weak Kana Drill**: One tap practices your ten least accurate kana.
- **Word Reading**: Everyday words spelled with the kana you have unlocked, including small `っ` and long vowels, with their meanings.
- **Reverse Mode**: See the romaji and pick the kana from six choices, including look-alikes.
- **46 Bite-Sized Stages**: Carefully paced 3–9 character stages across both Hiragana and Katakana to eliminate cognitive overload.
- **Speech & Audio**: Browser Web Speech API native Japanese pronunciation (`ja-JP`) and Web Audio sound feedback.
- **Japanese Design**: Vermilion on warm paper, a brush circle whose outer ring tracks your current row, red seals for finished rows and a wave pattern. Light and dark themes, custom SVG icons, and layouts for phones and desktops.
- **Analytics & Heatmap**: Live CPM speed, streak counters, mistake patterns, and accuracy heatmap, with JSON backup and restore.

---

## Keyboard Controls

| Key | Action |
| :--- | :--- |
| `Space` | Start practice |
| `Esc` | Stop practice / Close settings / Leave analytics |
| `a-z` | Type romaji (advances automatically on correct match) |
| `Enter` | Show the answer (counts as a miss); press again to skip |
| `1`-`6` | Choose a kana in Reverse mode |
| `Backspace` | Edit your input |

---

## Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) (v20+)
- [pnpm](https://pnpm.io/) (version pinned in `package.json`)

### Installation & Development

```bash
# Clone the repository
git clone <repository-url>
cd kanaPractice

# Install dependencies
pnpm install

# Run development server
pnpm dev
```

Open `http://localhost:5173` in your browser.

### Testing & Production Build

```bash
# Run unit tests
pnpm test

# Build for production
pnpm build

# Preview production build locally
pnpm preview
```

---

## Documentation

Detailed architectural and curriculum references are available in [`docs/`](docs/):

- [Architecture & Engine Overview](docs/architecture.md): Micro-Leitner engine, scoring, weighted random selection, and store state machine.
- [Curriculum & Stages](docs/curriculum.md): Full 46-stage breakdown and unlock criteria.
- [Dataset Specification](docs/dataset.md): 250 kana items, accepted romanization spellings, and confusable groupings.
- [Roadmap & TODO](TODO.md): Possible future enhancements (audio drill, stroke order).
