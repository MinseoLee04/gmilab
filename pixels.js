/* ==========================================================================
   GMILAB 도트 그림 (픽셀 아트)

   이모지 대신 쓰는 16×16 도트 그림입니다. 모두 이 파일 안에서 직접 그린 것이라
   다른 게임이나 서비스의 그림을 쓰지 않습니다.

   그림 한 장 = 글자 16개짜리 줄 16개. 글자 하나가 점 하나이고, 글자마다 색이 정해져 있습니다.
     .  비어 있음        K  가장 어두운 남색(테두리)   N  남색        B  회청색
     G  금색            Y  연한 금색                C  크림색      W  밝은 크림색
     R  산호색          T  청록색                   w  흰색
   alt 는 '두 번째 동작'입니다. 적어 둔 줄만 바뀐 그림으로 깜빡깜빡 번갈아 보여 줍니다.
     예) alt: { 5: '....KKKK........' }  → 5번째 줄(0부터 셈)만 바꾼 그림

   스타일 참고: 픽셀 아트 규칙(적은 색, 정수 단위 위치, 뚝뚝 끊기는 움직임)은
   mg-styles-15 (MIT License, github.com/Vincentwei1021/mg-styles-15)의 Pixel Art 스타일 설명을 따랐습니다.
   ========================================================================== */
