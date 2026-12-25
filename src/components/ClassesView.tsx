import React, { useState } from 'react';
import { BookOpen, Plus, School, Trash2, Users } from 'lucide-react';
import { ClassRoom, Gender, Subject, Teacher, UserRole } from '../types';
import { Modal } from './UI';

interface ClassesViewProps {
  role: UserRole;
  classes: ClassRoom[];
  teachers: Teacher[];
  subjects: Subject[];
  onAddClass: (data: Omit<ClassRoom, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteClass: (c: ClassRoom) => Promise<void>;
  onAddTeacher: (data: Omit<Teacher, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteTeacher: (t: Teacher) => Promise<void>;
  onAddSubject: (data: Omit<Subject, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteSubject: (m: Subject) => Promise<void>;
}

export function ClassesView({
  role,
  classes,
  teachers,
  subjects,
  onAddClass,
  onDeleteClass,
  onAddTeacher,
  onDeleteTeacher,
  onAddSubject,
  onDeleteSubject,
}: ClassesViewProps) {
  const isAdmin = role === 'admin';
  const [modal, setModal] = useState<'class' | 'teacher' | 'subject' | null>(null);
  const [saving, setSaving] = useState(false);

  const [clForm, setClForm] = useState({ name: '', level: '', waliId: '' });
  const [tcForm, setTcForm] = useState({ nip: '', name: '', gender: 'L' as Gender, phone: '', specialty: '' });
  const [sbForm, setSbForm] = useState({ code: '', name: '', kkm: 75 });

  async function handleAddClass(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const wali = teachers.find((t) => t.id === clForm.waliId);
      await onAddClass({
        name: clForm.name.trim(),
        level: clForm.level.trim(),
        waliId: clForm.waliId || '',
        waliName: wali?.name || '-',
      });
      setClForm({ name: '', level: '', waliId: '' });
      setModal(null);
    } finally {
      setSaving(false);
    }
  }

  async function handleAddTeacher(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onAddTeacher({
        nip: tcForm.nip.trim(),
        name: tcForm.name.trim(),
        gender: tcForm.gender,
        phone: tcForm.phone.trim() || '-',
        specialty: tcForm.specialty.trim(),
      });
      setTcForm({ nip: '', name: '', gender: 'L', phone: '', specialty: '' });
      setModal(null);
    } finally {
      setSaving(false);
    }
  }

  async function handleAddSubject(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onAddSubject({
        code: sbForm.code.trim().toUpperCase(),
        name: sbForm.name.trim(),
        kkm: Number(sbForm.kkm) || 75,
      });
      setSbForm({ code: '', name: '', kkm: 75 });
      setModal(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Kelas & Wali Kelas */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <School className="w-4 h-4 text-[#065f46]" />
            Kelas & Wali Kelas
          </h3>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setClForm({ name: '', level: '', waliId: teachers[0]?.id || '' });
                setModal('class');
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#064e3b] hover:bg-[#065f46] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah
            </button>
          )}
        </div>

        {classes.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">Belum ada data kelas.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {classes.map((c) => (
              <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-sm text-slate-900">{c.name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {c.level} · Wali: {c.waliName || '-'}
                  </div>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => void onDeleteClass(c)}
                    className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                    aria-label={`Hapus kelas ${c.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Data Ustaz & Ustazah */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <Users className="w-4 h-4 text-[#b8922e]" />
            Data Ustaz & Ustazah
          </h3>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setModal('teacher')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#064e3b] hover:bg-[#065f46] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah
            </button>
          )}
        </div>

        {teachers.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">Belum ada data pengajar.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {teachers.map((t) => (
              <div key={t.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-sm text-slate-900">{t.name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    <span className="font-mono tabular-nums">NIP {t.nip}</span> · {t.specialty}
                  </div>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => void onDeleteTeacher(t)}
                    className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                    aria-label={`Hapus pengajar ${t.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Mata Pelajaran */}
      <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-sky-700" />
            Daftar Mata Pelajaran Pesantren
          </h3>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setModal('subject')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#064e3b] hover:bg-[#065f46] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Mapel
            </button>
          )}
        </div>

