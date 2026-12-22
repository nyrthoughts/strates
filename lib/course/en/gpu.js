export const gpu = [
  {
    title: 'The machine',
    intro:
      'Follow a number from memory to a compute circuit. Count the work and find the circuits waiting for data.',
    caseTitle: 'Can one token keep a GPU busy?',
    brief:
      'A team sends vectors from 32 users through one model layer. Each vector has 4,096 values. The layer produces 4,096 new values per user. Each number occupies two bytes. Explain to the service owner what changes when you batch requests.',
    steps: [
      [
        'Sketch both inputs and the output. How much arithmetic does the batch require?',
        'All users share the weights. Count two operations for each multiply followed by an addition.',
        'Stack the vectors into a 32 × 4,096 matrix. Multiply by a 4,096 × 4,096 weight matrix. Each of the 32 × 4,096 outputs requires 4,096 multiply-adds. Total work is 2 × 32 × 4,096 × 4,096 = 1,073,741,824 FLOP. Separate requests need the same useful arithmetic.',
      ],
      [
        'Estimate traffic when weights are read once per batch and once per user. Ignore caching across users.',
        'Separate the weights from inputs and outputs. Use 1 MiB = 1,048,576 bytes.',
        'Weights take 4,096² × 2 = 32 MiB. Inputs and outputs add 32 × 4,096 × 2 = 0.25 MiB each. The batch needs at least 32.5 MiB. Separate calls that reread all weights require 32 × 32 + 0.5 = 1,024.5 MiB. L2 cache hits can narrow this gap in main memory traffic.',
      ],
      [
        'One block computes a 64 × 128 output tile. How many blocks can run? Can they occupy all 132 SMs on an H100 SXM?',
        'Round each grid dimension up before multiplying.',
        'One strip of 64 rows covers all 32 users. The other dimension needs 4,096 ÷ 128 = 32 strips. With 32 blocks, at most 32 of 132 SMs work at once. Half of each tile lies outside the output.',
      ],
      [
        'Propose another tiling and two measurements that would justify keeping it.',
        'Try 16 rows by 32 columns. Consider overall throughput and individual waiting time.',
        'With 16 × 32 tiles, 32 ÷ 16 = 2 row groups and 4,096 ÷ 32 = 128 column groups yield 256 blocks without wasted edges. More independent work can run. Smaller tiles may increase overhead and reread weights. Compare tokens per second and inter-token latency under identical traffic. Measure actual memory reads before crediting a speedup to reuse.',
      ],
    ],
    lessons: [
      {
        title: 'What does the arithmetic inside a GPU?',
        lead: 'A machine can compare thousands of scores in parallel. It still has to select the next token before using it. Learn to distinguish these two cases.',
        sections: [
          [
            'Find dependencies',
            'Write down 3, 8 and 5. Ask three people to double one number each. They finish together, in one round: 6, 16 and 10. Now ask each person to double the previous result and add their own number. The first person keeps 3. The second computes 2 × 3 + 8 = 14, but needs the first result. The third waits for that 14 to find 33. A link between two calculations is a **dependency**.',
            'A central processing unit, or **CPU**, spends many circuits on advancing a few instruction streams quickly, even through branches. A graphics processing unit, or **GPU**, excels at applying the same instructions to many independent inputs. Both can work in parallel, each favoring different workloads.',
          ],
          [
            'From program to silicon',
            'An instruction controls circuits built from transistors, components that control current flow. Connected as logic gates, they can add binary numbers. NVIDIA GPUs group compute circuits into **streaming multiprocessors** or **SMs**. An H100 SXM has 132 of them on its die. The numbers to process wait next to it, in stacks of HBM memory. A plate of very fine wires, the **interposer**, links the two.',
            'Suppose the CPU asks the GPU to double a million values. With CUDA, NVIDIA’s programming platform, it can launch a function called a **kernel**. Each logical execution, a **thread**, gets an index. Thread 42 might double value 42. If it reads 7, it stores 14.',
          ],
          [
            'Groups of 32',
            'Threads form blocks. Each block runs on one SM. Within a block, groups of 32 threads called **warps** issue common instructions. The circuits that calculate side by side are called **lanes**. Their number depends on the chip and the instruction. Our model has 8, so a warp takes 32 ÷ 8 = 4 rounds. When threads take different branches, some lanes may sit idle while others advance. This is divergence.',
            'An SM can hold several warps and switch to another while waiting for data. Specialized **Tensor Cores** multiply and accumulate small arrays of numbers. Both Hopper H100 and Blackwell B200 have them. Supported number formats and throughput differ.',
          ],
        ],
        example: [
          'Project, then choose',
          'Given “The capital of France is”, a model scores many candidate tokens. With the necessary inputs available, many scores can be computed simultaneously. If each score were a single task, the 8 lanes of our model would finish 32 of them in 4 rounds. One lane would need 32.',
          'Choosing “Paris” changes the context for the next step. Standard autoregressive generation requires that choice before computing the exact continuation. A GPU can still work on several independent conversations together.',
        ],
        trap: 'A warp does not reserve 32 SMs or 32 processors. A thread is logical work. An SM consists of physical circuits that share this work.',
        lab: {
          title: 'Fill a warp',
          task: 'Predict what happens when a block grows from 64 to 65 threads. Then try 96.',
          controls: [['Threads per block', 'threads', 1, 256, 1, 64]],
          calc: (t) => [(100 * t) / (32 * Math.ceil(t / 32)), Math.ceil(t / 32), 32 * Math.ceil(t / 32) - t],
          metrics: [
            ['Active lanes', '%'],
            ['Warps needed', 'warps'],
            ['Empty slots', 'lanes'],
          ],
          explain: (t) =>
            `The block needs ${Math.ceil(t / 32)} groups of 32. Divide ${t} threads by ${32 * Math.ceil(t / 32)} slots. ${t % 32 ? 'The last group is incomplete.' : 'All groups are full.'} This assumes each thread executes the same instruction. It measures lane use within these warps, not chip utilization.`,
          answer:
            'At 64, two warps are full. At 65, the block needs three warps. Its threads occupy 65 ÷ 96 ≈ 67.7% of the lanes. At 96, all three warps are full. A single extra element can change the division of work.',
        },
        quiz: [
          [
            'Each block contains 100 threads. How many warps do 10 blocks need?',
            40,
            'warps',
            'The final warp of one block cannot accept threads from another block.',
            '100 ÷ 32 = 3.125. Round up to 4 per block and multiply by 10.',
          ],
          [
            'In a full warp, only eight threads take the first branch. What percentage of lanes sit idle during that branch?',
            75,
            '%',
            'Count the waiting threads, then divide by 32.',
            '24 of 32 threads wait. That gives 75% for this instruction alone.',
          ],
        ],
        recall: [
          'Why can a GPU compute many scores at once while generation still proceeds token by token?',
          'Scores share a known input. The next step depends on the selected token. Batching independent conversations increases parallelism.',
        ],
        terms: [
          ['CPU', 'Central processor that runs general instructions and directs the program.'],
          ['GPU', 'Processor designed to advance many calculations in parallel.'],
          ['SM', 'Physical group of compute circuits and memory on an NVIDIA GPU.'],
          ['Kernel', 'Function launched on a GPU to process data.'],
          ['Thread', 'Logical execution of an instruction sequence.'],
          ['Warp', 'Group of 32 threads on the NVIDIA GPUs studied here.'],
          ['Tensor Core', 'Circuit specialized in operations on small matrix tiles.'],
        ],
        refs: [
          [
            'NVIDIA · CUDA programming model',
            'https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html',
          ],
          ['JAX Scaling Book · GPU anatomy', 'https://jax-ml.github.io/scaling-book/gpus/'],
        ],
      },
      {
        title: 'Follow a weight through memory',
        lead: 'Your model fits in GPU memory. The circuits still wait for data. Follow a single weight to find out why.',
        sections: [
          [
            'Start in main memory',
            'A **weight** is a learned value, such as 0.8, that controls how an input influences a result: an input of 5 counts for 0.8 × 5 = 4. Once loaded, weights often reside in GPU memory, or **VRAM**. H100 SXM uses high bandwidth memory, or HBM. Memory stacks close to the compute circuits provide many transfer lanes.',
            'H100 SXM specifications list 80 GB of capacity and 3.35 TB/s of memory bandwidth. **Capacity** limits what fits at once: a 60 GB model fits and leaves 20 GB free. **Bandwidth** limits what you can read or write per second. In decimal units, 3.35 TB/s = 3,350 GB/s.',
          ],
          [
            'Move closer to the arithmetic',
            'A **cache** keeps copies of data for likely reuse. Multiple SMs share the L2 cache, about 50 MB on H100. An L2 hit can avoid another HBM read. Take a 4 MB block used three times. If its copy stays in L2, the HBM supplies 4 MB. Without a copy, it supplies 4 + 4 + 4 = 12. Each SM also has an L1 cache and shared memory.',
            'Shared memory gives a block a small, fast area its program can organize. On H100, an SM can dedicate up to 228 KiB to it. Nearby caches and shared memory use **SRAM**, a fast technology that takes substantial area per bit. Hardware manages caches automatically. Programs choose which values to keep in shared memory.',
            'Finally, **registers** can hold intermediate thread results across several operations before a write to memory. These locations serve distinct roles. A load may bypass some of them.',
          ],
          [
            'Crossing GPU boundaries',
            'PCI Express connects a GPU to other server components. NVLink enables fast exchanges between compatible GPUs. Networks such as InfiniBand connect servers. Each path has its own bandwidth and startup delay.',
            'Check traffic direction when comparing specifications. The advertised 900 GB/s of NVLink on H100 SXM counts both directions. Assume about 450 GB/s one way when all relevant links are available. Picture lines of 50 GB/s each: the HBM has 67, NVLink has 9 one way, and a 50 GB/s network link has one.',
          ],
        ],
        example: [
          'The first byte',
          'On a hypothetical 50 GB/s link, transferring 100 MB takes 0.1 ÷ 50 = 0.002 s, which is 2 ms or 2,000 microseconds. A 5 microsecond startup raises that to 2,005 microseconds, or 2.005 ms.',
          'Sending 1 kB takes only 0.02 microseconds. With the same startup, it takes 5.02. Combining small messages can help more than doubling bandwidth.',
        ],
        trap: 'The 50 MB L2 capacity tells you little about cache bandwidth or whether a value stays resident. Measure transfers at the HBM boundary to count crossings.',
        lab: {
          title: 'Find the limiting link',
          task: 'Predict the time to move 900 MB at 450 GB/s. Try 3,350 GB/s, then 50 GB/s. Keep startup at zero.',
          controls: [
            ['Bandwidth', 'GB/s', 50, 3500, 50, 450],
            ['Block', 'MB', 50, 3000, 50, 900],
            ['Startup', 'µs', 0, 500, 5, 0],
          ],
          calc: (d, v, t) => [v / d + t / 1000, v / d, (100 * (t / 1000)) / (v / d + t / 1000)],
          metrics: [
            ['Total time', 'ms'],
            ['Transfer alone', 'ms'],
            ['Startup share', '%'],
          ],
          explain: (d, v, t) =>
            `${v.toLocaleString('en-US')} MB ÷ ${d.toLocaleString('en-US')} GB/s gives milliseconds directly. Add ${t} µs divided by 1,000. ${t / 1000 > v / d ? 'Startup dominates.' : 'Moving data takes at least as long as startup.'} Assume the link delivers its rated bandwidth.`,
          answer:
            '900 ÷ 450 = 2 ms. Reading that data at 3,350 GB/s takes about 0.269 ms. At 50 GB/s it takes 18 ms. The simulator compares alternative paths. For a real transfer, trace its route and identify stages that can overlap.',
        },
        quiz: [
          [
            'A calculation uses a 2 MB block 12 times. If all reads after the first hit cache, how many MB of HBM reads do you avoid?',
            22,
            'MB',
            'Compare twelve reads with one.',
            'Without reuse, you read 24 MB. The initial 2 MB read remains necessary. You save 22 MB.',
          ],
          [
            'A symmetric link advertises 800 GB/s in both directions combined. How many milliseconds does sending 2 GB one way require at minimum?',
            5,
            'ms',
            'Halve the advertised bandwidth first.',
            'One direction provides 400 GB/s. 2 ÷ 400 = 0.005 seconds or 5 ms.',
          ],
        ],
        recall: [
          'Why might reading a value only once speed up a GPU that already has enough memory?',
          'Capacity limits what fits. Bandwidth limits movement per second. Reusing a nearby copy can eliminate HBM transfers.',
        ],
        terms: [
          ['VRAM', 'Dedicated GPU memory that can hold weights and working data.'],
          ['HBM', 'High-bandwidth memory close to the processor using it.'],
          ['SRAM', 'Fast static memory used for on-chip caches.'],
          ['L2 cache', 'Memory shared across SMs that can avoid main memory traffic.'],
          ['Register', 'Storage close to the arithmetic circuits for intermediate results.'],
          ['NVLink', 'NVIDIA interconnect for high-speed exchanges between compatible components.'],
        ],
        refs: [
          ['NVIDIA · H100 SXM and H100 NVL', 'https://www.nvidia.com/en-us/data-center/h100/'],
          [
            'NVIDIA · Shared memory limits on Hopper',
            'https://docs.nvidia.com/cuda/hopper-tuning-guide/index.html',
          ],
          ['JAX Scaling Book · Memory and interconnects', 'https://jax-ml.github.io/scaling-book/gpus/'],
        ],
      },
      {
        title: 'Multiply two matrices by hand',
        lead: 'Two messages enter the same layer. Computing four scores reveals the formula for estimating work across billions of weights.',
        sections: [
          [
            'Each row describes an input',
            'A **matrix** is a rectangular table. Each row of X describes a message with two sample features. The first counts urgent words. The second counts dates. Message A gives [2, 1] and message B gives [0, 3].',
            'A layer transforms each input into a new list of numbers. Here it uses a weight matrix W. Read it by columns. The first column [3, 2] produces a priority score. The second [1, −1] compares urgency against dates. These names help interpret the example. Individual dimensions in real models may lack a clear meaning.',
          ],
          [
            'Row meets column',
            'For the first cell of Y = X × W, take row A and the priority column. Multiply corresponding elements and sum the products. This **dot product** gives 2 × 3 + 1 × 2 = 8. Change columns to get 2 × 1 + 1 × (−1) = 1.',
            'Try the second row before reading on. Priority is 0 × 3 + 3 × 2 = 6. The other score is 0 × 1 + 3 × (−1) = −3. Output rows are [8, 1] and [6, −3]. Each cell can be computed independently.',
          ],
          [
            'Estimate the compute cost',
            'Let M count input rows, K their length and N the weight columns. W needs K rows to pair each input with a weight. Predict the shape before doing arithmetic. **(M × K) times (K × N) gives (M × N)**.',
            '**GEMM** stands for general matrix multiplication. Here we study Y = X × W. For each output, start at zero and repeat “total ← total + input × weight” K times. A fused multiply-add, or FMA, counts as two floating-point operations, or two FLOP.',
            'This gives **2 × M × N × K FLOP**. Picture the volume of a box: M × N cells on the floor, a stack of K cubes on each one, two operations per cube. Adding K products by hand takes K − 1 additions. The hardware convention counts the initial accumulation into zero too.',
          ],
        ],
        example: [
          'Why doubling width costs so much',
          'Process 16 rows of length 128 to produce 256 scores per row. Each of the 4,096 outputs needs 128 FMAs, totaling 1,048,576 FLOP.',
          'Doubling both K and N doubles the work per output and the number of outputs. Work quadruples. Doubling M alone doubles work with the same weights.',
        ],
        trap: 'There are K × N weights. Arithmetic also depends on how many rows use them. To convert FLOP to time, divide by throughput in FLOP/s.',
        lab: {
          title: 'Reshape a layer',
          task: 'Start at M = 4, K = 8 and N = 4. Predict how doubling K affects outputs, work and weights. Then double M.',
          controls: [
            ['Rows M', 'rows', 1, 64, 1, 4],
            ['Length K', 'values', 1, 64, 1, 8],
            ['Columns N', 'columns', 1, 64, 1, 4],
          ],
          calc: (m, k, n) => [2 * m * k * n, m * n, k * n],
          metrics: [
            ['Work', 'FLOP'],
            ['Output cells', 'values'],
            ['Weights', 'values'],
          ],
          explain: (m, k, n) =>
            `(${m} × ${k}) times (${k} × ${n}) gives ${m * n} cells. Each requires ${k} FMAs. All ${m} rows share the same ${k * n} weights. Assume a dense product that visits every cell.`,
          answer:
            'Initially there are 256 FLOP, 16 outputs and 32 weights. K = 16 gives 512 FLOP and 64 weights for the same 16 outputs. Increasing M to 8 requires 1,024 FLOP for 32 outputs, still with 64 weights.',
        },
        quiz: [
          [
            'Row [2, 0, 3] meets column [4, 9, 2]. What goes in the cell?',
            14,
            'points',
            'Multiply corresponding values before adding.',
            '2 × 4 + 0 × 9 + 3 × 2 = 8 + 0 + 6 = 14.',
          ],
          [
            'X has 6 rows of 10 values. W has 10 rows and 5 columns. How many FLOP for X × W under the FMA convention?',
            600,
            'FLOP',
            'Find the output shape first.',
            '6 × 5 = 30 cells with 10 FMAs each and 2 FLOP per FMA. The product requires 600 FLOP.',
          ],
          [
            'K and N both grow from 100 to 300. With a fixed row count, by what factor does work increase?',
            9,
            '×',
            'Two dimensions change.',
            'There are three times as many columns, each three times as long. The factor is 3 × 3 = 9.',
          ],
        ],
        recall: [
          'Where does the two in 2MNK come from?',
          'Each of M × N outputs needs K multiply-adds. Each FMA counts as one multiplication and one addition.',
        ],
        terms: [
          ['Matrix', 'Table of numbers arranged in rows and columns.'],
          ['GEMM', 'General matrix multiplication. An operation that generalizes the product of two matrices.'],
          ['FMA', 'Fused multiply-add. A multiplication and addition with a single rounding of the result.'],
          ['FLOP', 'One floating-point operation. FLOP/s measures throughput.'],
        ],
        refs: [
          [
            'NVIDIA · GEMM arithmetic and dimensions',
            'https://docs.nvidia.com/deeplearning/performance/dl-performance-matrix-multiplication/index.html',
          ],
        ],
      },
      {
        title: 'Tile the work to read less',
        lead: 'The same multiplication can generate very different memory traffic. Sketch four cells on paper to see how to save reads.',
        sections: [
          [
            'Share a small rectangle',
            'Draw a two-row, two-column output. Each cell needs one row of X and one column of W. Both contain four values. Loading independently costs eight reads per cell, or 32 reads in total.',
            'The top two cells share a row of X. The left two share a column of W. Two rows and two columns, or 16 values, suffice for all four outputs. The multiplications stay the same.',
          ],
          [
            'Keep sums near the circuits',
            '**Tiling** assigns a rectangular output region to a thread block. For large K, entire rows and columns may exceed nearby memory capacity. Process them in chunks.',
            'The block loads slices of rows and columns into shared memory. Threads cooperate to make each value available before use. They multiply slices, accumulate partial sums and repeat with the next slice. After covering K, they write the results.',
            'A larger tile offers more reuse. It also consumes more shared memory and registers. Fewer blocks may fit on one SM at a time. Measure this trade-off for the exact problem shape.',
          ],
          [
            'When a few cells change everything',
            'Suppose each tile always covers 64 columns. An output of width 128 needs two tiles across. At 129 columns it needs three. The last block can mask unused work or follow a special path. Nearly identical shapes can have different costs.',
            '**Alignment** also matters. Suitable addresses and lengths allow transfer instructions to load neighboring values efficiently. The right multiple depends on the format, instructions and library.',
            'A small product may have too few tiles to feed all SMs. If one tile remains after a full wave of blocks, many SMs wait for it. This happens even with full tiles.',
          ],
        ],
        example: [
          'Count reads for an 8 × 8 output',
          'With K = 16, independent cells require 64 × 32 = 2,048 value reads. The two input arrays of sizes 8 × 16 and 16 × 8 contain 256 values in total.',
          'A single tile loading each input once cuts requests to distant memory eightfold. The 64 output writes remain. Caches might already absorb some repeated reads in the first version.',
        ],
        trap: 'Tile fill alone cannot predict lost time. Programs can change tiling or skip instructions. Use this estimate to choose which shapes to benchmark.',
        lab: {
          title: 'Create an almost empty tile',
          task: 'Keep 128 output rows and 64 × 64 tiles. Compare widths of 128, 129 and 192 columns. Predict when utilization falls.',
          controls: [
            ['Output columns', 'columns', 1, 384, 1, 128],
            ['Output rows', 'rows', 1, 384, 1, 128],
            ['Tile side', 'cells', 16, 128, 16, 64],
          ],
          calc: (n, m, t) => {
            const blocks = Math.ceil(m / t) * Math.ceil(n / t)
            return [(100 * m * n) / (blocks * t * t), blocks, blocks * t * t - m * n]
          },
          metrics: [
            ['Useful cells', '%'],
            ['Tiles', 'blocks'],
            ['Outside output', 'cells'],
          ],
          explain: (n, m, t) =>
            `The grid needs ${Math.ceil(m / t)} row groups and ${Math.ceil(n / t)} column groups. Each block reserves a square of ${t * t} slots. ${m % t || n % t ? 'The edge is partly empty.' : 'The tiles fit exactly.'} This model assigns a fixed tile to each block.`,
          answer:
            'At 128 columns, four blocks cover the output exactly. At 129, six blocks are needed. Utilization drops to 129 ÷ 192 ≈ 67.2%. At 192, all six blocks are full.',
        },
        quiz: [
          [
            'A 90 × 200 output uses tiles of 32 rows by 64 columns. How many blocks are needed?',
            12,
            'blocks',
            'Round each dimension up separately.',
            'Three row groups and four column groups give 12 blocks. Dividing areas alone misses both edges.',
          ],
          [
            'For a 4 × 8 tile with K = 10, how many input values must you read if each is loaded once?',
            120,
            'values',
            'Rows and columns are reused within the tile.',
            'Four rows of 10 and eight columns of 10 give 40 + 80 = 120 values. Exclude writes.',
          ],
        ],
        recall: [
          'Why might larger tiles speed up a large product but slow a small one?',
          'Local sharing reduces repeated reads. Larger tiles consume resources and may leave too few independent blocks or too many empty cells.',
        ],
        terms: [
          ['Tile', 'Small rectangle of data processed together by a thread group.'],
          [
            'Alignment',
            'How well addresses or dimensions fit the groups of data an instruction handles efficiently.',
          ],
          ['Partial sum', 'Intermediate result before all terms of a dot product have been included.'],
        ],
        refs: [
          [
            'NVIDIA · Tiling, alignment and edge effects',
            'https://docs.nvidia.com/deeplearning/performance/dl-performance-matrix-multiplication/index.html',
          ],
          [
            'NVIDIA · Reuse in shared memory',
            'https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/index.html',
          ],
        ],
      },
    ],
  },
  {
    title: 'GPU limits',
    intro:
      'Find what limits an AI system’s speed. Separate storage, memory traffic and useful operations before choosing a GPU.',
    caseTitle: 'A 70-billion-parameter model on one H100',
    brief:
      'A team wants to run a dense 70-billion-parameter model on one H100 SXM. It promises 80 tokens per second for one conversation. Assume 80 decimal GB, 3,350 GB/s of HBM bandwidth and 990 TFLOP/s of dense BF16 compute. The following reserves and percentages are working assumptions.',
    steps: [
      [
        'Reserve 10 GB for context and other engine needs. Compare raw BF16, FP8 and INT4 weights. Which format would you test first for capacity?',
        'Convert bits to bytes. The 10 GB reserve leaves up to 70 GB for the entire weight representation.',
        'BF16 needs 140 GB, over budget. FP8 needs exactly 70 GB before scales. Any overhead breaks the budget. INT4 needs 35 GB before scales. Test it and check quality on representative requests.',
      ],
      [
        'Add a two-byte scale per group of 128 INT4 weights. How many GB remain after the reserve?',
        'Divide parameter count by 128 before multiplying by two. Assume full groups and no other storage overhead.',
        'Scales require 70 ÷ 128 × 2 = 1.09375 GB. Weights and scales occupy 36.09375 GB. After the reserve, 80 − 36.09375 − 10 ≈ 33.91 GB remain. A real engine may rearrange data and reserve more.',
      ],
      [
        'The team reports 95 tokens/s in INT4. Reconstruct its estimate. Recalculate with 80% bandwidth and 8 GB of extra traffic per token beyond weights and scales.',
        'In the second estimate, read all 36.09375 GB and add 8 GB of traffic. The 10 GB reserve represents capacity.',
        'Initially 3,350 ÷ 35 ≈ 95.7 tokens/s. Including scales, extra traffic and 2,680 GB/s usable bandwidth lowers the ceiling to 2,680 ÷ 44.09375 ≈ 60.8 tokens/s. The promise fails under these assumptions. At this bandwidth, 80 tokens/s would require at most 33.5 GB per token, less than the weights alone.',
      ],
      [
        'Another team proposes a batch of 296 conversations. Check the compute threshold for a square BF16 layer of width 4,096. Does this meet the request?',
        'Use I = B ÷ (1 + 2B/d) including layer inputs and outputs. Compare with 990 ÷ 3.35. Then revisit the promised metric.',
        'For B = 296 and d = 4,096, I ≈ 258.6 FLOP/B, below the 295.5 threshold. The first whole batch above the threshold is 346 in this model. The proposed system uses INT4 weights. Recalculate traffic and throughput for that kernel. Batching produces more tokens per step across conversations. A single conversation may still wait longer. Measure its inter-token latency at a fixed context length.',
      ],
    ],
    lessons: [
      {
        title: 'Roofline and two speed limits',
        lead: 'Your program uses barely a tenth of peak compute. Before suspecting a defect, estimate the work each byte enables.',
        sections: [
          [
            'Time two requirements',
            'Suppose an operation needs 600 billion FLOP and moves 12 GB between HBM and the processor. The GPU offers 300 trillion operations per second, or 300 TFLOP/s, plus 2,000 GB/s. Arithmetic alone takes 600 ÷ 300,000 s = 2 ms. Data alone takes 12 ÷ 2,000 s = 6 ms.',
            'Processing one slice while receiving the next overlaps compute and transfer. With ideal overlap, the longer duration sets the minimum, here 6 ms. With no overlap, the sum is 8 ms. Startup and stalls can add more.',
          ],
          [
            'Count work per byte',
            '**Arithmetic intensity** I divides useful work by traffic in FLOP per byte, or FLOP/B. Our operation reaches 600 billion ÷ 12 billion = 50 FLOP/B. Count actual reads and writes at the chosen boundary. Reading the same byte from HBM ten times counts ten times.',
            'Each second, two trillion bytes enable up to 50 × 2 trillion FLOP, or 100 TFLOP/s. Even with 300 TFLOP/s of compute, memory limits throughput here. This is **memory-bound**.',
          ],
          [
            'Read the bend',
            'The **Roofline** model plots the lower ceiling. Maximum throughput is the minimum of peak compute and bandwidth times I. The slope represents memory. The plateau represents arithmetic. Their intersection is the **ridge point**.',
            'Divide peak compute by bandwidth. For H100 SXM, use a rounded 990 TFLOP/s in dense 16-bit BF16 and 3.35 TB/s. The threshold is 990 ÷ 3.35 ≈ 295.5 FLOP/B. Above it, compute sets the lower theoretical ceiling. This is **compute-bound**.',
            'If measured performance sits far below both ceilings, look for too few tiles, gaps between launches or a poorly chosen format.',
          ],
        ],
        example: [
          'Read the specification footnote',
          'NVIDIA lists 1,979 BF16 TFLOP/s for H100 SXM under a sparsity condition. In structured 2-out-of-4 sparsity, two weights out of four are zero in a prescribed pattern, which lets hardware skip some work.',
          'For an ordinary dense matrix, use roughly half the advertised figure, or 990. With 1,979, the ridge would move from 295.5 to 590.7 FLOP/B, twice too far. An operation at 400 FLOP/B would then look memory-bound, although compute sets its limit.',
        ],
        trap: 'A program with little HBM traffic may wait on tiny network messages. The HBM curve excludes that path. Build a second limit using bytes exchanged over the network.',
        lab: {
          title: 'Move the Roofline ridge',
          task: 'At 100 FLOP/B, predict the gain from doubling peak compute from 990 to 1,980 TFLOP/s at 3.35 TB/s. Try 600 FLOP/B too.',
          controls: [
            ['Intensity', 'FLOP/B', 0, 800, 5, 100],
            ['Peak compute', 'TFLOP/s', 90, 2250, 10, 990],
            ['Bandwidth', 'GB/s', 500, 8000, 50, 3350],
          ],
          calc: (i, p, w) => [
            Math.min(p, (i * w) / 1000),
            (1000 * p) / w,
            100 * Math.min(1, (i * w) / (1000 * p)),
          ],
          metrics: [
            ['Useful ceiling', 'TFLOP/s'],
            ['Ridge point', 'FLOP/B'],
            ['Share of peak', '%'],
          ],
          explain: (i, p, w) =>
            `Memory permits ${i} × ${(w / 1000).toLocaleString('en-US')} = ${((i * w) / 1000).toLocaleString('en-US')} TFLOP/s. Compute peaks at ${p.toLocaleString('en-US')}. ${i * w === 1000 * p ? 'The ceilings coincide.' : i * w < 1000 * p ? 'Memory sets the limit.' : 'Compute sets the limit.'} These are ideal ceilings.`,
          answer:
            'At 100 FLOP/B, memory limits both cases to 335 TFLOP/s. At 600 FLOP/B, memory permits 2,010 TFLOP/s. The useful ceiling therefore rises from 990 to 1,980 TFLOP/s. This experiment varies one parameter on hypothetical hardware.',
        },
        quiz: [
          [
            'A machine offers 720 TFLOP/s and 3 TB/s. At what intensity do the ceilings meet?',
            240,
            'FLOP/B',
            'The tera prefixes cancel.',
            '720 ÷ 3 = 240 FLOP per byte.',
          ],
          [
            'A task requires 4 TFLOP and moves 10 GB. The machine offers 500 TFLOP/s and 2,000 GB/s. What minimum time is possible with ideal overlap?',
            8,
            'ms',
            'Find both durations separately and keep the longer one.',
            'Compute takes 4 ÷ 500 s = 8 ms. Memory takes 10 ÷ 2,000 s = 5 ms. At least 8 ms are needed.',
          ],
          [
            'On the H100 SXM used here, what maximum throughput can dense BF16 work at 40 FLOP/B reach?',
            134,
            'TFLOP/s',
            'Multiply intensity by 3.35 TB/s and compare with 990.',
            '40 × 3.35 = 134 TFLOP/s. Bandwidth sets the lower ceiling.',
          ],
        ],
        recall: [
          'Reconstruct the Roofline shape from first principles.',
          'Memory delivers a fixed number of bytes per second. Multiplying this rate by work per byte gives a rising line. Once compute peaks, the ceiling becomes horizontal.',
        ],
        terms: [
          ['Arithmetic intensity', 'Useful operations per byte transferred across a given boundary.'],
          ['Roofline', 'Model comparing theoretical compute and transfer ceilings.'],
          ['Ridge point', 'Intensity at which the memory ceiling reaches peak compute.'],
          [
            'Structured sparsity',
            'Regular pattern of zero weights that allows certain circuits to skip operations.',
          ],
        ],
        refs: [
          ['JAX Scaling Book · Deriving throughput limits', 'https://jax-ml.github.io/scaling-book/roofline/'],
          [
            'NVIDIA · H100 specifications and sparsity condition',
            'https://www.nvidia.com/en-us/data-center/h100/',
          ],
          ['JAX Scaling Book · Dense compute throughput', 'https://jax-ml.github.io/scaling-book/gpus/'],
        ],
      },
      {
        title: 'The batch threshold depends on the layer',
        lead: 'Someone claims a GPU becomes compute-bound at 300 conversations. Reconstruct the assumptions and find a counterexample.',
        sections: [
          [
            'Share a weight',
            'At each generation step, one conversation supplies a row of numbers to a layer. Group B independent conversations into a **batch**. The multiplication processes B rows with the same weights.',
            'If each weight crosses HBM once per batch, one multiplication and addition per row yield 2B FLOP per weight. Let s denote bytes per weight. Ignoring other transfers, intensity is **2B ÷ s**. BF16 uses two bytes, giving B FLOP/B.',
          ],
          [
            'Derive the approximation',
            'Reaching the Roofline ridge R requires 2B ÷ s ≥ R. Solving for B gives an approximate critical batch size **B_crit ≈ R × s ÷ 2**. With R ≈ 295.5 FLOP/B and two bytes per weight, this gives about 296 rows on our H100 SXM.',
            'This threshold describes one matrix product. During initial prompt processing, several positions in one conversation can supply multiple rows. Row count then differs from conversation count.',
          ],
          [
            'Include inputs and outputs',
            'Take a square layer of width d. Weights occupy d² values. Inputs and outputs, called **activations** here, occupy 2Bd values combined. Assume BF16 throughout, with each input and weight read once and each output written once.',
            'Divide 2Bd² FLOP by 2(d² + 2Bd) bytes. Cancel 2d² to obtain **I = B ÷ (1 + 2B/d)**. For B small relative to d, the denominator stays close to 1. Activations matter more as B grows. Picture a building: the weights are the ground, each row adds a floor, and the activations are the windows of two walls.',
            'For the exact model threshold, set 1/I = 1/B + 2/d equal to 1/R. This gives B = 1 ÷ (1/R − 2/d), provided the denominator is positive. If d ≤ 2R, no finite batch crosses the ridge.',
          ],
        ],
        example: [
          'A layer that never crosses',
          'With d = 512 and B = 256, activations take as many bytes as the weights. Traffic doubles and we get 256 ÷ (1 + 1) = 128 FLOP/B. At B = 1,024, they take four times as many bytes as the weights. We reach only 1,024 ÷ (1 + 4) = 204.8 FLOP/B.',
          'At very large B, 2B/d dominates the denominator. Intensity approaches d ÷ 2, or 256 FLOP/B. Even a huge batch stays below the H100 SXM ridge of 295.5 FLOP/B in this traffic model.',
        ],
        trap: 'Larger batches can raise total throughput while increasing individual wait times. Quantized weights, rereads, caches and neighboring operations also shift the threshold. Training research uses critical batch size in a different sense.',
        lab: {
          title: 'Find the first batch above the ridge',
          task: 'At width 4,096, compare B = 296 and B = 346. Then try to cross the ridge at width 512.',
          controls: [
            ['Batch size', 'rows', 1, 1024, 1, 296],
            ['Layer width', 'values', 512, 8192, 512, 4096],
          ],
          calc: (b, d) => [b / (1 + (2 * b) / d), b, 990 / 3.35, (100 * (2 * b)) / (d + 2 * b)],
          metrics: [
            ['With activations', 'FLOP/B'],
            ['Weights only', 'FLOP/B'],
            ['H100 ridge', 'FLOP/B'],
            ['Activation traffic', '%'],
          ],
          explain: (b, d) => {
            const r = 990 / 3.35
            return `These ${b} rows give ${(b / (1 + (2 * b) / d)).toLocaleString('en-US')} FLOP/B in BF16. ${d <= 2 * r ? 'Even a huge batch stays below the ridge with a ceiling of ' + d / 2 + ' FLOP/B.' : 'The first whole batch reaching the ridge contains ' + Math.ceil(1 / (1 / r - 2 / d)) + ' rows.'} Assume one HBM read per weight and no reuse of activations across layers.`
          },
          answer:
            'At 296 rows and d = 4,096, intensity reaches 258.6 FLOP/B. At 346 rows it reaches about 296.0, just above the ridge. At d = 512, any finite batch stays below 256 FLOP/B.',
        },
        quiz: [
          [
            'A layer uses one-byte weights on a machine with a 400 FLOP/B ridge for that format. What batch reaches the ridge counting only weights?',
            200,
            'rows',
            'Each weight provides two FLOP per row.',
            '2B ÷ 1 = 400 gives B = 200. Assume weights cross the memory boundary once.',
          ],
          [
            'For a square BF16 layer of width 1,024 and batch size 512, compute intensity including inputs and outputs.',
            256,
            'FLOP/B',
            'Use B ÷ (1 + 2B/d).',
            '512 ÷ (1 + 1,024/1,024) = 512 ÷ 2 = 256.',
          ],
          [
            'A batch of 32 conversations generates one token each every 20 ms. What total throughput do you observe?',
            1600,
            'tokens/s',
            'How many 20 ms steps fit in one second?',
            '50 steps per second × 32 tokens per step = 1,600 tokens/s. Each conversation gets 50 tokens/s.',
          ],
        ],
        recall: [
          'Why is 296 insufficient to configure a generation server?',
          'This threshold assumes a BF16 product on an H100 SXM with traffic dominated by weights read once. Layer shapes, activations, context and target latency influence the right batch.',
        ],
        terms: [
          ['Batch', 'Group of data processed together. Size depends on phase and operation.'],
          [
            'B_crit',
            'In this performance model, batch size at which matrix multiplication reaches the Roofline ridge.',
          ],
          ['Activation', 'Intermediate value a layer produces or consumes for a given input.'],
        ],
        refs: [
          ['JAX Scaling Book · Batch size and inference', 'https://jax-ml.github.io/scaling-book/inference/'],
          [
            'NVIDIA · Intensity by product shape',
            'https://docs.nvidia.com/deeplearning/performance/dl-performance-matrix-multiplication/index.html',
          ],
        ],
      },
      {
        title: 'Compress a weight while preserving its meaning',
        lead: 'How would you store 0.37 using four bits? Pick a scale and measure the error. See why two models of equal size can produce different results.',
        sections: [
          [
            'Choose representable values',
            'Four bits allow 16 codes. To represent real numbers, assign each code a value. **Quantization** replaces each number with an available approximation. Decide which values matter for your model.',
            'Signed INT4 usually represents integers from −8 to 7. For a simple symmetric scheme, use only −7 through 7. With a step of 0.1, also called the scale, code 4 means 4 × 0.1 = 0.4. To encode 0.37, compute 0.37 ÷ 0.1 = 3.7 and round to 4. Reading back 0.4 gives an absolute error of 0.03.',
          ],
          [
            'Balance resolution and range',
            'At this step, the largest representable value is 0.7. An input of 3 clips to 0.7. This **saturation** error can dwarf rounding error. Increasing the step to 0.5 represents 3 exactly but rounds 0.37 to 0.5. A weight of 0.58 also ends up at 0.5. Nothing separates the two any more.',
            'One outlier can force too coarse a step for other values. Divide the weight array into groups and store a scale per group. The small weights keep 0.1 and the group with the 3 takes 0.5. You gain local accuracy at a small storage cost.',
          ],
          [
            'Integers and floating point',
            'A floating-point number divides bits among sign, exponent and fraction. The exponent sets the order of magnitude. The fraction refines the value at that scale. Spacing grows with magnitude. BF16 uses 16 bits, with 8 for the exponent, 7 for the fraction and 1 for the sign.',
            'FP8 uses eight bits. E4M3 allocates four exponent bits and three fraction bits. E5M2 trades one fraction bit for greater range. An entire array can share one scale. MXFP8 assigns a scale per block of 32 values.',
            'On Blackwell, NVFP4 uses four-bit E2M1 floats. From zero up, their eight marks are 0, 0.5, 1, 1.5, 2, 3, 4 and 6, multiplied by the scale. At scale 0.1, a small weight of 0.04 becomes 0.05 instead of 0 in INT4. But 0.7 becomes 0.6. NVFP4’s 16-value groups add an FP8 scale per group and one global 32-bit scale. Two four-bit formats can therefore have different errors and read costs.',
          ],
        ],
        example: [
          'Decode the W4A16 label',
          'W denotes weights and A activations. W4A16 stores four-bit weights and uses 16-bit activations. Some implementations reconstruct higher-precision weights right before arithmetic. With code 4 and scale 0.1, the GPU reads back 0.4. Multiplied by an activation of 2, this weight gives 0.8. The original weight, 0.37, would have given 0.74. W8A8 uses eight bits for both.',
          'Measure memory, time per token and quality separately. Use identical prompts, including rare numbers and proper names. Compare metrics such as the share of correct answers.',
        ],
        trap: 'Small errors on individual weights cannot guarantee final quality. Errors may accumulate or cancel in a sum. A tiny change to two nearby scores can flip the token choice.',
        lab: {
          title: 'Tune an INT4 quantizer',
          task: 'For a value of 37 hundredths, compare steps of 10, 5 and 1 hundredths. Predict why the finest step might produce the largest error.',
          controls: [
            ['Value in hundredths', 'hundredths', 0, 120, 1, 37],
            ['Step in hundredths', 'hundredths', 1, 30, 1, 10],
          ],
          calc: (x, s) => {
            const q = Math.min(7, Math.round(x / s))
            return [(q * s) / 100, x / 100, q, Math.abs(q * s - x) / 100]
          },
          metrics: [
            ['Reconstructed value', ''],
            ['Original value', ''],
            ['Integer code', ''],
            ['Absolute error', ''],
          ],
          explain: (x, s) =>
            `Divide ${x} by ${s}, round to nearest with ties up and cap the code at 7. The maximum is ${((7 * s) / 100).toLocaleString('en-US')}. ${x > 7 * s ? 'The value exceeds the limit.' : x % s === 0 ? 'The value falls exactly on a mark.' : 'The value lies between two marks.'} The slider explores the positive half of the symmetric grid.`,
          answer:
            'A step of 0.10 reconstructs 0.40. At 0.05, code 7 gives 0.35. At 0.01, the code saturates at 7, giving 0.07 and an error of 0.30. The fine step reduced the range too much.',
        },
        quiz: [
          [
            'With maximum code 7 and step 0.25, what is the largest reconstructed value?',
            1.75,
            'unit',
            'Multiply the largest code by the step.',
            '7 × 0.25 = 1.75. Larger inputs saturate.',
          ],
          [
            'A group contains 64 four-bit weights and a 16-bit scale. How many bytes does it occupy before alignment?',
            34,
            'bytes',
            'First add the bits for weights and scale.',
            '(64 × 4 + 16) ÷ 8 = 34 bytes. Weights alone would take 32.',
          ],
          [
            'In NVFP4, count four bits per weight and eight local scale bits per group of 16. Ignoring the global scale, how many bits per weight on average?',
            4.5,
            'bits',
            'Spread the eight scale bits over 16 weights.',
            '4 + 8 ÷ 16 = 4.5 bits per weight.',
          ],
        ],
        recall: [
          'Why can a scale per group improve quantization?',
          'Only the outlier’s group needs to cover its range. Other groups can represent small values more accurately at the cost of storing and reading scales.',
        ],
        terms: [
          ['Quantization', 'Approximating numbers with a smaller set of representable values.'],
          ['INT4', 'Four-bit integer, often combined with a scale to represent weights.'],
          ['BF16', 'Sixteen-bit float with one sign bit, eight exponent bits and seven fraction bits.'],
          [
            'FP8',
            'Family of eight-bit floating-point formats with different trade-offs between range and precision.',
          ],
          ['NVFP4', 'Four-bit floating-point format with local and global scales.'],
          [
            'W4A16',
            'Four-bit weights and 16-bit activations. Actual compute precision depends on implementation.',
          ],
        ],
        refs: [
          [
            'NVIDIA · FP8, MXFP8 and FP4 in Transformer Engine',
            'https://docs.nvidia.com/deeplearning/transformer-engine-releases/release-2.16/user-guide/examples/fp8_primer.html',
          ],
          [
            'NVIDIA · Local and global scales in NVFP4',
            'https://docs.nvidia.com/deeplearning/transformer-engine/features/low_precision_training/nvfp4/nvfp4.html',
          ],
          [
            'NVIDIA · INT4 quantization in TensorRT',
            'https://docs.nvidia.com/deeplearning/tensorrt/latest/inference-library/quantized-types-schemes.html',
          ],
        ],
      },
      {
        title: 'How many tokens per second?',
        lead: 'A specification promises trillions of operations per second. Estimate how fast a response appears from the bytes actually transferred.',
        sections: [
          [
            'Keep two separate budgets',
            'Running a trained model is **inference**. The model first processes the prompt, then generates a continuation. **Decoding** produces successive tokens. Here we study one conversation with a dense model using nearly every weight each step.',
            'First count **bytes held at once**. For P parameters at q bits, raw weights occupy P × q ÷ 8 bytes. Add scales, retained context data, workspaces and software reservations. Exceeding capacity may require another format or distributing the model.',
            'Then count **bytes transferred per step**. Reserved memory may stay untouched while a tiny value can be read many times. The budgets can differ substantially. A 35 GB model reread for each token has moved 70 GB after two tokens, while memory still holds 35.',
          ],
          [
            'Derive a decoding ceiling',
            'Suppose the weights greatly exceed the GPU caches. For each new token the model reads them once from HBM. Add traffic for scales, context and intermediate results. Divide available GB/s by GB transferred per token. The GB cancel, leaving tokens/s.',
            'This assumes memory sets the pace. Check arithmetic too. A dense model with P weights needs roughly 2P FLOP per token for matrix products because each weight contributes a multiply-add. For 70 billion weights that is 140 billion operations. An H100 at 990 TFLOP/s does them in about 0.14 ms, while reading 35 GB takes it 10.45 ms, 74 times longer. Other operations add work, especially with long contexts.',
            'When several conversations share one pass over weights, divide batch traffic by duration to check bandwidth. For aggregate throughput, divide tokens produced by that duration. Each person usually receives only one token per step.',
          ],
          [
            'Check against a measurement',
            'Fix model, format, context length and conversation count. Exclude cold start for steady-state measurements. Time the intervals between tokens. Track HBM bytes per step and the gaps between kernels.',
            'If measured bytes exceed estimates, check rereads, context and conversions. If traffic matches but throughput lags, examine idle gaps and circuit utilization. Suppose a token arrives every 14 ms, or 71.4 tokens/s. Reading the weights explains 10.45 ms, 5 GB of context and scales add 1.49 ms, and 2.06 ms of waiting remain. If throughput exceeds the ceiling, check conversation count and the weights actually read.',
          ],
        ],
        example: [
          'Reconstruct 95.7 tokens/s',
          'Here 70B means 70 billion parameters. Raw INT4 weights take 70 × 4 ÷ 8 = 35 GB. At 3,350 GB/s one read needs at least 35 ÷ 3,350 seconds, about 10.45 ms.',
          'If this single read accounts for all traffic per token and nothing else slows compute, the ceiling is 3,350 ÷ 35 ≈ 95.7 tokens/s. Scales and context already lower it.',
        ],
        trap: 'A speed estimate can describe a configuration that cannot fit. Check capacity first. Distinguish one conversation’s rate, aggregate throughput and time to first token.',
        lab: {
          title: 'Vary traffic per token',
          task: 'Keep 70 billion INT4 weights. Increase extra traffic from 0 to 10 GB, then reduce available bandwidth from 100% to 75%. Estimate throughput before each change.',
          controls: [
            ['Traffic beyond weights', 'GB/token', 0, 40, 1, 0],
            ['Bandwidth share', '%', 10, 100, 5, 100],
            ['Parameters', 'billion', 2, 100, 2, 70],
          ],
          calc: (x, f, p) => [
            (3350 * f) / 100 / (p / 2 + x),
            (1000 * (p / 2 + x)) / ((3350 * f) / 100),
            p / 2,
            p / 2 + x,
          ],
          metrics: [
            ['Memory ceiling', 'tokens/s'],
            ['Minimum time', 'ms/token'],
            ['Raw weights', 'GB'],
            ['Total traffic', 'GB/token'],
          ],
          explain: (x, f, p) =>
            `Raw INT4 weights occupy ${p / 2} GB. Each step rereads all weights and moves ${x} additional GB including scales. Divide ${((3350 * f) / 100).toLocaleString('en-US')} GB/s by ${p / 2 + x} GB/token for one conversation. The traffic slider measures movement independently of reserved capacity.`,
          answer:
            'With 35 GB per token, the ceiling is 95.7 tokens/s. At 45 GB per token, it drops to 74.4. At 75% of nominal bandwidth, 2,512.5 ÷ 45 ≈ 55.8 tokens/s remain.',
        },
        quiz: [
          [
            'A dense model contains 13 billion BF16 weights. How many decimal GB do weights alone occupy?',
            26,
            'GB',
            'Each weight occupies two bytes.',
            '13 billion × 2 bytes = 26 billion bytes, or 26 GB.',
          ],
          [
            'One conversation moves 24 GB of weights and 6 extra GB per token at 1,800 GB/s. What is its decoding ceiling?',
            60,
            'tokens/s',
            'Add the volumes before dividing.',
            '1,800 ÷ (24 + 6) = 60 tokens/s under these assumptions.',
          ],
          [
            'After the first token, 120 generation intervals take three seconds in total. What is this conversation’s average rate during these intervals?',
            40,
            'tokens/s',
            'Each interval ends with a new token.',
            '120 tokens in three seconds give 40 tokens/s, an average interval of 25 ms.',
          ],
        ],
        recall: [
          'Why can models with identical VRAM footprints generate at different speeds?',
          'Traffic per token, arithmetic formats and read counts can differ. Context and request batching also change work per step.',
        ],
        terms: [
          ['Inference', 'Using a trained model to produce a result from an input.'],
          [
            'Decoding',
            'Phase when a language model generates continuation tokens, usually one per step per conversation.',
          ],
          ['Dense model', 'Model using nearly all its compute weights for each token.'],
          ['Aggregate throughput', 'Total tokens produced per unit time across all conversations.'],
        ],
        refs: [
          ['JAX Scaling Book · Prefill and decoding', 'https://jax-ml.github.io/scaling-book/inference/'],
          ['NVIDIA · H100 SXM HBM bandwidth', 'https://www.nvidia.com/en-us/data-center/h100/'],
        ],
      },
    ],
  },
]
