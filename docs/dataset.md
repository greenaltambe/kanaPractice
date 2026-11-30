# Kana Dataset Specification

This document details the complete 250-character dataset, acceptable romanization variants, and confusable character clusters.

---

## 1. Character Inventory

The dataset contains **250 total characters**:
- **Hiragana**: 107 characters
  - 46 Gojūon (base sounds)
  - 20 Dakuten (voiced)
  - 5 Handakuten (plosive)
  - 36 Yōon (digraphs/contracted sounds, including `dya`, `dyu`, `dyo`)
- **Katakana**: 143 characters
  - 46 Gojūon
  - 20 Dakuten
  - 5 Handakuten
  - 36 Yōon (including `ヂャ`, `ヂュ`, `ヂョ`)
  - 36 Extended Katakana (foreign loan syllables: `va`, `ti`, `fa`, `wi`, `di`, `she`, `che`, `je`, `tsa`, etc.)

---

## 2. Romanization & Input Permissiveness

Japanese romanization systems (Hepburn, Nihon-shiki, Kunrei-shiki) often map the same sound to different Latin spellings. These are all the kana that accept more than one. The first spelling is the one shown after a mistake.

| Kana | Accepted Inputs |
| :--- | :--- |
| **し / シ** | `shi`, `si` |
| **ち / チ** | `chi`, `ti` |
| **つ / ツ** | `tsu`, `tu` |
| **ふ / フ** | `fu`, `hu` |
| **を / ヲ** | `wo`, `o` |
| **ん / ン** | `n`, `nn` |
| **じ / ジ** | `ji`, `zi` |
| **ぢ / ヂ** | `di`, `ji`, `dzi` |
| **づ / ヅ** | `du`, `zu`, `dzu` |
| **しゃ / シャ** | `sha`, `sya` |
| **しゅ / シュ** | `shu`, `syu` |
| **しょ / ショ** | `sho`, `syo` |
| **ちゃ / チャ** | `cha`, `tya`, `cya` |
| **ちゅ / チュ** | `chu`, `tyu`, `cyu` |
| **ちょ / チョ** | `cho`, `tyo`, `cyo` |
| **じゃ / ジャ** | `ja`, `zya`, `jya` |
| **じゅ / ジュ** | `ju`, `zyu`, `jyu` |
| **じょ / ジョ** | `jo`, `zyo`, `jyo` |
| **ぢゃ / ヂャ** | `dya`, `ja` |
| **ぢゅ / ヂュ** | `dyu`, `ju` |
| **ぢょ / ヂョ** | `dyo`, `jo` |
| **ティ** | `ti`, `thi` |
| **トゥ** | `tu`, `twu` |

---

## 3. Visual Confusables (`src/lib/data/confusables.js`)

Certain kana are easily mistaken for each other. If you answer one with the reading of another character in the same cluster, and that character is in the current practice pool, it is shown next.

### Katakana Clusters
- `シ` (shi), `ツ` (tsu), `ソ` (so), `ン` (n)
- `ワ` (wa), `ウ` (u), `フ` (fu)
- `ヌ` (nu), `ス` (su)
- `ク` (ku), `タ` (ta), `ケ` (ke)
- `コ` (ko), `ユ` (yu)
- `ナ` (na), `メ` (me)
- `ア` (a), `ヤ` (ya), `マ` (ma)
- `テ` (te), `ラ` (ra)
- `チ` (chi), `テ` (te)
- `シェ` (she), `チェ` (che), `ジェ` (je)
- `ティ` (ti), `ディ` (di)
- `トゥ` (tu), `ドゥ` (du)
- `ツァ` (tsa), `ファ` (fa)

### Hiragana Clusters
- `は` (ha), `ほ` (ho), `ま` (ma)
- `わ` (wa), `れ` (re), `ね` (ne)
- `ぬ` (nu), `め` (me)
- `る` (ru), `ろ` (ro)
- `き` (ki), `さ` (sa)
- `い` (i), `り` (ri)
- `あ` (a), `お` (o)
- `ち` (chi), `ら` (ra)

---

## 4. Practice Words (`src/lib/data/words.js`)

Everyday Japanese words with short English meanings, used by Word reading. A word is offered once all its kana are unlocked. Each is 2 to 6 characters long. The tests check that every word can be spelled from the dataset.

