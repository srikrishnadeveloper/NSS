export const registrationMeasurementLimits = {
  minWeightKg: 7,
  maxWeightKg: 200,
  minHeightCm: 70,
  maxHeightCm: 230,
};

const dateShape = /^(\d{2})\/(\d{2})\/(\d{4})$/;

function utcDate(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month - 1, day));
}

function todayUtc(reference = new Date()) {
  return utcDate(reference.getFullYear(), reference.getMonth() + 1, reference.getDate());
}

export function parseDateOfBirth(value: string) {
  const match = dateShape.exec(value.trim());
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = utcDate(year, month, day);

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

export function validateDateOfBirth(value: string) {
  const clean = value.trim();
  if (!clean) return 'Date of birth is required';
  if (!dateShape.test(clean)) return 'Date must be in dd/mm/yyyy format';
  const date = parseDateOfBirth(clean);
  if (!date) return 'Enter a real calendar date';
  if (date.getTime() > todayUtc().getTime()) {
    return 'Date of birth cannot be in the future';
  }
  return null;
}

export function ageInYears(dateOfBirth: Date, reference = new Date()) {
  let age = reference.getFullYear() - dateOfBirth.getUTCFullYear();
  const birthdayThisYear = utcDate(
    reference.getFullYear(),
    dateOfBirth.getUTCMonth() + 1,
    dateOfBirth.getUTCDate(),
  );
  if (todayUtc(reference).getTime() < birthdayThisYear.getTime()) age -= 1;
  return age;
}

export function validateParentPhone(value: string) {
  const clean = value.trim();
  if (!clean) return 'Parent number is required';
  if (!/^[0-9+\-\s()]+$/.test(clean)) {
    return 'Use digits, spaces, +, - or parentheses only';
  }
  const digitCount = clean.replace(/\D/g, '').length;
  if (digitCount < 7 || digitCount > 15) {
    return 'Enter a phone number with 7–15 digits';
  }
  return null;
}

function finiteNumber(value: string) {
  const parsed = Number(value.trim());
  return Number.isFinite(parsed) ? parsed : null;
}

export function validateWeightKg(value: string) {
  const weight = finiteNumber(value);
  if (weight === null) return 'Enter weight in kg';
  if (
    weight < registrationMeasurementLimits.minWeightKg ||
    weight > registrationMeasurementLimits.maxWeightKg
  ) {
    return 'Use 7–200 kg';
  }
  return null;
}

export function validateHeightCm(value: string) {
  const height = finiteNumber(value);
  if (height === null) return 'Enter height in cm';
  if (
    height < registrationMeasurementLimits.minHeightCm ||
    height > registrationMeasurementLimits.maxHeightCm
  ) {
    return 'Use 70–230 cm';
  }
  return null;
}

export function ageBatchError(dateOfBirthValue: string, groupBatch: string) {
  const dateOfBirth = parseDateOfBirth(dateOfBirthValue);
  if (!dateOfBirth || validateDateOfBirth(dateOfBirthValue)) return null;

  const age = ageInYears(dateOfBirth);
  if (groupBatch === 'junior' && age >= 12) {
    return 'Junior batch is only for students under 12';
  }
  if (groupBatch === 'senior' && age < 12) {
    return 'Senior batch is only for students aged 12 or older';
  }
  return null;
}
