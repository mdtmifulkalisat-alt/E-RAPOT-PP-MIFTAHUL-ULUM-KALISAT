import {
  Akhlak,
  Announcement,
  Attendance,
  ClassRoom,
  DisciplineRecord,
  Grade,
  SchoolSettings,
  Student,
  Subject,
  Teacher,
  WaliNote,
} from '../types';
import { calcFinalScore } from '../utils/academic';
import { ALL_UPLOADED_SANTRI, STUDENTS_1A_AWALIYAH } from './santriData';

export { ALL_UPLOADED_SANTRI, STUDENTS_1A_AWALIYAH };

export const DEFAULT_SETTINGS: SchoolSettings = {
  schoolName: 'Pondok Pesantren Miftahul Ulum Kalisat',
  shortName: 'PP Miftahul Ulum Kalisat',
  address: 'Jl. Pesantren No. 12, Kalisat, Jember, Jawa Timur',
  city: 'Kalisat',
  academicYear: '2026/2027',
  semester: 'Ganjil',
  headmaster: 'KH. Ahmad Syafi’i, M.Pd.I',
  raportLocked: false,
  seeded: false,
};

export const SEED_TEACHERS: Teacher[] = [
  { id: 't1', nip: '19880101', name: 'Ust. Muhammad Ridwan', gender: 'L', phone: '081234567001', specialty: 'Fiqih & Nahwu' },
  { id: 't2', nip: '19900412', name: 'Ustazah Siti Aminah', gender: 'P', phone: '081234567002', specialty: "Al-Qur'an & Tajwid" },
  { id: 't3', nip: '19850720', name: 'Ust. Abdul Karim', gender: 'L', phone: '081234567003', specialty: 'Hadis & Bahasa Arab' },
  { id: 't4', nip: '19920915', name: 'Ustazah Nur Hidayah', gender: 'P', phone: '081234567004', specialty: 'Akidah Akhlak & SKI' },
];

export const SEED_CLASSES: ClassRoom[] = [
  { id: 'c1', name: '1A Awaliyah', level: 'Awaliyah', waliId: 't2', waliName: 'Ustazah Siti Aminah' },
  { id: 'c1b', name: '1B Awaliyah', level: 'Awaliyah', waliId: 't2', waliName: 'Ustazah Siti Aminah' },
  { id: 'c2', name: '2A Awaliyah', level: 'Awaliyah', waliId: 't4', waliName: 'Ustazah Nur Hidayah' },
  { id: 'c2b', name: '2B Awaliyah', level: 'Awaliyah', waliId: 't4', waliName: 'Ustazah Nur Hidayah' },
  { id: 'c3', name: '3A Awaliyah', level: 'Awaliyah', waliId: 't1', waliName: 'Ust. Muhammad Ridwan' },
  { id: 'c3b', name: '3B Awaliyah', level: 'Awaliyah', waliId: 't1', waliName: 'Ust. Muhammad Ridwan' },
  { id: 'c4', name: '1 Wustho', level: 'Wustho', waliId: 't3', waliName: 'Ust. Abdul Karim' },
  { id: 'c5', name: '2 Wustho', level: 'Wustho', waliId: 't1', waliName: 'Ust. Muhammad Ridwan' },
  { id: 'c6', name: '3 Wustho', level: 'Wustho', waliId: 't3', waliName: 'Ust. Abdul Karim' },
];

export const SEED_SUBJECTS: Subject[] = [
  { id: 'm1', code: 'QUR', name: "Al-Qur'an", kkm: 75 },
  { id: 'm2', code: 'TJW', name: 'Tajwid', kkm: 75 },
  { id: 'm3', code: 'FQH', name: 'Fiqih', kkm: 75 },
  { id: 'm4', code: 'AKD', name: 'Akidah Akhlak', kkm: 75 },
  { id: 'm5', code: 'HDS', name: 'Hadis', kkm: 75 },
  { id: 'm6', code: 'NHW', name: 'Nahwu', kkm: 70 },
  { id: 'm7', code: 'SRF', name: 'Sharaf', kkm: 70 },
  { id: 'm8', code: 'ARB', name: 'Bahasa Arab', kkm: 75 },
  { id: 'm9', code: 'SKI', name: 'Sejarah Islam', kkm: 75 },
  { id: 'm10', code: 'HFZ', name: "Hafalan Al-Qur'an", kkm: 80 },
];

