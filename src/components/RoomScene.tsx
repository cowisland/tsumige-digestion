import { useEffect, useRef, useState } from 'react';
import { BUILDINGS, type BuildingId } from '../game/data';
import { getStackHeight } from '../game/engine';
import {
  getCharacterPose,
  getParallelCloneCount,
  getShelfTierCount,
  getTimeOfDay,
  rollWeather,
  SKY_APPEARANCES,
  WEATHER_LABELS,
  type TimeOfDay,
  type WeatherType,
} from '../game/roomState';
import { useGame } from '../game/GameContext';
import { PixelSprite } from './PixelSprite';
import {
  AUTO_PLAYER_SPRITE,
  DUAL_MONITOR_DESK_SPRITE,
  GAMING_CHAIR_SPRITE,
  HAKU_CLONE_SPRITE,
  HAKU_FLOOR_SPRITE,
  HAKU_SIT_SPRITE,
  HAKU_TEA_SPRITE,
  HOLOGRAM_AI_SPRITE,
  TIME_CLOCK_SPRITE,
  WIKI_POSTER_SPRITE,
} from './sprites';
import styles from './RoomScene.module.css';

const STACK_COLORS = [
  '#38bdf8',
  '#f472b6',
  '#fbbf24',
  '#4ade80',
  '#a78bfa',
  '#fb7185',
  '#2dd4bf',
  '#f97316',
];

const RAIN_DROPS = [
  { x: 68, y: 12, delay: '0s' },
  { x: 74, y: 16, delay: '0.2s' },
  { x: 80, y: 11, delay: '0.45s' },
  { x: 86, y: 18, delay: '0.1s' },
  { x: 91, y: 13, delay: '0.35s' },
  { x: 71, y: 22, delay: '0.6s' },
  { x: 83, y: 24, delay: '0.25s' },
];

const SNOW_FLAKES = [
  { x: 69, y: 12, delay: '0s' },
  { x: 76, y: 15, delay: '0.6s' },
  { x: 83, y: 12, delay: '1.1s' },
  { x: 90, y: 17, delay: '0.3s' },
  { x: 73, y: 20, delay: '0.9s' },
  { x: 87, y: 22, delay: '1.4s' },
];

interface RoomSceneProps {
  isJumping: boolean;
}

