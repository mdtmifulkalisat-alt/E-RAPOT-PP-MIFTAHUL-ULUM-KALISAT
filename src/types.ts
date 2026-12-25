export type UserRole = 'admin' | 'kepala' | 'ustaz' | 'wali' | 'santri';
export type PortalRole = Exclude<UserRole, 'admin'>;

export interface PortalAccount {
  id: string;
  username: string;
  salt: string;
  passwordHash: string;
  displayName: string;
  role: PortalRole;
  linkedId: string;
}

export type Semester = 'Ganjil' | 'Genap';
export type Gender = 'L' | 'P';
export type StudentStatus = 'Aktif' | 'Lulus' | 'Pindah';
export type AkhlakGrade = 'A' | 'B' | 'C';
export type RecordType = 'Prestasi' | 'Pelanggaran';
export type ViewId =
  | 'dashboard'
  | 'students'
  | 'classes'
  | 'grades'
  | 'akhlak'
  | 'attendance'
  | 'raport'
  | 'settings';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  linkedId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SchoolSettings {
  schoolName: string;
  shortName: string;
  address: string;
  city: string;
  academicYear: string;
  semester: Semester;
  headmaster: string;
  raportLocked: boolean;
  seeded: boolean;
  updatedBy?: string;
  updatedAt?: unknown;
}

export interface Teacher {
  id: string;
  nip: string;
  name: string;
  gender: Gender;
  phone: string;
  specialty: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClassRoom {
  id: string;
  name: string;
  level: string;
  waliId: string;
  waliName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  kkm: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Student {
  id: string;
  nis: string;
  name: string;
  birthPlace: string;
  birthDate: string;
  gender: Gender;
  address: string;
  parentName: string;
  classId: string;
  status: StudentStatus;
  photoUrl: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Grade {
  id: string;
  studentId: string;
  subjectId: string;
  classId: string;
  semester: Semester;
  tugas: number;
  harian: number;
  uts: number;
  uas: number;
  praktik: number;
  finalScore: number;
  desc: string;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Akhlak {
  id: string;
  studentId: string;
  semester: Semester;
  guru: AkhlakGrade;
  ortu: AkhlakGrade;
  jamaah: AkhlakGrade;
  mengaji: AkhlakGrade;
  rapi: AkhlakGrade;
  sopan: AkhlakGrade;
  tanggung: AkhlakGrade;
  aktif: AkhlakGrade;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Attendance {
  id: string;
  studentId: string;
  semester: Semester;
  sakit: number;
  izin: number;
  alpa: number;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DisciplineRecord {
  id: string;
  studentId: string;
  studentName: string;
  type: RecordType;
  desc: string;
  points: number;
  date: string;
  createdBy: string;
  createdAt?: unknown;
}

export interface WaliNote {
  id: string;
  studentId: string;
  semester: Semester;
  note: string;
  decision: string;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  date: string;
  createdBy: string;
  createdAt?: unknown;
}

export interface AuditLog {
  id: string;
  time: string;
  user: string;
  action: string;
  actorUid: string;
  createdAt?: unknown;
}

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const MAX_LEN = {
  id: 128,
  email: 160,
  name: 120,
  schoolName: 150,
  shortName: 80,
  address: 240,
  city: 80,
  academicYear: 20,
  nip: 40,
  phone: 30,
  specialty: 120,
  className: 80,
  subjectCode: 16,
  subjectName: 100,
  nis: 40,
  birthPlace: 80,
  date: 20,
  photoUrl: 500,
  desc: 500,
  recordDesc: 300,
  note: 600,
  decision: 160,
  annTitle: 150,
  annBody: 800,
  auditAction: 300,
  auditTime: 30,
} as const;