export const SEED_STUDENTS: Student[] = [
  ...ALL_UPLOADED_SANTRI,
  { id: 's1', nis: '2026001', name: 'Ahmad Fauzi', birthPlace: 'Jember', birthDate: '2012-03-14', gender: 'L', address: 'Kalisat, Jember', parentName: 'H. Hasan Basri', classId: 'c1', status: 'Aktif', photoUrl: '' },
  { id: 's2', nis: '2026002', name: 'Siti Aisyah', birthPlace: 'Bondowoso', birthDate: '2012-06-21', gender: 'P', address: 'Sukosari, Jember', parentName: 'Bpk. M. Yusuf', classId: 'c1', status: 'Aktif', photoUrl: '' },
  { id: 's3', nis: '2026003', name: 'Muhammad Rizky', birthPlace: 'Jember', birthDate: '2011-01-10', gender: 'L', address: 'Ledokombo, Jember', parentName: 'Bpk. Abdullah', classId: 'c2', status: 'Aktif', photoUrl: '' },
  { id: 's4', nis: '2026004', name: 'Fatimah Az-Zahra', birthPlace: 'Situbondo', birthDate: '2011-09-05', gender: 'P', address: 'Kalisat, Jember', parentName: 'Hj. Khadijah', classId: 'c2', status: 'Aktif', photoUrl: '' },
  { id: 's5', nis: '2026005', name: 'Zainal Abidin', birthPlace: 'Jember', birthDate: '2010-11-28', gender: 'L', address: 'Sumberjambe, Jember', parentName: 'Bpk. Sulaiman', classId: 'c3', status: 'Aktif', photoUrl: '' },
];

type RawGrade = { studentId: string; subjectId: string; classId: string; tugas: number; harian: number; uts: number; uas: number; praktik: number; desc: string };

const RAW_GRADES: RawGrade[] = [
  { studentId: 's1', subjectId: 'm1', classId: 'c1', tugas: 88, harian: 90, uts: 86, uas: 92, praktik: 90, desc: "Sangat baik dalam membaca Al-Qur'an sesuai kaidah tajwid." },
  { studentId: 's1', subjectId: 'm2', classId: 'c1', tugas: 85, harian: 84, uts: 82, uas: 88, praktik: 86, desc: 'Baik dalam memahami hukum bacaan nun mati dan mim mati.' },
  { studentId: 's1', subjectId: 'm3', classId: 'c1', tugas: 90, harian: 88, uts: 85, uas: 89, praktik: 92, desc: 'Sangat baik dalam praktik wudhu dan tata cara shalat fardhu.' },
  { studentId: 's1', subjectId: 'm4', classId: 'c1', tugas: 92, harian: 90, uts: 88, uas: 94, praktik: 90, desc: 'Menunjukkan akhlak terpuji dalam keseharian di pondok.' },
  { studentId: 's1', subjectId: 'm5', classId: 'c1', tugas: 84, harian: 82, uts: 80, uas: 85, praktik: 84, desc: 'Baik dalam menghafal hadis pilihan tentang niat dan adab.' },
  { studentId: 's1', subjectId: 'm6', classId: 'c1', tugas: 78, harian: 80, uts: 76, uas: 82, praktik: 78, desc: 'Cukup baik dalam memahami i’rab dasar, perlu latihan rutin.' },
  { studentId: 's1', subjectId: 'm7', classId: 'c1', tugas: 80, harian: 79, uts: 78, uas: 81, praktik: 80, desc: 'Baik dalam tashrif istilahiy dasar fi’il tsulatsi mujarrad.' },
  { studentId: 's1', subjectId: 'm8', classId: 'c1', tugas: 86, harian: 85, uts: 82, uas: 88, praktik: 85, desc: 'Baik dalam muhadatsah dan kosakata bahasa Arab harian.' },
  { studentId: 's1', subjectId: 'm9', classId: 'c1', tugas: 88, harian: 86, uts: 84, uas: 90, praktik: 85, desc: 'Sangat baik dalam menceritakan sirah nabawiyah.' },
  { studentId: 's1', subjectId: 'm10', classId: 'c1', tugas: 90, harian: 92, uts: 88, uas: 92, praktik: 94, desc: 'Sangat baik dalam setoran hafalan Juz 30 dengan lancar.' },
  { studentId: 's2', subjectId: 'm1', classId: 'c1', tugas: 92, harian: 94, uts: 90, uas: 95, praktik: 93, desc: "Istimewa dalam makhraj dan kelancaran membaca Al-Qur'an." },
  { studentId: 's2', subjectId: 'm3', classId: 'c1', tugas: 86, harian: 85, uts: 84, uas: 88, praktik: 87, desc: 'Baik dalam penguasaan materi thaharah dan shalat.' },
  { studentId: 's3', subjectId: 'm1', classId: 'c2', tugas: 82, harian: 80, uts: 78, uas: 84, praktik: 82, desc: "Baik dalam bacaan Al-Qur'an, tingkatkan konsistensi mad." },
  { studentId: 's4', subjectId: 'm3', classId: 'c2', tugas: 90, harian: 91, uts: 89, uas: 92, praktik: 90, desc: 'Sangat baik dalam memahami bab muamalah dan zakat.' },
  { studentId: 's5', subjectId: 'm6', classId: 'c3', tugas: 85, harian: 84, uts: 82, uas: 86, praktik: 84, desc: 'Baik dalam analisis nahwu kitab kuning dasar.' },
];

