/**
 * Regression pin (2026-12-24): business dates must be stamped in the school's
 * LOCAL day, not UTC — `toISOString()` is UTC, so attendance/activity/payment
 * records written between local midnight and the UTC offset (5.5 hours of every
 * Indian morning) carried the PREVIOUS day's date.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';

const storeSrc = readFileSync(join(__dirname, '..', 'lib', 'demo-store.ts'), 'utf8');

describe('local business-date stamping', () => {
  it('demo-store exposes localDateStamp and uses it for business dates', () => {
    expect(storeSrc).toContain('export const localDateStamp');
    // write-path business dates must not come from UTC slicing
    expect(storeSrc).not.toMatch(/const today = new Date\(\)\.toISOString\(\)/);
    expect(storeSrc).not.toMatch(/const date = now\.toISOString\(\)/);
    expect(storeSrc).not.toMatch(/date: now\.toISOString\(\)/);
  });

  it('localDateStamp composes the local calendar day, not the UTC day', () => {
    // shape-level proof: the implementation must read local date components
    const impl = storeSrc.slice(storeSrc.indexOf('localDateStamp ='));
    expect(impl).toContain('getFullYear');
    expect(impl).toContain('getMonth');
    expect(impl).toContain('getDate');
    expect(impl).not.toContain('getUTC');
  });
});
