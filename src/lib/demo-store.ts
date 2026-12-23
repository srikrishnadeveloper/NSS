import { createPasswordVerifier, verifyPasswordVerifier, type PasswordVerifier } from './credential-security';

export interface StudentRegistrationInput {
  studentName: string;
  parentNumber: string;
  interestedGame: string;
  groupBatch: string;
  schoolName: string;
}

export interface DemoStudent {
  id: string;
  rollNumber: string;
  name: string;
  sport: string;
  group: string;
  batch: string;
  parentContact: string;
  paymentStatus: 'paid' | 'not_paid' | 'upcoming';
  feePlan: string;
  username: string;
  passwordVerifier?: PasswordVerifier;
  password?: string; // legacy plaintext rows migrate away from this field
  schoolName: string;
  createdAt: string;
}

export interface DemoPaymentLog {
  id: string;
  studentName: string;
  studentId?: string;
  rollNumber?: string;
  amount: string;
  status: 'paid' | 'not_paid' | 'upcoming';
  date: string;
  method: string;
}

export interface DemoWhatsAppLog {
  id: string;
  studentName: string;
  studentId?: string;
  rollNumber?: string;
  message: string;
  status: 'pending';
  date: string;
}

export interface DemoAttendanceRecord {
  id: string;
  studentName: string;
  studentId?: string;
  rollNumber: string;
  batch: string;
  sport: string;
  status: 'present' | 'absent' | 'late';
  date: string;
  coach: string;
  submittedAt: string;
}

export interface DemoActivity {
  id: string;
  title: string;
  description: string;
  batch: string;
  date: string;
  photos: string[];
  status: 'shared';
  submittedAt: string;
}

const STUDENTS_KEY = 'nss-demo-students-v1';
const PAYMENTS_KEY = 'nss-demo-payments-v1';
const WHATSAPP_KEY = 'nss-demo-whatsapp-v1';
const ATTENDANCE_KEY = 'nss-demo-attendance-v1';
const ACTIVITIES_KEY = 'nss-demo-activities-v1';
const ACTIVE_PARENT_KEY = 'nss-demo-active-parent-v1';

function read<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) as T[] : [];
  } catch {
    return [];
  }
}

function write<T>(key: string, rows: T[]) {
  localStorage.setItem(key, JSON.stringify(rows));
}

export function generateCryptoToken(length = 10) {
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const values = new Uint32Array(length);
  if (!globalThis.crypto?.getRandomValues) {
    throw new Error('Secure random generation is unavailable in this browser');
  }
  globalThis.crypto.getRandomValues(values);
  return Array.from(values, value => alphabet[value % alphabet.length]).join('');
}

function createStudentId() {
  return `stu-${generateCryptoToken(12).toLowerCase()}`;
}

function nextRollNumber(students: DemoStudent[]) {
  const highest = students.reduce((max, student) => {
    const match = /^S(\d+)$/i.exec(student.rollNumber || '');
    return match ? Math.max(max, Number(match[1])) : max;
  }, 100);
  return `S${String(highest + 1).padStart(3, '0')}`;
}

function studentsNamed(name: string) {
  return getRegisteredStudents().filter(student => student.name === name);
}

function uniqueStudentNamed(name: string) {
  const matches = studentsNamed(name);
  return matches.length === 1 ? matches[0] : undefined;
}

function findStudentByIdentity(identity: { studentId?: string; rollNumber?: string; studentName?: string }) {
  const students = getRegisteredStudents();
  if (identity.studentId) return students.find(student => student.id === identity.studentId);
  if (identity.rollNumber) {
    const matches = students.filter(student => student.rollNumber === identity.rollNumber);
    if (matches.length === 1) return matches[0];
  }
  if (identity.studentName) return uniqueStudentNamed(identity.studentName);
  return undefined;
}

export function clearDemoContinuity() {
  [
    STUDENTS_KEY,
    PAYMENTS_KEY,
    WHATSAPP_KEY,
    ATTENDANCE_KEY,
    ACTIVITIES_KEY,
    ACTIVE_PARENT_KEY,
  ].forEach(key => localStorage.removeItem(key));
}

