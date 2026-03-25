# seed-demo.ps1 - Insere 200+ registros demo via API HTTP do Neon
$NEON_HOST   = "ep-silent-water-aevqt4fm.c-2.us-east-2.aws.neon.tech"
$CONN_STRING = "postgresql://neondb_owner:npg_8mPbNBqYZCd3@ep-silent-water-aevqt4fm-pooler.c-2.us-east-2.aws.neon.tech/neondb?sslmode=require"
$NEON_URL    = "https://$NEON_HOST/sql"
$NEON_HEADS  = @{ "Neon-Connection-String" = $CONN_STRING; "Content-Type" = "application/json" }

function Exec-SQL($sql, $params = $null) {
    $body = if ($params) {
        @{ query = $sql; params = $params } | ConvertTo-Json -Compress
    } else {
        @{ query = $sql } | ConvertTo-Json -Compress
    }
    try {
        $r = Invoke-RestMethod -Uri $NEON_URL -Method POST -Headers $NEON_HEADS -Body $body -ErrorAction Stop
        return $r
    } catch {
        $errMsg = $_.ErrorDetails.Message
        if ($errMsg -notmatch "duplicate") {
            Write-Host "  ⚠️  SQL warn: $errMsg" -ForegroundColor Yellow
        }
        return $null
    }
}

Write-Host "╔══════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║   LN Materiais - Seed de Demonstração    ║" -ForegroundColor Cyan
Write-Host "╚══════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# ── helpers de data ────────────────────────────────────────────────────────────
$hoje = Get-Date
function DaysAgo($n) { (($hoje).AddDays(-$n)).ToString("yyyy-MM-dd") }
function DaysAhead($n) { (($hoje).AddDays($n)).ToString("yyyy-MM-dd") }

# ── 1. DEPARTAMENTOS ──────────────────────────────────────────────────────────
Write-Host "📂 [1/9] Departamentos..." -ForegroundColor Green
$depts = @(
    @(6,"Manutenção"), @(7,"Qualidade"), @(8,"Segurança do Trabalho"),
    @(9,"Expedição"), @(10,"Compras")
)
foreach ($d in $depts) {
    Exec-SQL "INSERT INTO departments (id, name) VALUES ($($d[0]), '$($d[1])') ON CONFLICT (id) DO NOTHING" | Out-Null
}
Exec-SQL "SELECT setval('departments_id_seq', 10)" | Out-Null
$r = Exec-SQL "SELECT COUNT(*) AS c FROM departments"
Write-Host ("   OK: " + $r.rows[0].c + " departamentos no banco")

