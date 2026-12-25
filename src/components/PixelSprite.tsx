import { useMemo } from 'react';
import type { SpriteDefinition } from './sprites';

interface PixelRun {
  x: number;
  y: number;
  width: number;
  fill: string;
}

function compileSpriteRuns(sprite: SpriteDefinition): PixelRun[] {
  const runs: PixelRun[] = [];
  for (let y = 0; y < sprite.rows.length; y++) {
    const row = sprite.rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const fill = sprite.palette[ch];
      if (!fill || ch === '.' || ch === ' ') {
        x += 1;
        continue;
      }
      let width = 1;
      while (x + width < row.length && row[x + width] === ch) {
        width += 1;
      }
      runs.push({ x, y, width, fill });
      x += width;
    }
  }
  return runs;
}

interface PixelSpriteProps {
  sprite: SpriteDefinition;
  x?: number;
  y?: number;
  className?: string;
  opacity?: number;
}

export function PixelSprite({
  sprite,
  x = 0,
  y = 0,
  className,
  opacity,
}: PixelSpriteProps) {
  const runs = useMemo(() => compileSpriteRuns(sprite), [sprite]);

  return (
    <g
      transform={`translate(${x}, ${y})`}
      className={className}
      opacity={opacity}
    >
      {runs.map((run, idx) => (
        <rect
          key={idx}
          x={run.x}
          y={run.y}
          width={run.width}
          height={1}
          fill={run.fill}
        />
      ))}
    </g>
  );
}
