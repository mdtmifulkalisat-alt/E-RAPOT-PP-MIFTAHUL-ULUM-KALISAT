import { Akhlak, ClassRoom, Grade, Student, UserRole } from '../types';

export const AKHLAK_FIELDS: { key: keyof Pick<Akhlak, 'guru' | 'ortu' | 'jamaah' | 'mengaji' | 'rapi' | 'sopan' | 'tanggung' | 'aktif'>; label: string; short: string }[] = [
  { key: 'guru', label: 'Akhlak kepada Guru', short: 'Guru' },
  { key: 'ortu', label: 'Akhlak kepada Orang Tua', short: 'Ortu' },
  { key: 'jamaah', label: 'Kedisiplinan Berjamaah', short: 'Jamaah' },
  { key: 'mengaji', label: 'Kedisiplinan Mengaji', short: 'Mengaji' },
  { key: 'rapi', label: 'Kerapian & Kebersihan', short: 'Rapi' },
  { key: 'sopan', label: 'Kesopanan', short: 'Sopan' },
  { key: 'tanggung', label: 'Tanggung Jawab', short: 'Tg. Jawab' },
  { key: 'aktif', label: 'Keaktifan Kegiatan Pondok', short: 'Aktif' },
];

export function calcFinalScore(g?: Partial<Pick<Grade, 'tugas' | 'harian' | 'uts' | 'uas' | 'praktik'>>): number {
  if (!g) return 0;
  const n = (v: unknown) => Math.max(0, Math.min(100, Number(v) || 0));
  return Math.round((n(g.tugas) * 0.15 + n(g.harian) * 0.2 + n(g.uts) * 0.2 + n(g.uas) * 0.3 + n(g.praktik) * 0.15) * 10) / 10;
}

export function getPredicate(score: number): { p: 'A' | 'B' | 'C' | 'D'; label: string; textClass: string } {
  if (score >= 90) return { p: 'A', label: 'Sangat Baik', textClass: 'text-emerald-800' };
  if (score >= 80) return { p: 'B', label: 'Baik', textClass: 'text-sky-800' };
  if (score >= 70) return { p: 'C', label: 'Cukup', textClass: 'text-amber-700' };
  return { p: 'D', label: 'Perlu Bimbingan', textClass: 'text-red-700' };
}

export function autoDesc(subjectName: string, score: number): string {
  if (score >= 90) return `Menunjukkan penguasaan yang sangat baik dan istimewa pada mata pelajaran ${subjectName}.`;
  if (score >= 80) return `Menunjukkan penguasaan yang baik dalam memahami materi ${subjectName}.`;
  if (score >= 70) return `Cukup menguasai materi dasar ${subjectName}, disarankan meningkatkan latihan.`;
  return `Perlu pendampingan dan bimbingan lebih lanjut dalam memahami materi ${subjectName}.`;
}

export function getRoleLabel(role: UserRole): string {
  const labels: Record<UserRole, string> = {
    admin: 'Administrator',
    kepala: 'Kepala Pondok',
    ustaz: 'Ustaz / Ustazah',
    wali: 'Wali Kelas',
    santri: 'Santri / Wali',
  };
  return labels[role] || role;
}

export function getInitials(name: string): string {
  return (name || 'S')
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function formatNowTimestamp(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function clampStr(val: string, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

export function sanitizeHttpsUrl(val: string): string {
  const trimmed = (val || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('https://')) return trimmed.slice(0, 500);
  return '';
}

export function clampScore(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num * 10) / 10));
}

export function clampInt(val: unknown, min = 0, max = 365): number {
  const num = Math.round(Number(val));
  if (!Number.isFinite(num)) return min;
  return Math.max(min, Math.min(max, num));
}

export function downloadFile(filename: string, content: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportStudentsCSV(students: Student[], classes: ClassRoom[]): void {
  const className = (id: string) => classes.find((c) => c.id === id)?.name || '-';
  const headers = ['NIS', 'Nama', 'Tempat Lahir', 'Tanggal Lahir', 'JK', 'Kelas', 'Orang Tua', 'Alamat', 'Status'];
  const rows = students.map((s) => [
    s.nis,
    s.name,
    s.birthPlace,
    s.birthDate,
    s.gender,
    className(s.classId),
    s.parentName,
    s.address,
    s.status,
  ]);
  const csv = [headers, ...rows]
    .map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  downloadFile('Data_Santri_PPMU_Kalisat.csv', csv, 'text/csv;charset=utf-8;');
}
