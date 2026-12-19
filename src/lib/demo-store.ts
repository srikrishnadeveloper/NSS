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
  amount: string;
  status: 'paid' | 'not_paid' | 'upcoming';
  date: string;
  method: string;
}

export interface DemoWhatsAppLog {
  id: string;
  studentName: string;
  message: string;
  status: 'pending';
  date: string;
}

export interface DemoAttendanceRecord {
  id: string;
  studentName: string;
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

export async function registerStudent(input: StudentRegistrationInput, credentials: { username: string; password: string }) {
  const students = getRegisteredStudents();
  const createdAt = new Date().toISOString();
  const sport = titleCase(input.interestedGame);
  const passwordVerifier = await createPasswordVerifier(credentials.password);
  const student: DemoStudent = {
    id: `stu-${Date.now().toString(36)}`,
    rollNumber: `S${String(101 + students.length).padStart(3, '0')}`,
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
    amount: student.feePlan.includes('$200') ? '$200' : student.feePlan.includes('$150') ? '$150' : '$40',
    status: 'upcoming',
    date: createdAt.slice(0, 10),
    method: 'Registration invoice',
  };
  write(PAYMENTS_KEY, [payment, ...getDemoPaymentLogs()]);

  const whatsapp: DemoWhatsAppLog = {
    id: `wa-${student.id}`,
    studentName: student.name,
    message: `Welcome message queued for ${student.name}'s parent with portal credentials`,
    status: 'pending',
    date: createdAt.slice(0, 10),
  };
  write(WHATSAPP_KEY, [whatsapp, ...getDemoWhatsAppLogs()]);
  return student;
}

export function markStudentPaymentPaid(studentName: string, method = 'Demo UPI payment') {
  const payments = getDemoPaymentLogs();
  const index = payments.findIndex(row => row.studentName === studentName && row.status !== 'paid');
  const today = new Date().toISOString().slice(0, 10);

  if (index === -1) {
    if (payments.some(row => row.studentName === studentName)) return null;
    const created: DemoPaymentLog = {
      id: `pay-demo-${Date.now().toString(36)}`,
      studentName,
      amount: '$150',
      status: 'paid',
      method,
      date: today,
    };
    write(PAYMENTS_KEY, [created, ...payments]);
    syncStudentPaymentStatus(studentName);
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
  syncStudentPaymentStatus(studentName);
  return updated;
}

function syncStudentPaymentStatus(studentName: string) {
  const students = getRegisteredStudents();
  const index = students.findIndex(student => student.name === studentName);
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

export function getActiveParentStudent() {
  const id = localStorage.getItem(ACTIVE_PARENT_KEY);
  return getRegisteredStudents().find(student => student.id === id);
}

export function saveAttendanceSubmission(rows: Array<Omit<DemoAttendanceRecord, 'id' | 'date' | 'coach' | 'submittedAt' | 'sport'> & { sport?: string }>) {
  const now = new Date();
  const date = now.toISOString().slice(0, 10);
  const incoming = rows.map((row, index): DemoAttendanceRecord => ({
    ...row,
    sport: row.sport ?? 'Multi-sport',
    id: `att-${now.getTime().toString(36)}-${index}`,
    date,
    coach: 'Mike Wilson',
    submittedAt: now.toISOString(),
  }));
  const incomingKeys = new Set(incoming.map(row => `${row.studentName}:${row.date}`));
  const retained = getDemoAttendanceRecords().filter(row => !incomingKeys.has(`${row.studentName}:${row.date}`));
  write(ATTENDANCE_KEY, [...incoming, ...retained]);
  return incoming;
}

export function getAttendanceForStudent(studentName: string) {
  return getDemoAttendanceRecords().filter(row => row.studentName === studentName);
}

export function shareActivity(input: { title: string; description: string; batch: string; photos: string[] }) {
  const now = new Date();
  const activity: DemoActivity = {
    id: `act-${now.getTime().toString(36)}`,
    title: input.title,
    description: input.description,
    batch: input.batch,
    date: now.toISOString().slice(0, 10),
    photos: input.photos,
    status: 'shared',
    submittedAt: now.toISOString(),
  };
  write(ACTIVITIES_KEY, [activity, ...getSharedActivities()]);
  return activity;
}
