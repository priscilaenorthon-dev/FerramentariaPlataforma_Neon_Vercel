
export type Role = 'admin' | 'operator' | 'user';

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: Role;
  avatar?: string;
}

export interface Department {
  id: string;
  name: string;
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  departmentId: string;
  departmentName?: string;
  status: 'active' | 'inactive';
  entryDate: string;
  badgeId: string;
}

export interface StockItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  minQuantity: number;
  unit: string;
  lastUpdate: string;
}

export interface Movement {
  id: string;
  itemId: string;
  itemName: string;
  type: 'in' | 'out' | 'adjustment';
  quantity: number;
  date: string;
  user: string;
}

export interface Asset {
  id: string;
  code: string;
  name: string;
  category: string;
  departmentId: string;
  departmentName?: string;
  responsible: string;
  location: string;
  status: 'active' | 'maintenance' | 'retired';
  acquisitionDate: string;
}

export interface Equipment {
  id: string;
  name: string;
  serialNumber: string;
  brand: string;
  model: string;
  nextMaintenance?: string;
  status: 'operational' | 'faulty' | 'in_repair';
}

export interface Certificate {
  id: string;
  title: string;
  relatedId: string;
  relatedName: string;
  issueDate: string;
  expiryDate: string;
  issuer: string;
}

export interface PPE {
  id: string;
  name: string;
  ca: string;
  validityMonths: number;
  stock: number;
}

export interface PPEDelivery {
  id: string;
  ppeId: string;
  ppeName: string;
  employeeName: string;
  employeeId: string;
  date: string;
  expiryDate: string;
  signature: string;
}

export interface AppState {
  users: User[];
  departments: Department[];
  employees: Employee[];
  stock: StockItem[];
  movements: Movement[];
  assets: Asset[];
  equipments: Equipment[];
  certificates: Certificate[];
  ppes: PPE[];
  ppeDeliveries: PPEDelivery[];
}
