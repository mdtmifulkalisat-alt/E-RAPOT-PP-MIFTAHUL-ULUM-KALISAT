import {
  Akhlak,
  Announcement,
  Attendance,
  AuditLog,
  ClassRoom,
  DisciplineRecord,
  Grade,
  PortalAccount,
  PortalRole,
  SchoolSettings,
  Student,
  Subject,
  Teacher,
  WaliNote,
} from '../types';
import {
  buildSeedAkhlak,
  buildSeedAnnouncements,
  buildSeedAttendance,
  buildSeedGrades,
  buildSeedRecords,
  buildSeedWaliNotes,
  DEFAULT_SETTINGS,
  SEED_CLASSES,
  SEED_STUDENTS,
  SEED_SUBJECTS,
  SEED_TEACHERS,
  ALL_UPLOADED_SANTRI,
} from '../data/seedData';
import { formatNowTimestamp } from '../utils/academic';

const ACCOUNTS_KEY = 'eraport_ppmu_portal_accounts_v1';
const DATA_KEY = 'eraport_ppmu_portal_data_v1';
const PENDING_SYNC_KEY = 'eraport_ppmu_portal_pending_sync_v1';
const IMPORTED_ALL9_PORTAL_KEY = 'eraport_ppmu_portal_imported_all9_2026_v1';

export interface PortalWorkspaceData {
  settings: SchoolSettings;
  classes: ClassRoom[];
  subjects: Subject[];
  teachers: Teacher[];
  students: Student[];
  grades: Grade[];
  akhlak: Akhlak[];
  attendance: Attendance[];
  records: DisciplineRecord[];
  waliNotes: WaliNote[];
  announcements: Announcement[];
  auditLogs: AuditLog[];
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateSalt(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return bytesToHex(arr);
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export const INITIAL_PORTAL_CREDENTIALS: Array<{
  id: string;
  username: string;
  secret: string;
  displayName: string;
  role: PortalRole;
  linkedId: string;
}> = [
  { id: 'pa_kepala', username: 'kepala', secret: 'kepala123', displayName: 'KH. Ahmad Syafi’i, M.Pd.I', role: 'kepala', linkedId: '' },
  { id: 'pa_ustaz', username: 'ustaz', secret: 'ustaz123', displayName: 'Ust. Muhammad Ridwan', role: 'ustaz', linkedId: 't1' },
  { id: 'pa_wali', username: 'wali', secret: 'wali123', displayName: 'Ustazah Siti Aminah', role: 'wali', linkedId: 't2' },
  { id: 'pa_santri', username: 'santri', secret: 'santri123', displayName: 'Ahmad Fauzi', role: 'santri', linkedId: 's1' },
];

export async function loadPortalAccounts(): Promise<PortalAccount[]> {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PortalAccount[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter((a) =>
          ['kepala', 'ustaz', 'wali', 'santri'].includes(a.role)
        );
      }
    }
  } catch {
    // Re-seed below if storage is malformed
  }
  const seeded: PortalAccount[] = [];
  for (const item of INITIAL_PORTAL_CREDENTIALS) {
    const salt = generateSalt();
    const passwordHash = await hashPassword(item.secret, salt);
    seeded.push({
      id: item.id,
      username: item.username,
      salt,
      passwordHash,
      displayName: item.displayName,
      role: item.role,
      linkedId: item.linkedId,
    });
  }
  savePortalAccounts(seeded);
  return seeded;
}

export function savePortalAccounts(accounts: PortalAccount[]): void {
  const safe = accounts.filter((a) =>
    ['kepala', 'ustaz', 'wali', 'santri'].includes(a.role)
  );
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(safe));
}

export async function verifyPortalLogin(
  username: string,
  password: string,
  expectedRole?: PortalRole
): Promise<{ account: PortalAccount | null; error?: string }> {
  const cleanUser = username.trim().toLowerCase();
  if (!cleanUser || !password) {
    return { account: null, error: 'Username dan kata sandi wajib diisi.' };
  }
  if (cleanUser === 'admin') {
    return {
      account: null,
      error: 'Akun Administrator hanya dapat masuk menggunakan tombol Google di bawah.',
    };
  }

  const accounts = await loadPortalAccounts();
  const found = accounts.find((a) => a.username.toLowerCase() === cleanUser);
  if (!found) {
    return { account: null, error: 'Username atau kata sandi tidak sesuai.' };
  }

  const candidateHash = await hashPassword(password, found.salt);
  if (!constantTimeEqual(candidateHash, found.passwordHash)) {
    return { account: null, error: 'Username atau kata sandi tidak sesuai.' };
  }

  if (expectedRole && found.role !== expectedRole) {
    return {
      account: null,
      error: 'Akun ini terdaftar pada portal peran yang berbeda. Silakan pilih tab peran yang sesuai.',
    };
  }

  return { account: found };
}

