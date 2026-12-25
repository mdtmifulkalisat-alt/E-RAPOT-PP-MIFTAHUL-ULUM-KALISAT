import React, { useState } from 'react';
import {
  Database,
  Download,
  KeyRound,
  Lock,
  LockOpen,
  Plus,
  RotateCcw,
  Save,
  Shield,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AuditLog,
  PortalAccount,
  PortalRole,
  SchoolSettings,
  Semester,
  Student,
  Teacher,
  UserProfile,
  UserRole,
} from '../types';
import { getRoleLabel } from '../utils/academic';
import { Modal } from './UI';

interface SettingsViewProps {
  role: UserRole;
  isGoogleAdmin: boolean;
  settings: SchoolSettings;
  auditLogs: AuditLog[];
  userProfiles: UserProfile[];
  portalAccounts: PortalAccount[];
  students: Student[];
  teachers: Teacher[];
  onSaveSettings: (s: Omit<SchoolSettings, 'updatedAt' | 'updatedBy'>) => Promise<void>;
  onToggleLock: () => Promise<void>;
  onSeedSample: () => Promise<void>;
  onBackupJSON: () => void;
  onRestoreJSON: (file: File) => Promise<void>;
  onUpdateUserRole: (
    targetUid: string,
    role: UserRole,
    linkedId: string,
    targetName: string
  ) => Promise<void>;
  onUpsertPortalAccount: (params: {
    id?: string;
    username: string;
    password?: string;
    displayName: string;
    role: PortalRole;
    linkedId: string;
  }) => Promise<void>;
  onDeletePortalAccount: (id: string, displayName: string) => Promise<void>;
}

