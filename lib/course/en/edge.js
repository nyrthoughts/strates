export const edge = [
  {
    title: 'Robotics at the edge',
    intro:
      'Apply the same reasoning to a robot that sorts cubes. Connect demonstration quality, decision frequency, memory transfers and battery life.',
    caseTitle: 'Three tokens to sort a cube',
    brief:
      'A virtual robot needs to choose an action at 20 Hz. Its fictional vision-language-action model has 3 billion dense weights. Each action needs three successive tokens. Every token requires a full read of the weights, including the first. Reserve 10 ms for the rest of the cycle, with no overlap. Assume 120 GB/s available for weights in the selected power mode. These numbers are teaching assumptions.',
    steps: [
      [
        'How much weight data can move through memory per cycle? Which of BF16, INT8 and INT4 uses the most bits while allowing at least one token?',
        'Compute the period in seconds first. Then subtract the fixed 10 ms. Use decimal prefixes.',
        'The period is 1 ÷ 20 = 0.05 s. The weights have 0.04 s, so 120 × 0.04 = 4.8 GB. BF16 needs 6 GB, INT8 needs 3 GB and INT4 needs 1.5 GB. Of the formats that fit one token, INT8 keeps the most bits.',
      ],
      [
        'The robot needs all three tokens before the cycle ends. Which format still qualifies? How much time might remain?',
        'Count only complete reads. The first token is already included in the three reads.',
        'The upper bound is 0 tokens in BF16, 1 in INT8 and 3 in INT4. Three INT4 reads cost 4.5 GB, or 37.5 ms at 120 GB/s. The cycle takes at least 47.5 ms. At best, 2.5 ms remain for omitted costs. A single pass producing several commands would change this calculation.',
      ],
      [
        'After warmup, useful bandwidth falls to 90 GB/s. The battery supplies 80 usable Wh. The module averages 25 W and the rest of the robot 15 W. Can you promise two hours at 20 Hz?',
        'Check average battery life and warm operation deadlines separately.',
        '80 Wh ÷ 40 W = 2 h of estimated runtime at that load. After warmup, only two INT4 reads fit in 3.6 GB. Three reads take 50 ms, plus another 10 ms. The robot misses the frequency target despite the battery estimate.',
      ],
      [
        'Propose a change and the measurement you would use to validate it on a Jetson-class device.',
        'Consider traffic reduction, model behavior and local control frequency separately.',
        'At 90 GB/s, each of three reads must fit within 1.2 GB. Four bits per weight limits the model to 2.4 billion parameters before overhead. Another option is predicting a block of continuous actions. Compare sorting success, latency from image capture, missed deadlines and warm power across identical episodes. Check format support, scales, buffers and caching.',
      ],
    ],
    lessons: [
      {
        title: 'Two clocks for a single movement',
        lead: 'A cube slides across the table while the model prepares its next move. When can the robot use that new information?',
        sections: [
          [
            'Close the loop',
            'Watch a virtual robot sort a cube. The camera captures an image and position sensors locate the gripper. **Perception** turns measurements into usable information. A **policy** maps observations and instructions to actions. It might ask the gripper to move toward the blue cube.',
            'Executing that movement changes what the robot sees next. In **closed-loop** control, new measurements guide corrections. If the robot completes a sequence without checking sensors again, an initial error may persist until the end: the gripper closes where the cube was in the last image.',
          ],
          [
            'Separate decisions from local control',
            'A model can choose targets relatively slowly. A local controller compares measured position to the target more often and adjusts the command. If someone pushes the gripper, sensors in the joints measure it and the controller reacts before the next image. If the cube moves, the joints know nothing about it: some observation must reveal that change.',
            'Frequency f in hertz (Hz) counts cycles per second. For a regular cadence the period in milliseconds is **1,000 ÷ f**. Our example runs a policy at 10 Hz and local control at 500 Hz. This is one possible design. Useful rates depend on sensors, task and hardware.',
          ],
          [
            'Prepare several actions together',
            'A policy can propose several future commands at once. This technique, called **action chunking**, helps plan a coherent movement. A block of eight commands at 20 ms intervals spans eight intervals, or 160 ms.',
            'Execute all eight commands or keep just the first few and recompute the rest from a new image. The first choice spaces decisions farther apart. The second responds sooner to changes if the computation finishes on time. One command in the block may serve as the local controller’s target for several cycles.',
          ],
        ],
        example: [
          'Follow an image on a timeline',
          'An image arrives at 0 ms and the policy produces a target at 35 ms. The controller reads targets at 0, 2, 4 ms and so on. The first available read is at 36 ms. The target now depends on a 36 ms old image.',
          'If the camera captures an image every 100 ms and the cube moves at 40 ms, the earliest visible change is at 100 ms. With the same computation, the controller can read the new target at 136 ms, 96 ms after the cube moved.',
        ],
        trap: 'A policy producing 20 decisions per second can use stale images if a queue builds up. Also measure time from capture to the first command based on that image.',
        lab: {
          title: 'Track both clocks',
          task: 'Hold local control at 500 Hz. Raise the policy rate from 10 to 20 Hz with 35 ms of computation. Predict the remaining time for each. Then increase computation to 60 ms. Assume successive decisions cannot overlap.',
          controls: [
            ['Policy', 'Hz', 5, 50, 5, 10],
            ['Local control', 'Hz', 100, 1000, 100, 500],
            ['Compute time', 'ms', 5, 100, 5, 35],
          ],
          calc: (f, c, t) => [1000 / f - t, 1000 / f, 1000 / c, c / f],
          metrics: [
            ['Time left per decision', 'ms'],
            ['Decision period', 'ms'],
            ['Local period', 'ms'],
            ['Mean local cycles', ''],
          ],
          explain: (f, c, t) =>
            'The policy has ' +
            (1000 / f).toLocaleString('en-US') +
            ' ms. The controller reads its target every ' +
            (1000 / c).toLocaleString('en-US') +
            ' ms. ' +
            (t > 1000 / f
              ? 'Computation alone misses the deadline.'
              : 'The remaining time must cover capture, transfers and runtime variation.'),
          answer:
            'At 10 Hz, 65 ms remain and the controller runs 50 cycles per decision. At 20 Hz, 15 ms remain with 25 local cycles running in parallel. With 60 ms of computation, the policy misses the deadline by 10 ms.',
        },
        quiz: [
          [
            'A policy gets a new image every 40 ms. What is its maximum frequency with a different image for each decision?',
            25,
            'Hz',
            'One second contains 1,000 ms.',
            '1,000 ÷ 40 = 25 Hz.',
          ],
          [
            'A block contains 12 commands. Each occupies one interval at 50 Hz. How many milliseconds does the full block cover?',
            240,
            'ms',
            'Find the duration of one interval before multiplying.',
            'Each interval takes 20 ms. Twelve intervals span 240 ms.',
          ],
        ],
        recall: [
          'Which changes can a fast local loop correct without a new image?',
          'It can correct errors visible to its own sensors, such as a position error. Updating the target after the cube slips requires measuring that slip.',
        ],
        terms: [
          ['Policy', 'A rule or model that chooses actions from observations and instructions.'],
          ['Closed loop', 'A system that uses new measurements to correct commands.'],
          ['Action chunking', 'Predicting several future commands together.'],
          ['Period', 'Time between successive cycles at a regular frequency.'],
        ],
        refs: [
          [
            'ROS 2 Control · Reading, updating and writing commands',
            'https://control.ros.org/rolling/doc/ros2_control/controller_manager/doc/userdoc.html',
          ],
          ['Zhao et al. · ACT and action sequences', 'https://tonyzhaozh.github.io/aloha/'],
        ],
      },
      {
        title: 'Learn to sort from demonstrations',
        lead: 'The robot succeeds with the blue cube on the left. Swap the colors and it still picks the left cube. How can you discover what it learned?',
        sections: [
          [
            'Connect an instruction to an action',
            'A **VLA** model, for vision, language and action, combines images and an instruction to predict commands. A visual encoder turns regions of the image into vectors. A projection makes them compatible with text vectors. Depending on its design, the model can also receive the robot’s state.',
            'OpenVLA outputs tokens representing discrete movement components. A continuous value, such as displacement, maps to a range of values called a **bin**: 3.7 cm to the left falls into the bin −4 cm, for example. The system converts the predicted token back into a numerical command, here 4 cm to the left. The scene shows only five bins; a real model uses many more.',
          ],
          [
            'Compare two ways to produce movement',
            'The π₀ model uses **flow matching**. During training, it learns to turn noise gradually into a sequence of continuous actions consistent with the scene. At prediction time, numerical steps perform that transformation. Their number also affects cost.',
            '**LeRobot** is a library for recording demonstrations, handling datasets and training or comparing policies. You can inspect images, measurements and commands from the same instant. To compare two policies, hold the task, conditions and success criterion fixed.',
          ],
          [
            'Build a useful demonstration',
            'In **teleoperation**, a person guides the robot. An episode includes the instruction and a timestamped sequence of observations, states and commands for one trial. In imitation learning, the model tries to reproduce the demonstrated action given what it could observe.',
            'Misaligned camera and command timestamps can pair an image with the wrong movement: the “close” command lands on a photo where the gripper is still in the air, for example. Inspect transitions such as gripper closure. Check that every instruction appears with several layouts. Otherwise a fixed position can solve the task without using the words.',
          ],
          [
            'Test an unfamiliar situation',
            'Hold out entire episodes for evaluation. Consecutive frames of the same movement look so similar that splitting randomly by frame can overstate generalization. Test changes to one property at a time, then try new combinations.',
          ],
        ],
        example: [
          'Expose the “always left” shortcut',
          'Across 100 trials, the target cube appears on the left 95 times. A policy that always picks left succeeds 95% of the time. With 50 targets on the left and 50 on the right, success falls to 50%.',
          'To isolate the role of language, keep the scene fixed and alternate between asking for the red and blue cubes. A policy repeating the same movement ignores essential information.',
        ],
        trap: 'A thousand nearly identical frames may capture a single movement. Measure diversity across scenes, instructions and recoveries after errors. A policy can encounter its own mistakes on its first autonomous trial.',
        lab: {
          title: 'Detect a misleading score',
          task: 'The policy succeeds in 100% of left cases and 0% of right cases. Compare a test with 90% left targets to a balanced test. Raise success on the right to 80%.',
          controls: [
            ['Left targets', '%', 0, 100, 5, 90],
            ['Success on the left', '%', 0, 100, 5, 100],
            ['Success on the right', '%', 0, 100, 5, 0],
          ],
          calc: (p, l, r) => [(p * l + (100 - p) * r) / 100, (l + r) / 2, Math.abs(l - r)],
          metrics: [
            ['Overall success', '%'],
            ['Balanced test', '%'],
            ['Gap between sides', 'points'],
          ],
          explain: (p, l, r) =>
            'Out of 100 trials, ' +
            p +
            ' target the left and ' +
            (100 - p) +
            ' the right. The weighted average is (' +
            p +
            ' × ' +
            l +
            ' + ' +
            (100 - p) +
            ' × ' +
            r +
            ') ÷ 100. The balanced test weights both sides equally.',
          answer:
            'The first policy falls from 90% to 50% when both sides receive equal weight. With 80% on the right and 100% on the left, it scores 90% on the balanced test. Next check unfamiliar colors and instructions.',
        },
        quiz: [
          [
            'A recording at 25 frames per second lasts 12 seconds. How many frames does it contain without an extra final frame?',
            300,
            'frames',
            'Multiply the frequency by the duration.',
            '25 × 12 = 300 frames in one episode.',
          ],
          [
            'A policy succeeds on 36 of 40 trials with familiar cubes and 12 of 20 with new cubes. What is the difference in percentage points?',
            30,
            'points',
            'Calculate the two rates separately.',
            '36 ÷ 40 = 90%. 12 ÷ 20 = 60%. The gap is 30 points.',
          ],
        ],
        recall: [
          'How can you test whether a policy uses the color instruction?',
          'Hold the scene fixed and change only the instruction. Then swap the objects’ positions. Evaluate every combination on episodes excluded from training.',
        ],
        terms: [
          ['VLA', 'A model that combines vision and language to predict actions.'],
          ['Teleoperation', 'A person controlling a robot remotely.'],
          ['Episode', 'A complete sequence of observations and actions for one attempt.'],
          ['Generalization', 'Ability to succeed in unfamiliar situations.'],
        ],
        refs: [
          ['OpenVLA · Architecture and discrete actions', 'https://openvla.github.io/'],
          ['Physical Intelligence · π₀ and continuous actions', 'https://www.pi.website/blog/pi0'],
          ['Hugging Face · The LeRobot library', 'https://huggingface.co/docs/lerobot/en/index'],
        ],
      },
      {
        title: 'From simulation to the real table',
        lead: 'Sorting works perfectly in simulation. At a real table the gripper reaches the right place and the cube slips. Which part of the simulation should you examine first?',
        sections: [
          [
            'Reconstruct an experiment',
            'A simulator tracks the **state** of the world, including the cube’s position and velocity. At each short interval, called a **time step**, the physics engine estimates how forces, contacts and commands change that state. A sensor model then converts the state into observations such as an image.',
            'MuJoCo provides tools to model joints, contacts and mechanical constraints. Isaac Sim lets you build scenes, simulate physics and sensors, and generate synthetic data. Choose according to the question and the fidelity you need.',
          ],
          [
            'Locate the first mismatch',
            'The **sim-to-real gap** is the difference between what happens in simulation and reality. Compare trials step by step. If the model mislocates the cube before the movement begins, examine the image, lighting and camera position.',
            'If the gripper reaches the right place and the cube slips, compare contacts, friction and mass. If the movement lags, inspect timestamps and command delays. Different causes can produce the same final error. The first divergence guides the next test.',
          ],
          [
            'Vary what might change',
            '**Domain randomization** samples variations of the simulated world during training. Vary textures, lighting and camera position. Then test physical properties such as friction separately. The model encounters several ways to succeed at the same task. Faced with slippery cubes, it may for example learn to squeeze harder.',
            'Choose plausible ranges from observations. Tiny variations may leave the model fragile. If variants hide useful cues or make an action impossible, failures become hard to interpret. Reserve unseen conditions for the final test.',
          ],
          [
            'Check transfer',
            'Compare a baseline policy with one trained under varying conditions. Give them the same starting states. Record trials, successes, the first failed step and sorting time. Repeat across several batches. A small difference across a few trials may reflect chance.',
          ],
        ],
        example: [
          'Read two gaps together',
          'Policy A was trained in a single simulated world, policy B on variants. In 100 trials per environment, A succeeds 98 times in simulation and 64 in reality. B succeeds 90 times in simulation and 81 in reality. The gap falls from 34 to 9 points. In the real world, B gains 17 points.',
          'A policy C with 50 successes in each environment has a zero gap. B remains more useful. Track both the real score and the gap between environments.',
        ],
        trap: 'Tuning the simulator after each final test turns that test into a tuning tool. Reserve a last set of scenes and objects that never influenced parameter selection.',
        lab: {
          title: 'Diagnose a sorting policy',
          task: 'Use 100 simulated trials and 100 real trials. Set simulated success to 95%. In reality, count 10 location errors and 25 slips. Then remove 20 slips. Which category accounts for the gain?',
          controls: [
            ['Slips', 'trials', 0, 50, 1, 25],
            ['Location errors', 'trials', 0, 50, 1, 10],
            ['Simulated success', '%', 0, 100, 1, 95],
          ],
          calc: (g, l, s) => [100 - g - l, s - (100 - g - l), g + l],
          metrics: [
            ['Real success', '%'],
            ['Simulation minus reality', 'points'],
            ['Real failures', 'trials'],
          ],
          explain: (g, l, s) =>
            'Classify each failed trial by its first error alone. Subtract ' +
            g +
            ' slips and ' +
            l +
            ' location errors from 100 trials. A simulated score of ' +
            s +
            ' % provides a reference. These counts illustrate diagnosis without simulating physics.',
          answer:
            'Real success rises from 65% to 85%. The gap falls from 30 to 10 points. Fewer slips explain the 20 points in the entered data. Run a controlled comparison to test whether varying friction caused the change.',
        },
        quiz: [
          [
            'A simulation advances in 2 ms intervals. How many intervals represent one decision every 50 ms?',
            25,
            'intervals',
            'Divide the decision period by the simulation time step.',
            '50 ÷ 2 = 25 simulation intervals.',
          ],
          [
            'Across 50 trials per environment, there are 45 simulated successes and 36 real ones. How many percentage points separate the scores?',
            18,
            'points',
            'Convert the difference in counts into a proportion.',
            '(45 − 36) ÷ 50 × 100 = 18 points.',
          ],
        ],
        recall: [
          'Why might a small sim-to-real gap hide a poor policy?',
          'Both scores can be low. Alongside the gap, evaluate real performance, the number of trials and failure causes.',
        ],
        terms: [
          ['Sim-to-real', 'Moving a policy developed in simulation to a real environment.'],
          ['Domain randomization', 'Varying simulator properties to expose a model to different conditions.'],
          [
            'Synthetic data',
            'Artificially produced observations or examples, such as those generated by a simulator.',
          ],
        ],
        refs: [
          ['Tobin et al. · Varying simulated scenes', 'https://arxiv.org/abs/1703.06907'],
          ['MuJoCo · Dynamics and contacts', 'https://mujoco.readthedocs.io/en/stable/computation/index.html'],
          ['NVIDIA · Isaac Sim', 'https://docs.isaacsim.omniverse.nvidia.com/latest/index.html'],
        ],
      },
      {
        title: 'Meet deadlines on battery power',
        lead: 'The model fits in memory and the first trial finishes on time. After several minutes, commands start arriving late. How do you distinguish memory traffic, heat and energy constraints?',
        sections: [
          [
            'Set an end-to-end budget',
            '**Edge** computing runs near sensors. In a Jetson-class system, several components use the same memory. The camera, processor and GPU can share limited bandwidth. The peak rate on the data sheet gives an initial bound.',
            'At 20 Hz, a decision is due every 50 ms. In a sequential cycle, subtract capture, image preparation and command transmission time. The rest goes to the model. If steps overlap, draw a timeline and measure observation age when the command arrives.',
          ],
          [
            'Limit reads',
            'For a dense model of N weights using b bits each, count N × b ÷ 8 bytes for a full read. Assume every token requires a fresh read at D useful bytes per second. Each read then takes at least **N × b ÷ (8 × D) seconds**.',
            'Divide the remaining time by that duration and round down to bound the token count. This assumes every token reloads weights from memory. Effective caching, grouped predictions or continuous outputs change the calculation. Conversions, activations and computation can also reduce throughput.',
          ],
          [
            'Separate power and energy',
            'A watt measures power, one joule per second. A watt-hour measures energy. A system drawing 20 W for three hours consumes 60 Wh. Estimate runtime in hours by dividing usable energy in Wh by average total power in W. Include sensors and motors.',
            '**TDP** is a reference for sizing thermal dissipation under the manufacturer’s conventions. Power mode configures the resources available to the module. Measure at the power supply across representative cycles to determine average consumption for the whole machine.',
          ],
          [
            'Measure after warmup',
            'As the module heats up, clock rates may fall. Compare delays from a cold start and at steady state. Record temperature, clock rates, bandwidth and power during the same episodes. Report the latency exceeded by the slowest 1% of cycles and the fraction of commands missing their deadlines.',
          ],
        ],
        example: [
          'Even an optimistic bound can rule out a design',
          'A billion eight-bit weights take 1 GB. With 80 GB/s of useful bandwidth, one read takes 12.5 ms. At 20 Hz, if the image takes 15 ms and sending the command takes 5 ms, 30 ms remain for the model. Two full reads might fit, with the command at 45 ms. Three reads already require 37.5 ms.',
          'If the battery supplies 90 usable Wh and the whole system, motors and sensors included, averages 45 W, estimated runtime is two hours. Counting only the computer’s 20 W would wrongly promise 4.5 hours. This calculation cannot establish that commands arrive on time. If useful bandwidth falls to 50 GB/s once the module is hot, two reads take 40 ms and the command arrives at 60 ms, too late.',
        ],
        trap: 'Peak compute throughput for a given format tells you little about weight read time. Before reducing precision, check support for the required operations and measure sorting quality in that format.',
        lab: {
          title: 'Find a sustainable rate',
          task: 'A model with 2 billion eight-bit weights needs two full reads per decision, plus 10 ms of fixed work. Keep 20 Hz and raise bandwidth from 80 to 120 GB/s. Find the theoretical threshold for meeting the deadline.',
          controls: [
            ['Available bandwidth', 'GB/s', 40, 200, 5, 80],
            ['Frequency', 'Hz', 5, 40, 5, 20],
            ['Bits per weight', 'bits', 4, 16, 4, 8],
            ['Reads per decision', '', 1, 6, 1, 2],
          ],
          calc: (d, f, b, k) => [
            10 + (1000 * 2 * b * k) / (8 * d),
            1000 / f - 10 - (1000 * 2 * b * k) / (8 * d),
            Math.floor(((1000 / f - 10) * d * 8) / (2000 * b) + 1e-9),
          ],
          metrics: [
            ['Minimum duration', 'ms'],
            ['Maximum time left', 'ms'],
            ['Possible reads', ''],
          ],
          explain: (d, f, b, k) =>
            'The ' +
            k +
            ' reads move ' +
            ((2 * b * k) / 8).toLocaleString('en-US') +
            ' GB at ' +
            d +
            ' GB/s. The period is ' +
            (1000 / f).toLocaleString('en-US') +
            ' ms. These idealized formats omit conversion costs and metadata. The calculation also ignores other memory accesses.',
          answer:
            'At 80 GB/s, the cycle takes at least 60 ms. At 120 GB/s, it takes at least 43.33 ms. Moving 4 GB in 40 ms requires 100 GB/s. At that threshold, any overhead misses the deadline.',
        },
        quiz: [
          [
            'A battery provides 72 usable Wh. The module averages 18 W and the other components 12 W. What runtime do you estimate in hours?',
            2.4,
            'h',
            'Add the power draws before dividing.',
            '72 ÷ (18 + 12) = 2.4 h, or 2 h 24 min.',
          ],
          [
            'A model with 4 billion four-bit parameters reads all its weights at 100 GB/s. How many milliseconds does that read alone take, excluding metadata?',
            20,
            'ms',
            'Convert bits to bytes, then seconds to milliseconds.',
            'The weights take 2 GB. At 100 GB/s, the read takes 0.02 s, or 20 ms.',
          ],
        ],
        recall: [
          'What measurements do you need before promising a decision rate on battery power?',
          'Measure observation-to-command latency, missed deadlines after warmup, average total power and usable energy. Also verify action quality in the chosen format.',
        ],
        terms: [
          ['Edge', 'Local computation near sensors or the user.'],
          ['TDP', 'A thermal power reference used to size cooling.'],
          ['Watt-hour', 'Energy consumed by drawing 1 W for one hour.'],
          ['Deadline', 'Latest time when a result must be available.'],
        ],
        refs: [
          [
            'NVIDIA · Jetson Orin series and power modes',
            'https://www.nvidia.com/en-us/autonomous-machines/embedded-systems/jetson-orin/',
          ],
          [
            'JAX Scaling Book · Memory traffic during generation',
            'https://jax-ml.github.io/scaling-book/inference/',
          ],
        ],
      },
    ],
  },
]