export function RoomScene({ isJumping }: RoomSceneProps) {
  const { state } = useGame();
  const prevBuildingsRef = useRef(state.buildings);
  const [poppedIds, setPoppedIds] = useState<Partial<Record<BuildingId, boolean>>>({});

  const initialTime = getTimeOfDay(Date.now());
  const [timePhase, setTimePhase] = useState<TimeOfDay>(initialTime.phase);
  const [weather, setWeather] = useState<WeatherType>(() => rollWeather());
  const stepIndexRef = useRef(initialTime.stepIndex);

  // 時間帯（2分ごと）と天気抽選の監視
  useEffect(() => {
    const timerId = window.setInterval(() => {
      const current = getTimeOfDay(Date.now());
      if (current.stepIndex !== stepIndexRef.current) {
        stepIndexRef.current = current.stepIndex;
        setTimePhase(current.phase);
        setWeather(rollWeather());
      }
    }, 1000);

    return () => {
      window.clearInterval(timerId);
    };
  }, []);

  // 新たに0→1以上になった設備を検知してポップインアニメーションを付与
  useEffect(() => {
    const prev = prevBuildingsRef.current;
    const newlyBought: BuildingId[] = [];
    for (const def of BUILDINGS) {
      if ((prev[def.id] ?? 0) === 0 && (state.buildings[def.id] ?? 0) > 0) {
        newlyBought.push(def.id);
      }
    }
    prevBuildingsRef.current = state.buildings;

    if (newlyBought.length === 0) {
      return;
    }

    setPoppedIds((current) => {
      const next = { ...current };
      for (const id of newlyBought) {
        next[id] = true;
      }
      return next;
    });

    const timerId = window.setTimeout(() => {
      setPoppedIds((current) => {
        const next = { ...current };
        for (const id of newlyBought) {
          delete next[id];
        }
        return next;
      });
    }, 450);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [state.buildings]);

  const pose = getCharacterPose(state);
  const shelfTiers = getShelfTierCount(state.buildings.shelf);
  const cloneCount = getParallelCloneCount(state.buildings.parallel);
  const stackHeight = getStackHeight(state.runTotalPoints);
  const sky = SKY_APPEARANCES[timePhase];
  const weatherInfo = WEATHER_LABELS[weather];

  const hakuSprite =
    pose === 'tea'
      ? HAKU_TEA_SPRITE
      : pose === 'floor'
        ? HAKU_FLOOR_SPRITE
        : HAKU_SIT_SPRITE;

  const chairX = pose === 'desk' ? 24 : 34;
  const chairY = 44;

  const hakuPos =
    pose === 'desk'
      ? { x: 26, y: 45 }
      : pose === 'chair'
        ? { x: 36, y: 45 }
        : pose === 'tea'
          ? { x: 56, y: 55 }
          : { x: 48, y: 55 };

  return (
    <div className={styles.wrapper}>
      <div className={styles.envBadge} aria-label="時間帯と天気">
        <span>
          {sky.emoji} {sky.label}
        </span>
        <span>
          {weatherInfo.emoji} {weatherInfo.label}
        </span>
      </div>

      <svg
        viewBox="0 0 160 90"
        className={styles.svg}
        shapeRendering="crispEdges"
        role="img"
        aria-label="ハクの部屋"
      >
        <defs>
          <clipPath id="window-sky-clip">
            <rect x={65} y={11} width={30} height={24} />
          </clipPath>
        </defs>

        {/* 壁 */}
        <rect x={0} y={0} width={160} height={58} className={styles.wall} />
        <rect x={0} y={56} width={160} height={2} className={styles.wallTrim} />

        {/* 床 */}
        <rect x={0} y={58} width={160} height={32} className={styles.floor} />
        <rect x={0} y={66} width={160} height={1} className={styles.floorLine} />
        <rect x={0} y={76} width={160} height={1} className={styles.floorLine} />
        <rect x={0} y={85} width={160} height={1} className={styles.floorLine} />

        {/* 窓枠と窓の外の景色 */}
        <rect x={63} y={9} width={34} height={28} fill="#334155" />
        <g clipPath="url(#window-sky-clip)">
          <rect
            x={65}
            y={11}
            width={30}
            height={24}
            fill={sky.skyColor}
            className={styles.skyTransition}
          />
          {sky.showStars && (
            <g>
              <rect x={68} y={14} width={1} height={1} fill="#fde68a" />
              <rect x={75} y={13} width={1} height={1} fill="#e2e8f0" />
              <rect x={82} y={17} width={1} height={1} fill="#fde68a" />
              <rect x={91} y={14} width={1} height={1} fill="#e2e8f0" />
              <rect x={71} y={20} width={1} height={1} fill="#e2e8f0" />
            </g>
          )}
          <rect
            x={85}
            y={sky.celestialY}
            width={4}
            height={4}
            fill={sky.celestialColor}
            className={styles.skyTransition}
          />

          {/* 雨アニメーション＋窓ガラスの水滴 */}
          {weather === 'rain' && (
            <g>
              {RAIN_DROPS.map((drop, idx) => (
                <rect
                  key={idx}
                  x={drop.x}
                  y={drop.y}
                  width={1}
                  height={4}
                  fill="#bae6fd"
                  className={styles.rainDrop}
                  style={{ animationDelay: drop.delay }}
                />
              ))}
              <rect x={67} y={18} width={1} height={2} fill="#e0f2fe" opacity={0.65} />
              <rect x={76} y={27} width={1} height={2} fill="#e0f2fe" opacity={0.65} />
              <rect x={89} y={24} width={1} height={2} fill="#e0f2fe" opacity={0.65} />
            </g>
          )}

          {/* 雪アニメーション */}
          {weather === 'snow' && (
            <g>
              {SNOW_FLAKES.map((flake, idx) => (
                <rect
                  key={idx}
                  x={flake.x}
                  y={flake.y}
                  width={2}
                  height={2}
                  fill="#f8fafc"
                  className={styles.snowFlake}
                  style={{ animationDelay: flake.delay }}
                />
              ))}
            </g>
          )}
        </g>
        {/* 窓の桟 */}
        <rect x={79} y={11} width={2} height={24} fill="#334155" />
        <rect x={65} y={22} width={30} height={2} fill="#334155" />

        {/* 攻略Wiki: ポスターと攻略本 */}
        {state.buildings.wiki > 0 && (
          <g className={poppedIds.wiki ? styles.popIn : undefined}>
            <PixelSprite sprite={WIKI_POSTER_SPRITE} x={8} y={12} />
            <rect x={6} y={48} width={12} height={10} fill="#78350f" />
            <rect x={7} y={49} width={3} height={8} fill="#ef4444" />
            <rect x={10} y={50} width={3} height={7} fill="#38bdf8" />
            <rect x={13} y={49} width={4} height={8} fill="#4ade80" />
          </g>
        )}

        {/* 時間拡張ルーム: 時計とポータルの光 */}
        {state.buildings.time_room > 0 && (
          <g className={poppedIds.time_room ? styles.popIn : undefined}>
            <circle cx={48} cy={17} r={9} fill="rgba(167, 139, 250, 0.22)" />
            <PixelSprite sprite={TIME_CLOCK_SPRITE} x={42} y={11} />
            <g className={styles.clockHand}>
              <rect x={48} y={13} width={1} height={4} fill="#ef4444" />
            </g>
          </g>
        )}

        {/* 積みゲー専用棚（所持数で1〜4段） */}
        {shelfTiers > 0 && (
          <g className={poppedIds.shelf ? styles.popIn : undefined}>
            <rect
              x={106}
              y={56 - shelfTiers * 8 - 2}
              width={24}
              height={shelfTiers * 8 + 4}
              fill="#78350f"
            />
            <rect
              x={108}
              y={56 - shelfTiers * 8}
              width={20}
              height={shelfTiers * 8}
              fill="#451a03"
            />
            {Array.from({ length: shelfTiers }).map((_, tierIdx) => {
              const shelfY = 56 - (tierIdx + 1) * 8;
              return (
                <g key={tierIdx}>
                  <rect x={108} y={shelfY + 6} width={20} height={2} fill="#92400e" />
                  <rect x={109} y={shelfY + 1} width={3} height={5} fill="#38bdf8" />
                  <rect x={112} y={shelfY + 2} width={3} height={4} fill="#f472b6" />
                  <rect x={115} y={shelfY + 1} width={3} height={5} fill="#fbbf24" />
                  <rect x={119} y={shelfY + 2} width={3} height={4} fill="#4ade80" />
                  <rect x={123} y={shelfY + 1} width={4} height={5} fill="#a78bfa" />
                </g>
              );
            })}
          </g>
        )}

        {/* セカンドモニター: デスク＋光るモニター2台 */}
        {state.buildings.monitor > 0 && (
          <g className={poppedIds.monitor ? styles.popIn : undefined}>
            <PixelSprite sprite={DUAL_MONITOR_DESK_SPRITE} x={18} y={40} />
            <rect x={20} y={42} width={10} height={3} className={styles.screenGlow} />
            <rect x={35} y={42} width={10} height={3} className={styles.screenGlow} />
          </g>
        )}

        {/* ゲーミングチェア */}
        {state.buildings.chair > 0 && (
          <g className={poppedIds.chair ? styles.popIn : undefined}>
            <PixelSprite sprite={GAMING_CHAIR_SPRITE} x={chairX} y={chairY} />
          </g>
        )}

        {/* 積みゲー消化AI: 浮かぶホログラムAI */}
        {state.buildings.ai > 0 && (
          <g className={`${styles.aiFloat} ${poppedIds.ai ? styles.popIn : ''}`}>
            <PixelSprite sprite={HOLOGRAM_AI_SPRITE} x={98} y={14} opacity={0.92} />
          </g>
        )}

        {/* 並行世界プレイヤー: キャラの分身（最大3体） */}
        {cloneCount > 0 && (
          <g className={poppedIds.parallel ? styles.popIn : undefined}>
            {Array.from({ length: cloneCount }).map((_, idx) => (
              <g key={idx} className={styles.cloneIdle}>
                <PixelSprite
                  sprite={HAKU_CLONE_SPRITE}
                  x={108 + idx * 11}
                  y={58}
                  opacity={0.85}
                />
              </g>
            ))}
          </g>
        )}

        {/* 自動プレイ装置: ロボットアーム＋コントローラー */}
        {state.buildings.auto_player > 0 && (
          <g className={poppedIds.auto_player ? styles.popIn : undefined}>
            <PixelSprite sprite={AUTO_PLAYER_SPRITE} x={74} y={50} />
            <rect x={84} y={54} width={2} height={4} className={styles.armMove} />
          </g>
        )}

        {/* 積みゲーの山（部屋の右隅） */}
        {stackHeight > 0 && (
          <g aria-label={`積みゲーの山 ${stackHeight}段`}>
            {Array.from({ length: stackHeight }).map((_, idx) => {
              const w = Math.max(6, 16 - Math.floor(idx / 3));
              const x = 142 + Math.floor((16 - w) / 2);
              const y = 76 - (idx + 1) * 2;
              return (
                <rect
                  key={idx}
                  x={x}
                  y={y}
                  width={w}
                  height={2}
                  fill={STACK_COLORS[idx % STACK_COLORS.length]}
                />
              );
            })}
          </g>
        )}

        {/* 主人公ハク */}
        <g className={isJumping ? styles.hakuJump : styles.hakuIdle}>
          <PixelSprite sprite={hakuSprite} x={hakuPos.x} y={hakuPos.y} />
        </g>

        {/* 時間帯による部屋全体の明るさフェード */}
        <rect
          x={0}
          y={0}
          width={160}
          height={90}
          fill={sky.roomOverlay}
          pointerEvents="none"
          className={styles.roomOverlayTransition}
        />
      </svg>
    </div>
  );
}