# ── 2. FUNCIONÁRIOS ───────────────────────────────────────────────────────────
Write-Host "👷 [2/9] Funcionários..." -ForegroundColor Green
$employees = @(
    @("Marcos Vinícius Oliveira",   "Operador de Máquina CNC",          1, "Produção",             "active",   "2019-03-01", "NX-004"),
    @("Fernanda Lima Costa",        "Auxiliar Administrativa",           5, "Administrativo",       "active",   "2020-07-12", "NX-005"),
    @("Paulo Henrique Souza",       "Eletricista Industrial",            6, "Manutenção",           "active",   "2018-11-05", "NX-006"),
    @("Juliana Pereira Martins",    "Técnica de Qualidade",              7, "Qualidade",            "active",   "2021-04-20", "NX-007"),
    @("Ricardo Almeida Nunes",      "Auxiliar de Expedição",             9, "Expedição",            "active",   "2022-01-10", "NX-008"),
    @("Tatiana Borges Freitas",     "Técnica de Segurança do Trabalho",  8, "Segurança do Trabalho","active",   "2020-09-03", "NX-009"),
    @("Gabriel Rocha Mendes",       "Mecânico Industrial",               6, "Manutenção",           "active",   "2017-06-15", "NX-010"),
    @("Andressa Moura Pinto",       "Programadora CNC",                  1, "Produção",             "active",   "2021-08-01", "NX-011"),
    @("Felipe Cardoso Torres",      "Analista de Compras",              10, "Compras",              "active",   "2022-02-14", "NX-012"),
    @("Luciana Araujo Campos",      "Inspetora de Qualidade",            7, "Qualidade",            "active",   "2019-10-22", "NX-013"),
    @("Bruno Ferreira Dias",        "Soldador MIG/MAG",                  1, "Produção",             "active",   "2020-05-11", "NX-014"),
    @("Camila Santos Pereira",      "Recepcionista",                     5, "Administrativo",       "active",   "2023-01-03", "NX-015"),
    @("Eduardo Gomes Lima",         "Motorista de Empilhadeira",          2, "Logística",           "active",   "2021-07-19", "NX-016"),
    @("Patricia Vieira Nascimento", "Analista de TI",                    3, "TI",                   "active",   "2022-04-25", "NX-017"),
    @("Rodrigo Barbosa Costa",      "Torneiro Mecânico",                  1, "Produção",            "active",   "2018-02-08", "NX-018"),
    @("Simone Castro Rodrigues",    "Compradora Senior",                10, "Compras",              "active",   "2020-11-30", "NX-019"),
    @("Thiago Lopes Cavalcanti",    "Tecnico de Manutencao Sr",          6, "Manutenção",           "active",   "2016-09-12", "NX-020"),
    @("Isabela Ramos Figueiredo",   "Desenhista Industrial",             4, "Engenharia",           "active",   "2022-06-06", "NX-021"),
    @("Alexandre Cruz Batista",     "Caldeireiro",                       1, "Produção",             "active",   "2019-12-01", "NX-022"),
    @("Vanessa Teixeira Melo",      "Assistente de RH",                  5, "Administrativo",       "active",   "2021-09-14", "NX-023"),
    @("Diego Monteiro Correia",     "Auxiliar de Manutenção",            6, "Manutenção",           "active",   "2023-02-20", "NX-024"),
    @("Larissa Pires Fonseca",      "Tecnica em Seguranca Jr",           8, "Segurança do Trabalho","active",   "2022-08-08", "NX-025"),
    @("Rogerio Cunha Andrade",      "Eletricista Predial",               4, "Engenharia",           "inactive", "2017-04-04", "NX-026"),
    @("Aline Moreira Queiroz",      "Conferente de Estoque",             2, "Logística",            "active",   "2021-11-22", "NX-027"),
    @("Samuel Oliveira Leite",      "Ferramenteiro",                     1, "Produção",             "active",   "2020-03-17", "NX-028"),
    @("Priscila Nunes Carvalho",    "Analista de Processos",             7, "Qualidade",            "active",   "2022-05-10", "NX-029"),
    @("Mateus Alves Ribeiro",       "Auxiliar de Logistica",             2, "Logística",            "active",   "2023-03-01", "NX-030"),
    @("Bianca Duarte Sousa",        "Engenheira de Producao",            4, "Engenharia",           "active",   "2021-01-25", "NX-031"),
    @("Leonardo Moraes Guimaraes",  "Supervisor de Manutenção",          6, "Manutenção",           "active",   "2015-07-07", "NX-032"),
    @("Cristina Ferreira Silva",    "Auxiliar de Escritorio",            5, "Administrativo",       "active",   "2022-10-03", "NX-033"),
    @("Vitor Santos Macedo",        "Programador de Sistemas",           3, "TI",                   "active",   "2023-01-16", "NX-034"),
    @("Marina Coelho Azevedo",      "Analista de Logistica",             2, "Logística",            "active",   "2020-08-28", "NX-035"),
    @("Henrique Castro Lima",       "Fresador CNC",                      1, "Produção",             "inactive", "2019-06-11", "NX-036"),
    @("Renata Prado Santana",       "Engenheira de Qualidade",           7, "Qualidade",            "active",   "2021-03-09", "NX-037"),
    @("Jonas Barbosa Freitas",      "Auxiliar de Producao",              1, "Produção",             "active",   "2023-04-04", "NX-038"),
    @("Elaine Rocha Goncalves",     "Supervisora Administrativa",        5, "Administrativo",       "active",   "2018-01-15", "NX-039"),
    @("Caio Medeiros Pinheiro",     "Tecnico em Automacao",              4, "Engenharia",           "active",   "2022-07-18", "NX-040")
)
$empInserted = 0
foreach ($e in $employees) {
    $r = Exec-SQL "INSERT INTO employees (name, role, department_id, department_name, status, entry_date, badge_id) VALUES ('$($e[0])','$($e[1])',$($e[2]),'$($e[3])','$($e[4])','$($e[5])','$($e[6])') ON CONFLICT (badge_id) DO NOTHING"
    if ($r -and $r.rowCount -gt 0) { $empInserted++ }
}
$r = Exec-SQL "SELECT COUNT(*) AS c FROM employees"
Write-Host ("   OK: " + $empInserted + " novos / " + $r.rows[0].c + " total no banco")

