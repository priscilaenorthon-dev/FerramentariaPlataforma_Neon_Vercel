
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppState, StockItem, PPE, Employee } from '../types';

interface DashboardProps {
  data: AppState;
  onAddMovement: (movement: any) => void;
  onAddDelivery: (delivery: any) => void;
}

const StatCard: React.FC<{ label: string, value: string | number, color: string, icon: React.ReactNode, trend?: string }> = ({ label, value, color, icon, trend }) => (
  <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm font-medium text-slate-500 mb-1">{label}</p>
        <h3 className="text-2xl font-bold text-slate-800">{value}</h3>
        {trend && <p className="text-xs font-medium text-emerald-600 mt-2 flex items-center gap-1">
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M12 7a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V8.414l-4.293 4.293a1 1 0 01-1.414 0L8 10.414l-4.293 4.293a1 1 0 01-1.414-1.414l5-5a1 1 0 011.414 0L11 10.586 14.586 7H12z" clipRule="evenodd" /></svg>
          {trend}
        </p>}
      </div>
      <div className={`p-3 rounded-xl ${color} text-white`}>
        {icon}
      </div>
    </div>
  </div>
);

export const Dashboard: React.FC<DashboardProps> = ({ data, onAddMovement, onAddDelivery }) => {
  const navigate = useNavigate();
  const [activeModal, setActiveModal] = useState<'stock' | 'ppe' | null>(null);
  
  // Stock Entry Form State
  const [stockEntry, setStockEntry] = useState({ itemId: '', quantity: 0 });
  // PPE Delivery Form State
  const [ppeDelivery, setPpeDelivery] = useState({ employeeId: '', ppeId: '' });

  const stockLowCount = data.stock.filter(s => s.quantity <= s.minQuantity).length;
  const expiredCertsCount = data.certificates.filter(c => new Date(c.expiryDate) < new Date()).length;

  const handleStockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const item = data.stock.find(s => s.id === stockEntry.itemId);
    if (!item || stockEntry.quantity <= 0) return;
    
    onAddMovement({
      itemId: item.id,
      itemName: item.name,
      type: 'in',
      quantity: Number(stockEntry.quantity),
      date: new Date().toISOString().split('T')[0],
      user: 'Admin Silva'
    });
    setActiveModal(null);
    setStockEntry({ itemId: '', quantity: 0 });
  };

  const handlePPESubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const employee = data.employees.find(emp => emp.id === ppeDelivery.employeeId);
    const ppe = data.ppes.find(p => p.id === ppeDelivery.ppeId);
    
    if (!employee || !ppe) return;

    onAddDelivery({
      ppeId: ppe.id,
      ppeName: ppe.name,
      employeeName: employee.name,
      employeeId: employee.id,
      date: new Date().toISOString().split('T')[0],
      expiryDate: new Date(Date.now() + ppe.validityMonths * 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      signature: 'Digital'
    });
    setActiveModal(null);
    setPpeDelivery({ employeeId: '', ppeId: '' });
  };

  return (
    <div className="space-y-8">
      {/* Modals */}
      {activeModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-800">
                {activeModal === 'stock' ? 'Nova Entrada de Estoque' : 'Registrar Entrega de EPI'}
              </h3>
              <button onClick={() => setActiveModal(null)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            
            <form onSubmit={activeModal === 'stock' ? handleStockSubmit : handlePPESubmit} className="p-8 space-y-4">
              {activeModal === 'stock' ? (
                <>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-600">Item do Estoque</label>
                    <select 
                      required
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={stockEntry.itemId}
                      onChange={e => setStockEntry({...stockEntry, itemId: e.target.value})}
                    >
                      <option value="">Selecione um item...</option>
                      {data.stock.map(item => <option key={item.id} value={item.id}>{item.name} (Atual: {item.quantity})</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-600">Quantidade a Adicionar</label>
                    <input 
                      type="number" 
                      required
                      min="1"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={stockEntry.quantity || ''}
                      onChange={e => setStockEntry({...stockEntry, quantity: Number(e.target.value)})}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-600">Colaborador</label>
                    <select 
                      required
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={ppeDelivery.employeeId}
                      onChange={e => setPpeDelivery({...ppeDelivery, employeeId: e.target.value})}
                    >
                      <option value="">Selecione o funcionário...</option>
                      {data.employees.map(emp => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-600">EPI entregue</label>
                    <select 
                      required
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={ppeDelivery.ppeId}
                      onChange={e => setPpeDelivery({...ppeDelivery, ppeId: e.target.value})}
                    >
                      <option value="">Selecione o EPI...</option>
                      {data.ppes.map(p => <option key={p.id} value={p.id}>{p.name} (Saldo: {p.stock})</option>)}
                    </select>
                  </div>
                </>
              )}
              
              <div className="pt-4">
                <button type="submit" className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all">
                  Confirmar Registro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          label="Total no Estoque" 
          value={data.stock.length} 
          color="bg-indigo-500" 
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>}
          trend="+12% esse mês"
        />
        <StatCard 
          label="Estoque Crítico" 
          value={stockLowCount} 
          color="bg-amber-500" 
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>}
        />
        <StatCard 
          label="Equipamentos" 
          value={data.equipments.length} 
          color="bg-emerald-500" 
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 011-1h1a2 2 0 100-4H7a1 1 0 01-1-1V7a1 1 0 011-1h3a1 1 0 001-1V4z" /></svg>}
        />
        <StatCard 
          label="Certificados Vencidos" 
          value={expiredCertsCount} 
          color="bg-rose-500" 
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-800">Movimentações Recentes</h3>
              <button onClick={() => navigate('/inventory')} className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition-colors">Ver todas</button>
            </div>
            <div className="divide-y divide-slate-100">
              {data.movements.length > 0 ? (
                data.movements.slice().reverse().slice(0, 5).map((mov, i) => (
                  <div key={mov.id} className="px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${mov.type === 'in' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                        {mov.type === 'in' 
                          ? <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 11l5-5m0 0l5 5m-5-5v12" /></svg>
                          : <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 13l-5 5m0 0l-5-5m5-5v12" /></svg>
                        }
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{mov.itemName}</p>
                        <p className="text-xs text-slate-500">{mov.user} • {mov.date}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-bold ${mov.type === 'in' ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {mov.type === 'in' ? '+' : '-'} {mov.quantity}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-slate-400">Nenhuma movimentação recente.</div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <h3 className="font-bold text-slate-800 mb-4">Ações Rápidas</h3>
            <div className="grid grid-cols-1 gap-3">
              <button 
                onClick={() => setActiveModal('stock')}
                className="flex items-center gap-3 w-full p-4 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-all font-medium text-left"
              >
                <div className="bg-white p-2 rounded-lg shadow-sm">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                </div>
                Nova Entrada de Estoque
              </button>
              <button 
                onClick={() => setActiveModal('ppe')}
                className="flex items-center gap-3 w-full p-4 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-all font-medium text-left"
              >
                <div className="bg-white p-2 rounded-lg shadow-sm">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4" /></svg>
                </div>
                Registrar Entrega de EPI
              </button>
              <button 
                onClick={() => navigate('/assets')}
                className="flex items-center gap-3 w-full p-4 rounded-xl bg-amber-50 text-amber-700 hover:bg-amber-100 transition-all font-medium text-left"
              >
                <div className="bg-white p-2 rounded-lg shadow-sm">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                </div>
                Conferir Patrimônio
              </button>
            </div>
          </div>

          <div className="bg-gradient-to-br from-indigo-600 to-indigo-700 rounded-2xl shadow-lg p-6 text-white overflow-hidden relative group">
            <div className="relative z-10">
              <h3 className="font-bold text-xl mb-2">Suporte Offline</h3>
              <p className="text-indigo-100 text-sm mb-6 leading-relaxed">Você pode continuar trabalhando sem internet. Os dados serão sincronizados automaticamente assim que a conexão retornar.</p>
              <div className="flex items-center gap-2 text-xs font-semibold bg-white/20 w-max px-3 py-1.5 rounded-full backdrop-blur-md">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                Ativado
              </div>
            </div>
            <svg className="absolute -right-12 -bottom-12 w-48 h-48 text-white/10 group-hover:scale-110 transition-transform" fill="currentColor" viewBox="0 0 24 24"><path d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
          </div>
        </div>
      </div>
    </div>
  );
};
