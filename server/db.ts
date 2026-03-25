import pg from 'pg';

const connectionString = process.env.DATABASE_URL_POOLER || process.env.DATABASE_URL;

const pool = new pg.Pool({
  connectionString,
  ssl: connectionString?.includes('neon.tech') ? { rejectUnauthorized: false } : undefined,
  max: parseInt(process.env.DATABASE_POOL_MAX || '10', 10),
  idleTimeoutMillis: parseInt(process.env.DATABASE_POOL_IDLE_TIMEOUT || '30000', 10),
  connectionTimeoutMillis: parseInt(process.env.DATABASE_CONNECTION_TIMEOUT || '10000', 10),
});

export default pool;

let dbInitPromise: Promise<void> | null = null;

export async function ensureDatabaseReady() {
  if (dbInitPromise) return dbInitPromise;
  dbInitPromise = initDatabase().catch((err) => {
    dbInitPromise = null;
    throw err;
  });
  return dbInitPromise;
}

export async function initDatabase() {
  if (!connectionString) {
    throw new Error('DATABASE_URL (or DATABASE_URL_POOLER) is not configured.');
  }

  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS departments (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL
      );

      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL DEFAULT 'operator',
        avatar TEXT
      );

      CREATE TABLE IF NOT EXISTS employees (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        role VARCHAR(255) NOT NULL,
        department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
        department_name VARCHAR(255),
        status VARCHAR(50) NOT NULL DEFAULT 'active',
        entry_date VARCHAR(50),
        badge_id VARCHAR(100) UNIQUE
      );

      CREATE TABLE IF NOT EXISTS stock (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        category VARCHAR(255),
        quantity INTEGER NOT NULL DEFAULT 0,
        min_quantity INTEGER NOT NULL DEFAULT 0,
        unit VARCHAR(50) DEFAULT 'Un',
        last_update VARCHAR(50)
      );

      CREATE TABLE IF NOT EXISTS movements (
        id SERIAL PRIMARY KEY,
        item_id INTEGER REFERENCES stock(id) ON DELETE CASCADE,
        item_name VARCHAR(255),
        type VARCHAR(50) NOT NULL,
        quantity INTEGER NOT NULL,
        date VARCHAR(50),
        "user" VARCHAR(255)
      );

      CREATE TABLE IF NOT EXISTS assets (
        id SERIAL PRIMARY KEY,
        code VARCHAR(100),
        name VARCHAR(255) NOT NULL,
        category VARCHAR(100),
        department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
        department_name VARCHAR(255),
        responsible VARCHAR(255),
        location VARCHAR(255),
        status VARCHAR(50) DEFAULT 'active',
        acquisition_date VARCHAR(50)
      );

      CREATE TABLE IF NOT EXISTS equipments (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        serial_number VARCHAR(255),
        brand VARCHAR(255),
        model VARCHAR(255),
        status VARCHAR(50) DEFAULT 'operational',
        next_maintenance VARCHAR(50)
      );

      CREATE TABLE IF NOT EXISTS certificates (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        related_id VARCHAR(100),
        related_name VARCHAR(255),
        issue_date VARCHAR(50),
        expiry_date VARCHAR(50),
        issuer VARCHAR(255)
      );

      CREATE TABLE IF NOT EXISTS ppes (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        ca VARCHAR(100),
        validity_months INTEGER DEFAULT 12,
        stock INTEGER DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS ppe_deliveries (
        id SERIAL PRIMARY KEY,
        ppe_id INTEGER REFERENCES ppes(id) ON DELETE CASCADE,
        ppe_name VARCHAR(255),
        employee_name VARCHAR(255),
        employee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,
        date VARCHAR(50),
        expiry_date VARCHAR(50),
        signature TEXT
      );

      CREATE TABLE IF NOT EXISTS documents (
        id SERIAL PRIMARY KEY,
        employee_id INTEGER REFERENCES employees(id) ON DELETE CASCADE,
        employee_name VARCHAR(255),
        type VARCHAR(50) NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'draft',
        issue_date VARCHAR(50),
        signed_date VARCHAR(50),
        generated_pdf_url TEXT,
        signed_pdf_url TEXT,
        payload_json JSONB,
        contract VARCHAR(255),
        location_date VARCHAR(255),
        created_by_user_id INTEGER,
        created_by_name VARCHAR(255),
        version INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS document_lines (
        id SERIAL PRIMARY KEY,
        document_id INTEGER REFERENCES documents(id) ON DELETE CASCADE,
        line_number INTEGER,
        item_type VARCHAR(50),
        item_id INTEGER,
        description_snapshot VARCHAR(500),
        qty INTEGER DEFAULT 1,
        unit VARCHAR(50),
        ca VARCHAR(100),
        manufacturer_model VARCHAR(255),
        tag_serial VARCHAR(255),
        badge_id VARCHAR(100),
        delivery_date VARCHAR(50),
        signature VARCHAR(255),
        rubric VARCHAR(255),
        return_code VARCHAR(10),
        return_date VARCHAR(50),
        return_sub BOOLEAN DEFAULT FALSE,
        warehouse_name VARCHAR(255)
      );
    `);

    const { rows } = await client.query('SELECT COUNT(*) FROM departments');
    if (parseInt(rows[0].count) === 0) {
      await seedData(client);
    }

    await ensureDefaultUsers(client);
  } finally {
    client.release();
  }
}

async function ensureDefaultUsers(client: pg.PoolClient) {
  const adminCheck = await client.query("SELECT id FROM users WHERE email = 'admin@lnsistema.com'");
  if (adminCheck.rows.length === 0) {
    await client.query(
      "INSERT INTO users (name, email, password, role) VALUES ('Admin Master', 'admin@lnsistema.com', 'admin', 'admin') ON CONFLICT (email) DO NOTHING"
    );
  } else {
    await client.query(
      "UPDATE users SET password = 'admin' WHERE email = 'admin@lnsistema.com' AND password != 'admin'"
    );
  }

  const opCheck = await client.query("SELECT id FROM users WHERE email = 'operador@lnsistema.com'");
  if (opCheck.rows.length === 0) {
    await client.query(
      "INSERT INTO users (name, email, password, role) VALUES ('Operador Silva', 'operador@lnsistema.com', '123', 'operator') ON CONFLICT (email) DO NOTHING"
    );
  } else {
    await client.query(
      "UPDATE users SET password = '123' WHERE email = 'operador@lnsistema.com' AND password != '123'"
    );
  }
}

async function seedData(client: pg.PoolClient) {
  await client.query(`
    INSERT INTO departments (id, name) VALUES
      (1, 'Produção'), (2, 'Logística'), (3, 'TI'), (4, 'Engenharia'), (5, 'Administrativo');
    SELECT setval('departments_id_seq', 5);
  `);

  await client.query(`
    INSERT INTO users (id, name, email, password, role) VALUES
      (1, 'Admin Master', 'admin@lnsistema.com', 'admin', 'admin'),
      (2, 'Operador Silva', 'operador@lnsistema.com', '123', 'operator');
    SELECT setval('users_id_seq', 2);
  `);

  await client.query(`
    INSERT INTO employees (id, name, role, department_id, department_name, status, entry_date, badge_id) VALUES
      (1, 'Carlos Alberto', 'Soldador Especialista', 1, 'Produção', 'active', '2021-01-10', 'NX-001'),
      (2, 'Ana Maria Ferreira', 'Operadora de Empilhadeira', 2, 'Logística', 'active', '2022-03-15', 'NX-002'),
      (3, 'Roberto Santos', 'Técnico de Manutenção', 4, 'Engenharia', 'inactive', '2020-11-20', 'NX-003');
    SELECT setval('employees_id_seq', 3);
  `);

  await client.query(`
    INSERT INTO stock (id, name, category, quantity, min_quantity, unit, last_update) VALUES
      (1, 'Luva de Vaqueta', 'EPI', 45, 10, 'Par', '2023-10-25'),
      (2, 'Capacete de Proteção', 'EPI', 12, 15, 'Un', '2023-10-24'),
      (3, 'Resma Papel A4', 'Escritório', 120, 50, 'Pct', '2023-10-20');
    SELECT setval('stock_id_seq', 3);
  `);

  await client.query(`
    INSERT INTO assets (id, code, name, category, department_id, department_name, responsible, location, status, acquisition_date) VALUES
      (1, 'PAT-001', 'Notebook Dell Latitude 3420', 'TI', 3, 'TI', 'Carlos Alberto', 'Home Office', 'active', '2022-05-15'),
      (2, 'PAT-002', 'Cadeira Ergonômica Pro', 'Móveis', 5, 'Administrativo', 'Ana Maria Ferreira', 'Escritório Central', 'active', '2022-06-20'),
      (3, 'PAT-003', 'Monitor LG 29" Ultrawide', 'TI', 3, 'TI', 'Carlos Alberto', 'Home Office', 'maintenance', '2021-09-10');
    SELECT setval('assets_id_seq', 3);
  `);

  await client.query(`
    INSERT INTO equipments (id, name, serial_number, brand, model, status, next_maintenance) VALUES
      (1, 'Empilhadeira Hidráulica 1.5T', 'EMP-9988', 'Toyota', '7FGU15', 'operational', '2024-02-10'),
      (2, 'Gerador de Energia Diesel', 'GER-1020', 'Stemac', 'ST200', 'faulty', '2023-11-05'),
      (3, 'Ponte Rolante Industrial', 'PR-4455', 'Demag', 'D-Series', 'in_repair', '2023-12-15');
    SELECT setval('equipments_id_seq', 3);
  `);

  await client.query(`
    INSERT INTO certificates (id, title, related_id, related_name, issue_date, expiry_date, issuer) VALUES
      (1, 'Certificado de Calibração', '1', 'Empilhadeira Hidráulica', '2023-01-01', '2024-01-01', 'Inmetro'),
      (2, 'Treinamento NR-35 (Altura)', '1', 'Carlos Alberto', '2023-05-10', '2024-05-10', 'SegurSafe Ltda'),
      (3, 'Laudo Técnico de Inspeção', '3', 'Ponte Rolante', '2022-10-20', '2023-10-20', 'EngInspect');
    SELECT setval('certificates_id_seq', 3);
  `);

  await client.query(`
    INSERT INTO ppes (id, name, ca, validity_months, stock) VALUES
      (1, 'Protetor Auricular', '12345', 6, 100),
      (2, 'Óculos de Segurança', '67890', 12, 50),
      (3, 'Botina de Segurança', '11223', 18, 25);
    SELECT setval('ppes_id_seq', 3);
  `);

  console.log('Database seeded successfully');
}
