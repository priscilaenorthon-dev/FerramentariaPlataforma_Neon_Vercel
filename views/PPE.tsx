
import React, { useState, useRef, useEffect } from 'react';
import { PPE, PPEDelivery, Employee } from '../types';

interface PPEProps {
  catalog: PPE[];
  deliveries: PPEDelivery[];
  employees: Employee[];
  onAddPPE: (ppe: Partial<PPE>) => void;
  onUpdatePPE: (ppe: PPE) => void;
  onDeletePPE: (id: string) => void;
  onAddDelivery: (delivery: Partial<PPEDelivery>) => void;
}

const SignaturePad: React.FC<{ onSave: (data: string) => void }> = ({ onSave }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.strokeStyle = '#4f46e5';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
  }, []);

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true);
    draw(e);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) onSave(canvas.toDataURL());
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = ('touches' in e) ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = ('touches' in e) ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const clear = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      onSave('');
    }
  };

  return (
    <div className="space-y-2">
      <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Assinatura do Funcionário</label>
      <div className="relative bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden cursor-crosshair">
        <canvas 
          ref={canvasRef} width={400} height={150} 
          onMouseDown={startDrawing} onMouseUp={stopDrawing} onMouseMove={draw}
          onTouchStart={startDrawing} onTouchEnd={stopDrawing} onTouchMove={draw}
          className="w-full h-[150px]"
        />
        <button type="button" onClick={clear} className="absolute bottom-2 right-2 text-[10px] font-black uppercase text-rose-500 hover:text-rose-700 bg-white px-2 py-1 rounded-md shadow-sm">Limpar</button>
      </div>
    </div>
  );
};

