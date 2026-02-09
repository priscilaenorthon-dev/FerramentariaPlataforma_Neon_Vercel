
import React, { useState } from 'react';
import { User } from '../types';
import { loginUser } from '../apiClient';

interface LoginProps {
  users: User[];
  onLogin: (user: User) => void;
}

export const Login: React.FC<LoginProps> = ({ users, onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await loginUser(email, password) as any;
      if (user && user.id) {
        onLogin(user);
      } else {
        throw new Error('invalid');
      }
    } catch {
      const offlineUser = users.find(u => u.email === email && u.password === password);
      if (offlineUser) {
        onLogin(offlineUser);
      } else {
        setError('E-mail ou senha incorretos.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[120px] -mr-64 -mt-64"></div>
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-emerald-600/10 rounded-full blur-[120px] -ml-64 -mb-64"></div>
      
      <div className="w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl shadow-indigo-500/10 p-12 relative z-10 animate-fade-in">
        <div className="text-center mb-10">
          <div className="w-20 h-20 bg-indigo-600 rounded-[2rem] flex items-center justify-center mx-auto mb-6 shadow-xl shadow-indigo-100 rotate-12 group hover:rotate-0 transition-all duration-500">
            <span className="text-white font-black text-4xl">LN</span>
          </div>
          <h1 className="text-3xl font-black text-slate-800 tracking-tight mb-2">Bem-vindo</h1>
          <p className="text-slate-400 font-medium">Gestão Corporativa Inteligente</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">E-mail Corporativo</label>
            <div className="relative">
              <input 
                type="email" required placeholder="admin@lnsistema.com"
                className="w-full pl-12 pr-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-medium"
                value={email} onChange={e => setEmail(e.target.value)}
              />
              <svg className="w-5 h-5 text-slate-300 absolute left-4 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.206" /></svg>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Senha de Acesso</label>
            <div className="relative">
              <input 
                type="password" required placeholder="••••••••"
                className="w-full pl-12 pr-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-medium"
                value={password} onChange={e => setPassword(e.target.value)}
              />
              <svg className="w-5 h-5 text-slate-300 absolute left-4 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
            </div>
          </div>

          {error && <p className="text-center text-rose-500 text-sm font-bold bg-rose-50 py-3 rounded-xl animate-bounce">{error}</p>}

          <button type="submit" disabled={loading} className="w-full py-5 bg-indigo-600 text-white rounded-[1.5rem] font-bold shadow-xl shadow-indigo-100 hover:bg-indigo-700 hover:scale-[1.02] active:scale-95 transition-all text-lg tracking-tight mt-4 disabled:opacity-60 disabled:cursor-not-allowed">
            {loading ? 'Autenticando...' : 'Acessar Sistema'}
          </button>
        </form>

        <div className="mt-10 text-center">
          <p className="text-xs text-slate-400 font-medium">Modo Offline Habilitado • Sincronização em Tempo Real</p>
        </div>
      </div>
    </div>
  );
};
