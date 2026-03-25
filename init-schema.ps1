# init-schema.ps1 - Cria tabelas e dados iniciais no banco Neon via HTTP API
$NEON_HOST   = "ep-silent-water-aevqt4fm.c-2.us-east-2.aws.neon.tech"
$CONN_STRING = "postgresql://neondb_owner:npg_8mPbNBqYZCd3@ep-silent-water-aevqt4fm-pooler.c-2.us-east-2.aws.neon.tech/neondb?sslmode=require"
$NEON_URL    = "https://$NEON_HOST/sql"
$NEON_HEADS  = @{ "Neon-Connection-String" = $CONN_STRING; "Content-Type" = "application/json" }

function Exec-SQL($sql) {
    $bodyObj = @{ query = $sql }
    $body = $bodyObj | ConvertTo-Json -Compress
    try {
        $r = Invoke-RestMethod -Uri $NEON_URL -Method POST -Headers $NEON_HEADS -Body $body -ErrorAction Stop
        return $r
    } catch {
        $errMsg = $_.ErrorDetails.Message
        Write-Host "  ERRO SQL: $errMsg" -ForegroundColor Red
        return $null
    }
}

Write-Host "=== LN Materiais - Inicializando Schema ===" -ForegroundColor Cyan

# Criar tabelas uma a uma
Write-Host "[1] Criando departments..." -ForegroundColor Yellow
Exec-SQL "CREATE TABLE IF NOT EXISTS departments (id SERIAL PRIMARY KEY, name VARCHAR(255) NOT NULL)" | Out-Null

Write-Host "[2] Criando users..." -ForegroundColor Yellow
Exec-SQL "CREATE TABLE IF NOT EXISTS users (id SERIAL PRIMARY KEY, name VARCHAR(255) NOT NULL, email VARCHAR(255) UNIQUE NOT NULL, password VARCHAR(255) NOT NULL, role VARCHAR(50) NOT NULL DEFAULT 'operator', avatar TEXT)" | Out-Null

Write-Host "[3] Criando employees..." -ForegroundColor Yellow
Exec-SQL "CREATE TABLE IF NOT EXISTS employees (id SERIAL PRIMARY KEY, name VARCHAR(255) NOT NULL, role VARCHAR(255) NOT NULL, department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL, department_name VARCHAR(255), status VARCHAR(50) NOT NULL DEFAULT 'active', entry_date VARCHAR(50), badge_id VARCHAR(100) UNIQUE)" | Out-Null

Write-Host "[4] Criando stock..." -ForegroundColor Yellow
Exec-SQL "CREATE TABLE IF NOT EXISTS stock (id SERIAL PRIMARY KEY, name VARCHAR(255) NOT NULL, category VARCHAR(255), quantity INTEGER NOT NULL DEFAULT 0, min_quantity INTEGER NOT NULL DEFAULT 0, unit VARCHAR(50) DEFAULT 'Un', last_update VARCHAR(50))" | Out-Null

Write-Host "[5] Criando movements..." -ForegroundColor Yellow
$movSql = 'CREATE TABLE IF NOT EXISTS movements (id SERIAL PRIMARY KEY, item_id INTEGER REFERENCES stock(id) ON DELETE CASCADE, item_name VARCHAR(255), type VARCHAR(50) NOT NULL, quantity INTEGER NOT NULL, date VARCHAR(50), "user" VARCHAR(255))'
Exec-SQL $movSql | Out-Null

Write-Host "[6] Criando assets..." -ForegroundColor Yellow
Exec-SQL "CREATE TABLE IF NOT EXISTS assets (id SERIAL PRIMARY KEY, code VARCHAR(100), name VARCHAR(255) NOT NULL, category VARCHAR(100), department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL, department_name VARCHAR(255), responsible VARCHAR(255), location VARCHAR(255), status VARCHAR(50) DEFAULT 'active', acquisition_date VARCHAR(50))" | Out-Null

Write-Host "[7] Criando equipments..." -ForegroundColor Yellow
Exec-SQL "CREATE TABLE IF NOT EXISTS equipments (id SERIAL PRIMARY KEY, name VARCHAR(255) NOT NULL, serial_number VARCHAR(255), brand VARCHAR(255), model VARCHAR(255), status VARCHAR(50) DEFAULT 'operational', next_maintenance VARCHAR(50))" | Out-Null

Write-Host "[8] Criando certificates..." -ForegroundColor Yellow
Exec-SQL "CREATE TABLE IF NOT EXISTS certificates (id SERIAL PRIMARY KEY, title VARCHAR(255) NOT NULL, related_id VARCHAR(100), related_name VARCHAR(255), issue_date VARCHAR(50), expiry_date VARCHAR(50), issuer VARCHAR(255))" | Out-Null

Write-Host "[9] Criando ppes..." -ForegroundColor Yellow
Exec-SQL "CREATE TABLE IF NOT EXISTS ppes (id SERIAL PRIMARY KEY, name VARCHAR(255) NOT NULL, ca VARCHAR(100), validity_months INTEGER DEFAULT 12, stock INTEGER DEFAULT 0)" | Out-Null

Write-Host "[10] Criando ppe_deliveries..." -ForegroundColor Yellow
Exec-SQL "CREATE TABLE IF NOT EXISTS ppe_deliveries (id SERIAL PRIMARY KEY, ppe_id INTEGER REFERENCES ppes(id) ON DELETE CASCADE, ppe_name VARCHAR(255), employee_name VARCHAR(255), employee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL, date VARCHAR(50), expiry_date VARCHAR(50), signature TEXT)" | Out-Null

