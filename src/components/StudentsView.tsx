import React, { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { ClassRoom, Gender, Student, StudentStatus, UserRole } from '../types';
import { exportStudentsCSV, getInitials } from '../utils/academic';
import { EmptyState, Modal } from './UI';

interface StudentsViewProps {
  role: UserRole;
  students: Student[];
  classes: ClassRoom[];
  onSaveStudent: (
    data: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>,
    id: string | null
  ) => Promise<void>;
  onDeleteStudent: (student: Student) => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function StudentsView({
  role,
  students,
  classes,
  onSaveStudent,
  onDeleteStudent,
  onToast,
}: StudentsViewProps) {
  const canEdit = role === 'admin';
  const [search, setSearch] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<Omit<Student, 'id' | 'createdAt' | 'updatedAt'>>({
    nis: '',
    name: '',
    birthPlace: '',
    birthDate: '',
    gender: 'L',
    address: '',
    parentName: '',
    classId: '',
    status: 'Aktif',
    photoUrl: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchClass = !filterClass || s.classId === filterClass;
      const matchQ = !q || s.name.toLowerCase().includes(q) || s.nis.toLowerCase().includes(q);
      return matchClass && matchQ;
    });
  }, [students, search, filterClass]);

  const className = (id: string) => classes.find((c) => c.id === id)?.name || '-';

  function openNew() {
    setEditingId(null);
    setForm({
      nis: '',
      name: '',
      birthPlace: '',
      birthDate: '',
      gender: 'L',
      address: '',
      parentName: '',
      classId: classes[0]?.id || '',
      status: 'Aktif',
      photoUrl: '',
    });
    setModalOpen(true);
  }

  function openEdit(s: Student) {
    setEditingId(s.id);
    setForm({
      nis: s.nis,
      name: s.name,
      birthPlace: s.birthPlace,
      birthDate: s.birthDate,
      gender: s.gender,
      address: s.address,
      parentName: s.parentName,
      classId: s.classId,
      status: s.status,
      photoUrl: s.photoUrl || '',
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.classId) {
      onToast('Silakan buat kelas terlebih dahulu sebelum menambahkan santri.', 'error');
      return;
    }
    setSaving(true);
    try {
      await onSaveStudent(form, editingId);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  function handleExport() {
    exportStudentsCSV(students, classes);
    onToast('Data santri berhasil diekspor ke CSV');
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau NIS santri..."
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-sm outline-none focus:border-[#064e3b] focus:ring-2 focus:ring-[#064e3b]/15"
            />
          </div>
          <select
            value={filterClass}
            onChange={(e) => setFilterClass(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none bg-white focus:border-[#064e3b]"
          >
            <option value="">Semua Kelas</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#065f46]" />
            Ekspor CSV
          </button>
          {canEdit && (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#064e3b] hover:bg-[#065f46] text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Santri
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Tidak ada data santri ditemukan"
          description={
            search || filterClass
              ? 'Ubah kata kunci pencarian atau filter kelas untuk menampilkan santri lain.'
              : 'Tambahkan data santri baru agar dapat dinilai dan dicetak E-Raportnya.'
          }
          actionLabel={canEdit && !search && !filterClass ? 'Tambah Santri' : undefined}
          onAction={canEdit && !search && !filterClass ? openNew : undefined}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-3">Santri</th>
                <th className="py-3 px-3">NIS</th>
                <th className="py-3 px-3">Kelas</th>
                <th className="py-3 px-3">L/P</th>
                <th className="py-3 px-3">Orang Tua / Wali</th>
                <th className="py-3 px-3">Status</th>
                {canEdit && <th className="py-3 px-3 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-3">
                      {s.photoUrl ? (
                        <img
                          src={s.photoUrl}
                          alt={s.name}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-emerald-50 text-[#064e3b] font-bold text-xs flex items-center justify-center shrink-0">
                          {getInitials(s.name)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">{s.name}</div>
                        <div className="text-xs text-slate-500">
                          {s.birthPlace}, <span className="tabular-nums">{s.birthDate || '-'}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                    {s.nis}
                  </td>
                  <td className="py-3 px-3 text-xs font-medium text-slate-800 whitespace-nowrap">
                    {className(s.classId)}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-700">{s.gender}</td>
                  <td className="py-3 px-3 text-xs text-slate-600">{s.parentName}</td>
                  <td className="py-3 px-3 text-xs font-medium">
                    <span className={s.status === 'Aktif' ? 'text-emerald-800' : 'text-slate-500'}>
                      {s.status}
                    </span>
                  </td>
                  {canEdit && (
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(s)}
                        className="p-1.5 text-slate-500 hover:text-sky-700 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer"
                        aria-label={`Edit ${s.name}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteStudent(s)}
                        className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors ml-1 cursor-pointer"
                        aria-label={`Hapus ${s.name}`}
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

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit Data Santri' : 'Tambah Santri Baru'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">NIS</label>
            <input
              type="text"
              required
              maxLength={40}
              value={form.nis}
              onChange={(e) => setForm({ ...form, nis: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#064e3b]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap</label>
            <input
              type="text"
              required
              maxLength={120}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#064e3b]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tempat Lahir</label>
            <input
              type="text"
              required
              maxLength={80}
              value={form.birthPlace}
              onChange={(e) => setForm({ ...form, birthPlace: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#064e3b]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal Lahir</label>
            <input
              type="date"
              required
              value={form.birthDate}
              onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#064e3b]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Kelamin</label>
            <select
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white outline-none focus:border-[#064e3b]"
            >
              <option value="L">Laki-laki</option>
              <option value="P">Perempuan</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kelas</label>
            <select
              required
              value={form.classId}
              onChange={(e) => setForm({ ...form, classId: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white outline-none focus:border-[#064e3b]"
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Orang Tua / Wali</label>
            <input
              type="text"
              required
              maxLength={120}
              value={form.parentName}
              onChange={(e) => setForm({ ...form, parentName: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#064e3b]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as StudentStatus })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white outline-none focus:border-[#064e3b]"
            >
              <option value="Aktif">Aktif</option>
              <option value="Lulus">Lulus</option>
              <option value="Pindah">Pindah</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat</label>
            <input
              type="text"
              required
              maxLength={240}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#064e3b]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              URL Foto HTTPS (Opsional)
            </label>
            <input
              type="url"
              maxLength={500}
              placeholder="https://..."
              value={form.photoUrl}
              onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#064e3b]"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-[#064e3b] hover:bg-[#065f46] disabled:opacity-60 text-white font-semibold cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Data'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
