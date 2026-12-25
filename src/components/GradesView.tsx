import React, { useMemo, useState } from 'react';
import { Lock, Pencil } from 'lucide-react';
import { ClassRoom, Grade, SchoolSettings, Student, Subject, UserRole } from '../types';
import { autoDesc, calcFinalScore, getPredicate } from '../utils/academic';
import { EmptyState, Modal } from './UI';

interface GradesViewProps {
  role: UserRole;
  settings: SchoolSettings;
  classes: ClassRoom[];
  subjects: Subject[];
  students: Student[];
  grades: Grade[];
  onSaveGrade: (params: {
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
  }) => Promise<void>;
}

export function GradesView({
  role,
  settings,
  classes,
  subjects,
  students,
  grades,
  onSaveGrade,
}: GradesViewProps) {
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    tugas: 80,
    harian: 80,
    uts: 80,
    uas: 80,
    praktik: 80,
    desc: '',
  });

  const activeClassId = classes.some((c) => c.id === classId) ? classId : classes[0]?.id || '';
  const activeSubjectId = subjects.some((m) => m.id === subjectId) ? subjectId : subjects[0]?.id || '';
  const activeSubject = subjects.find((m) => m.id === activeSubjectId);
  const locked = settings.raportLocked && role !== 'admin';

  const classStudents = useMemo(
    () => students.filter((s) => s.classId === activeClassId),
    [students, activeClassId]
  );

  const gradeMap = useMemo(() => {
    const map = new Map<string, Grade>();
    grades.forEach((g) => map.set(`${g.studentId}_${g.subjectId}_${g.semester}`, g));
    return map;
  }, [grades]);

  function openEdit(s: Student) {
    const existing = gradeMap.get(`${s.id}_${activeSubjectId}_${settings.semester}`);
    setForm({
      tugas: existing ? existing.tugas : 80,
      harian: existing ? existing.harian : 80,
      uts: existing ? existing.uts : 80,
      uas: existing ? existing.uas : 80,
      praktik: existing ? existing.praktik : 80,
      desc: existing ? existing.desc : '',
    });
    setEditingStudent(s);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingStudent || !activeSubject) return;
    setSaving(true);
    try {
      const existing = gradeMap.get(`${editingStudent.id}_${activeSubjectId}_${settings.semester}`);
      const previewScore = calcFinalScore(form);
      const finalDesc = form.desc.trim() || autoDesc(activeSubject.name, previewScore);
      await onSaveGrade({
        studentId: editingStudent.id,
        studentName: editingStudent.name,
        subjectId: activeSubject.id,
        subjectName: activeSubject.name,
        classId: editingStudent.classId,
        tugas: form.tugas,
        harian: form.harian,
        uts: form.uts,
        uas: form.uas,
        praktik: form.praktik,
        desc: finalDesc,
        exists: Boolean(existing),
      });
      setEditingStudent(null);
    } finally {
      setSaving(false);
    }
  }

  const liveFinal = calcFinalScore(form);
  const livePred = getPredicate(liveFinal);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 mb-5 border-b border-slate-200">
        <div className="flex flex-wrap gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Kelas</label>
            <select
              value={activeClassId}
              onChange={(e) => setClassId(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white outline-none focus:border-[#064e3b]"
            >
              {classes.length === 0 && <option value="">Belum ada kelas</option>}
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Mata Pelajaran</label>
            <select
              value={activeSubjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white outline-none focus:border-[#064e3b]"
            >
              {subjects.length === 0 && <option value="">Belum ada mapel</option>}
              {subjects.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} (KKM {m.kkm})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Semester Aktif</label>
            <div className="px-3 py-2 rounded-xl bg-slate-100 text-sm font-semibold text-[#064e3b]">
              {settings.semester}
            </div>
          </div>
        </div>

        {settings.raportLocked && (
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl">
            <Lock className="w-3.5 h-3.5" />
            Rapor terkunci (disahkan Kepala Pondok)
          </div>
        )}
      </div>

      {classStudents.length === 0 || !activeSubject ? (
        <EmptyState
          title="Belum ada santri di kelas ini"
          description="Pilih kelas dan mata pelajaran lain, atau tambahkan santri ke kelas yang dipilih."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-2.5">Santri</th>
                <th className="py-3 px-2 text-right">Tugas</th>
                <th className="py-3 px-2 text-right">Harian</th>
                <th className="py-3 px-2 text-right">UTS</th>
                <th className="py-3 px-2 text-right">UAS</th>
                <th className="py-3 px-2 text-right">Praktik</th>
                <th className="py-3 px-2.5 text-right">Nilai Akhir</th>
                <th className="py-3 px-2 text-center">Predikat</th>
                <th className="py-3 px-2.5">Deskripsi</th>
                <th className="py-3 px-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {classStudents.map((s) => {
                const g = gradeMap.get(`${s.id}_${activeSubjectId}_${settings.semester}`);
                const akhir = g ? calcFinalScore(g) : 0;
                const pr = g ? getPredicate(akhir) : null;
                return (
                  <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-2.5">
                      <div className="font-semibold text-slate-900">{s.name}</div>
                      <div className="text-xs text-slate-400 font-mono tabular-nums">{s.nis}</div>
                    </td>
                    <td className="py-3 px-2 text-right font-mono text-xs tabular-nums text-slate-700">{g ? g.tugas : '-'}</td>
                    <td className="py-3 px-2 text-right font-mono text-xs tabular-nums text-slate-700">{g ? g.harian : '-'}</td>
                    <td className="py-3 px-2 text-right font-mono text-xs tabular-nums text-slate-700">{g ? g.uts : '-'}</td>
                    <td className="py-3 px-2 text-right font-mono text-xs tabular-nums text-slate-700">{g ? g.uas : '-'}</td>
                    <td className="py-3 px-2 text-right font-mono text-xs tabular-nums text-slate-700">{g ? g.praktik : '-'}</td>
                    <td className="py-3 px-2.5 text-right font-mono text-sm font-bold tabular-nums text-[#064e3b]">
                      {g ? akhir : '-'}
                    </td>
                    <td className={`py-3 px-2 text-center font-bold text-xs ${pr ? pr.textClass : 'text-slate-400'}`}>
                      {pr ? pr.p : '-'}
                    </td>
                    <td className="py-3 px-2.5 text-xs text-slate-600 max-w-xs truncate">
                      {g?.desc || '-'}
                    </td>
                    <td className="py-3 px-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={locked}
                        onClick={() => openEdit(s)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#064e3b] hover:bg-[#065f46] text-white disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        Input
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-slate-500 mt-4 pt-3 border-t border-slate-100">
        Rumus Nilai Akhir: Tugas (15%) + Harian (20%) + UTS (20%) + UAS (30%) + Praktik (15%).
      </p>

      <Modal
        open={Boolean(editingStudent)}
        title={
          editingStudent && activeSubject
            ? `Input Nilai: ${editingStudent.name} · ${activeSubject.name}`
            : 'Input Nilai'
        }
        onClose={() => setEditingStudent(null)}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {(
              [
                ['tugas', 'Tugas (15%)'],
                ['harian', 'Harian (20%)'],
                ['uts', 'UTS (20%)'],
                ['uas', 'UAS (30%)'],
                ['praktik', 'Praktik (15%)'],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  required
                  value={form[key]}
                  onChange={(e) => setForm({ ...form, [key]: Number(e.target.value) })}
                  className="w-full px-2 py-2 border border-slate-300 rounded-xl text-center font-mono tabular-nums outline-none focus:border-[#064e3b]"
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <span className="text-slate-600">Pratinjau Nilai Akhir Otomatis</span>
            <span className="font-mono font-bold text-sm text-[#064e3b] tabular-nums">
              {liveFinal} · <span className={livePred.textClass}>Predikat {livePred.p} ({livePred.label})</span>
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Deskripsi Capaian (kosongkan untuk otomatis)
            </label>
            <textarea
              rows={3}
              maxLength={500}
              value={form.desc}
              onChange={(e) => setForm({ ...form, desc: e.target.value })}
              placeholder={activeSubject ? autoDesc(activeSubject.name, liveFinal) : ''}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none focus:border-[#064e3b]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setEditingStudent(null)}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-[#064e3b] hover:bg-[#065f46] disabled:opacity-60 text-white font-semibold cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Nilai'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
