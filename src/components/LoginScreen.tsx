import React, { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  ShieldCheck,
  User,
} from 'lucide-react';
import { PortalRole } from '../types';
import { PesantrenLogo } from './PesantrenLogo';

interface LoginScreenProps {
  onGoogleLogin: () => void;
  onPortalLogin: (username: string, password: string, role?: PortalRole) => Promise<void>;
  googleLoading: boolean;
  portalLoading: boolean;
  error: string | null;
  onClearError: () => void;
}

export function LoginScreen({
  onGoogleLogin,
  onPortalLogin,
  googleLoading,
  portalLoading,
  error,
  onClearError,
}: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onPortalLogin(username, password);
  }

  return (
    <div className="min-h-screen islamic-surface flex items-center justify-center p-4 sm:p-6">
      <div className="bg-white rounded-3xl overflow-hidden max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 border border-[#d4af37]/40 shadow-2xl items-stretch">
        {/* Left Institutional Panel */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#043629] via-[#064e3b] to-[#065f46] text-white p-8 sm:p-9 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3.5 mb-7">
              <div className="w-14 h-14 rounded-2xl bg-white/10 border border-[#d4af37]/60 flex items-center justify-center shrink-0">
                <PesantrenLogo className="w-10 h-10" variant="gold" />
              </div>
              <div>
                <p className="text-xs text-[#f5e6b3] font-medium">Sistem Informasi Akademik</p>
                <h1 className="text-lg font-bold leading-tight text-white">E-Raport Pesantren</h1>
              </div>
            </div>

            <p
              className="text-3xl font-bold text-[#e6c86a] mb-2 leading-snug"
              style={{ fontFamily: 'var(--font-arabic)' }}
              dir="rtl"
            >
              مفتاح العلوم كاليسات
            </p>
            <h2 className="text-xl font-bold text-white mb-3 text-balance">
              PP Miftahul Ulum Kalisat
            </h2>
            <p className="text-emerald-100/85 text-sm leading-relaxed">
              Platform penilaian santri digital yang terintegrasi untuk Kepala Pondok, Dewan Asatidz, Wali Kelas, dan Orang Tua/Santri.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-emerald-700/60 space-y-2.5 text-xs text-emerald-100/90">
            <p className="text-[#f5e6b3] font-semibold">Keunggulan Sistem</p>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
              <span>Otomatisasi nilai akhir, predikat, dan deskripsi capaian</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
              <span>Penilaian akhlak, kehadiran, serta poin kedisiplinan santri</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
              <span>Cetak E-Raport resmi siap simpan ke format PDF A4</span>
            </div>
          </div>
        </div>

        {/* Right Dual Portal Panel */}
        <div className="lg:col-span-7 p-6 sm:p-9 flex flex-col justify-center bg-white">
          <div className="mb-5">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Portal Masuk E-Raport
            </h2>
          </div>

          {/* Username & Password Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (error) onClearError();
                  }}
                  placeholder="Masukkan username"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-[#064e3b] focus:ring-2 focus:ring-[#064e3b]/15 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) onClearError();
                  }}
                  placeholder="Masukkan kata sandi"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-[#064e3b] focus:ring-2 focus:ring-[#064e3b]/15 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label={showPass ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-xl p-2.5 leading-relaxed">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={portalLoading || googleLoading}
              className="w-full py-3 px-4 rounded-xl bg-[#064e3b] hover:bg-[#065f46] disabled:opacity-60 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              {portalLoading ? 'Memverifikasi Akun...' : 'Masuk Portal'}
            </button>
          </form>

          {/* Dedicated Admin Google Sign-In Section */}
          <div className="mt-5 pt-5 border-t border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#b8922e] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-slate-900">Khusus Administrator Sistem</p>
                  <p className="text-xs text-slate-500">
                    Admin hanya dapat masuk menggunakan akun Google resmi pondok.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onGoogleLogin}
                disabled={googleLoading || portalLoading}
                className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-900 font-semibold text-xs transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                {googleLoading ? 'Menghubungkan...' : 'Masuk Admin (Google)'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
