export type BuildingId =
  | 'wiki'
  | 'shelf'
  | 'chair'
  | 'monitor'
  | 'auto_player'
  | 'ai'
  | 'time_room'
  | 'parallel';

export interface BuildingDefinition {
  id: BuildingId;
  name: string;
  emoji: string;
  baseCost: number;
  baseProduction: number;
  flavor: string;
}

/** 購入ごとのコスト成長率 */
export const COST_GROWTH_RATE = 1.15;

/** マイルストーン閾値（到達ごとに該当設備の消化速度 ×2） */
export const MILESTONE_THRESHOLDS = [10, 25, 50, 100] as const;

/** 転生に必要な周回累計獲得ポイント */
export const PRESTIGE_THRESHOLD = 1_000_000;

/** クリアメダル1個あたりの消化速度ボーナス（+10%） */
export const MEDAL_BONUS_PER_UNIT = 0.1;

/** 実績1つあたりの消化速度ボーナス（+1%） */
export const ACHIEVEMENT_BONUS_PER_UNIT = 0.01;

/** クリアの山の基準ポイント・上限段数・1段あたりの消化速度ボーナス（+1%） */
export const STACK_BASE_POINTS = 100;
export const MAX_STACK_HEIGHT = 20;
export const CLEAR_MOUNTAIN_BONUS_PER_LEVEL = 0.01;

/** 限定セールバッジの出現平均間隔（5分） */
export const SALE_AVG_INTERVAL_MS = 5 * 60 * 1000;

/** 限定セールバッジの表示時間（15秒） */
export const SALE_DURATION_MS = 15 * 1000;

/** フィーバー効果時間（30秒）と倍率（×7） */
export const FEVER_DURATION_SECONDS = 30;
export const FEVER_MULTIPLIER = 7;

/** 積み増し効果時間（10分）とクリック倍率（×10） */
export const STACK_BOOST_DURATION_SECONDS = 10 * 60;
export const STACK_BOOST_MULTIPLIER = 10;

/** 設備定義一覧（8種） */
export const BUILDINGS: readonly BuildingDefinition[] = [
  {
    id: 'wiki',
    name: '攻略Wiki',
    emoji: '📖',
    baseCost: 15,
    baseProduction: 0.1,
    flavor: '詰まったら見る。見たら負けな気がする',
  },
  {
    id: 'shelf',
    name: '積みゲー専用棚',
    emoji: '🗄️',
    baseCost: 100,
    baseProduction: 1,
    flavor: '見える化で消化が進む（気がする）',
  },
  {
    id: 'chair',
    name: 'ゲーミングチェア',
    emoji: '🪑',
    baseCost: 1_100,
    baseProduction: 8,
    flavor: '長時間プレイの土台',
  },
  {
    id: 'monitor',
    name: 'セカンドモニター',
    emoji: '🖥️',
    baseCost: 12_000,
    baseProduction: 47,
    flavor: '攻略動画を流しながらプレイ',
  },
  {
    id: 'auto_player',
    name: '自動プレイ装置',
    emoji: '🤖',
    baseCost: 130_000,
    baseProduction: 260,
    flavor: '寝ている間も周回してくれる',
  },
  {
    id: 'ai',
    name: '積みゲー消化AI',
    emoji: '🧠',
    baseCost: 1_400_000,
    baseProduction: 1_400,
    flavor: '最適な消化順序を提案してくれる',
  },
  {
    id: 'time_room',
    name: '時間拡張ルーム',
    emoji: '⏳',
    baseCost: 20_000_000,
    baseProduction: 7_800,
    flavor: '1日が25時間になる部屋',
  },
  {
    id: 'parallel',
    name: '並行世界プレイヤー',
    emoji: '🌀',
    baseCost: 330_000_000,
    baseProduction: 44_000,
    flavor: '別の世界の自分が代わりにクリア',
  },
] as const;

export const BUILDING_MAP: Record<BuildingId, BuildingDefinition> = BUILDINGS.reduce(
  (acc, def) => {
    acc[def.id] = def;
    return acc;
  },
  {} as Record<BuildingId, BuildingDefinition>,
);