# ── 3. ESTOQUE ────────────────────────────────────────────────────────────────
Write-Host "📦 [3/9] Itens de estoque..." -ForegroundColor Green
$stockItems = @(
    @("Luva de Malha de Aco",              "EPI",          30,  5, "Par",  (DaysAgo 2)),
    @("Oculos de Seguranca Ampla Visao",    "EPI",          80, 20, "Un",   (DaysAgo 1)),
    @("Mascara PFF2 Respiratoria",          "EPI",         200, 50, "Un",   (DaysAgo 3)),
    @("Cinto Seguranca Tipo Paraquedista",  "EPI",          10,  3, "Un",   (DaysAgo 5)),
    @("Protetor Facial de Solda",           "EPI",          25,  8, "Un",   (DaysAgo 4)),
    @("Avental de Raspa de Couro",          "EPI",          18,  5, "Un",   (DaysAgo 6)),
    @("Perneira de Couro",                  "EPI",          15,  4, "Par",  (DaysAgo 7)),
    @("Capacete de Toque Aba Larga",        "EPI",          40, 10, "Un",   (DaysAgo 2)),
    @("Parafuso M8x30mm Galvanizado",       "Fixadores",   500,100, "Un",   (DaysAgo 10)),
    @("Parafuso M10x50mm Galvanizado",      "Fixadores",   350, 80, "Un",   (DaysAgo 10)),
    @("Porca Sextavada M8",                 "Fixadores",   600,150, "Un",   (DaysAgo 8)),
    @("Arruela Lisa M10",                   "Fixadores",   800,200, "Un",   (DaysAgo 9)),
    @("Oleo Lubrificante ISO 46",           "Lubrificantes",80, 20, "Lt",   (DaysAgo 3)),
    @("Graxa de Litio 500g",                "Lubrificantes",60, 15, "Tb",   (DaysAgo 5)),
    @("Oleo de Corte Soluvel",              "Lubrificantes",40, 10, "Lt",   (DaysAgo 4)),
    @("Eletrodo de Solda 6013 2.5mm",       "Soldagem",   100, 20, "Kg",   (DaysAgo 6)),
    @("Disco de Desbaste 7pol Grao 24",     "Abrasivos",  120, 30, "Un",   (DaysAgo 2)),
    @("Disco de Corte 7pol 1.6mm",          "Abrasivos",  150, 40, "Un",   (DaysAgo 3)),
    @("Lixa em Rolo G80",                   "Abrasivos",   25, 10, "Rolo", (DaysAgo 7)),
    @("Fita Crepe 48mm",                    "Escritorio",  50, 10, "Rl",   (DaysAgo 1)),
    @("Caneta BIC Azul cx50",               "Escritorio",   8,  2, "Cx",   (DaysAgo 8)),
    @("Bobina Filme Stretch",               "Embalagem",   30,  5, "Rl",   (DaysAgo 4)),
    @("Caixa Papelao 50x30x30",             "Embalagem",  200, 50, "Un",   (DaysAgo 5)),
    @("Broca Aco Rapido 10mm",              "Ferramentas", 20,  5, "Un",   (DaysAgo 9)),
    @("Broca Metal Duro 8mm",               "Ferramentas", 15,  3, "Un",   (DaysAgo 11)),
    @("Pincel Pintura 2pol",                "Pintura",     30,  8, "Un",   (DaysAgo 6)),
    @("Tinta Esmalte Cinza 3.6L",           "Pintura",     12,  3, "Gl",   (DaysAgo 7))
)
$stkInserted = 0
foreach ($s in $stockItems) {
    $r = Exec-SQL "INSERT INTO stock (name, category, quantity, min_quantity, unit, last_update) VALUES ('$($s[0])','$($s[1])',$($s[2]),$($s[3]),'$($s[4])','$($s[5])') RETURNING id"
    if ($r -and $r.rowCount -gt 0) { $stkInserted++ }
}
$r = Exec-SQL "SELECT COUNT(*) AS c FROM stock"
Write-Host ("   OK: " + $stkInserted + " novos / " + $r.rows[0].c + " total no banco")

