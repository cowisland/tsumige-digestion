import { useEffect, useRef, useState } from 'react';
import { BUILDINGS, type BuildingId } from '../game/data';
import { getStackHeight } from '../game/engine';
import {
  getCharacterPose,
  getParallelCloneCount,
  getShelfTierCount,
  getTimeOfDay,
  pickWalkSpot,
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
  BASE_MONITOR_DESK_SPRITE,
  GAMING_CHAIR_SPRITE,
  HAKU_CLONE_SPRITE,
  HAKU_FLOOR_SPRITE,
  HAKU_SIT_SPRITE,
  HAKU_TAIL_SPRITE,
  HAKU_TEA_SPRITE,
  HAKU_WALK_1_SPRITE,
  HAKU_WALK_2_SPRITE,
  HOLOGRAM_AI_SPRITE,
  SECOND_MONITOR_SPRITE,
  TIME_CLOCK_SPRITE,
  WIKI_POSTER_SPRITE,
} from './sprites';
import styles from './RoomScene.module.css';

const STACK_COLORS = [
  '#ef4444',
  '#38bdf8',
  '#fbbf24',
  '#4ade80',
  '#f472b6',
  '#a78bfa',
  '#fb923c',
  '#2dd4bf',
  '#60a5fa',
  '#facc15',
  '#c084fc',
  '#f87171',
];

const RAIN_DROPS = [
  { x: 118, y: 18, delay: '0s' },
  { x: 128, y: 26, delay: '0.2s' },
  { x: 138, y: 16, delay: '0.45s' },
  { x: 148, y: 30, delay: '0.1s' },
  { x: 158, y: 20, delay: '0.35s' },
  { x: 164, y: 24, delay: '0.5s' },
  { x: 124, y: 38, delay: '0.6s' },
  { x: 152, y: 40, delay: '0.25s' },
];

const SNOW_FLAKES = [
  { x: 120, y: 18, delay: '0s' },
  { x: 130, y: 24, delay: '0.6s' },
  { x: 142, y: 18, delay: '1.1s' },
  { x: 152, y: 28, delay: '0.3s' },
  { x: 162, y: 22, delay: '0.8s' },
  { x: 126, y: 36, delay: '0.9s' },
  { x: 156, y: 38, delay: '1.4s' },
];

const DUST_PARTICLES = [
  { x: 108, y: 54, delay: '0s', size: 2 },
  { x: 124, y: 72, delay: '1.2s', size: 1.5 },
  { x: 136, y: 48, delay: '2.1s', size: 2 },
  { x: 148, y: 82, delay: '0.7s', size: 1.5 },
  { x: 100, y: 92, delay: '1.8s', size: 2 },
  { x: 132, y: 102, delay: '2.8s', size: 1.5 },
  { x: 160, y: 76, delay: '0.4s', size: 2 },
  { x: 118, y: 86, delay: '3.2s', size: 1.5 },
];

type WalkPhase = 'sitting' | 'to_spot' | 'at_spot' | 'returning';

interface RoomSceneProps {
  isJumping: boolean;
}