Write-Host "[11] Criando documents..." -ForegroundColor Yellow
Exec-SQL "CREATE TABLE IF NOT EXISTS documents (id SERIAL PRIMARY KEY, employee_id INTEGER REFERENCES employees(id) ON DELETE CASCADE, employee_name VARCHAR(255), type VARCHAR(50) NOT NULL, status VARCHAR(50) NOT NULL DEFAULT 'draft', issue_date VARCHAR(50), signed_date VARCHAR(50), generated_pdf_url TEXT, signed_pdf_url TEXT, payload_json JSONB, contract VARCHAR(255), location_date VARCHAR(255), created_by_user_id INTEGER, created_by_name VARCHAR(255), version INTEGER DEFAULT 1, created_at TIMESTAMP DEFAULT NOW(), updated_at TIMESTAMP DEFAULT NOW())" | Out-Null

Write-Host "[12] Criando document_lines..." -ForegroundColor Yellow
Exec-SQL "CREATE TABLE IF NOT EXISTS document_lines (id SERIAL PRIMARY KEY, document_id INTEGER REFERENCES documents(id) ON DELETE CASCADE, line_number INTEGER, item_type VARCHAR(50), item_id INTEGER, description_snapshot VARCHAR(500), qty INTEGER DEFAULT 1, unit VARCHAR(50), ca VARCHAR(100), manufacturer_model VARCHAR(255), tag_serial VARCHAR(255), badge_id VARCHAR(100), delivery_date VARCHAR(50), signature VARCHAR(255), rubric VARCHAR(255), return_code VARCHAR(10), return_date VARCHAR(50), return_sub BOOLEAN DEFAULT FALSE, warehouse_name VARCHAR(255))" | Out-Null

Write-Host ""
Write-Host "--- Inserindo dados iniciais ---" -ForegroundColor Cyan

# Departamentos base
Exec-SQL "INSERT INTO departments (id, name) VALUES (1,'Producao'),(2,'Logistica'),(3,'TI'),(4,'Engenharia'),(5,'Administrativo') ON CONFLICT (id) DO NOTHING" | Out-Null
Exec-SQL "SELECT setval('departments_id_seq', 5)" | Out-Null

# Usuarios admin e operador
Exec-SQL "INSERT INTO users (id, name, email, password, role) VALUES (1,'Admin Master','admin@lnsistema.com','admin','admin'),(2,'Operador Silva','operador@lnsistema.com','123','operator') ON CONFLICT (email) DO NOTHING" | Out-Null
Exec-SQL "SELECT setval('users_id_seq', 2)" | Out-Null

# Funcionarios iniciais
Exec-SQL "INSERT INTO employees (id, name, role, department_id, department_name, status, entry_date, badge_id) VALUES (1,'Carlos Alberto','Soldador Especialista',1,'Producao','active','2021-01-10','NX-001'),(2,'Ana Maria Ferreira','Operadora de Empilhadeira',2,'Logistica','active','2022-03-15','NX-002'),(3,'Roberto Santos','Tecnico de Manutencao',4,'Engenharia','inactive','2020-11-20','NX-003') ON CONFLICT (badge_id) DO NOTHING" | Out-Null
Exec-SQL "SELECT setval('employees_id_seq', 3)" | Out-Null

# Estoque inicial
Exec-SQL "INSERT INTO stock (id, name, category, quantity, min_quantity, unit, last_update) VALUES (1,'Luva de Vaqueta','EPI',45,10,'Par','2023-10-25'),(2,'Capacete de Protecao','EPI',12,15,'Un','2023-10-24'),(3,'Resma Papel A4','Escritorio',120,50,'Pct','2023-10-20') ON CONFLICT DO NOTHING" | Out-Null
Exec-SQL "SELECT setval('stock_id_seq', 3)" | Out-Null

# Ativos iniciais
Exec-SQL "INSERT INTO assets (id, code, name, category, department_id, department_name, responsible, location, status, acquisition_date) VALUES (1,'PAT-001','Notebook Dell Latitude 3420','TI',3,'TI','Carlos Alberto','Home Office','active','2022-05-15'),(2,'PAT-002','Cadeira Ergonomica Pro','Moveis',5,'Administrativo','Ana Maria Ferreira','Escritorio Central','active','2022-06-20'),(3,'PAT-003','Monitor LG 29p Ultrawide','TI',3,'TI','Carlos Alberto','Home Office','maintenance','2021-09-10') ON CONFLICT DO NOTHING" | Out-Null
Exec-SQL "SELECT setval('assets_id_seq', 3)" | Out-Null

# Equipamentos iniciais
Exec-SQL "INSERT INTO equipments (id, name, serial_number, brand, model, status, next_maintenance) VALUES (1,'Empilhadeira Hidraulica 1.5T','EMP-9988','Toyota','7FGU15','operational','2024-02-10'),(2,'Gerador de Energia Diesel','GER-1020','Stemac','ST200','faulty','2023-11-05'),(3,'CNC Milling Machine','CNC-3301','Romi','D600','operational','2024-01-15') ON CONFLICT DO NOTHING" | Out-Null
Exec-SQL "SELECT setval('equipments_id_seq', 3)" | Out-Null

Write-Host ""
Write-Host "=== Verificando tabelas criadas ===" -ForegroundColor Cyan
$tables = @("departments","users","employees","stock","movements","assets","equipments","certificates","ppes","ppe_deliveries","documents","document_lines")
foreach ($t in $tables) {
    $r = Exec-SQL "SELECT COUNT(*) AS c FROM $t"
    if ($r) {
        Write-Host ("  OK  {0,-20} => {1} registros" -f $t, $r.rows[0].c) -ForegroundColor Green
    } else {
        Write-Host ("  FALHA  $t") -ForegroundColor Red
    }
}
Write-Host ""
Write-Host "Schema inicializado! Agora execute seed-demo.ps1 para os 200+ registros demo." -ForegroundColor Yellow