# ── 4. MOVIMENTAÇÕES ──────────────────────────────────────────────────────────
Write-Host "🔄 [4/9] Movimentações de estoque..." -ForegroundColor Green
$allStock = (Exec-SQL "SELECT id, name FROM stock ORDER BY id").rows
$movUsers = @("Admin Master","Operador Silva","Fernanda Lima Costa","Ricardo Almeida Nunes","Aline Moreira Queiroz")
$movTypes = @("entrada","saida","saida","entrada","saida")
$movInserted = 0
for ($i = 0; $i -lt 50; $i++) {
    $item = $allStock[$i % $allStock.Count]
    $type = $movTypes[$i % 5]
    $qty  = ($i % 10) + 1
    $usr  = $movUsers[$i % $movUsers.Count]
    $date = DaysAgo ([math]::Floor($i * 1.5) + 1)
    $sql = "INSERT INTO movements (item_id, item_name, type, quantity, date, " + '"user"' + ") VALUES ($($item.id),'$($item.name)','$type',$qty,'$date','$usr')"
    $r = Exec-SQL $sql
    if ($r) { $movInserted++ }
}
$r = Exec-SQL "SELECT COUNT(*) AS c FROM movements"
Write-Host ("   OK: " + $movInserted + " novos / " + $r.rows[0].c + " total no banco")

