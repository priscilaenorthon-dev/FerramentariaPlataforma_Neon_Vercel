// Script de seed para demonstração - 200+ registros realistas
import pg from 'pg';

const connStr = process.env.DATABASE_URL_POOLER || 
  'postgresql://neondb_owner:npg_8mPbNBqYZCd3@ep-silent-water-aevqt4fm-pooler.c-2.us-east-2.aws.neon.tech/neondb?channel_binding=require&sslmode=require';

const pool = new pg.Pool({ connectionString: connStr, ssl: { rejectUnauthorized: false } });

const hoje = new Date();
const dataFmt = (d) => d.toISOString().split('T')[0];
const diasAtras = (n) => dataFmt(new Date(hoje.getTime() - n * 864e5));
const diasFrente = (n) => dataFmt(new Date(hoje.getTime() + n * 864e5));

async function run() {
  const client = await pool.connect();
  try {
    console.log('✅ Conectado ao banco Neon com sucesso!\n');

    // ── 1. DEPARTAMENTOS (+ 5 novos, total 10) ─────────────────────────────
    console.log('📂 Inserindo departamentos...');
    await client.query(`
      INSERT INTO departments (id, name) VALUES
        (6,  'Manutenção'),
        (7,  'Qualidade'),
        (8,  'Segurança do Trabalho'),
        (9,  'Expedição'),
        (10, 'Compras')
      ON CONFLICT (id) DO NOTHING;
      SELECT setval('departments_id_seq', 10);
    `);
    console.log('  → 5 departamentos inseridos');

    // ── 2. FUNCIONÁRIOS (37 novos, total 40) ──────────────────────────────
    console.log('\n👷 Inserindo funcionários...');
    const employees = [
      ['Marcos Vinícius Oliveira',   'Operador de Máquina CNC',      1, 'Produção',            'active',   '2019-03-01', 'NX-004'],
      ['Fernanda Lima Costa',        'Auxiliar Administrativa',       5, 'Administrativo',      'active',   '2020-07-12', 'NX-005'],
      ['Paulo Henrique Souza',       'Eletricista Industrial',        6, 'Manutenção',          'active',   '2018-11-05', 'NX-006'],
      ['Juliana Pereira Martins',    'Técnica de Qualidade',         7, 'Qualidade',            'active',   '2021-04-20', 'NX-007'],
      ['Ricardo Almeida Nunes',      'Auxiliar de Expedição',        9, 'Expedição',            'active',   '2022-01-10', 'NX-008'],
      ['Tatiana Borges Freitas',     'Técnica de Segurança',        8, 'Segurança do Trabalho', 'active',  '2020-09-03', 'NX-009'],
      ['Gabriel Rocha Mendes',       'Mecânico Industrial',          6, 'Manutenção',          'active',   '2017-06-15', 'NX-010'],
      ['Andressa Moura Pinto',       'Programadora CNC',             1, 'Produção',            'active',   '2021-08-01', 'NX-011'],
      ['Felipe Cardoso Torres',      'Analista de Compras',         10, 'Compras',              'active',  '2022-02-14', 'NX-012'],
      ['Luciana Araújo Campos',      'Inspetor de Qualidade',        7, 'Qualidade',            'active',   '2019-10-22', 'NX-013'],
      ['Bruno Ferreira Dias',        'Soldador MIG/MAG',             1, 'Produção',            'active',   '2020-05-11', 'NX-014'],
      ['Camila Santos Pereira',      'Recepcionista',                5, 'Administrativo',      'active',   '2023-01-03', 'NX-015'],
      ['Eduardo Gomes Lima',         'Motorista de Empilhadeira',    2, 'Logística',           'active',   '2021-07-19', 'NX-016'],
      ['Patricia Vieira Nascimento', 'Analista de TI',               3, 'TI',                  'active',   '2022-04-25', 'NX-017'],
      ['Rodrigo Barbosa Costa',      'Torneiro Mecânico',            1, 'Produção',            'active',   '2018-02-08', 'NX-018'],
      ['Simone Castro Rodrigues',    'Compradora',                  10, 'Compras',              'active',  '2020-11-30', 'NX-019'],
      ['Thiago Lopes Cavalcanti',    'Técnico de Manutenção Sr',     6, 'Manutenção',          'active',   '2016-09-12', 'NX-020'],
      ['Isabela Ramos Figueiredo',   'Desenhista Industrial',        4, 'Engenharia',          'active',   '2022-06-06', 'NX-021'],
      ['Alexandre Cruz Batista',     'Caldeireiro',                  1, 'Produção',            'active',   '2019-12-01', 'NX-022'],
      ['Vanessa Teixeira Melo',      'Assistente de RH',             5, 'Administrativo',      'active',   '2021-09-14', 'NX-023'],
      ['Diego Monteiro Correia',     'Auxiliar de Manutenção',       6, 'Manutenção',          'active',   '2023-02-20', 'NX-024'],
      ['Larissa Pires Fonseca',      'Técnica em Segurança Jr',      8, 'Segurança do Trabalho','active',  '2022-08-08', 'NX-025'],
      ['Rogério Cunha Andrade',      'Eletricista Predial',          4, 'Engenharia',          'inactive', '2017-04-04', 'NX-026'],
      ['Aline Moreira Queiroz',      'Conferente de Estoque',        2, 'Logística',           'active',   '2021-11-22', 'NX-027'],
      ['Samuel Oliveira Leite',      'Ferramenteiro',                1, 'Produção',            'active',   '2020-03-17', 'NX-028'],
      ['Priscila Nunes Carvalho',    'Analista de Processos',        7, 'Qualidade',           'active',   '2022-05-10', 'NX-029'],
      ['Mateus Alves Ribeiro',       'Auxiliar de Logística',        2, 'Logística',           'active',   '2023-03-01', 'NX-030'],
      ['Bianca Duarte Sousa',        'Engenheira de Produção',       4, 'Engenharia',          'active',   '2021-01-25', 'NX-031'],
      ['Leonardo Moraes Guimarães',  'Supervisor de Manutenção',     6, 'Manutenção',          'active',   '2015-07-07', 'NX-032'],
      ['Cristina Ferreira Silva',    'Auxiliar de Escritório',       5, 'Administrativo',      'active',   '2022-10-03', 'NX-033'],
      ['Vitor Santos Macedo',        'Programador de Sistemas',      3, 'TI',                  'active',   '2023-01-16', 'NX-034'],
      ['Marina Coelho Azevedo',      'Analista de Logística',        2, 'Logística',           'active',   '2020-08-28', 'NX-035'],
      ['Henrique Castro Lima',       'Fresador CNC',                 1, 'Produção',            'inactive', '2019-06-11', 'NX-036'],
      ['Renata Prado Santana',       'Engenheira de Qualidade',      7, 'Qualidade',           'active',   '2021-03-09', 'NX-037'],
      ['Jonas Barbosa Freitas',      'Auxiliar de Produção',         1, 'Produção',            'active',   '2023-04-04', 'NX-038'],
      ['Elaine Rocha Gonçalves',     'Supervisora Administrativa',   5, 'Administrativo',      'active',   '2018-01-15', 'NX-039'],
      ['Caio Medeiros Pinheiro',     'Técnico em Automação',         4, 'Engenharia',          'active',   '2022-07-18', 'NX-040'],
    ];
    for (const [name, role, deptId, deptName, status, entryDate, badgeId] of employees) {
      await client.query(
        `INSERT INTO employees (name, role, department_id, department_name, status, entry_date, badge_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (badge_id) DO NOTHING`,
        [name, role, deptId, deptName, status, entryDate, badgeId]
      );
    }
    const { rows: empRows } = await client.query('SELECT id FROM employees ORDER BY id');
    const empIds = empRows.map(r => r.id);
    console.log(`  → ${employees.length} funcionários inseridos (total: ${empIds.length})`);

    // ── 3. ESTOQUE (27 novos, total 30) ───────────────────────────────────
    console.log('\n📦 Inserindo itens de estoque...');
    const stockItems = [
      ['Luva de Malha de Aço',          'EPI',         30,  5,  'Par',  diasAtras(2)],
      ['Óculos de Segurança Ampla Visão','EPI',         80, 20,  'Un',   diasAtras(1)],
      ['Máscara PFF2 Respiratória',      'EPI',        200, 50,  'Un',   diasAtras(3)],
      ['Cinto de Segurança Tipo Paraquedista','EPI',    10,  3,  'Un',   diasAtras(5)],
      ['Protetor Facial de Solda',       'EPI',         25,  8,  'Un',   diasAtras(4)],
      ['Avental de Raspa de Couro',      'EPI',         18,  5,  'Un',   diasAtras(6)],
      ['Perneira de Couro',              'EPI',         15,  4,  'Par',  diasAtras(7)],
      ['Capacete de Toque',              'EPI',         40, 10,  'Un',   diasAtras(2)],
      ['Parafuso M8x30mm Galvanizado',   'Fixadores',  500, 100, 'Un',   diasAtras(10)],
      ['Parafuso M10x50mm Galvanizado',  'Fixadores',  350, 80,  'Un',   diasAtras(10)],
      ['Porca Sextavada M8',             'Fixadores',  600, 150, 'Un',   diasAtras(8)],
      ['Arruela Lisa M10',               'Fixadores',  800, 200, 'Un',   diasAtras(9)],
      ['Óleo Lubrificante ISO 46',       'Lubrificantes',80, 20, 'Lt',   diasAtras(3)],
      ['Graxa de Lítio 500g',            'Lubrificantes',60, 15, 'Tb',   diasAtras(5)],
      ['Óleo de Corte Solúvel',          'Lubrificantes',40, 10, 'Lt',   diasAtras(4)],
      ['Eletrodo de Solda 6013 2.5mm',   'Soldagem',   100, 20,  'Kg',   diasAtras(6)],
      ['Disco de Desbaste 7" Grão 24',   'Abrasivos',  120, 30,  'Un',   diasAtras(2)],
      ['Disco de Corte 7" 1.6mm',        'Abrasivos',  150, 40,  'Un',   diasAtras(3)],
      ['Lixa em Rolo G80',               'Abrasivos',   25, 10,  'Rolo', diasAtras(7)],
      ['Fita Crepe 48mm',                'Escritório',  50, 10,  'Rl',   diasAtras(1)],
      ['Caneta BIC Azul cx/50',          'Escritório',   8,  2,  'Cx',   diasAtras(8)],
      ['Bobina Plástica Filme Stretch',  'Embalagem',   30,  5,  'Rl',   diasAtras(4)],
      ['Caixa Papelão 50x30x30',         'Embalagem',  200, 50,  'Un',   diasAtras(5)],
      ['Broca de Aço Rápido 10mm',       'Ferramentas', 20,  5,  'Un',   diasAtras(9)],
      ['Broca Metal Duro 8mm',           'Ferramentas', 15,  3,  'Un',   diasAtras(11)],
      ['Pincel Pintura 2"',              'Pintura',     30,  8,  'Un',   diasAtras(6)],
      ['Tinta Esmalte Cinza 3.6L',       'Pintura',     12,  3,  'Gl',   diasAtras(7)],
    ];
    const insertedStockIds = [];
    const insertedStockNames = [];
    for (const [name, category, qty, minQty, unit, lastUpdate] of stockItems) {
      const { rows } = await client.query(
        `INSERT INTO stock (name, category, quantity, min_quantity, unit, last_update)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
        [name, category, qty, minQty, unit, lastUpdate]
      );
      insertedStockIds.push(rows[0].id);
      insertedStockNames.push(name);
    }
    const { rows: allStockRows } = await client.query('SELECT id, name FROM stock ORDER BY id');
    const stockPool = allStockRows;
    console.log(`  → ${stockItems.length} itens de estoque inseridos`);

    // ── 4. MOVIMENTAÇÕES (50 registros) ───────────────────────────────────
    console.log('\n🔄 Inserindo movimentações...');
    const movTypes = ['entrada', 'saida', 'entrada', 'saida', 'saida'];
    const userNames = ['Admin Master', 'Operador Silva', 'Fernanda Lima Costa', 'Ricardo Almeida Nunes', 'Aline Moreira Queiroz'];
    let movCount = 0;
    for (let i = 0; i < 50; i++) {
      const item = stockPool[i % stockPool.length];
      const type = movTypes[i % movTypes.length];
      const qty  = (i % 10) + 1;
      const user = userNames[i % userNames.length];
      const date = diasAtras(Math.floor(Math.random() * 60));
      await client.query(
        `INSERT INTO movements (item_id, item_name, type, quantity, date, "user") VALUES ($1,$2,$3,$4,$5,$6)`,
        [item.id, item.name, type, qty, date, user]
      );
      movCount++;
    }
    console.log(`  → ${movCount} movimentações inseridas`);

    // ── 5. ATIVOS PATRIMONIAIS (22 novos, total 25) ───────────────────────
    console.log('\n🏭 Inserindo ativos patrimoniais...');
    const assets = [
      ['PAT-004', 'Mesa de Escritório Corporativa',   'Móveis',     5,  'Administrativo',      'Fernanda Lima Costa',    'Sala 02',              'active',   '2021-03-15'],
      ['PAT-005', 'Armário de Aço 2 Portas',          'Móveis',     3,  'TI',                  'Patricia Vieira',        'TI - Sala Servidores', 'active',   '2020-01-10'],
      ['PAT-006', 'Servidor Dell PowerEdge T440',     'TI',         3,  'TI',                  'Patricia Vieira',        'Rack TI',              'active',   '2021-11-20'],
      ['PAT-007', 'Switch Gerenciável 24 Portas',     'TI',         3,  'TI',                  'Vitor Santos',           'Rack TI',              'active',   '2022-02-14'],
      ['PAT-008', 'Impressora Multifuncional HP',     'TI',         5,  'Administrativo',      'Elaine Rocha',           'Recepção',             'active',   '2023-01-05'],
      ['PAT-009', 'Torno Mecânico Universal 1.000mm', 'Máquinas',   1,  'Produção',            'Rodrigo Barbosa',        'Setor Usinagem',       'active',   '2015-05-20'],
      ['PAT-010', 'Fresadora Universal Vertical',     'Máquinas',   1,  'Produção',            'Marcos Vinícius',        'Setor Usinagem',       'active',   '2016-08-12'],
      ['PAT-011', 'Furadeira Radial de Coluna',       'Máquinas',   1,  'Produção',            'Samuel Oliveira',        'Setor Tool',           'active',   '2017-03-07'],
      ['PAT-012', 'Guilhotina Hidráulica 3.000mm',    'Máquinas',   1,  'Produção',            'Alexandre Cruz',         'Corte e Dobra',        'active',   '2018-09-25'],
      ['PAT-013', 'Dobradeira CNC 160T',              'Máquinas',   1,  'Produção',            'Bruno Ferreira',         'Corte e Dobra',        'maintenance','2019-04-14'],
      ['PAT-014', 'Compressor de Ar 100L 2Hp',        'Máquinas',   6,  'Manutenção',          'Gabriel Rocha',          'Galpão Manut.',        'active',   '2020-06-01'],
      ['PAT-015', 'Solda Inversora MIG 350A Fronius',  'Soldagem',  1,  'Produção',            'Bruno Ferreira',         'Setor Soldagem',       'active',   '2022-03-22'],
      ['PAT-016', 'Solda Inversora TIG 200A',          'Soldagem',  1,  'Produção',            'Carlos Alberto',         'Setor Soldagem',       'active',   '2021-10-10'],
      ['PAT-017', 'Talha Elétrica 2T Corrente',        'Içamento',  1,  'Produção',            'Leonardo Moraes',        'Setor Pesado',         'active',   '2019-12-05'],
      ['PAT-018', 'Veiculo Furgão VW Delivery',        'Veículos',  2,  'Logística',           'Eduardo Gomes',          'Pátio Externo',        'active',   '2023-06-01'],
      ['PAT-019', 'Pallet Truck Elétrica 1.5T',        'Logística',  2, 'Logística',           'Ana Maria Ferreira',     'Armazém',              'active',   '2022-07-18'],
      ['PAT-020', 'Balança Digital 300Kg',             'Instrumentos',9,'Expedição',           'Ricardo Almeida',        'Expedição',            'active',   '2021-08-30'],
      ['PAT-021', 'Paquímetro Digital 150mm Mitutoyo', 'Instrumentos',7,'Qualidade',           'Judiana Pereira',        'Laboratório QA',       'active',   '2020-05-12'],
      ['PAT-022', 'Micrômetro Externo 0-25mm',         'Instrumentos',7,'Qualidade',           'Luciana Araújo',         'Laboratório QA',       'active',   '2020-05-12'],
      ['PAT-023', 'Câmera IP Segurança 4MP',            'Segurança', 8, 'Segurança do Trabalho','Tatiana Borges',         'Portaria',             'active',   '2023-02-01'],
      ['PAT-024', 'Bebedouro Industrial 200L',          'Infraestrutura',5,'Administrativo',   'Camila Santos',          'Refeitório',           'active',   '2021-11-11'],
      ['PAT-025', 'Ar Condicionado Split 18.000 BTU',  'Infraestrutura',5,'Administrativo',    'Elaine Rocha',           'Sala de Reuniões',     'active',   '2022-04-20'],
    ];
    for (const [code, name, cat, deptId, deptName, resp, loc, status, acqDate] of assets) {
      await client.query(
        `INSERT INTO assets (code, name, category, department_id, department_name, responsible, location, status, acquisition_date)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT DO NOTHING`,
        [code, name, cat, deptId, deptName, resp, loc, status, acqDate]
      );
    }
    console.log(`  → ${assets.length} ativos inseridos`);

    // ── 6. EQUIPAMENTOS (12 novos, total 15) ──────────────────────────────
    console.log('\n⚙️  Inserindo equipamentos...');
    const equipments = [
      ['Compressor Atlas Copco GA15',    'GA15-2021-001', 'Atlas Copco',  'GA15 VSD',       'operational',  diasFrente(90)],
      ['Torno CNC Romi GL 170',          'ROMI-GL170-007','Romi',         'GL 170',         'operational',  diasFrente(120)],
      ['Centro de Usinagem Mazak',       'MAZAK-H400-002','Mazak',        'Horizonal 400',  'operational',  diasFrente(60)],
      ['Retificadora Plana Studer',      'STUD-0450-003', 'Studer',       'S-450',          'operational',  diasFrente(180)],
      ['Serra de Fita Colfio 260M',      'COLF-260-001',  'Colfio',       '260M',           'operational',  diasFrente(45)],
      ['Prensa Excêntrica 60T Nidec',    'NIDEC-60T-004', 'Nidec Schuler','SPME 60',        'in_repair',    diasFrente(30)],
      ['Injetora de Plástico 250T',      'HAIT-250-002',  'Haitian',      'MA2500/1070',    'faulty',       diasAtras(10)],
      ['Robô de Solda Fanuc ARC Mate',   'FANUC-AM-001',  'Fanuc',        'ARC Mate 100iD', 'operational',  diasFrente(150)],
      ['Jato de Granalha Wheelabrator',  'WHEL-600-001',  'Wheelabrator', 'TUMBLAST 600',   'operational',  diasFrente(75)],
      ['Mandriladora Horizontal TOS',    'TOS-WH10-001',  'TOS Varnsdorf','WH 10 CNC',      'operational',  diasFrente(200)],
      ['DGPS Topografia Trimble',        'TRIM-R10-001',  'Trimble',      'R10',            'operational',  diasFrente(365)],
      ['Geradora de Energia 250KVA',     'STEM-250-001',  'Stemac',       'ST250',          'operational',  diasFrente(60)],
    ];
    for (const [name, sn, brand, model, status, nextMaint] of equipments) {
      await client.query(
        `INSERT INTO equipments (name, serial_number, brand, model, status, next_maintenance)
         VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING`,
        [name, sn, brand, model, status, nextMaint]
      );
    }
    console.log(`  → ${equipments.length} equipamentos inseridos`);

    // ── 7. CERTIFICADOS (17 novos, total 20) ──────────────────────────────
    console.log('\n📜 Inserindo certificados...');
    const { rows: allEmps } = await client.query('SELECT id, name FROM employees ORDER BY id LIMIT 20');
    const { rows: allEquip } = await client.query('SELECT id, name FROM equipments ORDER BY id');
    const certs = [
      ['Treinamento NR-10 (Elétrica)',        allEmps[2]?.id,  allEmps[2]?.name,   diasAtras(120), diasFrente(245), 'TreinSeg Consultoria'],
      ['Treinamento NR-12 (Máquinas)',         allEmps[5]?.id,  allEmps[5]?.name,   diasAtras(90),  diasFrente(275), 'SafeWork Treinamentos'],
      ['Treinamento NR-33 (Espaços Conf.)',    allEmps[6]?.id,  allEmps[6]?.name,   diasAtras(60),  diasFrente(305), 'SegurSafe Ltda'],
      ['Treinamento NR-35 (Trabalho Altura)',  allEmps[7]?.id,  allEmps[7]?.name,   diasAtras(30),  diasFrente(335), 'SegurSafe Ltda'],
      ['Treinamento CIPA',                     allEmps[9]?.id,  allEmps[9]?.name,   diasAtras(180), diasFrente(185), 'RH Interno'],
      ['Habilitação Mopp Motorista',           allEmps[4]?.id,  allEmps[4]?.name,   diasAtras(365), diasFrente(365), 'Detran-SP'],
      ['Certificado Operador Empilhadeira',    allEmps[13]?.id, allEmps[13]?.name,  diasAtras(200), diasFrente(165), 'Linde Training'],
      ['Certificado Operador Pontes Rolantes', allEmps[6]?.id,  allEmps[6]?.name,   diasAtras(150), diasFrente(215), 'ABM Treinamentos'],
      ['Laudo Vibração - Torno CNC',           allEquip[1]?.id, allEquip[1]?.name,  diasAtras(80),  diasFrente(285), 'Inspecta Laudos Técnicos'],
      ['Certificado Calibração Paquímetro',    null,            'Paquímetro Mitutoyo',diasAtras(45), diasFrente(320),'Inmetro / RBC Lab'],
      ['Certificado Calibração Micrômetro',    null,            'Micrômetro 0-25mm', diasAtras(45), diasFrente(320),'Inmetro / RBC Lab'],
      ['Laudo NR-12 Prensa 60T',               allEquip[5]?.id, allEquip[5]?.name,  diasAtras(10),  diasFrente(355), 'EngSafe Inspeções'],
      ['Laudo AVCB Corpo de Bombeiros',        null,            'Planta Industrial', diasAtras(300), diasFrente(65),  'Corpo de Bombeiros SP'],
      ['PCMSO - Progr. Controle Médico Saúde', null,           'Empresa',           diasAtras(90),  diasFrente(275), 'MedOcup Saúde do Trabalho'],
      ['PPRA - Progr. Prevenção Riscos Amb.',  null,           'Empresa',           diasAtras(90),  diasFrente(275), 'Consultoria HS&E'],
      ['Alvará de Funcionamento Municipal',    null,           'Empresa',           diasAtras(60),  diasFrente(305), 'Prefeitura Municipal'],
      ['ISO 9001:2015 - Certificado SGQ',      null,           'Empresa',           diasAtras(120), diasFrente(245), 'Bureau Veritas'],
    ];
    for (const [title, relId, relName, issueDate, expiryDate, issuer] of certs) {
      await client.query(
        `INSERT INTO certificates (title, related_id, related_name, issue_date, expiry_date, issuer)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [title, relId ? String(relId) : null, relName, issueDate, expiryDate, issuer]
      );
    }
    console.log(`  → ${certs.length} certificados inseridos`);

    // ── 8. EPIs (7 novos, total 10) ───────────────────────────────────────
    console.log('\n🦺 Inserindo EPIs...');
    const ppes = [
      ['Luva de Vaqueta Raspa',         'CA-44985', 12,  80],
      ['Botina de Segurança Bico de Aço','CA-40390', 18,  40],
      ['Capacete Classe B ABA Larga',   'CA-31469',  24, 55],
      ['Avental de Raspa Completo',     'CA-39340',  18, 20],
      ['Máscara Solda Automática Tonho', 'CA-36940',  36, 10],
      ['Fone de Ouvido Tipo Concha',    'CA-10356',  12, 35],
      ['Creme Protetor Solar FPS50',     'CA-19997',   3, 100],
    ];
    const insertedPpeIds = [];
    const insertedPpeNames = [];
    for (const [name, ca, validityMonths, stock] of ppes) {
      const { rows } = await client.query(
        `INSERT INTO ppes (name, ca, validity_months, stock) VALUES ($1,$2,$3,$4) RETURNING id`,
        [name, ca, validityMonths, stock]
      );
      insertedPpeIds.push(rows[0].id);
      insertedPpeNames.push(name);
    }
    const { rows: allPpeRows } = await client.query('SELECT id, name, validity_months FROM ppes ORDER BY id');
    console.log(`  → ${ppes.length} EPIs inseridos`);

    // ── 9. ENTREGAS DE EPI (30 registros) ─────────────────────────────────
    console.log('\n📋 Inserindo entregas de EPI...');
    const empSample = allEmps.slice(0, 20);
    let delivCount = 0;
    for (let i = 0; i < 30; i++) {
      const ppe   = allPpeRows[i % allPpeRows.length];
      const emp   = empSample[i % empSample.length];
      const date  = diasAtras(Math.floor(i * 4) + 5);
      const months = ppe.validity_months || 12;
      const expiry = diasFrente(months * 30 - Math.floor(i * 4) - 5);
      if (!emp || !ppe) continue;
      await client.query(
        `INSERT INTO ppe_deliveries (ppe_id, ppe_name, employee_name, employee_id, date, expiry_date)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [ppe.id, ppe.name, emp.name, emp.id, date, expiry]
      );
      delivCount++;
    }
    console.log(`  → ${delivCount} entregas de EPI inseridas`);

    // ── Resumo final ──────────────────────────────────────────────────────
    const counts = await Promise.all([
      client.query('SELECT COUNT(*) FROM departments'),
      client.query('SELECT COUNT(*) FROM employees'),
      client.query('SELECT COUNT(*) FROM stock'),
      client.query('SELECT COUNT(*) FROM movements'),
      client.query('SELECT COUNT(*) FROM assets'),
      client.query('SELECT COUNT(*) FROM equipments'),
      client.query('SELECT COUNT(*) FROM certificates'),
      client.query('SELECT COUNT(*) FROM ppes'),
      client.query('SELECT COUNT(*) FROM ppe_deliveries'),
    ]);

    const total = counts.reduce((s, r) => s + parseInt(r.rows[0].count), 0);
    console.log('\n══════════════════════════════════════════');
    console.log('✅  SEED CONCLUÍDO COM SUCESSO!');
    console.log('══════════════════════════════════════════');
    console.log(`  Departamentos : ${counts[0].rows[0].count}`);
    console.log(`  Funcionários  : ${counts[1].rows[0].count}`);
    console.log(`  Estoque       : ${counts[2].rows[0].count}`);
    console.log(`  Movimentações : ${counts[3].rows[0].count}`);
    console.log(`  Ativos (PAT)  : ${counts[4].rows[0].count}`);
    console.log(`  Equipamentos  : ${counts[5].rows[0].count}`);
    console.log(`  Certificados  : ${counts[6].rows[0].count}`);
    console.log(`  EPIs          : ${counts[7].rows[0].count}`);
    console.log(`  Entregas EPI  : ${counts[8].rows[0].count}`);
    console.log(`──────────────────────────────────────────`);
    console.log(`  TOTAL GERAL   : ${total} registros`);
    console.log('══════════════════════════════════════════\n');

  } catch (err) {
    console.error('❌ Erro:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
