
import React, { useState } from 'react';
import { Asset, Department } from '../types';

interface AssetsProps {
  assets: Asset[];
  departments: Department[];
  onAdd: (asset: Partial<Asset>) => void;
  onUpdate: (asset: Asset) => void;
  onDelete: (id: string) => void;
}

export const Assets: React.FC<AssetsProps> = ({ assets, departments, onAdd, onUpdate, onDelete }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [formData, setFormData] = useState<Partial<Asset>>({
    name: '', code: '', category: 'TI', departmentId: '', responsible: '', location: '', status: 'active', acquisitionDate: new Date().toISOString().split('T')[0]
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const dept = departments.find(d => d.id === formData.departmentId);
    if (editingAsset) {
      onUpdate({ ...editingAsset, ...formData, departmentName: dept?.name } as Asset);
    } else {
      onAdd({ ...formData, departmentName: dept?.name });
    }
    closeModal();
  };

  const openModal = (asset?: Asset) => {
    if (asset) {
      setEditingAsset(asset);
      setFormData({ name: asset.name, code: asset.code, category: asset.category, departmentId: asset.departmentId, responsible: asset.responsible, location: asset.location, status: asset.status, acquisitionDate: asset.acquisitionDate });
    } else {
      setEditingAsset(null);
      setFormData({ name: '', code: '', category: 'TI', departmentId: '', responsible: '', location: '', status: 'active', acquisitionDate: new Date().toISOString().split('T')[0] });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingAsset(null);
    setFormData({ name: '', code: '', category: 'TI', departmentId: '', responsible: '', location: '', status: 'active', acquisitionDate: new Date().toISOString().split('T')[0] });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-2xl overflow-hidden animate-in slide-in-from-bottom-4 duration-300">
            <div className="px-10 py-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/30">
              <div>
                <h3 className="text-2xl font-black text-slate-800">{editingAsset ? 'Editar Patrimônio' : 'Novo Patrimônio'}</h3>
                <p className="text-sm text-slate-500 font-medium">Controle de bens fixos ao inventário LN.</p>
              </div>
              <button onClick={closeModal} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-10 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Descrição do Bem</label>
                  <input 
                    placeholder="Notebook, Cadeira, etc" required
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Código de Registro</label>
                  <input 
                    placeholder="PAT-000" required
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-mono"
                    value={formData.code} onChange={e => setFormData({...formData, code: e.target.value})}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Categoria</label>
                  <select 
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer"
                    value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}
                  >
                    <option>TI</option><option>Móveis</option><option>Veículos</option><option>Ferramentas</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Departamento</label>
                  <select 
                    required
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer"
                    value={formData.departmentId} onChange={e => setFormData({...formData, departmentId: e.target.value})}
                  >
                    <option value="">Selecione...</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Aquisição</label>
                  <input 
                    type="date" required
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={formData.acquisitionDate} onChange={e => setFormData({...formData, acquisitionDate: e.target.value})}
                  />
                </div>
              </div>

              <div className="pt-8">
                <button type="submit" className="w-full py-5 bg-indigo-600 text-white rounded-[1.5rem] font-bold shadow-xl shadow-indigo-100 hover:bg-indigo-700 hover:scale-[1.01] active:scale-95 transition-all text-lg">
                  {editingAsset ? 'Atualizar Patrimônio' : 'Cadastrar Patrimônio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">Controle de Patrimônio</h2>
          <p className="text-slate-500 font-medium">Gestão inteligente de ativos e bens duráveis.</p>
        </div>
        <button onClick={() => openModal()} className="flex items-center gap-2 px-8 py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" /></svg>
          Novo Patrimônio
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {assets.map(asset => {
          const deptName = departments.find(d => d.id === asset.departmentId)?.name || asset.departmentName || 'Sem Setor';
          return (
            <div key={asset.id} className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-xl hover:border-indigo-100 transition-all group overflow-hidden relative">
              <div className="flex justify-between items-start mb-6">
                <span className="text-[10px] font-black font-mono text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-xl uppercase tracking-widest">{asset.code}</span>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openModal(asset)} className="p-2 text-slate-300 hover:text-indigo-600 transition-all">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  </button>
                  <button onClick={() => { if(confirm('Remover patrimônio?')) onDelete(asset.id) }} className="p-2 text-slate-300 hover:text-rose-500 transition-all">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
              </div>
              <h3 className="font-bold text-slate-800 text-xl mb-4 leading-tight group-hover:text-indigo-600 transition-colors">{asset.name}</h3>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mb-6">{asset.category} • Setor {deptName}</p>
              
              <div className="pt-6 border-t border-slate-50 flex justify-between items-center text-xs">
                <span className="text-slate-400 font-medium">Responsável</span>
                <span className="text-slate-800 font-bold">{asset.responsible}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
