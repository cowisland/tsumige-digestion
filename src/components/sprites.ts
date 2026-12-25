export interface SpriteDefinition {
  width: number;
  height: number;
  palette: Record<string, string>;
  rows: readonly string[];
}

/**
 * 主人公「ハク」（シベリアンハスキーのちびキャラ）のパレット
 * .: 透明
 * g: グレー毛, w: 白毛, d: 濃いグレー（耳内側/影）, b: 青い目,
 * n: 鼻・輪郭, h: グレーパーカー, p: 肉球マーク（ピンク）,
 * c: ゲーム機・コントローラー, s: 画面光, t: お茶の湯呑み, e: 緑茶
 */
const HAKU_PALETTE: Record<string, string> = {
  g: '#64748b',
  w: '#f8fafc',
  d: '#475569',
  b: '#38bdf8',
  n: '#0f172a',
  h: '#94a3b8',
  p: '#f472b6',
  c: '#334155',
  s: '#67e8f9',
  t: '#e2e8f0',
  e: '#4ade80',
};

/** 初期: 床に座って携帯ゲーム機を操作するハク (16x18) */
export const HAKU_FLOOR_SPRITE: SpriteDefinition = {
  width: 16,
  height: 18,
  palette: HAKU_PALETTE,
  rows: [
    '...gg......gg...',
    '..gdg......gdg..',
    '..gwg.gggg.gwg..',
    '.gwwwwwwwwwwwwg.',
    '.gwwggwwwwggwwg.',
    '.gwbnwwwwwwnbwg.',
    '.gwwwwwnnwwwwwg.',
    '..gwwwwwwwwwwg..',
    '...hhhhhhhhhh...',
    '..hhhhpphpphhhh.',
    '..hhhhhpppphhhh.',
    '..hhccccccccch..',
    '..hhccssssscch..',
    '...hccccccccch..',
    '..wwww....wwww..',
    '.wwww......wwww.',
    '................',
    '................',
  ],
};

/** ゲーミングチェア・デスク用: 椅子に腰掛けた座り姿勢のハク (16x18) */
export const HAKU_SIT_SPRITE: SpriteDefinition = {
  width: 16,
  height: 18,
  palette: HAKU_PALETTE,
  rows: [
    '...gg......gg...',
    '..gdg......gdg..',
    '..gwg.gggg.gwg..',
    '.gwwwwwwwwwwwwg.',
    '.gwwggwwwwggwwg.',
    '.gwbnwwwwwwnbwg.',
    '.gwwwwwnnwwwwwg.',
    '..gwwwwwwwwwwg..',
    '...hhhhhhhhhh...',
    '..hhhhpphpphhhh.',
    '..hhhhhpppphhhh.',
    '..hhccccccccch..',
    '...hhhhhhhhhh...',
    '....wwwwwwww....',
    '................',
    '................',
    '................',
    '................',
  ],
};

/** 自動プレイ装置以降: お茶を飲みながら見守るハク (16x18) */
export const HAKU_TEA_SPRITE: SpriteDefinition = {
  width: 16,
  height: 18,
  palette: HAKU_PALETTE,
  rows: [
    '...gg......gg...',
    '..gdg......gdg..',
    '..gwg.gggg.gwg..',
    '.gwwwwwwwwwwwwg.',
    '.gwwggwwwwggwwg.',
    '.gwbnwwwwwwnbwg.',
    '.gwwwwwnnwwwwwg.',
    '..gwwwwwwwwwwg..',
    '...hhhhhhhhhh...',
    '..hhhhpphpphhhh.',
    '..hhhhhpppphhhh.',
    '..hhhhh..ttth...',
    '..hhhhh..teeh...',
    '...hhhh..ttth...',
    '...wwww..wwww...',
    '...wwww..wwww...',
    '................',
    '................',
  ],
};

/** 並行世界プレイヤーの分身 (12x14) */
export const HAKU_CLONE_SPRITE: SpriteDefinition = {
  width: 12,
  height: 14,
  palette: {
    g: '#7dd3fc',
    w: '#e0f2fe',
    b: '#0284c7',
    n: '#0f172a',
    h: '#bae6fd',
    c: '#38bdf8',
  },
  rows: [
    '..gg....gg..',
    '.gwg.gg.gwg.',
    '.gwwwwwwwwg.',
    '.gwbnwwnbwg.',
    '.gwwwnnwwwg.',
    '..gwwwwwwg..',
    '..hhhhhhhh..',
    '.hhhccccchh.',
    '.hhhccccchh.',
    '..hhhhhhhh..',
    '..www..www..',
    '..www..www..',
    '............',
    '............',
  ],
};

