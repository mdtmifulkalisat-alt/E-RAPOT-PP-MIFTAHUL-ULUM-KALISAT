import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Akhlak,
  Announcement,
  Attendance,
  AuditLog,
  ClassRoom,
  DisciplineRecord,
  Grade,
  MAX_LEN,
  SchoolSettings,
  Semester,
  Student,
  Subject,
  Teacher,
  UserProfile,
  UserRole,
  WaliNote,
} from '../types';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  calcFinalScore,
  clampInt,
  clampScore,
  clampStr,
  formatNowTimestamp,
  sanitizeHttpsUrl,
  todayIso,
} from '../utils/academic';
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

const IMPORTED_ALL9_KEY = 'eraport_ppmu_imported_all9_2026_v1';

export function makeSafeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function ensureUserProfile(
  uid: string,
  email: string,
  displayName: string,
  emailVerified: boolean
): Promise<UserProfile> {
  const path = `userProfiles/${uid}`;
  try {
    const ref = doc(db, 'userProfiles', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as UserProfile;
      return { ...data, uid: snap.id };
    }
    const isBootstrappedAdmin =
      emailVerified && email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
    const profilePayload = {
      uid,
      email: clampStr(email, MAX_LEN.email),
      displayName: clampStr(displayName || email.split('@')[0] || 'Pengguna', MAX_LEN.name),
      role: (isBootstrappedAdmin ? 'admin' : 'santri') as UserRole,
      linkedId: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profilePayload);
    return {
      uid,
      email: profilePayload.email,
      displayName: profilePayload.displayName,
      role: profilePayload.role,
      linkedId: '',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadSettings(): Promise<SchoolSettings> {
  const path = 'settings/global';
  try {
    const snap = await getDoc(doc(db, 'settings', 'global'));
    if (!snap.exists()) return DEFAULT_SETTINGS;
    return snap.data() as SchoolSettings;
  } catch (error) {
    console.warn('Settings fallback to default:', error);
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(
  settings: Omit<SchoolSettings, 'updatedAt' | 'updatedBy'>,
  uid: string,
  actorName: string,
  isExisting: boolean
): Promise<void> {
  const path = 'settings/global';
  try {
    const payload = {
      schoolName: clampStr(settings.schoolName, MAX_LEN.schoolName) || DEFAULT_SETTINGS.schoolName,
      shortName: clampStr(settings.shortName, MAX_LEN.shortName) || DEFAULT_SETTINGS.shortName,
      address: clampStr(settings.address, MAX_LEN.address) || DEFAULT_SETTINGS.address,
      city: clampStr(settings.city, MAX_LEN.city) || DEFAULT_SETTINGS.city,
      academicYear: clampStr(settings.academicYear, MAX_LEN.academicYear) || DEFAULT_SETTINGS.academicYear,
      semester: settings.semester,
      headmaster: clampStr(settings.headmaster, MAX_LEN.name) || DEFAULT_SETTINGS.headmaster,
      raportLocked: Boolean(settings.raportLocked),
      seeded: Boolean(settings.seeded),
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    };
    if (isExisting) {
      await updateDoc(doc(db, 'settings', 'global'), payload);
    } else {
      await setDoc(doc(db, 'settings', 'global'), payload);
    }
    await writeAuditLog(uid, actorName, 'Memperbarui pengaturan pondok & tahun ajaran');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleRaportLockDoc(
  nextLocked: boolean,
  uid: string,
  actorName: string,
  currentSettings: SchoolSettings,
  settingsExist: boolean
): Promise<void> {
  const path = 'settings/global';
  try {
    if (settingsExist) {
      await updateDoc(doc(db, 'settings', 'global'), {
        raportLocked: nextLocked,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'settings', 'global'), {
        ...currentSettings,
        raportLocked: nextLocked,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    }
    await writeAuditLog(
      uid,
      actorName,
      nextLocked ? 'Mengunci & mengesahkan rapor' : 'Membuka kunci rapor'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function writeAuditLog(
  actorUid: string,
  user: string,
  action: string
): Promise<void> {
  const id = makeSafeId('l');
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      time: formatNowTimestamp(),
      user: clampStr(user, MAX_LEN.name),
      action: clampStr(action, MAX_LEN.auditAction),
      actorUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Audit log write skipped:', error);
  }
}

export interface LoadedWorkspace {
  settings: SchoolSettings;
  settingsExist: boolean;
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
  userProfiles: UserProfile[];
}

export async function loadWorkspace(profile: UserProfile): Promise<LoadedWorkspace> {
  const isStaff = ['admin', 'kepala', 'ustaz', 'wali'].includes(profile.role);
  const isKepalaOrAdmin = ['admin', 'kepala'].includes(profile.role);
  const isAdmin = profile.role === 'admin';

  const result: LoadedWorkspace = {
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

  try {
    const settingsSnap = await getDoc(doc(db, 'settings', 'global'));
    if (settingsSnap.exists()) {
      result.settings = settingsSnap.data() as SchoolSettings;
      result.settingsExist = true;
    }
  } catch (e) {
    console.warn('Unable to read settings/global:', e);
  }

  // Public school reference collections (no PII)
  try {
    const [clsSnap, sbjSnap, annSnap] = await Promise.all([
      getDocs(query(collection(db, 'classes'), limit(100))),
      getDocs(query(collection(db, 'subjects'), limit(100))),
      getDocs(query(collection(db, 'announcements'), limit(50))),
    ]);
    let loadedClasses = clsSnap.docs.map((d) => ({ ...(d.data() as Omit<ClassRoom, 'id'>), id: d.id }));
    const legacy3Names = new Set(['VII-A (Ula)', 'VIII-A (Wustho)', 'IX-A (Ulya)']);
    const legacy6Names = new Set([
      '1 Awaliyah',
      '2 Awaliyah',
      '3 Awaliyah',
      '1 Wustho',
      '2 Wustho',
      '3 Wustho',
    ]);
    const isEmptyClasses = loadedClasses.length === 0;
    const hasOnlyLegacy3 =
      loadedClasses.length === 3 && loadedClasses.every((c) => legacy3Names.has(c.name));
    const hasOnlyLegacy6 =
      loadedClasses.length === 6 && loadedClasses.every((c) => legacy6Names.has(c.name));
    if (isAdmin && (isEmptyClasses || hasOnlyLegacy3 || hasOnlyLegacy6)) {
      try {
        const now = serverTimestamp();
        const existingIds = new Set(loadedClasses.map((c) => c.id));
        const seedIds = new Set(SEED_CLASSES.map((c) => c.id));
        const batch = writeBatch(db);
        for (const old of loadedClasses) {
          if (!seedIds.has(old.id)) {
            batch.delete(doc(db, 'classes', old.id));
          }
        }
        for (const c of SEED_CLASSES) {
          if (existingIds.has(c.id)) {
            batch.update(doc(db, 'classes', c.id), {
              name: c.name,
              level: c.level,
              waliId: c.waliId,
              waliName: c.waliName,
              updatedAt: now,
            });
          } else {
            batch.set(doc(db, 'classes', c.id), {
              name: c.name,
              level: c.level,
              waliId: c.waliId,
              waliName: c.waliName,
              createdAt: now,
              updatedAt: now,
            });
          }
        }
        await batch.commit();
        loadedClasses = SEED_CLASSES;
      } catch (migrationErr) {
        console.warn('Unable to migrate default classes:', migrationErr);
      }
    }
    result.classes = loadedClasses.sort((a, b) => {
      const levelCmp = a.level.localeCompare(b.level, 'id');
      if (levelCmp !== 0) return levelCmp;
      return a.name.localeCompare(b.name, 'id', { numeric: true });
    });
    result.subjects = sbjSnap.docs.map((d) => ({ ...(d.data() as Omit<Subject, 'id'>), id: d.id }));
    result.announcements = annSnap.docs
      .map((d) => ({ ...(d.data() as Omit<Announcement, 'id'>), id: d.id }))
      .sort((a, b) => b.date.localeCompare(a.date));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'classes/subjects/announcements');
  }

  if (isStaff) {
    try {
      const [tcSnap, stSnap, grSnap, akSnap, atSnap, rcSnap, wnSnap] = await Promise.all([
        getDocs(query(collection(db, 'teachers'), limit(100))),
        getDocs(query(collection(db, 'students'), limit(500))),
        getDocs(query(collection(db, 'grades'), limit(1000))),
        getDocs(query(collection(db, 'akhlak'), limit(500))),
        getDocs(query(collection(db, 'attendance'), limit(500))),
        getDocs(query(collection(db, 'records'), limit(300))),
        getDocs(query(collection(db, 'waliNotes'), limit(500))),
      ]);
      result.teachers = tcSnap.docs.map((d) => ({ ...(d.data() as Omit<Teacher, 'id'>), id: d.id }));
      result.students = stSnap.docs
        .map((d) => ({ ...(d.data() as Omit<Student, 'id'>), id: d.id }))
        .sort((a, b) => a.nis.localeCompare(b.nis));

      if (
        isAdmin &&
        typeof localStorage !== 'undefined' &&
        localStorage.getItem(IMPORTED_ALL9_KEY) !== 'true'
      ) {
        const classIds = new Set(result.classes.map((c) => c.id));
        const hasAllTargetClasses = SEED_CLASSES.every((c) => classIds.has(c.id));
        if (hasAllTargetClasses) {
          const existingClassNis = new Set(result.students.map((s) => `${s.classId}|${s.nis}`));
          const existingIds = new Set(result.students.map((s) => s.id));
          const toAdd = ALL_UPLOADED_SANTRI.filter(
            (s) => !existingClassNis.has(`${s.classId}|${s.nis}`) && !existingIds.has(s.id)
          );
          if (toAdd.length > 0) {
            try {
              const now = serverTimestamp();
              const batch = writeBatch(db);
              for (const s of toAdd) {
                batch.set(doc(db, 'students', s.id), {
                  nis: s.nis,
                  name: s.name,
                  birthPlace: s.birthPlace,
                  birthDate: s.birthDate,
                  gender: s.gender,
                  address: s.address,
                  parentName: s.parentName,
                  classId: s.classId,
                  status: s.status,
                  photoUrl: s.photoUrl,
                  createdAt: now,
                  updatedAt: now,
                });
              }
              await batch.commit();
              result.students = [...result.students, ...toAdd].sort((a, b) =>
                a.nis.localeCompare(b.nis)
              );
              localStorage.setItem(IMPORTED_ALL9_KEY, 'true');
            } catch (importErr) {
              console.warn('Unable to auto-import all 9 classes students:', importErr);
            }
          } else {
            localStorage.setItem(IMPORTED_ALL9_KEY, 'true');
          }
        }
      }
      result.grades = grSnap.docs.map((d) => ({ ...(d.data() as Omit<Grade, 'id'>), id: d.id }));
      result.akhlak = akSnap.docs.map((d) => ({ ...(d.data() as Omit<Akhlak, 'id'>), id: d.id }));
      result.attendance = atSnap.docs.map((d) => ({ ...(d.data() as Omit<Attendance, 'id'>), id: d.id }));
      result.records = rcSnap.docs
        .map((d) => ({ ...(d.data() as Omit<DisciplineRecord, 'id'>), id: d.id }))
        .sort((a, b) => b.date.localeCompare(a.date));
      result.waliNotes = wnSnap.docs.map((d) => ({ ...(d.data() as Omit<WaliNote, 'id'>), id: d.id }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'staff_collections');
    }

    if (isKepalaOrAdmin) {
      try {
        const logSnap = await getDocs(query(collection(db, 'auditLogs'), limit(100)));
        result.auditLogs = logSnap.docs
          .map((d) => ({ ...(d.data() as Omit<AuditLog, 'id'>), id: d.id }))
          .sort((a, b) => b.time.localeCompare(a.time));
      } catch (e) {
        console.warn('Unable to read auditLogs:', e);
      }
    }

    if (isAdmin) {
      try {
        const upSnap = await getDocs(query(collection(db, 'userProfiles'), limit(100)));
        result.userProfiles = upSnap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id }));
      } catch (e) {
        console.warn('Unable to read userProfiles:', e);
      }
    }
  } else if (profile.linkedId) {
    // Linked Santri / Parent reads ONLY their own student record and child records
    try {
      const stSnap = await getDoc(doc(db, 'students', profile.linkedId));
      if (stSnap.exists()) {
        result.students = [{ ...(stSnap.data() as Omit<Student, 'id'>), id: stSnap.id }];
      }
      const [grSnap, akSnap, atSnap, rcSnap, wnSnap] = await Promise.all([
        getDocs(query(collection(db, 'grades'), where('studentId', '==', profile.linkedId), limit(100))),
        getDocs(query(collection(db, 'akhlak'), where('studentId', '==', profile.linkedId), limit(20))),
        getDocs(query(collection(db, 'attendance'), where('studentId', '==', profile.linkedId), limit(20))),
        getDocs(query(collection(db, 'records'), where('studentId', '==', profile.linkedId), limit(50))),
        getDocs(query(collection(db, 'waliNotes'), where('studentId', '==', profile.linkedId), limit(20))),
      ]);
      result.grades = grSnap.docs.map((d) => ({ ...(d.data() as Omit<Grade, 'id'>), id: d.id }));
      result.akhlak = akSnap.docs.map((d) => ({ ...(d.data() as Omit<Akhlak, 'id'>), id: d.id }));
      result.attendance = atSnap.docs.map((d) => ({ ...(d.data() as Omit<Attendance, 'id'>), id: d.id }));
      result.records = rcSnap.docs
        .map((d) => ({ ...(d.data() as Omit<DisciplineRecord, 'id'>), id: d.id }))
        .sort((a, b) => b.date.localeCompare(a.date));
      result.waliNotes = wnSnap.docs.map((d) => ({ ...(d.data() as Omit<WaliNote, 'id'>), id: d.id }));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `students/${profile.linkedId}`);
    }
  }

  return result;
}

// ==================== EXPLICIT SEEDING (ADMIN ONLY) ====================
export async function seedSampleDatabase(actorUid: string, actorName: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(doc(db, 'settings', 'global'), {
      ...DEFAULT_SETTINGS,
      seeded: true,
      updatedBy: actorUid,
      updatedAt: now,
    });

    for (const t of SEED_TEACHERS) {
      batch.set(doc(db, 'teachers', t.id), {
        nip: t.nip,
        name: t.name,
        gender: t.gender,
        phone: t.phone,
        specialty: t.specialty,
        createdAt: now,
        updatedAt: now,
      });
    }
    for (const c of SEED_CLASSES) {
      batch.set(doc(db, 'classes', c.id), {
        name: c.name,
        level: c.level,
        waliId: c.waliId,
        waliName: c.waliName,
        createdAt: now,
        updatedAt: now,
      });
    }
    for (const m of SEED_SUBJECTS) {
      batch.set(doc(db, 'subjects', m.id), {
        code: m.code,
        name: m.name,
        kkm: m.kkm,
        createdAt: now,
        updatedAt: now,
      });
    }
    for (const s of SEED_STUDENTS) {
      batch.set(doc(db, 'students', s.id), {
        nis: s.nis,
        name: s.name,
        birthPlace: s.birthPlace,
        birthDate: s.birthDate,
        gender: s.gender,
        address: s.address,
        parentName: s.parentName,
        classId: s.classId,
        status: s.status,
        photoUrl: s.photoUrl,
        createdAt: now,
        updatedAt: now,
      });
    }
    for (const g of buildSeedGrades(actorUid)) {
      batch.set(doc(db, 'grades', g.id), {
        studentId: g.studentId,
        subjectId: g.subjectId,
        classId: g.classId,
        semester: g.semester,
        tugas: g.tugas,
        harian: g.harian,
        uts: g.uts,
        uas: g.uas,
        praktik: g.praktik,
        finalScore: g.finalScore,
        desc: g.desc,
        updatedBy: actorUid,
        createdAt: now,
        updatedAt: now,
      });
    }
    for (const a of buildSeedAkhlak(actorUid)) {
      batch.set(doc(db, 'akhlak', a.id), {
        studentId: a.studentId,
        semester: a.semester,
        guru: a.guru,
        ortu: a.ortu,
        jamaah: a.jamaah,
        mengaji: a.mengaji,
        rapi: a.rapi,
        sopan: a.sopan,
        tanggung: a.tanggung,
        aktif: a.aktif,
        updatedBy: actorUid,
        createdAt: now,
        updatedAt: now,
      });
    }
    for (const att of buildSeedAttendance(actorUid)) {
      batch.set(doc(db, 'attendance', att.id), {
        studentId: att.studentId,
        semester: att.semester,
        sakit: att.sakit,
        izin: att.izin,
        alpa: att.alpa,
        updatedBy: actorUid,
        createdAt: now,
        updatedAt: now,
      });
    }
    for (const r of buildSeedRecords(actorUid)) {
      batch.set(doc(db, 'records', r.id), {
        studentId: r.studentId,
        studentName: r.studentName,
        type: r.type,
        desc: r.desc,
        points: r.points,
        date: r.date,
        createdBy: actorUid,
        createdAt: now,
      });
    }
    for (const w of buildSeedWaliNotes(actorUid)) {
      batch.set(doc(db, 'waliNotes', w.id), {
        studentId: w.studentId,
        semester: w.semester,
        note: w.note,
        decision: w.decision,
        updatedBy: actorUid,
        createdAt: now,
        updatedAt: now,
      });
    }
    for (const ann of buildSeedAnnouncements(actorUid)) {
      batch.set(doc(db, 'announcements', ann.id), {
        title: ann.title,
        body: ann.body,
        date: ann.date,
        createdBy: actorUid,
        createdAt: now,
      });
    }
    batch.set(doc(db, 'auditLogs', makeSafeId('l_seed')), {
      time: formatNowTimestamp(),
      user: clampStr(actorName, MAX_LEN.name),
      action: 'Inisialisasi database contoh E-Raport PP Miftahul Ulum Kalisat',
      actorUid,
      createdAt: now,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed_batch');
  }
}

// ==================== CRUD: STUDENTS ====================
export async function saveStudentDoc(
  student: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>,
  id: string | null,
  actorUid: string,
  actorName: string
): Promise<void> {
  const docId = id || makeSafeId('s');
  const path = `students/${docId}`;
  try {
    const clean = {
      nis: clampStr(student.nis, MAX_LEN.nis),
      name: clampStr(student.name, MAX_LEN.name),
      birthPlace: clampStr(student.birthPlace, MAX_LEN.birthPlace),
      birthDate: clampStr(student.birthDate, MAX_LEN.date),
      gender: student.gender,
      address: clampStr(student.address, MAX_LEN.address),
      parentName: clampStr(student.parentName, MAX_LEN.name),
      classId: student.classId,
      status: student.status,
      photoUrl: sanitizeHttpsUrl(student.photoUrl),
      updatedAt: serverTimestamp(),
    };
    if (id) {
      await updateDoc(doc(db, 'students', docId), clean);
      await writeAuditLog(actorUid, actorName, `Mengubah data santri: ${clean.name}`);
    } else {
      await setDoc(doc(db, 'students', docId), { ...clean, createdAt: serverTimestamp() });
      await writeAuditLog(actorUid, actorName, `Menambah santri baru: ${clean.name}`);
    }
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteStudentDoc(id: string, name: string, actorUid: string, actorName: string): Promise<void> {
  const path = `students/${id}`;
  try {
    await deleteDoc(doc(db, 'students', id));
    await writeAuditLog(actorUid, actorName, `Menghapus santri: ${name}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==================== CRUD: CLASSES, TEACHERS, SUBJECTS ====================
export async function saveClassDoc(
  data: Omit<ClassRoom, 'id' | 'createdAt' | 'updatedAt'>,
  actorUid: string,
  actorName: string
): Promise<void> {
  const docId = makeSafeId('c');
  try {
    await setDoc(doc(db, 'classes', docId), {
      name: clampStr(data.name, MAX_LEN.className),
      level: clampStr(data.level, MAX_LEN.className),
      waliId: clampStr(data.waliId, MAX_LEN.id),
      waliName: clampStr(data.waliName, MAX_LEN.name),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(actorUid, actorName, `Menambah kelas baru: ${data.name}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `classes/${docId}`);
  }
}

export async function deleteClassDoc(id: string, name: string, actorUid: string, actorName: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'classes', id));
    await writeAuditLog(actorUid, actorName, `Menghapus kelas: ${name}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `classes/${id}`);
  }
}

export async function saveTeacherDoc(
  data: Omit<Teacher, 'id' | 'createdAt' | 'updatedAt'>,
  actorUid: string,
  actorName: string
): Promise<void> {
  const docId = makeSafeId('t');
  try {
    await setDoc(doc(db, 'teachers', docId), {
      nip: clampStr(data.nip, MAX_LEN.nip),
      name: clampStr(data.name, MAX_LEN.name),
      gender: data.gender,
      phone: clampStr(data.phone, MAX_LEN.phone),
      specialty: clampStr(data.specialty, MAX_LEN.specialty),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(actorUid, actorName, `Menambah pengajar baru: ${data.name}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `teachers/${docId}`);
  }
}

export async function deleteTeacherDoc(id: string, name: string, actorUid: string, actorName: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'teachers', id));
    await writeAuditLog(actorUid, actorName, `Menghapus pengajar: ${name}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `teachers/${id}`);
  }
}

export async function saveSubjectDoc(
  data: Omit<Subject, 'id' | 'createdAt' | 'updatedAt'>,
  actorUid: string,
  actorName: string
): Promise<void> {
  const docId = makeSafeId('m');
  try {
    await setDoc(doc(db, 'subjects', docId), {
      code: clampStr(data.code.toUpperCase(), MAX_LEN.subjectCode),
      name: clampStr(data.name, MAX_LEN.subjectName),
      kkm: clampScore(data.kkm),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(actorUid, actorName, `Menambah mata pelajaran: ${data.name}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `subjects/${docId}`);
  }
}

export async function deleteSubjectDoc(id: string, name: string, actorUid: string, actorName: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'subjects', id));
    await writeAuditLog(actorUid, actorName, `Menghapus mata pelajaran: ${name}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `subjects/${id}`);
  }
}

// ==================== CRUD: GRADES ====================
export async function saveGradeDoc(
  params: {
    studentId: string;
    studentName: string;
    subjectId: string;
    subjectName: string;
    classId: string;
    semester: Semester;
    tugas: number;
    harian: number;
    uts: number;
    uas: number;
    praktik: number;
    desc: string;
    exists: boolean;
  },
  actorUid: string,
  actorName: string
): Promise<number> {
  const docId = `${params.studentId}_${params.subjectId}_${params.semester}`;
  const tugas = clampScore(params.tugas);
  const harian = clampScore(params.harian);
  const uts = clampScore(params.uts);
  const uas = clampScore(params.uas);
  const praktik = clampScore(params.praktik);
  const finalScore = calcFinalScore({ tugas, harian, uts, uas, praktik });
  const path = `grades/${docId}`;

  try {
    if (params.exists) {
      await updateDoc(doc(db, 'grades', docId), {
        classId: params.classId,
        tugas,
        harian,
        uts,
        uas,
        praktik,
        finalScore,
        desc: clampStr(params.desc, MAX_LEN.desc),
        updatedBy: actorUid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'grades', docId), {
        studentId: params.studentId,
        subjectId: params.subjectId,
        classId: params.classId,
        semester: params.semester,
        tugas,
        harian,
        uts,
        uas,
        praktik,
        finalScore,
        desc: clampStr(params.desc, MAX_LEN.desc),
        updatedBy: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await writeAuditLog(actorUid, actorName, `Input nilai ${params.subjectName} untuk ${params.studentName} (Akhir: ${finalScore})`);
    return finalScore;
  } catch (error) {
    handleFirestoreError(error, params.exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

// ==================== CRUD: AKHLAK ====================
export async function saveAkhlakDoc(
  data: Omit<Akhlak, 'id' | 'createdAt' | 'updatedAt' | 'updatedBy'>,
  studentName: string,
  exists: boolean,
  actorUid: string,
  actorName: string
): Promise<void> {
  const docId = `${data.studentId}_${data.semester}`;
  const path = `akhlak/${docId}`;
  try {
    if (exists) {
      await updateDoc(doc(db, 'akhlak', docId), {
        guru: data.guru,
        ortu: data.ortu,
        jamaah: data.jamaah,
        mengaji: data.mengaji,
        rapi: data.rapi,
        sopan: data.sopan,
        tanggung: data.tanggung,
        aktif: data.aktif,
        updatedBy: actorUid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'akhlak', docId), {
        ...data,
        updatedBy: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await writeAuditLog(actorUid, actorName, `Memperbarui nilai akhlak ${studentName}`);
  } catch (error) {
    handleFirestoreError(error, exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

// ==================== CRUD: ATTENDANCE & RECORDS ====================
export async function saveAttendanceDoc(
  data: { studentId: string; semester: Semester; sakit: number; izin: number; alpa: number },
  studentName: string,
  exists: boolean,
  actorUid: string,
  actorName: string
): Promise<void> {
  const docId = `${data.studentId}_${data.semester}`;
  const path = `attendance/${docId}`;
  const clean = {
    sakit: clampInt(data.sakit, 0, 365),
    izin: clampInt(data.izin, 0, 365),
    alpa: clampInt(data.alpa, 0, 365),
    updatedBy: actorUid,
    updatedAt: serverTimestamp(),
  };
  try {
    if (exists) {
      await updateDoc(doc(db, 'attendance', docId), clean);
    } else {
      await setDoc(doc(db, 'attendance', docId), {
        studentId: data.studentId,
        semester: data.semester,
        ...clean,
        createdAt: serverTimestamp(),
      });
    }
    await writeAuditLog(actorUid, actorName, `Memperbarui kehadiran santri ${studentName}`);
  } catch (error) {
    handleFirestoreError(error, exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function addRecordDoc(
  data: Omit<DisciplineRecord, 'id' | 'createdAt' | 'createdBy'>,
  actorUid: string,
  actorName: string
): Promise<void> {
  const docId = makeSafeId('r');
  try {
    const absPts = Math.abs(Math.round(data.points));
    const bounded = Math.min(500, absPts);
    await setDoc(doc(db, 'records', docId), {
      studentId: data.studentId,
      studentName: clampStr(data.studentName, MAX_LEN.name),
      type: data.type,
      desc: clampStr(data.desc, MAX_LEN.recordDesc),
      points: data.type === 'Prestasi' ? bounded : -bounded,
      date: clampStr(data.date || todayIso(), MAX_LEN.date),
      createdBy: actorUid,
      createdAt: serverTimestamp(),
    });
    await writeAuditLog(actorUid, actorName, `Menambah catatan ${data.type}: ${data.studentName}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `records/${docId}`);
  }
}

export async function deleteRecordDoc(id: string, actorUid: string, actorName: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'records', id));
    await writeAuditLog(actorUid, actorName, 'Menghapus catatan poin kedisiplinan');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `records/${id}`);
  }
}

