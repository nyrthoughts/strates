# Strates

Learn how an AI system works by following a value from a register to a language model and a rack of GPUs.

Strates is a browser-based course in English and French. Its 12 modules contain 54 interactive lessons, 114 graded calculations, 12 case studies and a serving capstone. You can run the full course without a GPU server or an API key.

![A three-dimensional CPU with two loaded registers. The sum is available before the store instruction.](docs/computer.png)

## Run it locally

Use Node.js 22.13 or later and npm. Run the following commands from the repository root.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Choose **FR** or **EN** to change language while keeping the current lesson. The language travels in the URL. Both editions use the same browser notebook on that origin.

```sh
npm test
npm run build
npm run preview
```

The build runs the TypeScript checker and writes a static site to `dist/`. Serve it from the root of a domain. Navigation uses URL fragments. The challenge generator runs inside the browser in this distribution.

## First experiment

1. From **Course**, choose **Inside a computer**. Change the value at address 21.
2. Predict the contents of register A and memory address 22 immediately after the addition.
3. Choose **Pause before STORE**. Compare the register with the memory cell. Finish the program.
4. Open **Measure**. Double the clock frequency. Now change the cost of a cache miss. Which assumption made the first prediction work?
5. Tomorrow, draw the path from memory to the arithmetic unit without reopening the animation. Check the drawing after you finish.

You can spend several sessions on one lesson. **Learn** includes worked examples, common mistakes and guided readings. Predict an outcome before opening a source. Use its diagram or passage to check the prediction. Close it and solve a different case. **Practice** gives numerical feedback and a separate self-explanation prompt. **Review** brings completed lessons back at increasing intervals. These choices draw on the [IES practice guide on organizing study](https://ies.ed.gov/ncee/wwc/PracticeGuide/1).

## Experiments to try

Append a fragment to your local URL. Lesson IDs stay stable when the recommended order changes.

| Start | Experiment | What to explain afterwards |
| --- | --- | --- |
| `#cours/1-1` | Build a byte and trace a CPU instruction | How the same bits acquire different meanings |
| `#cours/9-1` | Change transistor states and a power budget | How switching activity turns into heat and limits rack count |
| `#cours/2-1` | Assemble a GPU package and vary lane count | Why additional lanes can sit idle |
| `#cours/3-1` | Compare the memory and compute timelines | Which improvement can reduce elapsed time |
| `#cours/10-1` | Follow gradients and test a model on unseen data | Why a hidden layer, a convolution or a tree changes the available decision rules |
| `#cours/4-2` | Change a key and inspect a causal mask | What a token can see and how the values mix |
| `#cours/5-1` | Step along a loss curve and inspect optimizer state | How training differs from inference |
| `#cours/11-1` | Trace tokenization, decoding, preference learning and retrieval | Where to measure errors before changing a model |
| `#trainer` | Train a word bigram with gradient descent | How the immediately preceding word limits prediction |
| `#cours/12-1` | Change image patches and visual context | How vision encoders, language decoders and denoisers differ |
| `#cours/6-1` | Follow shards around a ring | When synchronization outweighs faster computation |
| `#cours/7-1` | Schedule requests and share cache blocks | How throughput, latency and memory compete |
| `#cours/8-1` | Delay an observation in a virtual robot | Why the right prediction can arrive too late |
| `#projet` | Size a simulated inference service | Which measurement could overturn a capacity plan |

## What is real in the lab?

The tiny trainer updates 81 logits using full-batch gradient descent. The data consists of fictional price records. Compare training loss, held-out loss and loss on the price token alone. Reordering two fields changes how much the preceding word reveals. This one-token model isolates a limitation that motivates longer context. It has no attention mechanism.

The other labs use numerical models and purpose-built illustrations. For example, the CPU executes a four-instruction trace, and the diffusion scene uses a known picture with synthetic noise. Device bandwidths and service prices are scenario inputs. Validate performance claims on real equipment before using them to size a system.

## Continue with implementation work

These independent courses address different outcomes. The links are reading suggestions. Strates has no university affiliation or credential.

| Course | Next project after Strates |
| --- | --- |
| [MIT 6.004](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/) | Implement the datapath behind an instruction and verify its control signals. |
| [MIT 6.S191](https://introtodeeplearning.com/) | Train a neural network and evaluate its errors on real data. |
| [Stanford CS336](https://cs336.stanford.edu/) | Implement a tokenizer and a Transformer. Profile GPU kernels and measure distributed training efficiency. |
| [Harvard CS50 AI](https://cs50.harvard.edu/ai/) | Write Python programs for search, probabilistic reasoning and optimization. |

## Source map and privacy

- `lib/course` contains lessons, worked examples, answer keys and lab functions. The original modules have parallel English files under `en`.
- `lib/studio` builds Three.js scenes. The renderer also supports a canvas projection when WebGL is unavailable.
- `lib/bigram.js` computes loss, updates weights and samples a continuation. `components/Trainer.tsx` renders its probability table and curves.
- `app/api/defis/route.ts` generates numeric questions. The static app calls it directly with a Web Request object.
- `tests` checks bilingual parity, quantitative examples, training and challenge validation.

Notes and progress stay in local browser storage. The notebook can export a JSON file. Clearing site storage can erase this work. The reading links open third-party sites. Optional narration uses the browser's speech synthesis service, which may use a network voice.

See [media credits](docs/credits.md) for the photographs and font.
