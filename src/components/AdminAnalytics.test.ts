import { describe, expect, it } from 'vitest';
import {
  parseAmount,
  deriveRevenueSeries,
  deriveSportDistribution,
  derivePaymentTrends,
  deriveDailyAttendance,
  deriveEnrollmentSeries,
} from './AdminAnalytics';

// The honest-analytics contract: every number on the page must be computable
// from the underlying records — the replacement for the fabricated analytics
// these derivations introduced. These pins lock the arithmetic.

describe('parseAmount', () => {
  it('strips currency symbols and commas', () => {
    expect(parseAmount('₹1,200.50')).toBe(1200.5);
    expect(parseAmount('Rs 500')).toBe(500);
  });
  it('yields zero for unparseable input, never NaN', () => {
    expect(parseAmount('')).toBe(0);
    expect(parseAmount('abc')).toBe(0);
  });
});

describe('deriveRevenueSeries', () => {
  it('sums paid amounts by calendar month, ordered chronologically', () => {
    const series = deriveRevenueSeries([
      { id: 1, studentName: 'A', amount: '₹1,000', status: 'paid', date: '2025-01-15' },
      { id: 2, studentName: 'B', amount: '₹500', status: 'paid', date: '2025-01-20' },
      { id: 3, studentName: 'A', amount: '₹700', status: 'paid', date: '2024-12-05' },
    ]);
    expect(series).toHaveLength(2);
    expect(series[0].revenue).toBe(700); // Dec 2024 sorts before Jan 2025
    expect(series[1].revenue).toBe(1500);
  });

  it('collapses to empty when no usable records exist — no invented history', () => {
    expect(deriveRevenueSeries([])).toEqual([]);
    expect(deriveRevenueSeries([
      { id: 1, studentName: 'A', amount: '₹100', status: 'paid', date: 'not-a-date' },
    ])).toEqual([]);
  });
});

describe('derivePaymentTrends', () => {
  it('percentages within a month reflect only that month\'s records', () => {
    const trends = derivePaymentTrends([
      { id: 1, studentName: 'A', amount: '100', status: 'paid', date: '2025-03-01' },
      { id: 2, studentName: 'B', amount: '100', status: 'not_paid', date: '2025-03-02' },
      { id: 3, studentName: 'C', amount: '100', status: 'upcoming', date: '2025-03-03' },
      { id: 4, studentName: 'D', amount: '100', status: 'upcoming', date: '2025-03-04' },
    ]);
    expect(trends).toHaveLength(1);
    expect(trends[0].successful).toBe(25);
    expect(trends[0].not_paid).toBe(25);
    expect(trends[0].pending).toBe(50);
    expect(trends[0].successful + trends[0].not_paid + trends[0].pending).toBe(100);
  });

  it('never divides by zero — an empty month produces no row at all', () => {
    expect(derivePaymentTrends([])).toEqual([]);
  });
});

describe('deriveSportDistribution', () => {
  it('counts every student and attributes revenue by name match', () => {
    const dist = deriveSportDistribution(
      [
        { id: 1, name: 'Asha', sport: 'Cricket' },
        { id: 2, name: 'Bala', sport: 'Cricket' },
        { id: 3, name: 'Chetan', sport: 'Football' },
      ],
      [{ id: 1, studentName: 'Asha', amount: '₹2,000', status: 'paid', date: '2025-01-01' }],
    );
    const cricket = dist.find((d) => d.sport === 'Cricket')!;
    expect(cricket.students).toBe(2);
    expect(cricket.revenue).toBe(2000);
    expect(dist.find((d) => d.sport === 'Football')!.revenue).toBe(0);
  });
});

describe('deriveDailyAttendance', () => {
  it('tallies present/absent/late per date with no cross-date leakage', () => {
    const rows = deriveDailyAttendance([
      { id: '1', studentName: 'A', date: '2025-05-01', status: 'present', sport: 'x', batch: 'b' },
      { id: '2', studentName: 'B', date: '2025-05-01', status: 'absent', sport: 'x', batch: 'b' },
      { id: '3', studentName: 'C', date: '2025-05-02', status: 'late', sport: 'x', batch: 'b' },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ date: '2025-05-01', present: 1, absent: 1, late: 0 });
    expect(rows[1]).toMatchObject({ date: '2025-05-02', present: 0, absent: 0, late: 1 });
  });
});

describe('deriveEnrollmentSeries', () => {
  it('ignores students without parseable creation dates rather than misplacing them', () => {
    const series = deriveEnrollmentSeries([
      { createdAt: '2025-02-10T10:00:00Z' },
      { createdAt: 'garbage' },
      {},
    ]);
    const total = series.reduce((n: number, row: { students?: number }) => n + (row.students || 0), 0);
    expect(total).toBe(1);
  });
});