# ── 5. ATIVOS PATRIMONIAIS ────────────────────────────────────────────────────
Write-Host "🏭 [5/9] Ativos patrimoniais..." -ForegroundColor Green
$assets = @(
    @("PAT-004","Mesa de Escritorio Corporativa",  "Moveis",        5,"Administrativo",       "Fernanda Lima Costa",   "Sala 02",             "active",    "2021-03-15"),
    @("PAT-005","Armario de Aco 2 Portas",          "Moveis",        3,"TI",                   "Patricia Vieira",       "TI - Sala Serv.",     "active",    "2020-01-10"),
    @("PAT-006","Servidor Dell PowerEdge T440",     "TI",            3,"TI",                   "Patricia Vieira",       "Rack TI",             "active",    "2021-11-20"),
    @("PAT-007","Switch Gerenciavel 24P",            "TI",            3,"TI",                   "Vitor Santos",          "Rack TI",             "active",    "2022-02-14"),
    @("PAT-008","Impressora Multifuncional HP",     "TI",            5,"Administrativo",       "Elaine Rocha",          "Recepcao",            "active",    "2023-01-05"),
    @("PAT-009","Torno Mecanico Universal 1000mm",  "Maquinas",      1,"Producao",             "Rodrigo Barbosa",       "Setor Usinagem",      "active",    "2015-05-20"),
    @("PAT-010","Fresadora Universal Vertical",      "Maquinas",      1,"Producao",             "Marcos Vinicius",       "Setor Usinagem",      "active",    "2016-08-12"),
    @("PAT-011","Furadeira Radial de Coluna",        "Maquinas",      1,"Producao",             "Samuel Oliveira",       "Setor Tool",          "active",    "2017-03-07"),
    @("PAT-012","Guilhotina Hidraulica 3000mm",      "Maquinas",      1,"Producao",             "Alexandre Cruz",        "Corte e Dobra",       "active",    "2018-09-25"),
    @("PAT-013","Dobradeira CNC 160T",               "Maquinas",      1,"Producao",             "Bruno Ferreira",        "Corte e Dobra",       "maintenance","2019-04-14"),
    @("PAT-014","Compressor de Ar 100L 2Hp",         "Maquinas",      6,"Manutencao",           "Gabriel Rocha",         "Galpao Manut.",       "active",    "2020-06-01"),
    @("PAT-015","Solda Inversora MIG 350A Fronius",  "Soldagem",      1,"Producao",             "Bruno Ferreira",        "Setor Soldagem",      "active",    "2022-03-22"),
    @("PAT-016","Solda Inversora TIG 200A",           "Soldagem",      1,"Producao",             "Carlos Alberto",        "Setor Soldagem",      "active",    "2021-10-10"),
    @("PAT-017","Talha Eletrica 2T Corrente",         "Icamento",      1,"Producao",             "Leonardo Moraes",       "Setor Pesado",        "active",    "2019-12-05"),
    @("PAT-018","Veiculo Furgao VW Delivery",         "Veiculos",      2,"Logistica",            "Eduardo Gomes",         "Patio Externo",       "active",    "2023-06-01"),
    @("PAT-019","Pallet Truck Eletrica 1.5T",         "Logistica",     2,"Logistica",            "Ana Maria Ferreira",    "Armazem",             "active",    "2022-07-18"),
    @("PAT-020","Balanca Digital 300Kg",              "Instrumentos",  9,"Expedicao",            "Ricardo Almeida",       "Expedicao",           "active",    "2021-08-30"),
    @("PAT-021","Paquimetro Digital 150mm Mitutoyo", "Instrumentos",  7,"Qualidade",            "Juliana Pereira",       "Lab. QA",             "active",    "2020-05-12"),
    @("PAT-022","Micrometro Externo 0-25mm",          "Instrumentos",  7,"Qualidade",            "Luciana Araujo",        "Lab. QA",             "active",    "2020-05-12"),
    @("PAT-023","Camera IP Seguranca 4MP",            "Seguranca",     8,"Seguranca do Trabalho","Tatiana Borges",        "Portaria",            "active",    "2023-02-01"),
    @("PAT-024","Bebedouro Industrial 200L",           "Infraestrutura",5,"Administrativo",       "Camila Santos",         "Refeitorio",          "active",    "2021-11-11"),
    @("PAT-025","Ar Condicionado Split 18000 BTU",    "Infraestrutura",5,"Administrativo",       "Elaine Rocha",          "Sala de Reunioes",    "active",    "2022-04-20")
)
$astInserted = 0
foreach ($a in $assets) {
    $r = Exec-SQL "INSERT INTO assets (code, name, category, department_id, department_name, responsible, location, status, acquisition_date) VALUES ('$($a[0])','$($a[1])','$($a[2])',$($a[3]),'$($a[4])','$($a[5])','$($a[6])','$($a[7])','$($a[8])') ON CONFLICT DO NOTHING"
    if ($r -and $r.rowCount -gt 0) { $astInserted++ }
}
$r = Exec-SQL "SELECT COUNT(*) AS c FROM assets"
Write-Host ("   OK: " + $astInserted + " novos / " + $r.rows[0].c + " total no banco")

