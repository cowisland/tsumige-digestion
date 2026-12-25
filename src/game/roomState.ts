import type { GameState } from './engine';

export type CharacterPose = 'floor' | 'chair' | 'desk' | 'tea';

/** 所有設備から主人公ハクの姿勢を決定する */
export function getCharacterPose(state: GameState): CharacterPose {
  if (
    state.buildings.auto_player > 0 ||
    state.buildings.ai > 0 ||
    state.buildings.time_room > 0 ||
    state.buildings.parallel > 0
  ) {
    return 'tea';
  }
  if (state.buildings.monitor > 0) {
    return 'desk';
  }
  if (state.buildings.chair > 0) {
    return 'chair';
  }
  return 'floor';
}

/** 積みゲー専用棚の段数（未所持=0, 最大4段）を返す */
export function getShelfTierCount(owned: number): number {
  if (owned <= 0) return 0;
  if (owned < 5) return 1;
  if (owned < 15) return 2;
  if (owned < 30) return 3;
  return 4;
}

/** 並行世界プレイヤーの分身数（未所持=0, 最大3体）を返す */
export function getParallelCloneCount(owned: number): number {
  if (owned <= 0) return 0;
  if (owned < 5) return 1;
  if (owned < 15) return 2;
  return 3;
}
