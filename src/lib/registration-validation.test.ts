import { describe, expect, it } from 'vitest';
import {
  ageBatchError,
  ageInYears,
  parseDateOfBirth,
  validateDateOfBirth,
  validateHeightCm,
  validateParentPhone,
  validateWeightKg,
} from './registration-validation';

function ddmmyyyy(date: Date) {
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
}

function birthdayYearsAgo(years: number, dayOffset = 0) {
  const now = new Date();
  const date = new Date(now.getFullYear() - years, now.getMonth(), now.getDate() + dayOffset);
  return ddmmyyyy(date);
}

describe('date-of-birth validation', () => {
  it('rejects impossible and future dates while accepting leap dates', () => {
    expect(validateDateOfBirth('31/02/2020')).toBe('Enter a real calendar date');
    expect(validateDateOfBirth('29/02/2020')).toBeNull();
    expect(validateDateOfBirth('29/02/2021')).toBe('Enter a real calendar date');
    expect(validateDateOfBirth('31/12/2999')).toBe('Date of birth cannot be in the future');
  });

  it('calculates exact birthday age boundaries', () => {
    expect(ageInYears(parseDateOfBirth('19/12/2014')!, new Date(2026, 11, 19))).toBe(12);
    expect(ageInYears(parseDateOfBirth('20/12/2014')!, new Date(2026, 11, 19))).toBe(11);
  });
});

describe('parent phone validation', () => {
  it('accepts formatted plausible numbers and rejects letters or implausible lengths', () => {
    expect(validateParentPhone('+91 98765 43210')).toBeNull();
    expect(validateParentPhone('abc')).toBe('Use digits, spaces, +, - or parentheses only');
    expect(validateParentPhone('123')).toBe('Enter a phone number with 7–15 digits');
    expect(validateParentPhone('1'.repeat(16))).toBe('Enter a phone number with 7–15 digits');
  });
});

describe('measurement validation', () => {
  it('accepts broad athlete boundaries and rejects impossible values', () => {
    expect(validateWeightKg('7')).toBeNull();
    expect(validateWeightKg('200')).toBeNull();
    expect(validateWeightKg('-5')).toBe('Use 7–200 kg');
    expect(validateWeightKg('200.1')).toBe('Use 7–200 kg');
    expect(validateHeightCm('70')).toBeNull();
    expect(validateHeightCm('230')).toBeNull();
    expect(validateHeightCm('500')).toBe('Use 70–230 cm');
    expect(validateHeightCm('abc')).toBe('Enter height in cm');
  });
});

describe('age-labelled batch validation', () => {
  it('allows exact age-twelve senior placement and blocks junior placement', () => {
    const exactlyTwelve = birthdayYearsAgo(12);
    expect(ageBatchError(exactlyTwelve, 'senior')).toBeNull();
    expect(ageBatchError(exactlyTwelve, 'junior')).toBe('Junior batch is only for students under 12');
  });

  it('allows under-twelve junior placement and blocks senior placement', () => {
    const underTwelve = birthdayYearsAgo(12, 1);
    expect(ageBatchError(underTwelve, 'junior')).toBeNull();
    expect(ageBatchError(underTwelve, 'senior')).toBe('Senior batch is only for students aged 12 or older');
  });

  it('does not constrain skill-based groups by age', () => {
    expect(ageBatchError(birthdayYearsAgo(9), 'beginners')).toBeNull();
    expect(ageBatchError(birthdayYearsAgo(17), 'advanced')).toBeNull();
  });
});
