export type BuildingId = 'wiki' | 'shelf' | 'chair';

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

/** 設備定義一覧（フェーズ1: 3種） */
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
    baseCost: 1100,
    baseProduction: 8,
    flavor: '長時間プレイの土台',
  },
] as const;

export const BUILDING_MAP: Record<BuildingId, BuildingDefinition> = {
  wiki: BUILDINGS[0],
  shelf: BUILDINGS[1],
  chair: BUILDINGS[2],
};
