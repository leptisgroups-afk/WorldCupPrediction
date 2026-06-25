'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, Mail, Lock, AlertTriangle } from 'lucide-react';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();

      if (res.ok && data.success) {
        router.push('/admin/dashboard');
      } else {
        setError(data.error || 'Invalid credentials');
      }
    } catch (err) {
      setError('Connection failed. Please check your network.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#0b1329] text-white font-sans min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      
      {/* Background decoration */}
      <div className="absolute top-[-20%] left-[-20%] w-[500px] h-[500px] rounded-full bg-blue-900/20 blur-[150px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[500px] h-[500px] rounded-full bg-amber-500/5 blur-[150px] pointer-events-none" />

      <div className="w-full max-w-md p-8 rounded-2xl border border-slate-800 bg-[#0e1730]/90 backdrop-blur-md shadow-2xl relative z-10">
        
        {/* Logo Icon */}
        <div className="mb-6 flex justify-center">
          <div className="relative w-16 h-16 flex items-center justify-center">
            <img 
              src="/leptis-logo.png" 
              alt="Leptis Logo" 
              className="w-full h-full object-contain filter drop-shadow-[0_0_10px_rgba(255,255,255,0.4)] animate-pulse"
            />
          </div>
        </div>

        <h1 className="text-2xl font-black text-center tracking-tight text-white">
          LEPTIS CONTROL CENTER
        </h1>
        <p className="text-xs text-slate-400 text-center mt-1.5 uppercase font-bold tracking-widest text-amber-500">
          Admin Portal Authentication
        </p>

        {error && (
          <div className="mt-6 p-3 rounded-lg bg-red-950/50 border border-red-500/30 text-red-400 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle size={14} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-6 space-y-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail size={16} className="absolute left-3 top-3.5 text-slate-500" />
              <input 
                type="email" 
                required
                placeholder="admin@leptis.ae"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none text-white transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Password</label>
            <div className="relative">
              <Lock size={16} className="absolute left-3 top-3.5 text-slate-500" />
              <input 
                type="password" 
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none text-white transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-4 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold tracking-wide hover:shadow-lg hover:shadow-amber-500/10 transition active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-8 border-t border-slate-850 pt-4 text-center">
          <a 
            href="/" 
            className="text-xs text-slate-500 hover:text-slate-300 underline"
          >
            ← Back to Customer Landing Page
          </a>
        </div>

      </div>
    </div>
  );
}