// ==================== CRUD: WALI NOTES ====================
export async function saveWaliNoteDoc(
  data: { studentId: string; semester: Semester; note: string; decision: string },
  studentName: string,
  exists: boolean,
  actorUid: string,
  actorName: string
): Promise<void> {
  const docId = `${data.studentId}_${data.semester}`;
  const path = `waliNotes/${docId}`;
  const clean = {
    note: clampStr(data.note, MAX_LEN.note),
    decision: clampStr(data.decision, MAX_LEN.decision) || 'Lanjut Semester Berikutnya',
    updatedBy: actorUid,
    updatedAt: serverTimestamp(),
  };
  try {
    if (exists) {
      await updateDoc(doc(db, 'waliNotes', docId), clean);
    } else {
      await setDoc(doc(db, 'waliNotes', docId), {
        studentId: data.studentId,
        semester: data.semester,
        ...clean,
        createdAt: serverTimestamp(),
      });
    }
    await writeAuditLog(actorUid, actorName, `Memperbarui catatan wali kelas ${studentName}`);
  } catch (error) {
    handleFirestoreError(error, exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

// ==================== CRUD: ANNOUNCEMENTS ====================
export async function addAnnouncementDoc(
  title: string,
  body: string,
  actorUid: string,
  actorName: string
): Promise<void> {
  const docId = makeSafeId('a');
  try {
    await setDoc(doc(db, 'announcements', docId), {
      title: clampStr(title, MAX_LEN.annTitle),
      body: clampStr(body, MAX_LEN.annBody),
      date: todayIso(),
      createdBy: actorUid,
      createdAt: serverTimestamp(),
    });
    await writeAuditLog(actorUid, actorName, `Menambah pengumuman: ${title}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `announcements/${docId}`);
  }
}

export async function deleteAnnouncementDoc(id: string, actorUid: string, actorName: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'announcements', id));
    await writeAuditLog(actorUid, actorName, 'Menghapus pengumuman pondok');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `announcements/${id}`);
  }
}

// ==================== ADMIN: USER ROLE MANAGEMENT ====================
export async function updateUserRoleDoc(
  targetUid: string,
  role: UserRole,
  linkedId: string,
  targetName: string,
  actorUid: string,
  actorName: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'userProfiles', targetUid), {
      role,
      linkedId: clampStr(linkedId, MAX_LEN.id).replace(/[^a-zA-Z0-9_-]/g, ''),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(actorUid, actorName, `Mengubah peran ${targetName} menjadi ${role}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `userProfiles/${targetUid}`);
  }
}

// ==================== ADMIN: RESTORE JSON BACKUP / SYNC PORTAL ====================
type BatchOp = (batch: ReturnType<typeof writeBatch>) => void;

async function commitOpsInChunks(ops: BatchOp[], chunkSize = 400): Promise<void> {
  for (let i = 0; i < ops.length; i += chunkSize) {
    const batch = writeBatch(db);
    const slice = ops.slice(i, i + chunkSize);
    for (const applyOp of slice) {
      applyOp(batch);
    }
    await batch.commit();
  }
}

export async function restoreFromBackup(
  payload: {
    settings?: Partial<SchoolSettings>;
    teachers?: Teacher[];
    classes?: ClassRoom[];
    subjects?: Subject[];
    students?: Student[];
    grades?: Grade[];
    akhlak?: Akhlak[];
    attendance?: Attendance[];
    records?: DisciplineRecord[];
    waliNotes?: WaliNote[];
    announcements?: Announcement[];
  },
  actorUid: string,
  actorName: string
): Promise<void> {
  const cleanId = (raw: string | undefined) =>
    clampStr(raw || '', MAX_LEN.id).replace(/[^a-zA-Z0-9_-]/g, '');
  const validAkhlak = (v: unknown): 'A' | 'B' | 'C' | 'D' =>
    v === 'A' || v === 'B' || v === 'C' || v === 'D' ? v : 'B';
  const nonEmpty = (v: string | undefined, max: number, fallback = '-') => {
    const s = clampStr((v || '').trim(), max);
    return s.length > 0 ? s : fallback;
  };
  const clampAttendance = (v: number) => Math.max(0, Math.min(365, clampInt(v)));

  try {
    const [
      settingsSnap,
      tcSnap,
      clSnap,
      sbSnap,
      stSnap,
      grSnap,
      akSnap,
      atSnap,
      rcSnap,
      wnSnap,
      anSnap,
    ] = await Promise.all([
      getDoc(doc(db, 'settings', 'global')),
      getDocs(query(collection(db, 'teachers'), limit(500))),
      getDocs(query(collection(db, 'classes'), limit(500))),
      getDocs(query(collection(db, 'subjects'), limit(500))),
      getDocs(query(collection(db, 'students'), limit(1000))),
      getDocs(query(collection(db, 'grades'), limit(2000))),
      getDocs(query(collection(db, 'akhlak'), limit(1000))),
      getDocs(query(collection(db, 'attendance'), limit(1000))),
      getDocs(query(collection(db, 'records'), limit(1000))),
      getDocs(query(collection(db, 'waliNotes'), limit(1000))),
      getDocs(query(collection(db, 'announcements'), limit(500))),
    ]);

    const existingTeachers = new Set(tcSnap.docs.map((d) => d.id));
    const existingClasses = new Set(clSnap.docs.map((d) => d.id));
    const existingSubjects = new Set(sbSnap.docs.map((d) => d.id));
    const existingStudents = new Set(stSnap.docs.map((d) => d.id));
    const existingGrades = new Set(grSnap.docs.map((d) => d.id));
    const existingAkhlak = new Set(akSnap.docs.map((d) => d.id));
    const existingAttendance = new Set(atSnap.docs.map((d) => d.id));
    const existingRecords = new Set(rcSnap.docs.map((d) => d.id));
    const existingWaliNotes = new Set(wnSnap.docs.map((d) => d.id));
    const existingAnnouncements = new Set(anSnap.docs.map((d) => d.id));

    const knownClasses = new Set(existingClasses);
    const knownSubjects = new Set(existingSubjects);
    const knownStudents = new Set(existingStudents);

    const now = serverTimestamp();
    const classAndMasterOps: BatchOp[] = [];
    const studentOps: BatchOp[] = [];
    const childOps: BatchOp[] = [];

    if (payload.settings) {
      const settingsData = {
        schoolName: nonEmpty(payload.settings.schoolName, MAX_LEN.schoolName, DEFAULT_SETTINGS.schoolName),
        shortName: nonEmpty(payload.settings.shortName, MAX_LEN.shortName, DEFAULT_SETTINGS.shortName),
        address: nonEmpty(payload.settings.address, MAX_LEN.address, DEFAULT_SETTINGS.address),
        city: nonEmpty(payload.settings.city, MAX_LEN.city, DEFAULT_SETTINGS.city),
        academicYear: nonEmpty(payload.settings.academicYear, MAX_LEN.academicYear, DEFAULT_SETTINGS.academicYear),
        semester: payload.settings.semester === 'Genap' ? 'Genap' : 'Ganjil',
        headmaster: nonEmpty(payload.settings.headmaster, MAX_LEN.name, DEFAULT_SETTINGS.headmaster),
        raportLocked: Boolean(payload.settings.raportLocked),
        seeded: true,
        updatedBy: actorUid,
        updatedAt: now,
      };
      const settingsRef = doc(db, 'settings', 'global');
      classAndMasterOps.push((batch) => {
        if (settingsSnap.exists()) {
          batch.update(settingsRef, settingsData);
        } else {
          batch.set(settingsRef, settingsData);
        }
      });
    }

    for (const t of payload.teachers || []) {
      const id = cleanId(t.id);
      if (!id) continue;
      const fields = {
        nip: nonEmpty(t.nip, MAX_LEN.nip),
        name: nonEmpty(t.name, MAX_LEN.name),
        gender: t.gender === 'P' ? 'P' : 'L',
        phone: clampStr(t.phone || '', MAX_LEN.phone),
        specialty: nonEmpty(t.specialty, MAX_LEN.specialty),
        updatedAt: now,
      };
      const ref = doc(db, 'teachers', id);
      if (existingTeachers.has(id)) {
        classAndMasterOps.push((batch) => batch.update(ref, fields));
      } else {
        classAndMasterOps.push((batch) => batch.set(ref, { ...fields, createdAt: now }));
      }
    }

    for (const c of payload.classes || []) {
      const id = cleanId(c.id);
      if (!id) continue;
      knownClasses.add(id);
      const fields = {
        name: nonEmpty(c.name, MAX_LEN.className),
        level: nonEmpty(c.level, MAX_LEN.className),
        waliId: cleanId(c.waliId),
        waliName: clampStr(c.waliName || '', MAX_LEN.name),
        updatedAt: now,
      };
      const ref = doc(db, 'classes', id);
      if (existingClasses.has(id)) {
        classAndMasterOps.push((batch) => batch.update(ref, fields));
      } else {
        classAndMasterOps.push((batch) => batch.set(ref, { ...fields, createdAt: now }));
      }
    }

    for (const m of payload.subjects || []) {
      const id = cleanId(m.id);
      if (!id) continue;
      knownSubjects.add(id);
      const fields = {
        code: nonEmpty(m.code, MAX_LEN.subjectCode),
        name: nonEmpty(m.name, MAX_LEN.subjectName),
        kkm: clampScore(m.kkm),
        updatedAt: now,
      };
      const ref = doc(db, 'subjects', id);
      if (existingSubjects.has(id)) {
        classAndMasterOps.push((batch) => batch.update(ref, fields));
      } else {
        classAndMasterOps.push((batch) => batch.set(ref, { ...fields, createdAt: now }));
      }
    }

    for (const s of payload.students || []) {
      const id = cleanId(s.id);
      const classId = cleanId(s.classId);
      if (!id || !classId || !knownClasses.has(classId)) continue;
      knownStudents.add(id);
      const fields = {
        nis: nonEmpty(s.nis, MAX_LEN.nis),
        name: nonEmpty(s.name, MAX_LEN.name),
        birthPlace: nonEmpty(s.birthPlace, MAX_LEN.birthPlace),
        birthDate: clampStr(s.birthDate || '', MAX_LEN.date),
        gender: s.gender === 'P' ? 'P' : 'L',
        address: nonEmpty(s.address, MAX_LEN.address),
        parentName: nonEmpty(s.parentName, MAX_LEN.name),
        classId,
        status: ['Aktif', 'Lulus', 'Pindah'].includes(s.status) ? s.status : 'Aktif',
        photoUrl: sanitizeHttpsUrl(s.photoUrl || ''),
        updatedAt: now,
      };
      const ref = doc(db, 'students', id);
      if (existingStudents.has(id)) {
        studentOps.push((batch) => batch.update(ref, fields));
      } else {
        studentOps.push((batch) => batch.set(ref, { ...fields, createdAt: now }));
      }
    }

    for (const g of payload.grades || []) {
      const studentId = cleanId(g.studentId);
      const subjectId = cleanId(g.subjectId);
      const classId = cleanId(g.classId);
      const semester = g.semester === 'Genap' ? 'Genap' : 'Ganjil';
      const id = cleanId(g.id || `${studentId}_${subjectId}_${semester}`);
      if (!id || !studentId || !subjectId || !classId) continue;
      if (!knownStudents.has(studentId) || !knownSubjects.has(subjectId)) continue;
      const tugas = clampScore(g.tugas);
      const harian = clampScore(g.harian);
      const uts = clampScore(g.uts);
      const uas = clampScore(g.uas);
      const praktik = clampScore(g.praktik);
      const mutableFields = {
        classId,
        tugas,
        harian,
        uts,
        uas,
        praktik,
        finalScore: calcFinalScore({ tugas, harian, uts, uas, praktik }),
        desc: clampStr(g.desc || '', MAX_LEN.desc),
        updatedBy: actorUid,
        updatedAt: now,
      };
      const ref = doc(db, 'grades', id);
      if (existingGrades.has(id)) {
        childOps.push((batch) => batch.update(ref, mutableFields));
      } else {
        childOps.push((batch) =>
          batch.set(ref, {
            studentId,
            subjectId,
            semester,
            ...mutableFields,
            createdAt: now,
          })
        );
      }
    }

    for (const a of payload.akhlak || []) {
      const studentId = cleanId(a.studentId);
      const semester = a.semester === 'Genap' ? 'Genap' : 'Ganjil';
      const id = cleanId(a.id || `${studentId}_${semester}`);
      if (!id || !studentId || !knownStudents.has(studentId)) continue;
      const mutableFields = {
        guru: validAkhlak(a.guru),
        ortu: validAkhlak(a.ortu),
        jamaah: validAkhlak(a.jamaah),
        mengaji: validAkhlak(a.mengaji),
        rapi: validAkhlak(a.rapi),
        sopan: validAkhlak(a.sopan),
        tanggung: validAkhlak(a.tanggung),
        aktif: validAkhlak(a.aktif),
        updatedBy: actorUid,
        updatedAt: now,
      };
      const ref = doc(db, 'akhlak', id);
      if (existingAkhlak.has(id)) {
        childOps.push((batch) => batch.update(ref, mutableFields));
      } else {
        childOps.push((batch) =>
          batch.set(ref, {
            studentId,
            semester,
            ...mutableFields,
            createdAt: now,
          })
        );
      }
    }

    for (const att of payload.attendance || []) {
      const studentId = cleanId(att.studentId);
      const semester = att.semester === 'Genap' ? 'Genap' : 'Ganjil';
      const id = cleanId(att.id || `${studentId}_${semester}`);
      if (!id || !studentId || !knownStudents.has(studentId)) continue;
      const mutableFields = {
        sakit: clampAttendance(att.sakit),
        izin: clampAttendance(att.izin),
        alpa: clampAttendance(att.alpa),
        updatedBy: actorUid,
        updatedAt: now,
      };
      const ref = doc(db, 'attendance', id);
      if (existingAttendance.has(id)) {
        childOps.push((batch) => batch.update(ref, mutableFields));
      } else {
        childOps.push((batch) =>
          batch.set(ref, {
            studentId,
            semester,
            ...mutableFields,
            createdAt: now,
          })
        );
      }
    }

    // Immutable append-only collection: skip docs that already exist
    for (const r of payload.records || []) {
      const id = cleanId(r.id || makeSafeId('r'));
      const studentId = cleanId(r.studentId);
      if (!id || !studentId || !knownStudents.has(studentId) || existingRecords.has(id)) continue;
      const ref = doc(db, 'records', id);
      childOps.push((batch) =>
        batch.set(ref, {
          studentId,
          studentName: nonEmpty(r.studentName, MAX_LEN.name),
          type: r.type === 'Pelanggaran' ? 'Pelanggaran' : 'Prestasi',
          desc: nonEmpty(r.desc, MAX_LEN.recordDesc),
          points: Math.max(-500, Math.min(500, Math.round(Number(r.points) || 0))),
          date: clampStr(r.date || todayIso(), MAX_LEN.date),
          createdBy: actorUid,
          createdAt: now,
        })
      );
    }

    for (const w of payload.waliNotes || []) {
      const studentId = cleanId(w.studentId);
      const semester = w.semester === 'Genap' ? 'Genap' : 'Ganjil';
      const id = cleanId(w.id || `${studentId}_${semester}`);
      if (!id || !studentId || !knownStudents.has(studentId)) continue;
      const mutableFields = {
        note: clampStr(w.note || '', MAX_LEN.note),
        decision: nonEmpty(w.decision, MAX_LEN.decision, 'Lanjut Semester Berikutnya'),
        updatedBy: actorUid,
        updatedAt: now,
      };
      const ref = doc(db, 'waliNotes', id);
      if (existingWaliNotes.has(id)) {
        childOps.push((batch) => batch.update(ref, mutableFields));
      } else {
        childOps.push((batch) =>
          batch.set(ref, {
            studentId,
            semester,
            ...mutableFields,
            createdAt: now,
          })
        );
      }
    }

    // Immutable append-only collection: skip docs that already exist
    for (const ann of payload.announcements || []) {
      const id = cleanId(ann.id || makeSafeId('a'));
      if (!id || existingAnnouncements.has(id)) continue;
      const ref = doc(db, 'announcements', id);
      childOps.push((batch) =>
        batch.set(ref, {
          title: nonEmpty(ann.title, MAX_LEN.annTitle),
          body: nonEmpty(ann.body, MAX_LEN.annBody),
          date: clampStr(ann.date || todayIso(), MAX_LEN.date),
          createdBy: actorUid,
          createdAt: now,
        })
      );
    }

    childOps.push((batch) =>
      batch.set(doc(db, 'auditLogs', makeSafeId('l_restore')), {
        time: formatNowTimestamp(),
        user: nonEmpty(actorName, MAX_LEN.name, 'Administrator'),
        action: 'Menyinkronkan / memulihkan data database ke cloud',
        actorUid,
        createdAt: now,
      })
    );

    // Commit strictly in parent -> student -> child order, chunked under Firestore's 500-op batch limit
    await commitOpsInChunks(classAndMasterOps);
    await commitOpsInChunks(studentOps);
    await commitOpsInChunks(childOps);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'restore_batch');
  }
}
