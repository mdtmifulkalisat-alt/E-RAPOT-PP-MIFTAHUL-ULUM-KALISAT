import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Lock,
  LockOpen,
  Megaphone,
  Plus,
  Printer,
  School,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Announcement,
  ClassRoom,
  Grade,
  SchoolSettings,
  Student,
  Subject,
  Teacher,
  UserRole,
  ViewId,
} from '../types';
import { calcFinalScore, getPredicate } from '../utils/academic';
import { Modal } from './UI';

interface DashboardViewProps {
  role: UserRole;
  settings: SchoolSettings;
  students: Student[];
  teachers: Teacher[];
  classes: ClassRoom[];
  subjects: Subject[];
  grades: Grade[];
  announcements: Announcement[];
  onNavigate: (view: ViewId) => void;
  onAddAnnouncement: (title: string, body: string) => Promise<void>;
  onDeleteAnnouncement: (id: string) => Promise<void>;
  onToggleLock: () => Promise<void>;
  onSeedSample?: () => Promise<void>;
  pendingSync?: boolean;
  onSyncToCloud?: () => Promise<void>;
}

const PREDICATE_COLORS: Record<string, string> = {
  'Predikat A': '#065f46',
  'Predikat B': '#0284c7',
  'Predikat C': '#b8922e',
  'Predikat D': '#dc2626',
};

