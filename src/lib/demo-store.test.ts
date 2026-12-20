import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearDemoContinuity,
  getAttendanceForStudent,
  getDemoAttendanceRecords,
  getDemoPaymentLogs,
  getRegisteredStudents,
  isPaymentLogForStudent,
  markStudentPaymentPaid,
  migrateContinuityIdentities,
  registerStudent,
  saveAttendanceSubmission,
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

describe('demo continuity erasure', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', new MemoryStorage());
  });

  it('removes only the six browser-demo continuity keys', () => {
    const demoKeys = [
      'nss-demo-students-v1',
      'nss-demo-payments-v1',
      'nss-demo-whatsapp-v1',
      'nss-demo-attendance-v1',
      'nss-demo-activities-v1',
      'nss-demo-active-parent-v1',
    ];
    demoKeys.forEach(key => localStorage.setItem(key, 'continuity'));
    localStorage.setItem('unrelated-review-preference', 'keep');

    clearDemoContinuity();

    demoKeys.forEach(key => expect(localStorage.getItem(key)).toBeNull());
    expect(localStorage.getItem('unrelated-review-preference')).toBe('keep');
  });
});


describe('same-name student continuity', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', new MemoryStorage());
  });

  const registration = {
    studentName: 'Duplicate Name',
    parentNumber: '+15550001111',
    interestedGame: 'soccer',
    groupBatch: 'morning-a',
    schoolName: 'Demo School',
  };

  it('keeps payment and attendance evidence attached to the correct same-name student', async () => {
    const first = await registerStudent(registration, { username: 'parent_first', password: 'first-secret' });
    const second = await registerStudent(registration, { username: 'parent_second', password: 'second-secret' });

    expect(first.id).not.toBe(second.id);
    expect(first.rollNumber).not.toBe(second.rollNumber);
    expect(getDemoPaymentLogs().find(row => row.studentId === first.id)?.rollNumber).toBe(first.rollNumber);
    expect(getDemoPaymentLogs().find(row => row.studentId === second.id)?.rollNumber).toBe(second.rollNumber);

    saveAttendanceSubmission([
      {
        studentName: first.name,
        studentId: first.id,
        rollNumber: first.rollNumber,
        batch: first.batch,
        sport: first.sport,
        status: 'absent',
      },
      {
        studentName: second.name,
        studentId: second.id,
        rollNumber: second.rollNumber,
        batch: second.batch,
        sport: second.sport,
        status: 'present',
      },
    ]);

    expect(getDemoAttendanceRecords()).toHaveLength(2);
    expect(getAttendanceForStudent(first).map(row => row.status)).toEqual(['absent']);
    expect(getAttendanceForStudent(second).map(row => row.status)).toEqual(['present']);

    const paid = markStudentPaymentPaid(first.name, 'test payment', first.id);
    expect(paid?.studentId).toBe(first.id);
    const students = getRegisteredStudents();
    expect(students.find(row => row.id === first.id)?.paymentStatus).toBe('paid');
    expect(students.find(row => row.id === second.id)?.paymentStatus).toBe('upcoming');
    expect(getDemoPaymentLogs().filter(row => isPaymentLogForStudent(row, second)).every(row => row.status !== 'paid')).toBe(true);
  });


  it('migrates unambiguous legacy payment rows to the matching student identity', () => {
    const student = {
      id: 'stu-legacy-unique',
      rollNumber: 'S109',
      name: 'Only Child',
      sport: 'Soccer',
      group: 'Senior',
      batch: 'Evening Batch B',
      parentContact: '+15550001999',
      paymentStatus: 'upcoming',
      feePlan: 'Monthly - $150',
      username: 'parent_only_child',
      schoolName: 'Demo School',
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    localStorage.setItem('nss-demo-students-v1', JSON.stringify([student]));
    localStorage.setItem('nss-demo-payments-v1', JSON.stringify([{
      id: 'pay-legacy-unique',
      studentName: 'Only Child',
      amount: '$150',
      status: 'upcoming',
      date: '2026-01-01',
      method: 'Registration invoice',
    }]));

    migrateContinuityIdentities();

    expect(getDemoPaymentLogs()[0]).toMatchObject({
      studentId: 'stu-legacy-unique',
      rollNumber: 'S109',
    });
  });

  it('does not guess ambiguous same-name legacy rows', async () => {
    const first = await registerStudent(registration, { username: 'parent_legacy_first', password: 'first-secret' });
    const second = await registerStudent(registration, { username: 'parent_legacy_second', password: 'second-secret' });
    const payments = getDemoPaymentLogs().map(row => {
      const next = { ...row };
      delete next.studentId;
      delete next.rollNumber;
      return next;
    });
    localStorage.setItem('nss-demo-payments-v1', JSON.stringify(payments));

    migrateContinuityIdentities();

    const migrated = getDemoPaymentLogs();
    expect(migrated.some(row => row.studentId === first.id)).toBe(false);
    expect(migrated.some(row => row.studentId === second.id)).toBe(false);
    expect(markStudentPaymentPaid(first.name, 'must not guess')).toBeNull();
  });
});
