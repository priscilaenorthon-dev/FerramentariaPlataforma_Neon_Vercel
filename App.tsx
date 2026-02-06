import React, { useState, useEffect } from 'react';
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
import { loadData, saveData } from './store';
import { AppState, User, StockItem, PPE } from './types';

const App: React.FC = () => {
  const [data, setData] = useState<AppState>(loadData());
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('ln_current_user');
    if (saved) {
      try { return JSON.parse(saved); } catch { return null; }
    }
    return null;
  });

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    saveData(data);
  }, [data]);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('ln_current_user', JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('ln_current_user');
  };

  const handleUpdate = <T extends { id: string }>(key: keyof AppState, item: T) => {
    setData(prev => ({
      ...prev,
      [key]: (prev[key] as T[]).map(i => i.id === item.id ? item : i)
    }));
  };

  const handleDelete = (key: keyof AppState, id: string) => {
    setData(prev => ({
      ...prev,
      [key]: (prev[key] as any[]).filter(i => i.id !== id)
    }));
  };

  const handleAdd = <T extends { id: string }>(key: keyof AppState, item: T) => {
    setData(prev => ({
      ...prev,
      [key]: [...(prev[key] as T[]), { ...item, id: Date.now().toString() }]
    }));
  };

  const handleInventoryMovement = (movement: any) => {
    const item = data.stock.find(s => s.id === movement.itemId);
    if (!item) return;

    const newQty = movement.type === 'in' ? item.quantity + movement.quantity : item.quantity - movement.quantity;
    handleUpdate('stock', { ...item, quantity: newQty, lastUpdate: new Date().toISOString().split('T')[0] });
    handleAdd('movements', movement);
  };

  const handlePPEDelivery = (delivery: any) => {
    const ppe = data.ppes.find(p => p.id === delivery.ppeId);
    if (!ppe || ppe.stock <= 0) return;

    handleUpdate('ppes', { ...ppe, stock: ppe.stock - 1 });
    handleAdd('ppeDeliveries', delivery);
  };

  if (!currentUser) {
    return <Login users={data.users} onLogin={handleLogin} />;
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
          <Route path="/users" element={<Users users={data.users} onAdd={(u) => handleAdd('users', u as any)} onUpdate={(u) => handleUpdate('users', u as any)} onDelete={(id) => handleDelete('users', id)} />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Layout>
    </HashRouter>
  );
};

export default App;
