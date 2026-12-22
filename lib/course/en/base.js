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
        lead: 'You run the lights at a theater. How would you show the next operator which switches to turn on?',
        sections: [
          [
            'Why 01 and 10 light up different lamps',
            'The right switch controls one lamp. The left switch controls two other lamps together. Draw a box under each switch. Write **0 for off** and **1 for on**. Each box holds one **bit**, a digit that can be 0 or 1.',
            'With **01**, only the right switch is on. One lamp lights up. With **10**, only the left switch is on. Two lamps light up. A 1 turns on a group. Its position tells you how many lamps are in that group.',
            '```\nLeft    Right    Lamps\n  0       0        0\n  0       1        1\n  1       0        2\n  1       1        3\n```',
            'You just wrote the numbers from 0 to 3 using only two digits. This is **binary**. Here, read 10 as “one, zero.” It means two.',
          ],
          [
            'Why add 4 lamps, then 8?',
            'You want exactly one setting for each total, with no gaps. You can already light 0, 1, 2 or 3 lamps. What group size should you add on the left? A group of 3 gives you two ways to make 3. A group of 5 leaves no way to make 4.',
            'Choose **4**. With that switch off, you still get 0 through 3. Turn it on to add 4 to each total. Now you get 4 through 7. The next missing number is **8**. That’s why the group size doubles.',
            '```\nGroup size   8  4  2  1\n13 lamps     1  1  0  1\n14 lamps     1  1  1  0\n```',
            'For **13**, switch on 8 and 4. You have 12. Another 2 would take you past 13, so leave that group off. Turn on the single lamp. You get 8 + 4 + 1, or **1101** in binary.',
            'For **14**, keep the 12, switch off the single lamp and turn on the pair. The zero in **1110** holds the place of the single lamp. Remove it and 111 means 4 + 2 + 1, or 7.',
          ],
          [
            'From switches to the letter A',
            'A circuit in a computer can tell a low electrical signal from a high one. We can call the low signal 0 and the high signal 1. These are the same two choices we had with a switch.',
            'A **byte** holds eight bits. Start on the right and double the group size as you move left. After 1, 2, 4 and 8 come 16, 32, 64 and 128.',
            'To write 13 in eight boxes, add four zeros on the left. **00001101** still means 13 because the four new groups stay off.',
            '```\n128 64 32 16  8  4  2  1\n  0  0  0  0  1  1  0  1\n  0  1  0  0  0  0  0  1\n```',
            'Try **01000001**. The rightmost 1 counts for 1. The other sits under 64. That gives **65**. To read text, software follows a rule that matches sequences of bytes to characters. We call this rule an **encoding**. In the **UTF-8** encoding, that byte gives the letter **A**.',
          ],
        ],
        example: [
          'How much space does “café” take?',
          'In UTF-8, each letter of “cafe” without the accent takes one byte, just like A. That makes four bytes.',
          'Replace the e with the letter é. Here, UTF-8 uses two bytes for é. For “café” you get 1 + 1 + 1 + 2 = **5 bytes**. At eight bits per byte, that gives **40 bits** for four letters.',
        ],
        trap: 'Two switches give four settings, from 0 to 3. Zero counts too. Each extra switch doubles the possibilities because you can leave it off or turn it on. Eight bits give 256 settings, from 0 to 255. We call these whole numbers unsigned because we reserve no codes for negative numbers.',
        lab: {
          title: 'Build a byte',
          task: 'Draw eight boxes. Where do the ones go to make 65? Check with the slider. Try again with 90. Starting at 90, what happens when you turn on the rightmost switch?',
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
              ? 'In UTF-8, this gives ' + (n === 32 ? 'a space.' : '“' + String.fromCharCode(n) + '”.')
              : n > 127
                ? 'This byte alone cannot represent a complete UTF-8 character.'
                : 'In UTF-8, this byte represents a control character. For example, code 10 marks a line break.'),
          answer:
            '65 = 64 + 1, or 01000001, the letter A. For 90, take 64. You need 26 more, so 32 is too much. Add 16, then 8, then 2. You get 01011010, the letter Z. Turning on the rightmost switch adds 1 to give 91.',
        },
        quiz: [
          [
            'The lighting desk needs 17 scenes, from night to daylight. Each switch setting selects one scene. What is the smallest number of switches you need, with one bit per switch?',
            5,
            'bits',
            'Two switches give four codes, including both off. Each new switch doubles the number of codes. Stop when you have at least 17 codes.',
            'Four bits give 16 codes. You need one more. Five bits give 32 codes. You can use 17 and keep 15 in reserve.',
          ],
          [
            'Go back to groups of lamps. The rightmost switch controls one lamp. Each group to the left is twice as large. How many lamps light up with 10110000?',
            176,
            '',
            'Write 128, 64, 32, 16, 8, 4, 2, 1 above the eight digits. Keep the groups marked 1.',
            'The 0 after the first 1 leaves the group of 64 off. The last four groups also stay off. You light 128 + 32 + 16 = 176 lamps.',
          ],
        ],
        recall: [
          'Two signs receive the byte 01000001. Why does the seat display show 65 while the text display shows A?',
          'Each sign follows its own reading rule. The seat display adds 64 and 1 to get 65. The text display uses UTF-8, which maps this byte to A.',
        ],
        terms: [
          ['Bit', 'A digit that records one of two states, 0 or 1.'],
          ['Byte', 'A group of eight bits, abbreviated B.'],
          ['Encoding', 'A rule for representing information with symbols such as zeros and ones.'],
          ['UTF-8', 'A rule for writing text in bytes. It uses one byte for A and two for the letter é.'],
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
            'Add startup time if the transfer must wait for it. Count it once per request, meaning once per independent read. One large transfer can finish sooner than many small transfers in sequence.',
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
            'Does this message belong at the repair desk? To measure that, give each “stuck” 3 points and each “urgent” 1 point. Collect these rules in a weight vector [3, 1]. For [2, 1], you get 2 × 3 + 1 × 1 = 7. This **dot product** turns two equal-length lists into a single number.',
            'Multiplication gives two occurrences twice the contribution of one. Addition assumes those contributions accumulate. A zero weight ignores a feature. A negative weight subtracts points.',
            'Draw two rows on paper. Put message counts on top and weights below. Multiply vertically. Add the results horizontally. The same procedure works with thousands of columns.',
          ],
          [
            'Compute several scores',
            'A second desk handles priority requests. Give it its own row of weights, [1, 4]. For the same message it gives 2 × 1 + 1 × 4 = 6. Repair wins, 7 to 6. Stack both weight rows into a rectangular array called a **matrix**. It computes both scores from the same input.',
            'Training adjusts numbers like these weights using examples. We call an adjustable number in a model a **parameter**. Inputs change with every message. Parameters usually stay fixed while you use the model.',
            'Our score of 7 can help rank messages. On its own it gives no probability. Next you will turn scores into chances of selecting each ending.',
          ],
        ],
        example: [
          'When the ranking flips',
          'Another message contains one “stuck” and two “urgent”. Its list is [1, 2]. The repair weights, [3, 1], give 3 + 2 = 5. The priority weights, [1, 4], give 1 + 8 = 9. The weight on “urgent” reverses the ranking.',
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
            'A greedy choice keeps the highest score. A weighted random draw, called sampling, sometimes picks the alternative. Think of a prize wheel where “blue” fills 73%. Every draw starts from the same chances, so “gray” can come up twice in a row. Temperature divides scores before softmax. Lower positive temperatures amplify differences. Equal scores remain tied.',
            'The system adds the chosen ID to the context and repeats the process for the next one. This is **autoregressive** generation. It ends when a stopping condition is met, such as an end token or a length limit.',
            'Parameters stay fixed during this use of the model, called **inference**. Throughout this course you will trace where time goes between your prompt and the response.',
          ],
        ],
        example: [
          'A wider gap, a stronger preference',
          'Go back to scores 2 and 1. At temperature 1, the gap is 1 and “blue” has about a 73% chance. At temperature 0.5, the divided scores become 4 and 2. Subtract 2 from both and you have 2 and 0. exp(2) is about 7.39 and exp(0) is 1. The chance of “blue” rises to 7.39 ÷ 8.39, or 88%.',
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
