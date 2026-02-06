
import { AppState } from './types';

const STORAGE_KEY = 'ln_sistema_data';

const DEFAULT_DATA: AppState = {
  users: [
    { id: '1', name: 'Admin Master', email: 'admin@lnsistema.com', password: 'admin', role: 'admin' },
    { id: '2', name: 'Operador Silva', email: 'operador@lnsistema.com', password: '123', role: 'operator' }
  ],
  departments: [
    { id: '1', name: 'Produção' },
    { id: '2', name: 'Logística' },
    { id: '3', name: 'TI' },
    { id: '4', name: 'Engenharia' },
    { id: '5', name: 'Administrativo' }
  ],
  employees: [
    { id: '1', name: 'Carlos Alberto', role: 'Soldador Especialista', departmentId: '1', status: 'active', entryDate: '2021-01-10', badgeId: 'NX-001' },
    { id: '2', name: 'Ana Maria Ferreira', role: 'Operadora de Empilhadeira', departmentId: '2', status: 'active', entryDate: '2022-03-15', badgeId: 'NX-002' },
    { id: '3', name: 'Roberto Santos', role: 'Técnico de Manutenção', departmentId: '4', status: 'inactive', entryDate: '2020-11-20', badgeId: 'NX-003' }
  ],
  stock: [
    { id: '1', name: 'Luva de Vaqueta', category: 'EPI', quantity: 45, minQuantity: 10, unit: 'Par', lastUpdate: '2023-10-25' },
    { id: '2', name: 'Capacete de Proteção', category: 'EPI', quantity: 12, minQuantity: 15, unit: 'Un', lastUpdate: '2023-10-24' },
    { id: '3', name: 'Resma Papel A4', category: 'Escritório', quantity: 120, minQuantity: 50, unit: 'Pct', lastUpdate: '2023-10-20' }
  ],
  movements: [],
  assets: [
    { id: '1', code: 'PAT-001', name: 'Notebook Dell Latitude 3420', category: 'TI', departmentId: '3', responsible: 'Carlos Alberto', location: 'Home Office', status: 'active', acquisitionDate: '2022-05-15' },
    { id: '2', code: 'PAT-002', name: 'Cadeira Ergonômica Pro', category: 'Móveis', departmentId: '5', responsible: 'Ana Maria Ferreira', location: 'Escritório Central', status: 'active', acquisitionDate: '2022-06-20' },
    { id: '3', code: 'PAT-003', name: 'Monitor LG 29" Ultrawide', category: 'TI', departmentId: '3', responsible: 'Carlos Alberto', location: 'Home Office', status: 'maintenance', acquisitionDate: '2021-09-10' }
  ],
  equipments: [
    { id: '1', name: 'Empilhadeira Hidráulica 1.5T', serialNumber: 'EMP-9988', brand: 'Toyota', model: '7FGU15', status: 'operational', nextMaintenance: '2024-02-10' },
    { id: '2', name: 'Gerador de Energia Diesel', serialNumber: 'GER-1020', brand: 'Stemac', model: 'ST200', status: 'faulty', nextMaintenance: '2023-11-05' },
    { id: '3', name: 'Ponte Rolante Industrial', serialNumber: 'PR-4455', brand: 'Demag', model: 'D-Series', status: 'in_repair', nextMaintenance: '2023-12-15' }
  ],
  certificates: [
    { id: '1', title: 'Certificado de Calibração', relatedId: '1', relatedName: 'Empilhadeira Hidráulica', issueDate: '2023-01-01', expiryDate: '2024-01-01', issuer: 'Inmetro' },
    { id: '2', title: 'Treinamento NR-35 (Altura)', relatedId: '1', relatedName: 'Carlos Alberto', issueDate: '2023-05-10', expiryDate: '2024-05-10', issuer: 'SegurSafe Ltda' },
    { id: '3', title: 'Laudo Técnico de Inspeção', relatedId: '3', relatedName: 'Ponte Rolante', issueDate: '2022-10-20', expiryDate: '2023-10-20', issuer: 'EngInspect' }
  ],
  ppes: [
    { id: '1', name: 'Protetor Auricular', ca: '12345', validityMonths: 6, stock: 100 },
    { id: '2', name: 'Óculos de Segurança', ca: '67890', validityMonths: 12, stock: 50 },
    { id: '3', name: 'Botina de Segurança', ca: '11223', validityMonths: 18, stock: 25 }
  ],
  ppeDeliveries: []
};

export const loadData = (): AppState => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to parse saved data', e);
    }
  }
  return DEFAULT_DATA;
};

export const saveData = (data: AppState) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
};
