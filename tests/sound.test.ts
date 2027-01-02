import { describe, expect, it } from 'vitest';
import {
  getDefaultSoundSettings,
  loadSoundSettings,
  saveSoundSettings,
  SOUND_SETTINGS_KEY,
  soundManager,
} from '../src/game/sound';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('サウンド設定の保存と復元', () => {
  it('初期値はBGM・SEともオン', () => {
    const storage = createMemoryStorage();
    expect(loadSoundSettings(storage)).toEqual(getDefaultSoundSettings());
    expect(loadSoundSettings(storage)).toEqual({ bgmEnabled: true, seEnabled: true });
  });

  it('ミュート設定を保存・復元でき、不正な値はデフォルトにフォールバックする', () => {
    const storage = createMemoryStorage();
    saveSoundSettings({ bgmEnabled: false, seEnabled: true }, storage);
    expect(loadSoundSettings(storage)).toEqual({ bgmEnabled: false, seEnabled: true });

    storage.setItem(SOUND_SETTINGS_KEY, '{broken json');
    expect(loadSoundSettings(storage)).toEqual({ bgmEnabled: true, seEnabled: true });
  });
});

describe('AudioContext 未定義環境での安全ガード', () => {
  it('効果音・BGM操作を呼んでもエラーにならない', () => {
    expect(() => {
      soundManager.unlockFromUserGesture({ bgmEnabled: true, seEnabled: true });
      soundManager.playClick();
      soundManager.playPurchase();
      soundManager.playSale();
      soundManager.playAchievement();
      soundManager.playPrestige();
      soundManager.handleVisibilityChange(true);
      soundManager.handleVisibilityChange(false);
    }).not.toThrow();
  });
});