(() => {
  'use strict';

  const PALETTE = {
    K: '#1F2338', N: '#2F3450', B: '#767F9E', G: '#DAA464', Y: '#DEC384',
    C: '#E8DDB4', W: '#F7F2DE', R: '#C96A4B', T: '#5E8F7B', w: '#FFFFFF',
  };

  const SPRITES = {
    /* ── 연구 주제: GAME ── */
    controller: {
      rows: [
        '................',
        '................',
        '................',
        '...KKKKKKKKKK...',
        '..KBBBBBBBBBBK..',
        '.KBBWBBBBBBBRBK.',
        'KBBWWWBBBBBRBGBK',
        'KBBBWBBwwBBBTBBK',
        'KBBBBBBBBBBBBBBK',
        'KBBBKKKKKKKKBBBK',
        'KBBK........KBBK',
        '.KK..........KK.',
        '................',
        '................',
        '................',
        '................',
      ],
      alt: { 5: '.KBBWBBBBBBBGBK.', 6: 'KBBWWWBBBBBTBRBK', 7: 'KBBBWBBwwBBBRBBK' },
    },
    joystick: {
      rows: [
        '................',
        '......KKKK......',
        '.....KRRRRK.....',
        '.....KRwRRK.....',
        '.....KRRRRK.....',
        '......KKKK......',
        '.......KK.......',
        '.......KK.......',
        '.......KK.......',
        '.......KK.......',
        '..KKKKKKKKKKKK..',
        '.KBBBBBBBBBBBBK.',
        '.KBGGBBBBBBBBBK.',
        '.KBBBBBBBBBBBBK.',
        '..KKKKKKKKKKKK..',
        '................',
      ],
      alt: {
        1: '........KKKK....', 2: '.......KRRRRK...', 3: '.......KRwRRK...', 4: '.......KRRRRK...',
        5: '........KKKK....', 6: '........KK......', 7: '........KK......',
      },
    },
    dice: {
      rows: [
        '................',
        '................',
        '..KKKKKKKKKKKK..',
        '.KWWWWWWWWWWWWK.',
        '.KWWWWWWWWWWWWK.',
        '.KWWNNWWWWNNWWK.',
        '.KWWNNWWWWNNWWK.',
        '.KWWWWWWWWWWWWK.',
        '.KWWWWWRRWWWWWK.',
        '.KWWWWWRRWWWWWK.',
        '.KWWWWWWWWWWWWK.',
        '.KWWNNWWWWNNWWK.',
        '.KWWNNWWWWNNWWK.',
        '.KWWWWWWWWWWWWK.',
        '..KKKKKKKKKKKK..',
        '................',
      ],
    },
    flag: {
      rows: [
        '................',
        '..KK............',
        '..KKKKKKKKKKKK..',
        '..KWWKKWWKKWWK..',
        '..KWWKKWWKKWWK..',
        '..KKKWWKKWWKKK..',
        '..KKKWWKKWWKKK..',
        '..KWWKKWWKKWWK..',
        '..KWWKKWWKKWWK..',
        '..KKKKKKKKKKKK..',
        '..KK............',
        '..KK............',
        '..KK............',
        '..KK............',
        '..KK............',
        '.KKKK...........',
      ],
      alt: {
        3: '..KKKWWKKWWKKK..', 4: '..KKKWWKKWWKKK..', 5: '..KWWKKWWKKWWK..',
        6: '..KWWKKWWKKWWK..', 7: '..KKKWWKKWWKKK..', 8: '..KKKWWKKWWKKK..',
      },
    },

    /* ── 연구 주제: REINFORCEMENT LEARNING ── */
    robot: {
      rows: [
        '.......RR.......',
        '.......KK.......',
        '...KKKKKKKKKK...',
        '..KBBBBBBBBBBK..',
        '..KBWWWBBWWWBK..',
        '..KBWKWBBWKWBK..',
        '..KBWWWBBWWWBK..',
        '..KBBBBBBBBBBK..',
        '..KBBKKKKKKBBK..',
        '..KBBBBBBBBBBK..',
        '...KKKKKKKKKK...',
        '.....KGGGGK.....',
        '...KKGGGGGGKK...',
        '..KGKGGRRGGKGK..',
        '..KGKGGGGGGKGK..',
        '...K.KKKKKK.K...',
      ],
      alt: { 0: '.......GG.......', 4: '..KBBBBBBBBBBK..', 5: '..KBKKKBBKKKBK..', 6: '..KBBBBBBBBBBK..' },
    },
    brain: {
      rows: [
        '................',
        '....KKKK.KKKK...',
        '...KRRRRKRRRRK..',
        '..KRRRRRKRRRRRK.',
        '.KRRKKRRKRRKKRRK',
        '.KRRRRKRKRKRRRRK',
        '.KRKRRRRKRRRRKRK',
        '.KRRKKRRKRRKKRRK',
        '.KRRRRRRKRRRRRRK',
        '..KRRKRRKRRKRRK.',
        '...KRRRRKRRRRK..',
        '....KKKKKKKKK...',
        '.......KBK......',
        '.......KBK......',
        '................',
        '................',
      ],
      alt: { 0: '..G.....G....G..' },
    },
    trophy: {
      rows: [
        '................',
        '..KKKKKKKKKKKK..',
        '.KKGGGGGGGGGGKK.',
        'K.KGGwGGGGGGGK.K',
        'K.KGGwGGGGGGGK.K',
        'K.KGGwGGGGGGGK.K',
        '.KKGGGGGGGGGGKK.',
        '...KGGGGGGGGK...',
        '....KGGGGGGK....',
        '.....KKGGKK.....',
        '......KGGK......',
        '......KGGK......',
        '.....KKKKKK.....',
        '....KGGGGGGK....',
        '....KKKKKKKK....',
        '................',
      ],
      alt: { 3: 'K.KGGGGGGGwGGK.K', 4: 'K.KGGGGGGGwGGK.K', 5: 'K.KGGGGGGGwGGK.K' },
    },
    loop: {
      rows: [
        '................',
        '................',
        '..TTTTTTTTTTT...',
        '..TTTTTTTTTTTT..',
        '..TT.....TTTTTT.',
        '..TT......TTTT..',
        '..TT.......TT...',
        '................',
        '................',
        '...BB.......BB..',
        '..BBBB......BB..',
        '.BBBBBB.....BB..',
        '...BBBBBBBBBBB..',
        '...BBBBBBBBBB...',
        '................',
        '................',
      ],
      alt: {
        2: '..BBBBBBBBBBB...', 3: '..BBBBBBBBBBBB..', 4: '..BB.....BBBBBB.', 5: '..BB......BBBB..', 6: '..BB.......BB...',
        9: '...TT.......TT..', 10: '..TTTT......TT..', 11: '.TTTTTT.....TT..', 12: '...TTTTTTTTTTT..', 13: '...TTTTTTTTTT...',
      },
    },

    /* ── 연구 주제: OPTIMIZATION ── */
    chart: {
      rows: [
        '................',
        '.K..............',
        '.K...........RR.',
        '.K...........RR.',
        '.K........GG.RR.',
        '.K........GG.RR.',
        '.K.....TT.GG.RR.',
        '.K.....TT.GG.RR.',
        '.K..BB.TT.GG.RR.',
        '.K..BB.TT.GG.RR.',
        '.K..BB.TT.GG.RR.',
        '.K..BB.TT.GG.RR.',
        '.KKKKKKKKKKKKKKK',
        '................',
        '................',
        '................',
      ],
      alt: { 0: '.............RR.', 1: '.K...........RR.', 3: '.K........GG.RR.' },
    },
    gear: {
      rows: [
        '......KKKK......',
        '..KK..KBBK..KK..',
        '.KBBKKKBBKKKBBK.',
        '.KBBBBBBBBBBBBK.',
        '..KBBBBBBBBBBK..',
        '..KBBBKKKKBBBK..',
        'KKKBBK....KBBKKK',
        'KBBBBK....KBBBBK',
        'KBBBBK....KBBBBK',
        'KKKBBK....KBBKKK',
        '..KBBBKKKKBBBK..',
        '..KBBBBBBBBBBK..',
        '.KBBBBBBBBBBBBK.',
        '.KBBKKKBBKKKBBK.',
        '..KK..KBBK..KK..',
        '......KKKK......',
      ],
      alt: { 7: 'KBBBBK.GG.KBBBBK', 8: 'KBBBBK.GG.KBBBBK' },
    },
    target: {
      rows: [
        '.....KKKKKK.....',
        '...KKRRRRRRKK...',
        '..KRRRRRRRRRRK..',
        '.KRRRWWWWWWRRRK.',
        '.KRRWWWWWWWWRRK.',
        'KRRWWWRRRRWWWRRK',
        'KRRWWRRRRRRWWRRK',
        'KRRWWRRwwRRWWRRK',
        'KRRWWRRwwRRWWRRK',
        'KRRWWRRRRRRWWRRK',
        'KRRWWWRRRRWWWRRK',
        '.KRRWWWWWWWWRRK.',
        '.KRRRWWWWWWRRRK.',
        '..KRRRRRRRRRRK..',
        '...KKRRRRRRKK...',
        '.....KKKKKK.....',
      ],
      alt: { 7: 'KRRWWRRGGRRWWRRK', 8: 'KRRWWRRGGRRWWRRK' },
    },
    dna: {
      rows: [
        '..TT........BB..',
        '..TTKKKKKKKKBB..',
        '...TT......BB...',
        '....TTKKKKBB....',
        '.....TT..BB.....',
        '......TTBB......',
        '......BBTT......',
        '.....BB..TT.....',
        '....BBKKKKTT....',
        '...BB......TT...',
        '..BBKKKKKKKKTT..',
        '..BB........TT..',
        '...BB......TT...',
        '....BBKKKKTT....',
        '.....BB..TT.....',
        '......BBTT......',
      ],
      alt: {
        0: '..BB........TT..', 1: '..BBKKKKKKKKTT..', 2: '...BB......TT...', 3: '....BBKKKKTT....',
        4: '.....BB..TT.....', 5: '......BBTT......', 6: '......TTBB......', 7: '.....TT..BB.....',
        8: '....TTKKKKBB....', 9: '...TT......BB...', 10: '..TTKKKKKKKKBB..', 11: '..TT........BB..',
        12: '...TT......BB...', 13: '....TTKKKKBB....', 14: '.....TT..BB.....', 15: '......TTBB......',
      },
    },

    /* ── 메뉴 ── */
    professor: {
      rows: [
        '................',
        '.....KKKKKK.....',
        '....KNNNNNNK....',
        '...KNNNNNNNNK...',
        '...KNNCCCCNNK...',
        '...KCCCCCCCCK...',
        '...KKKKCCKKKK...',
        '...KwwKKKKwwK...',
        '...KKKKCCKKKK...',
        '...KCCCCCCCCK...',
        '....KCCRRCCK....',
        '.....KKKKKK.....',
        '...KKBBWWBBKK...',
        '..KBBBBWWBBBBK..',
        '..KBBBBRRBBBBK..',
        '..KBBBBRRBBBBK..',
      ],
      alt: { 7: '...KCCKKKKCCK...' },
    },
    laptop: {
      rows: [
        '................',
        '................',
        '..KKKKKKKKKKKK..',
        '..KNNNNNNNNNNK..',
        '..KNTTNNNNNNNK..',
        '..KNNNGGGGNNNK..',
        '..KNTTTNNNNNNK..',
        '..KNNNGGNNNNNK..',
        '..KNNNNNNNNNNK..',
        '..KKKKKKKKKKKK..',
        '.KBBBBBBBBBBBBK.',
        'KBNBNBNBNBNBNBBK',
        'KBBBBBBBBBBBBBBK',
        'KKKKKKKKKKKKKKKK',
        '................',
        '................',
      ],
      alt: { 7: '..KNNNGGGGGNNK..', 8: '..KNTTwNNNNNNK..' },
    },
    cap: {
      rows: [
        '................',
        '................',
        '.......KK.......',
        '.....KKNNKK.....',
        '...KKNNNNNNKK...',
        '.KKNNNNNNNNNNKK.',
        'KNNNNNNNNNNNNNNK',
        '.KKNNNNNNNNNNKKG',
        '...KKNNNNNNKK..G',
        '...KNKKNNKKNK..G',
        '...KNNNKKNNNK.GG',
        '...KNNNNNNNNK.GG',
        '....KKNNNNKK....',
        '......KKKK......',
        '................',
        '................',
      ],
      alt: { 8: '...KKNNNNNNKK.G.', 9: '...KNKKNNKKNK.G.', 10: '...KNNNKKNNNKGG.', 11: '...KNNNNNNNNKGG.' },
    },
    books: {
      rows: [
        '................',
        '................',
        '...KKKKKKKKKK...',
        '...KRRRRRRWRK...',
        '...KRRRRRRWRK...',
        '...KKKKKKKKKK...',
        '.KKKKKKKKKKKK...',
        '.KTWTTTTTTTTK...',
        '.KTWTTTTTTTTK...',
        '.KKKKKKKKKKKK...',
        '..KKKKKKKKKKKKK.',
        '..KBBBBBBBBWBBK.',
        '..KBBBBBBBBWBBK.',
        '..KBBBBBBBBWBBK.',
        '..KKKKKKKKKKKKK.',
        '................',
      ],
      alt: { 0: '.............w..', 1: '............www.' },
    },
    mic: {
      rows: [
        '......KKKK......',
        '.....KBBBBK.....',
        '.....KBwBBK.....',
        '.....KBBBBK.....',
        '.....KBwBBK.....',
        '.....KBBBBK.....',
        '...K.KBBBBK.K...',
        '...K..KKKK..K...',
        '...KK......KK...',
        '....KKKKKKKK....',
        '.......KK.......',
        '.......KK.......',
        '.......KK.......',
        '.....KKKKKK.....',
        '................',
        '................',
      ],
      alt: { 1: '..R..KBBBBK..R..', 3: '.R...KBBBBK...R.', 5: '..R..KBBBBK..R..' },
    },
    rocket: {
      rows: [
        '.......KK.......',
        '......KWWK......',
        '.....KWWWWK.....',
        '.....KWWWWK.....',
        '....KWWBBWWK....',
        '....KWBwwBWK....',
        '....KWBwwBWK....',
        '....KWWBBWWK....',
        '....KWWWWWWK....',
        '...KKWWWWWWKK...',
        '..KRKWWWWWWKRK..',
        '..KRKWWWWWWKRK..',
        '..KKKKKKKKKKKK..',
        '......GRRG......',
        '......GGGG......',
        '.......GG.......',
      ],
      alt: { 13: '......RGGR......', 14: '.......RR.......', 15: '................' },
    },
    flask: {
      rows: [
        '................',
        '.....KKKKKK.....',
        '......KWWK......',
        '......KWWK......',
        '......KWWK......',
        '......KWWK......',
        '.....KWWWWK.....',
        '....KWWWWWWK....',
        '...KWWTTTTWWK...',
        '...KWTTTTTTWK...',
        '..KWTTTwTTTTWK..',
        '..KWTTTTTTwTWK..',
        '..KWTTTTTTTTWK..',
        '...KKKKKKKKKK...',
        '................',
        '................',
      ],
      alt: { 0: '.......w........', 10: '..KWTTTTTTwTWK..', 11: '..KWTTTwTTTTWK..' },
    },

    /* ── 학생 카드 ── */
    abacus: {
      rows: [
        '................',
        '.KKKKKKKKKKKKKK.',
        '.KWWWWWWWWWWWWK.',
        '.KRRRRNNNNNRRNK.',
        '.KRRRRNNNNNRRNK.',
        '.KWWWWWWWWWWWWK.',
        '.KNTTNNNNTTTTNK.',
        '.KNTTNNNNTTTTNK.',
        '.KWWWWWWWWWWWWK.',
        '.KGGGGGGNNNNGGK.',
        '.KGGGGGGNNNNGGK.',
        '.KWWWWWWWWWWWWK.',
        '.KKKKKKKKKKKKKK.',
        '................',
        '................',
        '................',
      ],
      alt: { 3: '.KRRNNNNNRRRRNK.', 4: '.KRRNNNNNRRRRNK.', 9: '.KGGGGNNNNGGGGK.', 10: '.KGGGGNNNNGGGGK.' },
    },
    sliders: {
      rows: [
        '................',
        '..NN...NN...NN..',
        '..NN...NN...NN..',
        '..NN..KKKK..NN..',
        '..NN..KGGK..NN..',
        '..NN..KKKK..NN..',
        '.KKKK..NN...NN..',
        '.KRRK..NN...NN..',
        '.KKKK..NN...NN..',
        '..NN...NN...NN..',
        '..NN...NN..KKKK.',
        '..NN...NN..KTTK.',
        '..NN...NN..KKKK.',
        '..NN...NN...NN..',
        '..NN...NN...NN..',
        '................',
      ],
      alt: {
        3: '..NN...NN...NN..', 4: '..NN..KKKK..NN..', 5: '..NN..KGGK..NN..', 6: '.KKKK.KKKK..NN..',
        9: '..NN...NN..KKKK.', 10: '..NN...NN..KTTK.', 11: '..NN...NN..KKKK.', 12: '..NN...NN...NN..',
      },
    },
    /* ── 메뉴: STUDENTS (이야기 나누는 연구실 사람들), RESEARCH ACTIVITIES (상장) ── */
    students: {
      rows: [
        '.KKKKKK.........',
        'KwwwwwwK..KKKKK.',
        'KwKwwKwK.KYYYYYK',
        'KwwwwwwK.KYKKKYK',
        '.KKwwKK..KYYYYYK',
        '...KK.....KKYKK.',
        '..KKKK....KKKK..',
        '.KNNNNK..KRRRRK.',
        '.KCKCKK..KKCKCK.',
        '.KCCCCK..KCCCCK.',
        '..KKKK....KKKK..',
        '.KTTTTK..KGGGGK.',
        'KTTTTTTKKGGGGGGK',
        'KTTTTTTKKGGGGGGK',
        'KTTTTTTKKGGGGGGK',
        'KTTTTTTKKGGGGGGK',
      ],
      alt: { 2: 'KwwwwwwK.KYKKKYK', 3: 'KwKwwKwK.KYYYYYK' },
    },
    certificate: {
      rows: [
        '................',
        '..KKKKKKKKKKK...',
        '..KwwwwwwwwwK...',
        '..KwNNNNNNNwK...',
        '..KwwwwwwwwwK...',
        '..KwBBBBBBBwK...',
        '..KwwwwwwwwwK...',
        '..KwBBBBBwwwK...',
        '..KwwwwwwwKKK...',
        '..KwwwwwwKGGGK..',
        '..KwNNNwwKGYGK..',
        '..KwwwwwwKGGGK..',
        '..KwwwwwwwKKK...',
        '..KKKKKKKKRKRK..',
        '.........KRKRK..',
        '.........KKKKK..',
      ],
      alt: { 10: '..KwNNNwwKGwGK..' },
    },
    /* ── 메뉴: JOURNAL (펼친 논문집), CONFERENCE (발표 화면과 발표자), ONGOING (모래시계) ── */
    journal: {
      rows: [
        '................',
        '................',
        '.KKKKKK..KKKKKK.',
        'KwwwwwwKKwwwwwwK',
        'KwNNNNwKKwTTTTwK',
        'KwwwwwwKKwTGTTwK',
        'KwBBBBwKKwTTGTwK',
        'KwwwwwwKKwTTTTwK',
        'KwBBBBwKKwwwwwwK',
        'KwwwwwwKKwBBBBwK',
        'KwBBBwwKKwwwwwwK',
        'KwwwwwwKKwBBBwwK',
        'KKKKKKKKKKKKKKKK',
        '.NNNNNNNNNNNNNN.',
        '.......RR.......',
        '.......RR.......',
      ],
      alt: { 5: 'KwwwwwwKKwTTGTwK', 6: 'KwBBBBwKKwTGTTwK' },
    },
    talk: {
      rows: [
        '.KKKKKKKKKKKKKK.',
        '.KwwwwwwwwwwwwK.',
        '.KwNNNNwwwwwGwK.',
        '.KwwwwwwwwGwGwK.',
        '.KwBBBwwTwGwGwK.',
        '.KwwwwwwTwGwGwK.',
        '.KwBBwwwTwGwGwK.',
        '.KwwwwwwwwwwwwK.',
        '.KKKKKKKKKKKKKK.',
        '....KK....KKK...',
        '....KK...KCCCK..',
        '....KK...KCCCK..',
        '....KK....KKK...',
        '....KK...KRRRK..',
        '..KKKKKK.KRRRK..',
        '..KKKKKK.KRRRK..',
      ],
      alt: { 2: '.KwNNNNwwwwwwwK.', 10: '....KK...KCKCK..' },
    },
    hourglass: {
      rows: [
        '..KKKKKKKKKKKK..',
        '..KNNNNNNNNNNK..',
        '..KKKKKKKKKKKK..',
        '...KwwwwwwwwK...',
        '...KwGGGGGGwK...',
        '....KwGGGGwK....',
        '.....KwGGwK.....',
        '......KGGK......',
        '......KGwK......',
        '.....KwGwwK.....',
        '....KwwGwwwK....',
        '...KwwGGGGwwK...',
        '...KwGGGGGGwK...',
        '..KKKKKKKKKKKK..',
        '..KNNNNNNNNNNK..',
        '..KKKKKKKKKKKK..',
      ],
      alt: { 8: '......KwGK......', 9: '.....KwwGwK.....', 10: '....KwwwGwwK....' },
    },
    pawn: {
      rows: [
        '................',
        '......KKKK......',
        '.....KBBBBK.....',
        '.....KBwBBK.....',
        '.....KBBBBK.....',
        '......KKKK......',
        '.....KBBBBK.....',
        '....KKKKKKKK....',
        '......KBBK......',
        '......KBBK......',
        '.....KBBBBK.....',
        '....KBBBBBBK....',
        '...KBBBBBBBBK...',
        '..KBBBBBBBBBBK..',
        '..KKKKKKKKKKKK..',
        '................',
      ],
    },
  };

  const NS = 'http://www.w3.org/2000/svg';

  // 줄 16개를 색칠된 네모들로 바꿉니다 (같은 색이 이어지면 긴 네모 하나로 합침)
  function paint(rows) {
    const g = document.createElementNS(NS, 'g');
    rows.forEach((row, y) => {
      let x = 0;
      while (x < row.length) {
        const c = row[x];
        let w = 1;
        while (x + w < row.length && row[x + w] === c) w++;
        if (PALETTE[c]) {
          const r = document.createElementNS(NS, 'rect');
          r.setAttribute('x', x); r.setAttribute('y', y);
          r.setAttribute('width', w); r.setAttribute('height', 1);
          r.setAttribute('fill', PALETTE[c]);
          g.append(r);
        }
        x += w;
      }
    });
    return g;
  }

  // 이름으로 도트 그림을 만듭니다. 그런 이름의 그림이 없으면 null (그때는 적힌 글자·이모지를 그대로 씁니다)
  function pixelSprite(name) {
    const sp = SPRITES[name];
    if (!sp) return null;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('class', 'px');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('shape-rendering', 'crispEdges');
    const a = paint(sp.rows);
    a.setAttribute('class', 'px-a');
    svg.append(a);
    if (sp.alt) {
      const b = paint(sp.rows.map((row, y) => sp.alt[y] || row));
      b.setAttribute('class', 'px-b');
      svg.append(b);
      svg.classList.add('px-2');
      svg.style.setProperty('--pd', `${(-Math.random() * 1.2).toFixed(2)}s`);
    }
    return svg;
  }

  window.pixelSprite = pixelSprite;
  window.GMILAB_PIXELS = { PALETTE, SPRITES };
})();