# ── 6. EQUIPAMENTOS ───────────────────────────────────────────────────────────
Write-Host "⚙️  [6/9] Equipamentos..." -ForegroundColor Green
$equipments = @(
    @("Compressor Atlas Copco GA15",   "GA15-2021-001",  "Atlas Copco",  "GA15 VSD",          "operational", (DaysAhead 90)),
    @("Torno CNC Romi GL 170",          "ROMI-GL170-007", "Romi",         "GL 170",            "operational", (DaysAhead 120)),
    @("Centro de Usinagem Mazak H400",  "MAZAK-H400-002", "Mazak",        "Horizontal 400",    "operational", (DaysAhead 60)),
    @("Retificadora Plana Studer S450", "STUD-0450-003",  "Studer",       "S-450",             "operational", (DaysAhead 180)),
    @("Serra de Fita Colfio 260M",      "COLF-260-001",   "Colfio",       "260M",              "operational", (DaysAhead 45)),
    @("Prensa Excentrica 60T Nidec",    "NIDEC-60T-004",  "Nidec Schuler","SPME 60",           "in_repair",   (DaysAhead 30)),
    @("Injetora de Plastico 250T",      "HAIT-250-002",   "Haitian",      "MA2500/1070",       "faulty",      (DaysAgo 10)),
    @("Robo de Solda Fanuc ARC Mate",   "FANUC-AM-001",   "Fanuc",        "ARC Mate 100iD",    "operational", (DaysAhead 150)),
    @("Jato de Granalha Wheelabrator",  "WHEL-600-001",   "Wheelabrator", "TUMBLAST 600",      "operational", (DaysAhead 75)),
    @("Mandriladora Horizontal TOS",    "TOS-WH10-001",   "TOS Varnsdorf","WH 10 CNC",         "operational", (DaysAhead 200)),
    @("Geradora de Energia 250KVA",     "STEM-250-001",    "Stemac",       "ST250",             "operational", (DaysAhead 60)),
    @("Lavadora de Pecas Industrial",   "PERO-200-001",   "Pero",         "200L",              "operational", (DaysAhead 365))
)
$eqInserted = 0
foreach ($e in $equipments) {
    $r = Exec-SQL "INSERT INTO equipments (name, serial_number, brand, model, status, next_maintenance) VALUES ('$($e[0])','$($e[1])','$($e[2])','$($e[3])','$($e[4])','$($e[5])') ON CONFLICT DO NOTHING"
    if ($r -and $r.rowCount -gt 0) { $eqInserted++ }
}
$r = Exec-SQL "SELECT COUNT(*) AS c FROM equipments"
Write-Host ("   OK: " + $eqInserted + " novos / " + $r.rows[0].c + " total no banco")

# ── 7. CERTIFICADOS ───────────────────────────────────────────────────────────
Write-Host "📜 [7/9] Certificados..." -ForegroundColor Green
$allEmps  = (Exec-SQL "SELECT id, name FROM employees ORDER BY id LIMIT 20").rows
$allEquip = (Exec-SQL "SELECT id, name FROM equipments ORDER BY id").rows

function EmpId($i)  { if ($allEmps.Count -gt $i)  { $allEmps[$i].id  } else { "NULL" } }
function EmpNm($i)  { if ($allEmps.Count -gt $i)  { $allEmps[$i].name } else { "Funcionario" } }
function EquId($i)  { if ($allEquip.Count -gt $i) { $allEquip[$i].id } else { "NULL" } }
function EquNm($i)  { if ($allEquip.Count -gt $i) { $allEquip[$i].name } else { "Equipamento" } }