const STUDENT_CONTINUITY_KEYS = [
  'id',
  'rollNumber',
  'name',
  'sport',
  'group',
  'batch',
  'parentContact',
  'paymentStatus',
  'feePlan',
  'username',
  'passwordVerifier',
  'password',
  'schoolName',
  'createdAt',
] as const;

function pickStudentContinuity(student: DemoStudent) {
  const source = student as unknown as Record<string, unknown>;
  const next: Record<string, unknown> = {};
  for (const key of STUDENT_CONTINUITY_KEYS) {
    if (Object.prototype.hasOwnProperty.call(source, key)) next[key] = source[key];
  }
  return next as unknown as DemoStudent;
}

function hasNonContinuityKeys(student: DemoStudent) {
  return Object.keys(student as unknown as Record<string, unknown>)
    .some(key => !(STUDENT_CONTINUITY_KEYS as readonly string[]).includes(key));
}

function titleCase(value: string) {
  return value.replace(/[-_]/g, ' ').replace(/\w\S*/g, part => part.charAt(0).toUpperCase() + part.slice(1));
}

function batchForGroup(group: string) {
  if (group === 'intermediate' || group === 'senior') return 'Evening Batch B';
  if (group === 'advanced') return 'Weekend Batch C';
  return 'Morning Batch A';
}

function feeForSport(sport: string) {
  if (sport === 'tennis' || sport === 'swimming') return 'Monthly - $200';
  if (sport === 'football' || sport === 'cricket') return 'Monthly - $150';
  return 'Weekly - $40';
}

export function getRegisteredStudents() {
  return read<DemoStudent>(STUDENTS_KEY);
}

export function getDemoPaymentLogs() {
  return read<DemoPaymentLog>(PAYMENTS_KEY);
}

export function getDemoWhatsAppLogs() {
  return read<DemoWhatsAppLog>(WHATSAPP_KEY);
}

export function getDemoAttendanceRecords() {
  return read<DemoAttendanceRecord>(ATTENDANCE_KEY);
}

export function getSharedActivities() {
  return read<DemoActivity>(ACTIVITIES_KEY);
}

export function migrateContinuityIdentities() {
  const students = getRegisteredStudents();
  const byName = new Map<string, DemoStudent[]>();
  const byRoll = new Map<string, DemoStudent[]>();
  for (const student of students) {
    byName.set(student.name, [...(byName.get(student.name) ?? []), student]);
    byRoll.set(student.rollNumber, [...(byRoll.get(student.rollNumber) ?? []), student]);
  }

  const resolveStudent = (row: { studentName: string; rollNumber?: string }) => {
    if (row.rollNumber) {
      const rollMatches = byRoll.get(row.rollNumber) ?? [];
      if (rollMatches.length === 1) return rollMatches[0];
    }
    const nameMatches = byName.get(row.studentName) ?? [];
    return nameMatches.length === 1 ? nameMatches[0] : undefined;
  };

  const migrateRows = <T extends { studentName: string; studentId?: string; rollNumber?: string }>(key: string) => {
    const rows = read<T>(key);
    let changed = false;
    const next = rows.map(row => {
      if (row.studentId) return row;
      const student = resolveStudent(row);
      if (!student) return row;
      changed = true;
      return { ...row, studentId: student.id, rollNumber: row.rollNumber ?? student.rollNumber };
    });
    if (changed) write(key, next);
  };

  migrateRows<DemoPaymentLog>(PAYMENTS_KEY);
  migrateRows<DemoWhatsAppLog>(WHATSAPP_KEY);
  migrateRows<DemoAttendanceRecord>(ATTENDANCE_KEY);
}