export type UpgradeId =
  | 'wiki_bookmark'
  | 'wiki_editor'
  | 'wiki_admin'
  | 'shelf_tidy'
  | 'shelf_genre'
  | 'shelf_wall'
  | 'chair_cushion'
  | 'chair_recline'
  | 'chair_zaisu'
  | 'monitor_dual'
  | 'monitor_triple'
  | 'monitor_wall'
  | 'auto_rapid'
  | 'auto_macro'
  | 'auto_24h'
  | 'ai_data'
  | 'ai_scale'
  | 'ai_self_improve'
  | 'time_kai'
  | 'time_hyperbolic'
  | 'time_stop'
  | 'parallel_link'
  | 'parallel_alliance'
  | 'parallel_omniverse'
  | 'click_mash'
  | 'finger_cot'
  | 'rapid_technique'
  | 'finger_breakthrough'
  | 'easy_mode'
  | 'digestion_declare'
  | 'sale_mute'
  | 'new_game_ban';

export type UpgradeCondition =
  | { type: 'building'; buildingId: BuildingId; count: number }
  | { type: 'clicks'; count: number }
  | { type: 'totalPoints'; amount: number };

export type UpgradeEffect =
  | { type: 'buildingMultiplier'; buildingId: BuildingId; multiplier: number }
  | { type: 'clickAdd'; amount: number }
  | { type: 'clickMultiplier'; multiplier: number }
  | { type: 'globalBonus'; bonus: number };

export interface UpgradeDefinition {
  id: UpgradeId;
  name: string;
  emoji: string;
  cost: number;
  conditionText: string;
  effectText: string;
  condition: UpgradeCondition;
  effect: UpgradeEffect;
}

