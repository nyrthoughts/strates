# How to write a 3D scene

Each lesson has one scene in `lib/studio/scenes/<id>.js`. The scene plays next to the text. The learner is curious, has no background in computing, and sees each picture for a few seconds.

A scene succeeds when a learner who watches it with the sound off can answer the lesson's question.

Read two finished scenes before you write one: `1-5.js` (machines on a floor) and `4-2.js` (a calculation on an upright panel).

## Method

1. Read the lesson in both languages: `sections`, `example`, `lab`, `quiz`. Read its opening question in `lib/introductions.ts`.
2. Write the one sentence the learner must remember. Everything in the scene serves it.
3. Take the numbers from the lesson's `example`. Use small numbers the learner can recompute.
4. Write the beats as a list of sentences. For each one, write what moves on screen. If nothing moves, cut the beat or find its movement.
5. Choose one layout that holds the whole story. Then write the code.
6. Look at the pictures, not only at the reports. Fix, then look again.

## Structure

```js
export default function scene(kit) {
  const { t, n, colors: c, mix, stagger, bump } = kit
  const box = kit.block({ at: [0, 0.5, 0], size: [2, 1, 1], color: c.memory, text: 'RAM' })
  return {
    steps: [
      {
        title: t('English title', 'Titre français'),
        beats: [{ shot: { on: [box], yaw: -10, pitch: 24 }, say: t('…', '…') }],
      },
    ],
    explore: [2, 1, 1],
    hint: t('…', '…'),
    buttons: [{ label: t('…', '…'), on: () => false, run() {} }],
    reset() {},
    update(k) {},
  }
}
```

| Field | Meaning |
| --- | --- |
| `steps` | One step per reading section of the lesson, in the same order. Step i shows what section i explains. The page plays step i while the learner reads section i, then holds its final picture. |
| `beats` | Two to five per step. A beat is one sentence and the movement that shows it. |
| `shot` | Camera for this beat. Without one, the camera stays where it was. The first beat needs one. |
| `update(k)` | Describes the picture at one instant. It runs on every frame, after every item has returned to its resting state. |
| `explore` | `[step, beat, k]`: the picture on screen when the learner tries the buttons. Usually the final result. |
| `hint` | One or two sentences: what to try, and what to predict first. |
| `buttons` | Two to four experiments. An optional `ready()` keeps a button disabled until the learner can use it. |
| `reset()` | Puts the learner's changes back. |

The first picture (`t = 0`) is visible while the learner answers the opening question. It must set the scene without giving the answer.

The final picture of the last step shows the complete calculation of the `example`, readable without the animation.

## Time

`k(step, beat, from, to)` goes from 0 to 1, with a soft start and end. It is 0 before the beat and stays 1 after it. `from` and `to` select a part of the beat.

```js
const arrive = k(1, 0, 0.2, 0.6)
token.place(wire.at(arrive)).fade(k(1, 0, 0.15, 0.2))
```

| Call | Result |
| --- | --- |
| `k.raw(step, beat, from, to)` | The same, linear. Use it inside `bump()` and `flow()`. |
| `k.on(step, beat?)` | True during this step or beat. |
| `k.since(step, beat?)` | True once this beat has started. |
| `k.step`, `k.beat`, `k.k` | Current step, beat, and progress of the beat. |
| `k.seconds` | Seconds since the start of the scene. Use it for a slow idle movement. |

Rules:

- Never keep a value from one frame to the next. `update()` computes everything from `k` and the learner's settings. Scrubbing backwards must show the same pictures.
- Use `kit.smooth(value)` for a learner setting: `.to(v)` glides, `.set(v)` jumps, `.value` is the current value, `.target` the chosen one.
- Start the main movement at about 15% of the beat and finish it by 85%. The learner reads first, then sees the result at rest.
- One main movement at a time. If two things move, one causes the other.
- Nothing teleports. An object travels, grows, or fades.
- A value that travels leaves from the block that holds it and arrives in the block that receives it. The receiver changes when the value lands, not before.

## Picture