export function RoomScene({ isJumping }: RoomSceneProps) {
  const { state, hakuSpeech } = useGame();
  const prevBuildingsRef = useRef(state.buildings);
  const [poppedIds, setPoppedIds] = useState<Partial<Record<BuildingId, boolean>>>({});
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  const initialTime = getTimeOfDay(Date.now());
  const [timePhase, setTimePhase] = useState<TimeOfDay>(initialTime.phase);
  const [weather, setWeather] = useState<WeatherType>(() => rollWeather());
  const stepIndexRef = useRef(initialTime.stepIndex);

  const pose = getCharacterPose(state);
  const homePos =
    pose === 'tea'
      ? { x: 138, y: 92 }
      : state.buildings.chair > 0
        ? { x: 38, y: 86 }
        : { x: 38, y: 94 };

  const [walkState, setWalkState] = useState<{
    phase: WalkPhase;
    x: number;
    y: number;
    facingLeft: boolean;
    frame: 0 | 1;
    targetX: number;
    targetY: number;
    nextTransitionAt: number;
  }>(() => ({
    phase: 'sitting',
    x: homePos.x,
    y: homePos.y,
    facingLeft: false,
    frame: 0,
    targetX: homePos.x,
    targetY: homePos.y,
    nextTransitionAt: Date.now() + 3500,
  }));

  const homePosRef = useRef(homePos);
  homePosRef.current = homePos;

  // prefers-reduced-motion 監視
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // 散歩AI＋歩行アニメーション（140msステップで確実に約8〜10秒ごとに散歩）
  useEffect(() => {
    if (reducedMotion) {
      setWalkState((prev) => ({
        ...prev,
        phase: 'sitting',
        x: homePosRef.current.x,
        y: homePosRef.current.y,
        facingLeft: false,
      }));
      return;
    }

    const timerId = window.setInterval(() => {
      const now = Date.now();
      const home = homePosRef.current;

      setWalkState((prev) => {
        if (prev.phase === 'sitting') {
          if (now < prev.nextTransitionAt) {
            if (prev.x !== home.x || prev.y !== home.y) {
              return { ...prev, x: home.x, y: home.y };
            }
            return prev;
          }
          const spot = pickWalkSpot();
          return {
            ...prev,
            phase: 'to_spot',
            targetX: spot.x,
            targetY: spot.y,
            facingLeft: spot.x < prev.x,
            frame: 0,
          };
        }

        if (prev.phase === 'to_spot' || prev.phase === 'returning') {
          const tx = prev.phase === 'returning' ? home.x : prev.targetX;
          const ty = prev.phase === 'returning' ? home.y : prev.targetY;
          const dx = tx - prev.x;
          const dy = ty - prev.y;
          const dist = Math.hypot(dx, dy);
          const stepSpeed = 4.8;

          if (dist <= stepSpeed) {
            if (prev.phase === 'to_spot') {
              return {
                ...prev,
                phase: 'at_spot',
                x: tx,
                y: ty,
                nextTransitionAt: now + 2400,
              };
            }
            return {
              ...prev,
              phase: 'sitting',
              x: home.x,
              y: home.y,
              facingLeft: false,
              nextTransitionAt: now + 8000,
            };
          }

          const nx = prev.x + (dx / dist) * stepSpeed;
          const ny = prev.y + (dy / dist) * stepSpeed;
          return {
            ...prev,
            x: nx,
            y: ny,
            facingLeft: dx < -0.2,
            frame: prev.frame === 0 ? 1 : 0,
          };
        }

        if (now >= prev.nextTransitionAt) {
          return {
            ...prev,
            phase: 'returning',
            facingLeft: home.x < prev.x,
            frame: 0,
          };
        }
        return prev;
      });
    }, 140);

    return () => {
      window.clearInterval(timerId);
    };
  }, [reducedMotion]);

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

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setParallax({ x: nx, y: ny });
  };

  const handlePointerLeave = () => {
    setParallax({ x: 0, y: 0 });
  };

  const shelfTiers = getShelfTierCount(state.buildings.shelf);
  const cloneCount = getParallelCloneCount(state.buildings.parallel);
  const stackHeight = getStackHeight(state.runTotalPoints);
  const monitorCount = state.buildings.monitor;
  const sky = SKY_APPEARANCES[timePhase];
  const weatherInfo = WEATHER_LABELS[weather];

  const isWalking = walkState.phase === 'to_spot' || walkState.phase === 'returning';
  const isAtSpot = walkState.phase === 'at_spot';
  const isLampOn = timePhase === 'evening' || timePhase === 'night';

  const hakuSprite = isWalking
    ? walkState.frame === 0
      ? HAKU_WALK_1_SPRITE
      : HAKU_WALK_2_SPRITE
    : isAtSpot
      ? HAKU_WALK_1_SPRITE
      : pose === 'tea'
        ? HAKU_TEA_SPRITE
        : state.buildings.chair > 0
          ? HAKU_SIT_SPRITE
          : HAKU_FLOOR_SPRITE;

  const hakuX = walkState.phase === 'sitting' ? homePos.x : walkState.x;
  const hakuY = walkState.phase === 'sitting' ? homePos.y : walkState.y;

  const windowSkyColor =
    weather === 'rain'
      ? timePhase === 'night'
        ? '#172554'
        : timePhase === 'evening'
          ? '#7c6576'
          : '#7b93ad'
      : weather === 'snow'
        ? timePhase === 'night'
          ? '#1e293b'
          : '#cbd5e1'
        : sky.skyColor;

  const showCelestial = weather === 'sunny' || timePhase === 'night';
  const showSunBeam = weather === 'sunny';

  const beamColor =
    timePhase === 'evening'
      ? '#fdba74'
      : timePhase === 'night'
        ? '#93c5fd'
        : '#fef08a';

  const beamOpacity = timePhase === 'night' ? 0.14 : 0.22;

  return (
    <div
      className={styles.wrapper}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div className={styles.envBadge} aria-label="時間帯と天気">
        <span>
          {sky.emoji} {sky.label}
        </span>
        <span>
          {weatherInfo.emoji} {weatherInfo.label}
        </span>
      </div>

      {hakuSpeech && (
        <div
          key={hakuSpeech.key}
          className={styles.speechBubble}
          style={{
            left: `clamp(18%, ${((hakuX + 16) / 280) * 100}%, 82%)`,
            top: `max(8%, ${((hakuY - 6) / 158) * 100}%)`,
          }}
          role="status"
          aria-live="polite"
        >
          {hakuSpeech.text}
        </div>
      )}

      <svg
        viewBox="0 0 280 158"
        className={styles.svg}
        shapeRendering="crispEdges"
        role="img"
        aria-label="ハクの部屋"
      >
        <defs>
          <clipPath id="window-sky-clip">
            <rect x={112} y={16} width={56} height={42} />
          </clipPath>
          {/* 静的ノイズ質感フィルタ（壁・床の自然なザラつき） */}
          <filter
            id="room-noise"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            primitiveUnits="userSpaceOnUse"
            filterRes="160"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.75"
              numOctaves="2"
              stitchTiles="stitch"
              result="noise"
            />
            <feColorMatrix
              type="matrix"
              values="0.2 0 0 0 0  0 0.2 0 0 0  0 0 0.2 0 0  0 0 0 0.12 0"
              in="noise"
              result="softNoise"
            />
          </filter>
          {/* 多段ぼかしSVGブルーム風フィルタ */}
          <filter id="hd-bloom" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1.4" in="SourceGraphic" result="blur1" />
            <feGaussianBlur stdDeviation="3.4" in="SourceGraphic" result="blur2" />
            <feMerge>
              <feMergeNode in="blur2" />
              <feMergeNode in="blur1" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          {/* 光の筋の縁をぼかすフィルタ */}
          <filter id="beam-blur" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.5" />
          </filter>
          <filter id="hd-soft-blur" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="0.4" />
          </filter>
          <linearGradient id="sun-beam-grad" x1="0.5" y1="0" x2="0.3" y2="1">
            <stop offset="0%" stopColor={beamColor} stopOpacity={beamOpacity} />
            <stop offset="100%" stopColor={beamColor} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="floor-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4f3b31" />
            <stop offset="100%" stopColor="#2e211b" />
          </linearGradient>
          <radialGradient id="vignette-grad" cx="50%" cy="50%" r="72%">
            <stop offset="62%" stopColor="#000000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.24" />
          </radialGradient>
        </defs>

        {/* === 背景レイヤー（壁・床・ノイズ質感・窓・ポスター・時計） === */}
        <g
          className={styles.bgLayer}
          style={{
            transform: `translate(${parallax.x * 2}px, ${parallax.y * 1}px)`,
          }}
        >
          {/* 壁と巾木 */}
          <rect x={-6} y={-4} width={292} height={106} className={styles.wall} />
          <rect x={-6} y={98} width={292} height={4} className={styles.wallTrim} />

          {/* 床（壁と明確に区別する木目調＋板目段差＋パース板目線） */}
          <rect x={-6} y={102} width={292} height={60} fill="url(#floor-grad)" />
          {/* 薄い色差の床板段差 */}
          <rect x={-6} y={102} width={292} height={11} fill="rgba(255,255,255,0.04)" />
          <rect x={-6} y={113} width={292} height={13} fill="rgba(0,0,0,0.08)" />
          <rect x={-6} y={126} width={292} height={15} fill="rgba(255,255,255,0.03)" />
          <rect x={-6} y={141} width={292} height={18} fill="rgba(0,0,0,0.10)" />
          {/* 奥行き方向に収束するパース線 */}
          <line x1={70} y1={102} x2={-18} y2={158} stroke="rgba(0,0,0,0.22)" strokeWidth={1} />
          <line x1={115} y1={102} x2={58} y2={158} stroke="rgba(0,0,0,0.22)" strokeWidth={1} />
          <line x1={165} y1={102} x2={222} y2={158} stroke="rgba(0,0,0,0.22)" strokeWidth={1} />
          <line x1={210} y1={102} x2={298} y2={158} stroke="rgba(0,0,0,0.22)" strokeWidth={1} />

          {/* 静的ノイズオーバーレイ（壁・床の質感） */}
          {!reducedMotion && (
            <rect
              x={-6}
              y={-4}
              width={292}
              height={166}
              fill="#ffffff"
              filter="url(#room-noise)"
              pointerEvents="none"
            />
          )}

          {/* 窓枠と窓の外の景色 */}
          <rect x={108} y={12} width={64} height={50} fill="#334155" />
          <g clipPath="url(#window-sky-clip)">
            <rect
              x={112}
              y={16}
              width={56}
              height={42}
              fill={windowSkyColor}
              className={styles.skyTransition}
            />
            {sky.showStars && weather === 'sunny' && (
              <g>
                <rect x={118} y={22} width={2} height={2} fill="#fde68a" />
                <rect x={132} y={20} width={2} height={2} fill="#e2e8f0" />
                <rect x={144} y={28} width={2} height={2} fill="#fde68a" />
                <rect x={160} y={22} width={2} height={2} fill="#e2e8f0" />
                <rect x={124} y={34} width={2} height={2} fill="#e2e8f0" />
              </g>
            )}
            {/* 太陽・月は丸く描画 */}
            {showCelestial && (
              <circle
                cx={154}
                cy={sky.celestialY + 8}
                r={5}
                fill={sky.celestialColor}
                filter={reducedMotion ? undefined : 'url(#hd-bloom)'}
                className={styles.skyTransition}
              />
            )}

            {/* 雨アニメーション＋窓ガラスの水滴 */}
            {weather === 'rain' && (
              <g>
                {RAIN_DROPS.map((drop, idx) => (
                  <rect
                    key={idx}
                    x={drop.x}
                    y={drop.y}
                    width={1.5}
                    height={7}
                    fill="#bae6fd"
                    className={styles.rainDrop}
                    style={{ animationDelay: drop.delay }}
                  />
                ))}
                <rect x={116} y={30} width={2} height={3} fill="#e0f2fe" opacity={0.65} />
                <rect x={134} y={46} width={2} height={3} fill="#e0f2fe" opacity={0.65} />
                <rect x={158} y={40} width={2} height={3} fill="#e0f2fe" opacity={0.65} />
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
                    width={2.5}
                    height={2.5}
                    fill="#f8fafc"
                    className={styles.snowFlake}
                    style={{ animationDelay: flake.delay }}
                  />
                ))}
              </g>
            )}
          </g>
          {/* 窓の桟 */}
          <rect x={138} y={16} width={4} height={42} fill="#334155" />
          <rect x={112} y={35} width={56} height={4} fill="#334155" />

          {/* 攻略Wiki: 壁ポスター */}
          {state.buildings.wiki > 0 && (
            <g className={poppedIds.wiki ? styles.popIn : undefined}>
              <PixelSprite sprite={WIKI_POSTER_SPRITE} x={10} y={18} />
            </g>
          )}

          {/* 時間拡張ルーム: 時計とポータルの光 */}
          {state.buildings.time_room > 0 && (
            <g className={poppedIds.time_room ? styles.popIn : undefined}>
              <circle
                cx={84}
                cy={27}
                r={16}
                fill="rgba(167, 139, 250, 0.25)"
                filter={reducedMotion ? undefined : 'url(#hd-bloom)'}
              />
              <PixelSprite sprite={TIME_CLOCK_SPRITE} x={73} y={16} />
              <g className={styles.clockHand}>
                <rect x={83} y={20} width={2} height={7} fill="#ef4444" />
              </g>
            </g>
          )}
        </g>

        {/* === 中景レイヤー（家具・設備・キャラクター・積みゲーの山） === */}
        <g
          className={styles.parallaxLayer}
          style={{
            transform: `translate(${parallax.x * 0.6}px, ${parallax.y * 0.4}px)`,
          }}
        >
          {/* 攻略Wiki: 床に接地した独立攻略本棚 */}
          {state.buildings.wiki > 0 && (
            <g className={poppedIds.wiki ? styles.popIn : undefined}>
              <ellipse cx={16} cy={112} rx={11} ry={2.5} fill="rgba(0,0,0,0.48)" />
              <rect x={6} y={86} width={20} height={26} fill="#78350f" />
              <rect x={8} y={88} width={16} height={22} fill="#451a03" />
              <rect x={9} y={90} width={4} height={8} fill="#ef4444" />
              <rect x={14} y={91} width={4} height={7} fill="#38bdf8" />
              <rect x={19} y={90} width={4} height={8} fill="#4ade80" />
              <rect x={8} y={98} width={16} height={2} fill="#92400e" />
              <rect x={10} y={101} width={5} height={7} fill="#fbbf24" />
              <rect x={16} y={102} width={6} height={6} fill="#f472b6" />
            </g>
          )}

          {/* 積みゲー専用棚（所持数で1〜4段、床に接地） */}
          {shelfTiers > 0 && (
            <g className={poppedIds.shelf ? styles.popIn : undefined}>
              <ellipse cx={194} cy={110} rx={24} ry={4} fill="rgba(0,0,0,0.4)" />
              <rect
                x={170}
                y={108 - shelfTiers * 16 - 4}
                width={48}
                height={shelfTiers * 16 + 6}
                fill="#78350f"
              />
              <rect
                x={174}
                y={108 - shelfTiers * 16}
                width={40}
                height={shelfTiers * 16}
                fill="#451a03"
              />
              {Array.from({ length: shelfTiers }).map((_, tierIdx) => {
                const shelfY = 108 - (tierIdx + 1) * 16;
                return (
                  <g key={tierIdx}>
                    <rect x={174} y={shelfY + 12} width={40} height={4} fill="#92400e" />
                    <rect x={176} y={shelfY + 2} width={6} height={10} fill="#38bdf8" />
                    <rect x={183} y={shelfY + 4} width={6} height={8} fill="#f472b6" />
                    <rect x={190} y={shelfY + 2} width={6} height={10} fill="#fbbf24" />
                    <rect x={197} y={shelfY + 4} width={6} height={8} fill="#4ade80" />
                    <rect x={204} y={shelfY + 2} width={8} height={10} fill="#a78bfa" />
                  </g>
                );
              })}
            </g>
          )}

          {/* 初期デスク＋1枚目モニター（床まで接地＋脚元直下の影） */}
          <g>
            <ellipse cx={28} cy={117} rx={5} ry={2} fill="rgba(0,0,0,0.5)" />
            <ellipse cx={82} cy={117} rx={5} ry={2} fill="rgba(0,0,0,0.5)" />
            <PixelSprite sprite={BASE_MONITOR_DESK_SPRITE} x={24} y={83} />
            {/* 1枚目モニターの発光 */}
            <rect
              x={30}
              y={87}
              width={20}
              height={7}
              fill="#7dd3fc"
              opacity={0.42}
              filter={reducedMotion ? undefined : 'url(#hd-bloom)'}
            />
            <rect x={30} y={87} width={20} height={7} className={styles.screenGlow} />

            {/* デスクランプ（夕方・夜に点灯＋光のコーン） */}
            <rect x={80} y={91} width={4} height={5} fill="#475569" />
            <rect x={77} y={87} width={10} height={5} fill="#334155" />
            {isLampOn ? (
              <g>
                <polygon
                  points="78,92 86,92 94,108 70,108"
                  fill="rgba(253, 224, 71, 0.28)"
                  filter={reducedMotion ? undefined : 'url(#beam-blur)'}
                />
                <rect
                  x={79}
                  y={89}
                  width={6}
                  height={3}
                  fill="#fde047"
                  filter={reducedMotion ? undefined : 'url(#hd-bloom)'}
                />
                <rect
                  x={79}
                  y={89}
                  width={6}
                  height={3}
                  fill="#fef08a"
                  className={styles.lampFlicker}
                />
              </g>
            ) : (
              <rect x={79} y={89} width={6} height={3} fill="#64748b" />
            )}
          </g>

          {/* セカンドモニター（所持数に応じて2枚目・3枚目・上段モニターが増えて賑やかに） */}
          {monitorCount > 0 && (
            <g className={poppedIds.monitor ? styles.popIn : undefined}>
              <PixelSprite sprite={SECOND_MONITOR_SPRITE} x={56} y={83} />
              <rect
                x={59}
                y={87}
                width={20}
                height={7}
                fill="#7dd3fc"
                opacity={0.42}
                filter={reducedMotion ? undefined : 'url(#hd-bloom)'}
              />
              <rect x={59} y={87} width={20} height={7} className={styles.screenGlow} />

              {monitorCount >= 5 && (
                <g>
                  <rect x={22} y={71} width={10} height={18} fill="#0f172a" />
                  <rect x={24} y={73} width={6} height={14} fill="#38bdf8" className={styles.screenGlow} />
                </g>
              )}

              {monitorCount >= 15 && (
                <g>
                  <rect x={44} y={67} width={24} height={13} fill="#0f172a" />
                  <rect x={46} y={69} width={20} height={9} fill="#a78bfa" className={styles.screenGlow} />
                </g>
              )}
            </g>
          )}

          {/* ゲーミングチェア（机の手前に配置しモニターを隠さず、背もたれウイングが見える） */}
          {state.buildings.chair > 0 && (
            <g className={poppedIds.chair ? styles.popIn : undefined}>
              <ellipse cx={54} cy={120} rx={16} ry={4} fill="rgba(0,0,0,0.42)" />
              <PixelSprite sprite={GAMING_CHAIR_SPRITE} x={32} y={80} />
            </g>
          )}

          {/* 積みゲー消化AI: 浮かぶホログラムAI */}
          {state.buildings.ai > 0 && (
            <g className={`${styles.aiFloat} ${poppedIds.ai ? styles.popIn : ''}`}>
              <ellipse cx={182} cy={110} rx={11} ry={3} fill="rgba(34, 211, 238, 0.25)" />
              <PixelSprite sprite={HOLOGRAM_AI_SPRITE} x={169} y={24} opacity={0.92} />
            </g>
          )}

          {/* 並行世界プレイヤー: キャラの分身（最大3体） */}
          {cloneCount > 0 && (
            <g className={poppedIds.parallel ? styles.popIn : undefined}>
              {Array.from({ length: cloneCount }).map((_, idx) => (
                <g key={idx} className={styles.cloneIdle}>
                  <ellipse
                    cx={194 + idx * 18}
                    cy={126}
                    rx={9}
                    ry={2.5}
                    fill="rgba(56, 189, 248, 0.25)"
                  />
                  <PixelSprite
                    sprite={HAKU_CLONE_SPRITE}
                    x={182 + idx * 18}
                    y={102}
                    opacity={0.88}
                  />
                </g>
              ))}
            </g>
          )}

          {/* 自動プレイ装置: 大型ロボアーム＋コンソール（床接地） */}
          {state.buildings.auto_player > 0 && (
            <g className={poppedIds.auto_player ? styles.popIn : undefined}>
              <ellipse cx={116} cy={116} rx={16} ry={4} fill="rgba(0,0,0,0.42)" />
              <PixelSprite sprite={AUTO_PLAYER_SPRITE} x={98} y={86} />
              <rect x={115} y={96} width={4} height={7} className={styles.armMove} />
            </g>
          )}

          {/* クリアの山（床に接地した大きくカラフルなソフトの積み重ね） */}
          {stackHeight > 0 && (
            <g aria-label={`クリアの山 ${stackHeight}段`}>
              <ellipse cx={248} cy={132} rx={22} ry={4} fill="rgba(0,0,0,0.45)" />
              {Array.from({ length: stackHeight }).map((_, idx) => {
                const w = Math.max(18, 38 - Math.floor(idx / 4) * 2);
                const x = 229 + Math.floor((38 - w) / 2);
                const y = 130 - (idx + 1) * 4;
                const color = STACK_COLORS[idx % STACK_COLORS.length];
                return (
                  <g key={idx}>
                    <rect x={x} y={y} width={w} height={4} fill={color} />
                    <rect
                      x={x + 2}
                      y={y + 1}
                      width={Math.max(5, w - 12)}
                      height={1}
                      fill="rgba(255,255,255,0.7)"
                    />
                    <rect x={x} y={y + 3} width={w} height={1} fill="rgba(0,0,0,0.28)" />
                  </g>
                );
              })}
            </g>
          )}

          {/* 主人公ハクの足元の影（足元直下にぴったり合わせる） */}
          <ellipse
            cx={hakuX + 16}
            cy={hakuY + 26}
            rx={11}
            ry={2.5}
            fill="rgba(0, 0, 0, 0.5)"
          />

          {/* 主人公ハク */}
          <g
            transform={
              walkState.facingLeft
                ? `translate(${hakuX + 32}, ${hakuY}) scale(-1, 1)`
                : `translate(${hakuX}, ${hakuY})`
            }
          >
            <g
              className={
                isJumping
                  ? styles.hakuJump
                  : isWalking
                    ? undefined
                    : isAtSpot
                      ? styles.hakuStretch
                      : styles.hakuSitSway
              }
            >
              <g className={styles.hakuTail}>
                <PixelSprite sprite={HAKU_TAIL_SPRITE} x={23} y={18} />
              </g>
              <PixelSprite sprite={hakuSprite} x={0} y={0} />
              {!isWalking && (
                <rect x={6} y={1} width={2} height={2} fill="#64748b" className={styles.earTwitch} />
              )}
              <g className={styles.hakuBlink}>
                <rect x={9} y={8} width={3} height={3} fill="#f8fafc" />
                <rect x={20} y={8} width={3} height={3} fill="#f8fafc" />
                <rect x={9} y={10} width={3} height={1} fill="#0f172a" />
                <rect x={20} y={10} width={3} height={1} fill="#0f172a" />
              </g>
            </g>
          </g>
        </g>

        {/* === 窓からの柔らかい光の筋＆浮遊する塵の粒子（雨の日は非表示） === */}
        {showSunBeam && (
          <>
            <polygon
              points="112,16 168,16 155,146 66,146"
              fill="url(#sun-beam-grad)"
              filter={reducedMotion ? undefined : 'url(#beam-blur)'}
              pointerEvents="none"
            />
            <g pointerEvents="none">
              {DUST_PARTICLES.map((p, idx) => (
                <rect
                  key={idx}
                  x={p.x}
                  y={p.y}
                  width={p.size}
                  height={p.size}
                  fill={beamColor}
                  className={styles.dustParticle}
                  style={{ animationDelay: p.delay }}
                />
              ))}
            </g>
          </>
        )}

        {/* === 前景レイヤー（床手前に収まる観葉植物・箱シルエット） === */}
        <g
          filter={reducedMotion ? undefined : 'url(#hd-soft-blur)'}
          pointerEvents="none"
          className={styles.parallaxLayer}
          style={{
            transform: `translate(${parallax.x * -2}px, ${parallax.y * -1}px)`,
          }}
        >
          {/* 左下手前の観葉植物 */}
          <ellipse cx={15} cy={150} rx={8} ry={2.2} fill="rgba(0,0,0,0.45)" />
          <rect x={10} y={136} width={10} height={14} fill="#1e293b" opacity={0.9} />
          <ellipse cx={15} cy={133} rx={9} ry={5.5} fill="#064e3b" opacity={0.85} />
          <ellipse cx={21} cy={137} rx={5.5} ry={3.5} fill="#065f46" opacity={0.82} />

          {/* 右下手前の箱シルエット */}
          <ellipse cx={256} cy={150} rx={11} ry={2.2} fill="rgba(0,0,0,0.45)" />
          <rect x={244} y={138} width={22} height={12} fill="#1e293b" opacity={0.88} />
          <rect x={247} y={134} width={16} height={4} fill="#334155" opacity={0.88} />
        </g>

        {/* ビネット（四隅を軽く落とす） */}
        <rect
          x={0}
          y={0}
          width={280}
          height={158}
          fill="url(#vignette-grad)"
          pointerEvents="none"
        />
      </svg>

      {/* 時間帯空気感の統一ブレンドレイヤー（部屋シーン全体に1枚だけ重ねる） */}
      <div
        className={styles.ambientOverlay}
        style={{
          background: sky.ambientGradient,
          mixBlendMode: sky.blendMode,
        }}
        aria-hidden="true"
      />
      {weather === 'rain' && <div className={styles.rainDimOverlay} aria-hidden="true" />}
      {weather === 'snow' && <div className={styles.snowLightOverlay} aria-hidden="true" />}
    </div>
  );
}
