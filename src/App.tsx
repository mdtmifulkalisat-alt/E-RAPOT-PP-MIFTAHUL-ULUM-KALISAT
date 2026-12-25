import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  Bell,
  BookOpen,
  ClipboardCheck,
  Heart,
  LayoutDashboard,
  Lock,
  LockOpen,
  LogOut,
  Menu,
  Printer,
  School,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { auth, googleProvider } from './firebase';
import {
  addAnnouncementDoc,
  addRecordDoc,
  deleteAnnouncementDoc,
  deleteClassDoc,
  deleteRecordDoc,
  deleteStudentDoc,
  deleteSubjectDoc,
  deleteTeacherDoc,
  ensureUserProfile,
  LoadedWorkspace,
  loadWorkspace,
  makeSafeId,
  restoreFromBackup,
  saveAkhlakDoc,
  saveAttendanceDoc,
  saveClassDoc,
  saveGradeDoc,
  saveSettings,
  saveStudentDoc,
  saveSubjectDoc,
  saveTeacherDoc,
  saveWaliNoteDoc,
  seedSampleDatabase,
  toggleRaportLockDoc,
  updateUserRoleDoc,
} from './services/db';
import {
  appendPortalAudit,
  clearPendingPortalSync,
  hasPendingPortalSync,
  loadPortalAccounts,
  loadPortalData,
  PortalWorkspaceData,
  removePortalAccount,
  savePortalData,
  upsertPortalAccount,
  verifyPortalLogin,
} from './services/portalAuth';
import {
  Akhlak,
  ClassRoom,
  DisciplineRecord,
  PortalAccount,
  PortalRole,
  SchoolSettings,
  Student,
  Subject,
  Teacher,
  ToastItem,
  UserProfile,
  UserRole,
  ViewId,
} from './types';
import { DEFAULT_SETTINGS } from './data/seedData';
import {
  calcFinalScore,
  clampInt,
  clampScore,
  downloadFile,
  getInitials,
  getRoleLabel,
  todayIso,
} from './utils/academic';
import { LoginScreen } from './components/LoginScreen';
import { DashboardView } from './components/DashboardView';
import { StudentsView } from './components/StudentsView';
import { ClassesView } from './components/ClassesView';
import { GradesView } from './components/GradesView';
import { AkhlakView } from './components/AkhlakView';
import { AttendanceView } from './components/AttendanceView';
import { RaportView } from './components/RaportView';
import { SettingsView } from './components/SettingsView';
import { PesantrenLogo } from './components/PesantrenLogo';
import { ConfirmModal, Modal, SkeletonTable, ToastContainer } from './components/UI';

const NAV_ITEMS: {
  id: ViewId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}[] = [
  { id: 'dashboard', label: 'Dashboard Utama', icon: LayoutDashboard, roles: ['admin', 'kepala', 'ustaz', 'wali', 'santri'] },
  { id: 'students', label: 'Data Santri', icon: Users, roles: ['admin', 'kepala', 'wali'] },
  { id: 'classes', label: 'Kelas & Mapel', icon: School, roles: ['admin', 'kepala'] },
  { id: 'grades', label: 'Penilaian Akademik', icon: BookOpen, roles: ['admin', 'kepala', 'ustaz', 'wali'] },
  { id: 'akhlak', label: 'Akhlak & Disiplin', icon: Heart, roles: ['admin', 'kepala', 'ustaz', 'wali'] },
  { id: 'attendance', label: 'Kehadiran & Poin', icon: ClipboardCheck, roles: ['admin', 'kepala', 'ustaz', 'wali', 'santri'] },
  { id: 'raport', label: 'Cetak E-Raport', icon: Printer, roles: ['admin', 'kepala', 'ustaz', 'wali', 'santri'] },
  { id: 'settings', label: 'Pengaturan', icon: Settings, roles: ['admin', 'kepala'] },
];

const EMPTY_WORKSPACE: LoadedWorkspace = {
  settings: DEFAULT_SETTINGS,
  settingsExist: false,
  classes: [],
  subjects: [],
  teachers: [],
  students: [],
  grades: [],
  akhlak: [],
  attendance: [],
  records: [],
  waliNotes: [],
  announcements: [],
  auditLogs: [],
  userProfiles: [],
};

type ActiveSession =
  | { mode: 'google_admin'; profile: UserProfile }
  | { mode: 'portal_user'; account: PortalAccount };