$certs = @(
    @("Treinamento NR-10 (Eletrica)",           (EmpId 2),  (EmpNm 2),            (DaysAgo 120),(DaysAhead 245),"TreinSeg Consultoria"),
    @("Treinamento NR-12 (Maquinas)",            (EmpId 5),  (EmpNm 5),            (DaysAgo 90), (DaysAhead 275),"SafeWork Treinamentos"),
    @("Treinamento NR-33 (Espacos Confinados)",  (EmpId 6),  (EmpNm 6),            (DaysAgo 60), (DaysAhead 305),"SegurSafe Ltda"),
    @("Treinamento NR-35 (Trabalho em Altura)",  (EmpId 7),  (EmpNm 7),            (DaysAgo 30), (DaysAhead 335),"SegurSafe Ltda"),
    @("Treinamento NR-18 (Construcao Civil)",    (EmpId 8),  (EmpNm 8),            (DaysAgo 45), (DaysAhead 320),"BuildSafe Training"),
    @("Treinamento CIPA",                        (EmpId 9),  (EmpNm 9),            (DaysAgo 180),(DaysAhead 185),"RH Interno"),
    @("Habilitacao MOPP Motorista",              (EmpId 4),  (EmpNm 4),            (DaysAgo 365),(DaysAhead 365),"Detran-SP"),
    @("Certificado Operador Empilhadeira",       (EmpId 12), (EmpNm 12),           (DaysAgo 200),(DaysAhead 165),"Linde Training"),
    @("Certificado Operador Pontes Rolantes",    (EmpId 6),  (EmpNm 6),            (DaysAgo 150),(DaysAhead 215),"ABM Treinamentos"),
    @("Laudo Vibracao Torno CNC",               (EquId 1),  (EquNm 1),            (DaysAgo 80), (DaysAhead 285),"Inspecta Laudos Tecnicos"),
    @("Certificado Calibracao Paquimetro",      "NULL",     "Paquimetro Mitutoyo",(DaysAgo 45), (DaysAhead 320),"Inmetro RBC Lab"),
    @("Certificado Calibracao Micrometro",      "NULL",     "Micrometro 0-25mm",  (DaysAgo 45), (DaysAhead 320),"Inmetro RBC Lab"),
    @("Laudo NR-12 Prensa 60T",                 (EquId 5),  (EquNm 5),            (DaysAgo 10), (DaysAhead 355),"EngSafe Inspecoes"),
    @("Laudo AVCB Corpo de Bombeiros",          "NULL",     "Planta Industrial",  (DaysAgo 300),(DaysAhead 65), "Corpo de Bombeiros SP"),
    @("PCMSO Controle Medico Saude",            "NULL",     "Empresa",            (DaysAgo 90), (DaysAhead 275),"MedOcup Saude do Trabalho"),
    @("PPRA Prevencao Riscos Ambientais",       "NULL",     "Empresa",            (DaysAgo 90), (DaysAhead 275),"Consultoria HSE"),
    @("Alvara de Funcionamento Municipal",      "NULL",     "Empresa",            (DaysAgo 60), (DaysAhead 305),"Prefeitura Municipal"),
    @("ISO 9001:2015 Certificado SGQ",          "NULL",     "Empresa",            (DaysAgo 120),(DaysAhead 245),"Bureau Veritas"),
    @("Treinamento Primeiros Socorros",         (EmpId 5),  (EmpNm 5),            (DaysAgo 200),(DaysAhead 165),"Cruz Vermelha Brasileira"),
    @("Certificado Brigada de Incendio",        (EmpId 10), (EmpNm 10),           (DaysAgo 110),(DaysAhead 255),"SegurSafe Ltda")
)
$certInserted = 0
foreach ($c in $certs) {
    $relId = if ($c[1] -eq "NULL") { "NULL" } else { "'" + $c[1] + "'" }
    $certSql = "INSERT INTO certificates (title, related_id, related_name, issue_date, expiry_date, issuer) VALUES ('" + $c[0] + "'," + $relId + ",'" + $c[2] + "','" + $c[3] + "','" + $c[4] + "','" + $c[5] + "')"
    $r = Exec-SQL $certSql
    if ($r -and $r.rowCount -gt 0) { $certInserted++ }
}
$r = Exec-SQL "SELECT COUNT(*) AS c FROM certificates"
Write-Host ("   OK: " + $certInserted + " novos / " + $r.rows[0].c + " total no banco")

