import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message || 'Terjadi kesalahan tidak terduga.' };
  }

  componentDidCatch(error: Error): void {
    console.error('App ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.errorMessage;
      if (friendly.includes('Missing or insufficient permissions')) {
        friendly = 'Akses ditolak oleh aturan keamanan database. Pastikan akun Anda memiliki izin yang sesuai.';
      }
      return (
        <div className="min-h-screen bg-[#f4f7f5] flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-8 text-center">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 mb-2">Terjadi Kendala Sistem</h2>
            <p className="text-sm text-slate-600 mb-6 leading-relaxed">{friendly}</p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#064e3b] hover:bg-[#065f46] text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" />
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