/** 購入式アップグレード一覧（32種） */
export const UPGRADES: readonly UpgradeDefinition[] = [
  // 攻略Wiki系
  {
    id: 'wiki_bookmark',
    name: '攻略Wikiのブックマーク',
    emoji: '🔖',
    cost: 1_000,
    conditionText: '攻略Wiki 10台',
    effectText: '攻略Wikiの消化速度 ×2',
    condition: { type: 'building', buildingId: 'wiki', count: 10 },
    effect: { type: 'buildingMultiplier', buildingId: 'wiki', multiplier: 2 },
  },
  {
    id: 'wiki_editor',
    name: 'Wiki編集者デビュー',
    emoji: '✍️',
    cost: 10_000,
    conditionText: '攻略Wiki 25台',
    effectText: '攻略Wikiの消化速度 ×2',
    condition: { type: 'building', buildingId: 'wiki', count: 25 },
    effect: { type: 'buildingMultiplier', buildingId: 'wiki', multiplier: 2 },
  },
  {
    id: 'wiki_admin',
    name: 'Wiki管理人',
    emoji: '👑',
    cost: 100_000,
    conditionText: '攻略Wiki 50台',
    effectText: '攻略Wikiの消化速度 ×2',
    condition: { type: 'building', buildingId: 'wiki', count: 50 },
    effect: { type: 'buildingMultiplier', buildingId: 'wiki', multiplier: 2 },
  },
  // 積みゲー専用棚系
  {
    id: 'shelf_tidy',
    name: '棚の整理整頓',
    emoji: '🧹',
    cost: 5_000,
    conditionText: '積みゲー専用棚 10台',
    effectText: '積みゲー専用棚の消化速度 ×2',
    condition: { type: 'building', buildingId: 'shelf', count: 10 },
    effect: { type: 'buildingMultiplier', buildingId: 'shelf', multiplier: 2 },
  },
  {
    id: 'shelf_genre',
    name: 'ジャンル別収納',
    emoji: '🗂️',
    cost: 50_000,
    conditionText: '積みゲー専用棚 25台',
    effectText: '積みゲー専用棚の消化速度 ×2',
    condition: { type: 'building', buildingId: 'shelf', count: 25 },
    effect: { type: 'buildingMultiplier', buildingId: 'shelf', multiplier: 2 },
  },
  {
    id: 'shelf_wall',
    name: '壁一面の棚',
    emoji: '🧱',
    cost: 500_000,
    conditionText: '積みゲー専用棚 50台',
    effectText: '積みゲー専用棚の消化速度 ×2',
    condition: { type: 'building', buildingId: 'shelf', count: 50 },
    effect: { type: 'buildingMultiplier', buildingId: 'shelf', multiplier: 2 },
  },
  // ゲーミングチェア系
  {
    id: 'chair_cushion',
    name: '腰痛対策クッション',
    emoji: '🛋️',
    cost: 50_000,
    conditionText: 'ゲーミングチェア 10台',
    effectText: 'ゲーミングチェアの消化速度 ×2',
    condition: { type: 'building', buildingId: 'chair', count: 10 },
    effect: { type: 'buildingMultiplier', buildingId: 'chair', multiplier: 2 },
  },
  {
    id: 'chair_recline',
    name: 'リクライニング全開',
    emoji: '🛏️',
    cost: 500_000,
    conditionText: 'ゲーミングチェア 25台',
    effectText: 'ゲーミングチェアの消化速度 ×2',
    condition: { type: 'building', buildingId: 'chair', count: 25 },
    effect: { type: 'buildingMultiplier', buildingId: 'chair', multiplier: 2 },
  },
  {
    id: 'chair_zaisu',
    name: 'ゲーミング座椅子',
    emoji: '🪑',
    cost: 5_000_000,
    conditionText: 'ゲーミングチェア 50台',
    effectText: 'ゲーミングチェアの消化速度 ×2',
    condition: { type: 'building', buildingId: 'chair', count: 50 },
    effect: { type: 'buildingMultiplier', buildingId: 'chair', multiplier: 2 },
  },
  // セカンドモニター系
  {
    id: 'monitor_dual',
    name: 'デュアルディスプレイ',
    emoji: '🖥️',
    cost: 500_000,
    conditionText: 'セカンドモニター 10台',
    effectText: 'セカンドモニターの消化速度 ×2',
    condition: { type: 'building', buildingId: 'monitor', count: 10 },
    effect: { type: 'buildingMultiplier', buildingId: 'monitor', multiplier: 2 },
  },
  {
    id: 'monitor_triple',
    name: 'トリプルモニター',
    emoji: '📺',
    cost: 5_000_000,
    conditionText: 'セカンドモニター 25台',
    effectText: 'セカンドモニターの消化速度 ×2',
    condition: { type: 'building', buildingId: 'monitor', count: 25 },
    effect: { type: 'buildingMultiplier', buildingId: 'monitor', multiplier: 2 },
  },
  {
    id: 'monitor_wall',
    name: '壁掛け大型モニター',
    emoji: '📽️',
    cost: 50_000_000,
    conditionText: 'セカンドモニター 50台',
    effectText: 'セカンドモニターの消化速度 ×2',
    condition: { type: 'building', buildingId: 'monitor', count: 50 },
    effect: { type: 'buildingMultiplier', buildingId: 'monitor', multiplier: 2 },
  },
  // 自動プレイ装置系
  {
    id: 'auto_rapid',
    name: '連射コントローラー',
    emoji: '🎮',
    cost: 5_000_000,
    conditionText: '自動プレイ装置 10台',
    effectText: '自動プレイ装置の消化速度 ×2',
    condition: { type: 'building', buildingId: 'auto_player', count: 10 },
    effect: { type: 'buildingMultiplier', buildingId: 'auto_player', multiplier: 2 },
  },
  {
    id: 'auto_macro',
    name: 'マクロ最適化',
    emoji: '⚙️',
    cost: 50_000_000,
    conditionText: '自動プレイ装置 25台',
    effectText: '自動プレイ装置の消化速度 ×2',
    condition: { type: 'building', buildingId: 'auto_player', count: 25 },
    effect: { type: 'buildingMultiplier', buildingId: 'auto_player', multiplier: 2 },
  },
  {
    id: 'auto_24h',
    name: '24時間稼働体制',
    emoji: '🔋',
    cost: 500_000_000,
    conditionText: '自動プレイ装置 50台',
    effectText: '自動プレイ装置の消化速度 ×2',
    condition: { type: 'building', buildingId: 'auto_player', count: 50 },
    effect: { type: 'buildingMultiplier', buildingId: 'auto_player', multiplier: 2 },
  },
  // 積みゲー消化AI系
  {
    id: 'ai_data',
    name: 'AIの学習データ追加',
    emoji: '💾',
    cost: 50_000_000,
    conditionText: '積みゲー消化AI 10台',
    effectText: '積みゲー消化AIの消化速度 ×2',
    condition: { type: 'building', buildingId: 'ai', count: 10 },
    effect: { type: 'buildingMultiplier', buildingId: 'ai', multiplier: 2 },
  },
  {
    id: 'ai_scale',
    name: 'AIモデル大型化',
    emoji: '🧠',
    cost: 500_000_000,
    conditionText: '積みゲー消化AI 25台',
    effectText: '積みゲー消化AIの消化速度 ×2',
    condition: { type: 'building', buildingId: 'ai', count: 25 },
    effect: { type: 'buildingMultiplier', buildingId: 'ai', multiplier: 2 },
  },
  {
    id: 'ai_self_improve',
    name: 'AI自己改善',
    emoji: '🤖',
    cost: 5_000_000_000,
    conditionText: '積みゲー消化AI 50台',
    effectText: '積みゲー消化AIの消化速度 ×2',
    condition: { type: 'building', buildingId: 'ai', count: 50 },
    effect: { type: 'buildingMultiplier', buildingId: 'ai', multiplier: 2 },
  },
  // 時間拡張ルーム系
  {
    id: 'time_kai',
    name: '時間拡張・改',
    emoji: '⌛',
    cost: 500_000_000,
    conditionText: '時間拡張ルーム 10台',
    effectText: '時間拡張ルームの消化速度 ×2',
    condition: { type: 'building', buildingId: 'time_room', count: 10 },
    effect: { type: 'buildingMultiplier', buildingId: 'time_room', multiplier: 2 },
  },
  {
    id: 'time_hyperbolic',
    name: '精神と時の部屋',
    emoji: '🕰️',
    cost: 5_000_000_000,
    conditionText: '時間拡張ルーム 25台',
    effectText: '時間拡張ルームの消化速度 ×2',
    condition: { type: 'building', buildingId: 'time_room', count: 25 },
    effect: { type: 'buildingMultiplier', buildingId: 'time_room', multiplier: 2 },
  },
  {
    id: 'time_stop',
    name: '時間停止',
    emoji: '⏸️',
    cost: 50_000_000_000,
    conditionText: '時間拡張ルーム 50台',
    effectText: '時間拡張ルームの消化速度 ×2',
    condition: { type: 'building', buildingId: 'time_room', count: 50 },
    effect: { type: 'buildingMultiplier', buildingId: 'time_room', multiplier: 2 },
  },
  // 並行世界プレイヤー系
  {
    id: 'parallel_link',
    name: '並行世界の連携',
    emoji: '🔗',
    cost: 5_000_000_000,
    conditionText: '並行世界プレイヤー 10台',
    effectText: '並行世界プレイヤーの消化速度 ×2',
    condition: { type: 'building', buildingId: 'parallel', count: 10 },
    effect: { type: 'buildingMultiplier', buildingId: 'parallel', multiplier: 2 },
  },
  {
    id: 'parallel_alliance',
    name: 'マルチバース同盟',
    emoji: '🌐',
    cost: 50_000_000_000,
    conditionText: '並行世界プレイヤー 25台',
    effectText: '並行世界プレイヤーの消化速度 ×2',
    condition: { type: 'building', buildingId: 'parallel', count: 25 },
    effect: { type: 'buildingMultiplier', buildingId: 'parallel', multiplier: 2 },
  },
  {
    id: 'parallel_omniverse',
    name: '全宇宙同時プレイ',
    emoji: '🌌',
    cost: 500_000_000_000,
    conditionText: '並行世界プレイヤー 50台',
    effectText: '並行世界プレイヤーの消化速度 ×2',
    condition: { type: 'building', buildingId: 'parallel', count: 50 },
    effect: { type: 'buildingMultiplier', buildingId: 'parallel', multiplier: 2 },
  },
  // クリック系
  {
    id: 'click_mash',
    name: 'クリック連打',
    emoji: '👆',
    cost: 500,
    conditionText: '累計クリック 100回',
    effectText: 'クリック +1',
    condition: { type: 'clicks', count: 100 },
    effect: { type: 'clickAdd', amount: 1 },
  },
  {
    id: 'finger_cot',
    name: '指サック',
    emoji: '🧤',
    cost: 10_000,
    conditionText: '累計クリック 1,000回',
    effectText: 'クリック ×2',
    condition: { type: 'clicks', count: 1_000 },
    effect: { type: 'clickMultiplier', multiplier: 2 },
  },
  {
    id: 'rapid_technique',
    name: '高速連打術',
    emoji: '⚡',
    cost: 200_000,
    conditionText: '累計クリック 5,000回',
    effectText: 'クリック ×2',
    condition: { type: 'clicks', count: 5_000 },
    effect: { type: 'clickMultiplier', multiplier: 2 },
  },
  {
    id: 'finger_breakthrough',
    name: '指先の限界突破',
    emoji: '💥',
    cost: 5_000_000,
    conditionText: '累計クリック 20,000回',
    effectText: 'クリック ×3',
    condition: { type: 'clicks', count: 20_000 },
    effect: { type: 'clickMultiplier', multiplier: 3 },
  },
  // 全体系
  {
    id: 'easy_mode',
    name: '難易度イージー解禁',
    emoji: '🌟',
    cost: 50_000,
    conditionText: '周回累計獲得 100,000 pt',
    effectText: '全体の消化速度 +10%',
    condition: { type: 'totalPoints', amount: 100_000 },
    effect: { type: 'globalBonus', bonus: 0.1 },
  },
  {
    id: 'digestion_declare',
    name: '積みゲー消化宣言',
    emoji: '📢',
    cost: 500_000,
    conditionText: '周回累計獲得 1,000,000 pt',
    effectText: '全体の消化速度 +15%',
    condition: { type: 'totalPoints', amount: 1_000_000 },
    effect: { type: 'globalBonus', bonus: 0.15 },
  },
  {
    id: 'sale_mute',
    name: 'セール通知オフ',
    emoji: '🔕',
    cost: 5_000_000,
    conditionText: '周回累計獲得 10,000,000 pt',
    effectText: '全体の消化速度 +20%',
    condition: { type: 'totalPoints', amount: 10_000_000 },
    effect: { type: 'globalBonus', bonus: 0.2 },
  },
  {
    id: 'new_game_ban',
    name: '新作購入禁止令',
    emoji: '🚫',
    cost: 50_000_000,
    conditionText: '周回累計獲得 100,000,000 pt',
    effectText: '全体の消化速度 +25%',
    condition: { type: 'totalPoints', amount: 100_000_000 },
    effect: { type: 'globalBonus', bonus: 0.25 },
  },
] as const;