export function DashboardView({
  role,
  settings,
  students,
  teachers,
  classes,
  subjects,
  grades,
  announcements,
  onNavigate,
  onAddAnnouncement,
  onDeleteAnnouncement,
  onToggleLock,
  onSeedSample,
  pendingSync,
  onSyncToCloud,
}: DashboardViewProps) {
  const canManageAnn = role === 'admin' || role === 'kepala';
  const [annOpen, setAnnOpen] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const avgAll = useMemo(() => {
    if (!grades.length) return '0.0';
    const sum = grades.reduce((acc, g) => acc + calcFinalScore(g), 0);
    return (sum / grades.length).toFixed(1);
  }, [grades]);

  const classChartData = useMemo(() => {
    return classes.map((c) => {
      const sIds = new Set(students.filter((s) => s.classId === c.id).map((s) => s.id));
      const vals = grades
        .filter((g) => sIds.has(g.studentId))
        .map((g) => calcFinalScore(g));
      const avg = vals.length ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)) : 0;
      return { name: c.name, rataRata: avg };
    });
  }, [classes, students, grades]);

  const predicateChartData = useMemo(() => {
    const counts = { A: 0, B: 0, C: 0, D: 0 };
    grades.forEach((g) => {
      counts[getPredicate(calcFinalScore(g)).p] += 1;
    });
    return [
      { name: 'Predikat A', value: counts.A },
      { name: 'Predikat B', value: counts.B },
      { name: 'Predikat C', value: counts.C },
      { name: 'Predikat D', value: counts.D },
    ].filter((d) => d.value > 0);
  }, [grades]);

  const activeStudentsCount = students.filter((s) => s.status === 'Aktif').length;

  async function handleAddAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    setSubmitting(true);
    try {
      await onAddAnnouncement(annTitle.trim(), annBody.trim());
      setAnnTitle('');
      setAnnBody('');
      setAnnOpen(false);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSeed() {
    if (!onSeedSample) return;
    setSeeding(true);
    try {
      await onSeedSample();
    } finally {
      setSeeding(false);
    }
  }

  async function handleSync() {
    if (!onSyncToCloud) return;
    setSyncing(true);
    try {
      await onSyncToCloud();
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Pending outer-portal changes sync banner for Google Admin */}
      {role === 'admin' && pendingSync && onSyncToCloud && (
        <div className="bg-white rounded-2xl border border-sky-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Ada perubahan dari Portal Luar</h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Input nilai, akhlak, kehadiran, atau catatan yang dibuat melalui portal Kepala/Ustaz/Wali Kelas di perangkat ini siap disinkronkan ke cloud Firestore.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {syncing ? 'Menyinkronkan...' : 'Sinkronkan ke Cloud'}
          </button>
        </div>
      )}

      {/* First-time setup prompt for Admin when database is empty */}
      {role === 'admin' && students.length === 0 && classes.length === 0 && onSeedSample && (
        <div className="bg-white rounded-2xl border border-[#d4af37]/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Database masih kosong</h3>
            <p className="text-xs text-slate-600 mt-1">
              Muat data contoh awal PP Miftahul Ulum Kalisat (5 santri, 4 pengajar, 3 kelas, 10 mapel, nilai, akhlak, kehadiran, dan pengumuman) untuk langsung mulai mencoba seluruh fitur.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSeed}
            disabled={seeding}
            className="px-4 py-2.5 rounded-xl bg-[#064e3b] hover:bg-[#065f46] disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {seeding ? 'Memuat Data...' : 'Muat Data Contoh Awal'}
          </button>
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Santri</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{students.length}</p>
            <p className="text-xs text-emerald-800 mt-0.5">{activeStudentsCount} aktif</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#064e3b] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">Ustaz & Ustazah</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{teachers.length}</p>
            <p className="text-xs text-slate-500 mt-0.5">Tenaga pengajar</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">Kelas & Rombel</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{classes.length}</p>
            <p className="text-xs text-slate-500 mt-0.5">{subjects.length} mata pelajaran</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-800 flex items-center justify-center shrink-0">
            <School className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[#064e3b] text-white rounded-2xl p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#f5e6b3]">Rata-rata Nilai</p>
            <p className="text-2xl font-bold mt-1 tabular-nums">{avgAll}</p>
            <p className="text-xs text-emerald-100/80 mt-0.5">
              {settings.academicYear} · {settings.semester}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-white/10 text-[#e6c86a] flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Charts */}
      {role !== 'santri' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-4">Perkembangan Akademik per Kelas</h3>
            <div className="h-64 w-full">
              {classChartData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  Belum ada data kelas atau nilai.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={classChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#475569' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '10px',
                        border: '1px solid #cbd5e1',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="rataRata" name="Rata-rata Nilai" fill="#065f46" radius={[6, 6, 0, 0]} maxBarSize={56} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-4">Distribusi Predikat Nilai</h3>
            <div className="h-64 w-full">
              {predicateChartData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  Belum ada nilai yang diinput.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={predicateChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      {predicateChartData.map((entry) => (
                        <Cell key={entry.name} fill={PREDICATE_COLORS[entry.name] || '#64748b'} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '10px',
                        border: '1px solid #cbd5e1',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            {predicateChartData.length > 0 && (
              <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-slate-600 -mt-3">
                {predicateChartData.map((d) => (
                  <span key={d.name} className="inline-flex items-center gap-1.5 tabular-nums">
                    <span
                      className="w-2.5 h-2.5 rounded-sm inline-block"
                      style={{ backgroundColor: PREDICATE_COLORS[d.name] }}
                    />
                    {d.name}: {d.value}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Announcements & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#b8922e]" />
              Pengumuman Pondok Pesantren
            </h3>
            {canManageAnn && (
              <button
                type="button"
                onClick={() => setAnnOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#064e3b] hover:bg-[#065f46] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah
              </button>
            )}
          </div>

          {announcements.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">Belum ada pengumuman pondok saat ini.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {announcements.map((a) => (
                <div key={a.id} className="py-3.5 first:pt-1 last:pb-1 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-slate-900">{a.title}</p>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{a.body}</p>
                    <p className="text-xs text-slate-400 mt-1.5 font-mono tabular-nums">{a.date}</p>
                  </div>
                  {canManageAnn && (
                    <button
                      type="button"
                      onClick={() => void onDeleteAnnouncement(a.id)}
                      className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors shrink-0 cursor-pointer"
                      aria-label={`Hapus pengumuman ${a.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Akses Cepat</h3>
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onNavigate('raport')}
              className="w-full p-3.5 rounded-xl border border-slate-200 hover:border-[#065f46] hover:bg-emerald-50/40 text-left transition-colors flex items-center gap-3 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#064e3b] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900">Cetak E-Raport A4</div>
                <div className="text-xs text-slate-500">Pratinjau & simpan ke PDF</div>
              </div>
            </button>

            {role !== 'santri' && (
              <button
                type="button"
                onClick={() => onNavigate('grades')}
                className="w-full p-3.5 rounded-xl border border-slate-200 hover:border-[#b8922e] hover:bg-amber-50/40 text-left transition-colors flex items-center gap-3 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-[#b8922e] shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900">Input Nilai Akademik</div>
                  <div className="text-xs text-slate-500">Hitung akhir & deskripsi otomatis</div>
                </div>
              </button>
            )}

            {canManageAnn && (
              <button
                type="button"
                onClick={() => void onToggleLock()}
                className="w-full p-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-left transition-colors flex items-center gap-3 cursor-pointer"
              >
                {settings.raportLocked ? (
                  <LockOpen className="w-4 h-4 text-[#065f46] shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 text-amber-700 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900">
                    {settings.raportLocked ? 'Buka Kunci Rapor' : 'Validasi & Kunci Rapor'}
                  </div>
                  <div className="text-xs text-slate-500">
                    Status: {settings.raportLocked ? 'Terkunci (Disahkan)' : 'Periode input aktif'}
                  </div>
                </div>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Modal Add Announcement */}
      <Modal open={annOpen} title="Tambah Pengumuman Pondok" onClose={() => setAnnOpen(false)} maxWidth="max-w-lg">
        <form onSubmit={handleAddAnnouncement} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Judul Pengumuman</label>
            <input
              type="text"
              required
              maxLength={150}
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Contoh: Jadwal Pembagian Rapor Semester Ganjil"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none focus:border-[#064e3b] focus:ring-2 focus:ring-[#064e3b]/15"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Isi Pengumuman</label>
            <textarea
              required
              rows={4}
              maxLength={800}
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              placeholder="Tulis informasi lengkap untuk santri, wali, dan dewan asatidz..."
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none focus:border-[#064e3b] focus:ring-2 focus:ring-[#064e3b]/15"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAnnOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-[#064e3b] hover:bg-[#065f46] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Pengumuman'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