# ── 8. EPIs ───────────────────────────────────────────────────────────────────
Write-Host "🦺 [8/9] EPIs cadastrados..." -ForegroundColor Green
$ppes = @(
    @("Luva de Vaqueta Raspa",           "CA-44985", 12,  80),
    @("Botina de Seguranca Bico de Aco", "CA-40390", 18,  40),
    @("Capacete Classe B ABA Larga",     "CA-31469", 24,  55),
    @("Avental de Raspa Completo",       "CA-39340", 18,  20),
    @("Mascara Solda Automatica",        "CA-36940", 36,  10),
    @("Fone de Ouvido Tipo Concha",      "CA-10356", 12,  35),
    @("Creme Protetor Solar FPS50",      "CA-19997",  3, 100)
)
$ppeInserted = 0
foreach ($p in $ppes) {
    $r = Exec-SQL "INSERT INTO ppes (name, ca, validity_months, stock) VALUES ('$($p[0])','$($p[1])',$($p[2]),$($p[3]))"
    if ($r -and $r.rowCount -gt 0) { $ppeInserted++ }
}
$r = Exec-SQL "SELECT COUNT(*) AS c FROM ppes"
Write-Host ("   OK: " + $ppeInserted + " novos / " + $r.rows[0].c + " total no banco")

# ── 9. ENTREGAS DE EPI ────────────────────────────────────────────────────────
Write-Host "📋 [9/9] Entregas de EPI..." -ForegroundColor Green
$allPpes = (Exec-SQL "SELECT id, name, validity_months FROM ppes ORDER BY id").rows
$allEmpsDelivery = (Exec-SQL "SELECT id, name FROM employees WHERE status='active' ORDER BY id LIMIT 25").rows
$delivInserted = 0
for ($i = 0; $i -lt 30; $i++) {
    $ppe  = $allPpes[$i % $allPpes.Count]
    $emp  = $allEmpsDelivery[$i % $allEmpsDelivery.Count]
    $daysBack = $i * 4 + 5
    $date     = DaysAgo $daysBack
    $months   = if ($ppe.validity_months) { [int]$ppe.validity_months } else { 12 }
    $expiry   = DaysAhead ($months * 30 - $daysBack)
    $r = Exec-SQL "INSERT INTO ppe_deliveries (ppe_id, ppe_name, employee_name, employee_id, date, expiry_date) VALUES ($($ppe.id),'$($ppe.name)','$($emp.name)',$($emp.id),'$date','$expiry')"
    if ($r -and $r.rowCount -gt 0) { $delivInserted++ }
}
$r = Exec-SQL "SELECT COUNT(*) AS c FROM ppe_deliveries"
Write-Host ("   OK: " + $delivInserted + " novos / " + $r.rows[0].c + " total no banco")

# ── RESUMO FINAL ──────────────────────────────────────────────────────────────
Write-Host ""
Write-Host "╔══════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║       SEED CONCLUÍDO COM SUCESSO!        ║" -ForegroundColor Cyan
Write-Host "╠══════════════════════════════════════════╣" -ForegroundColor Cyan
$tables = @(
    @("Departamentos",  "departments"),
    @("Funcionários",   "employees"),
    @("Estoque",        "stock"),
    @("Movimentações",  "movements"),
    @("Ativos (PAT)",   "assets"),
    @("Equipamentos",   "equipments"),
    @("Certificados",   "certificates"),
    @("EPIs",           "ppes"),
    @("Entregas EPI",   "ppe_deliveries")
)
$total = 0
foreach ($t in $tables) {
    $c = (Exec-SQL "SELECT COUNT(*) AS c FROM $($t[1])").rows[0].c
    $total += [int]$c
    Write-Host ("║  {0,-22} {1,5} registros    ║" -f $t[0], $c) -ForegroundColor White
}
Write-Host "╠══════════════════════════════════════════╣" -ForegroundColor Cyan
Write-Host ("║  {0,-22} {1,5} registros    ║" -f "TOTAL GERAL", $total) -ForegroundColor Yellow
Write-Host "╚══════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""
Write-Host "   Acesse: https://ferramentaria-plataforma-neon-verce.vercel.app" -ForegroundColor Green
Write-Host "   Login:  admin@lnsistema.com  |  Senha: admin" -ForegroundColor Green
Write-Host ""
