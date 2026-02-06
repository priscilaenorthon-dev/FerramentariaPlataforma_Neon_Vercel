
import React, { useState } from 'react';
import { Department } from '../types';

interface DepartmentsProps {
  departments: Department[];
  onAdd: (name: string) => void;
  onEdit: (id: string, name: string) => void;
  onDelete: (id: string) => void;
}

export const Departments: React.FC<DepartmentsProps> = ({ departments, onAdd, onEdit, onDelete }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    if (editingId) {
      onEdit(editingId, inputValue);
    } else {
      onAdd(inputValue);
    }

    setInputValue('');
    setEditingId(null);
    setIsModalOpen(false);
  };

  const startEdit = (dept: Department) => {
    setEditingId(dept.id);
    setInputValue(dept.name);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-300">
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-800">
                {editingId ? 'Editar Departamento' : 'Novo Departamento'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-5">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Nome do Departamento</label>
                <input 
                  autoFocus
                  placeholder="Ex: Recursos Humanos" required
                  className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  value={inputValue} onChange={e => setInputValue(e.target.value)}
                />
              </div>
              <div className="pt-6">
                <button type="submit" className="w-full py-5 bg-indigo-600 text-white rounded-[1.25rem] font-bold shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all">
                  {editingId ? 'Salvar Alterações' : 'Criar Departamento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">Departamentos</h2>
          <p className="text-slate-500 font-medium">Organize os setores da sua empresa para categorizar colaboradores e patrimônio.</p>
        </div>
        <button 
          onClick={() => { setEditingId(null); setInputValue(''); setIsModalOpen(true); }} 
          className="flex items-center gap-2 px-6 py-3.5 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" /></svg>
          Adicionar Setor
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {departments.map(dept => (
          <div key={dept.id} className="bg-white p-6 rounded-[1.5rem] border border-slate-100 shadow-sm hover:shadow-md transition-all flex items-center justify-between group">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                {dept.name.substring(0, 2).toUpperCase()}
              </div>
              <h4 className="font-bold text-slate-800 text-lg">{dept.name}</h4>
            </div>
            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={() => startEdit(dept)} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
              </button>
              <button onClick={() => { if(confirm('Excluir este departamento? Itens vinculados podem ser afetados.')) onDelete(dept.id) }} className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
              </button>
            </div>
          </div>
        ))}
        {departments.length === 0 && (
          <div className="col-span-full py-12 text-center text-slate-400 italic">
            Nenhum departamento cadastrado. Comece adicionando um setor acima.
          </div>
        )}
      </div>
    </div>
  );
};
