export const SOUND_SETTINGS_KEY = 'tsumige-digestion-sound-settings';
const DEFAULT_BGM_VOLUME = 0.25;
const MAX_ACTIVE_VOICES = 6;

export interface SoundSettings {
  bgmEnabled: boolean;
  seEnabled: boolean;
}

export function getDefaultSoundSettings(): SoundSettings {
  return {
    bgmEnabled: true,
    seEnabled: true,
  };
}

/** localStorage からサウンド設定を読み込む */
export function loadSoundSettings(
  storage: Pick<Storage, 'getItem'> | undefined =
    typeof window !== 'undefined' ? window.localStorage : undefined,
): SoundSettings {
  if (!storage) {
    return getDefaultSoundSettings();
  }

  try {
    const raw = storage.getItem(SOUND_SETTINGS_KEY);
    if (!raw) {
      return getDefaultSoundSettings();
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return getDefaultSoundSettings();
    }
    const record = parsed as Record<string, unknown>;
    return {
      bgmEnabled: typeof record.bgmEnabled === 'boolean' ? record.bgmEnabled : true,
      seEnabled: typeof record.seEnabled === 'boolean' ? record.seEnabled : true,
    };
  } catch {
    return getDefaultSoundSettings();
  }
}

/** localStorage にサウンド設定を保存する */
export function saveSoundSettings(
  settings: SoundSettings,
  storage: Pick<Storage, 'setItem'> | undefined =
    typeof window !== 'undefined' ? window.localStorage : undefined,
): void {
  if (!storage) {
    return;
  }

  try {
    storage.setItem(SOUND_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ストレージアクセス不可時は無視
  }
}

class SoundManager {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private bgmBuffer: AudioBuffer | null = null;
  private bgmSource: AudioBufferSourceNode | null = null;
  private bgmLoading = false;
  private bgmStartedOnce = false;
  private bgmEnabled = true;
  private seEnabled = true;
  private activeVoices = 0;

  private getAudioContextCtor(): typeof AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }
    const win = window as unknown as {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    return win.AudioContext ?? win.webkitAudioContext ?? null;
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    const Ctor = this.getAudioContextCtor();
    if (!Ctor) {
      return null;
    }

    try {
      const ctx = new Ctor();
      const gain = ctx.createGain();
      gain.gain.value = this.bgmEnabled ? DEFAULT_BGM_VOLUME : 0;
      gain.connect(ctx.destination);
      this.ctx = ctx;
      this.bgmGain = gain;
      return ctx;
    } catch {
      return null;
    }
  }

  public syncSettings(settings: SoundSettings): void {
    this.bgmEnabled = settings.bgmEnabled;
    this.seEnabled = settings.seEnabled;

    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(
        this.bgmEnabled ? DEFAULT_BGM_VOLUME : 0,
        this.ctx.currentTime,
        0.03,
      );
    }

    if (this.bgmEnabled && this.bgmStartedOnce && !this.bgmSource && !this.bgmLoading) {
      void this.startBgmLoop();
    }
  }

  public unlockFromUserGesture(settings: SoundSettings): void {
    this.syncSettings(settings);
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }

    this.bgmStartedOnce = true;
    if (this.bgmEnabled && !this.bgmSource && !this.bgmLoading) {
      void this.startBgmLoop();
    }
  }

  public handleVisibilityChange(hidden: boolean): void {
    if (!this.ctx) {
      return;
    }

    if (hidden) {
      if (this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      }
    } else if (this.bgmEnabled && this.bgmStartedOnce) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
    }
  }

  private async startBgmLoop(): Promise<void> {
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmGain || this.bgmLoading || this.bgmSource) {
      return;
    }

    this.bgmLoading = true;
    try {
      if (!this.bgmBuffer) {
        const baseUrl = import.meta.env.BASE_URL ?? '/';
        const response = await fetch(`${baseUrl}bgm.mp3`);
        if (!response.ok) {
          return;
        }
        const arrayBuffer = await response.arrayBuffer();
        this.bgmBuffer = await ctx.decodeAudioData(arrayBuffer);
      }

      if (!this.bgmEnabled || this.bgmSource) {
        return;
      }

      const source = ctx.createBufferSource();
      source.buffer = this.bgmBuffer;
      source.loop = true;
      source.connect(this.bgmGain);
      source.onended = () => {
        if (this.bgmSource === source) {
          this.bgmSource = null;
        }
      };
      source.start(0);
      this.bgmSource = source;
    } catch {
      // デコード失敗やネットワーク不可時はサイレントにフォールバック
    } finally {
      this.bgmLoading = false;
    }
  }

  private playTone(
    freq: number,
    durationSec: number,
    options: {
      type?: OscillatorType;
      volume?: number;
      delaySec?: number;
      slideToFreq?: number;
    } = {},
  ): void {
    if (!this.seEnabled || this.activeVoices >= MAX_ACTIVE_VOICES) {
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }

    try {
      const now = ctx.currentTime + (options.delaySec ?? 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = options.type ?? 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      if (options.slideToFreq) {
        osc.frequency.exponentialRampToValueAtTime(options.slideToFreq, now + durationSec);
      }

      const vol = options.volume ?? 0.12;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);

      this.activeVoices += 1;
      osc.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
      };

      osc.start(now);
      osc.stop(now + durationSec + 0.01);
    } catch {
      // 再生エラー時は無視
    }
  }

  /** クリック音: 短く軽快なポップ音（ピッチわずかにランダム変化） */
  public playClick(): void {
    if (!this.seEnabled) return;
    const baseFreq = 520 + Math.random() * 120;
    this.playTone(baseFreq, 0.055, {
      type: 'triangle',
      volume: 0.1,
      slideToFreq: baseFreq * 1.35,
    });
  }

  /** 設備・アップグレード購入音: コイン獲得風の2音アルペジオ */
  public playPurchase(): void {
    if (!this.seEnabled) return;
    this.playTone(659.25, 0.08, { type: 'square', volume: 0.07, delaySec: 0 });
    this.playTone(987.77, 0.14, { type: 'square', volume: 0.08, delaySec: 0.065 });
  }

  /** 限定セール出現／獲得音: キラキラした上昇音 */
  public playSale(): void {
    if (!this.seEnabled) return;
    const notes = [783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.12, {
        type: 'sine',
        volume: 0.1,
        delaySec: idx * 0.055,
      });
    });
  }

  /** 実績解除音: 達成感のある短いジングル */
  public playAchievement(): void {
    if (!this.seEnabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playTone(freq, idx === notes.length - 1 ? 0.24 : 0.1, {
        type: 'triangle',
        volume: 0.11,
        delaySec: idx * 0.075,
      });
    });
  }

  /** 転生（新作ラッシュ）音: 華やかなファンファーレ風和音・上昇アルペジオ */
  public playPrestige(): void {
    if (!this.seEnabled) return;
    const arp = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    arp.forEach((freq, idx) => {
      this.playTone(freq, 0.28, {
        type: 'triangle',
        volume: 0.11,
        delaySec: idx * 0.07,
      });
    });
    this.playTone(523.25, 0.45, { type: 'sine', volume: 0.08, delaySec: 0.28 });
    this.playTone(783.99, 0.45, { type: 'sine', volume: 0.08, delaySec: 0.28 });
  }
}

export const soundManager = new SoundManager();