export const UPGRADE_MAP: Record<UpgradeId, UpgradeDefinition> = UPGRADES.reduce(
  (acc, def) => {
    acc[def.id] = def;
    return acc;
  },
  {} as Record<UpgradeId, UpgradeDefinition>,
);

export type AchievementId =
  | 'first_clear'
  | 'digestion_10'
  | 'digestion_100'
  | 'digestion_1000'
  | 'digestion_10000'
  | 'buildings_50'
  | 'buildings_200'
  | 'first_prestige'
  | 'sale_10'
  | 'offline_return';

export interface AchievementDefinition {
  id: AchievementId;
  name: string;
  emoji: string;
  description: string;
}

/** 実績定義一覧（10種） */
export const ACHIEVEMENTS: readonly AchievementDefinition[] = [
  {
    id: 'first_clear',
    name: '初クリア',
    emoji: '🎉',
    description: '累計獲得 1 pt を達成する',
  },
  {
    id: 'digestion_10',
    name: '積みゲー10本消化',
    emoji: '📚',
    description: '累計獲得 10 pt を達成する',
  },
  {
    id: 'digestion_100',
    name: '積みゲー100本消化',
    emoji: '📦',
    description: '累計獲得 100 pt を達成する',
  },
  {
    id: 'digestion_1000',
    name: '積みゲー1,000本消化',
    emoji: '🏰',
    description: '累計獲得 1,000 pt を達成する',
  },
  {
    id: 'digestion_10000',
    name: '積みゲー10,000本消化',
    emoji: '🚀',
    description: '累計獲得 10,000 pt を達成する',
  },
  {
    id: 'buildings_50',
    name: '設備コレクター',
    emoji: '🔧',
    description: '設備を合計50台所有する',
  },
  {
    id: 'buildings_200',
    name: '消化工場長',
    emoji: '🏭',
    description: '設備を合計200台所有する',
  },
  {
    id: 'first_prestige',
    name: '新作ラッシュ',
    emoji: '🏅',
    description: '初めて転生を行う',
  },
  {
    id: 'sale_10',
    name: 'セールハンター',
    emoji: '🏷️',
    description: 'セールバッジを10回クリックする',
  },
  {
    id: 'offline_return',
    name: '留守番消化',
    emoji: '🌙',
    description: 'オフライン進行で復帰する',
  },
] as const;

export const ACHIEVEMENT_MAP: Record<AchievementId, AchievementDefinition> = ACHIEVEMENTS.reduce(
  (acc, def) => {
    acc[def.id] = def;
    return acc;
  },
  {} as Record<AchievementId, AchievementDefinition>,
);
