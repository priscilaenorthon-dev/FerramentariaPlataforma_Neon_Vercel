
import React, { useState } from 'react';
import { Movement } from '../types';

export const MovementsView: React.FC<{ movements: Movement[] }> = ({ movements }) => {
  const [filter, setFilter] = useState<'all' | 'in' | 'out'>('all');
  
  const filtered = movements.filter(m => filter === 'all' ? true : m.type === filter);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">Histórico de Movimentações</h2>
          <p className="text-slate-500 font-medium">Rastreabilidade completa de entradas e saídas.</p>
        </div>
        <div className="flex gap-2 p-1 bg-slate-200/60 rounded-2xl w-max">
          <button onClick={() => setFilter('all')} className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${filter === 'all' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600'}`}>Todos</button>
          <button onClick={() => setFilter('in')} className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${filter === 'in' ? 'bg-emerald-500 text-white shadow-sm' : 'text-slate-600'}`}>Entradas</button>
          <button onClick={() => setFilter('out')} className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${filter === 'out' ? 'bg-rose-500 text-white shadow-sm' : 'text-slate-600'}`}>Saídas</button>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50/50 border-b border-slate-100">
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Item</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Tipo</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Quantidade</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Data</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Usuário</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filtered.length === 0 ? (
              <tr><td colSpan={5} className="px-8 py-20 text-center text-slate-400 italic">Nenhuma movimentação registrada.</td></tr>
            ) : (
              filtered.slice().reverse().map(m => (
                <tr key={m.id} className="hover:bg-slate-50/80 transition-colors group">
                  <td className="px-8 py-5"><span className="font-bold text-slate-800">{m.itemName}</span></td>
                  <td className="px-8 py-5">
                    <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${m.type === 'in' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                      {m.type === 'in' ? 'Entrada' : 'Saída'}
                    </span>
                  </td>
                  <td className="px-8 py-5 text-center font-black text-slate-700">{m.type === 'in' ? '+' : '-'} {m.quantity}</td>
                  <td className="px-8 py-5 text-center text-slate-500 font-mono text-sm">{m.date}</td>
                  <td className="px-8 py-5 text-right text-slate-400 font-bold">{m.user}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
