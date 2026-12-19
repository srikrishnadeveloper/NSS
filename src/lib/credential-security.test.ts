import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  findRegisteredParent,
  migrateLegacyParentCredentials,
  registerStudent,
  type DemoStudent,
} from './demo-store';

class MemoryStorage {
  private rows = new Map<string, string>();

  get length() {
    return this.rows.size;
  }

  clear() {
    this.rows.clear();
  }

  getItem(key: string) {
    return this.rows.get(key) ?? null;
  }

  key(index: number) {
    return Array.from(this.rows.keys())[index] ?? null;
  }

  removeItem(key: string) {
    this.rows.delete(key);
  }

  setItem(key: string, value: string) {
    this.rows.set(key, String(value));
  }
}

const STUDENTS_KEY = 'nss-demo-students-v1';

function storedStudents() {
  return JSON.parse(localStorage.getItem(STUDENTS_KEY) || '[]') as DemoStudent[];
}

describe('generated parent credential security', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', new MemoryStorage());
  });

  it('stores only a salted verifier while preserving later sign-in', async () => {
    const student = await registerStudent(
      {
        studentName: 'Verifier Test',
        parentNumber: '+91 90000 00000',
        interestedGame: 'football',
        groupBatch: 'senior',
        schoolName: 'Verifier School',
      },
      { username: 'parent_verifier_test', password: 'correct horse' },
    );

    const [stored] = storedStudents();
    expect(stored.id).toBe(student.id);
    expect(stored.password).toBeUndefined();
    expect(stored.passwordVerifier?.algorithm).toBe('pbkdf2-hmac-sha256');
    expect(stored.passwordVerifier?.iterations).toBe(600000);
    expect(stored.passwordVerifier?.salt).toMatch(/^[0-9a-f]{32}$/);
    expect(stored.passwordVerifier?.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(stored)).not.toContain('correct horse');

    expect((await findRegisteredParent('parent_verifier_test', 'correct horse'))?.id).toBe(student.id);
    expect(await findRegisteredParent('parent_verifier_test', 'wrong horse')).toBeUndefined();
  });

  it('migrates legacy plaintext generated credentials without locking the parent out', async () => {
    localStorage.setItem(STUDENTS_KEY, JSON.stringify([
      {
        id: 'legacy-student',
        rollNumber: 'S100',
        name: 'Legacy Student',
        sport: 'Football',
        group: 'Senior',
        batch: 'Evening Batch B',
        parentContact: '+91 90000 00001',
        paymentStatus: 'upcoming',
        feePlan: 'Monthly - $150',
        username: 'parent_legacy',
        password: 'legacy-secret',
        schoolName: 'Legacy School',
        createdAt: '2026-01-01T00:00:00.000Z',
        dateOfBirth: '01/01/2016',
        address: 'Legacy child address',
        weight: '30',
        height: '130',
        governmentSchool: 'yes',
        sex: 'female',
        nationality: 'Indian',
        unexpectedLegacyField: 'must not survive',
      },
    ]));

    await migrateLegacyParentCredentials();

    const [stored] = storedStudents();
    expect(stored.password).toBeUndefined();
    expect(stored.passwordVerifier?.algorithm).toBe('pbkdf2-hmac-sha256');
    expect(stored).not.toHaveProperty('dateOfBirth');
    expect(stored).not.toHaveProperty('address');
    expect(stored).not.toHaveProperty('weight');
    expect(stored).not.toHaveProperty('height');
    expect(stored).not.toHaveProperty('governmentSchool');
    expect(stored).not.toHaveProperty('sex');
    expect(stored).not.toHaveProperty('nationality');
    expect(stored).not.toHaveProperty('unexpectedLegacyField');
    expect(stored.rollNumber).toBe('S100');
    expect(stored.parentContact).toBe('+91 90000 00001');
    expect(stored.feePlan).toBe('Monthly - $150');
    expect(JSON.stringify(stored)).not.toContain('legacy-secret');
    expect(JSON.stringify(stored)).not.toContain('Legacy child address');
    expect((await findRegisteredParent('parent_legacy', 'legacy-secret'))?.id).toBe('legacy-student');
    expect(await findRegisteredParent('parent_legacy', 'not-legacy-secret')).toBeUndefined();
  });
});