/** 攻略Wikiポスター (14x14) */
export const WIKI_POSTER_SPRITE: SpriteDefinition = {
  width: 14,
  height: 14,
  palette: {
    f: '#475569',
    p: '#fef3c7',
    a: '#ef4444',
    b: '#3b82f6',
    t: '#1e293b',
  },
  rows: [
    'ffffffffffffff',
    'fppppppppppppf',
    'fpaappppppbbpf',
    'fpaappppppbbpf',
    'fppppptttppppf',
    'fppttttttttppf',
    'fppppppppppppf',
    'fpttttttttttpf',
    'fpptttpppttttf',
    'fppppppppppppf',
    'fpbbbppppaaapf',
    'fppppppppppppf',
    'ffffffffffffff',
    '..............',
  ],
};

/** ゲーミングチェア (20x22) */
export const GAMING_CHAIR_SPRITE: SpriteDefinition = {
  width: 20,
  height: 22,
  palette: {
    d: '#1e293b',
    r: '#ef4444',
    m: '#334155',
    s: '#94a3b8',
  },
  rows: [
    '....dddddddddddd....',
    '...drrrrrrrrrrrrd...',
    '...drddddddddddrd...',
    '...drddddddddddrd...',
    '...drddddddddddrd...',
    '...drddddddddddrd...',
    '...drddddddddddrd...',
    '...drddddddddddrd...',
    '...drddddddddddrd...',
    '...drrrrrrrrrrrrd...',
    '...dddddddddddddd...',
    '..mddddddddddddddm..',
    '..mrrrrrrrrrrrrrrm..',
    '..mddddddddddddddm..',
    '.........mm.........',
    '.........mm.........',
    '......mmmmmmmm......',
    '....s...m..m...s....',
    '....................',
    '....................',
    '....................',
    '....................',
  ],
};

/** デスク＋セカンドモニター2台 (32x24) */
export const DUAL_MONITOR_DESK_SPRITE: SpriteDefinition = {
  width: 32,
  height: 24,
  palette: {
    f: '#0f172a',
    s: '#38bdf8',
    g: '#bae6fd',
    d: '#78350f',
    l: '#92400e',
    m: '#475569',
  },
  rows: [
    '.fffffffffffff..fffffffffffff...',
    '.fsssssssssssf..fsssssssssssf...',
    '.fsggssssssgsf..fsggssssssgsf...',
    '.fssggssssggsf..fssggssssggsf...',
    '.fsssssssssssf..fsssssssssssf...',
    '.fffffffffffff..fffffffffffff...',
    '......mmm............mmm........',
    '.....mmmmm..........mmmmm.......',
    'llllllllllllllllllllllllllllllll',
    'dddddddddddddddddddddddddddddddd',
    '.dd..........................dd.',
    '.dd..........................dd.',
    '.dd..........................dd.',
    '.dd..........................dd.',
    '.dd..........................dd.',
    '.dd..........................dd.',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
};

/** 自動プレイ装置（ロボットアーム＋コントローラー） (18x18) */
export const AUTO_PLAYER_SPRITE: SpriteDefinition = {
  width: 18,
  height: 18,
  palette: {
    m: '#94a3b8',
    d: '#475569',
    l: '#f59e0b',
    c: '#1e293b',
    b: '#38bdf8',
    r: '#ef4444',
  },
  rows: [
    '......mmmm........',
    '.....mlmmml.......',
    '......mmmm........',
    '.......dd.........',
    '.......ddmm.......',
    '.........mmdd.....',
    '...........mm.....',
    '...........dd.....',
    '..........dddd....',
    '...ddddddddddddd..',
    '..dcccccccccccd...',
    '..dcbcccrcccbcd...',
    '..dcccccccccccd...',
    '...ddddddddddd....',
    '..................',
    '..................',
    '..................',
    '..................',
  ],
};

/** 積みゲー消化AI（ホログラムAI） (14x16) */
export const HOLOGRAM_AI_SPRITE: SpriteDefinition = {
  width: 14,
  height: 16,
  palette: {
    c: '#22d3ee',
    l: '#a5f3fc',
    d: '#0891b2',
    w: '#ecfeff',
  },
  rows: [
    '....cccccc....',
    '..cccllllccc..',
    '.cclwwwwwwlcc.',
    '.clwwddddwwlc.',
    '.clwdwwwwdwlc.',
    '.clwwwwwwwwlc.',
    '..cccllllccc..',
    '....cccccc....',
    '.....dddd.....',
    '...ccddddcc...',
    '..ccllllllcc..',
    '..ccddddddcc..',
    '....cccccc....',
    '.....c..c.....',
    '..............',
    '..............',
  ],
};

/** 時間拡張ルームの時計 (12x12) */
export const TIME_CLOCK_SPRITE: SpriteDefinition = {
  width: 12,
  height: 12,
  palette: {
    f: '#f59e0b',
    w: '#fef3c7',
    c: '#7c3aed',
    h: '#0f172a',
  },
  rows: [
    '...ffffff...',
    '..fwwwwwwf..',
    '.fwwwhhwwwf.',
    'fwwwwhhwwwwf',
    'fwwwwhhwwwwf',
    'fwwwwchhhwwf',
    'fwwwwwwhhwwf',
    'fwwwwwwwwwwf',
    '.fwwwwwwwwf.',
    '..fwwwwwwf..',
    '...ffffff...',
    '............',
  ],
};