function workspaceToPortalData(ws: LoadedWorkspace): PortalWorkspaceData {
  return {
    settings: ws.settings,
    classes: ws.classes,
    subjects: ws.subjects,
    teachers: ws.teachers,
    students: ws.students,
    grades: ws.grades,
    akhlak: ws.akhlak,
    attendance: ws.attendance,
    records: ws.records,
    waliNotes: ws.waliNotes,
    announcements: ws.announcements,
    auditLogs: ws.auditLogs,
  };
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [previewRole, setPreviewRole] = useState<UserRole | null>(null);
  const [portalAccounts, setPortalAccounts] = useState<PortalAccount[]>([]);
  const [pendingSync, setPendingSync] = useState(false);

  const [workspace, setWorkspace] = useState<LoadedWorkspace>(EMPTY_WORKSPACE);
  const [dataLoading, setDataLoading] = useState(false);
  const [view, setView] = useState<ViewId>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    danger?: boolean;
    onConfirm: () => void;
  }>({ open: false, title: '', message: '', onConfirm: () => {} });

  const addToast = useCallback((message: string, type: ToastItem['type'] = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshCloudData = useCallback(
    async (adminProfile: UserProfile) => {
      setDataLoading(true);
      try {
        const [ws, accts] = await Promise.all([
          loadWorkspace(adminProfile),
          loadPortalAccounts(),
        ]);
        setWorkspace(ws);
        setPortalAccounts(accts);
        const pending = hasPendingPortalSync();
        setPendingSync(pending);
        // Mirror latest cloud snapshot for outer portal ONLY when there are no pending local portal edits
        if (!pending && ws.students.length > 0) {
          savePortalData(workspaceToPortalData(ws), { markPendingSync: false });
        }
      } catch (error) {
        console.error(error);
        addToast('Gagal memuat data dari server database.', 'error');
      } finally {
        setDataLoading(false);
      }
    },
    [addToast]
  );

  const loadPortalWorkspaceIntoState = useCallback(() => {
    const data = loadPortalData();
    setWorkspace({
      ...data,
      settingsExist: true,
      userProfiles: [],
    });
  }, []);

  // Pre-seed outer portal accounts silently so Portal Luar is ready immediately
  useEffect(() => {
    void loadPortalAccounts().then(setPortalAccounts);
  }, []);

  // Listen to Firebase Google Auth strictly for Admin access
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setSession((prev) => (prev?.mode === 'portal_user' ? prev : null));
        setPreviewRole(null);
        setAuthReady(true);
        return;
      }
      try {
        const p = await ensureUserProfile(
          user.uid,
          user.email || '',
          user.displayName || '',
          user.emailVerified
        );
        if (p.role !== 'admin') {
          await signOut(auth);
          setSession(null);
          setLoginError(
            'Akses Google dikhususkan untuk Administrator Sistem. Untuk Kepala Pondok, Ustaz/Ustazah, Wali Kelas, atau Orang Tua/Santri, silakan masuk melalui Portal Luar di atas.'
          );
          setAuthReady(true);
          return;
        }
        setLoginError(null);
        setSession({ mode: 'google_admin', profile: p });
        setAuthReady(true);
        await refreshCloudData(p);
      } catch (error) {
        console.error(error);
        setLoginError('Gagal memverifikasi akun Google Administrator.');
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [refreshCloudData]);

  const isGoogleAdmin = session?.mode === 'google_admin';
  const baseRole: UserRole =
    session?.mode === 'google_admin'
      ? 'admin'
      : session?.account.role || 'santri';
  const effectiveRole: UserRole =
    isGoogleAdmin && previewRole ? previewRole : baseRole;
  const activeDisplayName =
    session?.mode === 'google_admin'
      ? session.profile.displayName
      : session?.account.displayName || '';
  const activeActorId =
    session?.mode === 'google_admin'
      ? session.profile.uid
      : session?.account.id || 'portal';
  const linkedStudentId =
    session?.mode === 'portal_user' && session.account.role === 'santri'
      ? session.account.linkedId
      : '';

  // For Santri/Orang Tua outer portal, scope visible students/records strictly to their linked student
  const scopedStudents = useMemo(() => {
    if (effectiveRole === 'santri' && linkedStudentId) {
      return workspace.students.filter((s) => s.id === linkedStudentId);
    }
    if (effectiveRole === 'santri' && !isGoogleAdmin) {
      return [];
    }
    return workspace.students;
  }, [workspace.students, effectiveRole, linkedStudentId, isGoogleAdmin]);

  const scopedGrades = useMemo(() => {
    if (effectiveRole === 'santri' && linkedStudentId) {
      return workspace.grades.filter((g) => g.studentId === linkedStudentId);
    }
    return workspace.grades;
  }, [workspace.grades, effectiveRole, linkedStudentId]);

  const scopedAkhlak = useMemo(() => {
    if (effectiveRole === 'santri' && linkedStudentId) {
      return workspace.akhlak.filter((a) => a.studentId === linkedStudentId);
    }
    return workspace.akhlak;
  }, [workspace.akhlak, effectiveRole, linkedStudentId]);

  const scopedAttendance = useMemo(() => {
    if (effectiveRole === 'santri' && linkedStudentId) {
      return workspace.attendance.filter((a) => a.studentId === linkedStudentId);
    }
    return workspace.attendance;
  }, [workspace.attendance, effectiveRole, linkedStudentId]);

  const scopedRecords = useMemo(() => {
    if (effectiveRole === 'santri' && linkedStudentId) {
      return workspace.records.filter((r) => r.studentId === linkedStudentId);
    }
    return workspace.records;
  }, [workspace.records, effectiveRole, linkedStudentId]);

  const scopedWaliNotes = useMemo(() => {
    if (effectiveRole === 'santri' && linkedStudentId) {
      return workspace.waliNotes.filter((w) => w.studentId === linkedStudentId);
    }
    return workspace.waliNotes;
  }, [workspace.waliNotes, effectiveRole, linkedStudentId]);

  const allowedNav = useMemo(
    () => NAV_ITEMS.filter((item) => item.roles.includes(effectiveRole)),
    [effectiveRole]
  );

  useEffect(() => {
    if (session && !allowedNav.some((item) => item.id === view)) {
      setView('dashboard');
    }
  }, [session, allowedNav, view]);

  function commitPortalMutation(nextData: PortalWorkspaceData, logAction?: string) {
    const updated: PortalWorkspaceData = logAction
      ? {
          ...nextData,
          auditLogs: appendPortalAudit(
            nextData.auditLogs,
            activeActorId,
            activeDisplayName,
            logAction
          ),
        }
      : nextData;
    savePortalData(updated, { markPendingSync: true });
    setWorkspace({ ...updated, settingsExist: true, userProfiles: [] });
  }

  async function handleGoogleLogin() {
    setGoogleLoading(true);
    setLoginError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      addToast('Berhasil masuk sebagai Administrator.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setLoginError('Jendela login Google ditutup sebelum selesai.');
      } else {
        setLoginError('Gagal masuk dengan Google. Pastikan popup tidak diblokir browser.');
      }
    } finally {
      setGoogleLoading(false);
    }
  }

  async function handlePortalLogin(
    username: string,
    password: string,
    expectedRole?: PortalRole
  ) {
    setPortalLoading(true);
    setLoginError(null);
    try {
      const { account, error } = await verifyPortalLogin(username, password, expectedRole);
      if (!account) {
        setLoginError(error || 'Username atau kata sandi tidak sesuai.');
        return;
      }
      // If a Google admin was signed in, sign out cleanly before switching to outer portal session
      if (auth.currentUser) {
        await signOut(auth);
      }
      setSession({ mode: 'portal_user', account });
      setPreviewRole(null);
      setView('dashboard');
      loadPortalWorkspaceIntoState();
      addToast(`Selamat datang, ${account.displayName}!`);
    } finally {
      setPortalLoading(false);
    }
  }

  function handleLogout() {
    setConfirmState({
      open: true,
      title: 'Keluar Aplikasi',
      message: 'Apakah Anda yakin ingin keluar dari sesi ini?',
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        if (session?.mode === 'google_admin') {
          await signOut(auth);
        }
        setSession(null);
        setPreviewRole(null);
        setWorkspace(EMPTY_WORKSPACE);
        setView('dashboard');
        setLoginError(null);
        addToast('Anda telah keluar dari sistem.', 'info');
      },
    });
  }

  function navigate(nextView: ViewId) {
    setView(nextView);
    setSidebarOpen(false);
  }

  // ==================== MUTATION HANDLERS ====================
  async function handleSaveStudent(
    data: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>,
    id: string | null
  ) {
    if (!session || session.mode !== 'google_admin') {
      addToast('Hanya Administrator Google yang dapat mengubah data santri.', 'error');
      return;
    }
    await saveStudentDoc(data, id, session.profile.uid, session.profile.displayName);
    await refreshCloudData(session.profile);
    addToast('Data santri berhasil disimpan.');
  }

  async function handleDeleteStudent(s: Student) {
    if (!session || session.mode !== 'google_admin') return;
    setConfirmState({
      open: true,
      title: 'Hapus Santri',
      message: `Hapus data santri ${s.name}?`,
      danger: true,
      onConfirm: async () => {
        setConfirmState((st) => ({ ...st, open: false }));
        await deleteStudentDoc(s.id, s.name, session.profile.uid, session.profile.displayName);
        await refreshCloudData(session.profile);
        addToast('Data santri dihapus.', 'info');
      },
    });
  }

  async function handleAddClass(data: Omit<ClassRoom, 'id' | 'createdAt' | 'updatedAt'>) {
    if (!session || session.mode !== 'google_admin') return;
    await saveClassDoc(data, session.profile.uid, session.profile.displayName);
    await refreshCloudData(session.profile);
    addToast('Kelas baru berhasil ditambahkan.');
  }

  async function handleDeleteClass(c: ClassRoom) {
    if (!session || session.mode !== 'google_admin') return;
    setConfirmState({
      open: true,
      title: 'Hapus Kelas',
      message: `Yakin hapus kelas ${c.name}?`,
      danger: true,
      onConfirm: async () => {
        setConfirmState((st) => ({ ...st, open: false }));
        await deleteClassDoc(c.id, c.name, session.profile.uid, session.profile.displayName);
        await refreshCloudData(session.profile);
        addToast('Kelas dihapus.', 'info');
      },
    });
  }

  async function handleAddTeacher(data: Omit<Teacher, 'id' | 'createdAt' | 'updatedAt'>) {
    if (!session || session.mode !== 'google_admin') return;
    await saveTeacherDoc(data, session.profile.uid, session.profile.displayName);
    await refreshCloudData(session.profile);
    addToast('Pengajar baru berhasil ditambahkan.');
  }

  async function handleDeleteTeacher(t: Teacher) {
    if (!session || session.mode !== 'google_admin') return;
    setConfirmState({
      open: true,
      title: 'Hapus Pengajar',
      message: `Yakin hapus data pengajar ${t.name}?`,
      danger: true,
      onConfirm: async () => {
        setConfirmState((st) => ({ ...st, open: false }));
        await deleteTeacherDoc(t.id, t.name, session.profile.uid, session.profile.displayName);
        await refreshCloudData(session.profile);
        addToast('Data pengajar dihapus.', 'info');
      },
    });
  }

  async function handleAddSubject(data: Omit<Subject, 'id' | 'createdAt' | 'updatedAt'>) {
    if (!session || session.mode !== 'google_admin') return;
    await saveSubjectDoc(data, session.profile.uid, session.profile.displayName);
    await refreshCloudData(session.profile);
    addToast('Mata pelajaran berhasil ditambahkan.');
  }

  async function handleDeleteSubject(m: Subject) {
    if (!session || session.mode !== 'google_admin') return;
    setConfirmState({
      open: true,
      title: 'Hapus Mata Pelajaran',
      message: `Yakin hapus mata pelajaran ${m.name}?`,
      danger: true,
      onConfirm: async () => {
        setConfirmState((st) => ({ ...st, open: false }));
        await deleteSubjectDoc(m.id, m.name, session.profile.uid, session.profile.displayName);
        await refreshCloudData(session.profile);
        addToast('Mata pelajaran dihapus.', 'info');
      },
    });
  }

  async function handleSaveGrade(params: {
    studentId: string;
    studentName: string;
    subjectId: string;
    subjectName: string;
    classId: string;
    tugas: number;
    harian: number;
    uts: number;
    uas: number;
    praktik: number;
    desc: string;
    exists: boolean;
  }) {
    if (!session) return;
    if (session.mode === 'google_admin') {
      const score = await saveGradeDoc(
        { ...params, semester: workspace.settings.semester },
        session.profile.uid,
        session.profile.displayName
      );
      await refreshCloudData(session.profile);
      addToast(`Nilai ${params.studentName} disimpan (Akhir: ${score}).`);
      return;
    }

    // Outer portal (ustaz, wali, kepala)
    const id = `${params.studentId}_${params.subjectId}_${workspace.settings.semester}`;
    const tugas = clampScore(params.tugas);
    const harian = clampScore(params.harian);
    const uts = clampScore(params.uts);
    const uas = clampScore(params.uas);
    const praktik = clampScore(params.praktik);
    const finalScore = calcFinalScore({ tugas, harian, uts, uas, praktik });
    const nextGrades = workspace.grades.filter((g) => g.id !== id);
    nextGrades.push({
      id,
      studentId: params.studentId,
      subjectId: params.subjectId,
      classId: params.classId,
      semester: workspace.settings.semester,
      tugas,
      harian,
      uts,
      uas,
      praktik,
      finalScore,
      desc: params.desc,
      updatedBy: activeActorId,
    });
    commitPortalMutation(
      { ...workspaceToPortalData(workspace), grades: nextGrades },
      `Input nilai ${params.subjectName} untuk ${params.studentName} (Akhir: ${finalScore})`
    );
    addToast(`Nilai ${params.studentName} disimpan di portal (Akhir: ${finalScore}).`);
  }

  async function handleSaveAkhlak(
    data: Omit<Akhlak, 'id' | 'createdAt' | 'updatedAt' | 'updatedBy'>,
    studentName: string,
    exists: boolean
  ) {
    if (!session) return;
    if (session.mode === 'google_admin') {
      await saveAkhlakDoc(data, studentName, exists, session.profile.uid, session.profile.displayName);
      await refreshCloudData(session.profile);
      addToast('Penilaian akhlak disimpan.');
      return;
    }

    const id = `${data.studentId}_${data.semester}`;
    const nextAkhlak = workspace.akhlak.filter((a) => a.id !== id);
    nextAkhlak.push({ ...data, id, updatedBy: activeActorId });
    commitPortalMutation(
      { ...workspaceToPortalData(workspace), akhlak: nextAkhlak },
      `Memperbarui nilai akhlak ${studentName}`
    );
    addToast('Penilaian akhlak disimpan di portal.');
  }

  async function handleSaveAttendance(
    data: { studentId: string; sakit: number; izin: number; alpa: number },
    studentName: string,
    exists: boolean
  ) {
    if (!session) return;
    if (session.mode === 'google_admin') {
      await saveAttendanceDoc(
        { ...data, semester: workspace.settings.semester },
        studentName,
        exists,
        session.profile.uid,
        session.profile.displayName
      );
      await refreshCloudData(session.profile);
      addToast('Rekap kehadiran diperbarui.');
      return;
    }

    const id = `${data.studentId}_${workspace.settings.semester}`;
    const nextAtt = workspace.attendance.filter((a) => a.id !== id);
    nextAtt.push({
      id,
      studentId: data.studentId,
      semester: workspace.settings.semester,
      sakit: clampInt(data.sakit),
      izin: clampInt(data.izin),
      alpa: clampInt(data.alpa),
      updatedBy: activeActorId,
    });
    commitPortalMutation(
      { ...workspaceToPortalData(workspace), attendance: nextAtt },
      `Memperbarui kehadiran santri ${studentName}`
    );
    addToast('Rekap kehadiran disimpan di portal.');
  }

  async function handleAddRecord(data: Omit<DisciplineRecord, 'id' | 'createdAt' | 'createdBy'>) {
    if (!session) return;
    if (session.mode === 'google_admin') {
      await addRecordDoc(data, session.profile.uid, session.profile.displayName);
      await refreshCloudData(session.profile);
      addToast(`Catatan ${data.type.toLowerCase()} ditambahkan.`);
      return;
    }

    const absPts = Math.min(500, Math.abs(Math.round(data.points)));
    const nextRecords: DisciplineRecord[] = [
      {
        id: makeSafeId('r'),
        studentId: data.studentId,
        studentName: data.studentName,
        type: data.type,
        desc: data.desc,
        points: data.type === 'Prestasi' ? absPts : -absPts,
        date: data.date || todayIso(),
        createdBy: activeActorId,
      },
      ...workspace.records,
    ];
    commitPortalMutation(
      { ...workspaceToPortalData(workspace), records: nextRecords },
      `Menambah catatan ${data.type}: ${data.studentName}`
    );
    addToast(`Catatan ${data.type.toLowerCase()} ditambahkan di portal.`);
  }

  async function handleDeleteRecord(id: string) {
    if (!session) return;
    if (session.mode === 'google_admin') {
      await deleteRecordDoc(id, session.profile.uid, session.profile.displayName);
      await refreshCloudData(session.profile);
      addToast('Catatan poin dihapus.', 'info');
      return;
    }

    const nextRecords = workspace.records.filter((r) => r.id !== id);
    commitPortalMutation(
      { ...workspaceToPortalData(workspace), records: nextRecords },
      'Menghapus catatan poin kedisiplinan'
    );
    addToast('Catatan poin dihapus.', 'info');
  }

  async function handleSaveWaliNote(
    data: { studentId: string; note: string; decision: string },
    studentName: string,
    exists: boolean
  ) {
    if (!session) return;
    if (session.mode === 'google_admin') {
      await saveWaliNoteDoc(
        { ...data, semester: workspace.settings.semester },
        studentName,
        exists,
        session.profile.uid,
        session.profile.displayName
      );
      await refreshCloudData(session.profile);
      addToast('Catatan wali kelas disimpan.');
      return;
    }

    const id = `${data.studentId}_${workspace.settings.semester}`;
    const nextNotes = workspace.waliNotes.filter((w) => w.id !== id);
    nextNotes.push({
      id,
      studentId: data.studentId,
      semester: workspace.settings.semester,
      note: data.note,
      decision: data.decision,
      updatedBy: activeActorId,
    });
    commitPortalMutation(
      { ...workspaceToPortalData(workspace), waliNotes: nextNotes },
      `Memperbarui catatan wali kelas ${studentName}`
    );
    addToast('Catatan wali kelas disimpan di portal.');
  }

  async function handleAddAnnouncement(title: string, body: string) {
    if (!session) return;
    if (session.mode === 'google_admin') {
      await addAnnouncementDoc(title, body, session.profile.uid, session.profile.displayName);
      await refreshCloudData(session.profile);
      addToast('Pengumuman berhasil ditambahkan.');
      return;
    }

    const nextAnns = [
      {
        id: makeSafeId('a'),
        title,
        body,
        date: todayIso(),
        createdBy: activeActorId,
      },
      ...workspace.announcements,
    ];
    commitPortalMutation(
      { ...workspaceToPortalData(workspace), announcements: nextAnns },
      `Menambah pengumuman: ${title}`
    );
    addToast('Pengumuman ditambahkan di portal.');
  }

  async function handleDeleteAnnouncement(id: string) {
    if (!session) return;
    setConfirmState({
      open: true,
      title: 'Hapus Pengumuman',
      message: 'Hapus pengumuman pondok ini?',
      danger: true,
      onConfirm: async () => {
        setConfirmState((st) => ({ ...st, open: false }));
        if (session.mode === 'google_admin') {
          await deleteAnnouncementDoc(id, session.profile.uid, session.profile.displayName);
          await refreshCloudData(session.profile);
        } else {
          const nextAnns = workspace.announcements.filter((a) => a.id !== id);
          commitPortalMutation(
            { ...workspaceToPortalData(workspace), announcements: nextAnns },
            'Menghapus pengumuman pondok'
          );
        }
        addToast('Pengumuman dihapus.', 'info');
      },
    });
  }

  async function handleSaveSettings(
    settings: Omit<SchoolSettings, 'updatedAt' | 'updatedBy'>
  ) {
    if (!session || session.mode !== 'google_admin') return;
    await saveSettings(settings, session.profile.uid, session.profile.displayName, workspace.settingsExist);
    await refreshCloudData(session.profile);
    addToast('Pengaturan pondok disimpan.');
  }

  async function handleToggleLock() {
    if (!session) return;
    const nextLocked = !workspace.settings.raportLocked;
    if (session.mode === 'google_admin') {
      await toggleRaportLockDoc(
        nextLocked,
        session.profile.uid,
        session.profile.displayName,
        workspace.settings,
        workspace.settingsExist
      );
      await refreshCloudData(session.profile);
    } else if (session.account.role === 'kepala') {
      commitPortalMutation(
        {
          ...workspaceToPortalData(workspace),
          settings: { ...workspace.settings, raportLocked: nextLocked },
        },
        nextLocked ? 'Mengunci & mengesahkan rapor' : 'Membuka kunci rapor'
      );
    }
    addToast(
      nextLocked ? 'Rapor berhasil disahkan dan dikunci.' : 'Kunci rapor dibuka kembali.',
      'info'
    );
  }

  async function handleSeedSample() {
    if (!session || session.mode !== 'google_admin') return;
    setConfirmState({
      open: true,
      title: 'Muat Data Contoh Awal',
      message:
        'Data contoh awal PP Miftahul Ulum Kalisat (santri, pengajar, kelas, mapel, nilai, akhlak, kehadiran, dan pengumuman) akan ditulis ke database cloud dan portal luar. Lanjutkan?',
      onConfirm: async () => {
        setConfirmState((st) => ({ ...st, open: false }));
        await seedSampleDatabase(session.profile.uid, session.profile.displayName);
        clearPendingPortalSync();
        await refreshCloudData(session.profile);
        addToast('Data contoh PP Miftahul Ulum Kalisat berhasil dimuat.');
      },
    });
  }

  async function handleSyncPortalToCloud() {
    if (!session || session.mode !== 'google_admin') return;
    try {
      const portalData = loadPortalData();
      await restoreFromBackup(portalData, session.profile.uid, session.profile.displayName);
      clearPendingPortalSync();
      await refreshCloudData(session.profile);
      addToast('Perubahan dari Portal Luar berhasil disinkronkan ke cloud.');
    } catch (error) {
      console.error(error);
      addToast('Gagal menyinkronkan data ke cloud. Silakan coba lagi.', 'error');
    }
  }

  function handleBackupJSON() {
    const backup = workspaceToPortalData(workspace);
    downloadFile(
      `Backup_ERaport_PPMU_${todayIso()}.json`,
      JSON.stringify(backup, null, 2),
      'application/json'
    );
    addToast('File backup JSON berhasil diunduh.');
  }

  async function handleRestoreJSON(file: File) {
    if (!session || session.mode !== 'google_admin') return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.students)) {
        addToast('Format file backup JSON tidak valid.', 'error');
        return;
      }
      await restoreFromBackup(parsed, session.profile.uid, session.profile.displayName);
      clearPendingPortalSync();
      await refreshCloudData(session.profile);
      addToast('Database berhasil dipulihkan dari file JSON.');
    } catch {
      addToast('Gagal memulihkan database dari file JSON.', 'error');
    }
  }

  async function handleUpdateUserRole(
    targetUid: string,
    nextRole: UserRole,
    linkedId: string,
    targetName: string
  ) {
    if (!session || session.mode !== 'google_admin') return;
    await updateUserRoleDoc(
      targetUid,
      nextRole,
      linkedId,
      targetName,
      session.profile.uid,
      session.profile.displayName
    );
    await refreshCloudData(session.profile);
    addToast(`Hak akses ${targetName} diperbarui.`);
  }

  async function handleUpsertPortalAccount(params: {
    id?: string;
    username: string;
    password?: string;
    displayName: string;
    role: PortalRole;
    linkedId: string;
  }) {
    const next = await upsertPortalAccount(params);
    setPortalAccounts(next);
    addToast(`Akun portal "${params.username.trim().toLowerCase()}" disimpan.`);
  }

  async function handleDeletePortalAccount(id: string, displayName: string) {
    setConfirmState({
      open: true,
      title: 'Hapus Akun Portal',
      message: `Hapus akun portal luar milik ${displayName}?`,
      danger: true,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        const next = await removePortalAccount(id);
        setPortalAccounts(next);
        addToast('Akun portal dihapus.', 'info');
      },
    });
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#f4f7f5] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <PesantrenLogo className="w-12 h-12 mx-auto" variant="dark" />
          <p className="text-sm font-medium text-slate-600">
            Memuat E-Raport PP Miftahul Ulum Kalisat...
          </p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        <LoginScreen
          onGoogleLogin={handleGoogleLogin}
          onPortalLogin={handlePortalLogin}
          googleLoading={googleLoading}
          portalLoading={portalLoading}
          error={loginError}
          onClearError={() => setLoginError(null)}
        />
      </>
    );
  }

  const activeNav = NAV_ITEMS.find((n) => n.id === view);

  return (
    <div id="app-shell" className="min-h-screen flex bg-[#f4f7f5] text-slate-800">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        danger={confirmState.danger}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
        onConfirm={confirmState.onConfirm}
      />

      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-950/50 z-30 lg:hidden no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-[#043629] text-white flex flex-col transition-transform duration-200 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 border-b border-emerald-900 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-[#d4af37]/50 flex items-center justify-center shrink-0">
              <PesantrenLogo className="w-7 h-7" variant="gold" />
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-sm text-[#e6c86a] truncate leading-tight">
                E-Raport Digital
              </h1>
              <p className="text-[11px] text-emerald-100/75 truncate">
                {workspace.settings.shortName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 rounded-lg text-emerald-100 hover:text-white"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1 text-sm">
          {allowedNav.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#065f46] text-white'
                    : 'text-emerald-100/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-[#e6c86a]' : 'text-emerald-300/80'}`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Admin Role Preview Switcher */}
        {isGoogleAdmin && (
          <div className="px-3 pb-3">
            <label className="block text-[11px] text-emerald-200/75 mb-1 px-1">
              Pratinjau Tampilan Peran
            </label>
            <select
              value={effectiveRole}
              onChange={(e) => setPreviewRole(e.target.value as UserRole)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#064e3b] border border-emerald-800 text-xs text-white outline-none"
            >
              {(['admin', 'kepala', 'ustaz', 'wali', 'santri'] as UserRole[]).map((r) => (
                <option key={r} value={r}>
                  {getRoleLabel(r)}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="p-3 border-t border-emerald-900 bg-black/15">
          <div className="flex items-center gap-2.5 mb-2.5">
            <div className="w-9 h-9 rounded-full bg-[#d4af37] text-[#043629] font-bold flex items-center justify-center text-xs shrink-0">
              {getInitials(activeDisplayName)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-xs truncate text-white">{activeDisplayName}</div>
              <div className="text-[11px] text-[#e6c86a] truncate">
                {getRoleLabel(effectiveRole)}
                {isGoogleAdmin ? ' · Google' : ''}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2 rounded-lg bg-red-600/20 hover:bg-red-700 text-red-100 hover:text-white text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 shrink-0"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate leading-tight">
                {activeNav?.label || 'Dashboard Utama'}
              </h2>
              <p className="text-xs text-slate-500 truncate">
                <span className="tabular-nums">{workspace.settings.academicYear}</span>
                <span className="mx-1.5 text-slate-300">·</span>
                <span>Semester {workspace.settings.semester}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div
              className={`hidden sm:inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${
                workspace.settings.raportLocked ? 'text-amber-800' : 'text-[#065f46]'
              }`}
            >
              {workspace.settings.raportLocked ? (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>Rapor Terkunci</span>
                </>
              ) : (
                <>
                  <LockOpen className="w-3.5 h-3.5" />
                  <span>Periode Input Aktif</span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
              aria-label="Pengumuman Pondok"
              title="Pengumuman Pondok"
            >
              <Bell className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main id="app-main" className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {dataLoading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <SkeletonTable rows={6} />
            </div>
          ) : view === 'dashboard' ? (
            <DashboardView
              role={effectiveRole}
              settings={workspace.settings}
              students={scopedStudents}
              teachers={workspace.teachers}
              classes={workspace.classes}
              subjects={workspace.subjects}
              grades={scopedGrades}
              announcements={workspace.announcements}
              onNavigate={navigate}
              onAddAnnouncement={handleAddAnnouncement}
              onDeleteAnnouncement={handleDeleteAnnouncement}
              onToggleLock={handleToggleLock}
              onSeedSample={isGoogleAdmin ? handleSeedSample : undefined}
              pendingSync={isGoogleAdmin && pendingSync}
              onSyncToCloud={isGoogleAdmin ? handleSyncPortalToCloud : undefined}
            />
          ) : view === 'students' ? (
            <StudentsView
              role={effectiveRole}
              students={scopedStudents}
              classes={workspace.classes}
              onSaveStudent={handleSaveStudent}
              onDeleteStudent={handleDeleteStudent}
              onToast={addToast}
            />
          ) : view === 'classes' ? (
            <ClassesView
              role={effectiveRole}
              classes={workspace.classes}
              teachers={workspace.teachers}
              subjects={workspace.subjects}
              onAddClass={handleAddClass}
              onDeleteClass={handleDeleteClass}
              onAddTeacher={handleAddTeacher}
              onDeleteTeacher={handleDeleteTeacher}
              onAddSubject={handleAddSubject}
              onDeleteSubject={handleDeleteSubject}
            />
          ) : view === 'grades' ? (
            <GradesView
              role={effectiveRole}
              settings={workspace.settings}
              classes={workspace.classes}
              subjects={workspace.subjects}
              students={scopedStudents}
              grades={scopedGrades}
              onSaveGrade={handleSaveGrade}
            />
          ) : view === 'akhlak' ? (
            <AkhlakView
              role={effectiveRole}
              settings={workspace.settings}
              classes={workspace.classes}
              students={scopedStudents}
              akhlakList={scopedAkhlak}
              onSaveAkhlak={handleSaveAkhlak}
            />
          ) : view === 'attendance' ? (
            <AttendanceView
              role={effectiveRole}
              settings={workspace.settings}
              students={scopedStudents}
              attendanceList={scopedAttendance}
              records={scopedRecords}
              onSaveAttendance={handleSaveAttendance}
              onAddRecord={handleAddRecord}
              onDeleteRecord={handleDeleteRecord}
            />
          ) : view === 'raport' ? (
            <RaportView
              role={effectiveRole}
              settings={workspace.settings}
              classes={workspace.classes}
              subjects={workspace.subjects}
              students={scopedStudents}
              grades={scopedGrades}
              akhlakList={scopedAkhlak}
              attendanceList={scopedAttendance}
              waliNotes={scopedWaliNotes}
              onSaveWaliNote={handleSaveWaliNote}
            />
          ) : (
            <SettingsView
              role={effectiveRole}
              isGoogleAdmin={isGoogleAdmin}
              settings={workspace.settings}
              auditLogs={workspace.auditLogs}
              userProfiles={workspace.userProfiles}
              portalAccounts={portalAccounts}
              students={workspace.students}
              teachers={workspace.teachers}
              onSaveSettings={handleSaveSettings}
              onToggleLock={handleToggleLock}
              onSeedSample={handleSeedSample}
              onBackupJSON={handleBackupJSON}
              onRestoreJSON={handleRestoreJSON}
              onUpdateUserRole={handleUpdateUserRole}
              onUpsertPortalAccount={handleUpsertPortalAccount}
              onDeletePortalAccount={handleDeletePortalAccount}
            />
          )}
        </main>

        <footer className="px-6 py-3 text-center text-xs text-slate-400 border-t border-slate-200/80 bg-white no-print">
          © 2026 {workspace.settings.schoolName} · Sistem Informasi Penilaian Santri
        </footer>
      </div>

      {/* Announcements Popup */}
      <Modal
        open={notifOpen}
        title="Pengumuman Pondok Pesantren"
        onClose={() => setNotifOpen(false)}
        maxWidth="max-w-lg"
      >
        {workspace.announcements.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">Tidak ada pengumuman terbaru.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {workspace.announcements.map((a) => (
              <div key={a.id} className="py-3 first:pt-0 last:pb-0">
                <div className="font-semibold text-sm text-slate-900">{a.title}</div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{a.body}</p>
                <div className="text-xs text-slate-400 font-mono tabular-nums mt-1.5">{a.date}</div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
