export const base = [
  {
    title: 'Foundations',
    intro: 'Follow an electrical signal all the way to a machine’s first word prediction.',
    caseTitle: 'Build a predictor on paper',
    brief:
      'Your phone needs to suggest what follows “The sky is”. Our prototype knows just two endings, “blue” and “gray”. Build the entire sequence of computations.',
    steps: [
      [
        'Draw the sequence. Assign each word an ID from 0 to 255. How much space do the three input IDs require? Where does the dictionary come in?',
        'Separate the characters you type from the numbers the model uses.',
        'Our tokenizer recognizes three words and looks up each number in the dictionary. Eight bits distinguish 256 values, so the IDs take three bytes, excluding the dictionary and length. Real tokenizers can preserve spaces and split words.',
      ],
      [
        'Represent the context as [2, 1]. Use weights [1, −1] for “blue” and [0, 2] for “gray”. Compute both scores. Which is higher?',
        'Multiply each coordinate by its corresponding weight, then add.',
        'Blue scores 2 × 1 + 1 × (−1) = 1. Gray scores 2 × 0 + 1 × 2 = 2. Taking the maximum selects “gray”. We chose these weights by hand. Training can learn numbers like these.',
      ],
      [
        'Measurements show 2 ms of computation and 8 ms waiting for memory, with no overlap. You can double the speed of one part. Which do you choose? What if the context becomes [4, 1]?',
        'Add the times after each change. Consider speed and quality separately.',
        'Faster computation gives 1 + 8 = 9 ms. Faster memory gives 2 + 4 = 6 ms. Both preserve the scores. Changing the context gives 3 versus 2 and reverses the choice. A faster system can make exactly the same mistake.',
      ],
      [
        'Tomorrow, without looking at the solution, explain how bits can turn into an English suggestion. What assumptions did you make?',
        'Connect encoding, dictionary lookup, vectors, scoring and decoding.',
        'A convention gives bits their meaning. The tokenizer produces IDs. The model turns IDs into useful numbers and compares possible endings. The selected ID becomes text again. Here we supplied the context summary. A Transformer learns how to build it.',
      ],
    ],
    lessons: [
      {
        title: 'How can you write with two digits?',
        lead: 'You type “A”. To see how a machine can read it back, start with two switches.',
        sections: [
          [
            'Build four states',
            'A circuit can distinguish two voltage ranges. We label one 0 and the other 1. A **bit** is a choice between these values. Different physical devices can use the same convention.',
            'Draw two boxes. Write the four possibilities 00, 01, 10 and 11. Add a box on the left. Each pair now takes either a leading 0 or a leading 1. You just doubled the possibilities.',
            'Three boxes give 2 × 2 × 2 = 8 combinations. We also write 2³. The exponent counts how many factors of 2 we multiply. Eight bits give 256 combinations. We call this group of eight a **byte**.',
          ],
          [
            'Read a number from right to left',
            'In decimal, 205 means two hundreds, zero tens and five ones. Moving one column left multiplies the column value by ten. In binary it doubles.',
            'Read 00001101 from the right. Columns 1, 4 and 8 are active. They add up to 13. Now work backward from 14. Start with the largest column that fits, 8. That leaves 6, so use 4 and 2. You get 00001110.',
            'An **unsigned** byte starts at zero. Turn every bit on to get 128 + 64 + 32 + 16 + 8 + 4 + 2 + 1 = 255. Remember to count zero among the 256 possibilities.',
          ],
          [
            'Give the same bits different meanings',
            'Under that rule, 01000001 means 65. Text software using UTF-8, a convention for encoding characters, displays the letter A for that byte. An eight-bit grayscale image viewer might display a dark shade.',
            'Hardware stores the bits. Software chooses how to read them. Apply the same reasoning to four-bit model weights. Sixteen codes are possible. A separate rule assigns a number to each code.',
          ],
        ],
        example: [
          'How much storage does “café” need?',
          'Use a precomposed é. In UTF-8, c, a and f take one byte each. The é takes two. Four letters need 5 bytes, or 40 bits.',
          'You can also build the same visible word with an e followed by a combining accent. It looks similar, yet the bytes change. When sizing memory, specify what you count.',
        ],
        trap: 'If you start at 0, you cannot represent the integer 256 with 256 combinations. Try adding one to 11111111. You need a ninth column.',
        lab: {
          title: 'Build a byte',
          task: 'Without moving the slider, switch on the bits needed for 65. Now build 90. Predict what the rightmost bit will do.',
          controls: [['Byte value', '', 0, 255, 1, 13]],
          calc: (n) => [n, n.toString(2).split('1').length - 1],
          metrics: [
            ['Unsigned integer', ''],
            ['Set bits', 'out of 8'],
          ],
          explain: (n) =>
            (Array.from({ length: 8 }, (_, i) => 128 >> i)
              .filter((x) => n & x)
              .join(' + ') || '0') +
            ' = ' +
            n +
            '. ' +
            (n >= 32 && n < 127
              ? 'The ASCII character is ' + (n === 32 ? 'a space.' : '“' + String.fromCharCode(n) + '”.')
              : n > 127
                ? 'This byte alone cannot represent a complete UTF-8 character.'
                : 'ASCII reserves this code for control functions.'),
          answer:
            '65 = 64 + 1, or 01000001. For 90, start with 64 and add 16, 8 and 2. You get 01011010, the letter Z. The rightmost column is worth 1. Toggling it changes parity.',
        },
        quiz: [
          [
            'You need to encode 17 distinct states with a fixed number of bits. What is the minimum? ',
            5,
            'bits',
            'Four bits give 2 × 2 × 2 × 2 states.',
            'Four bits stop at 16 states. Five can distinguish 32.',
          ],
          [
            'What unsigned integer does 10110000 represent?',
            176,
            '',
            'List 128, 64, 32, 16, 8, 4, 2, 1. Cross out the columns containing zeros.',
            '128 + 32 + 16 = 176. The trailing zeros leave the smaller columns unused.',
          ],
        ],
        recall: [
          'How can the same byte represent 65 and the letter A?',
          'The bits alone cannot choose their interpretation. 64 + 1 gives 65, and UTF-8 uses this code for A.',
        ],
        terms: [
          ['Bit', 'A binary value, either 0 or 1.'],
          ['Byte', 'A group of eight bits, abbreviated B.'],
          ['Encoding', 'A convention that maps information to sequences of symbols.'],
          ['UTF-8', 'A text encoding that uses one to four bytes per Unicode scalar value.'],
        ],
        refs: [
          ['Harvard CS50 · Representing information', 'https://cs50.harvard.edu/x/2025/notes/0/'],
          ['Unicode · UTF encodings', 'https://www.unicode.org/faq/utf_bom.html'],
        ],
      },
      {
        title: 'Storage, transfers and waiting',
        lead: 'A 2 GB file fits in 8 GB of memory. Can you already tell how long reading it will take?',
        sections: [
          [
            'Compare like quantities',
            '**Capacity** is the amount of data memory can hold. **Bandwidth** is the volume of data a link can transfer each second. **Latency** is a duration. Identify the events that start and stop the clock.',
            'Write 2 GB on one sheet and 8 GB on another. If those 8 GB are free, the file fits. To predict when you can use it, you still need the transfer rate and any startup delay.',
          ],
          [
            'Read units precisely',
            'Here, 1 kB means a thousand bytes, 1 MB a million, 1 GB a billion and 1 TB a trillion. Moving up one unit divides the number by a thousand. So 3,350 GB/s and 3.35 TB/s describe the same bandwidth. A GiB equals 2³⁰ bytes, about 1.074 GB.',
            'Watch the case. B stands for byte and b for bit. An 80 Gb/s link can carry at most 10 GB/s because each byte has eight bits. One capital letter can change your diagnosis.',
            'One second contains a thousand milliseconds (ms). A millisecond contains a thousand microseconds (µs). If your answer is 0.025 seconds, multiply by a thousand to read it in milliseconds.',
          ],
          [
            'Recover the formula from the units',
            'At 4 GB per second, moving 8 GB takes two seconds. Divide the volume by the rate. Check the units. GB cancels and seconds remain. That gives the ideal transfer time.',
            'Add startup time if the transfer must wait for it. Count startup once per independent request. One large transfer can finish sooner than many small transfers in sequence.',
            'If a read and a computation can run in parallel, draw two timelines. The total duration is at least as long as the longer one. If they must run in sequence, add them. Both diagrams will help us study GPUs.',
          ],
        ],
        example: [
          'When latency cuts throughput',
          'Read 100 MB at 10 GB/s. Copying the payload takes 100 ÷ 10,000 s = 10 ms. Add 2 ms of startup and the total is 12 ms.',
          'Split the same data into 100 requests of 1 MB each, processed one at a time. Copy time stays at 10 ms and startup now costs 200 ms. The total reaches 210 ms.',
        ],
        trap: 'A data sheet lists a peak rate under specific conditions. To measure useful throughput, divide the useful payload by actual elapsed time.',
        lab: {
          title: 'One large transfer or several small ones?',
          task: 'Transfer 120 MB at 6 GB/s with 2 ms of startup. Compare one transfer with 20 in sequence. Try to offset the split by increasing bandwidth.',
          controls: [
            ['Sequential transfers', '', 1, 100, 1, 5],
            ['Total volume', 'MB', 10, 1000, 10, 120],
            ['Bandwidth', 'GB/s', 1, 50, 1, 6],
            ['Startup per transfer', 'ms', 0, 10, 0.5, 2],
          ],
          calc: (k, v, b, t) => [k * t + v / b, v / b, k * t],
          metrics: [
            ['Total time', 'ms'],
            ['Payload copy', 'ms'],
            ['Startup', 'ms'],
          ],
          explain: (k, v, b, t) =>
            k +
            ' × ' +
            t +
            ' ms of delay plus ' +
            v +
            ' MB ÷ ' +
            b +
            ' GB/s for the transfer. ' +
            (k * t > v / b
              ? 'Delays dominate. Group the transfers together.'
              : 'Copying the payload takes at least half the time.'),
          answer:
            'One transfer takes 2 + 20 = 22 ms. With 20 transfers, 40 + 20 = 60 ms. Even an infinitely fast link would leave 40 ms in delays. To get back to 22 ms, reduce those delays.',
        },
        quiz: [
          [
            'How many GB/s can a 200 Gbit/s link transfer before overhead?',
            25,
            'GB/s',
            'A byte holds eight bits.',
            '200 ÷ 8 = 25 GB/s.',
          ],
          [
            'You read 3 GB at 150 GB/s, then compute for 6 ms. What is the total without overlap?',
            26,
            'ms',
            'Convert seconds to milliseconds before adding.',
            '3 ÷ 150 = 0.02 s = 20 ms. With computation, the total is 26 ms.',
          ],
        ],
        recall: [
          'How do capacity, bandwidth and latency differ?',
          'Capacity measures what fits in bytes. Bandwidth measures what can move in bytes per second. Latency measures time between two events in seconds.',
        ],
        terms: [
          ['Capacity', 'Maximum amount of data that fits.'],
          ['Bandwidth', 'Volume of data transferable per unit of time.'],
          ['Latency', 'Time between two chosen events, such as a request and arrival of the first byte.'],
          ['GiB', 'One gibibyte equals 1,073,741,824 bytes. A GB equals exactly one billion bytes.'],
        ],
        refs: [
          ['NIST · Binary and decimal prefixes', 'https://physics.nist.gov/cuu/Units/binary.html'],
          ['JAX Scaling Book · Computation and transfers', 'https://jax-ml.github.io/scaling-book/roofline/'],
        ],
      },
      {
        title: 'How do you compute a score?',
        lead: 'To suggest an ending, the machine must compare possibilities. Build its basic tool with two multiplications and one addition.',
        sections: [
          [
            'Start with a sorting problem',
            'You want to sort support requests. Count two features in each message. How often does the customer write “stuck”? How often do they write “urgent”? The list [2, 1] means the first word appears twice and the second once.',
            'Here we call an ordered list of numbers a **vector**. Each number is a coordinate. The number of coordinates is its dimension. To compare vectors in this calculation, each position must represent the same feature.',
          ],
          [
            'Weight the features',
            'Give each “stuck” 3 points and each “urgent” 1 point. Collect these rules in a weight vector [3, 1]. For [2, 1], you get 2 × 3 + 1 × 1 = 7. This **dot product** turns two equal-length lists into a single number.',
            'Multiplication gives two occurrences twice the contribution of one. Addition assumes those contributions accumulate. A zero weight ignores a feature. A negative weight subtracts points.',
            'Draw two rows on paper. Put message counts on top and weights below. Multiply vertically. Add the results horizontally. The same procedure works with thousands of columns.',
          ],
          [
            'Compute several scores',
            'Add a second row of weights [1, 4] for another category. For the same message it gives 2 × 1 + 1 × 4 = 6. Stack both weight rows into a rectangular array called a **matrix**. It computes both scores from the same input.',
            'Training adjusts numbers like these weights using examples. We call an adjustable number in a model a **parameter**. Inputs change with every message. Parameters usually stay fixed while you use the model.',
            'Our score of 7 can help rank messages. On its own it gives no probability. Next you will turn scores into chances of selecting each ending.',
          ],
        ],
        example: [
          'When the ranking flips',
          'Compare [3, 1] and [1, 4] for the message [1, 2]. The first rule gives 3 + 2 = 5. The second gives 1 + 8 = 9. The weight on “urgent” reverses the ranking.',
          'A message saying “this is no longer urgent” still contains the word “urgent”. Counting lost the word order and negation. Higher numerical precision for the weights cannot recover information discarded at the input.',
        ],
        trap: 'Large numbers can produce a large dot product. To interpret directional similarity, you also need to account for vector lengths.',
        lab: {
          title: 'Build your sorting rule',
          task: 'Keep the input [2, 1]. Find two different pairs of weights that give a score of zero. Change the second coordinate to 2. Are the pairs still equivalent?',
          controls: [
            ['First feature weight', '', -5, 5, 1, 3],
            ['Second feature weight', '', -5, 5, 1, 1],
            ['First feature', '', 0, 6, 1, 2],
            ['Second feature', '', 0, 6, 1, 1],
          ],
          calc: (a, b, x, y) => [x * a + y * b, x * a, y * b],
          metrics: [
            ['Score', 'points'],
            ['Feature 1', 'points'],
            ['Feature 2', 'points'],
          ],
          explain: (a, b, x, y) =>
            x +
            ' × (' +
            a +
            ') + ' +
            y +
            ' × (' +
            b +
            ') = ' +
            (x * a + y * b) +
            '. Adding 1 to the first feature changes the score by ' +
            a +
            ' point(s).',
          answer:
            '[1, −2] and [2, −4] both give 0 on [2, 1]. On [2, 2] they give −2 and −4. A single example cannot identify the weights.',
        },
        quiz: [
          [
            'Compute the dot product of [2, 0, 3] and [−1, 8, 4].',
            10,
            'points',
            'A zero feature contributes nothing.',
            '−2 + 0 + 12 = 10.',
          ],
          [
            'With weights [3, −2], how much does the score change if the second input increases by 4 and the first stays fixed?',
            -8,
            'points',
            'Give the signed change.',
            '4 × (−2) = −8. The first feature’s contribution stays the same.',
          ],
        ],
        recall: [
          'Why does an equal score on one message fail to prove two models are identical?',
          'Opposing contributions can cancel for that input. Change a single coordinate to isolate its effect.',
        ],
        terms: [
          ['Vector', 'An ordered list of numbers.'],
          ['Dot product', 'Sum of the products of matching coordinates in two vectors.'],
          ['Parameter', 'A number training can adjust, such as a weight.'],
          ['Matrix', 'A rectangular array of numbers.'],
          ['Scalar', 'A single number.'],
        ],
        refs: [
          [
            'Dive into Deep Learning · Vectors, matrices and the dot product',
            'https://d2l.ai/chapter_preliminaries/linear-algebra.html',
          ],
        ],
      },
      {
        title: 'From text to the next token',
        lead: 'Our tiny model has two possible endings for “The sky is”. Why might it write “gray” twice in a row, then “blue”?',
        sections: [
          [
            'Split the text before predicting',
            'A **language model** learns to assign probabilities to text sequences. We study one that extends a prompt by adding one unit at a time. We call this unit a **token**. Depending on the tokenizer, it might be a word, punctuation, a word fragment or even part of a character’s bytes.',
            'In our fictional dictionary, “The” has ID 7, “ sky” with its leading space has ID 12 and “ is” has ID 4. The text becomes [7, 12, 4]. These numbers serve as addresses. They tell you nothing about word similarity.',
            'For each ID, the model retrieves a row of numbers from a learned table. This is the token’s initial vector. It combines information from tokens already read. For now, imagine the result is the summary [2, 1].',
          ],
          [
            'From scores to probabilities',
            'Take weights [1, 0] for “blue” and [0, 1] for “gray”. The dot products give 2 and 1. The **softmax** function turns scores into probabilities. It maps each score to a positive number, then divides that number by the sum of all the positive numbers.',
            'That positive transformation is the exponential function, written exp. Start with two reference values. exp(0) equals 1 and exp(1) is about 2.718. Adding the same constant to every score multiplies all exponentials by one common factor. It cancels during division.',
            'Subtract 1 from both scores. You have 1 and 0. Blue gets 2.718 divided by 3.718, about 73%. Gray gets the rest. You just measured the model’s preference in this context. It consulted no weather report.',
          ],
          [
            'Choose and repeat',
            'A greedy choice keeps the highest score. A weighted random draw, called sampling, sometimes picks the alternative. Temperature divides scores before softmax. Lower positive temperatures amplify differences. Equal scores remain tied.',
            'The system adds the chosen ID to the context and repeats the process for the next one. This is **autoregressive** generation. It ends when a stopping condition is met, such as an end token or a length limit.',
            'Parameters stay fixed during this use of the model, called **inference**. Throughout this course you will trace where time goes between your prompt and the response.',
          ],
        ],
        example: [
          'A wider gap, a stronger preference',
          'Start with scores 2 and 0. At temperature 2, the divided scores become 1 and 0. The first has about a 73% chance. At temperature 1, exp(2) is about 7.39. The first probability rises to 7.39 ÷ 8.39, or 88%.',
          'This experiment limits the vocabulary to two choices. In a full model, all other candidate scores also contribute to the denominator before any filtering.',
        ],
        trap: 'A token probability indicates a local preference. It cannot tell you whether a sentence is true or how likely the entire response is to be correct.',
        lab: {
          title: 'Change how a sentence ends',
          task: 'Match the scores and vary the temperature. Then give blue a one-point lead. Estimate how often “blue” will appear in 20 draws at temperature 1. Run several batches.',
          controls: [
            ['Score for “blue”', '', -3, 5, 0.5, 2],
            ['Score for “gray”', '', -3, 5, 0.5, 1],
            ['Temperature', '', 0.25, 3, 0.25, 1],
          ],
          calc: (a, b, t) => {
            const p = 100 / (1 + Math.exp((b - a) / t))
            return [p, 100 - p]
          },
          metrics: [
            ['Blue', '%'],
            ['Gray', '%'],
          ],
          explain: (a, b, t) =>
            'The gap after temperature scaling is ' +
            ((a - b) / t).toLocaleString('en-US') +
            '. ' +
            (a === b
              ? 'Neither option is favored.'
              : (a > b ? 'Blue' : 'Gray') + ' is favored. Observed frequencies may vary across batches.'),
          answer:
            'A tie always gives each option 50%. With blue one point ahead at temperature 1, expect 20 × 0.731 ≈ 14.6 blue draws per batch on average. Any single batch contains a whole number of blue draws, sometimes far from 15.',
        },
        quiz: [
          [
            'Four tokens in a vocabulary have equal scores and no other tokens are available. What probability does each receive?',
            25,
            '%',
            'Probabilities must add up to 100%.',
            '100 ÷ 4 = 25%. Positive temperature leaves the tie unchanged.',
          ],
          [
            'A model generates one token per step. It receives 60 tokens and generates 12, without truncation. How many tokens are in the final sequence?',
            72,
            'tokens',
            'The prompt also belongs to the sequence.',
            '60 + 12 = 72. The last generated token may still be waiting to serve as an input.',
          ],
        ],
        recall: [
          'What roles do the token ID, vector and probability play?',
          'The ID identifies a dictionary entry. The vector represents it numerically. The probability weights a possible continuation.',
        ],
        terms: [
          ['Token', 'A unit produced by the tokenizer and associated with an ID.'],
          ['Inference', 'Using a model to make a prediction.'],
          ['Softmax', 'Turns scores into positive proportions that add up to 1.'],
          [
            'Temperature',
            'A positive divisor applied to scores before softmax to control how concentrated the probabilities are.',
          ],
          ['Context', 'Sequence of items available to the model for its next prediction.'],
        ],
        refs: [
          ['Hugging Face · Tokenizers', 'https://huggingface.co/learn/llm-course/en/chapter2/4'],
          [
            'Dive into Deep Learning · Softmax',
            'https://d2l.ai/chapter_linear-classification/softmax-regression.html',
          ],
        ],
      },
    ],
  },
]
