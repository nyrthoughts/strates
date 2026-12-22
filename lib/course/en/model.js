export const model = [
  {
    title: 'The Transformer',
    intro:
      'Follow a sentence through the layers. Calculate what the model reads, what it can retain and the cost of one more word.',
    caseTitle: 'Can the cache outweigh the model?',
    brief:
      'A hypothetical model has exactly 70 billion FP8 parameters, 80 layers and 8 key/value heads per layer. Each head uses 128 BF16 numbers for its key and another 128 for its value. You serve 32 independent conversations of equal length. Use decimal GB and ignore metadata.',
    steps: [
      [
        'Each conversation receives one more token. By how many bytes does the cache grow across the batch?',
        'Distinguish the two vectors, key and value, from the two bytes used by each BF16 number.',
        'One layer adds 2 × 8 × 128 × 2 = 4,096 bytes per conversation. All 80 layers add 327,680 bytes. Across 32 conversations, the batch grows by 10,485,760 bytes. Users share weights. Here each has a separate cache.',
      ],
      [
        'Find the smallest whole number of tokens per conversation at which the cache outweighs the model weights. Can you reach that point on an 80 GB GPU?',
        'The theoretical threshold compares cache size with weight size. The device must hold both simultaneously.',
        'The weights occupy 70,000,000,000 bytes. Dividing by 10,485,760 gives 6,675.72. At 6,675 tokens the cache occupies 69.992448 GB. At 6,676 it reaches 70.00293376 GB. An 80 GB GPU leaves just 10 GB for everything else, enough for at most 953 tokens per conversation. Buffers lower that limit further.',
      ],
      [
        'Another architecture stores a compressed vector of 512 numbers and a positional key of 64 numbers per layer per token, both in BF16. Estimate its cache size at 6,676 tokens.',
        'The 512 numbers encode keys and values jointly. The other 64 carry position information.',
        '32 × 6,676 × 80 × (512 + 64) × 2 = 19,688,325,120 bytes, or 19.69 GB. With 70 GB of weights you would still need about 89.69 GB before buffers. This illustrates multi-head latent attention, or MLA. Changing the architecture also requires compatible weights.',
      ],
      [
        'A team proposes FlashAttention to fit the original model at 6,676 tokens on an 80 GB GPU. Which measurement is missing from their argument?',
        'Separate persistent storage from peak working memory. Revisit this question after the FlashAttention lab in the next module.',
        'The weights and standard cache already exceed 140 GB. FlashAttention cuts memory traffic and temporary attention arrays while preserving keys and values for reuse. Measure peak usage separately for weights, cache, reserved space and buffers. Reduce batch size, limit context length, compress the cache or distribute the data.',
      ],
    ],
    lessons: [
      {
        title: 'From token to contextual vector',
        lead: '“He deposits a check at the bank.” “She works at a bank of rare seeds.” If both sentences use the same token for “bank”, when can its meaning change?',
        sections: [
          [
            'Use an ID to look up a row',
            'A tokenizer assigns each token an ID. Suppose “bank” has ID 17. The model looks up row 17 of a table of learned numbers. That row, called an **embedding**, is the starting vector. ID 18 could represent a comma. Adjacent IDs tell you nothing about meaning.',
            'With V vocabulary entries and d coordinates per row, the table holds V × d numbers. For a text of T tokens, gather T rows in a T × d array. A repeated ID reads the same row again. Each occurrence then has a separate slot.',
          ],
          [
            'Transform each row',
            'The Transformer here is a causal decoder. It predicts what comes next from available tokens. Each layer has two main operations. Attention brings information from permitted positions into a row. A small neural network then applies the same transformation to each row independently of its neighbors.',
            'At “bank” the first sentence already gives access to “check”. In the second, “seeds” still lies ahead. The model can associate the two words at the position of “seeds”. This matters when you look for the row that carries a particular piece of information.',
          ],
          [
            'Keep a path for the input',
            'In a LLaMA-style architecture, each operation receives a normalized row. **RMSNorm** divides each coordinate by the square root of the mean of squared coordinates, with a small constant under the root to avoid division by zero. A learned coefficient per coordinate then rescales the result. This stabilizes the scale of values entering the computation.',
            'Add the output of each operation to its original input. This addition is a **residual connection**. Write y = x + attention(norm(x)), then z = y + network(norm(y)). The direct path carries x through even when the correction is zero. Input and output widths must match for that addition.',
          ],
          [
            'Return to the vocabulary',
            'After the last layer and a final normalization, the last row produces a score for each possible token. These scores are **logits**. Softmax converts them to probabilities. The software then selects a token, for example by sampling from that distribution.',
          ],
        ],
        example: [
          'Trace one row on paper',
          'Start with x = [3, 4]. Ignore the small constant and set the learned coefficients to 1. The mean square is (9 + 16) ÷ 2 = 12.5. Its square root is about 3.536. The branch therefore receives roughly 0.849 in the first coordinate and 1.131 in the second.',
          'Suppose that branch returns the correction [−1, 2]. Residual addition gives [3 − 1, 4 + 2] = [2, 6]. The model keeps the original row available for the addition.',
        ],
        trap: 'Numbers in the table are shared parameters. Intermediate rows computed for your text are activations. Texts of different lengths require different activation storage even when all parameters stay fixed.',
        lab: {
          title: 'Measure the table and the text',
          task: 'Predict which memory cost will double when you move from 512 to 1,024 tokens, then when you double the vocabulary from 32,000 to 64,000 entries. Keep 1,024 coordinates per row.',
          controls: [
            ['Length', 'tokens', 128, 4096, 128, 512],
            ['Vocabulary', 'thousand', 8, 128, 8, 32],
            ['Width', 'coords', 256, 4096, 256, 1024],
          ],
          calc: (t, v, d) => [(t * d * 2) / 1e6, (v * 1000 * d * 2) / 1e6, t * d],
          metrics: [
            ['Text rows', 'MB'],
            ['Full table', 'MB'],
            ['Text values', 'numbers'],
          ],
          explain: (t, v, d) =>
            'The text gathers ' +
            t +
            ' rows of ' +
            d +
            ' BF16 numbers. The table retains all ' +
            (v * 1000).toLocaleString('en-US') +
            ' rows. Each number takes two bytes. We count one copy of the text rows before any further layers.',
          answer:
            'The text grows from 1.048576 to 2.097152 MB. The table stays at 65.536 MB while vocabulary size is fixed. At 64,000 entries it grows to 131.072 MB without changing the cost of the 1,024 text positions.',
        },
        quiz: [
          [
            'A table has 12,000 entries of 256 FP8 numbers each. What is its size in decimal MB, excluding metadata?',
            3.072,
            'MB',
            'An FP8 number occupies one byte.',
            '12,000 × 256 × 1 ÷ 1,000,000 = 3.072 MB.',
          ],
          [
            'A row starts at [5, 7]. Attention adds [−2, 4], then the network adds [1, −3]. What is the final second coordinate?',
            8,
            '',
            'Add each coordinate independently.',
            'The second coordinate goes from 7 to 11, then from 11 to 8.',
          ],
        ],
        recall: [
          'How can the same token end up with two different vectors?',
          'The table supplies the same initial row. Position and available context change the corrections that layers add to it.',
        ],
        terms: [
          ['Embedding', 'A learned vector retrieved from a token ID.'],
          ['Activation', 'An intermediate value computed for a particular input.'],
          ['Residual connection', 'Addition of a branch input to its output.'],
          ['RMSNorm', 'Normalization based on the root mean square.'],
          ['Logit', 'A score before conversion to a probability.'],
        ],
        refs: [
          ['Touvron et al. · LLaMA architecture', 'https://arxiv.org/abs/2302.13971'],
          ['Zhang and Sennrich · RMSNorm', 'https://arxiv.org/abs/1910.07467'],
        ],
      },
      {
        title: 'How attention selects its sources',
        lead: 'In “Leo calls Ines because he…”, how much information can a position draw from “Leo”? Reproduce one attention head with two possible sources.',
        sections: [
          [
            'Build three vectors from each row',
            'A **head** is a computational branch that combines text positions. Each row goes through three learned matrix multiplications. The first produces a query Q, what this position seeks. The second produces a key K, what other positions compare with their queries. The third produces a value V, the content to transmit.',
            'Imagine searching two index cards. Compare the query with the titles to assign a weight to each card. Then mix the text on the cards. In the model, both titles and text are vectors. Several heads can extract different information from the same passage.',
          ],
          [
            'Compute scores and preserve order',
            'For position i and source j, take the dot product of Qᵢ and Kⱼ. Divide by √d, where d is their number of coordinates. Scaling limits the spread of scores for wide vectors. A **causal mask** excludes j when j exceeds i. A position can generally read its own key.',
            'With **RoPE**, the model rotates coordinate pairs in Q and K before comparing them. For a given pair the angle depends on position. Rotate both vectors by the same angle and the dot product stays unchanged. The difference between rotations therefore encodes relative position. The mask still decides which positions are visible.',
          ],
          [
            'Turn scores into shares',
            'For each permitted score s, compute exp(s), a positive number equal to 1 at s = 0 and about 2.718 at s = 1. Divide each result by their sum. This function, **softmax**, yields shares that sum to 1. Adding the same constant to every score preserves all shares.',
            'Each head multiplies each value V by its share and adds the results. The model concatenates the head outputs. An output projection O, another learned matrix, mixes them back to the original row width before residual addition.',
          ],
        ],
        example: [
          'Two sources, one coordinate',
          'For “he”, suppose Leo gets a scaled score of 1 and Ines gets 0. Their shares are 2.718 ÷ (2.718 + 1) and 1 ÷ (2.718 + 1), about 73.1% and 26.9%.',
          'With a value of 10 for Leo and 2 for Ines, the output is about 0.731 × 10 + 0.269 × 2 = 7.85. The next word lies in the future, so the mask excludes it before the shares are computed. If the mask also hid Leo, the output would equal 2.',
        ],
        trap: 'A large attention share alone cannot explain a final answer. Consider the transmitted value, the output projection, other heads and all subsequent layers.',
        lab: {
          title: 'Mix two memories',
          task: 'The values are 2 and 10. Predict the output for equal scores. Raise the second score to 2, then add 3 to both scores. What stays invariant?',
          controls: [
            ['Score B', '', -5, 5, 0.5, 0],
            ['Score A', '', -5, 5, 0.5, 0],
            ['Value B', '', 0, 20, 1, 10],
          ],
          calc: (b, a, v) => {
            const p = 1 / (1 + Math.exp(a - b))
            return [2 * (1 - p) + v * p, 100 * p, 100 * (1 - p)]
          },
          metrics: [
            ['Mixture', ''],
            ['B share', '%'],
            ['A share', '%'],
          ],
          explain: (b, a, v) =>
            'B receives ' +
            (100 / (1 + Math.exp(a - b))).toLocaleString('en-US', { maximumFractionDigits: 2 }) +
            '% of the total. Multiply that share by ' +
            v +
            ' and the remaining share by 2. The score gap B − A is ' +
            (b - a).toLocaleString('en-US') +
            '.',
          answer:
            'Equal scores give equal shares and an output of 6. With A = 0 and B = 2 the output reaches about 9.046. A = 3 and B = 5 give the same result. The factor exp(3) cancels in the division.',
        },
        quiz: [
          [
            'A query and key each have 16 coordinates. Their dot product is 20. What is the scaled score?',
            5,
            '',
            'Divide by the square root of 16.',
            'The square root of 16 is 4. The score is 20 ÷ 4 = 5.',
          ],
          [
            'Three positions have equal scores. The mask excludes the last. Their values are 4, 12 and 90. What does the head output?',
            8,
            '',
            'Normalize over visible positions only.',
            'The first two positions each receive 50%. Their mean is 8.',
          ],
        ],
        recall: [
          'What roles do K and V play?',
          'K determines a source’s share in relation to Q. V supplies the content weighted by that share.',
        ],
        terms: [
          ['Attention head', 'A branch that weights information from visible positions.'],
          ['Q, K, V', 'Query, key and value. Q and K set the weight of each V.'],
          ['Softmax', 'A function that converts scores to positive shares summing to 1.'],
          ['RoPE', 'Position encoding by rotating pairs of query and key coordinates.'],
          ['Causal mask', 'A rule that prevents each position from reading subsequent positions.'],
        ],
        refs: [
          ['Vaswani et al. · Attention and causal masking', 'https://arxiv.org/abs/1706.03762'],
          ['Su et al. · RoFormer and RoPE', 'https://arxiv.org/abs/2104.09864'],
        ],
      },
      {
        title: 'Count operations in a layer',
        lead: 'The same model reads two texts. One is twice as long as the other. Some of the work doubles. Another part nearly quadruples. What accounts for the difference?',
        sections: [
          [
            'Transform a row with a gate',
            'After attention a network operates independently on each position. A common variant called **SwiGLU** sends the same width-d row through two d × f matrices. Each produces f numbers. One branch supplies content and the other controls what passes through. In the following calculations df means d × f and LdT means L × d × T.',
            'On the control branch each number x passes through SiLU(x) = x ÷ (1 + exp(−x)). This makes the input-output relationship nonlinear. The model multiplies the two branches coordinate by coordinate. A third f × d matrix restores the original width. Together the three matrices contain 3df parameters, excluding biases.',
          ],
          [
            'Account for the factor of two',
            'For one row, applying a weight matrix uses each weight in a multiplication followed by accumulation. By convention that counts as two floating-point operations, or FLOP. For N dense matrix weights actually used, estimate **about 2N FLOP per token**. N already includes the Q, K, V and O attention projections.',
            'This estimate ignores functions such as SiLU, normalization and biases. An indexed lookup only reads selected rows. A mixture of experts may also use just a fraction of the matrices. Always check which weights participate in a given computation.',
          ],
          [
            'Count pairs without counting projections twice',
            'Comparing Q and K uses two vectors computed for this input. It introduces no new learned weights. For a head of width h, a pair of positions costs about 2h FLOP for the score plus 2h to weight and accumulate V. If all query heads together have width d, that totals about 4d FLOP per pair per layer.',
            'Across T positions, the causal mask keeps 1 + 2 + … + T = T(T + 1) ÷ 2 pairs. Across L identical layers their useful work is approximately **2LdT(T + 1)**. An implementation that also computes the masked triangle may spend more. These counts exclude softmax.',
          ],
        ],
        example: [
          'A layer you can draw',
          'Take d = 8 and f = 16. The three SwiGLU matrices hold 384 weights. Add four square 8 × 8 projections, another 256 weights. The simplified layer uses 640 weights. For T = 10 its matrix operations cost about 12,800 FLOP.',
          'The triangle contains 55 pairs. Comparisons and weighted sums add 4 × 8 × 55 = 1,760 FLOP. At T = 20 the matrix work doubles to 25,600 FLOP. The ten new tokens add 100 pairs with the first ten and 55 among themselves. You reach 210 pairs and 6,720 FLOP, almost four times more.',
        ],
        trap: 'Quadratic cost describes reading a whole sequence. Adding one position while retaining earlier keys and values adds just one row to the triangle. Its comparison cost grows with the length already read.',
        lab: {
          title: 'Find the crossover',
          task: 'For 7 billion weights, 32 layers and width 4,096, predict which cost dominates at 4,096 and then 65,536 tokens. Find the first slider setting where pair operations cost more than weight matrix operations.',
          controls: [
            ['Length', 'tokens', 1024, 131072, 1024, 4096],
            ['Active weights', 'billion', 1, 16, 1, 7],
          ],
          calc: (t, n) => [
            (100 * 32 * 4096 * (t + 1)) / (n * 1e9 + 32 * 4096 * (t + 1)),
            (2 * 32 * 4096 * t * (t + 1)) / 1e12,
            (2 * n * t) / 1000,
          ],
          metrics: [
            ['Pair share', '%'],
            ['Pairs', 'TFLOP'],
            ['Matrices', 'TFLOP'],
          ],
          explain: (t, n) =>
            'For ' +
            t.toLocaleString('en-US') +
            ' positions, the triangle contains ' +
            ((t * (t + 1)) / 2).toLocaleString('en-US') +
            ' pairs per layer. Divide both costs by 2T and compare 32 × 4,096 × (T + 1) with ' +
            n +
            ' billion. One TFLOP means a trillion operations.',
          answer:
            'Pairs account for about 7.1% at 4,096 tokens and 55.1% at 65,536. They dominate when T + 1 exceeds 7,000,000,000 ÷ (32 × 4,096), roughly 53,406. The first slider setting above that value is 54,272 tokens.',
        },
        quiz: [
          [
            'A SwiGLU block has input width 32 and inner width 64. How many weights are in its three matrices?',
            6144,
            'weights',
            'Count two projections to width 64, then one back to width 32.',
            '3 × 32 × 64 = 6,144.',
          ],
          [
            'How many useful pairs are there per head per layer in causal attention over 100 tokens, including the diagonal?',
            5050,
            'pairs',
            'Sum the integers from 1 through 100.',
            '100 × 101 ÷ 2 = 5,050.',
          ],
          [
            'A model applies 3 billion dense weights to 500 tokens. How many TFLOP do the weight matrices alone require?',
            3,
            'TFLOP',
            'Divide the FLOP count by one trillion.',
            '2 × 3 billion × 500 = 3 trillion FLOP.',
          ],
        ],
        recall: [
          'Why does 2N underestimate the cost of a long text?',
          'It mainly covers products involving learned weights. Products between queries, keys and values also depend on the number of position pairs.',
        ],
        terms: [
          [
            'SwiGLU',
            'A network in which a branch passed through SiLU modulates another branch by multiplication.',
          ],
          ['Active parameter', 'A weight used in computation for the current token.'],
          ['Quadratic cost', 'A cost whose leading term grows with the square of length.'],
        ],
        refs: [
          ['Shazeer · GLU variants', 'https://arxiv.org/abs/2002.05202'],
          ['JAX Scaling Book · Transformer arithmetic', 'https://jax-ml.github.io/scaling-book/transformers/'],
        ],
      },
      {
        title: 'Read the request and write the reply',
        lead: 'You paste a report and ask for a three-word answer. Why is there a pause before the first word, followed by small steps?',
        sections: [
          [
            'The first pass uses the available text',
            '**Prefill** processes the prompt tokens. Within a layer, all known positions can produce their queries, keys and values together. A mask enforces token order for every position. This lets a GPU compute many positions in parallel while preserving causality.',
            'The last position yields the scores used to choose the first answer token. If that token is “Yes”, the model takes it as a new input to predict the continuation. These successive steps are called **decoding**. The next token depends on the previous choice even when internal operations use thousands of parallel lanes.',
          ],
          [
            'Keep results that remain valid',
            'Return to the causal triangle. Appending “Yes” adds one row. Earlier rows cannot see “Yes”, so their results stay the same for the same prefix. Save each layer’s keys and values in the **KV cache**. The new query reads these keys and combines their associated values.',
            'Previous queries have already produced their rows. Each future position computes its own query. The cache saves the cost of recomputing previous projections. Every new position still needs to read the relevant keys and values.',
          ],
          [
            'Count the bytes in use',
            'Let B denote conversation count, T their shared length in cached tokens, L layers, H key/value heads, d their width and s bytes per number. For keys and values of equal width the standard cache takes **2 × B × T × L × H × d × s bytes**. The factor 2 counts K and V separately.',
            'For unequal lengths replace B × T with the sum of all retained lengths. This assumes independent sequences, full attention and compact storage. Include reserved space and metadata to obtain the actual allocation.',
          ],
          [
            'Connect the calculation to the GPU',
            'Prefill reads the weights once and reuses them for many positions, which can saturate compute. During decoding each conversation computes one position per step, yet the GPU reads all the weights again. Reading weights and cache can dominate elapsed time. Measure initial latency separately from time between tokens, then vary length and conversation count.',
          ],
        ],
        example: [
          'Three input tokens and two output tokens',
          'The request “Some coffee?” has three tokens. Prefill processes them together and proposes the fourth, “Yes”. The cache now holds three positions. The first decode step processes “Yes” and proposes the fifth, “please”. Four positions are now cached. If generation stops there, the position of “please” does not need to be computed.',
          'A small model with 2 layers and 4 KV heads of width 8 in BF16 stores 2 × 2 × 4 × 8 × 2 = 256 bytes per position. Four positions occupy 1,024 bytes.',
        ],
        trap: 'Count the first generated token only once. Prefill already supplies the scores that select it. A server may still reserve slots in advance and some protocols keep the cache up to date after generation.',
        lab: {
          title: 'Size a conversation cache',
          task: 'With 80 layers, 8 KV heads of width 128 and a BF16 cache, estimate storage for one conversation of 4,096 tokens. Move to 32 conversations. Add 70 GB of weights and compare the total with 80 GB.',
          controls: [
            ['History', 'tokens', 256, 32768, 256, 4096],
            ['Conversations', '', 1, 64, 1, 1],
            ['Bytes per number', 'B', 1, 2, 1, 2],
          ],
          calc: (t, b, s) => [
            (2 * b * t * 80 * 8 * 128 * s) / 1e9,
            70 + (2 * b * t * 80 * 8 * 128 * s) / 1e9,
            (2 * b * 80 * 8 * 128 * s) / 1e6,
          ],
          metrics: [
            ['KV cache', 'GB'],
            ['Cache and weights', 'GB'],
            ['Growth per step', 'MB'],
          ],
          explain: (t, b, s) =>
            'Each cached token adds ' +
            (2 * 80 * 8 * 128 * s).toLocaleString('en-US') +
            ' bytes to its conversation. Here, ' +
            (t * b).toLocaleString('en-US') +
            ' positions are in memory. ' +
            (2 * b * t * 80 * 8 * 128 * s > 10e9
              ? 'The cache alone exceeds the available 10 GB.'
              : 'The raw cache fits in the available 10 GB. Check temporary allocations too.'),
          answer:
            'One sequence takes 1.342 GB. With 32 sequences the cache reaches 42.950 GB, or about 112.95 GB including weights. Weight size alone cannot establish whether this fits on an 80 GB device.',
        },
        quiz: [
          [
            'A 120-token prompt produces eight tokens in standard generation with no final cache update. How many decode passes follow prefill?',
            7,
            'passes',
            'One of the eight predictions is already available.',
            'Prefill provides the first token and seven passes provide the other seven.',
          ],
          [
            'A 10-layer model uses 2 BF16 KV heads of width 50. Two conversations of 300 and 700 positions share weights. What is the total compact cache size in decimal MB?',
            4,
            'MB',
            'Add the lengths. Count keys and values.',
            '2 × (300 + 700) × 10 × 2 × 50 × 2 = 4,000,000 bytes.',
          ],
        ],
        recall: [
          'Why does the cache retain K and V and discard Q?',
          'A future position supplies its own query. It compares that query with past keys and reads past values. Earlier queries have finished their work.',
        ],
        terms: [
          ['Prefill', 'Processing the known text to produce the initial cache and enable the first prediction.'],
          ['Decode', 'Successive generation steps driven by previously chosen tokens.'],
          ['KV cache', 'Keys and values saved in each layer for future positions.'],
        ],
        refs: [
          ['JAX Scaling Book · Generation and the KV cache', 'https://jax-ml.github.io/scaling-book/inference/'],
          ['Vaswani et al. · Causal decoder', 'https://arxiv.org/abs/1706.03762'],
        ],
      },
      {
        title: 'Shrink the cache without losing context',
        lead: 'The server runs out of memory as conversations grow. Can you keep the same number of attention queries while storing fewer keys and values?',
        sections: [
          [
            'Share heads',
            'In standard multi-head attention, **MHA**, each query head has its own pair of K and V projections. A model with 32 query heads therefore uses 32 KV heads. In grouped-query attention, **GQA**, multiple query heads share one KV head. If four queries share each pair, eight KV heads suffice.',
            'In multi-query attention, **MQA**, all queries use a single KV head. Scores can still differ because each query has its own Q. The heads share the same content sources. This constraint can affect quality. The weights must support this sharing or learn it during adaptation.',
          ],
          [
            'Compress keys and values together',
            'Multi-head latent attention, **MLA**, uses a shorter vector containing information shared by K and V. A learned transformation lets different heads use it. An implementation can rearrange the multiplications to avoid materializing all keys and values in memory.',
            'In DeepSeek-V2 a separate positional component also remains in the cache. If the shared vector has r coordinates and the positional key has p coordinates, count (r + p) × s bytes per layer per position. With r = 512, p = 64 and 2 bytes per number, that is 1,152 bytes. The shared vector already carries information for both branches.',
          ],
          [
            'Reduce bits per value',
            'Cache quantization represents K and V activations with fewer bits. **Outliers** pose a challenge. If one component reaches 100 while others lie between 0 and 1, a uniform encoding with 16 levels from 0 to 100 spaces them 6.67 apart. Small differences disappear: 0.2, 0.4 and 0.8 all become 0.',
            'One solution uses separate scales for groups of values. Between 0 and 1, the 16 levels are only 0.067 apart. KIVI groups keys by coordinate and values by token. Include scales, higher-precision regions and conversion work in the cost. Also evaluate answer quality on long texts.',
          ],
          [
            'Change how history is represented',
            'Some linear attention methods replace standard softmax with a rule that allows incremental updates to a sum of features. A state space model, or **SSM**, updates an internal state at each token. In fixed-state variants recurrent memory stays constant as history grows. Test which information can be recovered from that summary.',
          ],
        ],
        example: [
          'Separate the effects of two choices',
          'For one layer and token, 32 BF16 KV heads of width 128 occupy 2 × 32 × 128 × 2 = 16,384 bytes. Moving to 8 KV heads brings that to 4,096 bytes.',
          'With 8 heads and one byte per number, 2,048 raw bytes remain. Volume falls by a factor of eight. Runtime savings also depend on read and conversion costs.',
        ],
        trap: 'A model with FP8 weights may store its cache in BF16. Check parameter precision and cached activation precision independently.',
        lab: {
          title: 'Compare sharing strategies',
          task: 'For 32 query heads, compare groups of 1, 4 and 32 queries per KV head. Then compare a group of 4 at 8 bits with a group of 8 at 16 bits. Do the raw cache sizes differ?',
          controls: [
            ['Group exponent g in 2ᵍ', '', 0, 5, 1, 0],
            ['Bits per number', 'bits', 8, 16, 8, 16],
          ],
          calc: (g, s) => [(2 * (32 / 2 ** g) * 128 * s) / 8, 32 / 2 ** g, (2 ** g * 16) / s],
          metrics: [
            ['Cache per layer and token', 'B'],
            ['KV heads', ''],
            ['Reduction vs BF16 MHA', '×'],
          ],
          explain: (g, s) =>
            'A group of 2 to the power of ' +
            g +
            ' contains ' +
            2 ** g +
            ' queries. The ' +
            32 / 2 ** g +
            ' KV heads of width 128 use ' +
            s +
            ' bits per number. Quantization scales are excluded.',
          answer:
            'Set g to 0, 2 and 5 to obtain 16,384, 4,096 and 512 bytes at 16 bits. Both g = 2 at 8 bits and g = 3 at 16 bits give 2,048 bytes. The first choice keeps twice as many heads at lower precision.',
        },
        quiz: [
          [
            '48 query heads share 6 KV heads. How many queries are in each equal-sized group?',
            8,
            'queries',
            'Divide Q heads by KV heads.',
            '48 ÷ 6 = 8.',
          ],
          [
            'An MLA variant stores a shared vector of 256 numbers and a positional key of 32 numbers in BF16. How many bytes per token for 20 layers?',
            11520,
            'bytes',
            'Count each vector once.',
            '(256 + 32) × 2 × 20 = 11,520 bytes.',
          ],
        ],
        recall: [
          'Which dimension of the cache do GQA, MLA and quantization change?',
          'GQA reduces the number of KV heads. MLA changes the stored representation. Quantization reduces bits per value and often adds conversion parameters.',
        ],
        terms: [
          ['GQA', 'Attention in which groups of queries share a key/value head.'],
          ['MQA', 'Attention in which every query shares one KV head.'],
          ['MLA', 'Attention that stores a compact representation shared by keys and values.'],
          ['SSM', 'A state space model that updates internal memory as inputs arrive.'],
        ],
        refs: [
          ['Ainslie et al. · GQA', 'https://arxiv.org/abs/2305.13245'],
          ['DeepSeek-V2 · Latent attention', 'https://arxiv.org/abs/2405.04434'],
          ['Liu et al. · KIVI quantization', 'https://arxiv.org/abs/2402.02750'],
        ],
      },
    ],
  },
  {
    title: 'Training',
    intro:
      'Train one weight by hand, then estimate the computation and memory needed for training. Explore how repeating work can save GPU time.',
    caseTitle: 'Get a training run to fit',
    brief:
      'Your dense model has 3 billion parameters and must read 60 billion tokens. A hypothetical GPU provides 80 decimal GB. The system keeps weights and gradients at 16 bits, a master copy and two AdamW moment estimates at 32 bits. Peak usage also includes 35 GB of activations and 4 GB of other allocations.',
    steps: [
      [
        'Find the memory shortfall. What minimum reduction in activations do you need if everything else stays fixed?',
        'Make five columns for per-parameter state. Then add activations and all other allocations.',
        'Parameter state costs (2 + 2 + 4 + 4 + 4) × 3 billion = 48 GB. Peak usage reaches 48 + 35 + 4 = 87 GB. You are short by 7 GB, or 20% of activations. That minimum reduction leaves no headroom.',
      ],
      [
        'Recomputation brings peak activations down to 18 GB. If you repeat the equivalent of one forward pass, how much extra work do you expect across the corpus?',
        'Compare 6ND with 8ND, ignoring quadratic attention and update costs.',
        'The new peak is 48 + 18 + 4 = 70 GB. Work rises from 1.08 × 10²¹ to 1.44 × 10²¹ FLOP. The difference is 3.6 × 10²⁰ FLOP, a one-third increase. Runtime also depends on transfers.',
      ],
      [
        'A second team proposes replacing conventional attention with FlashAttention. Design a test to choose between that option, recomputation and using both.',
        'Which memory allocation can change? Which quality, memory and speed measurements should you compare?',
        'Keep initial weights, data, precision, hardware, batch size and sequence length fixed. Compare all four combinations with each optimization on or off. Check outputs and gradients using a tolerance appropriate for the precision. After warmup measure peak memory and tokens per second across several synchronized steps. Savings on attention arrays may overlap with recomputation savings. Measure their combined effect.',
      ],
    ],
    lessons: [
      {
        title: 'How a weight learns',
        lead: 'The model assigns 10% probability to the token that actually appears. How do you trace this error back to a specific weight change?',
        sections: [
          [
            'Build a target',
            'Take “the cat sleeps”, split here into three tokens. The row for “the” must predict “cat”, and the row for “cat” must predict “sleeps”. Targets shift by one position. A causal mask allows both predictions to run together without showing either row its own answer.',
            'For each target, measure **loss**, a number that rises as predictions get worse. Language models often use −ln(p), where p is the probability assigned to the observed token and ln is the natural logarithm. It satisfies ln(exp(x)) = x. When p equals 1, loss is 0. When p falls from 0.1 to 0.01, loss rises from 2.30 to 4.61. Average losses over valid targets.',
          ],
          [
            'Find a direction for correction',
            'To see how this works, temporarily replace word prediction with a single number. A weight w multiplies input x and gives the prediction y = wx. The target is c. Measure the gap y − c, then choose a simple loss E = (y − c)² ÷ 2. Compute E for every possible weight and you draw a valley. At the bottom, the prediction reaches the target and the loss is zero.',
            'The **derivative** measures the slope of the valley at the point where you stand. If it equals 3, raising the weight by 0.001 raises the loss by about 0.003. If it is negative, the loss decreases as the weight increases, so the weight must go up. The slopes for all weights together form the **gradient**.',
          ],
          [
            'Trace the computation backward',
            'The forward pass computes y and then E. For the backward pass start from E. Its slope with respect to y is y − c. The slope of y with respect to w is x. Multiply these sensitivities to get (y − c) × x. This chain rule lets you traverse layers in reverse.',
            'Backpropagation applies this rule throughout the network. When one weight affects several outputs, add their contributions. An algorithm called an **optimizer** then chooses an update. The simplest version subtracts the slope multiplied by a small positive number, the learning rate, from the weight.',
          ],
        ],
        example: [
          'Perform an update',
          'Take x = 2, c = 6 and w = 1. The prediction is 2. The gap is −4, the loss is 8 and the slope is −4 × 2 = −8.',
          'With a learning rate of 0.1 the new weight is 1 − 0.1 × (−8) = 1.8. The prediction rises to 3.6 and loss falls to 2.88. The next pass uses that updated weight.',
        ],
        trap: 'Loss on familiar examples can fall while predictions on new text get worse. Hold validation data apart from training and track both curves.',
        lab: {
          title: 'Take too large a step',
          task: 'With x = 2, c = 6 and w = 1, predict the rate that lands exactly on target in one step. Then try 0.5 and 0.75. What happens to loss?',
          controls: [
            ['Rate', '', 0, 1, 0.025, 0.1],
            ['Initial weight', '', 0, 5, 0.25, 1],
          ],
          calc: (a, w) => {
            const g = (2 * w - 6) * 2
            const n = w - a * g
            return [(2 * n - 6) ** 2 / 2, (2 * w - 6) ** 2 / 2, g, n]
          },
          metrics: [
            ['Loss after', ''],
            ['Loss before', ''],
            ['Gradient', ''],
            ['New weight', ''],
          ],
          explain: (a, w) =>
            'The slope is (2 × ' +
            w.toLocaleString('en-US') +
            ' − 6) × 2 = ' +
            ((2 * w - 6) * 2).toLocaleString('en-US') +
            '. The weight changes by ' +
            (-a * (2 * w - 6) * 2).toLocaleString('en-US') +
            '. The target is reached at w = 3.',
          answer:
            'At 0.25 the weight moves from 1 to 3 and loss falls to zero. At 0.5 the weight reaches 5 and loss stays at 8. At 0.75 it reaches 7 and loss climbs to 32. The gradient pointed in the correct local direction.',
        },
        quiz: [
          [
            'For y = wx, x = 3, w = 2 and c = 4, what is the slope of (y − c)² ÷ 2 with respect to w?',
            6,
            '',
            'Compute y first.',
            'y = 6. The slope is (6 − 4) × 3 = 6.',
          ],
          [
            'A weight is 5, its gradient is −4 and the rate is 0.05. What is the updated weight after ordinary gradient descent?',
            5.2,
            '',
            'Subtract the rate multiplied by the gradient.',
            '5 − 0.05 × (−4) = 5.2.',
          ],
        ],
        recall: [
          'What computes gradients and what changes weights?',
          'Backpropagation computes gradients from loss. The optimizer uses these gradients, and sometimes their history, to update weights.',
        ],
        terms: [
          ['Loss', 'The error measure that training seeks to reduce.'],
          ['Gradient', 'The derivatives of loss with respect to the parameters.'],
          ['Backpropagation', 'Computing gradients by traversing network operations in reverse.'],
          ['Learning rate', 'A coefficient that controls update magnitude.'],
        ],
        refs: [
          [
            'PyTorch · Automatic differentiation',
            'https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html',
          ],
          [
            'JAX Scaling Book · Forward and backward passes',
            'https://jax-ml.github.io/scaling-book/transformers/',
          ],
        ],
      },
      {
        title: 'Choose between more weights and more text',
        lead: 'With a fixed compute budget, can you double parameter count and keep the same volume of data? Reconstruct the cost of a backward pass before deciding.',
        sections: [
          [
            'One product forward, two backward',
            'Return to y = wx, with x = 2 and w = 3. On the way forward, one product is enough: 3 × 2 = 6. On the way back, the output receives a slope g, for example 4. The slope of the weight is gx = 4 × 2 = 8 and updates the current layer. The slope of the input is gw = 4 × 3 = 12 and passes the signal to the previous layer. For matrices there is likewise one large product forward and two backward.',
            'Take X of shape T × d, W of shape d × f and Y = XW. The incoming gradient G has the shape of Y. The weight gradient is XᵀG and the input gradient is GWᵀ. The superscript ᵀ swaps rows and columns, an operation called transposition. Each product costs about 2Tdf FLOP. Together the forward product and two backward products cost 6Tdf.',
          ],
          [
            'From a weight to a corpus',
            'For N dense matrix weights used at every position this yields about **6N FLOP per training token**. For D processed tokens the budget becomes **6ND**. Reading the same corpus twice doubles the work without doubling the number of distinct texts.',
            'This estimate omits attention between position pairs, optimizer costs and recomputation to save memory. It is useful for an initial comparison of similar dense architectures. For very long contexts, return to per-layer accounting.',
          ],
          [
            'Allocate compute using measurements',
            'A **scaling law** is a relationship fitted to experiments linking resources to a quality measure such as validation loss. Within its experimental setting, the Chinchilla study found that model size and token count should grow in roughly equal proportions as the budget increases.',
            'Double N and D together and compute quadruples. At fixed compute, doubling N requires halving D. Compute alone cannot tell you which option learns better. Train small variants on comparable samples and test your predictions against the results.',
          ],
          [
            'Account for future demand',
            'If you expect many requests, a smaller model trained on more text may be worthwhile. For U subsequent tokens add roughly 2NU FLOP of matrix computations to the initial budget. Check both required quality and actual serving cost, which also depends on memory traffic.',
          ],
        ],
        example: [
          'Two models on the same budget',
          'A model with 7 billion weights reading 140 billion tokens costs about 6 × 7 × 140 × 10¹⁸ = 5.88 × 10²¹ FLOP. The number 10²¹ is a 1 followed by 21 zeros. A model with 14 billion weights reading 70 billion tokens uses the same budget.',
          'Users then send 70 billion tokens. The first model needs 2 × 7 × 70 × 10¹⁸ = 0.98 × 10²¹ more FLOP and the second 2 × 14 × 70 × 10¹⁸ = 1.96 × 10²¹, twice as much. You must still check whether both models meet service requirements.',
        ],
        trap: 'A token-to-parameter ratio from a single experiment has limited scope. Data quality, repetition, inference budget and the chosen metric all affect the best tradeoff.',
        lab: {
          title: 'Divide a fixed budget',
          task: 'With 6 × 10²¹ FLOP available, move from 5 to 10 billion weights. Predict the amount of text you can process and the total cost if the service subsequently handles 300 billion tokens.',
          controls: [
            ['Active weights', 'billion', 1, 32, 1, 5],
            ['Initial compute', '10²¹ FLOP', 1, 24, 1, 6],
            ['Future demand', 'billion tokens', 0, 1000, 25, 300],
          ],
          calc: (n, c, u) => [(1000 * c) / (6 * n), (2 * n * u) / 1000, c + (2 * n * u) / 1000],
          metrics: [
            ['Training text', 'billion tokens'],
            ['Inference', '10²¹ FLOP'],
            ['Total', '10²¹ FLOP'],
          ],
          explain: (n, c, u) =>
            'One billion training tokens require ' +
            (6 * n).toLocaleString('en-US') +
            ' × 10¹⁸ FLOP. Divide ' +
            (1000 * c).toLocaleString('en-US') +
            ' by this coefficient to get billions of tokens. Serving adds 2 × ' +
            n +
            ' × ' +
            u +
            ' × 10¹⁸ FLOP.',
          answer:
            'With 5 billion weights you can process 200 billion training tokens and spend 9 × 10²¹ FLOP in total. With 10 billion weights the training allowance drops to 100 billion tokens and the total reaches 12 × 10²¹ FLOP.',
        },
        quiz: [
          [
            'A dense model with 4 billion weights processes 50 billion training tokens. What coefficient multiplies 10²¹ FLOP in the cost estimate?',
            1.2,
            '× 10²¹ FLOP',
            'A billion times a billion equals 10¹⁸.',
            '6 × 4 × 50 = 1,200. Divide by 1,000 to move from units of 10¹⁸ to 10²¹.',
          ],
          [
            'A new plan triples parameters and doubles processed tokens. By what factor does 6ND change?',
            6,
            '×',
            'Multiply the two changes.',
            'The new cost is 6 × 3N × 2D, six times the original cost.',
          ],
        ],
        recall: [
          'Why does the backward pass of a matrix product often cost twice its forward pass?',
          'The backward pass computes two large products, one for weight gradients and one to pass gradients to the preceding layer.',
        ],
        terms: [
          ['6ND', 'Approximate dense matrix work for training N weights on D tokens.'],
          ['Scaling law', 'An empirical relationship between resources and a measured outcome.'],
          ['Validation', 'Evaluation on examples held out of training.'],
        ],
        refs: [
          ['Hoffmann et al. · Chinchilla study', 'https://arxiv.org/abs/2203.15556'],
          ['Sardana et al. · Accounting for future demand', 'https://arxiv.org/abs/2401.00448'],
          ['JAX Scaling Book · Cost of matrix products', 'https://jax-ml.github.io/scaling-book/transformers/'],
        ],
      },
      {
        title: 'Where do 16 bytes per weight come from?',
        lead: 'A model with 7 billion parameters stores its BF16 weights in 14 GB. Yet an 80 GB GPU can run out of memory before it completes a single update.',
        sections: [
          [
            'Read the gradient history',
            'Ordinary gradient descent uses the slope at the current step. **AdamW** also keeps two moving averages per weight. The first tracks signed gradients to smooth their direction. The second tracks squared gradients to estimate their magnitude. Each new observation updates the averages while gradually reducing the influence of older ones. The first often keeps 90% of its old value and takes 10% of the new gradient.',
            'AdamW corrects initialization bias in both averages. It divides the first corrected average by the square root of the second, adding a small constant to stabilize division. It also applies weight decay separately from this adaptive correction. Both averages must remain available between steps.',
          ],
          [
            'Inventory memory at the same instant',
            'Consider a mixed-precision implementation. It stores working weights in BF16, two bytes, and gradients in BF16, two more. It keeps an FP32 master copy of the weights to accumulate small updates, another four bytes. In BF16, 1 + 0.001 rounds back to 1, so the correction would be lost. The two FP32 averages add eight bytes.',
            'When all of these coexist, the total is **2 + 2 + 4 + 8 = 16 bytes per parameter**. Some configurations avoid a master copy, keep FP32 gradients or distribute state across GPUs. To find the actual peak you also need to know when each array exists.',
          ],
          [
            'Trade computation for memory',
            'The backward pass of a product needs its input to compute weight gradients. Storing every intermediate activation causes memory to grow with sequence length, batch size and layer count. **Activation checkpointing** stores selected inputs and repeats intermediate computations just before the backward pass needs them.',
            'If recomputation equals a full forward pass, dense matrix costs rise from 6N to roughly **8N FLOP per token**. A selective strategy may cost less. When operations use randomness, reproduce the original draws to reconstruct the same activations.',
          ],
        ],
        example: [
          'Check whether recomputation helps',
          'For 7 billion parameters the 16-byte configuration costs 112 GB before activations. On a single 80 GB GPU even eliminating activations entirely would leave a 32 GB shortfall.',
          'At 4 billion parameters the baseline falls to 64 GB. If activations fall from 24 to 10 GB the total drops from 88 to 74 GB. That leaves 6 GB for other allocations, including temporary buffers.',
        ],
        trap: 'A checkpoint saved to disk helps resume training after an interruption. An activation checkpoint reconstructs results during the backward pass of the current step. Both mechanisms share a name.',
        lab: {
          title: 'Find the limit of recomputation',
          task: 'Start with 4 billion weights, 24 GB of activations and 4 GB of buffers. What maximum percentage of activations can you keep on an 80 GB GPU? Then check the 7-billion-weight case.',
          controls: [
            ['Activations retained', '%', 0, 100, 5, 100],
            ['Parameters', 'billion', 1, 12, 1, 4],
            ['Initial activations', 'GB', 4, 64, 4, 24],
          ],
          calc: (p, n, a) => [16 * n + 4 + (p * a) / 100, 16 * n, (p * a) / 100, 80 - 16 * n - 4 - (p * a) / 100],
          metrics: [
            ['Estimated total', 'GB'],
            ['State and gradients', 'GB'],
            ['Activations', 'GB'],
            ['Headroom on 80 GB', 'GB'],
          ],
          explain: (p, n, a) =>
            'State and buffers already consume ' +
            (16 * n + 4) +
            ' GB. Add ' +
            p +
            '% of ' +
            a +
            ' GB. ' +
            (16 * n + 4 > 80
              ? 'Even the ideal bound with no activations exceeds capacity.'
              : 'Headroom must also cover temporary storage for recomputation. The zero slider setting represents an ideal bound.'),
          answer:
            'With 4 billion parameters, 80 − 64 − 4 = 12 GB remain for activations, at most 50%. With 7 billion parameters the baseline of 116 GB requires reducing or distributing state.',
        },
        quiz: [
          [
            'Gradients change from 16 to 32 bits in the 16-byte configuration. What is the new cost of state and gradients per weight?',
            18,
            'bytes',
            'Remove the two bytes for the old gradient and add four for the new one.',
            '16 − 2 + 4 = 18 bytes.',
          ],
          [
            'What percentage increase in FLOP does a change from 6N to 8N represent?',
            33.333333333,
            '%',
            'Divide the difference by the original cost.',
            '(8 − 6) ÷ 6 × 100 = 33.33%. Measured runtime may change by a different amount.',
          ],
        ],
        recall: [
          'Can activation checkpointing rescue a configuration whose parameter state alone exceeds capacity?',
          'No. It reduces stored activations for the backward pass. You must also shrink, distribute or offload state.',
        ],
        terms: [
          ['AdamW', 'An optimizer that tracks two gradient moments and applies weight decay separately.'],
          ['Mixed precision', 'Using several numerical formats in one computation.'],
          [
            'Activation checkpointing',
            'Saving selected inputs to recompute missing values during the backward pass.',
          ],
        ],
        refs: [
          ['Loshchilov and Hutter · AdamW', 'https://arxiv.org/abs/1711.05101'],
          ['Rajbhandari et al. · ZeRO state accounting', 'https://arxiv.org/abs/1910.02054'],
          ['Chen et al. · Activation recomputation', 'https://arxiv.org/abs/1604.06174'],
        ],
      },
      {
        title: 'FlashAttention in blocks',
        lead: 'An attention head needs all its scores for normalization. How can it obtain the same result when fast memory fits only one small block at a time?',
        sections: [
          [
            'Identify the expensive transfers',
            'A direct implementation writes a large score array into GPU main memory, or HBM. It reads the array to compute probabilities, writes those probabilities and reads them again to combine values. For T positions a full square BF16 array costs 2T² bytes per head. At 8,192 positions this one array occupies 128 MiB.',
            '**FlashAttention** divides query rows and key/value columns into blocks that fit in fast on-chip memory. The GPU computes scores for one block, updates a summary and reuses that space. With blocks of 1,024 queries by 1,024 keys, our table has 64 of them. The number of pairs remains quadratic for full attention.',
          ],
          [
            'Revise a sum without retaining its terms',
            'Softmax shares stay the same when a common maximum is subtracted from the scores. All exponentials then stay at or below 1. For each query keep three quantities, the largest score m seen so far, the sum z of shifted exponentials and the vector u of values weighted by those exponentials.',
            'If the next block introduces a new maximum r, each previous term exp(s − m) must become exp(s − r). Multiply both previous sums by exp(m − r). This revises all earlier terms using one factor. Finish with u ÷ z.',
          ],
          [
            'Read the computation line by line',
            'The pseudocode follows one query q. Each block contains only permitted positions and d is head width. Here q · K means one dot product per key. Sum the values coordinate by coordinate.',
            '```\nm = −∞\nz = 0\nu = zero vector\nfor each nonempty block K, V\n    s = (q · K) / √d\n    r = max(m, maximum(s))\n    a = exp(m − r)\n    p = exp(s − r)\n    z = a × z + sum(p)\n    u = a × u + sum(p × V)\n    m = r\nreturn u / z\n```',
            'The first block gives a = 0. The lines updating z and u first rescale earlier contributions and then incorporate the new ones. Division waits until the end to preserve the relative weights of all blocks.',
          ],
          [
            'Spend compute to reduce reads',
            'For the backward pass the algorithm can reconstruct probability blocks from Q, K and saved statistics, avoiding reads of an entire array. Runtime falls when the avoided transfers cost more than the extra computations. This produces mathematically exact attention, with small differences possible from rounding.',
          ],
        ],
        example: [
          'Scores that would overflow exp',
          'Take an initial score of 1,000 and a value of 2. The first summary is m = 1,000, z = 1, u = 2. A second score of 1,001 arrives with a value of 10.',
          'The maximum rises by 1. Multiply previous contributions by exp(−1) ≈ 0.368. The output is (2 × 0.368 + 10) ÷ (0.368 + 1) ≈ 7.848. The shares match those for scores 0 and 1.',
        ],
        trap: 'Eliminating a temporary attention array leaves the keys and values retained between generation steps in place. Inspect temporary arrays, KV cache and weights separately.',
        lab: {
          title: 'Revise the first block’s weight',
          task: 'The first block has value 2 and the second 10. Try score gaps of −2, 0 and +2. Then raise the starting score from 0 to 1,000. Predict changes in output and correction factor.',
          controls: [
            ['Second score gap', '', -6, 6, 0.5, 1],
            ['Initial score', '', 0, 1000, 50, 0],
          ],
          calc: (delta, x) => {
            const r = Math.max(x, x + delta),
              a = Math.exp(x - r),
              p = Math.exp(x + delta - r)
            return [(2 * a + 10 * p) / (a + p), a, a + p, r]
          },
          metrics: [
            ['Output', ''],
            ['Earlier-term factor', '×'],
            ['Sum z', ''],
            ['Maximum', ''],
          ],
          explain: (delta, x) =>
            'The second score is ' +
            (x + delta).toLocaleString('en-US') +
            '. ' +
            (delta > 0
              ? 'The maximum rises. Multiply previous sums by exp(−' + delta.toLocaleString('en-US') + ').'
              : 'The maximum stays the same. The first block keeps its scale.') +
            ' The output depends only on the gap.',
          answer:
            'At gaps of −2, 0 and +2 the outputs are about 2.954, 6 and 9.046. The correction factors for previous terms are 1, 1 and about 0.135. Adding 1,000 to both scores moves the maximum while preserving these results.',
        },
        quiz: [
          [
            'One head stores a full square array of 4,096 × 4,096 BF16 scores. How many MiB does this require?',
            32,
            'MiB',
            'One MiB is 1,048,576 bytes.',
            '4,096 × 4,096 × 2 ÷ 1,048,576 = 32 MiB.',
          ],
          [
            'A block has z = 3 and u = 12. A new maximum requires a = 0.5. The next block contributes 1 to z and 9 to u. What is the final output?',
            6,
            '',
            'Apply the same factor to both old sums before adding the new contributions.',
            'z becomes 3 × 0.5 + 1 = 2.5. u becomes 12 × 0.5 + 9 = 15. The output is 15 ÷ 2.5 = 6.',
          ],
        ],
        recall: [
          'How can FlashAttention speed up the backward pass while adding FLOP?',
          'Recomputing small blocks on-chip can take less time than transferring a large array from HBM. The gain depends on hardware and input sizes.',
        ],
        terms: [
          ['FlashAttention', 'Exact attention computed in blocks to reduce main-memory traffic.'],
          ['Online softmax', 'Incremental normalization that updates the maximum and sums as scores arrive.'],
          ['Tile', 'A small data block processed in fast GPU memory.'],
        ],
        refs: [
          ['Dao et al. · FlashAttention algorithm', 'https://arxiv.org/abs/2205.14135'],
          ['JAX Scaling Book · FlashAttention appendix', 'https://jax-ml.github.io/scaling-book/transformers/'],
        ],
      },
    ],
  },
]
