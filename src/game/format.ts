/**
 * 数値をSPEC.md 10章のルールに従ってフォーマットする。
 * - 1,000未満: 整数表示
 * - 1,000〜999,999: カンマ区切り
 * - 100万以上: 1.23M / 4.56B 形式
 * - 1兆（1e12）以上: 1.23e12 形式
 */
export function formatNumber(value: number): string {
  if (!Number.isFinite(value) || value <= 0) {
    return '0';
  }

  if (value < 1_000) {
    return Math.floor(value).toString();
  }

  if (value < 1_000_000) {
    return Math.floor(value).toLocaleString('en-US');
  }

  if (value < 1_000_000_000) {
    return `${(value / 1_000_000).toFixed(2)}M`;
  }

  if (value < 1_000_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(2)}B`;
  }

  return value.toExponential(2).replace('+', '');
}

/**
 * 生産/秒をフォーマットする。
 * 10未満の場合は小数1桁まで表示し、10以上は通常フォーマットを適用する。
 */
export function formatProduction(value: number): string {
  if (!Number.isFinite(value) || value <= 0) {
    return '0.0';
  }

  if (value < 10) {
    return value.toFixed(1);
  }

  return formatNumber(value);
}