export async function registerStudent(input: StudentRegistrationInput, credentials: { username: string; password: string }) {
  migrateContinuityIdentities();
  const students = getRegisteredStudents();
  const createdAt = new Date().toISOString();
  const sport = titleCase(input.interestedGame);
  const passwordVerifier = await createPasswordVerifier(credentials.password);
  const student: DemoStudent = {
    id: createStudentId(),
    rollNumber: nextRollNumber(students),
    name: input.studentName,
    sport,
    group: titleCase(input.groupBatch),
    batch: batchForGroup(input.groupBatch),
    parentContact: input.parentNumber,
    paymentStatus: 'upcoming',
    feePlan: feeForSport(input.interestedGame),
    username: credentials.username,
    passwordVerifier,
    schoolName: input.schoolName,
    createdAt,
  };
  write(STUDENTS_KEY, [student, ...students]);

  const payment: DemoPaymentLog = {
    id: `pay-${student.id}`,
    studentName: student.name,
    studentId: student.id,
    rollNumber: student.rollNumber,
    amount: student.feePlan.includes('$200') ? '$200' : student.feePlan.includes('$150') ? '$150' : '$40',
    status: 'upcoming',
    date: createdAt.slice(0, 10),
    method: 'Registration invoice',
  };
  write(PAYMENTS_KEY, [payment, ...getDemoPaymentLogs()]);

  const whatsapp: DemoWhatsAppLog = {
    id: `wa-${student.id}`,
    studentName: student.name,
    studentId: student.id,
    rollNumber: student.rollNumber,
    message: `Welcome message queued for ${student.name}'s parent with portal credentials`,
    status: 'pending',
    date: createdAt.slice(0, 10),
  };
  write(WHATSAPP_KEY, [whatsapp, ...getDemoWhatsAppLogs()]);
  return student;
}

export function isPaymentLogForStudent(log: DemoPaymentLog, student: DemoStudent) {
  if (log.studentId) return log.studentId === student.id;
  if (log.rollNumber) return log.rollNumber === student.rollNumber;
  if (log.studentName !== student.name) return false;
  return studentsNamed(student.name).length === 1;
}

export function markStudentPaymentPaid(studentName: string, method = 'Demo UPI payment', studentId?: string) {
  migrateContinuityIdentities();
  const payments = getDemoPaymentLogs();
  const target = studentId
    ? findStudentByIdentity({ studentId })
    : uniqueStudentNamed(studentName);
  if (!target && studentsNamed(studentName).length > 1) return null;
  const belongs = (row: DemoPaymentLog) => target
    ? isPaymentLogForStudent(row, target)
    : row.studentName === studentName;
  const index = payments.findIndex(row => belongs(row) && row.status !== 'paid');
  const today = localDateStamp();

  if (index === -1) {
    if (payments.some(belongs)) return null;
    const created: DemoPaymentLog = {
      id: `pay-demo-${generateCryptoToken(10).toLowerCase()}`,
      studentName,
      studentId: target?.id,
      rollNumber: target?.rollNumber,
      amount: '$150',
      status: 'paid',
      method,
      date: today,
    };
    write(PAYMENTS_KEY, [created, ...payments]);
    syncStudentPaymentStatus(studentName, studentId);
    return created;
  }

  const updated: DemoPaymentLog = {
    ...payments[index],
    status: 'paid',
    method,
    date: today,
  };
  const next = [...payments];
  next[index] = updated;
  write(PAYMENTS_KEY, next);
  syncStudentPaymentStatus(studentName, studentId);
  return updated;
}

function syncStudentPaymentStatus(studentName: string, studentId?: string) {
  const target = studentId
    ? findStudentByIdentity({ studentId })
    : uniqueStudentNamed(studentName);
  if (!target) return;
  const students = getRegisteredStudents();
  const index = students.findIndex(student => student.id === target.id);
  if (index === -1) return;
  const next = [...students];
  next[index] = { ...next[index], paymentStatus: 'paid' };
  write(STUDENTS_KEY, next);
}

export async function migrateLegacyParentCredentials() {
  const students = getRegisteredStudents();
  const continuityRows = students.map(pickStudentContinuity);
  let changed = students.some(hasNonContinuityKeys);

  if (changed) write(STUDENTS_KEY, continuityRows);

  const next = [] as DemoStudent[];
  for (const continuity of continuityRows) {
    if (!continuity.password) {
      next.push(continuity);
      continue;
    }

    const passwordVerifier = await createPasswordVerifier(continuity.password);
    delete continuity.password;
    next.push({ ...continuity, passwordVerifier });
    changed = true;
  }

  if (changed) write(STUDENTS_KEY, next);
}

