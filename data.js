/* ─────────────────────────────────────────────────────────────
   GMILAB 사이트 내용
   글자와 목록은 전부 이 파일에 있습니다. 여기만 고치면 화면에 반영됩니다.
   (기존 Google Sites 페이지의 내용을 그대로 옮긴 것입니다)
   ───────────────────────────────────────────────────────────── */
window.GMILAB = {

  /* 홈 상단: 연구 주제. main = 가운데 큰 그림 (아래 model, stack 을 못 쓸 때 대신 나오는 아이콘)
     이름은 pixels.js에 있는 도트 그림 이름입니다 (예: controller, robot, chart). 그림 이름이 아닌 글자를 적으면 그 글자가 그대로 나옵니다
     가운데 큰 그림은 모드마다 다릅니다 (stage.js):
       model = Formal mode의 3D 모형. models/ 폴더의 .glb 파일 이름 (sculta 로 만든 것, 스크립트는 같은 이름의 .sculta)
       stack = Game mode의 스프라이트 스태킹 모형. stage.js 의 STACKS 에 있는 이름 (stick = 조종기, gridworld = 격자 세계, gears = 톱니바퀴)
     model 이나 stack 을 지우면 그 모드에서는 main 에 적은 아이콘이 대신 나옵니다
     key = 이 주제의 논문을 찾을 때 쓰는 이름. 주제를 누르면 아래 publications 에서 topics 에 이 이름이 적힌 논문 중 3편이 무작위로 카드로 나옵니다 */
  topics: [
    { name: 'GAME', key: 'game', main: 'controller', model: 'game', stack: 'stick' },
    { name: 'REINFORCEMENT LEARNING', key: 'rl', main: 'robot', model: 'rl', stack: 'gridworld' },
    { name: 'OPTIMIZATION', key: 'optimization', main: 'chart', model: 'optimization', stack: 'gears' },
  ],

  /* MEMBERS > PROFESSOR */
  professor: {
    avatar: 'professor',
    photo: 'photos/professor.jpg',
    name: 'Man-Je Kim, Ph.D.',
    scholar: 'https://scholar.google.com/citations?user=uWQ9vv4AAAAJ&hl=ko',
    cv: 'https://drive.google.com/file/d/1JEVg7pFPrxT-OSVIcevZvBkHo807nNVf/view?usp=sharing',
    degrees: [
      'Ph.D. in AI Graduate School, GIST, Feb 2023.',
      'M.S in Electrical Engineering and Computer Science, GIST, Feb 2019.',
      'B.S. in Computer Science and Engineering, Sejong University, Feb 2017.',
    ],
    work: [
      'Associate Professor, College of AI Convergence, Chonnam National University, 2026.04 ~ Current',
      'Assistant Professor, College of AI Convergence, Chonnam National University, 2023.09 ~ 2026.03',
      'Post doc, AI Graduate School, GIST, 2023.03 ~ 2023.08',
    ],
    collaboration: [
      {
        place: 'Human-Computer Interaction Institute, Carnegie Mellon University',
        period: 'Dec 2015 – Dec 2017',
        topic: 'HCI Approach for Human-based AI (with Prof. Anind K. Dey, Prof. SeungJun Kim)',
        items: [
          'Evaluation of starcraft artificial intelligence competition bots by experienced human players (CHI 2016)',
          'Performance evaluation gaps in a real-time strategy game between human and artificial intelligence players (IEEE Access)',
        ],
      },
      {
        place: 'Intelligent Computer Entertainment Lab, Ritsumeikan University',
        period: 'Dec 2016 – Mar 2017',
        topic: 'Deep Q Network AI for Real-time Fighting Game (with Prof. Ruck Thawonmas)',
        items: [
          'Development Deep Q network AI(IEEE CIG AI Competition baseline AI)',
        ],
      },
    ],
  },

  /* MEMBERS > STUDENTS. avatar = 사진 대신 나오는 도트 그림 이름 (pixels.js). 사진이 생기면 photo: 'photos/이름.jpg' 를 추가하면 됩니다 */
  students: [
    {
      group: 'Master',
      people: [
        {
          name: 'Ha Young Jo', avatar: 'robot',
          education: [
            '2025 - present : M.S. in Department of Artificial Intelligence Convergence, Chonnam National University',
            '2021 ~ 2025 : B.S. in Department of Artificial Intelligence, Chonnam National University',
          ],
          area: 'Interactive AI, Reinforcement Learning',
        },
        {
          name: 'Su Bin Ahn', avatar: 'dna',
          education: [
            '2025 - present : M.S. in Department of Artificial Intelligence Convergence, Chonnam National University',
            '2021 ~ 2025 : B.S. in Department of Artificial Intelligence, Chonnam National University',
          ],
          area: 'Biomedical AI, Data Mining',
        },
        {
          name: 'Min Seo Lee', avatar: 'controller',
          education: [
            '2026.09 - Present Integrated M.S.–Ph.D. Student, Department of Artificial Intelligence Convergence, Chonnam National University',
            '2023 ~ present : B.S. in Department of Artificial Intelligence, Chonnam National University',
          ],
          area: 'Game AI',
        },
        {
          name: 'Young Eui Min', avatar: 'chart',
          education: [
            '2026.09 - present : M.S. in Department of Artificial Intelligence Convergence, Chonnam National University',
            '2023 ~ present : B.S. in Department of Artificial Intelligence, Chonnam National University',
          ],
          area: 'Optimization',
        },
        {
          name: 'Shin Yeong Kim', avatar: 'abacus',
          education: [
            '2026.09 - present : M.S. in Department of Artificial Intelligence Convergence, Chonnam National University',
            '2023 ~ present : B.S. in Department of Artificial Intelligence, Chonnam National University',
          ],
          area: 'Operation Research',
        },
      ],
    },
    {
      group: 'Undergraduate',
      people: [
        {
          name: 'Hye Shin Kim', avatar: 'sliders',
          education: [
            '2023 - present : B.S. in Department of Software Engineering, Chonnam National University',
          ],
          area: 'Control Intelligence',
        },
        {
          name: 'Dae Han Choi', avatar: 'pawn',
          education: [
            '2021 - present : B.S. in Department of Artificial Intelligence, Chonnam National University',
          ],
          area: 'Board Game AI',
        },
        {
          name: 'Ah Hyeon Kim', avatar: 'brain',
          education: [
            '2024 - present : B.S. in Department of Artificial Intelligence, Chonnam National University',
          ],
          area: 'Reinforcement Learning',
        },
      ],
    },
  ],

  /* MEMBERS > ALUMNI (기존 사이트에도 아직 내용이 없습니다). students 의 people 과 같은 모양으로 넣으면 됩니다 */
  alumni: [],

  /* PUBLICATION. 논문 한 편 = { text, venue, year, ... }
       text     = 목록에 그대로 나오는 서지 정보 (따옴표 안이 논문 제목)
       venue    = 학술지·학회 이름, year = 연도 (홈의 카드와 Selected Papers 에 나옵니다)
       link     = 눌렀을 때 열리는 논문 페이지 (PDF 가 아니라 학술지·학회·arXiv 의 논문 소개 페이지). 없으면 지우면 됩니다
       topics   = 홈에서 어느 주제를 눌렀을 때 나올지: 'game', 'rl', 'optimization' (여러 개 가능, 없으면 홈에는 나오지 않습니다)
       figure   = 논문 대표 그림 파일. 예) figure: 'photos/papers/mcts.png'  (없으면 주제 아이콘이 대신 나옵니다)
       image    = 논문 그림을 쓸 수 없을 때 대신 넣는 관련 사진 (칸을 가득 채워 나옵니다). 지금은 게임·대회 사진이 들어 있습니다 (출처: credits.html). 사진을 바꾸면 credits.html 과 photos/papers/CREDITS.md 의 출처도 같이 고쳐 주세요. figure 가 있으면 figure 가 먼저 나옵니다
       (figure) 지금 들어 있는 그림은 CC BY 4.0 으로 공개된 논문의 그림을 줄인 것입니다 (출처: photos/papers/CREDITS.md). 다른 논문의 그림을 넣을 때는 그 학술지의 재사용 조건을 먼저 확인하세요
       selected = true 를 적은 논문이 PUBLICATION 맨 위 'Selected Papers' 에 나옵니다 (3편 정도. 바꾸려면 이 줄만 옮기면 됩니다) */
  publications: {
    Journal: [
      {
        text: 'D.H. Lee, CW Ahn and M.-J. Kim*, "Exploring Diversity–Performance Tradeoffs with Diffusion Co-evolution in StarCraft II," Mathematics, Dec. 2026. (IF: 2.3, 5.6%, JCR 2025)',
        venue: 'Mathematics', year: 2026, link: 'https://doi.org/10.3390/math14244642', image: 'photos/papers/game/rts-battle.jpg', topics: ['game', 'optimization'],
      },
      {
        text: 'Y.E. Min, M.-J. Kim*, "Model-Based Posterior Correction for Isolating Structurally Indistinguishable Faults," Mathematics, 14(21):3857, Oct. 2026. (IF: 2.3, 5.6%, JCR 2025)',
        venue: 'Mathematics', year: 2026, link: 'https://doi.org/10.3390/math14213857',
      },
      {
        text: 'JS Kim, M.-J. Kim*, CW Ahn*, "Quantum Genetic Algorithm with Dynamic Encoding Scheme," Informatica, 37(3), 597-619, Aug. 2026. (IF: 3.2, 4.2%, JCR 2025)',
        venue: 'Informatica', year: 2026, link: 'https://doi.org/10.15388/26-INFOR639', figure: 'photos/papers/2026-quantum-ga.jpg', topics: ['optimization'],
      },
      {
        text: 'T Kim, H Lee, CW Ahn*, M.-J. Kim*, "Repulsive Guidance for Memorization Mitigation in Text-to-Music Diffusion Models," Mathematics, 14(9):1512, Apr. 2026. (IF: 2.3, 5.6%, JCR 2025)',
        venue: 'Mathematics', year: 2026, link: 'https://doi.org/10.3390/math14091512',
      },
      {
        text: 'G Cho, M.-J. Kim*, CW Ahn*, "A Dual-Branch Spatio-Temporal Feature Differencing Method for Robust rPPG Estimation," Mathematics, 13(23):3830, Nov. 2025. (IF: 2.2, 5.9%, JCR 2024)',
        venue: 'Mathematics', year: 2025, link: 'https://doi.org/10.3390/math13233830',
      },
      {
        text: 'H.Y. Jo, M.-J. Kim*, "Evolutionary Sampling for Knowledge Distillation in Multi-Agent Reinforcement Learning," Mathematics, 13(17):2734, Aug. 2025. (IF: 2.2, 5.9%, JCR 2024)',
        venue: 'Mathematics', year: 2025, link: 'https://doi.org/10.3390/math13172734', figure: 'photos/papers/2025-evolutionary-sampling-kd.png', topics: ['rl'],
      },
      {
        text: 'T. Kim, M.-J. Kim*, CW Ahn*, "PF2N: Periodicity–Frequency Fusion Network for Multi-Instrument Music Transcription," Mathematics, 13(11):1708, May. 2025. (IF: 2.2, 5.9%, JCR 2024)',
        venue: 'Mathematics', year: 2025, link: 'https://doi.org/10.3390/math13111708',
      },
      {
        text: 'T. Kim, M.-J. Kim*, CW Ahn*, “Multi-Task Learning based Temporal Pattern Matching Network for Guitar Tablature Transcription,” Neural Computing and Applications, 37, pp. 12083–12102, Mar. 2025. (IF:4.5, 26.1%, JCR2023)',
        venue: 'Neural Computing and Applications', year: 2025, link: 'https://doi.org/10.1007/s00521-025-11148-y',
      },
      {
        text: 'Y.K. Jwa, C.W. Ahn*, M.-J. Kim*, "EGNAS: Efficient Graph Neural Architecture Search Through Evolutionary Algorithm," Mathematics, 12(23):3828, Dec. 2024. (IF: 2.3, 4.2%, JCR 2023)',
        venue: 'Mathematics', year: 2024, link: 'https://doi.org/10.3390/math12233828', figure: 'photos/papers/2024-egnas.png', topics: ['optimization'],
      },
      {
        text: 'C.M. Lee, C.W. Ahn*, M.-J. Kim*, "Feature Optimization and Dropout in Genetic Programming for Data-Limited Image Classification," Mathematics, 12(23):3661, Nov. 2024. (IF: 2.3, 4.2%, JCR 2023)',
        venue: 'Mathematics', year: 2024, link: 'https://doi.org/10.3390/math12233661', figure: 'photos/papers/2024-fod-gp.png', topics: ['optimization'],
      },
      {
        text: 'T. Kim, D Lee, M.-J. Kim*, CW Ahn*, “Polyphonic Piano Music Transcription System Exploiting Mutual Correlations of Different Musical Note States,” IEEE Access, vol. 12, pp. 93689 - 93700, Jul. 2024. (IF: 3.4, 34.7%, JCR 2023)',
        venue: 'IEEE Access', year: 2024, link: 'https://doi.org/10.1109/ACCESS.2024.3425167',
      },
      {
        text: 'M.-J. Kim, D Lee, JS Kim, and CW Ahn, “Surrogate-assisted Monte Carlo Tree Search for real-time video games,” Engineering Applications of Artificial Intelligence, vol. 133, part B pp. 108152, Jul. 2024. (IF: 7.5, 2.5%, JCR2023)',
        venue: 'Engineering Applications of Artificial Intelligence', year: 2024, link: 'https://doi.org/10.1016/j.engappai.2024.108152', image: 'photos/papers/game/players-keyboards.jpg', topics: ['game'], selected: true,
      },
      {
        text: 'M.-J. Kim, JS. Kim, and CW Ahn, “Evolving Population Method for Real-time Reinforcement Learning,” Expert Systems with Applications, vol. 229, pp. 120493, Nov. 2023. (IF: 8.5, 6.4%, JCR2022)',
        venue: 'Expert Systems with Applications', year: 2023, link: 'https://doi.org/10.1016/j.eswa.2023.120493', image: 'photos/papers/game/rts-map.jpg', topics: ['rl'], selected: true,
      },
      {
        text: 'M.-J. Kim, H. Park, and CW Ahn, “Nondominated Policy-guided Learning in Multi-objective Reinforcement Learning,” Electronics,11(7), 1069, Mar. 2022. (IF: 2.690, 50.3%, JCR2021)',
        venue: 'Electronics', year: 2022, link: 'https://doi.org/10.3390/electronics11071069', figure: 'photos/papers/2022-nondominated-policy.png', topics: ['rl', 'optimization'],
      },
      {
        text: 'D.H. Lee, M.-J. Kim and CW Ahn, “Predicting combat outcomes and optimizing armies in StarCraft II by deep learning,” Expert Systems with Applications, vol. 185, pp. 115592, Dec. 2021. (IF: 6.954, 8.6%, JCR 2020)',
        venue: 'Expert Systems with Applications', year: 2021, link: 'https://doi.org/10.1016/j.eswa.2021.115592', image: 'photos/papers/game/rts-base.jpg', topics: ['game', 'optimization'],
      },
      {
        text: 'M.-J. Kim, JS Kim, S.J. Kim, M. Kim and CW Ahn, “Genetic State-Grouping Algorithm for Deep Reinforcement Learning,” Expert Systems with Applications, vol. 161, pp. 113695, Dec. 2020. (IF: 5.452, 1.8%, JCR 2019)',
        venue: 'Expert Systems with Applications', year: 2020, link: 'https://doi.org/10.1016/j.eswa.2020.113695', image: 'photos/papers/game/fighting-crowd.jpg', topics: ['rl'],
      },
      {
        text: 'S. Lim, M.-J. Kim, CW Ahn, “A Genetic Algorithm (GA) Approach to the Portfolio Design Based on Market Movements and Asset Valuations,” IEEE Access, vol. 8, pp.140234-140249, Jul. 2020. (IF: 3.745, 22.1%, JCR 2019)',
        venue: 'IEEE Access', year: 2020, link: 'https://doi.org/10.1109/ACCESS.2020.3013097', image: 'photos/papers/game/market-laptop.jpg', topics: ['optimization'],
      },
      {
        text: 'M.-J. Kim, K.-J. Kim, S.-J. Kim and A. K. Dey, “Performance Evaluation Gaps in a Real-Time Strategy Game between Human and Artificial Intelligence Players,” IEEE Access, Jan. 2018.(IF:3.557, 15.8%, JCR 2017)',
        venue: 'IEEE Access', year: 2018, link: 'https://doi.org/10.1109/ACCESS.2018.2800016', image: 'photos/papers/game/sc2-players.jpg', topics: ['game'],
      },
      {
        text: 'S. Farooq, I.-S. Oh, M.-J. Kim, and K.-J. Kim, “StarCraft AI Competition: A Step Toward Human-Level AI for Real-Time Strategy Games,” AI Magazine, Summer, 2016. (IF: 0.628, 82.6%, JCR 2015)',
        venue: 'AI Magazine', year: 2016, link: 'https://doi.org/10.1609/aimag.v37i2.2657', image: 'photos/papers/game/esports-stage.jpg', topics: ['game'],
      },
    ],
    Conference: [
      {
        text: 'S. Ahn and M.-J. Kim*, "Duplication Favors the Linear Baseline: A Causal Test of Memorization in Time-Series Forecasting," Proceedings of the 41st Annual AAAI Conference on Artificial Intelligence (AAAI-27), 2027.',
        venue: 'AAAI', year: 2027, image: 'photos/papers/game/market-screens.jpg', selected: true,
      },
      {
        text: 'K.-J. Chang, G. Cho, W. Song, M.-J. Kim, C. Ahn, and M. Song, “Personalized EV Driving Sound Design Based on the Drivier’s Total Emotion Recognition,” The 12th International Styrian Noise, Vibration & Harshness Congress: The European Automotive Noise Conference, 2022.',
        venue: 'ISNVH', year: 2022, link: 'https://doi.org/10.4271/2022-01-0972',
      },
      {
        text: 'M.-J. Kim, J.-H. Lee, and C. Ahn, “Genetic Optimizing Method for Real-time Monte Carlo Tree Search Problem,” The 9th International Conference on Smart Media and Applications (SMA 2020), 2020.',
        venue: 'SMA', year: 2020, link: 'https://doi.org/10.1145/3426020.3426030', image: 'photos/papers/game/fighting-arena.jpg', topics: ['game', 'optimization'],
      },
      {
        text: 'D. Lee, M.-J. Kim and C. Ahn, “BattleNet: Capturing Advantageous Battlefield in RTS Games,” The Thirty-Fourth AAAI Conference on Artificial Intelligence (AAAI 2020, Student Abstract), 2020.',
        venue: 'AAAI', year: 2020, link: 'https://doi.org/10.1609/aaai.v34i10.7197', image: 'photos/papers/game/rts-terrain.jpg', topics: ['game'],
      },
      {
        text: 'M.-J. Kim, J. Kim, D. Lee, and CW. Ahn, “Genetic Action Sequence for Integration of Agent Actions,” The 14th International Conference on Bio-inspired Computing: Theories and Applications (BIC-TA 2019), 2019.',
        venue: 'BIC-TA', year: 2019, link: 'https://doi.org/10.1007/978-981-15-3425-6_54', image: 'photos/papers/game/fight-stick.jpg', topics: ['rl'],
      },
      {
        text: 'M.-J. Kim, J. Kim, D. Lee, S. Kim, M. Kim and CW. Ahn, “Integrating agent actions with genetic action sequence method,” ACM Genetic and Evolutionary Computation Conference(GECCO 2019), 2019.',
        venue: 'GECCO', year: 2019, link: 'https://doi.org/10.1145/3319619.3326772', image: 'photos/papers/game/gamepad-hand.jpg', topics: ['rl'],
      },
      {
        text: 'M.-J. Kim, and C. W. Ahn, “Hybrid fighting game AI using a genetic algorithm and Monte Carlo tree search,” ACM Genetic and Evolutionary Computation Conference(GECCO 2018), Kyoto, Japan, 2018.',
        venue: 'GECCO', year: 2018, link: 'https://doi.org/10.1145/3205651.3205695', image: 'photos/papers/game/fighting-finals.jpg', topics: ['game', 'optimization'],
      },
      {
        text: 'M.-J. Kim and K.-J. Kim, “Opponent Modeling based on Action Table for MCTS-based Fighting Game AI,” IEEE Conference on Computational Intelligence and Games(CIG 2017), 2017.',
        venue: 'IEEE CIG', year: 2017, link: 'https://doi.org/10.1109/CIG.2017.8080432', image: 'photos/papers/game/fighting-screens.jpg', topics: ['game'],
      },
      {
        text: 'M.-J. Kim, K.-J. Kim, S.-J. Kim, and A. K. Dey, “Evaluation of StarCraft Artificial Intelligence Competition Bots by Experienced Human Players,” ACM CHI Conference Extended Abstracts on Human Factors in Computing Systems(CHI 2016), pp. 1915-1921, 2016.',
        venue: 'CHI', year: 2016, link: 'https://doi.org/10.1145/2851581.2892305', image: 'photos/papers/game/sc2-stations.jpg', topics: ['game'],
      },
    ],
  },

  /* PROJECT */
  projects: {
    Ongoing: [
      { title: 'Player-Adaptive Lightweight Evolutionary AI Framework for Content Generation', period: '2026.09 – 2029.08', funder: 'National Research Foundation of Korea' },
      { title: 'AI Star Fellowship Support Program', period: '2026.07~2031.12', funder: 'Institute for Information & communication Technology Planning & evaluation(IITP)' },
      { title: 'Development of expandable Vision-Language-Action Models', period: '2026.04~2028.12', funder: 'Institute for Information & communication Technology Planning & evaluation(IITP)' },
      { title: 'Development of AI-based personalized cultural and arts learning services using smart device', period: '2026.04~2028.12', funder: 'Korea Creative Content Agency (KOCCA)' },
      { title: 'Intelligent Defense Unmanned Systems Research Institute', period: '2025.09~2034.08', funder: 'Ministry of Education' },
      { title: 'Development of Hyper-Wide Federated AI Technology for Cardiovascular Disease', period: '2024.07~2031.12', funder: 'Institute for Information & communication Technology Planning & evaluation' },
      { title: 'Artificial Intelligence Convergence Innovation Human Resources Development', period: '2023.09~2026.12', funder: 'Institute for Information & communication Technology Planning & evaluation' },
    ],
    Finished: [
      { title: 'Human-like Agent for Real-time Video Game', period: '2020.06 – 2022.05', funder: 'National Research Foundation of Korea' },
      { title: 'Multi-Objective Evolutionary Reinforcement Learning based Human-Friendly Entertainment AI', period: '2023.06~2026.05', funder: 'National Research Foundation of Korea' },
    ],
  },

  /* AWARD. 'International Competition' 목록은 홈 화면 아래쪽 캐러셀에도 나옵니다 */
  awards: {
    'International Competition': [
      { event: 'IEEE Conference on Games(IEEE CoG 2026) VGC AI Competition', result: 'Battle Track: 2nd (Daehan Choi) & 3rd (HYEJEONG JE), Championship Track: 2nd (Shinyeong Kim) & 3rd (Daehan Choi)' },
      { event: 'IEEE Conference on Games(IEEE CoG 2025) VGC AI Competition', result: '1st (Jun Sung) & 3rd (KIM DONGMIN)' },
      { event: 'IEEE Conference on Games(IEEE CoG 2024) VGC AI Competition', result: '2nd (HayoBot), Ha Young Jo' },
      { event: 'GIST StarCraft 2 AI Global Competition', result: '1st (G-SCAI), (Man-Je Kim, Donghyeon Lee, Chanmin Lee, Wooseok Song)' },
      { event: 'IEEE Computational Intelligence and Games(CIG 2018) Fighting Game AI Competition', result: '3rd (JayBot_GM), Man-Je Kim, DongHyeon Lee' },
      { event: 'IEEE Computational Intelligence and Games(CIG 2017) Fighting Game AI Competition', result: '3rd (JayBot_2017), Man-Je Kim' },
      { event: 'IEEE Computational Intelligence and Games(CIG 2016) Fighting Game AI Competition', result: '4th (JayBot_2016), Man-Je Kim' },
      { event: 'IEEE Computational Intelligence and Games(CIG 2015) Fighting Game AI Competition', result: '3rd (JayBot), Man-Je Kim, Cheong-Mok Bae' },
    ],
    'Research Activities': [
      { event: 'ACM SIGEVO The Genetic and Evolutionary Computation Conference (GECCO 2019)', result: 'Student Travel Grant recipients' },
      { event: 'IEEE Computational Intelligence and Games(CIG 2015) Starcraft AI Competition', result: 'Organizer' },
      { event: 'Samsung AI Forum 2018', result: 'Poster Presenter' },
    ],
  },

  /* ALBUM: 연도별 폴더.
     photos 에 사진 파일 경로를 넣으면 그 사진이 나옵니다. 예) photos: ['photos/album/2026/cog-01.jpg', 'photos/album/2026/cog-02.jpg']
     photos 가 비어 있으면 placeholders 개수만큼 임시 카드(emoji)가 대신 나옵니다.
     작은 사진: photos/album-thumbs/ 에 같은 이름의 .jpg 가 있으면 목록·메뉴·3D 복도에서 그 파일을 먼저 씁니다 (없으면 원본을 그대로 씁니다). */
  album: [
    {
      year: 2026,
      events: [
        {
          date: '2026.08.30~2026.09.06', title: 'CoG 2026 (Madrid)',
          lines: ['☀️2026 CoG 학회 참여📚', '박사까지 화이팅..🧑‍🎓'],
          emoji: ['☀️', '📚', '🧑‍🎓'], placeholders: 3,
          photos: [
            'photos/album/2026/cog-01.jpg',
            'photos/album/2026/cog-02.jpg',
            'photos/album/2026/cog-03.jpg',
            'photos/album/2026/cog-04.jpg',
            'photos/album/2026/cog-05.jpg',
            'photos/album/2026/cog-06.jpg',
            'photos/album/2026/cog-07.jpg',
            'photos/album/2026/cog-08.jpg',
            'photos/album/2026/cog-09.jpg',
            'photos/album/2026/cog-10.jpg',
            'photos/album/2026/cog-11.jpg',
          ],
        },
        {
          date: '2026.08.26', title: 'GMIL Second Graduation Ceremony',
          lines: ['🎉게임&기계지능 연구실 학위수여식🎉', '인공지능학부 김신영', '인공지능학부 민영의', '인공지능학부 이민서'],
          emoji: ['🎉', '🎓', '💐'], placeholders: 3,
          photos: [
            'photos/album/2026/graduation-01.gif',
            'photos/album/2026/graduation-02.jpg',
            'photos/album/2026/graduation-03.jpg',
            'photos/album/2026/graduation-04.jpg',
            'photos/album/2026/graduation-05.jpg',
            'photos/album/2026/graduation-06.jpg',
          ],
        },
        {
          date: '2026.01.22-2026.01.27', title: 'AAAI 2026 (Singapore)',
          lines: ['🌴2026 AAAI 학회 참여📚', '싱가포르 EXPO😆'],
          emoji: ['🌴', '📚', '😆'], placeholders: 3,
          photos: [
            'photos/album/2026/aaai-01.jpg',
            'photos/album/2026/aaai-02.jpg',
            'photos/album/2026/aaai-03.jpg',
            'photos/album/2026/aaai-04.jpg',
            'photos/album/2026/aaai-05.jpg',
            'photos/album/2026/aaai-06.jpg',
            'photos/album/2026/aaai-07.jpg',
            'photos/album/2026/aaai-08.jpg',
            'photos/album/2026/aaai-09.jpg',
          ],
        },
        {
          date: '2026.01.07-2026.01.09', title: 'GMIL Workshop (Gunsan)',
          lines: ['🌊게임&기계지능 연구실 겨울 워크샵☃️', 'GMIL 세 번째 워크샵😃'],
          emoji: ['🌊', '☃️', '😃'], placeholders: 3,
          photos: [
            'photos/album/2026/gunsan-01.jpg',
            'photos/album/2026/gunsan-02.jpg',
            'photos/album/2026/gunsan-03.jpg',
            'photos/album/2026/gunsan-04.jpg',
            'photos/album/2026/gunsan-05.jpg',
            'photos/album/2026/gunsan-06.jpg',
            'photos/album/2026/gunsan-07.jpg',
            'photos/album/2026/gunsan-08.jpg',
            'photos/album/2026/gunsan-09.jpg',
            'photos/album/2026/gunsan-10.jpg',
            'photos/album/2026/gunsan-11.jpg',
            'photos/album/2026/gunsan-12.jpg',
          ],
        },
      ],
    },
    {
      year: 2025,
      events: [
        {
          date: '2025.06.27-2025.07.27', title: 'Overseas Education & Research Program (University of Tasmania, Australia)',
          lines: ['🐨해외 파견 교육 및 연구(김신영)🦘', 'UTAS 해커톤 참여💻'],
          emoji: ['🐨', '🦘', '💻'], placeholders: 3,
          photos: [
            'photos/album/2025/tasmania-01.jpg',
            'photos/album/2025/tasmania-02.jpg',
          ],
        },
        {
          date: '2025.06.25-2025.06.27', title: 'GMIL Workshop (Jeju)',
          lines: ['🍊게임&기계지능 연구실 여름 워크샵🍊', 'GMIL 두 번째 워크샵😋'],
          emoji: ['🍊', '🏝️', '😋'], placeholders: 3,
          photos: [
            'photos/album/2025/jeju-01.jpg',
            'photos/album/2025/jeju-02.jpg',
            'photos/album/2025/jeju-03.jpg',
            'photos/album/2025/jeju-04.jpg',
            'photos/album/2025/jeju-05.jpg',
            'photos/album/2025/jeju-06.jpg',
            'photos/album/2025/jeju-07.jpg',
            'photos/album/2025/jeju-08.jpg',
            'photos/album/2025/jeju-09.jpg',
            'photos/album/2025/jeju-10.jpg',
            'photos/album/2025/jeju-11.jpg',
            'photos/album/2025/jeju-12.jpg',
          ],
        },
        {
          date: '2025.02.26', title: 'GMIL First Graduation Ceremony',
          lines: ['🎉게임&기계지능 연구실 학위수여식🎉', '인공지능학부 안수빈', '인공지능학부 조하영'],
          emoji: ['🎉', '🎓', '💐'], placeholders: 3,
          photos: [
            'photos/album/2025/graduation-01.jpg',
            'photos/album/2025/graduation-02.jpg',
            'photos/album/2025/graduation-03.jpg',
            'photos/album/2025/graduation-04.jpg',
          ],
        },
      ],
    },
    {
      year: 2024,
      events: [
        {
          date: '2024.12.26-2024.12.27', title: 'GMIL Workshop (Yeosu)',
          lines: ['🦀게임&기계지능 연구실 겨울 워크샵🦀', 'GMIL 첫 워크샵😆'],
          emoji: ['🦀', '🌊', '😆'], placeholders: 3,
          photos: [
            'photos/album/2024/yeosu-01.jpg',
            'photos/album/2024/yeosu-02.jpg',
            'photos/album/2024/yeosu-03.jpg',
            'photos/album/2024/yeosu-04.jpg',
          ],
        },
      ],
    },
  ],

  /* 맨 아래 연락처 */
  contact: {
    org: 'Chonnam National University',
    address: '77 Yongbong-ro, Buk-gu, Gwangju, Korea',
    tel: '062-530-4233',
    email: 'jaykim0104@jnu.ac.kr',
    copyright: '© Since 2023 Game and Machine Intelligence Laboratory, Chonnam National University School of Artificial Intelligence',
  },
};
