import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Printer, Users, X } from 'lucide-react';
import {
  Akhlak,
  Attendance,
  ClassRoom,
  Grade,
  SchoolSettings,
  Student,
  Subject,
  UserRole,
  WaliNote,
} from '../types';
import { calcFinalScore, getPredicate } from '../utils/academic';
import { PesantrenLogo } from './PesantrenLogo';
import { EmptyState, Modal } from './UI';

interface RaportViewProps {
  role: UserRole;
  settings: SchoolSettings;
  classes: ClassRoom[];
  subjects: Subject[];
  students: Student[];
  grades: Grade[];
  akhlakList: Akhlak[];
  attendanceList: Attendance[];
  waliNotes: WaliNote[];
  onSaveWaliNote: (
    data: { studentId: string; note: string; decision: string },
    studentName: string,
    exists: boolean
  ) => Promise<void>;
}

interface RaportSheetProps {
  student: Student;
  settings: SchoolSettings;
  classes: ClassRoom[];
  subjects: Subject[];
  grades: Grade[];
  akhlakList: Akhlak[];
  attendanceList: Attendance[];
  waliNotes: WaliNote[];
  formattedDate: string;
  pageBreak?: boolean;
}

function RaportSheet({
  student,
  settings,
  classes,
  subjects,
  grades,
  akhlakList,
  attendanceList,
  waliNotes,
  formattedDate,
  pageBreak = false,
}: RaportSheetProps) {
  const cls = classes.find((c) => c.id === student.classId);
  const sem = settings.semester;
  const att = attendanceList.find(
    (a) => a.studentId === student.id && a.semester === sem
  ) || { sakit: 0, izin: 0, alpa: 0 };
  const ak = akhlakList.find(
    (a) => a.studentId === student.id && a.semester === sem
  ) || { guru: 'B', ortu: 'B', jamaah: 'B', mengaji: 'B', rapi: 'B', sopan: 'B', tanggung: 'B', aktif: 'B' };
  const wn = waliNotes.find(
    (w) => w.studentId === student.id && w.semester === sem
  ) || {
    note: 'Pertahankan semangat belajar dan tingkatkan kedisiplinan ibadah di pondok pesantren.',
    decision: 'Lanjut ke Semester Berikutnya / Naik Kelas',
  };

  const studentGrades = subjects.map((m) => {
    const g = grades.find(
      (x) => x.studentId === student.id && x.subjectId === m.id && x.semester === sem
    );
    const akhir = g ? calcFinalScore(g) : 0;
    return { subject: m, grade: g, akhir, predicate: g ? getPredicate(akhir).p : '-' };
  });

  const gradedOnly = studentGrades.filter((x) => Boolean(x.grade));
  const avgScore = gradedOnly.length
    ? (gradedOnly.reduce((a, b) => a + b.akhir, 0) / gradedOnly.length).toFixed(1)
    : '-';

  return (
    <div
      className={`print-sheet bg-white max-w-[210mm] mx-auto p-8 sm:p-11 border border-slate-200 rounded-xl text-slate-900 shadow-sm ${
        pageBreak ? 'print-page-break' : ''
      }`}
    >
      {/* Kop Surat */}
      <div className="flex items-center justify-between border-b-4 border-double border-[#064e3b] pb-4 mb-5 gap-4">
        <div className="w-16 h-16 rounded-full border-2 border-[#d4af37] bg-[#064e3b] flex items-center justify-center shrink-0">
          <PesantrenLogo className="w-11 h-11" variant="gold" />
        </div>
        <div className="text-center flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#065f46]">
            Yayasan Pendidikan Islam
          </p>
          <h1 className="text-lg sm:text-xl font-bold uppercase text-[#043629] leading-tight mt-0.5">
            {settings.schoolName}
          </h1>
          <p
            className="text-base text-[#b8922e] leading-snug"
            style={{ fontFamily: 'var(--font-arabic)' }}
            dir="rtl"
          >
            مفتاح العلوم كاليسات
          </p>
          <p className="text-[11px] text-slate-600 mt-0.5">{settings.address}</p>
        </div>
        <div className="w-16 text-right text-[10px] text-slate-500 font-mono shrink-0">
          A4
          <br />
          E-RAPORT
        </div>
      </div>

      <div className="text-center mb-5">
        <h2 className="text-sm font-bold uppercase underline tracking-wider text-slate-900">
          Laporan Hasil Belajar Santri (E-Raport)
        </h2>
      </div>

      {/* Identitas Santri */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs mb-5 bg-slate-50 p-3.5 rounded-lg border border-slate-300">
        <div className="flex">
          <span className="w-28 font-semibold text-slate-700 shrink-0">Nama Santri</span>
          <span>: {student.name}</span>
        </div>
        <div className="flex">
          <span className="w-28 font-semibold text-slate-700 shrink-0">Tahun Ajaran</span>
          <span className="tabular-nums">: {settings.academicYear}</span>
        </div>
        <div className="flex">
          <span className="w-28 font-semibold text-slate-700 shrink-0">NIS</span>
          <span className="font-mono tabular-nums">: {student.nis}</span>
        </div>
        <div className="flex">
          <span className="w-28 font-semibold text-slate-700 shrink-0">Semester</span>
          <span>: {sem}</span>
        </div>
        <div className="flex">
          <span className="w-28 font-semibold text-slate-700 shrink-0">Kelas / Tingkat</span>
          <span>
            : {cls?.name || '-'} ({cls?.level || '-'})
          </span>
        </div>
        <div className="flex">
          <span className="w-28 font-semibold text-slate-700 shrink-0">Status</span>
          <span>: {student.status}</span>
        </div>
      </div>

      {/* A. Capaian Akademik */}
      <h3 className="text-xs font-bold uppercase mb-1.5 text-[#043629]">
        A. Capaian Nilai Akademik
      </h3>
      <table className="w-full text-[11px] border-collapse border border-slate-400 mb-5">
        <thead className="bg-[#064e3b] text-white">
          <tr>
            <th className="border border-slate-400 py-1.5 px-2 w-8 text-center">No</th>
            <th className="border border-slate-400 py-1.5 px-2 text-left">Mata Pelajaran</th>
            <th className="border border-slate-400 py-1.5 px-2 w-12 text-center">KKM</th>
            <th className="border border-slate-400 py-1.5 px-2 w-14 text-center">Nilai</th>
            <th className="border border-slate-400 py-1.5 px-2 w-14 text-center">Predikat</th>
            <th className="border border-slate-400 py-1.5 px-2 text-left">Deskripsi Pencapaian</th>
          </tr>
        </thead>
        <tbody>
          {studentGrades.map(({ subject, grade, akhir, predicate }, i) => (
            <tr key={subject.id}>
              <td className="border border-slate-400 py-1.5 px-2 text-center tabular-nums">{i + 1}</td>
              <td className="border border-slate-400 py-1.5 px-2 font-medium">{subject.name}</td>
              <td className="border border-slate-400 py-1.5 px-2 text-center font-mono tabular-nums">{subject.kkm}</td>
              <td className="border border-slate-400 py-1.5 px-2 text-center font-mono font-bold tabular-nums">
                {grade ? akhir : '-'}
              </td>
              <td className="border border-slate-400 py-1.5 px-2 text-center font-bold">{predicate}</td>
              <td className="border border-slate-400 py-1.5 px-2">
                {grade ? grade.desc : 'Belum dinilai'}
              </td>
            </tr>
          ))}
          <tr className="bg-slate-50 font-semibold">
            <td colSpan={3} className="border border-slate-400 py-1.5 px-2 text-right">
              Rata-rata Nilai Akhir
            </td>
            <td className="border border-slate-400 py-1.5 px-2 text-center font-mono font-bold tabular-nums">
              {avgScore}
            </td>
            <td colSpan={2} className="border border-slate-400 py-1.5 px-2 text-slate-600 font-normal">
              {gradedOnly.length} dari {subjects.length} mata pelajaran telah dinilai
            </td>
          </tr>
        </tbody>
      </table>

      {/* B & C */}
      <div className="grid grid-cols-2 gap-4 mb-5">
        <div>
          <h3 className="text-xs font-bold uppercase mb-1.5 text-[#043629]">
            B. Akhlak & Kedisiplinan
          </h3>
          <table className="w-full text-[11px] border-collapse border border-slate-400">
            <tbody>
              <tr>
                <td className="border border-slate-400 py-1 px-2">Akhlak kepada Guru</td>
                <td className="border border-slate-400 py-1 px-2 text-center font-bold w-12 font-mono">{ak.guru}</td>
              </tr>
              <tr>
                <td className="border border-slate-400 py-1 px-2">Akhlak kepada Orang Tua</td>
                <td className="border border-slate-400 py-1 px-2 text-center font-bold font-mono">{ak.ortu}</td>
              </tr>
              <tr>
                <td className="border border-slate-400 py-1 px-2">Kedisiplinan Berjamaah</td>
                <td className="border border-slate-400 py-1 px-2 text-center font-bold font-mono">{ak.jamaah}</td>
              </tr>
              <tr>
                <td className="border border-slate-400 py-1 px-2">Kedisiplinan Mengaji</td>
                <td className="border border-slate-400 py-1 px-2 text-center font-bold font-mono">{ak.mengaji}</td>
              </tr>
              <tr>
                <td className="border border-slate-400 py-1 px-2">Kerapian & Kebersihan</td>
                <td className="border border-slate-400 py-1 px-2 text-center font-bold font-mono">{ak.rapi}</td>
              </tr>
              <tr>
                <td className="border border-slate-400 py-1 px-2">Kesopanan & Tanggung Jawab</td>
                <td className="border border-slate-400 py-1 px-2 text-center font-bold font-mono">{ak.sopan}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase mb-1.5 text-[#043629]">
            C. Ketidakhadiran
          </h3>
          <table className="w-full text-[11px] border-collapse border border-slate-400 mb-3">
            <tbody>
              <tr>
                <td className="border border-slate-400 py-1 px-2">Sakit</td>
                <td className="border border-slate-400 py-1 px-2 text-center w-24 tabular-nums">{att.sakit} hari</td>
              </tr>
              <tr>
                <td className="border border-slate-400 py-1 px-2">Izin</td>
                <td className="border border-slate-400 py-1 px-2 text-center tabular-nums">{att.izin} hari</td>
              </tr>
              <tr>
                <td className="border border-slate-400 py-1 px-2">Tanpa Keterangan (Alpa)</td>
                <td className="border border-slate-400 py-1 px-2 text-center tabular-nums">{att.alpa} hari</td>
              </tr>
            </tbody>
          </table>
          <div className="text-[11px] p-2.5 border border-slate-400 rounded-sm">
            <strong className="text-[#043629]">Keputusan:</strong>
            <div className="mt-0.5">{wn.decision}</div>
          </div>
        </div>
      </div>

      {/* D. Catatan Wali Kelas */}
      <h3 className="text-xs font-bold uppercase mb-1 text-[#043629]">
        D. Catatan Wali Kelas
      </h3>
      <div className="border border-slate-400 p-3 text-[11px] italic mb-7 min-h-[50px] leading-relaxed">
        “{wn.note}”
      </div>

      {/* Signatures */}
      <div className="grid grid-cols-3 gap-4 text-center text-[11px] pt-2">
        <div>
          <p>Mengetahui,</p>
          <p className="font-semibold">Orang Tua / Wali Santri</p>
          <div className="h-16" />
          <p className="font-semibold underline">({student.parentName})</p>
        </div>
        <div>
          <p>&nbsp;</p>
          <p className="font-semibold">Wali Kelas</p>
          <div className="h-16" />
          <p className="font-semibold underline">{cls?.waliName || '-'}</p>
        </div>
        <div>
          <p>
            {settings.city}, {formattedDate}
          </p>
          <p className="font-semibold">Kepala Pondok</p>
          <div className="h-16" />
          <p className="font-semibold underline">{settings.headmaster}</p>
        </div>
      </div>
    </div>
  );
}

export function RaportView({
  role,
  settings,
  classes,
  subjects,
  students,
  grades,
  akhlakList,
  attendanceList,
  waliNotes,
  onSaveWaliNote,
}: RaportViewProps) {
  const [filterClass, setFilterClass] = useState('');
  const [selectedId, setSelectedId] = useState(students[0]?.id || '');
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteForm, setNoteForm] = useState({ note: '', decision: '' });
  const [saving, setSaving] = useState(false);
  const [printAllMode, setPrintAllMode] = useState(false);

  const visibleStudents = useMemo(() => {
    const base = filterClass ? students.filter((s) => s.classId === filterClass) : students;
    return [...base].sort((a, b) => {
      const ca = classes.find((c) => c.id === a.classId)?.name || '';
      const cb = classes.find((c) => c.id === b.classId)?.name || '';
      const clsCmp = ca.localeCompare(cb, 'id', { numeric: true });
      if (clsCmp !== 0) return clsCmp;
      return a.name.localeCompare(b.name, 'id');
    });
  }, [students, classes, filterClass]);

  const student = useMemo(
    () => visibleStudents.find((s) => s.id === selectedId) || visibleStudents[0] || null,
    [visibleStudents, selectedId]
  );

  const canNote = role === 'admin' || role === 'wali' || role === 'kepala';

  useEffect(() => {
    if (!printAllMode) return;
    const handleAfterPrint = () => setPrintAllMode(false);
    window.addEventListener('afterprint', handleAfterPrint);
    const timer = window.setTimeout(() => {
      window.print();
    }, 150);
    return () => {
      window.removeEventListener('afterprint', handleAfterPrint);
      window.clearTimeout(timer);
    };
  }, [printAllMode]);

  const formattedDate = useMemo(
    () =>
      new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    []
  );

  if (students.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <EmptyState
          title="Belum ada E-Raport untuk ditampilkan"
          description={
            role === 'santri'
              ? 'Akun Anda belum ditautkan dengan data NIS santri oleh Administrator pondok.'
              : 'Tambahkan data santri terlebih dahulu untuk mencetak laporan hasil belajar A4.'
          }
        />
      </div>
    );
  }

  const sem = settings.semester;
  const existingNote = student
    ? waliNotes.find((w) => w.studentId === student.id && w.semester === sem)
    : undefined;
  const wn = existingNote || {
    note: 'Pertahankan semangat belajar dan tingkatkan kedisiplinan ibadah di pondok pesantren.',
    decision: 'Lanjut ke Semester Berikutnya / Naik Kelas',
  };

  function openNoteModal() {
    setNoteForm({
      note: wn.note,
      decision: wn.decision,
    });
    setNoteOpen(true);
  }

  async function handleSaveNote(e: React.FormEvent) {
    e.preventDefault();
    if (!student) return;
    setSaving(true);
    try {
      await onSaveWaliNote(
        { studentId: student.id, note: noteForm.note, decision: noteForm.decision },
        student.name,
        Boolean(existingNote)
      );
      setNoteOpen(false);
    } finally {
      setSaving(false);
    }
  }

  function handlePrintAll() {
    if (visibleStudents.length === 0) return;
    if (printAllMode) {
      window.print();
      return;
    }
    setPrintAllMode(true);
  }

  const activeFilterLabel = filterClass
    ? classes.find((c) => c.id === filterClass)?.name || 'Kelas Terpilih'
    : 'Semua Kelas';

  return (
    <div className="space-y-4">
      {/* Toolbar (hidden on print) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2.5">
          {role !== 'santri' ? (
            <>
              <select
                value={filterClass}
                onChange={(e) => {
                  setFilterClass(e.target.value);
                  setPrintAllMode(false);
                }}
                className="px-3 py-2 border border-slate-300 rounded-xl text-xs font-medium bg-white outline-none focus:border-[#064e3b]"
                aria-label="Filter kelas E-Raport"
              >
                <option value="">Semua Kelas ({students.length})</option>
                {classes.map((c) => {
                  const count = students.filter((s) => s.classId === c.id).length;
                  return (
                    <option key={c.id} value={c.id}>
                      {c.name} ({count})
                    </option>
                  );
                })}
              </select>

              <select
                value={student?.id || ''}
                onChange={(e) => {
                  setSelectedId(e.target.value);
                  setPrintAllMode(false);
                }}
                className="px-3 py-2 border border-slate-300 rounded-xl text-xs sm:text-sm font-medium bg-white outline-none focus:border-[#064e3b] max-w-[260px]"
                aria-label="Pilih santri"
              >
                {visibleStudents.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} ({classes.find((c) => c.id === st.classId)?.name || '-'})
                  </option>
                ))}
              </select>
            </>
          ) : (
            <span className="text-sm font-bold text-[#064e3b]">
              E-Raport: {student?.name || '-'}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canNote && student && (
            <button
              type="button"
              onClick={openNoteModal}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              Catatan Wali
            </button>
          )}
          {role !== 'santri' && visibleStudents.length > 0 && (
            <button
              type="button"
              onClick={handlePrintAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#064e3b] bg-emerald-50 hover:bg-emerald-100 text-[#043629] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums"
            >
              <Users className="w-3.5 h-3.5" />
              Cetak Semua Santri ({visibleStudents.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setPrintAllMode(false);
              window.setTimeout(() => window.print(), 60);
            }}
            disabled={!student}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#064e3b] hover:bg-[#065f46] disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak / Simpan PDF (A4)
          </button>
        </div>
      </div>

      {/* Batch Mode Banner (screen only) */}
      {printAllMode && (
        <div className="no-print bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs text-[#043629]">
          <span>
            Mode cetak massal aktif: <strong className="tabular-nums">{visibleStudents.length} santri</strong> ({activeFilterLabel}) — 1 halaman A4 per santri.
          </span>
          <button
            type="button"
            onClick={() => setPrintAllMode(false)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-100 font-semibold whitespace-nowrap cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Tutup
          </button>
        </div>
      )}

      {/* Printable Official A4 Sheet(s) */}
      {visibleStudents.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <EmptyState
            title="Tidak ada santri pada kelas ini"
            description="Pilih kelas lain atau tampilkan semua kelas untuk melihat dan mencetak E-Raport."
          />
        </div>
      ) : printAllMode ? (
        <div className="space-y-6">
          {visibleStudents.map((st, idx) => (
            <RaportSheet
              key={st.id}
              student={st}
              settings={settings}
              classes={classes}
              subjects={subjects}
              grades={grades}
              akhlakList={akhlakList}
              attendanceList={attendanceList}
              waliNotes={waliNotes}
              formattedDate={formattedDate}
              pageBreak={idx < visibleStudents.length - 1}
            />
          ))}
        </div>
      ) : student ? (
        <RaportSheet
          student={student}
          settings={settings}
          classes={classes}
          subjects={subjects}
          grades={grades}
          akhlakList={akhlakList}
          attendanceList={attendanceList}
          waliNotes={waliNotes}
          formattedDate={formattedDate}
        />
      ) : null}

      {/* Wali Note Modal */}
      <Modal
        open={noteOpen}
        title="Catatan Wali Kelas & Keputusan"
        onClose={() => setNoteOpen(false)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveNote} className="space-y-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan Wali Kelas
            </label>
            <textarea
              rows={4}
              maxLength={600}
              required
              value={noteForm.note}
              onChange={(e) => setNoteForm({ ...noteForm, note: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#064e3b]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Keputusan Kenaikan Kelas
            </label>
            <input
              type="text"
              maxLength={160}
              required
              value={noteForm.decision}
              onChange={(e) => setNoteForm({ ...noteForm, decision: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#064e3b]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onClick={() => setNoteOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 cursor-pointer">Batal</button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#064e3b] text-white font-semibold cursor-pointer">
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