export function SettingsView({
  role,
  isGoogleAdmin,
  settings,
  auditLogs,
  userProfiles,
  portalAccounts,
  students,
  teachers,
  onSaveSettings,
  onToggleLock,
  onSeedSample,
  onBackupJSON,
  onRestoreJSON,
  onUpdateUserRole,
  onUpsertPortalAccount,
  onDeletePortalAccount,
}: SettingsViewProps) {
  const isAdmin = role === 'admin' && isGoogleAdmin;
  const [form, setForm] = useState({
    schoolName: settings.schoolName,
    shortName: settings.shortName,
    address: settings.address,
    city: settings.city,
    academicYear: settings.academicYear,
    semester: settings.semester as Semester,
    headmaster: settings.headmaster,
  });
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [acctModal, setAcctModal] = useState(false);
  const [acctForm, setAcctForm] = useState<{
    id?: string;
    username: string;
    password: string;
    displayName: string;
    role: PortalRole;
    linkedId: string;
  }>({
    username: '',
    password: '',
    displayName: '',
    role: 'ustaz',
    linkedId: '',
  });
  const [acctError, setAcctError] = useState<string | null>(null);
  const [acctSaving, setAcctSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings({
        ...form,
        raportLocked: settings.raportLocked,
        seeded: settings.seeded,
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleSeed() {
    setSeeding(true);
    try {
      await onSeedSample();
    } finally {
      setSeeding(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    void onRestoreJSON(file);
    e.target.value = '';
  }

  function openNewPortalAccount() {
    setAcctError(null);
    setAcctForm({
      username: '',
      password: '',
      displayName: '',
      role: 'ustaz',
      linkedId: teachers[0]?.id || '',
    });
    setAcctModal(true);
  }

  function openEditPortalAccount(a: PortalAccount) {
    setAcctError(null);
    setAcctForm({
      id: a.id,
      username: a.username,
      password: '',
      displayName: a.displayName,
      role: a.role,
      linkedId: a.linkedId,
    });
    setAcctModal(true);
  }

  async function handleSavePortalAccount(e: React.FormEvent) {
    e.preventDefault();
    setAcctError(null);
    setAcctSaving(true);
    try {
      await onUpsertPortalAccount(acctForm);
      setAcctModal(false);
    } catch (err: unknown) {
      setAcctError(err instanceof Error ? err.message : 'Gagal menyimpan akun portal.');
    } finally {
      setAcctSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* School Settings */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="font-bold text-slate-900 text-sm mb-4 flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#065f46]" />
            Pengaturan Pondok & Tahun Ajaran
          </h3>
          <form onSubmit={handleSave} className="space-y-3.5 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Pondok</label>
              <input
                type="text"
                required
                maxLength={150}
                disabled={!isAdmin}
                value={form.schoolName}
                onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl disabled:bg-slate-50 outline-none focus:border-[#064e3b]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat</label>
              <input
                type="text"
                required
                maxLength={240}
                disabled={!isAdmin}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl disabled:bg-slate-50 outline-none focus:border-[#064e3b]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kepala Pondok</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  disabled={!isAdmin}
                  value={form.headmaster}
                  onChange={(e) => setForm({ ...form, headmaster: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl disabled:bg-slate-50 outline-none focus:border-[#064e3b]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kota Tanda Tangan</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  disabled={!isAdmin}
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl disabled:bg-slate-50 outline-none focus:border-[#064e3b]"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tahun Ajaran</label>
                <input
                  type="text"
                  required
                  maxLength={20}
                  disabled={!isAdmin}
                  value={form.academicYear}
                  onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl tabular-nums disabled:bg-slate-50 outline-none focus:border-[#064e3b]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Semester Aktif</label>
                <select
                  disabled={!isAdmin}
                  value={form.semester}
                  onChange={(e) => setForm({ ...form, semester: e.target.value as Semester })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white disabled:bg-slate-50 outline-none focus:border-[#064e3b]"
                >
                  <option value="Ganjil">Ganjil</option>
                  <option value="Genap">Genap</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => void onToggleLock()}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  settings.raportLocked
                    ? 'bg-amber-100 hover:bg-amber-200 text-amber-900'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                }`}
              >
                {settings.raportLocked ? (
                  <LockOpen className="w-3.5 h-3.5" />
                ) : (
                  <Lock className="w-3.5 h-3.5" />
                )}
                {settings.raportLocked ? 'Buka Kunci Rapor' : 'Validasi & Kunci Rapor'}
              </button>

              {isAdmin && (
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#064e3b] hover:bg-[#065f46] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Backup, Restore & Seed */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-sm mb-4 flex items-center gap-2">
              <Database className="w-4 h-4 text-[#b8922e]" />
              Backup, Restore & Data Awal
            </h3>
            <div className="space-y-3">
              <button
                type="button"
                onClick={onBackupJSON}
                className="w-full p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/70 text-[#064e3b] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Unduh Backup Database (JSON)
              </button>

              {isAdmin && (
                <>
                  <label className="w-full p-3.5 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100/70 text-sky-900 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer">
                    <Upload className="w-4 h-4" />
                    Restore Database dari File JSON
                    <input type="file" accept=".json" onChange={handleFileChange} className="hidden" />
                  </label>

                  <button
                    type="button"
                    disabled={seeding}
                    onClick={() => void handleSeed()}
                    className="w-full p-3.5 rounded-xl border border-amber-200 bg-amber-50/70 hover:bg-amber-100/70 text-amber-900 text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {seeding ? 'Memuat Data Contoh...' : 'Muat / Reset Data Contoh Awal'}
                  </button>
                </>
              )}
            </div>
          </div>

          <p className="text-xs text-slate-500 mt-5 leading-relaxed">
            {isAdmin
              ? 'Database Admin terhubung langsung ke cloud Firestore. Gunakan Backup JSON secara berkala sebagai arsip cadangan.'
              : 'Anda masuk melalui Portal Luar. Perubahan disimpan di perangkat ini sampai disinkronkan oleh Administrator Google.'}
          </p>
        </div>
      </div>

      {/* Portal Luar Accounts Management (Admin Google Only) */}
      {isAdmin && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#065f46]" />
                Kelola Akun Portal Luar (Kepala, Ustaz, Wali Kelas & Ortu/Santri)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Kata sandi dienkripsi dengan SHA-256 + salt unik. Administrator tetap masuk khusus menggunakan Google.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewPortalAccount}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#064e3b] hover:bg-[#065f46] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Akun Portal
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50 font-semibold text-slate-600">
                  <th className="py-2.5 px-3">Nama Tampilan</th>
                  <th className="py-2.5 px-3">Username</th>
                  <th className="py-2.5 px-3">Peran Portal</th>
                  <th className="py-2.5 px-3">Tautan Data</th>
                  <th className="py-2.5 px-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {portalAccounts.map((a) => {
                  const linkedLabel =
                    a.role === 'santri'
                      ? students.find((s) => s.id === a.linkedId)?.name || 'Belum ditautkan'
                      : a.role === 'ustaz' || a.role === 'wali'
                      ? teachers.find((t) => t.id === a.linkedId)?.name || 'Umum'
                      : 'Semua kelas';
                  return (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{a.displayName}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-700">{a.username}</td>
                      <td className="py-2.5 px-3 text-slate-700">{getRoleLabel(a.role)}</td>
                      <td className="py-2.5 px-3 text-slate-500">{linkedLabel}</td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditPortalAccount(a)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                        >
                          Ubah / Reset Sandi
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeletePortalAccount(a.id, a.displayName)}
                          className="p-1.5 ml-1 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg cursor-pointer align-middle"
                          aria-label={`Hapus akun ${a.username}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Google User Accounts (Admin Google Only) */}
      {isAdmin && userProfiles.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="font-bold text-slate-900 text-sm mb-1 flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#065f46]" />
            Akun Google Terdaftar (Cloud)
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Kelola peran akun Google yang pernah masuk ke sistem.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50 font-semibold text-slate-600">
                  <th className="py-2.5 px-3">Pengguna</th>
                  <th className="py-2.5 px-3">Email</th>
                  <th className="py-2.5 px-3">Peran</th>
                  <th className="py-2.5 px-3">Tautan Santri / Pengajar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {userProfiles.map((u) => (
                  <tr key={u.uid} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-semibold text-slate-900">{u.displayName}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-600">{u.email}</td>
                    <td className="py-2.5 px-3">
                      <select
                        value={u.role}
                        onChange={(e) =>
                          void onUpdateUserRole(u.uid, e.target.value as UserRole, u.linkedId, u.displayName)
                        }
                        className="px-2 py-1.5 border border-slate-300 rounded-lg bg-white text-xs outline-none focus:border-[#064e3b]"
                      >
                        {(['admin', 'kepala', 'ustaz', 'wali', 'santri'] as UserRole[]).map((r) => (
                          <option key={r} value={r}>
                            {getRoleLabel(r)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-3">
                      {u.role === 'santri' ? (
                        <select
                          value={u.linkedId}
                          onChange={(e) =>
                            void onUpdateUserRole(u.uid, u.role, e.target.value, u.displayName)
                          }
                          className="px-2 py-1.5 border border-slate-300 rounded-lg bg-white text-xs outline-none focus:border-[#064e3b]"
                        >
                          <option value="">Belum ditautkan</option>
                          {students.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({s.nis})
                            </option>
                          ))}
                        </select>
                      ) : u.role === 'ustaz' || u.role === 'wali' ? (
                        <select
                          value={u.linkedId}
                          onChange={(e) =>
                            void onUpdateUserRole(u.uid, u.role, e.target.value, u.displayName)
                          }
                          className="px-2 py-1.5 border border-slate-300 rounded-lg bg-white text-xs outline-none focus:border-[#064e3b]"
                        >
                          <option value="">Umum</option>
                          {teachers.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-slate-400">Akses penuh</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Audit Log */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <h3 className="font-bold text-slate-900 text-sm mb-3">
          Riwayat Perubahan Nilai & Audit Aktivitas
        </h3>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">Belum ada aktivitas tercatat.</p>
        ) : (
          <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 text-xs">
            {auditLogs.map((l) => (
              <div key={l.id} className="py-2.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <span className="font-semibold text-[#064e3b]">{l.user}</span>
                  <span className="text-slate-600">: {l.action}</span>
                </div>
                <span className="font-mono text-slate-400 tabular-nums shrink-0">{l.time}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Portal Account Modal */}
      <Modal
        open={acctModal}
        title={acctForm.id ? 'Ubah Akun Portal Luar' : 'Tambah Akun Portal Luar'}
        onClose={() => setAcctModal(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSavePortalAccount} className="space-y-3.5 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Tampilan</label>
            <input
              type="text"
              required
              maxLength={120}
              value={acctForm.displayName}
              onChange={(e) => setAcctForm({ ...acctForm, displayName: e.target.value })}
              placeholder="Contoh: Ust. Ahmad Fauzi"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#064e3b]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Username</label>
              <input
                type="text"
                required
                maxLength={40}
                value={acctForm.username}
                onChange={(e) => setAcctForm({ ...acctForm, username: e.target.value })}
                placeholder="tanpa spasi"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono text-xs outline-none focus:border-[#064e3b]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Peran Portal</label>
              <select
                value={acctForm.role}
                onChange={(e) =>
                  setAcctForm({
                    ...acctForm,
                    role: e.target.value as PortalRole,
                    linkedId: '',
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs outline-none focus:border-[#064e3b]"
              >
                <option value="kepala">Kepala Pondok</option>
                <option value="ustaz">Ustaz / Ustazah</option>
                <option value="wali">Wali Kelas</option>
                <option value="santri">Orang Tua / Santri</option>
              </select>
            </div>
          </div>

          {(acctForm.role === 'santri' || acctForm.role === 'ustaz' || acctForm.role === 'wali') && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {acctForm.role === 'santri' ? 'Tautkan Data Santri' : 'Tautkan Data Pengajar (Opsional)'}
              </label>
              <select
                required={acctForm.role === 'santri'}
                value={acctForm.linkedId}
                onChange={(e) => setAcctForm({ ...acctForm, linkedId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs outline-none focus:border-[#064e3b]"
              >
                <option value="">
                  {acctForm.role === 'santri' ? 'Pilih Santri' : 'Umum'}
                </option>
                {acctForm.role === 'santri'
                  ? students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.nis})
                      </option>
                    ))
                  : teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {acctForm.id ? 'Kata Sandi Baru (kosongkan jika tidak diubah)' : 'Kata Sandi'}
            </label>
            <input
              type="password"
              required={!acctForm.id}
              minLength={acctForm.id ? 0 : 4}
              value={acctForm.password}
              onChange={(e) => setAcctForm({ ...acctForm, password: e.target.value })}
              placeholder={acctForm.id ? '••••••••' : 'Minimal 4 karakter'}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#064e3b]"
            />
          </div>

          {acctError && (
            <div className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-xl p-2.5">
              {acctError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setAcctModal(false)}
              className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={acctSaving}
              className="px-4 py-2 rounded-xl bg-[#064e3b] hover:bg-[#065f46] disabled:opacity-60 text-white font-semibold cursor-pointer"
            >
              {acctSaving ? 'Menyimpan...' : 'Simpan Akun'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
