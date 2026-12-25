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

/** トロフィー1個あたりの消化速度ボーナス（+2%） */
export const TROPHY_BONUS_PER_UNIT = 0.02;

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
  | 'shelf_tidy'
  | 'chair_cushion'
  | 'click_mash'
  | 'finger_cot'
  | 'easy_mode'
  | 'digestion_declare'
  | 'sale_mute';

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

/** 購入式アップグレード一覧（8種） */
export const UPGRADES: readonly UpgradeDefinition[] = [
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
    id: 'easy_mode',
    name: '難易度イージー解禁',
    emoji: '🌟',
    cost: 50_000,
    conditionText: '累計獲得 100,000 pt',
    effectText: '全体の消化速度 +10%',
    condition: { type: 'totalPoints', amount: 100_000 },
    effect: { type: 'globalBonus', bonus: 0.1 },
  },
  {
    id: 'digestion_declare',
    name: '積みゲー消化宣言',
    emoji: '📢',
    cost: 500_000,
    conditionText: '累計獲得 1,000,000 pt',
    effectText: '全体の消化速度 +15%',
    condition: { type: 'totalPoints', amount: 1_000_000 },
    effect: { type: 'globalBonus', bonus: 0.15 },
  },
  {
    id: 'sale_mute',
    name: 'セール通知オフ',
    emoji: '🔕',
    cost: 5_000_000,
    conditionText: '累計獲得 10,000,000 pt',
    effectText: '全体の消化速度 +20%',
    condition: { type: 'totalPoints', amount: 10_000_000 },
    effect: { type: 'globalBonus', bonus: 0.2 },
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
    emoji: '🏆',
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
