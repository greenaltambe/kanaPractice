# UI design: what we took from Duolingo

The look stays ours (vermilion, sumi ink, the brush circle). The interaction model borrows from Duolingo.

| Aspect | Duolingo | Kana Practice |
|---|---|---|
| Navigation | Side rail, bottom bar on phones | Same: Learn and Analytics |
| Home | Winding path of lessons under unit banners | `LessonPath`: one node per stage, with its kana underneath |
| Shape and depth | Rounded, with a solid lip that presses down | `--edge` shadows on buttons, tiles and nodes |
| Type | Heavy rounded sans | M PLUS Rounded 1c; Klee One for kana |
| Colour | One action colour, gold for mastery | Vermilion for actions, gold for mastery, indigo for mistakes |
| Feedback | Immediate, animated, with sound | Pop on each card, "+1", shake and vibrate on a miss |
| Lesson chrome | Close button, progress bar, streak | Same; the bar shows row progress, or the daily goal |
| Motivation | Day streak, daily goal, end-of-lesson screen | `DailyProgress`, `Summary`, confetti on unlocks |
| Character | Mascot that reacts | Koro, an original daruma |
| Characters page | Tap a tile to hear it, strength bar, gold tiles | Same, plus a slow replay |
| Motion safety | | All animation stops under "reduce motion" |

Left out: hearts, gems, leagues and shop. They need accounts or limit practice.
