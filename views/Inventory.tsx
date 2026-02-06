
import React, { useState } from 'react';
import { StockItem } from '../types';

interface InventoryProps {
  items: StockItem[];
  onAdd: (item: Partial<StockItem>) => void;
  onUpdate: (item: StockItem) => void;
  onDelete: (id: string) => void;
  onMovement: (movement: any) => void;
}

export const Inventory: React.FC<InventoryProps> = ({ items, onAdd, onUpdate, onDelete, onMovement }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<StockItem | null>(null);
  const [formData, setFormData] = useState({ name: '', category: '', quantity: 0, minQuantity: 0, unit: 'Un' });

  const filteredItems = items.filter(item => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    item.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingItem) onUpdate({ ...editingItem, ...formData });
    else onAdd(formData);
    closeModal();
  };

  const closeModal = () => { setIsModalOpen(false); setEditingItem(null); };

  const handleQuickAdjustment = (item: StockItem, qty: number, type: 'in' | 'out') => {
    onMovement({
      id: Date.now().toString(),
      itemId: item.id,
      itemName: item.name,
      type,
      quantity: qty,
      date: new Date().toISOString().split('T')[0],
      user: 'Admin Master'
    });
  };

  return (
    <div className="space-y-6">
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-800">{editingItem ? 'Editar Material' : 'Novo Material'}</h3>
              <button onClick={closeModal} className="p-2 text-slate-400"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg></button>
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-4">
              <input required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl" placeholder="Nome do Material" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              <input required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl" placeholder="Categoria (EPI, Escritório...)" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} />
              <div className="grid grid-cols-2 gap-4">
                <input required type="number" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl" placeholder="Quantidade" value={formData.quantity || ''} onChange={e => setFormData({...formData, quantity: Number(e.target.value)})} />
                <input required type="number" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl" placeholder="Qtd. Mínima" value={formData.minQuantity || ''} onChange={e => setFormData({...formData, minQuantity: Number(e.target.value)})} />
              </div>
              <button type="submit" className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg">Salvar Material</button>
            </form>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">Gestão de Estoque</h2>
          <p className="text-slate-500 font-medium">Controle de níveis e ajustes rápidos.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="px-8 py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg">Novo Material</button>
      </div>

      <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 flex gap-4">
        <input type="text" placeholder="Buscar material..." className="flex-1 pl-6 pr-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50/50 border-b border-slate-100">
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Item</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Saldo</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Ajuste Rápido</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filteredItems.map(item => (
              <tr key={item.id} className="hover:bg-slate-50/80 transition-colors group">
                <td className="px-8 py-5">
                   <p className="font-bold text-slate-800">{item.name}</p>
                   <p className="text-[10px] text-slate-400 font-black uppercase">{item.category}</p>
                </td>
                <td className="px-8 py-5">
                   <div className="flex items-center gap-2">
                     <span className={`text-lg font-black ${item.quantity <= item.minQuantity ? 'text-rose-600' : 'text-slate-700'}`}>{item.quantity}</span>
                     <span className="text-[10px] text-slate-400 font-bold uppercase">{item.unit}</span>
                   </div>
                </td>
                <td className="px-8 py-5">
                   <div className="flex justify-center gap-2">
                      <button onClick={() => handleQuickAdjustment(item, 1, 'in')} className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center hover:bg-emerald-600 hover:text-white transition-all shadow-sm font-bold">+</button>
                      <button onClick={() => handleQuickAdjustment(item, 1, 'out')} className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center hover:bg-rose-600 hover:text-white transition-all shadow-sm font-bold">-</button>
                   </div>
                </td>
                <td className="px-8 py-5 text-right">
                   <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => { if(confirm('Remover?')) onDelete(item.id) }} className="p-3 text-slate-300 hover:text-rose-500"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                   </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