export async function findRegisteredParent(username: string, password: string) {
  migrateContinuityIdentities();
  const student = getRegisteredStudents().find(row => row.username === username);
  if (!student) return undefined;

  if (student.password) {
    if (student.password !== password) return undefined;
    await migrateLegacyParentCredentials();
    return getRegisteredStudents().find(row => row.id === student.id);
  }

  if (!student.passwordVerifier) return undefined;
  const valid = await verifyPasswordVerifier(password, student.passwordVerifier);
  return valid ? student : undefined;
}

export function setActiveParentStudent(studentId: string) {
  localStorage.setItem(ACTIVE_PARENT_KEY, studentId);
}

// Sign-out must release the session binding without wiping demo continuity —
// clearDemoContinuity erases every register, which is a reset, not a sign-out.
export function clearActiveParentStudent() {
  localStorage.removeItem(ACTIVE_PARENT_KEY);
}

export function getActiveParentStudent() {
  const id = localStorage.getItem(ACTIVE_PARENT_KEY);
  return getRegisteredStudents().find(student => student.id === id);
}

function attendanceIdentityKey(row: Pick<DemoAttendanceRecord, 'studentId' | 'rollNumber'>) {
  return row.studentId ? `student:${row.studentId}` : `roll:${row.rollNumber}`;
}

// Attribution must never invent a named human. Until 2026-12-24 every
// submission was hardcoded to 'Mike Wilson' — parents saw a fabricated staff
// member presented as the person coaching their child. The demo has no
// per-coach sign-in, so the only verifiably-true attribution is the staff
// surface the submission came through; a real coach identity can be plumbed
// through the optional parameter when teacher sign-in exists.
export function saveAttendanceSubmission(
  rows: Array<Omit<DemoAttendanceRecord, 'id' | 'date' | 'coach' | 'submittedAt' | 'sport'> & { sport?: string }>,
  coachName?: string,
) {
  migrateContinuityIdentities();
  const now = new Date();
  const date = localDateStamp(now);
  const attribution = (coachName ?? '').trim() || 'School coaching staff';
  const incoming = rows.map((row, index): DemoAttendanceRecord => ({
    ...row,
    sport: row.sport ?? 'Multi-sport',
    id: `att-${generateCryptoToken(8).toLowerCase()}-${index}`,
    date,
    coach: attribution,
    submittedAt: now.toISOString(),
  }));
  const incomingKeys = new Set(incoming.map(row => `${attendanceIdentityKey(row)}:${row.date}`));
  const retained = getDemoAttendanceRecords().filter(row => !incomingKeys.has(`${attendanceIdentityKey(row)}:${row.date}`));
  write(ATTENDANCE_KEY, [...incoming, ...retained]);
  return incoming;
}

export function getAttendanceForStudent(identity: Pick<DemoStudent, 'id' | 'name' | 'rollNumber'> | string) {
  if (typeof identity === 'string') {
    return getDemoAttendanceRecords().filter(row => row.studentName === identity);
  }
  return getDemoAttendanceRecords().filter(row => (
    row.studentId === identity.id || (!row.studentId && row.rollNumber === identity.rollNumber)
  ));
}

export function shareActivity(input: { title: string; description: string; batch: string; photos: string[] }) {
  const now = new Date();
  const activity: DemoActivity = {
    id: `act-${now.getTime().toString(36)}`,
    title: input.title,
    description: input.description,
    batch: input.batch,
    date: localDateStamp(now),
    photos: input.photos,
    status: 'shared',
    submittedAt: now.toISOString(),
  };
  write(ACTIVITIES_KEY, [activity, ...getSharedActivities()]);
  return activity;
}// Business dates are the school's LOCAL day — UTC stamping mislabels everything
// between local midnight and the UTC offset (5.5 hours of every Indian morning).
export const localDateStamp = (d: Date = new Date()): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};