        {subjects.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">Belum ada mata pelajaran.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3 w-24">Kode</th>
                  <th className="py-2.5 px-3">Nama Mata Pelajaran</th>
                  <th className="py-2.5 px-3 text-right w-24">KKM</th>
                  {isAdmin && <th className="py-2.5 px-3 text-right w-20">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subjects.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-3 font-mono text-xs font-semibold text-[#064e3b]">{m.code}</td>
                    <td className="py-2.5 px-3 font-medium text-slate-900">{m.name}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums text-slate-700">{m.kkm}</td>
                    {isAdmin && (
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => void onDeleteSubject(m)}
                          className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          aria-label={`Hapus mapel ${m.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      <Modal open={modal === 'class'} title="Tambah Kelas" onClose={() => setModal(null)} maxWidth="max-w-md">
        <form onSubmit={handleAddClass} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Kelas</label>
            <input
              type="text"
              required
              maxLength={80}
              placeholder="Contoh: 1 Awaliyah"
              value={clForm.name}
              onChange={(e) => setClForm({ ...clForm, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#064e3b]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tingkatan</label>
            <input
              type="text"
              required
              maxLength={80}
              placeholder="Contoh: Awaliyah / Wustho"
              value={clForm.level}
              onChange={(e) => setClForm({ ...clForm, level: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#064e3b]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Wali Kelas</label>
            <select
              value={clForm.waliId}
              onChange={(e) => setClForm({ ...clForm, waliId: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white outline-none focus:border-[#064e3b]"
            >
              <option value="">Pilih Wali Kelas</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 cursor-pointer">Batal</button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#064e3b] text-white font-semibold cursor-pointer">Simpan</button>
          </div>
        </form>
      </Modal>

      <Modal open={modal === 'teacher'} title="Tambah Ustaz / Ustazah" onClose={() => setModal(null)} maxWidth="max-w-md">
        <form onSubmit={handleAddTeacher} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">NIP / Kode Pengajar</label>
            <input
              type="text"
              required
              maxLength={40}
              value={tcForm.nip}
              onChange={(e) => setTcForm({ ...tcForm, nip: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#064e3b]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap</label>
            <input
              type="text"
              required
              maxLength={120}
              value={tcForm.name}
              onChange={(e) => setTcForm({ ...tcForm, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#064e3b]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Kelamin</label>
              <select
                value={tcForm.gender}
                onChange={(e) => setTcForm({ ...tcForm, gender: e.target.value as Gender })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white outline-none focus:border-[#064e3b]"
              >
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">No. Telepon</label>
              <input
                type="text"
                maxLength={30}
                value={tcForm.phone}
                onChange={(e) => setTcForm({ ...tcForm, phone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#064e3b]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Bidang / Mapel</label>
            <input
              type="text"
              required
              maxLength={120}
              placeholder="Contoh: Fiqih & Nahwu"
              value={tcForm.specialty}
              onChange={(e) => setTcForm({ ...tcForm, specialty: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#064e3b]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 cursor-pointer">Batal</button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#064e3b] text-white font-semibold cursor-pointer">Simpan</button>
          </div>
        </form>
      </Modal>

      <Modal open={modal === 'subject'} title="Tambah Mata Pelajaran" onClose={() => setModal(null)} maxWidth="max-w-md">
        <form onSubmit={handleAddSubject} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kode Mapel</label>
            <input
              type="text"
              required
              maxLength={16}
              placeholder="Contoh: TFS"
              value={sbForm.code}
              onChange={(e) => setSbForm({ ...sbForm, code: e.target.value.toUpperCase() })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl uppercase font-mono outline-none focus:border-[#064e3b]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Mata Pelajaran</label>
            <input
              type="text"
              required
              maxLength={100}
              placeholder="Contoh: Tafsir Jalalain"
              value={sbForm.name}
              onChange={(e) => setSbForm({ ...sbForm, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#064e3b]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">KKM</label>
            <input
              type="number"
              min={0}
              max={100}
              required
              value={sbForm.kkm}
              onChange={(e) => setSbForm({ ...sbForm, kkm: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl tabular-nums outline-none focus:border-[#064e3b]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 cursor-pointer">Batal</button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#064e3b] text-white font-semibold cursor-pointer">Simpan</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
