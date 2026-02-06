import { Router, Request, Response } from 'express';
import pool from './db';

const router = Router();

function snakeToCamel(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) return obj.map(snakeToCamel);
  if (typeof obj !== 'object') return obj;
  const result: any = {};
  for (const key of Object.keys(obj)) {
    const camelKey = key.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
    result[camelKey] = obj[key];
  }
  return result;
}

function stripPassword(obj: any): any {
  if (Array.isArray(obj)) return obj.map(stripPassword);
  if (obj && typeof obj === 'object') {
    const { password, ...rest } = obj;
    return rest;
  }
  return obj;
}

function camelToSnake(key: string): string {
  return key.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());
}

function genericCrud(tableName: string, columnMap: Record<string, string>) {
  const r = Router();
  const cols = Object.entries(columnMap);

  r.get('/', async (_req: Request, res: Response) => {
    try {
      const { rows } = await pool.query(`SELECT * FROM ${tableName} ORDER BY id`);
      res.json(rows.map(snakeToCamel));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  r.post('/', async (req: Request, res: Response) => {
    try {
      const dbCols: string[] = [];
      const vals: any[] = [];
      const placeholders: string[] = [];
      let i = 1;
      for (const [camelKey, dbCol] of cols) {
        if (req.body[camelKey] !== undefined) {
          dbCols.push(`"${dbCol}"`);
          vals.push(req.body[camelKey]);
          placeholders.push(`$${i++}`);
        }
      }
      const { rows } = await pool.query(
        `INSERT INTO ${tableName} (${dbCols.join(',')}) VALUES (${placeholders.join(',')}) RETURNING *`,
        vals
      );
      res.status(201).json(snakeToCamel(rows[0]));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  r.put('/:id', async (req: Request, res: Response) => {
    try {
      const sets: string[] = [];
      const vals: any[] = [];
      let i = 1;
      for (const [camelKey, dbCol] of cols) {
        if (req.body[camelKey] !== undefined) {
          sets.push(`"${dbCol}" = $${i++}`);
          vals.push(req.body[camelKey]);
        }
      }
      if (sets.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
      }
      vals.push(req.params.id);
      const { rows } = await pool.query(
        `UPDATE ${tableName} SET ${sets.join(',')} WHERE id = $${i} RETURNING *`,
        vals
      );
      if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
      res.json(snakeToCamel(rows[0]));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  r.delete('/:id', async (req: Request, res: Response) => {
    try {
      const { rowCount } = await pool.query(`DELETE FROM ${tableName} WHERE id = $1`, [req.params.id]);
      if (rowCount === 0) return res.status(404).json({ error: 'Not found' });
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  return r;
}

router.use('/departments', genericCrud('departments', {
  name: 'name',
}));

router.use('/users', genericCrud('users', {
  name: 'name',
  email: 'email',
  password: 'password',
  role: 'role',
  avatar: 'avatar',
}));

router.use('/employees', genericCrud('employees', {
  name: 'name',
  role: 'role',
  departmentId: 'department_id',
  departmentName: 'department_name',
  status: 'status',
  entryDate: 'entry_date',
  badgeId: 'badge_id',
}));

router.use('/stock', genericCrud('stock', {
  name: 'name',
  category: 'category',
  quantity: 'quantity',
  minQuantity: 'min_quantity',
  unit: 'unit',
  lastUpdate: 'last_update',
}));

router.use('/movements', genericCrud('movements', {
  itemId: 'item_id',
  itemName: 'item_name',
  type: 'type',
  quantity: 'quantity',
  date: 'date',
  user: 'user',
}));

router.use('/assets', genericCrud('assets', {
  code: 'code',
  name: 'name',
  category: 'category',
  departmentId: 'department_id',
  departmentName: 'department_name',
  responsible: 'responsible',
  location: 'location',
  status: 'status',
  acquisitionDate: 'acquisition_date',
}));

router.use('/equipments', genericCrud('equipments', {
  name: 'name',
  serialNumber: 'serial_number',
  brand: 'brand',
  model: 'model',
  status: 'status',
  nextMaintenance: 'next_maintenance',
}));

router.use('/certificates', genericCrud('certificates', {
  title: 'title',
  relatedId: 'related_id',
  relatedName: 'related_name',
  issueDate: 'issue_date',
  expiryDate: 'expiry_date',
  issuer: 'issuer',
}));

router.use('/ppes', genericCrud('ppes', {
  name: 'name',
  ca: 'ca',
  validityMonths: 'validity_months',
  stock: 'stock',
}));

router.use('/ppe-deliveries', genericCrud('ppe_deliveries', {
  ppeId: 'ppe_id',
  ppeName: 'ppe_name',
  employeeName: 'employee_name',
  employeeId: 'employee_id',
  date: 'date',
  expiryDate: 'expiry_date',
  signature: 'signature',
}));

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    const { rows } = await pool.query(
      'SELECT * FROM users WHERE email = $1 AND password = $2',
      [email, password]
    );
    if (rows.length === 0) {
      return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
    }
    const user = snakeToCamel(rows[0]);
    res.json(stripPassword(user));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/all-data', async (_req: Request, res: Response) => {
  try {
    const [users, departments, employees, stock, movements, assets, equipments, certificates, ppes, ppeDeliveries] = await Promise.all([
      pool.query('SELECT * FROM users ORDER BY id'),
      pool.query('SELECT * FROM departments ORDER BY id'),
      pool.query('SELECT * FROM employees ORDER BY id'),
      pool.query('SELECT * FROM stock ORDER BY id'),
      pool.query('SELECT * FROM movements ORDER BY id'),
      pool.query('SELECT * FROM assets ORDER BY id'),
      pool.query('SELECT * FROM equipments ORDER BY id'),
      pool.query('SELECT * FROM certificates ORDER BY id'),
      pool.query('SELECT * FROM ppes ORDER BY id'),
      pool.query('SELECT * FROM ppe_deliveries ORDER BY id'),
    ]);
    res.json({
      users: stripPassword(users.rows.map(snakeToCamel)),
      departments: departments.rows.map(snakeToCamel),
      employees: employees.rows.map(snakeToCamel),
      stock: stock.rows.map(snakeToCamel),
      movements: movements.rows.map(snakeToCamel),
      assets: assets.rows.map(snakeToCamel),
      equipments: equipments.rows.map(snakeToCamel),
      certificates: certificates.rows.map(snakeToCamel),
      ppes: ppes.rows.map(snakeToCamel),
      ppeDeliveries: ppeDeliveries.rows.map(snakeToCamel),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
