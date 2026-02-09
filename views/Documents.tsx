import React, { useState, useEffect, useCallback } from 'react';
import ReactDOM from 'react-dom';

interface Employee {
  id: string;
  name: string;
  role: string;
  departmentName?: string;
  badgeId: string;
  status: string;
}

interface Document {
  id: number;
  employeeId: number;
  employeeName: string;
  type: string;
  status: string;
  issueDate: string;
  signedDate: string | null;
  generatedPdfUrl: string | null;
  signedPdfUrl: string | null;
  contract: string;
  locationDate: string;
  createdByName: string;
  version: number;
  createdAt: string;
}

interface Pendency {
  id: number;
  itemName: string;
  deliveryDate: string;
  itemType: string;
  daysOpen: number;
}

const API = '/api/documents';

const typeLabels: Record<string, string> = {
  ficha_epi: 'Ficha de EPI',
  cautela_ferramental: 'Cautela Ferramental',
  nada_consta: 'Nada Consta',
};

const statusLabels: Record<string, string> = {
  draft: 'Rascunho',
  issued: 'Emitido',
  signed: 'Assinado',
  canceled: 'Cancelado',
};

const statusColors: Record<string, string> = {
  draft: 'bg-amber-100 text-amber-700',
  issued: 'bg-blue-100 text-blue-700',
  signed: 'bg-emerald-100 text-emerald-700',
  canceled: 'bg-red-100 text-red-700',
};

