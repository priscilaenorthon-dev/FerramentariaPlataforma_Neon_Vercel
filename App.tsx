import React, { useState, useEffect, useCallback } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Login } from './views/Login';
import { Dashboard } from './views/Dashboard';
import { Inventory } from './views/Inventory';
import { MovementsView } from './views/Movements';
import { PPEView } from './views/PPE';
import { Employees } from './views/Employees';
import { Assets } from './views/Assets';
import { EquipmentView } from './views/Equipment';
import { CertificatesView } from './views/Certificates';
import { Departments } from './views/Departments';
import { Users } from './views/Users';
import { Help } from './views/Help';
import { DocumentsView } from './views/Documents';
import { AppState, User } from './types';
import { loadAllData, apiAdd, apiUpdate, apiDelete } from './apiClient';

const EMPTY_DATA: AppState = {
  users: [],
  departments: [],
  employees: [],
  stock: [],
  movements: [],
  assets: [],
  equipments: [],
  certificates: [],
  ppes: [],
  ppeDeliveries: [],
};

const App: React.FC = () => {
  const [data, setData] = useState<AppState>(EMPTY_DATA);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('ln_current_user');
    if (saved) {
      try { return JSON.parse(saved); } catch { return null; }
    }
    return null;
  });

  const fetchData = useCallback(async () => {
    try {
      const serverData = await loadAllData();
      const mapped: AppState = {
        ...serverData,
        stock: serverData.stock || [],
        movements: serverData.movements || [],
        assets: serverData.assets || [],
        equipments: serverData.equipments || [],
        certificates: serverData.certificates || [],
        ppes: serverData.ppes || [],
        ppeDeliveries: serverData.ppeDeliveries || [],
        users: serverData.users || [],
        departments: serverData.departments || [],
        employees: serverData.employees || [],
      };
      mapped.users.forEach((u: any) => { u.id = String(u.id); });
      mapped.departments.forEach((d: any) => { d.id = String(d.id); });
      mapped.employees.forEach((e: any) => { e.id = String(e.id); if(e.departmentId) e.departmentId = String(e.departmentId); });
      mapped.stock.forEach((s: any) => { s.id = String(s.id); });
      mapped.movements.forEach((m: any) => { m.id = String(m.id); if(m.itemId) m.itemId = String(m.itemId); });
      mapped.assets.forEach((a: any) => { a.id = String(a.id); if(a.departmentId) a.departmentId = String(a.departmentId); });
      mapped.equipments.forEach((eq: any) => { eq.id = String(eq.id); });
      mapped.certificates.forEach((c: any) => { c.id = String(c.id); if(c.relatedId) c.relatedId = String(c.relatedId); });
      mapped.ppes.forEach((p: any) => { p.id = String(p.id); });
      mapped.ppeDeliveries.forEach((pd: any) => { pd.id = String(pd.id); if(pd.ppeId) pd.ppeId = String(pd.ppeId); if(pd.employeeId) pd.employeeId = String(pd.employeeId); });

      setData(mapped);
      setApiError(null);
    } catch (err: any) {
      setApiError(err?.message || 'Nao foi possivel conectar ao backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const handleOnline = () => { setIsOnline(true); fetchData(); };
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [fetchData]);

  useEffect(() => {
    // Clear legacy local cache so data is always sourced from API.
    localStorage.removeItem('ln_sistema_data');
  }, []);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('ln_current_user', JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('ln_current_user');
  };

  const handleUpdate = async <T extends { id: string }>(key: keyof AppState, item: T) => {
    setData(prev => ({
      ...prev,
      [key]: (prev[key] as T[]).map(i => i.id === item.id ? item : i)
    }));
    try {
      await apiUpdate(key, item);
    } catch { console.log('Update queued for sync'); }
  };

  const handleDelete = async (key: keyof AppState, id: string) => {
    setData(prev => ({
      ...prev,
      [key]: (prev[key] as any[]).filter(i => i.id !== id)
    }));
    try {
      await apiDelete(key, id);
    } catch { console.log('Delete queued for sync'); }
  };

  const handleAdd = async <T extends { id: string }>(key: keyof AppState, item: T) => {
    const tempId = Date.now().toString();
    const tempItem = { ...item, id: tempId };
    setData(prev => ({
      ...prev,
      [key]: [...(prev[key] as T[]), tempItem]
    }));
    try {
      const created = await apiAdd<T>(key, item);
      const newItem = { ...created, id: String((created as any).id) } as T;
      setData(prev => ({
        ...prev,
        [key]: (prev[key] as T[]).map(i => i.id === tempId ? newItem : i)
      }));
    } catch { console.log('Add queued for sync'); }
  };

  const handleInventoryMovement = async (movement: any) => {
    const item = data.stock.find(s => s.id === movement.itemId);
    if (!item) return;

    const newQty = movement.type === 'in' ? item.quantity + movement.quantity : item.quantity - movement.quantity;
    await handleUpdate('stock', { ...item, quantity: newQty, lastUpdate: new Date().toISOString().split('T')[0] });
    await handleAdd('movements', movement);
  };

  const handlePPEDelivery = async (delivery: any) => {
    const ppe = data.ppes.find(p => p.id === delivery.ppeId);
    if (!ppe || ppe.stock <= 0) return;

    await handleUpdate('ppes', { ...ppe, stock: ppe.stock - 1 });
    await handleAdd('ppeDeliveries', delivery);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 animate-pulse">
            <span className="text-white font-black text-2xl">LN</span>
          </div>
          <p className="text-slate-500 font-medium">Carregando sistema...</p>
        </div>
      </div>
    );
  }

  if (apiError && data.users.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-xl w-full bg-white border border-rose-200 rounded-2xl p-6 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900 mb-2">Falha ao conectar com o banco</h1>
          <p className="text-slate-700 mb-4">O sistema nao conseguiu carregar dados da API/Neon.</p>
          <p className="text-sm text-rose-700 mb-6">Detalhe: {apiError}</p>
          <button
            onClick={() => {
              setLoading(true);
              fetchData();
            }}
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <HashRouter>
      <Layout isOnline={isOnline} user={currentUser} onLogout={handleLogout}>
        <Routes>
          <Route path="/" element={<Dashboard data={data} onAddMovement={handleInventoryMovement} onAddDelivery={handlePPEDelivery} />} />
          <Route path="/help" element={<Help />} />
          <Route path="/departments" element={<Departments departments={data.departments} onAdd={(name) => handleAdd('departments', { id: '', name })} onEdit={(id, name) => handleUpdate('departments', { id, name })} onDelete={(id) => handleDelete('departments', id)} />} />
          <Route path="/employees" element={<Employees employees={data.employees} departments={data.departments} onAdd={(emp) => handleAdd('employees', emp as any)} onUpdate={(emp) => handleUpdate('employees', emp as any)} onDelete={(id) => handleDelete('employees', id)} />} />
          <Route path="/inventory" element={<Inventory items={data.stock} onAdd={(item) => handleAdd('stock', { ...item, lastUpdate: new Date().toISOString().split('T')[0] } as any)} onUpdate={(item) => handleUpdate('stock', { ...item, lastUpdate: new Date().toISOString().split('T')[0] } as any)} onDelete={(id) => handleDelete('stock', id)} onMovement={handleInventoryMovement} />} />
          <Route path="/movements" element={<MovementsView movements={data.movements} />} />
          <Route path="/ppe" element={<PPEView catalog={data.ppes} deliveries={data.ppeDeliveries} employees={data.employees} onAddPPE={(ppe) => handleAdd('ppes', ppe as any)} onUpdatePPE={(ppe) => handleUpdate('ppes', ppe as any)} onDeletePPE={(id) => handleDelete('ppes', id)} onAddDelivery={handlePPEDelivery} />} />
          <Route path="/assets" element={<Assets assets={data.assets} departments={data.departments} onAdd={(asset) => handleAdd('assets', asset as any)} onUpdate={(asset) => handleUpdate('assets', asset as any)} onDelete={(id) => handleDelete('assets', id)} />} />
          <Route path="/equipment" element={<EquipmentView equipments={data.equipments} onAdd={(eq) => handleAdd('equipments', eq as any)} onUpdate={(eq) => handleUpdate('equipments', eq as any)} onDelete={(id) => handleDelete('equipments', id)} />} />
          <Route path="/certificates" element={<CertificatesView certificates={data.certificates} onUpdate={(cert) => handleUpdate('certificates', cert)} onAdd={(cert) => handleAdd('certificates', cert as any)} onDelete={(id) => handleDelete('certificates', id)} />} />
          <Route path="/documents" element={<DocumentsView employees={data.employees} currentUser={currentUser} />} />
          <Route path="/users" element={<Users users={data.users} onAdd={(u) => handleAdd('users', u as any)} onUpdate={(u) => handleUpdate('users', u as any)} onDelete={(id) => handleDelete('users', id)} />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Layout>
    </HashRouter>
  );
};

export default App;
