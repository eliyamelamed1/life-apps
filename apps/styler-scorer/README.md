# Styler scorer

Scores an outfit `{t, l, b, s}` (tee, layer, bottoms, shoes) from the Styler wardrobe. `>= 3.5` is a green "great match".
Rules: light/dark contrast, color wheel, texture, formality, patterns, shoes, weather band, everyday vs trip mode, and the user's learned likes and dislikes.

```js
import { createScorer } from './scorer.js'
const { scoreLook } = createScorer({ mode: 'day', band: 'mild' })
const why = []
scoreLook({ t: 'T04', l: 'K03', b: 'J05', s: 'S02' }, why) // 8, why = reasons
```

`npm test` runs the tests.