export const DocumentsView: React.FC<{ employees: Employee[], currentUser: { id: string, name: string, role: string } }> = ({ employees, currentUser }) => {
  const [activeTab, setActiveTab] = useState<'ficha_epi' | 'cautela_ferramental' | 'nada_consta'>('ficha_epi');
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [contract, setContract] = useState('');
  const [locationDate, setLocationDate] = useState('');
  const [filter, setFilter] = useState('');
  const [pendencies, setPendencies] = useState<Pendency[]>([]);
  const [showPendencies, setShowPendencies] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [detailDoc, setDetailDoc] = useState<Document | null>(null);

  const fetchDocuments = useCallback(async () => {
    try {
      const res = await fetch(`${API}?type=${activeTab}`);
      if (res.ok) {
        const data = await res.json();
        setDocuments(data);
      }
    } catch { console.log('offline'); }
    finally { setLoading(false); }
  }, [activeTab]);

  useEffect(() => { fetchDocuments(); }, [fetchDocuments]);

  const filteredDocs = documents.filter(d => {
    if (!filter) return true;
    const q = filter.toLowerCase();
    const emp = employees.find(e => String(e.id) === String(d.employeeId));
    return d.employeeName?.toLowerCase().includes(q)
      || emp?.badgeId?.toLowerCase().includes(q)
      || emp?.departmentName?.toLowerCase().includes(q);
  });

  const activeEmployees = employees.filter(e => e.status === 'active');

  const checkPendencies = async (empId: string) => {
    try {
      const res = await fetch(`${API}/pendencies/${empId}`);
      if (res.ok) {
        const data = await res.json();
        setPendencies(data.pendencies || []);
        return data;
      }
    } catch { }
    return { pendencies: [], hasPendencies: false };
  };

  const handleGenerate = async () => {
    if (!selectedEmployee) return;
    setGenerating(true);
    try {
      if (activeTab === 'nada_consta') {
        const pend = await checkPendencies(selectedEmployee);
        if (pend.hasPendencies) {
          setPendencies(pend.pendencies);
          setShowPendencies(true);
          setGenerating(false);
          return;
        }
      }

      const res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: parseInt(selectedEmployee),
          type: activeTab,
          contract,
          locationDate,
          createdByUserId: parseInt(currentUser.id),
          createdByName: currentUser.name,
        }),
      });
      if (res.ok) {
        setShowModal(false);
        setSelectedEmployee('');
        setContract('');
        setLocationDate('');
        fetchDocuments();
      }
    } catch (err) { console.error(err); }
    finally { setGenerating(false); }
  };

  const handleForceGenerate = async () => {
    setGenerating(true);
    try {
      const res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: parseInt(selectedEmployee),
          type: activeTab,
          contract,
          locationDate,
          createdByUserId: parseInt(currentUser.id),
          createdByName: currentUser.name,
        }),
      });
      if (res.ok) {
        setShowModal(false);
        setShowPendencies(false);
        setSelectedEmployee('');
        setContract('');
        setLocationDate('');
        setPendencies([]);
        fetchDocuments();
      }
    } catch (err) { console.error(err); }
    finally { setGenerating(false); }
  };

  const handleDownloadPdf = async (docId: number) => {
    try {
      const res = await fetch(`${API}/${docId}/pdf`);
      if (!res.ok) throw new Error('Erro ao baixar PDF');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `documento_${docId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Erro ao baixar PDF:', err);
      window.open(`${API}/${docId}/pdf`, '_blank');
    }
  };

  const handleUploadSigned = async (docId: number) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.pdf';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const formData = new FormData();
      formData.append('file', file);
      try {
        const res = await fetch(`${API}/${docId}/upload-signed`, {
          method: 'POST',
          body: formData,
        });
        if (res.ok) fetchDocuments();
      } catch (err) { console.error(err); }
    };
    input.click();
  };

  const handleCancel = async (docId: number) => {
    try {
      await fetch(`${API}/${docId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'canceled' }),
      });
      fetchDocuments();
    } catch (err) { console.error(err); }
  };

  const tabs = [
    { key: 'ficha_epi' as const, label: 'Ficha de EPI', icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg> },
    { key: 'cautela_ferramental' as const, label: 'Cautela Ferramental', icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" /></svg> },
    { key: 'nada_consta' as const, label: 'Nada Consta', icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> },
  ];

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Documentos</h1>
          <p className="text-sm text-slate-500 mt-1">Gestão de fichas, cautelas e certidões</p>
        </div>
        <button
          onClick={() => { setShowModal(true); setShowPendencies(false); setPendencies([]); }}
          className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 font-semibold text-sm"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
          Gerar Documento
        </button>
      </div>

      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl mb-6">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => { setActiveTab(tab.key); setLoading(true); }}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-semibold transition-all ${
              activeTab === tab.key ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {tab.icon}
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      <div className="mb-4">
        <input
          type="text"
          placeholder="Filtrar por nome, matrícula ou setor..."
          value={filter}
          onChange={e => setFilter(e.target.value)}
          className="w-full max-w-md px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
          </div>
          <p className="text-slate-500 font-medium">Nenhum documento encontrado</p>
          <p className="text-slate-400 text-sm mt-1">Clique em "Gerar Documento" para criar um novo</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredDocs.map(doc => (
            <div key={doc.id} className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-shadow">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-slate-800">{doc.employeeName}</h3>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusColors[doc.status] || 'bg-slate-100 text-slate-600'}`}>
                      {statusLabels[doc.status] || doc.status}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span>{typeLabels[doc.type]}</span>
                    <span>Emitido: {doc.issueDate || '-'}</span>
                    {doc.signedDate && <span>Assinado: {doc.signedDate}</span>}
                    <span>Por: {doc.createdByName || '-'}</span>
                    <span>v{doc.version}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {doc.generatedPdfUrl && (
                    <button onClick={() => handleDownloadPdf(doc.id)} className="flex items-center gap-1 px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-semibold hover:bg-indigo-100 transition-colors" title="Baixar PDF">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                      PDF
                    </button>
                  )}
                  {doc.status !== 'signed' && doc.status !== 'canceled' && (
                    <button onClick={() => handleUploadSigned(doc.id)} className="flex items-center gap-1 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-semibold hover:bg-emerald-100 transition-colors" title="Anexar Assinado">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                      Anexar
                    </button>
                  )}
                  {doc.signedPdfUrl && (
                    <a href={doc.signedPdfUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 px-3 py-1.5 bg-green-50 text-green-700 rounded-lg text-xs font-semibold hover:bg-green-100 transition-colors" title="Ver Assinado">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                      Assinado
                    </a>
                  )}
                  <button onClick={() => setDetailDoc(doc)} className="flex items-center gap-1 px-3 py-1.5 bg-slate-50 text-slate-600 rounded-lg text-xs font-semibold hover:bg-slate-100 transition-colors" title="Ver Detalhes">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </button>
                  {doc.status !== 'canceled' && (
                    <button onClick={() => handleCancel(doc.id)} className="flex items-center gap-1 px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-xs font-semibold hover:bg-red-100 transition-colors" title="Cancelar">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && ReactDOM.createPortal(
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg" style={{ animation: 'fadeIn 0.3s ease-out forwards' }}>
            <div className="p-6 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-800">Gerar {typeLabels[activeTab]}</h2>
                <button onClick={() => { setShowModal(false); setShowPendencies(false); }} className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              {showPendencies ? (
                <div>
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4">
                    <h3 className="font-bold text-red-700 mb-2 flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" /></svg>
                      Pendências Encontradas
                    </h3>
                    <p className="text-sm text-red-600 mb-3">Este colaborador possui itens pendentes de devolução. O documento será gerado como Rascunho com marca "PENDENTE".</p>
                    <div className="space-y-2">
                      {pendencies.map((p, i) => (
                        <div key={i} className="flex items-center justify-between bg-white rounded-lg p-2.5 text-xs">
                          <div>
                            <span className="font-semibold text-slate-700">{p.itemName}</span>
                            <span className="text-slate-400 ml-2">({p.itemType === 'epi' ? 'EPI' : 'Equipamento'})</span>
                          </div>
                          <div className="text-right">
                            <span className="text-slate-500">Entrega: {p.deliveryDate}</span>
                            <span className="ml-2 text-red-600 font-semibold">{p.daysOpen} dias</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button onClick={() => setShowPendencies(false)} className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50">
                      Voltar
                    </button>
                    <button onClick={handleForceGenerate} disabled={generating} className="flex-1 px-4 py-2.5 bg-amber-500 text-white rounded-xl text-sm font-semibold hover:bg-amber-600 disabled:opacity-50">
                      {generating ? 'Gerando...' : 'Gerar como Rascunho'}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Colaborador</label>
                    <select
                      value={selectedEmployee}
                      onChange={e => setSelectedEmployee(e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400"
                    >
                      <option value="">Selecione um colaborador</option>
                      {activeEmployees.map(emp => (
                        <option key={emp.id} value={emp.id}>{emp.name} - {emp.badgeId} ({emp.departmentName || ''})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Contrato</label>
                    <input
                      type="text"
                      value={contract}
                      onChange={e => setContract(e.target.value)}
                      placeholder="Número do contrato"
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Local e Data</label>
                    <input
                      type="text"
                      value={locationDate}
                      onChange={e => setLocationDate(e.target.value)}
                      placeholder="Ex: Macaé, 09/02/2026"
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400"
                    />
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button onClick={() => setShowModal(false)} className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50">
                      Cancelar
                    </button>
                    <button
                      onClick={handleGenerate}
                      disabled={!selectedEmployee || generating}
                      className="flex-1 px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-all"
                    >
                      {generating ? 'Gerando...' : 'Gerar Documento'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {detailDoc && ReactDOM.createPortal(
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[80vh] overflow-y-auto" style={{ animation: 'fadeIn 0.3s ease-out forwards' }}>
            <div className="p-6 border-b border-slate-100 sticky top-0 bg-white rounded-t-2xl">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-800">Detalhes do Documento</h2>
                <button onClick={() => setDetailDoc(null)} className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <InfoItem label="Tipo" value={typeLabels[detailDoc.type]} />
                <InfoItem label="Status" value={statusLabels[detailDoc.status] || detailDoc.status} />
                <InfoItem label="Colaborador" value={detailDoc.employeeName} />
                <InfoItem label="Contrato" value={detailDoc.contract || '-'} />
                <InfoItem label="Data Emissão" value={detailDoc.issueDate || '-'} />
                <InfoItem label="Data Assinatura" value={detailDoc.signedDate || '-'} />
                <InfoItem label="Gerado por" value={detailDoc.createdByName || '-'} />
                <InfoItem label="Versão" value={`v${detailDoc.version}`} />
                <InfoItem label="Criado em" value={new Date(detailDoc.createdAt).toLocaleString('pt-BR')} />
              </div>
              <div className="flex gap-3 pt-2">
                {detailDoc.generatedPdfUrl && (
                  <button onClick={() => handleDownloadPdf(detailDoc.id)} className="flex-1 px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700">
                    Baixar PDF
                  </button>
                )}
                <button onClick={() => setDetailDoc(null)} className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50">
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

const InfoItem: React.FC<{ label: string, value: string }> = ({ label, value }) => (
  <div>
    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{label}</p>
    <p className="text-sm font-medium text-slate-700 mt-0.5">{value}</p>
  </div>
);