- Prefer an upright panel (`kit.wall`) with text on `face: 'front'` for calculations, tables, pipelines and charts. Use yaw −15 to 15 and pitch 5 to 12. Read it left to right, or top to bottom.
- Use a floor (`kit.floor`) with text on top faces for machines and places. Use pitch 35 to 60, or the text on top becomes unreadable.
- Three to seven objects matter in one picture. Dim the rest with `kit.focus(amount, ...keep)`.
- Depth must carry meaning or readability: thickness, stacking, layers in front of a panel, height as a quantity.
- A quantity is a height, a length or a count, and its scale is honest. If a bar is twice as tall, the number is twice as large. State the scale when you cannot respect it.
- Show the number next to the object, with its unit.
- Do not write a paragraph in the scene. The caption is under the picture already.
- Keep the final numbers visible. Do not remove an operand before the learner has seen the result.
- Use real shapes when they help recognition: a screen, a rack, a robot arm, a photo made of pixels, a book, a chessboard of cells. Build them from a few blocks. An analogy from daily life is welcome if it stays true.
- Text inside the picture stays short, in the language of the page. Technical names (GPU, Q, K, V) stay as they are.

Colors have one meaning in the whole course:

| Color | Meaning |
| --- | --- |
| `value` amber | a number that travels or changes |
| `compute` green | circuits that calculate, and correct results |
| `memory` blue | anything that stores |
| `weight` purple | learned parameters |
| `alert` red | waiting, waste, error |
| `base`, `deep`, `plate` | inactive block, recess, ground |
| `metal`, `copper` | physical materials |
| `text`, `muted` | labels |

## Camera

`{ on: [...], yaw, pitch, pad }`. The camera fits everything listed in `on`, at rest, in any window shape. List items, arrays of items, or a box `[x0, y0, z0, x1, y1, z1]`. A label in `on` stays fully visible, so list the labels of the current step.

- Two to four shots per scene are enough. Reuse the same object for the same shot.
- Move the camera at the start of a beat, for a reason: get closer to read, or step back to compare.
- Stay on the same side of the scene.
- A large panel on a phone gets small text. Frame only the part in use for each step.

## Words

- Caption: one or two short sentences, 60 to 130 characters, 150 at most. Say what happens and why it matters. Put the key term or the result in `**bold**`.
- The caption describes the current movement. It does not announce the next one.
- Plain words first, then the technical term. Define a term the first time it appears.
- French: address the learner with « tu ». Use a space before `:`, `;`, `?`, `!`, `%`. Use « ». Use `n()` for numbers so that decimals get a comma.
- English: plain and direct. Not a word-for-word copy of the French.
- No dash as punctuation, no emoji, no exclamation mark, no « imagine que ». No teasing questions.
- A title names the idea in at most 42 characters.
- Every number in a caption is on screen, and the reverse is true for results.

## Buttons

- Each button changes a cause and shows its effect. Good: "Double the batch". Bad: "Show the result".
- `run()` changes a setting, then calls `kit.say(message)`. The message says what changed and why, with the numbers.
- `on()` returns true while the setting is active, so the learner sees which choice is current.
- Call `kit.play(step, beat)` first when the effect needs the animation again. Call `kit.goto(step, beat, k)` to jump to a picture. Both clear the message, so call `kit.say()` last.
- Every number on screen follows the setting. Compute it in `update()`.
- Include one setting that breaks the idea or reaches its limit.

## Building blocks

Positions are `[x, y, z]`: x to the right, y up, z towards the viewer. A scene is about 8 to 14 units wide.

| Call | Builds |
| --- | --- |
| `kit.block({ at, size: [w, h, d], color, text, face, textSize, textColor, round, radius, metal, rough })` | A box, or a cylinder with `round: true`. `face` is `'top'` (default) or `'front'`. Text shrinks to fit. `\n` makes two lines. |
| `kit.ball({ at, r, color })` | A sphere. |
| `kit.label({ at, text, size, style, anchor, color, to })` | Text with a constant size on screen. `size`: `s`, `m`, `l`, `xl`. `style`: `pill`, `plain`, `solid`. `anchor`: `center`, `bottom`, `top`, `left`, `right`, the side that touches `at`. To change it later, call `label.pivot.set(x, y)`. Near the edge of the picture a label slides back inside. `to` draws a thin line to a point. |
| `kit.token({ at, text })` | A solid amber tag for a number that travels. |
| `kit.path(points, { color, width, arrow, smooth, beads, beadColor })` | A line or a pipe. |
| `kit.cells({ at, cols, rows, layers, size, gap, color, plane })` | Many identical cells in one draw call. `plane: 'wall'` stands upright, row 0 on top. |
| `kit.plot({ at, w, h, x: [min, max], y: [min, max], logX, logY, xLabel, yLabel, xTicks, yTicks })` | Upright axes. `p(x, y)` gives a position, `curve(fn or points, options)` a path, `dot(x, y)` a ball. |
| `kit.group({ at, parent })` | A holder. Moving or fading it moves or fades its children. Children pass `parent: group`. |
| `kit.floor({ w, d, y, at: [x, z] })`, `kit.wall({ w, h, z, at: [x, y] })` | Ground and back panel. |
| `kit.custom(mesh, { at })` | Your own three.js mesh with a `MeshStandardMaterial`. Import what you need from `three`. |

