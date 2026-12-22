export const scale = [
  {
    title: 'Distributed computing',
    intro: 'Split a model, follow bytes between GPUs and find what delays the last operation.',
    caseTitle: 'A 400-billion-parameter model on eight GPUs',
    brief:
      'Serve a mixture of experts with 400 billion parameters and 35 billion active per token. You have eight 80 GB H100s linked by NVLink. Shared weights account for 16 billion of the 400 billion parameters. Reserve 18 GB per GPU for cache and workspaces. Initially ignore metadata. All sizes are decimal.',
    steps: [
      [
        'Does it fit in BF16 or FP8 if all weights are evenly sharded?',
        'Count resident parameters and add the per-GPU reserve.',
        'Total capacity is 640 GB. BF16 weights take 400 × 2 = 800 GB, or 100 GB per GPU before reserves. FP8 weights take 400 × 1 = 400 GB, or 50 + 18 = 68 GB per GPU including reserves. That leaves 12 GB per GPU for overhead. Verify FP8 quality and actual peak memory.',
      ],
      [
        'Compare TP = 8 with EP = 8 in FP8. For EP, replicate shared weights and split experts evenly. Does the reserve fit?',
        'Set aside 16 GB before dividing by eight.',
        'Ideal tensor parallelism (TP) leaves 12 GB free. With expert parallelism (EP), each GPU holds 16 + (400 − 16) / 8 = 64 GB. The 18 GB reserve raises this to 82 GB, exceeding capacity by 2 GB. Test TP or hybrid sharding of shared weights before reducing service capacity.',
      ],
      [
        'In a hybrid configuration that fits, one step slows from 11 to 19 ms. GPU assignments are 48, 16, 16, 16, 8, 8, 8 and 8. What test could isolate the problem?',
        'Compare peak load with the mean. Then find where the wait begins.',
        'The 128 assignments average 16, with a peak of 48 or three times the mean. With equal cost per assignment, the busiest GPU sets the group’s compute time. Replay identical inputs with the busy expert replicated if memory permits. Measure the last expert and communication separately. Imbalance alone cannot explain the extra 8 ms conclusively.',
      ],
    ],
    lessons: [
      {
        title: 'How GPUs communicate',
        lead: 'Two GPUs each computed half of a sum. How can both receive the complete result without routing all data back through the CPU?',
        sections: [
          [
            'Draw two circles around the GPUs',
            'A **node** is one machine in a cluster. Within the first circle, GPUs frequently exchange large arrays over fast links such as NVLink. NVSwitch connects multiple GPUs. Expanding this tightly connected domain is **scale-up**. It can span machines. NVIDIA’s GB200 NVL72 brings 72 GPUs into one NVLink domain.',
            'The second circle links domains over a network. This is **scale-out**. InfiniBand is a dedicated networking family. RoCEv2 carries remote direct memory access (RDMA) over Ethernet in routable packets. After setup, network adapters move data without CPU copies of each byte.',
          ],
          [
            'Add by hand',
            'A **collective** coordinates all participants in a group. A holds [2, 5] and B holds [3, 7]. Both want [5, 12]. This is a sum All-Reduce. B sends its 3 to A and A sends its 5 to B. A sums the first column and keeps 5. B sums the second and keeps 12. This distribution of reduced results is **Reduce-Scatter**.',
            'A and B then exchange pieces. Both reconstruct [5, 12]. This is **All-Gather**. If the next operation only uses the local piece, this second phase can sometimes wait.',
          ],
          [
            'Separate startup from transfer',
            'Connect p GPUs in a logical ring. Each phase takes p − 1 rounds. In each round a GPU sends S / p, where S is its original array size. Both phases send **2 × (p − 1) × S / p** per GPU. Independent simultaneous reception does not double elapsed time.',
            'Each round also incurs startup overhead. Many small messages can take longer than one large message of the same total size. Use effective one-way bandwidth for the path, excluding unrelated rack links.',
          ],
        ],
        example: [
          'Trace a 128 MB array',
          'With eight GPUs, each sends 14 chunks of 16 MB, or 224 MB. Effective bandwidth of 40 GB/s equals 40 MB/ms. Transfer takes 5.6 ms. Add 14 × 5 µs = 0.07 ms of startup. Estimated total is 5.67 ms.',
        ],
        trap: 'A 400 Gbit/s port peaks at 50 GB/s before overhead. Divide by eight bits per byte. Lab bandwidths are assumptions.',
        lab: {
          title: 'When more GPUs slow down a sum',
          task: 'Predict the cost of moving from 2 to 16 GPUs for 1 MB and 256 MB. Keep 40 GB/s and 5 µs. Which delay grows fastest for small arrays?',
          controls: [
            ['Participants', 'GPU', 2, 32, 1, 8],
            ['Local array', 'MB', 1, 256, 1, 128],
            ['Effective bandwidth', 'GB/s', 10, 200, 5, 40],
            ['Startup per round', 'µs', 0, 20, 1, 5],
          ],
          calc: (p, s, b, a) => [2 * (p - 1) * (s / p / b + a / 1000), (2 * (p - 1) * s) / p, 2 * (p - 1) * a],
          metrics: [
            ['Estimated time', 'ms'],
            ['Sent per GPU', 'MB'],
            ['Total startup', 'µs'],
          ],
          explain: (p, s, b, a) =>
            'Each GPU initiates ' +
            2 * (p - 1) +
            ' sends of ' +
            (s / p).toLocaleString('en-US') +
            ' MB. Startup accounts for ' +
            Math.round((100 * a) / (a + (1000 * s) / p / b)) +
            '% of elapsed time, ignoring congestion and overlap.',
          answer:
            'For 1 MB, time rises from 0.035 to about 0.197 ms. Total startup rises from 10 to 150 µs. For 256 MB, time rises from 6.41 to 12.15 ms. Transfer volume then dominates.',
        },
        quiz: [
          [
            'In a four-GPU ring, how many MB does each GPU send for an 80 MB All-Reduce?',
            120,
            'MB',
            'Count both phases and the size of each chunk.',
            'Two phases of three rounds send 80 / 4 = 20 MB per round. Each sends 6 × 20 = 120 MB.',
          ],
          [
            'One 90 MB transfer saturates a 240 Gbit/s link. What is the minimum time excluding startup?',
            3,
            'ms',
            'Convert bits to bytes.',
            '240 / 8 = 30 GB/s or 30 MB/ms. It takes 90 / 30 = 3 ms.',
          ],
        ],
        recall: [
          'When can you omit All-Gather after a sum?',
          'When the next operation can use just the result fragment already present on each GPU.',
        ],
        terms: [
          [
            'All-Reduce',
            'Operation combining contributions and returning the complete result to every participant.',
          ],
          ['NVLink', 'High-speed interconnect between NVIDIA accelerators.'],
          ['RDMA', 'Remote direct memory access performed by networking hardware.'],
          ['Scale-out', 'Adding capacity by networking multiple nodes or domains.'],
        ],
        refs: [
          [
            'NVIDIA NCCL · Collective operations',
            'https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/usage/collectives.html',
          ],
          ['NVIDIA · GB200 NVL72 architecture', 'https://www.nvidia.com/en-us/data-center/gb200-nvl72/'],
          [
            'NVIDIA · RoCE over Ethernet, p. 174',
            'https://docs.nvidia.com/networking/display/nvidia-mlnx-ofed-documentation-v24-10-2-1-8-0-lts-2024-lts-u2.pdf#page=174',
          ],
        ],
      },
      {
        title: 'What should you split?',
        lead: 'Four 80 GB GPUs are available. One training run needs 112 GB for its states: weights, gradients and optimizer data. Why does launching four copies fail?',
        sections: [
          [
            'Divide the examples',
            'With **data parallelism** (DP), each GPU holds a copy of the weights and processes different examples. Each computes a local gradient. For equally sized and weighted groups, add their mean gradients and divide by the number of groups. All GPUs apply the same update.',
            'Simple DP increases parallel work. Each GPU still stores all states. If one copy overflows, identify the category consuming memory.',
          ],
          [
            'Shard persistent states',
            'Consider AdamW with 16 bytes per parameter. Allocate two bytes to weights, two to gradients and twelve to the master copy and two optimizer moments. **ZeRO** removes redundant copies progressively. Stage 1 shards the twelve bytes. Stage 2 adds gradients. Stage 3 adds weights.',
            'Full sharding in **FSDP** (Fully Sharded Data Parallel) follows the last idea. Each GPU gathers the weights needed for a layer and can then release them. Budget temporary memory for gathering and prefetching the next layer.',
          ],
          [
            'Split the computation itself',
            '**Tensor parallelism** (TP) splits a matrix, for instance by columns. Each GPU produces different output components. If the next matrix splits along corresponding rows, each GPU computes a partial sum that must be combined. Frequent exchanges favor fast interconnects.',
            '**Pipeline parallelism** (PP) distributes successive layer stages. Activations flow between stages. Successive microbatches keep several stages busy at once. Idle gaps during startup and drain are pipeline bubbles.',
            '**Context parallelism** (CP) splits positions of a long sequence. A local attention query may require remote keys and values, so GPUs must exchange them. This helps with long sequences whose activations grow large.',
          ],
        ],
        example: [
          'The 112 GB case',
          'For seven billion parameters and four GPUs, plain DP needs 7 × 16 = 112 GB per GPU. ZeRO 1 brings this to 7 × (4 + 12 / 4) = 49 GB. ZeRO 3 reaches 7 × 16 / 4 = 28 GB. If stage 1 fits, measure its throughput before paying for stage 3 exchanges.',
        ],
        trap: 'The 28 GB figure represents ideal persistent storage per GPU. Measure peak usage including activations and weight gathers to determine whether training fits.',
        lab: {
          title: 'Pick the first stage that fits',
          task: 'For 12 billion parameters on four GPUs, reserve 15 GB of each 80 GB card for other needs. Predict the first stage leaving this margin. Test stages 0 through 3.',
          controls: [
            ['ZeRO stage', '', 0, 3, 1, 1],
            ['Parameters', 'billion', 1, 70, 1, 12],
            ['Participants', 'GPU', 1, 32, 1, 4],
          ],
          calc: (z, n, p) => [
            n * [16, 4 + 12 / p, 2 + 14 / p, 16 / p][z],
            n * (z < 3 ? 2 : 2 / p),
            n * (z < 2 ? 2 : 2 / p),
            n * (z < 1 ? 12 : 12 / p),
          ],
          metrics: [
            ['States per GPU', 'GB'],
            ['Weights', 'GB'],
            ['Gradients', 'GB'],
            ['Optimizer and copy', 'GB'],
          ],
          explain: (z, n, p) =>
            'At stage ' +
            z +
            ', ' +
            [
              'all states are replicated',
              'optimizer states are sharded',
              'gradients and optimizer states are sharded',
              'all states are sharded',
            ][z] +
            '. With 15 extra GB, the theoretical total ' +
            (n * [16, 4 + 12 / p, 2 + 14 / p, 16 / p][z] + 15 <= 80 ? 'fits within' : 'exceeds') +
            ' 80 GB per GPU.',
          answer:
            'The stages use 192, 84, 66 and 48 GB respectively. With 65 GB available, only stage 3 fits. After reserves, 17 GB remain.',
        },
        quiz: [
          [
            'With eight billion parameters, ZeRO 2 and eight GPUs, how much persistent memory does each GPU need under this convention?',
            30,
            'GB',
            'Only weights remain fully replicated.',
            '8 × (2 + 14 / 8) = 30 GB.',
          ],
          [
            'Six microbatches pass through four equal stages without pauses. How many time slots until the last forward pass finishes?',
            9,
            'slots',
            'The first microbatch finishes after four slots.',
            'The next five finish one slot apart. This takes 4 + 5 = 9 slots, excluding backward passes.',
          ],
        ],
        recall: [
          'Why not always start with full sharding?',
          'It reduces persistent replicas but adds weight gathers. When alternatives fit, compare throughput and peak memory.',
        ],
        terms: [
          ['DP', 'Parallelism across examples in a batch.'],
          ['ZeRO', 'Progressive sharding of training states to remove redundant copies.'],
          ['TP', 'Splitting operations on the same tensor.'],
          ['PP', 'Distributing successive layers across stages.'],
          ['CP', 'Splitting positions within one sequence.'],
        ],
        refs: [
          ['JAX Scaling Book · Parallelism for training', 'https://jax-ml.github.io/scaling-book/training/'],
          ['Rajbhandari et al. · ZeRO', 'https://arxiv.org/abs/1910.02054'],
          ['NVIDIA · Context Parallelism', 'https://docs.nvidia.com/megatron/parallelism-guide/context-parallel'],
        ],
      },
      {
        title: 'Find lost time',
        lead: 'Your trace shows 8 ms of compute and 6 ms of communication. How can a full step take 10 ms?',
        sections: [
          [
            'Draw two timelines',
            'Mark compute from 0 to 8 ms. At 4 ms, a result fragment becomes ready. Transfer starts then and ends at 10 ms. Both operations advance from 4 to 8 ms. This is **overlap**. Only 2 ms remain visible after compute.',
            'The **critical path** is the chain of dependencies determining when a step ends. Speeding up work that finishes long before its first use may change nothing. Find where an operation actually waits for its data.',
          ],
          [
            'Target the right delay',
            'Each layer delivers its gradient at a different moment. One big send waits for the last of them. Smaller groups leave earlier, while the next layers are still computing, but every send pays a fixed startup cost. NVSHMEM can initiate transfers from GPU code itself. DeepEP specializes in the expert exchanges covered next.',
            'Another gap appears when the CPU launches many short GPU programs called kernels. A **CUDA Graph** records operations and dependencies for replay in a single launch. The graph must be reusable or updatable. This targets launch overhead and cannot relieve saturated memory bandwidth within a single large kernel.',
          ],
          [
            'Measure useful compute',
            '**MFU** (Model FLOPs Utilization) compares useful model work to theoretical capacity during elapsed time. Sum GPU peaks for the actual format. Multiply by duration. Divide useful work by that budget and express as a percentage.',
            'For dense training, approximate useful work as 6 × parameters × tokens and document omissions. Recomputing an activation to save memory takes time without adding useful work under this definition. Compare MFU reports only when they count the same operations.',
          ],
        ],
        example: [
          'Calculate MFU by hand',
          'Two hypothetical GPUs offer 200 trillion operations per second together, or 200 TFLOP/s. In 10 ms they could perform 2,000 billion operations. With 800 billion useful operations, MFU is 800 / 2,000 = 40%. A 100% busy counter may include memory waits and copies.',
        ],
        trap: 'Four milliseconds of compute can hide at most four of six transfer milliseconds. Both operations may also slow each other if they share memory bandwidth.',
        lab: {
          title: 'Move a transfer on the trace',
          task: 'Keep compute at 8 ms and transfer at 6 ms. Move launch from 8 to 4 to 0 ms. When does moving earlier stop helping?',
          controls: [
            ['Transfer start', 'ms', 0, 16, 1, 8],
            ['Compute', 'ms', 4, 16, 1, 8],
            ['Transfer', 'ms', 1, 12, 1, 6],
          ],
          calc: (d, c, t) => [Math.max(c, d + t), Math.max(0, Math.min(t, c - d)), Math.max(0, d + t - c)],
          metrics: [
            ['Step end', 'ms'],
            ['Overlap', 'ms'],
            ['After compute', 'ms'],
          ],
          explain: (d, c, t) =>
            'Compute ends at ' +
            c +
            ' ms and transfer at ' +
            (d + t) +
            ' ms. ' +
            (d > c
              ? 'A gap precedes transfer.'
              : d + t > c
                ? 'Transfer delays completion.'
                : 'Compute determines completion.') +
            ' Assume data is ready at the selected start and resources are independent.',
          answer:
            'Completion falls from 14 to 10 to 8 ms. Starting at 2 ms already finishes at 8 ms. An earlier transfer cannot shorten the step further.',
        },
        quiz: [
          [
            'Four GPUs offering 100 TFLOP/s each perform 3 useful TFLOP in 15 ms. What is MFU?',
            50,
            '%',
            'Convert milliseconds to seconds.',
            'Capacity is 4 × 100 × 0.015 = 6 TFLOP. Half is useful.',
          ],
          [
            'A 17 ms trace contains only 12 ms of compute and 9 ms of copies with no gaps. How much overlaps?',
            4,
            'ms',
            'Adding durations counts overlap twice.',
            '12 + 9 − 17 = 4 ms.',
          ],
        ],
        recall: [
          'What kind of trace justifies testing CUDA Graphs?',
          'Repeated short kernels separated by CPU launch delays. Compare end-to-end time afterward.',
        ],
        terms: [
          ['MFU', 'Share of theoretical capacity spent on useful model operations.'],
          ['Critical path', 'Dependency chain determining the minimum observed duration.'],
          ['CUDA Graph', 'Reusable set of GPU operations and dependencies.'],
        ],
        refs: [
          ['Chowdhery et al. · PaLM and MFU', 'https://arxiv.org/abs/2204.02311'],
          ['NVIDIA · CUDA Graphs', 'https://developer.nvidia.com/blog/cuda-graphs/'],
          ['NVIDIA · NVSHMEM', 'https://developer.nvidia.com/nvshmem'],
        ],
      },
      {
        title: 'Experts for each token',
        lead: 'A model can store hundreds of billions of parameters and use only a fraction per token. Which count matters for compute, memory and networking?',
        sections: [
          [
            'Follow the router’s choice',
            'In a **mixture of experts** (MoE), certain layers contain several transformation networks called experts. A small learned router scores them using the token vector. The system selects, for example, the top two. It combines outputs using routing weights.',
            'Imagine four experts. After selection and normalization, the router assigns 0.7 to the first and 0.3 to the third. On one coordinate, they produce 10 and 20. The output is 0.7 × 10 + 0.3 × 20 = 13. An expert is a set of weights. It need not correspond to a recognizable academic subject.',
          ],
          [
            'Separate capacity and work',
            'Four billion shared parameters plus eight experts of two billion each require 4 + 8 × 2 = 20 billion stored parameters. Selecting two experts activates 4 + 2 × 2 = 8 billion per token, ignoring the router.',
            'Projection work depends on active parameters. Capacity depends on all resident weights. A large batch can collectively use every expert. Actual memory reads also depend on the distribution of choices and weight reuse.',
          ],
          [
            'Follow a vector across GPUs',
            'With **expert parallelism** (EP), different GPUs host different experts. Each sorts vectors by destination, sends relevant groups and receives others. This exchange of distinct pieces is **All-to-All**. A second exchange returns results to their original GPUs for combination.',
            'If one expert receives 12 tokens and the seven others 4 each, those finish early and wait for the busiest. Measure load per expert and per GPU. For balanced load with slow communication, place frequent exchanges closer together. Replicating a busy expert can spread work at a memory cost.',
          ],
        ],
        example: [
          'Estimate traffic before measuring throughput',
          'Send 16 tokens to four remote experts each, with 4,096 components of two bytes. Outbound traffic is 16 × 4 × 4,096 × 2 = 524,288 bytes. An equal return makes 1,048,576 bytes total. Assume separate sends per expert without grouping by destination or compression.',
        ],
        trap: 'Assignments equal tokens times selected experts per token. Multiplying by the expert count again overestimates traffic.',
        lab: {
          title: 'Time the last expert',
          task: 'Four identical experts run in parallel. Increase the first expert’s share from 25% to 50%. Predict duration and utilization if the rest split evenly.',
          controls: [
            ['First expert share', '%', 25, 100, 5, 25],
            ['Assignments', '', 600, 6000, 600, 1200],
            ['Rate per expert', 'jobs/ms', 50, 300, 10, 100],
          ],
          calc: (p, n, v) => [(p * n) / (100 * v), (p * n) / 100, ((100 - p) * n) / 300, 2500 / p],
          metrics: [
            ['Compute time', 'ms'],
            ['First expert', 'jobs'],
            ['Each other expert', 'jobs'],
            ['Capacity used', '%'],
          ],
          explain: (p, n, v) =>
            'The first expert handles ' +
            (p * n) / 100 +
            ' assignments at ' +
            v +
            ' per ms. Together the four could process ' +
            (4 * p * n) / 100 +
            ' in that time. Ignore communication and throughput variation with batch size.',
          answer:
            'For 1,200 assignments at 100 per ms, time doubles from 3 to 6 ms. The other three finish in 2 ms. Together the four use 1,200 / (4 × 600) = 50% of capacity.',
        },
        quiz: [
          [
            'A model has six billion shared weights and 16 experts of three billion each. It selects two. How many billion weights are active per token?',
            12,
            'billion',
            'Add shared weights and selected experts.',
            '6 + 2 × 3 = 12 billion. Storage includes all 54 billion.',
          ],
          [
            'A router sends 320 tokens to three experts each. A quarter of assignments stay local. How many require transfer?',
            720,
            'assignments',
            'Count all assignments first.',
            '320 × 3 = 960 assignments. Three quarters travel, or 720.',
          ],
        ],
        recall: [
          'Why can’t active parameter count alone predict a batch’s weight reads?',
          'Tokens may select different experts. You need the distinct experts used and the reuse of their weights.',
        ],
        terms: [
          ['MoE', 'Model whose router selects a subset of experts for each token.'],
          ['EP', 'Distribution of experts across GPUs.'],
          [
            'All-to-All',
            'Collective exchange in which each participant can send a different piece to each destination.',
          ],
        ],
        refs: [
          ['DeepSeek · V3 technical report', 'https://arxiv.org/abs/2412.19437'],
          ['DeepSeek · DeepEP library', 'https://github.com/deepseek-ai/DeepEP'],
          ['JAX Scaling Book · All-to-All', 'https://jax-ml.github.io/scaling-book/sharding/'],
        ],
      },
      {
        title: 'When a GPU slows down or fails',
        lead: 'A rare incident on one GPU can interrupt a large training run several times a day. How much work would you accept repeating?',
        sections: [
          [
            'Add failure rates',
            '**MTBF** means mean time between failures. Assume a hypothetical 100,000 hours per GPU, about 11 years. Each GPU averages 1 / 100,000 incidents per hour. Across 10,000 GPUs, the rate is 10,000 / 100,000 = 0.1 incident per hour.',
            'With independent constant-rate failures that each interrupt the group, the mean interval is 1 / 0.1 = 10 hours. Two failures may still occur close together. Shared causes such as power supplies or the ability to replace a GPU without stopping change the model.',
          ],
          [
            'Recognize three symptoms',
            'A hard failure stops computation. A **straggler** finishes later than peers. Each synchronization may leave the group waiting. Separate read delays, compute and communication per GPU. A long collective wait can mean a GPU finished its own work early.',
            '**Silent corruption** produces an incorrect result without an immediate alarm. If loss drifts, compare a restart on different hardware using identical data and software versions. Verify file checksums and compare calculations within expected numerical tolerances. Bad data or software changes could also explain the drift.',
          ],
          [
            'Save a usable state',
            'A durable checkpoint contains weights, optimizer state, current step, data position and required random states. Activation recomputation within a step serves a different purpose. Test a restore and check that training resumes at the right point.',
            'Asynchronous checkpointing freezes a consistent copy and writes it while computation continues. This reduces blocking time but uses memory and networking. The checkpoint becomes usable once all necessary shards are actually available.',
          ],
        ],
        example: [
          'Compare two time costs',
          'Let I be the checkpoint interval, C the blocking time per checkpoint and M the group MTBF in minutes. Checkpointing costs approximately C / I. For uniformly timed failures within an interval, average rework is I / 2 minutes. The lost fraction is about **C / I + I / (2M)** when failures are rare within an interval.',
          'For I = 60, C = 2 and M = 600, this gives 3.33% + 5% = 8.33%. Over 600 minutes, that is 10 pauses of 2 minutes plus 30 minutes to redo, or 50 minutes lost. Ignore restart time and assume the checkpoint is available as soon as saving finishes.',
        ],
        trap: 'A started checkpoint may still be incomplete. Resume from the latest consistent, durable checkpoint.',
        lab: {
          title: 'Choose a checkpoint interval',
          task: 'For 10,000 GPUs and two blocking minutes, compare intervals of 15, 50 and 120 minutes. Repeat with one blocking minute. Which way does the optimum move?',
          controls: [
            ['Interval', 'min', 10, 120, 5, 60],
            ['GPUs', 'GPU', 1000, 10000, 1000, 10000],
            ['Blocking time', 'min', 1, 4, 1, 2],
          ],
          calc: (i, g, c) => [
            100 * (c / i + (i * g) / 12000000),
            100000 / g,
            (100 * c) / i,
            (100 * i * g) / 12000000,
          ],
          metrics: [
            ['Estimated loss', '%'],
            ['Group MTBF', 'h'],
            ['Checkpoint', '%'],
            ['Rework', '%'],
          ],
          explain: (i, g, c) =>
            'Assuming 100,000 hours per GPU, a failure requires repeating about ' +
            (i / 2).toLocaleString('en-US') +
            ' min. The model optimum is near ' +
            Math.round(Math.sqrt((2 * c * 6000000) / g)) +
            ' min, sometimes outside the slider range.',
          answer:
            'With two blocking minutes, losses are approximately 14.58%, 8.17% and 11.67%. The balancing interval is about 49 min. With one blocking minute, it falls to 35 min. More frequent checkpoints now pay off.',
        },
        quiz: [
          [
            'Under the same model, 3,000 GPUs each have an MTBF of 60,000 hours. What is the group MTBF?',
            20,
            'h',
            'Add failure rates, then invert.',
            '60,000 / 3,000 = 20 hours.',
          ],
          [
            'A checkpoint blocks 45 seconds every 25 minutes. What percentage of time does blocking alone cost?',
            3,
            '%',
            'Express both durations in seconds.',
            '45 / (25 × 60) = 0.03 or 3%.',
          ],
        ],
        recall: [
          'Is the GPU spending the longest time in a collective necessarily the slowest?',
          'It might have arrived first and waited for others. Compare arrival times and preceding operation durations.',
        ],
        terms: [
          ['MTBF', 'Average time between failures under the observed conditions.'],
          ['Straggler', 'Participant delaying a group by finishing its task later.'],
          ['Checkpoint', 'Saved state used to resume interrupted training.'],
        ],
        refs: [
          ['Meta · Llama 3 training incidents, § 3.3', 'https://arxiv.org/abs/2407.21783'],
          [
            'PyTorch · Distributed checkpoints',
            'https://pytorch.org/blog/distributed-checkpoint-efficient-checkpointing-in-large-scale-jobs/',
          ],
        ],
      },
    ],
  },
  {
    title: 'Inference serving',
    intro:
      'Follow a request from arrival to the last token. Measure wait, memory and cost. Then reuse the service for training.',
    caseTitle: 'Should you host the 400-billion-parameter model?',
    brief:
      'The previous model fits on eight H100 SXM GPUs in FP8, with 35 billion active parameters per token. Assume a dense FP8 peak of 1,979 TFLOP/s per GPU. The entire server costs $36 per hour. A hypothetical workload delivers 2,000 output tokens per second, including time for inputs and quiet periods. Each output token corresponds to two input tokens. An equivalent-quality API charges $1 per million input tokens and $4.50 per million output tokens. All prices are fictional.',
    steps: [
      [
        'A colleague promises 40% MFU. Counting projections at two FLOP per active parameter per generated token, what throughput does that imply? What would a million tokens cost?',
        'Convert TFLOP to FLOP. Divide the eight GPUs’ useful budget by 70 billion operations.',
        '8 × 1,979 × 10¹² × 0.40 / (70 × 10⁹) ≈ 90,469 tokens/s. At the stated hourly price, 36 × 10⁶ / (3,600 × 90,469) ≈ $0.11 per million. This counts only projections of generated tokens, omitting inputs and attention. Training MFU cannot establish a serving rate. The assumed dense peak is half the advertised 3,958 FP8 TFLOP/s with structured sparsity, which requires a specific pattern of zero weights.',
      ],
      [
        'Compare the observed server cost with the API price per million output tokens including associated inputs. At what average throughput do they break even?',
        'Average output throughput already includes input processing time. The API bills inputs separately.',
        'The server costs 36 × 10⁶ / (3,600 × 2,000) = $5. The API costs 2 × 1 + 4.50 = $6.50. Break-even is 36 × 10⁶ / (3,600 × 6.50) ≈ 1,538 output tokens per second. Extra operations costing over $1.50 per million erase the advantage. Check latency and availability too.',
      ],
      [
        'Responses grow from 101 to 1,001 tokens with 400 ms to first token and 25 ms between tokens. The maximum delay is 20 s. Would a separate prefill server suffice?',
        'There is one fewer interval than tokens. Try even an instantaneous first token.',
        'Time rises from 0.4 + 100 × 0.025 = 2.9 s to 0.4 + 1,000 × 0.025 = 25.4 s. Decoding alone takes 25 s. With unchanged initial delay, reduce the average interval to at most 19.6 ms or shorten responses. Measure cache transfer costs if splitting phases.',
      ],
      [
        'Defend a decision to a product team. What test is missing?',
        'Output lengths changed. Input-to-output ratio and measured capacity may change too.',
        'Keep self-hosting as a candidate for the initial workload. Replay longer inputs and outputs on both solutions with identical arrivals and quality criteria. Count cost per correct response delivered on time, including idle periods and failures. The previous average of 2,000 tokens/s cannot validate the new workload.',
      ],
    ],
    lessons: [
      {
        title: 'From click to last token',
        lead: 'Two services finish in three seconds. One starts immediately and writes slowly. The other waits and responds in a burst. What should you measure?',
        sections: [
          [
            'Reconstruct the request path',
            'The server splits your prompt into tokens. If all slots are occupied, your request queues. During **prefill**, the model processes the input, prepares its key-value cache and scores the first response token. The server selects that token and returns it. Decoding then uses previously generated tokens to continue.',
            '**TTFT** (Time To First Token) runs from sending a request to receiving the first token. Client-side measurements include network trips, queuing and initial work. To diagnose rising TTFT, log server arrival and compute start times too.',
          ],
          [
            'Measure the rhythm',
            '**TPOT** (Time Per Output Token) here means the mean interval between output tokens after the first. For token-by-token streaming, subtract TTFT from total time and divide by output count minus one. One token provides no interval. Server-side buffering into chunks can obscure the true cadence.',
            'Sort times across requests. Here **p95** uses rank 95% of sample size rounded up. For 20 measurements, take the 19th. Compute total latency p95 from observed totals. The worst wait and slowest cadence may affect different people.',
          ],
          [
            'Reuse each free slot',
            'In a fixed batch, a three-token response can occupy a slot until a 100-token response finishes. With **continuous batching**, the scheduler revisits membership each iteration. A new request can replace a completed one.',
            'Admitting more requests can raise throughput by sharing weight reads. But a long input may delay active streams. Splitting prefill into chunks allows decoding steps in between. Measure waiting time and cadence together.',
          ],
        ],
        example: [
          'Read an event log',
          'A request starts at 0 ms. Token 1 arrives at 300 ms and token 21 at 1,100 ms. The 20 intervals take 800 ms, averaging 40 ms. That gives 1,000 / 40 = 25 tokens/s after the first. Whole-request throughput is 21 / 1.1 ≈ 19.1 tokens/s.',
        ],
        trap: 'Server throughput sums output across users. It can rise even as each person waits longer.',
        lab: {
          title: 'Choose between waiting and cadence',
          task: 'You can remove 200 ms of queuing or 5 ms per interval. For 11 and 101 tokens, predict which wins. Start each trial with 300 ms in queue and 25 ms per interval.',
          controls: [
            ['Output', 'tokens', 2, 501, 1, 11],
            ['Queue', 'ms', 0, 1000, 25, 300],
            ['Initial work outside queue', 'ms', 50, 1000, 25, 200],
            ['Interval', 'ms', 5, 100, 5, 25],
          ],
          calc: (n, q, f, t) => [q + f + (n - 1) * t, q + f, (n - 1) * t, 1000 / t],
          metrics: [
            ['Total duration', 'ms'],
            ['TTFT', 'ms'],
            ['After first token', 'ms'],
            ['Rate', 'tokens/s'],
          ],
          explain: (n, q, f, t) =>
            'Duration = ' +
            (q + f) +
            ' ms to first token + ' +
            (n - 1) +
            (n === 2 ? ' interval of ' : ' intervals of ') +
            t +
            ' ms. ' +
            ((n - 1) * t > q + f
              ? 'The rest of the response takes most of the time.'
              : 'The first token accounts for at least half the delay.'),
          answer:
            'For 11 tokens, faster streaming saves 10 × 5 = 50 ms versus 200 ms from queuing. For 101 tokens it saves 500 ms. At 41 tokens, both save 200 ms.',
        },
        quiz: [
          [
            'Token 1 arrives at 250 ms and token 31 at 1,150 ms. What is TPOT?',
            30,
            'ms',
            'Count the intervals.',
            '(1,150 − 250) / (31 − 1) = 30 ms.',
          ],
          [
            'Of 40 requests, 37 wait 100 ms, two wait 600 ms and one waits 2,000 ms. What is p95 under our convention?',
            600,
            'ms',
            'Find the value at rank 0.95 × 40.',
            'Rank 38 belongs to the 600 ms group. The largest value is at rank 40.',
          ],
        ],
        recall: [
          'TTFT doubles while TPOT stays stable. What do you measure next?',
          'Separate network, queue and prefill times. Compare input lengths under equivalent load.',
        ],
        terms: [
          ['TTFT', 'Time between sending the request and receiving the first token.'],
          ['TPOT', 'Mean output interval after the first token.'],
          ['p95', 'Value at or below which at least 95% of sorted measurements fall.'],
          ['Continuous batching', 'Batch whose membership can change between iterations.'],
        ],
        refs: [
          [
            'NVIDIA AIPerf · Latency metrics',
            'https://docs.nvidia.com/aiperf/dev/reference/ai-perf-metrics-reference',
          ],
          [
            'Yu et al. · Orca and iteration-level scheduling',
            'https://www.usenix.org/conference/osdi22/presentation/yu',
          ],
          ['JAX Scaling Book · Inference', 'https://jax-ml.github.io/scaling-book/inference/'],
        ],
      },
      {
        title: 'Share cache efficiently',
        lead: 'You reserve 1,000 slots for a response that ends after 60 tokens. How can waiting requests reuse the memory?',
        sections: [
          [
            'Spot two kinds of waste',
            'For each active sequence, the server stores keys and values for previous positions. This **KV cache** grows during decoding. Response length is uncertain. Reserving contiguous space for the maximum length can leave much of it unused.',
            'When several requests leave, three gaps of four slots each may remain. A request needing eight contiguous slots fits nowhere despite twelve free slots. Scattered gaps cause **external fragmentation**.',
          ],
          [
            'Separate token order from physical address',
            '**PagedAttention**, introduced with vLLM, divides cache into fixed-size blocks. Suppose tokens 1 through 4 occupy physical block 7 and tokens 5 through 8 occupy block 2. The sequence table stores [7, 2]. Attention consults this mapping to find the right positions.',
            'Token nine receives a third free block. Three slots remain unused at its end. This is **internal fragmentation**. Smaller blocks reduce this waste but require more table entries and can increase access costs.',
          ],
          [
            'Reuse a conversation prefix',
            'Two requests start with the same instruction and ask different questions. Under causal attention, later tokens cannot change earlier keys and values. Given identical model, relevant settings, positions and tokens, the engine can reuse prefix blocks when sharing is allowed.',
            'SGLang uses a tree structure called RadixAttention to locate common prefixes. When inputs diverge and later match again, the suffix has already seen different contexts. Sharing identical ending words would be incorrect. Prefix sharing saves prefill work. New tokens must still consult that context.',
          ],
        ],
        example: [
          'Draw a table on paper',
          'Two sequences of 11 and 14 tokens share their first eight tokens. With four-token blocks, separate storage takes 3 + 4 = 7 blocks. Sharing the first two gives tables [7, 2, 9] and [7, 2, 1, 3]. Five physical blocks suffice. Shared blocks remain occupied while either sequence needs them.',
        ],
        trap: 'Equal-length requests may share no blocks. The lab explicitly assumes identical prefixes and shares only complete blocks.',
        lab: {
          title: 'Watch allocation jump',
          task: 'Compare 31, 32 and 33 tokens for four equal-length sequences with 16-token blocks and a shared 16-token prefix. How many extra blocks does the final token per sequence require?',
          controls: [
            ['Sequence length', 'tokens', 1, 256, 1, 31],
            ['Block', 'slots', 4, 32, 4, 16],
            ['Sequences', '', 1, 16, 1, 4],
            ['Maximum common prefix', 'tokens', 0, 128, 1, 16],
          ],
          calc: (n, b, r, p) => {
            const shared = Math.floor(Math.min(n, p) / b),
              blocks = Math.ceil(n / b)
            return [blocks * r - shared * (r - 1), r * (blocks * b - n), shared * (r - 1)]
          },
          metrics: [
            ['Physical blocks', ''],
            ['Wasted slots', ''],
            ['Blocks saved', ''],
          ],
          explain: (n, b, r, p) =>
            'Blocks per sequence = ' +
            Math.ceil(n / b) +
            '. Prefix length = ' +
            Math.min(p, n) +
            '. Full prefix blocks = ' +
            Math.floor(Math.min(n, p) / b) +
            '. Copies saved per shared block = ' +
            (r - 1) +
            '.',
          answer:
            'At 31 and 32 tokens, one shared block and four private blocks total five. At 33, each sequence needs one extra block. Nine blocks are occupied and 4 × 15 = 60 slots remain unused.',
        },
        quiz: [
          [
            'A 70-token sequence uses 16-token blocks. How many slots are wasted in the last block?',
            10,
            'slots',
            'Round block count up.',
            'Five blocks offer 80 slots, leaving 10 unused.',
          ],
          [
            'Six requests share a 50-token prefix. Only full eight-token blocks can be shared. How many physical blocks do you save?',
            30,
            'blocks',
            'One shared block replaces six copies with one.',
            'The first 48 tokens form six complete blocks. Each saves five copies, totaling 30 blocks.',
          ],
        ],
        recall: [
          'Why can identical endings have different KV values?',
          'Earlier tokens influence representations across layers. The same suffix following different prefixes can therefore have different states.',
        ],
        terms: [
          ['PagedAttention', 'Attention computation locating KV cache through a block table.'],
          ['Internal fragmentation', 'Allocated but unused space inside a block.'],
          ['Prefix', 'Common beginning of multiple token sequences.'],
          ['RadixAttention', 'SGLang method for locating and sharing prefix KV states.'],
        ],
        refs: [
          ['Kwon et al. · PagedAttention and vLLM', 'https://arxiv.org/abs/2309.06180'],
          ['Zheng et al. · SGLang and RadixAttention', 'https://arxiv.org/abs/2312.07104'],
        ],
      },
      {
        title: 'Propose multiple tokens at once',
        lead: 'A model chooses tokens sequentially. How can it verify four proposals in one pass?',
        sections: [
          [
            'Change what the large model must do',
            'The target model needs a prefix to assign next-token probabilities. When generating that prefix itself, each choice depends on the previous one. In **speculative decoding**, a small model quickly drafts a continuation. The large model can evaluate the proposed positions together using a causal mask because the draft already exists.',
            'Suppose decoding always chooses the most likely token. The draft suggests [the, cat, sleeps]. The target confirms “the” and “cat” but prefers “plays” at position three. Emit [the, cat, plays]. Discard computations depending on the rejected word. If all proposals pass, the target can supply a bonus token.',
          ],
          [
            'Preserve probabilities',
            'When sampling tokens, comparing only the most likely options would distort the distribution. Suppose a proposed token has probability q under the draft and p under the target. Accept with probability min(1, p / q). For q = 0.6 and p = 0.3, accept half the time on average.',
            'At the first rejection, sample a replacement from tokens underrepresented by the draft. Keep the positive part of p − q for each token and normalize to sum to one. This correction preserves the target distribution in the exact algorithm. Two random draws may still produce different text.',
          ],
          [
            'Distinguish two sources of delay',
            'Speculation mainly targets output cadence. It wins when drafting, verification and cache management together cost less than the passes avoided. A batch already saturating compute may leave little room to check additional tokens.',
            'If long inputs block streams, **disaggregation** assigns prefill and decoding to separate GPU groups. Scale each independently and transfer KV cache between them. At 40 GB/s effective bandwidth, a 2 GB cache needs at least 50 ms. Compare this cost with the observed reduction in waiting.',
          ],
        ],
        example: [
          'Count accepted positions',
          'Assume conditional acceptance probability 0.8 at every position. For two proposals, the first passes with probability 0.8 and both pass with probability 0.8 × 0.8 = 0.64. Excluding sequence ends, a correction or bonus token always appears. Expected output is 1 + 0.8 + 0.64 = 2.44 tokens per round. If the target takes 10 ms per pass and the draft 1.5 ms per proposal, the round lasts 2 × 1.5 + 10 = 13 ms. The target alone would need 24.4 ms for these 2.44 tokens.',
        ],
        trap: 'Four proposals at 80% conditional acceptance do not yield 3.2 retained draft tokens on average. All earlier positions must also pass.',
        lab: {
          title: 'Find the break-even point',
          task: 'The target alone takes 10 ms per token. One round with four proposals takes 16 ms. Compare 80%, 40% and 30% acceptance. When does drafting hurt?',
          controls: [
            ['Acceptance', '%', 0, 100, 5, 80],
            ['Proposals', 'tokens', 1, 8, 1, 4],
            ['Full round', 'ms', 5, 50, 1, 16],
            ['Target alone', 'ms/token', 2, 30, 1, 10],
          ],
          calc: (a, k, t, d) => {
            const e = Array.from({ length: k + 1 }, (_, i) => (a / 100) ** i).reduce((x, y) => x + y, 0)
            return [(e * d) / t, e, t / e]
          },
          metrics: [
            ['Relative speed', '×'],
            ['Mean output', 'tokens/round'],
            ['Mean time', 'ms/token'],
          ],
          explain: (a, k, t, d) =>
            'To win, exceed ' +
            (t / d).toLocaleString('en-US') +
            ' tokens per round. Conditional acceptance after earlier proposals pass is ' +
            a +
            '%. If draft length changes, adjust round duration using measurements too.',
          answer:
            'Relative speeds are about 2.10× at 80%, 1.03× at 40% and 0.89× at 30%. The benefit disappears between 30% and 40% for these durations.',
        },
        quiz: [
          [
            'At 25 GB/s effective bandwidth, how many milliseconds does transferring 3 GB of cache require at minimum?',
            120,
            'ms',
            'Divide volume by bandwidth before converting to ms.',
            '3 / 25 = 0.12 seconds or 120 ms.',
          ],
          [
            'With two proposals and 50% conditional acceptance each, how many tokens are emitted on average per round, excluding sequence ends?',
            1.75,
            'tokens',
            'Include the correction or bonus token.',
            '1 + 0.5 + 0.5² = 1.75 tokens per round.',
          ],
        ],
        recall: [
          'What determines whether speculative decoding wins?',
          'Divide total round time by actual tokens emitted. Compare with the target alone on identical requests and load.',
        ],
        terms: [
          ['Speculative decoding', 'Verification of several draft tokens by the target model.'],
          ['Target model', 'Model whose output distribution you want to reproduce.'],
          ['Disaggregation', 'Running prefill and decoding on separate compute groups.'],
        ],
        refs: [
          ['Leviathan et al. · Speculative Decoding', 'https://arxiv.org/abs/2211.17192'],
          ['Zhong et al. · DistServe', 'https://arxiv.org/abs/2401.09670'],
        ],
      },
      {
        title: 'What does a good answer cost?',
        lead: 'Cost per million tokens halves while responses triple in length. What number would you show the person paying for the service?',
        sections: [
          [
            'Choose the right denominator',
            'Fix the period and work delivered. If a server costs C dollars per hour and averages D output tokens per second over all paid time, it delivers 3,600 × D tokens per hour. A million output tokens cost **C × 1,000,000 / (3,600 × D)**. At $18 per hour and 2,500 tokens per second, the server delivers 9 million tokens in an hour, or $2 per million. If it works for only 20 minutes, the bill stays at $18 for 3 million tokens, or $6 per million. Idle hours count toward the bill.',
            'Aggregate throughput measured on real traffic already includes input processing time. Add costs absent from the rate, such as backup machines or storage. A remote API’s price depends on its contract. Apply input and output prices to the same requests.',
          ],
          [
            'Measure value delivered',
            'For invoice extraction, the customer needs the correct amount by the deadline. Count all spending, including retries and verification. Divide by correct answers delivered on time. This unit cost penalizes errors and late answers.',
            'Two models can split one sentence into different token counts. Replay the same documents for each. Count tokens with each service’s tokenizer and judge results by identical criteria.',
          ],
          [
            'Spend compute while answering',
            '**Test-time compute** is computation spent on a problem at inference. Allow longer reasoning, generate several candidates or use a verifier to rank them. This may improve hard answers. If candidates repeat the same error or the verifier misses it, you still pay the full cost.',
            'Use questions with known answers. Compare budgets separately for easy and hard cases. Record accuracy, p95 latency and spending for each budget. Reserve extra attempts for cases that benefit.',
          ],
        ],
        example: [
          'Compare two budgets',
          'A model reads 100 invoices for $2. It gets 12 amounts wrong and returns 8 answers too late. That leaves 80 useful answers at 2 / 80 = $0.025 each. A second method tries several answers per invoice. It costs $3 and gives 90 useful answers, about $0.033 each. The ten extra successes cost $1 together or $0.10 each. Use that marginal cost to decide whether the improvement pays.',
        ],
        trap: 'Demo peak throughput excludes paid idle time. If your average already includes idle periods, avoid discounting it twice.',
        lab: {
          title: 'Include idle periods',
          task: 'Keep $18 per hour, 2,000 tokens/s while active and 500 tokens per answer. Compare 100% and 25% busy time. Then double response length at fixed throughput.',
          controls: [
            ['Time under load', '%', 5, 100, 5, 100],
            ['Server', '$/h', 1, 100, 1, 18],
            ['Active throughput', 'tokens/s', 100, 5000, 100, 2000],
            ['Mean output', 'tokens', 100, 4000, 100, 500],
          ],
          calc: (u, c, d, n) => [(c * 1e6) / (36 * u * d), (d * u) / 100, (c * 1000 * n) / (36 * u * d)],
          metrics: [
            ['Million tokens', '$'],
            ['Mean throughput', 'tokens/s'],
            ['1,000 responses', '$'],
          ],
          explain: (u, c, d, n) =>
            'The server delivers ' +
            (36 * d * u).toLocaleString('en-US') +
            ' tokens per paid hour. One thousand answers require ' +
            (1000 * n).toLocaleString('en-US') +
            ' tokens. Assume constant active throughput and usable responses throughout.',
          answer:
            'Cost per million rises from $2.50 to $10. For 1,000 responses of 500 tokens, cost rises from $1.25 to $5. At 25% and 1,000 tokens per response, a million still costs $10, but 1,000 answers now cost $10.',
        },
        quiz: [
          [
            'An API charges $2 per million input tokens and $8 per million output tokens. What is the price for three million input and 500,000 output tokens?',
            10,
            '$',
            'Calculate each cost separately.',
            '3 × 2 + 0.5 × 8 = $10.',
          ],
          [
            'A service costs $24 for 1,000 attempts. Of 800 correct responses, 600 arrive on time. What is the cost per timely success?',
            0.04,
            '$',
            'Include all spending in the numerator.',
            '24 / 600 = $0.04 per correct, timely answer.',
          ],
        ],
        recall: [
          'How can the million-token price fall while the product bill rises?',
          'An answer may require more tokens, candidates or retries. Compare cost per successful task at defined quality and latency.',
        ],
        terms: [
          ['Test-time compute', 'Computation spent on a request during inference.'],
          ['Mean throughput', 'Delivered volume divided by the entire observation period, including pauses.'],
          ['Cost per success', 'Total spending divided by the number of results meeting the chosen criterion.'],
        ],
        refs: [
          ['Snell et al. · Scaling LLM Test-Time Compute', 'https://arxiv.org/abs/2408.03314'],
          ['JAX Scaling Book · Inference cost', 'https://jax-ml.github.io/scaling-book/inference/'],
          ['NVIDIA · H100 SXM dense and sparse peaks', 'https://www.nvidia.com/en-us/data-center/h100/'],
        ],
      },
      {
        title: 'Learn from generated answers',
        lead: 'To teach equation solving, demonstrate a solution or ask the model to propose several answers and check them. How does the second method change infrastructure?',
        sections: [
          [
            'From expected text to a reward',
            'After pretraining, supervised fine-tuning teaches a model to imitate example answers. In **reinforcement learning** (RL), the model generates its own answers and receives a score called a reward. Its policy is the probability rule for choosing each token given the context.',
            'A generated answer and its successive choices form a trajectory or **rollout**. In RL with verifiable rewards (RLVR), software can grade the result. Substitute the proposed x into 3x + 1 = 10. A value of 3 earns 1 and a value of 2 earns 0. Checking only the result leaves proof quality ungraded.',
          ],
          [
            'Compare answers to one question',
            'In outcome-reward **GRPO** (Group Relative Policy Optimization), sample multiple answers to one question. Compare each reward with the group mean. The difference, usually scaled by reward dispersion, gives a signal called advantage. This provides a baseline without training a separate value model.',
            'The update favors choices in positive-advantage answers and discourages those with negative advantage. It also limits probability changes. Equal rewards provide no contrast. Handle zero dispersion explicitly. More identical copies add no relative signal.',
          ],
          [
            'Build a loop that keeps up',
            'Generation GPUs produce rollouts. Verifiers grade them. Training GPUs recompute probabilities, backpropagate gradients and update weights. Those weights must return to generators. Long answers multiply decoding steps. Slow verification or expensive training can also limit the loop.',
            'Suppose a group takes 4 s to generate, 2 s to grade and 8 s to train on. One after the other, that is 14 s per group. Asynchronous operation generates the next group while training on the previous one. A group then ends every 8 s, at the pace of the slowest stage. But rollouts can come from older policies. Record the weight version and original probabilities. Track version gaps and bound queue size. Higher throughput alone cannot justify worse quality on unseen problems.',
          ],
        ],
        example: [
          'Calculate the relative signal',
          'Four answers receive [1, 0, 1, 0]. The mean is 0.5. Subtract it to obtain [0.5, −0.5, 0.5, −0.5]. Dividing by the population standard deviation of 0.5 gives advantages [+1, −1, +1, −1]. These values indicate a direction for learning. They do not directly specify new answer probabilities.',
        ],
        trap: 'A high training verifier score may reward a weakness in the test. Evaluate on separate questions with an independent check.',
        lab: {
          title: 'Find the stage limiting the loop',
          task: 'Each group contains 32 questions and four answers per question. Compare 250 and 1,000 tokens per answer at 4,000 tokens/s. Grading takes 2 s per group and updating 12 s. Which stage should you accelerate first?',
          controls: [
            ['Mean length', 'tokens', 50, 2000, 50, 250],
            ['Answers per question', '', 2, 12, 1, 4],
            ['Generation', 'tokens/s', 1000, 16000, 500, 4000],
            ['Update', 's', 1, 60, 1, 12],
          ],
          calc: (n, r, d, t) => [
            Math.max((32 * n * r) / d, 2, t),
            (32 * n * r) / d,
            (32 * n * r) / d + 2 + t,
            32 * n * r,
          ],
          metrics: [
            ['Ideal interval', 's/group'],
            ['Generation', 's'],
            ['Serial duration', 's'],
            ['Generated tokens', ''],
          ],
          explain: (n, r, d, t) => {
            const g = (32 * n * r) / d,
              longest = Math.max(g, 2, t)
            const limit = [
              g === longest ? 'generation' : '',
              2 === longest ? 'grading' : '',
              t === longest ? 'the update' : '',
            ]
              .filter(Boolean)
              .join(' and ')
            return (
              'The current bottleneck is ' +
              limit +
              '. The ideal interval assumes three dedicated resources, a full pipeline and negligible transfers. The first group passes through all three stages.'
            )
          },
          answer:
            'At 250 tokens, generation takes 8 s and updates limit throughput to one group every 12 s. At 1,000 tokens, generation takes 32 s and becomes the priority. Serial execution takes 22 and 46 s respectively.',
        },
        quiz: [
          [
            'For rewards [1, 1, 1, 0], what is a successful answer’s advantage before division by standard deviation?',
            0.25,
            '',
            'Subtract the mean from the answer’s score.',
            'Mean reward is 3 / 4. A success has centered score 1 − 0.75 = 0.25.',
          ],
          [
            'One group contains 20 questions, six answers per question and 500 tokens per answer. How many seconds of generation at 3,000 aggregate tokens/s?',
            20,
            's',
            'Count all answers, then tokens.',
            '20 × 6 × 500 = 60,000 tokens. At 3,000 tokens/s this takes 20 s.',
          ],
        ],
        recall: [
          'Why cap the rollout queue when generators are fast?',
          'Waiting rollouts become stale relative to current weights. A bounded queue helps limit this gap and unusable work.',
        ],
        terms: [
          ['Rollout', 'Trajectory generated by sampling a policy’s actions.'],
          ['RLVR', 'Reinforcement learning from verifiable rewards.'],
          ['GRPO', 'Method deriving a relative signal from several responses to one prompt.'],
          ['Policy', 'Probability distribution over next choices given the context.'],
        ],
        refs: [
          ['Shao et al. · DeepSeekMath and GRPO', 'https://arxiv.org/abs/2402.03300'],
          ['DeepSeek · R1 and verifiable rewards', 'https://arxiv.org/abs/2501.12948'],
          ['Fu et al. · AReaL and asynchronous learning', 'https://arxiv.org/abs/2505.24298'],
        ],
      },
    ],
  },
]