export function buildSeedGrades(actorUid: string): Grade[] {
  return RAW_GRADES.map((g) => ({
    id: `${g.studentId}_${g.subjectId}_Ganjil`,
    studentId: g.studentId,
    subjectId: g.subjectId,
    classId: g.classId,
    semester: 'Ganjil',
    tugas: g.tugas,
    harian: g.harian,
    uts: g.uts,
    uas: g.uas,
    praktik: g.praktik,
    finalScore: calcFinalScore(g),
    desc: g.desc,
    updatedBy: actorUid,
  }));
}

export function buildSeedAkhlak(actorUid: string): Akhlak[] {
  return [
    { id: 's1_Ganjil', studentId: 's1', semester: 'Ganjil', guru: 'A', ortu: 'A', jamaah: 'A', mengaji: 'B', rapi: 'A', sopan: 'A', tanggung: 'B', aktif: 'A', updatedBy: actorUid },
    { id: 's2_Ganjil', studentId: 's2', semester: 'Ganjil', guru: 'A', ortu: 'A', jamaah: 'A', mengaji: 'A', rapi: 'A', sopan: 'A', tanggung: 'A', aktif: 'A', updatedBy: actorUid },
  ];
}

export function buildSeedAttendance(actorUid: string): Attendance[] {
  return [
    { id: 's1_Ganjil', studentId: 's1', semester: 'Ganjil', sakit: 1, izin: 2, alpa: 0, updatedBy: actorUid },
    { id: 's2_Ganjil', studentId: 's2', semester: 'Ganjil', sakit: 0, izin: 1, alpa: 0, updatedBy: actorUid },
    { id: 's3_Ganjil', studentId: 's3', semester: 'Ganjil', sakit: 2, izin: 0, alpa: 1, updatedBy: actorUid },
  ];
}

export function buildSeedRecords(actorUid: string): DisciplineRecord[] {
  return [
    { id: 'r1', studentId: 's1', studentName: 'Ahmad Fauzi', type: 'Prestasi', desc: 'Juara 2 Lomba Tartil Al-Qur’an Antar Kamar', points: 20, date: '2026-10-12', createdBy: actorUid },
    { id: 'r2', studentId: 's3', studentName: 'Muhammad Rizky', type: 'Pelanggaran', desc: 'Terlambat mengikuti shalat Subuh berjamaah', points: -10, date: '2026-11-03', createdBy: actorUid },
    { id: 'r3', studentId: 's2', studentName: 'Siti Aisyah', type: 'Prestasi', desc: 'Santri Terdisiplin Bulan Oktober', points: 25, date: '2026-11-01', createdBy: actorUid },
  ];
}

export function buildSeedWaliNotes(actorUid: string): WaliNote[] {
  return [
    { id: 's1_Ganjil', studentId: 's1', semester: 'Ganjil', note: 'Ahmad Fauzi menunjukkan perkembangan akademik dan akhlak yang sangat membanggakan. Pertahankan semangat mengaji dan tingkatkan ketelitian dalam pelajaran Nahwu.', decision: 'Naik Kelas / Lanjut Semester Berikutnya', updatedBy: actorUid },
    { id: 's2_Ganjil', studentId: 's2', semester: 'Ganjil', note: 'Siti Aisyah adalah santriwati yang rajin, santun, dan menjadi teladan bagi teman-temannya.', decision: 'Naik Kelas / Lanjut Semester Berikutnya', updatedBy: actorUid },
  ];
}

export function buildSeedAnnouncements(actorUid: string): Announcement[] {
  return [
    { id: 'a1', title: 'Jadwal UAS Semester Ganjil 2026/2027', body: 'Ujian Akhir Semester akan dilaksanakan mulai tanggal 7 s.d. 14 Desember 2026. Mohon seluruh santri mempersiapkan diri.', date: '2026-12-01', createdBy: actorUid },
    { id: 'a2', title: 'Batas Akhir Input Nilai Ustaz/Ustazah', body: 'Dimohon seluruh dewan asatidz menyelesaikan input nilai dan akhlak sebelum 18 Desember 2026 untuk validasi Kepala Pondok.', date: '2026-12-05', createdBy: actorUid },
  ];
}
