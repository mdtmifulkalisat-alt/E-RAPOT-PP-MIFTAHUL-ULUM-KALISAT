import React, { useMemo, useState } from 'react';
import { Award, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import {
  Attendance,
  DisciplineRecord,
  RecordType,
  SchoolSettings,
  Student,
  UserRole,
} from '../types';
import { todayIso } from '../utils/academic';
import { EmptyState, Modal } from './UI';

interface AttendanceViewProps {
  role: UserRole;
  settings: SchoolSettings;
  students: Student[];
  attendanceList: Attendance[];
  records: DisciplineRecord[];
  onSaveAttendance: (
    data: { studentId: string; sakit: number; izin: number; alpa: number },
    studentName: string,
    exists: boolean
  ) => Promise<void>;
  onAddRecord: (data: Omit<DisciplineRecord, 'id' | 'createdAt' | 'createdBy'>) => Promise<void>;
  onDeleteRecord: (id: string) => Promise<void>;
}

export function AttendanceView({
  role,
  settings,
  students,
  attendanceList,
  records,
  onSaveAttendance,
  onAddRecord,
  onDeleteRecord,
}: AttendanceViewProps) {
  const canEdit = role !== 'santri';
  const locked = settings.raportLocked && role !== 'admin';
  const [attStudent, setAttStudent] = useState<Student | null>(null);
  const [attForm, setAttForm] = useState({ sakit: 0, izin: 0, alpa: 0 });
  const [recOpen, setRecOpen] = useState(false);
  const [recForm, setRecForm] = useState({
    studentId: '',
    type: 'Prestasi' as RecordType,
    points: 10,
    desc: '',
  });
  const [saving, setSaving] = useState(false);

  const attMap = useMemo(() => {
    const m = new Map<string, Attendance>();
    attendanceList.forEach((a) => m.set(`${a.studentId}_${a.semester}`, a));
    return m;
  }, [attendanceList]);

  function getPoints(studentId: string): number {
    return (
      100 +
      records
        .filter((r) => r.studentId === studentId)
        .reduce((acc, r) => acc + r.points, 0)
    );
  }

  function openAttModal(s: Student) {
    const existing = attMap.get(`${s.id}_${settings.semester}`);
    setAttForm({
      sakit: existing ? existing.sakit : 0,
      izin: existing ? existing.izin : 0,
      alpa: existing ? existing.alpa : 0,
    });
    setAttStudent(s);
  }

  async function handleSaveAtt(e: React.FormEvent) {
    e.preventDefault();
    if (!attStudent) return;
    setSaving(true);
    try {
      const exists = attMap.has(`${attStudent.id}_${settings.semester}`);
      await onSaveAttendance(
        { studentId: attStudent.id, ...attForm },
        attStudent.name,
        exists
      );
      setAttStudent(null);
    } finally {
      setSaving(false);
    }
  }

  async function handleAddRecord(e: React.FormEvent) {
    e.preventDefault();
    const st = students.find((s) => s.id === recForm.studentId);
    if (!st) return;
    setSaving(true);
    try {
      await onAddRecord({
        studentId: st.id,
        studentName: st.name,
        type: recForm.type,
        points: Math.abs(Number(recForm.points) || 0),
        desc: recForm.desc.trim(),
        date: todayIso(),
      });
      setRecForm({ studentId: students[0]?.id || '', type: 'Prestasi', points: 10, desc: '' });
      setRecOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Attendance Summary */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="mb-4">
          <h3 className="font-bold text-slate-900 text-sm">
            Rekap Kehadiran Semester {settings.semester}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Poin kedisiplinan awal setiap santri adalah 100, disesuaikan dengan catatan prestasi dan pelanggaran.
          </p>
        </div>

        {students.length === 0 ? (
          <EmptyState
            title="Belum ada data kehadiran"
            description="Data kehadiran akan tampil setelah santri terdaftar atau akun santri ditautkan."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-3">Santri</th>
                  <th className="py-3 px-3 text-right">Sakit</th>
                  <th className="py-3 px-3 text-right">Izin</th>
                  <th className="py-3 px-3 text-right">Alpa</th>
                  <th className="py-3 px-3 text-right">Poin Kedisiplinan</th>
                  {canEdit && <th className="py-3 px-3 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s) => {
                  const att = attMap.get(`${s.id}_${settings.semester}`);
                  const pts = getPoints(s.id);
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3 font-semibold text-slate-900">{s.name}</td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-700">
                        {att ? att.sakit : 0}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-700">
                        {att ? att.izin : 0}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-700">
                        {att ? att.alpa : 0}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono text-sm font-bold tabular-nums ${
                          pts >= 100 ? 'text-emerald-800' : 'text-amber-700'
                        }`}
                      >
                        {pts}
                      </td>
                      {canEdit && (
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => openAttModal(s)}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-[#064e3b] hover:text-white text-slate-700 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                          >
                            Ubah
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Discipline Records */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className="font-bold text-slate-900 text-sm">Catatan Prestasi & Pelanggaran</h3>
          {canEdit && students.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setRecForm({ studentId: students[0].id, type: 'Prestasi', points: 10, desc: '' });
                setRecOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#064e3b] hover:bg-[#065f46] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Catatan
            </button>
          )}
        </div>

        {records.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">Belum ada catatan prestasi atau pelanggaran.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {records.map((r) => {
              const isPos = r.type === 'Prestasi';
              return (
                <div key={r.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isPos ? 'bg-emerald-50 text-[#065f46]' : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {isPos ? <Award className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900">
                        <span className={isPos ? 'text-emerald-800' : 'text-red-700'}>{r.type}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span>{r.studentName}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className="font-mono text-slate-500 tabular-nums font-normal">{r.date}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{r.desc}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`font-mono font-bold text-sm tabular-nums ${
                        r.points >= 0 ? 'text-emerald-800' : 'text-red-700'
                      }`}
                    >
                      {r.points > 0 ? `+${r.points}` : r.points}
                    </span>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => void onDeleteRecord(r.id)}
                        className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        aria-label="Hapus catatan"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Attendance Modal */}
      <Modal
        open={Boolean(attStudent)}
        title={attStudent ? `Kehadiran: ${attStudent.name}` : 'Kehadiran'}
        onClose={() => setAttStudent(null)}
        maxWidth="max-w-sm"
      >
        <form onSubmit={handleSaveAtt} className="space-y-4 text-sm">
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                ['sakit', 'Sakit'],
                ['izin', 'Izin'],
                ['alpa', 'Alpa'],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{label}</label>
                <input
                  type="number"
                  min={0}
                  max={365}
                  value={attForm[key]}
                  onChange={(e) => setAttForm({ ...attForm, [key]: Number(e.target.value) })}
                  className="w-full px-2 py-2 border border-slate-300 rounded-xl text-center font-mono tabular-nums outline-none focus:border-[#064e3b]"
                />
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onClick={() => setAttStudent(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 cursor-pointer">Batal</button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#064e3b] text-white font-semibold cursor-pointer">Simpan</button>
          </div>
        </form>
      </Modal>

      {/* Record Modal */}
      <Modal
        open={recOpen}
        title="Tambah Prestasi / Pelanggaran"
        onClose={() => setRecOpen(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAddRecord} className="space-y-3.5 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Santri</label>
            <select
              required
              value={recForm.studentId}
              onChange={(e) => setRecForm({ ...recForm, studentId: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white outline-none focus:border-[#064e3b]"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis</label>
              <select
                value={recForm.type}
                onChange={(e) => setRecForm({ ...recForm, type: e.target.value as RecordType })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white outline-none focus:border-[#064e3b]"
              >
                <option value="Prestasi">Prestasi (+Poin)</option>
                <option value="Pelanggaran">Pelanggaran (-Poin)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Jumlah Poin</label>
              <input
                type="number"
                min={1}
                max={500}
                required
                value={recForm.points}
                onChange={(e) => setRecForm({ ...recForm, points: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono tabular-nums outline-none focus:border-[#064e3b]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Keterangan</label>
            <input
              type="text"
              required
              maxLength={300}
              value={recForm.desc}
              onChange={(e) => setRecForm({ ...recForm, desc: e.target.value })}
              placeholder="Contoh: Juara 1 Lomba Adzan Tingkat Pondok"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#064e3b]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onClick={() => setRecOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 cursor-pointer">Batal</button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#064e3b] text-white font-semibold cursor-pointer">Simpan</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