export async function upsertPortalAccount(params: {
  id?: string;
  username: string;
  password?: string;
  displayName: string;
  role: PortalRole;
  linkedId: string;
}): Promise<PortalAccount[]> {
  const accounts = await loadPortalAccounts();
  const cleanUsername = params.username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
  if (!cleanUsername || cleanUsername === 'admin') {
    throw new Error('Username tidak valid atau dicadangkan khusus untuk login Google Admin.');
  }
  const duplicate = accounts.find(
    (a) => a.username.toLowerCase() === cleanUsername && a.id !== params.id
  );
  if (duplicate) {
    throw new Error(`Username "${cleanUsername}" sudah digunakan.`);
  }

  if (params.id) {
    const idx = accounts.findIndex((a) => a.id === params.id);
    if (idx >= 0) {
      let salt = accounts[idx].salt;
      let passwordHash = accounts[idx].passwordHash;
      if (params.password && params.password.trim().length > 0) {
        salt = generateSalt();
        passwordHash = await hashPassword(params.password, salt);
      }
      accounts[idx] = {
        ...accounts[idx],
        username: cleanUsername,
        salt,
        passwordHash,
        displayName: params.displayName.trim().slice(0, 120),
        role: params.role,
        linkedId: params.linkedId.trim(),
      };
      savePortalAccounts(accounts);
      return accounts;
    }
  }

  if (!params.password || params.password.trim().length < 4) {
    throw new Error('Kata sandi akun baru minimal 4 karakter.');
  }
  const salt = generateSalt();
  const passwordHash = await hashPassword(params.password, salt);
  accounts.push({
    id: `pa_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    username: cleanUsername,
    salt,
    passwordHash,
    displayName: params.displayName.trim().slice(0, 120),
    role: params.role,
    linkedId: params.linkedId.trim(),
  });
  savePortalAccounts(accounts);
  return accounts;
}

export async function removePortalAccount(id: string): Promise<PortalAccount[]> {
  const accounts = await loadPortalAccounts();
  const next = accounts.filter((a) => a.id !== id);
  savePortalAccounts(next);
  return next;
}

export function buildInitialPortalData(): PortalWorkspaceData {
  return {
    settings: { ...DEFAULT_SETTINGS, seeded: true },
    teachers: SEED_TEACHERS,
    classes: SEED_CLASSES,
    subjects: SEED_SUBJECTS,
    students: SEED_STUDENTS,
    grades: buildSeedGrades('portal_seed'),
    akhlak: buildSeedAkhlak('portal_seed'),
    attendance: buildSeedAttendance('portal_seed'),
    records: buildSeedRecords('portal_seed'),
    waliNotes: buildSeedWaliNotes('portal_seed'),
    announcements: buildSeedAnnouncements('portal_seed'),
    auditLogs: [
      {
        id: 'l_init',
        time: formatNowTimestamp(),
        user: 'Sistem Pondok',
        action: 'Data awal portal PP Miftahul Ulum Kalisat siap digunakan',
        actorUid: 'portal_seed',
      },
    ],
  };
}

export function loadPortalData(): PortalWorkspaceData {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PortalWorkspaceData;
      if (parsed && parsed.settings && Array.isArray(parsed.students)) {
        const legacy3Names = new Set(['VII-A (Ula)', 'VIII-A (Wustho)', 'IX-A (Ulya)']);
        const legacy6Names = new Set([
          '1 Awaliyah',
          '2 Awaliyah',
          '3 Awaliyah',
          '1 Wustho',
          '2 Wustho',
          '3 Wustho',
        ]);
        let changed = false;
        const shouldMigrateClasses =
          !Array.isArray(parsed.classes) ||
          parsed.classes.length === 0 ||
          (parsed.classes.length === 3 && parsed.classes.every((c) => legacy3Names.has(c.name))) ||
          (parsed.classes.length === 6 && parsed.classes.every((c) => legacy6Names.has(c.name)));
        if (shouldMigrateClasses) {
          parsed.classes = SEED_CLASSES;
          changed = true;
        }
        if (localStorage.getItem(IMPORTED_ALL9_PORTAL_KEY) !== 'true') {
          const existingClassNis = new Set(parsed.students.map((s) => `${s.classId}|${s.nis}`));
          const existingIds = new Set(parsed.students.map((s) => s.id));
          const toAdd = ALL_UPLOADED_SANTRI.filter(
            (s) => !existingClassNis.has(`${s.classId}|${s.nis}`) && !existingIds.has(s.id)
          );
          if (toAdd.length > 0) {
            parsed.students = [...parsed.students, ...toAdd].sort((a, b) =>
              a.nis.localeCompare(b.nis)
            );
            changed = true;
          }
          localStorage.setItem(IMPORTED_ALL9_PORTAL_KEY, 'true');
        }
        if (changed) {
          localStorage.setItem(DATA_KEY, JSON.stringify(parsed));
        }
        return parsed;
      }
    }
  } catch {
    // fallback to seed below
  }
  const seeded = buildInitialPortalData();
  localStorage.setItem(DATA_KEY, JSON.stringify(seeded));
  return seeded;
}

export function savePortalData(
  data: PortalWorkspaceData,
  options?: { markPendingSync?: boolean }
): void {
  localStorage.setItem(DATA_KEY, JSON.stringify(data));
  if (options?.markPendingSync) {
    localStorage.setItem(PENDING_SYNC_KEY, 'true');
  }
}

export function hasPendingPortalSync(): boolean {
  return localStorage.getItem(PENDING_SYNC_KEY) === 'true';
}

export function clearPendingPortalSync(): void {
  localStorage.removeItem(PENDING_SYNC_KEY);
}

export function appendPortalAudit(
  logs: AuditLog[],
  actorUid: string,
  user: string,
  action: string
): AuditLog[] {
  const entry: AuditLog = {
    id: `l_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    time: formatNowTimestamp(),
    user,
    action,
    actorUid,
  };
  return [entry, ...logs].slice(0, 100);
}
