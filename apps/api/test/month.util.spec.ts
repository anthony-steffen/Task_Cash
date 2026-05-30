import { getMonthKey, monthRange } from '../src/common/utils/month';

describe('month utilities', () => {
  it('formats a stable UTC month key', () => {
    expect(getMonthKey(new Date(Date.UTC(2026, 4, 30)))).toBe('2026-05');
  });

  it('builds an exclusive month range', () => {
    const range = monthRange('2026-05');
    expect(range.start.toISOString()).toBe('2026-05-01T00:00:00.000Z');
    expect(range.end.toISOString()).toBe('2026-06-01T00:00:00.000Z');
  });
});
