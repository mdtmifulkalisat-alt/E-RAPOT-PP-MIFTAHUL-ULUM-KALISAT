import React, { useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { Akhlak, AkhlakGrade, ClassRoom, SchoolSettings, Student, UserRole } from '../types';
import { AKHLAK_FIELDS } from '../utils/academic';
import { EmptyState, Modal } from './UI';

interface AkhlakViewProps {
  role: UserRole;
  settings: SchoolSettings;
  classes: ClassRoom[];
  students: Student[];
  akhlakList: Akhlak[];
  onSaveAkhlak: (
    data: Omit<Akhlak, 'id' | 'createdAt' | 'updatedAt' | 'updatedBy'>,
    studentName: string,
    exists: boolean
  ) => Promise<void>;
}

const DEFAULT_AKHLAK: Record<(typeof AKHLAK_FIELDS)[number]['key'], AkhlakGrade> = {
  guru: 'B',
  ortu: 'B',
  jamaah: 'B',
  mengaji: 'B',
  rapi: 'B',
  sopan: 'B',
  tanggung: 'B',
  aktif: 'B',
};

function gradeColor(val: AkhlakGrade): string {
  if (val === 'A') return 'text-emerald-800';
  if (val === 'B') return 'text-sky-800';
  return 'text-amber-700';
}

export function AkhlakView({
  role,
  settings,
  classes,
  students,
  akhlakList,
  onSaveAkhlak,
}: AkhlakViewProps) {
  const locked = settings.raportLocked && role !== 'admin';
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [form, setForm] = useState(DEFAULT_AKHLAK);
  const [saving, setSaving] = useState(false);

  const map = useMemo(() => {
    const m = new Map<string, Akhlak>();
    akhlakList.forEach((a) => m.set(`${a.studentId}_${a.semester}`, a));
    return m;
  }, [akhlakList]);

  const className = (id: string) => classes.find((c) => c.id === id)?.name || '-';

  function openEdit(s: Student) {
    const existing = map.get(`${s.id}_${settings.semester}`);
    setForm(
      existing
        ? {
            guru: existing.guru,
            ortu: existing.ortu,
            jamaah: existing.jamaah,
            mengaji: existing.mengaji,
            rapi: existing.rapi,
            sopan: existing.sopan,
            tanggung: existing.tanggung,
            aktif: existing.aktif,
          }
        : { ...DEFAULT_AKHLAK, guru: 'A', ortu: 'A', rapi: 'A', sopan: 'A' }
    );
    setEditingStudent(s);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingStudent) return;
    setSaving(true);
    try {
      const exists = map.has(`${editingStudent.id}_${settings.semester}`);
      await onSaveAkhlak(
        {
          studentId: editingStudent.id,
          semester: settings.semester,
          ...form,
        },
        editingStudent.name,
        exists
      );
      setEditingStudent(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="font-bold text-slate-900 text-sm">
            Penilaian Akhlak & Kedisiplinan Santri
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Semester {settings.semester} · Skala: A (Sangat Baik), B (Baik), C (Cukup)
          </p>
        </div>
        {settings.raportLocked && (
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
            <Lock className="w-3.5 h-3.5" />
            Rapor terkunci
          </div>
        )}
      </div>

      {students.length === 0 ? (
        <EmptyState
          title="Belum ada data santri"
          description="Tambahkan data santri untuk mulai mengisi penilaian akhlak dan kedisiplinan."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50 font-semibold text-slate-600">
                <th className="py-3 px-2.5">Santri</th>
                {AKHLAK_FIELDS.map((f) => (
                  <th key={f.key} className="py-3 px-2 text-center whitespace-nowrap">
                    {f.short}
                  </th>
                ))}
                <th className="py-3 px-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => {
                const a = map.get(`${s.id}_${settings.semester}`);
                return (
                  <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-2.5">
                      <div className="font-semibold text-sm text-slate-900">{s.name}</div>
                      <div className="text-xs text-slate-500">{className(s.classId)}</div>
                    </td>
                    {AKHLAK_FIELDS.map((f) => {
                      const val = a ? a[f.key] : 'B';
                      return (
                        <td
                          key={f.key}
                          className={`py-3 px-2 text-center font-mono font-bold text-xs ${gradeColor(val)}`}
                        >
                          {val}
                        </td>
                      );
                    })}
                    <td className="py-3 px-2.5 text-right">
                      <button
                        type="button"
                        disabled={locked}
                        onClick={() => openEdit(s)}
                        className="px-3 py-1.5 rounded-lg bg-[#064e3b] hover:bg-[#065f46] text-white font-semibold disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        Nilai
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(editingStudent)}
        title={editingStudent ? `Penilaian Akhlak: ${editingStudent.name}` : 'Penilaian Akhlak'}
        onClose={() => setEditingStudent(null)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
          {AKHLAK_FIELDS.map((f) => (
            <div key={f.key}>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{f.label}</label>
              <select
                value={form[f.key]}
                onChange={(e) => setForm({ ...form, [f.key]: e.target.value as AkhlakGrade })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white outline-none focus:border-[#064e3b]"
              >
                <option value="A">A - Sangat Baik</option>
                <option value="B">B - Baik</option>
                <option value="C">C - Cukup</option>
              </select>
            </div>
          ))}
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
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
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