export const PPEView: React.FC<PPEProps> = ({ catalog, deliveries, employees, onAddPPE, onUpdatePPE, onDeletePPE, onAddDelivery }) => {
  const [activeTab, setActiveTab] = useState<'catalog' | 'deliveries'>('catalog');
  const [isPPEModalOpen, setIsPPEModalOpen] = useState(false);
  const [editingPPE, setEditingPPE] = useState<PPE | null>(null);
  const [isDeliveryModalOpen, setIsDeliveryModalOpen] = useState(false);
  const [viewingReceipt, setViewingReceipt] = useState<PPEDelivery | null>(null);

  const [ppeFormData, setPpeFormData] = useState({ name: '', ca: '', validityMonths: 12, stock: 0 });
  const [deliveryFormData, setDeliveryFormData] = useState({ employeeId: '', ppeId: '', signature: '' });

  const handlePPESubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingPPE) onUpdatePPE({ ...editingPPE, ...ppeFormData });
    else onAddPPE(ppeFormData);
    closePPEModal();
  };

  const closePPEModal = () => { setIsPPEModalOpen(false); setEditingPPE(null); };

  const handleDeliverySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const employee = employees.find(emp => emp.id === deliveryFormData.employeeId);
    const ppe = catalog.find(p => p.id === deliveryFormData.ppeId);
    if (!employee || !ppe) return;

    onAddDelivery({
      ppeId: ppe.id,
      ppeName: ppe.name,
      employeeName: employee.name,
      employeeId: employee.id,
      date: new Date().toISOString().split('T')[0],
      expiryDate: new Date(Date.now() + ppe.validityMonths * 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      signature: deliveryFormData.signature || 'Digital'
    });
    setDeliveryFormData({ employeeId: '', ppeId: '', signature: '' });
    setIsDeliveryModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Receipt Modal */}
      {viewingReceipt && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-300 p-12">
            <div className="text-center space-y-4 mb-8">
              <h1 className="text-3xl font-black text-slate-800">Recibo de Entrega de EPI</h1>
              <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">LN Sistemas Corporativos</p>
            </div>
            <div className="bg-slate-50 p-8 rounded-3xl space-y-4 border border-slate-100">
              <p className="text-slate-700 leading-relaxed">Eu, <strong>{viewingReceipt.employeeName}</strong>, declaro ter recebido o equipamento de proteção individual <strong>{viewingReceipt.ppeName}</strong> para uso exclusivo em minhas atividades laborais, comprometendo-me com sua guarda e conservação.</p>
              <div className="grid grid-cols-2 gap-4 pt-4 text-sm">
                <div><p className="text-slate-400 font-bold uppercase text-[9px]">Data da Entrega</p><p className="font-bold text-slate-800">{viewingReceipt.date}</p></div>
                <div><p className="text-slate-400 font-bold uppercase text-[9px]">Próxima Troca</p><p className="font-bold text-rose-600">{viewingReceipt.expiryDate}</p></div>
              </div>
              <div className="pt-8 flex flex-col items-center gap-2">
                <img src={viewingReceipt.signature} alt="Assinatura" className="h-20 opacity-80" />
                <div className="w-48 h-px bg-slate-300"></div>
                <p className="text-[10px] text-slate-400 font-bold uppercase">Assinatura Digital Autenticada</p>
              </div>
            </div>
            <div className="mt-8 flex gap-4">
               <button onClick={() => window.print()} className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg">Imprimir Recibo</button>
               <button onClick={() => setViewingReceipt(null)} className="flex-1 py-4 bg-slate-100 text-slate-500 rounded-2xl font-bold">Fechar</button>
            </div>
          </div>
        </div>
      )}

      {/* Delivery Modal */}
      {isDeliveryModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-800">Registrar Entrega</h3>
              <button onClick={() => setIsDeliveryModalOpen(false)} className="p-2 text-slate-400"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg></button>
            </div>
            <form onSubmit={handleDeliverySubmit} className="p-8 space-y-5">
              <select required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl" value={deliveryFormData.employeeId} onChange={e => setDeliveryFormData({...deliveryFormData, employeeId: e.target.value})}>
                <option value="">Selecione o Funcionário...</option>
                {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
              </select>
              <select required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl" value={deliveryFormData.ppeId} onChange={e => setDeliveryFormData({...deliveryFormData, ppeId: e.target.value})}>
                <option value="">Selecione o EPI...</option>
                {catalog.map(p => <option key={p.id} value={p.id}>{p.name} (Saldo: {p.stock})</option>)}
              </select>
              <SignaturePad onSave={(sig) => setDeliveryFormData({...deliveryFormData, signature: sig})} />
              <button type="submit" className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold shadow-lg mt-4">Confirmar e Gerar Recibo</button>
            </form>
          </div>
        </div>
      )}

      {isPPEModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-800">{editingPPE ? 'Editar EPI' : 'Novo EPI'}</h3>
              <button onClick={closePPEModal} className="p-2 text-slate-400"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg></button>
            </div>
            <form onSubmit={handlePPESubmit} className="p-8 space-y-4">
              <input required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl" placeholder="Nome do EPI" value={ppeFormData.name} onChange={e => setPpeFormData({...ppeFormData, name: e.target.value})} />
              <div className="grid grid-cols-2 gap-4">
                <input required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl" placeholder="CA" value={ppeFormData.ca} onChange={e => setPpeFormData({...ppeFormData, ca: e.target.value})} />
                <input required type="number" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl" placeholder="Meses Validade" value={ppeFormData.validityMonths} onChange={e => setPpeFormData({...ppeFormData, validityMonths: Number(e.target.value)})} />
              </div>
              <input required type="number" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl" placeholder="Saldo em Estoque" value={ppeFormData.stock} onChange={e => setPpeFormData({...ppeFormData, stock: Number(e.target.value)})} />
              <button type="submit" className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg">Salvar Catálogo</button>
            </form>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">EPIs & Segurança</h2>
          <p className="text-slate-500 font-medium">Controle rigoroso de proteção ao trabalhador.</p>
        </div>
        <button onClick={() => setIsDeliveryModalOpen(true)} className="flex items-center justify-center gap-2 px-8 py-4 bg-emerald-600 text-white rounded-2xl font-bold shadow-lg">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          Nova Entrega
        </button>
      </div>

      <div className="flex gap-2 p-1 bg-slate-200/60 rounded-2xl w-max">
        <button onClick={() => setActiveTab('catalog')} className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === 'catalog' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600'}`}>Catálogo Técnico</button>
        <button onClick={() => setActiveTab('deliveries')} className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === 'deliveries' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600'}`}>Histórico Global</button>
      </div>

      {activeTab === 'catalog' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {catalog.map(ppe => (
            <div key={ppe.id} className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all group">
              <div className="flex justify-between items-start mb-6">
                <div className="p-4 bg-indigo-50 text-indigo-600 rounded-2xl group-hover:bg-indigo-600 group-hover:text-white transition-all"><svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg></div>
                <span className="px-3 py-1 rounded-xl bg-slate-100 text-slate-500 text-[10px] font-black uppercase tracking-widest">CA: {ppe.ca}</span>
              </div>
              <h4 className="text-xl font-bold text-slate-800 mb-1">{ppe.name}</h4>
              <p className="text-sm text-slate-400 font-medium mb-8">Validade: {ppe.validityMonths} meses</p>
              <div className="flex items-center justify-between pt-6 border-t border-slate-50">
                <div><p className="text-[10px] text-slate-400 uppercase font-black">Saldo</p><p className="text-2xl font-black text-slate-800">{ppe.stock}</p></div>
                <button onClick={() => { if(confirm('Excluir EPI?')) onDeletePPE(ppe.id) }} className="p-3 text-slate-300 hover:text-rose-500"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
              </div>
            </div>
          ))}
          <button onClick={() => setIsPPEModalOpen(true)} className="border-2 border-dashed border-slate-200 rounded-[2rem] p-8 flex flex-col items-center justify-center gap-3 text-slate-400 hover:border-indigo-300 hover:text-indigo-600 transition-all">
             <div className="p-4 bg-slate-50 rounded-full group-hover:bg-indigo-100 transition-all"><svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg></div>
             <span className="font-bold">Novo EPI</span>
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Colaborador</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">EPI</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Entrega</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {deliveries.slice().reverse().map(d => (
                <tr key={d.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-8 py-5 font-bold text-slate-800">{d.employeeName}</td>
                  <td className="px-8 py-5 text-slate-600 font-medium">{d.ppeName}</td>
                  <td className="px-8 py-5 text-center text-slate-500 font-mono text-xs">{d.date}</td>
                  <td className="px-8 py-5 text-right">
                    <button onClick={() => setViewingReceipt(d)} className="p-3 text-slate-300 hover:text-indigo-600"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