A label text can mix colors: `[['73%', c.compute], ' of the total']`.

Every item accepts `at`, `turn`, `parent`, `pick`, and has these methods, all chainable:

| Method | Effect |
| --- | --- |
| `.move(x, y, z)` | Offset from rest. |
| `.place(x, y, z)` | Absolute position. Also takes a point from `path.at(k)`. |
| `.lift(y)` | Adds height to the current position. |
| `.turn(x, y, z)`, `.size(k)` | Rotation and scale from rest. |
| `.fade(k)` | Opacity. 0 hides the item. |
| `.glow(k)` | Lights it up. |
| `.tone(color, k)` | Blends towards a color. |
| `.dim(k)` | Pushes it to the background. |

Specific methods:

| Item | Methods |
| --- | --- |
| block | `.write(text)` changes its text, `.stretch(k)` grows it from the bottom, `.top` is the position of its top |
| label | `.write(text, color)` |
| path | `.draw(k)` reveals it, `.at(k)` gives a point, `.flow(trips)` moves its beads |
| cells | `.set(i, { color, amount, offset, scale, stretch })`, `.home(i)`, `.index(col, row, layer)` |

Helpers: `mix(a, b, k)`, `clamp(x, a, b)`, `ease(k)`, `stagger(k, i, n, overlap)` for items that start one after the other, `bump(k, edge)` for a highlight that rises and falls, `n(value, digits)` for numbers in the page's language, `t(en, fr)`.

Call `write()` on every update when a text depends on time. Without a call, the text returns to its first value.

`pick: key` on an item makes it clickable. Then add `pick(key, cellIndex)` to the scene.

## Checks

The tools need the dev server on port 4400 and Playwright.

```bash
npm run dev -- --port 4400
node --check lib/studio/scenes/4-2.js
SCENES=4-2 node --experimental-strip-types --test tests/scenes.test.mjs
node tools/shoot.mjs 4-2 --lang fr --buttons --out shots
node tools/shoot.mjs 4-2 --lang en --size 647x326 --out shots
node tools/shoot.mjs 4-2 --lang fr --size 368x286 --out shots
node tools/shoot.mjs 4-2 --lang en --size 368x286 --out shots
node tools/motion.mjs 4-2
node tools/overview.mjs 4-2 --lang fr --out shots
node tools/posters.mjs 4-2
node tools/tour.mjs
```

- The contract test passes.
- `shoot.mjs` reports no text note and no error, in both languages and in the three sizes. A note that says `fading at the edge` is normal. It writes one sheet per step with two pictures per beat, and one sheet for the buttons.
- `motion.mjs` reports no frozen beat. A `!` marks a sudden change: check that it is wanted.
- `overview.mjs` puts every beat of a scene on one page. Without an ID it covers the whole course.
- `posters.mjs` redraws the thumbnails of the course index. Run it last.
- `tour.mjs` records the video tour in both languages, in about a minute. Run it after changing a scene that the tour shows: the list is at the top of the file. It needs ffmpeg.
- You have looked at every sheet. A clean report does not mean a clear picture.

Common problems:

| Symptom | Fix |
| --- | --- |
| A label covers another one | Move one of them, shorten it, or fade the older one out |
| Tiny text | Frame a smaller area, enlarge the block, or use a label |
| Flat or grey picture | Color only what matters, dim the rest, add thickness |
| Large empty area | Fit the layout to a 1.7 to 1 picture |
| Same picture for two beats | Merge them, or find the movement of the second one |
| A block hides another one | Change the yaw, or move it in front of the panel |
