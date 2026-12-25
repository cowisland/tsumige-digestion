import { describe, expect, it } from 'vitest';
import { formatNumber, formatProduction } from '../src/game/format';

describe('formatNumber', () => {
  it('1,000未満は整数表示', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(15.9)).toBe('15');
    expect(formatNumber(999.4)).toBe('999');
  });

  it('1,000〜999,999はカンマ区切り', () => {
    expect(formatNumber(1000)).toBe('1,000');
    expect(formatNumber(12345.67)).toBe('12,345');
    expect(formatNumber(999999)).toBe('999,999');
  });

  it('100万以上はM/B/指数表記になる', () => {
    expect(formatNumber(1_234_567)).toBe('1.23M');
    expect(formatNumber(4_560_000_000)).toBe('4.56B');
    expect(formatNumber(1.23e12)).toBe('1.23e12');
  });
});

describe('formatProduction', () => {
  it('10未満は小数1桁まで表示する', () => {
    expect(formatProduction(0)).toBe('0.0');
    expect(formatProduction(0.1)).toBe('0.1');
    expect(formatProduction(9.54)).toBe('9.5');
  });

  it('10以上は通常フォーマットと同じ', () => {
    expect(formatProduction(10)).toBe('10');
    expect(formatProduction(1234.5)).toBe('1,234');
    expect(formatProduction(1_500_000)).toBe('1.50M');
  });
});
