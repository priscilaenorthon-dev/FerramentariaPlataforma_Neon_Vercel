
import React, { useState } from 'react';
import { Certificate } from '../types';

interface CertificatesProps {
  certificates: Certificate[];
  onUpdate: (cert: Certificate) => void;
  onAdd: (cert: Partial<Certificate>) => void;
  onDelete: (id: string) => void;
}

export const CertificatesView: React.FC<CertificatesProps> = ({ certificates, onUpdate, onAdd, onDelete }) => {
  const [filter, setFilter] = useState<'all' | 'expired' | 'valid'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewingCert, setViewingCert] = useState<Certificate | null>(null);
  const [editingCert, setEditingCert] = useState<Certificate | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  
  const [newCertData, setNewCertData] = useState<Partial<Certificate>>({
    title: '', relatedName: '', issuer: '', issueDate: '', expiryDate: ''
  });

  const now = new Date();
  const filtered = certificates.filter(c => {
    const isExpired = new Date(c.expiryDate) < now;
    const matchesSearch = c.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          c.relatedName.toLowerCase().includes(searchTerm.toLowerCase());
    
    let matchesStatus = true;
    if (filter === 'expired') matchesStatus = isExpired;
    if (filter === 'valid') matchesStatus = !isExpired;
    
    return matchesSearch && matchesStatus;
  });

  const handleUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCert) {
      onUpdate(editingCert);
      setEditingCert(null);
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd(newCertData);
    setIsAddModalOpen(false);
    setNewCertData({ title: '', relatedName: '', issuer: '', issueDate: '', expiryDate: '' });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Modal Ver PDF (Certificado Oficial) */}
      {viewingCert && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
            <div className="px-10 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-xs shadow-sm">LN</div>
                <h3 className="text-lg font-bold text-slate-800">Visualização de Documento</h3>
              </div>
              <button onClick={() => setViewingCert(null)} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="p-12 bg-white flex flex-col items-center">
              <div id="printable-certificate" className="w-full bg-slate-50 p-12 shadow-inner border-2 border-slate-200 rounded-3xl text-center relative overflow-hidden border-dashed">
                <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                  <svg className="w-48 h-48" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
                </div>
                
                <h1 className="text-4xl font-serif font-black text-slate-900 mb-2 tracking-tighter">LN - SISTEMA</h1>
                <p className="text-xs text-indigo-600 font-bold uppercase tracking-[0.3em] mb-10">Certificado de Autenticidade Técnica</p>
                
                <div className="space-y-6 mb-12">
                   <p className="text-slate-500 italic text-lg">Certificamos para os devidos fins de controle que</p>
                   <p className="text-3xl font-extrabold text-slate-800 border-b-2 border-slate-200 inline-block pb-2 px-6 uppercase">{viewingCert.relatedName}</p>
                   <p className="text-slate-500 italic text-lg">possui conformidade válida para o documento:</p>
                   <p className="text-2xl font-bold text-indigo-600 px-4 py-2 bg-indigo-50 rounded-2xl inline-block">{viewingCert.title}</p>
                </div>

                <div className="grid grid-cols-2 gap-12 text-left pt-10 border-t border-slate-200">
                  <div className="space-y-1">
                    <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">Órgão Emissor</p>
                    <p className="text-base font-bold text-slate-700">{viewingCert.issuer}</p>
                  </div>
                  <div className="space-y-1 text-right">
                    <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">Validade do Registro</p>
                    <p className="text-base font-bold text-emerald-600">{viewingCert.expiryDate}</p>
                  </div>
                </div>

                <div className="mt-16 flex flex-col items-center opacity-40">
                  <div className="w-40 h-px bg-slate-400 mb-3"></div>
                  <p className="text-[10px] text-slate-500 uppercase font-medium tracking-tighter italic font-serif">Autenticado via LN-Software Cloud Sync</p>
                </div>
              </div>
              <div className="mt-10 flex gap-4">
                <button 
                  onClick={() => window.print()}
                  className="flex items-center gap-3 px-8 py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-xl shadow-indigo-200 hover:bg-indigo-700 transition-all"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
                  Imprimir
                </button>
                <button 
                  onClick={() => setViewingCert(null)}
                  className="px-8 py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Novo / Editar Certificado */}
      {(editingCert || isAddModalOpen) && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-md overflow-hidden animate-in slide-in-from-bottom-4 duration-300">
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-800">
                {editingCert ? 'Editar Documento' : 'Novo Certificado'}
              </h3>
              <button 
                onClick={() => { setEditingCert(null); setIsAddModalOpen(false); }} 
                className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form 
              onSubmit={editingCert ? handleUpdateSubmit : handleAddSubmit} 
              className="p-8 space-y-5"
            >
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Título</label>
                <input 
                  type="text" required
                  className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={editingCert ? editingCert.title : newCertData.title}
                  onChange={e => editingCert ? setEditingCert({...editingCert, title: e.target.value}) : setNewCertData({...newCertData, title: e.target.value})}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Proprietário</label>
                <input 
                  type="text" required
                  className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={editingCert ? editingCert.relatedName : newCertData.relatedName}
                  onChange={e => editingCert ? setEditingCert({...editingCert, relatedName: e.target.value}) : setNewCertData({...newCertData, relatedName: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Emissão</label>
                  <input type="date" required className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={editingCert ? editingCert.issueDate : newCertData.issueDate}
                    onChange={e => editingCert ? setEditingCert({...editingCert, issueDate: e.target.value}) : setNewCertData({...newCertData, issueDate: e.target.value})}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Vencimento</label>
                  <input type="date" required className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={editingCert ? editingCert.expiryDate : newCertData.expiryDate}
                    onChange={e => editingCert ? setEditingCert({...editingCert, expiryDate: e.target.value}) : setNewCertData({...newCertData, expiryDate: e.target.value})}
                  />
                </div>
              </div>
              <button type="submit" className="w-full py-5 bg-indigo-600 text-white rounded-[1.25rem] font-bold shadow-xl hover:bg-indigo-700 transition-all">
                {editingCert ? 'Salvar Alterações' : 'Confirmar Registro'}
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">Certificados & Validades</h2>
          <p className="text-slate-500 font-medium">Controle de documentos legais e treinamentos.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex gap-1 p-1 bg-slate-200/60 rounded-2xl">
            <button onClick={() => setFilter('all')} className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${filter === 'all' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600'}`}>Todos</button>
            <button onClick={() => setFilter('expired')} className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${filter === 'expired' ? 'bg-rose-500 text-white shadow-sm' : 'text-slate-600'}`}>Vencidos</button>
            <button onClick={() => setFilter('valid')} className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${filter === 'valid' ? 'bg-emerald-500 text-white shadow-sm' : 'text-slate-600'}`}>Válidos</button>
          </div>
          <button onClick={() => setIsAddModalOpen(true)} className="flex items-center gap-2 px-8 py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg hover:bg-indigo-700 transition-all">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" /></svg>
            Novo Documento
          </button>
        </div>
      </div>

      <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
        <div className="relative">
          <svg className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          <input 
            type="text" 
            placeholder="Buscar por título ou proprietário..."
            className="w-full pl-14 pr-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-medium"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filtered.map(cert => {
          const isExpired = new Date(cert.expiryDate) < now;
          return (
            <div key={cert.id} className={`bg-white p-8 rounded-[2rem] border ${isExpired ? 'border-rose-100 ring-2 ring-rose-50' : 'border-slate-100'} shadow-sm relative overflow-hidden group hover:shadow-xl hover:border-indigo-100 transition-all duration-300`}>
              {isExpired && (
                <div className="absolute top-0 right-0">
                   <div className="bg-rose-500 text-white text-[9px] font-black py-1.5 px-10 transform rotate-45 translate-x-5 translate-y-3 uppercase shadow-lg tracking-widest">EXPIRADO</div>
                </div>
              )}
              <h4 className="font-bold text-slate-800 text-lg leading-tight mb-2 group-hover:text-indigo-600 transition-colors">{cert.title}</h4>
              <p className="text-sm font-bold text-slate-400 mb-6 uppercase tracking-widest">{cert.relatedName}</p>
              
              <div className="pt-6 border-t border-slate-50 flex justify-between items-end">
                <div>
                   <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest mb-1">Validade</p>
                   <p className={`text-sm font-black ${isExpired ? 'text-rose-600' : 'text-emerald-600'}`}>{cert.expiryDate}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setViewingCert(cert)} className="p-2 text-slate-300 hover:text-indigo-600 transition-all" title="Ver PDF"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg></button>
                  <button onClick={() => setEditingCert(cert)} className="p-2 text-slate-300 hover:text-indigo-600 transition-all" title="Editar"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg></button>
                  <button onClick={() => { if(confirm('Remover registro?')) onDelete(cert.id) }} className="p-2 text-slate-300 hover:text-rose-500 transition-all" title="Excluir"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                </div>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="col-span-full py-20 text-center text-slate-400 font-bold italic">Nenhum certificado encontrado para essa busca.</div>
        )}
      </div>
    </div>
  );
};
