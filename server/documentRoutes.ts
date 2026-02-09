import { Router, Request, Response } from 'express';
import pool from './db';
import PDFDocument from 'pdfkit';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = Router();

const uploadsDir = path.resolve(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => cb(null, `signed_${Date.now()}${path.extname(file.originalname)}`),
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

function snakeToCamel(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) return obj.map(snakeToCamel);
  if (typeof obj !== 'object') return obj;
  const result: any = {};
  for (const key of Object.keys(obj)) {
    const camelKey = key.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
    result[camelKey] = obj[key];
  }
  return result;
}

router.get('/', async (req: Request, res: Response) => {
  try {
    const { type, employeeId, status } = req.query;
    let query = 'SELECT * FROM documents WHERE 1=1';
    const params: any[] = [];
    let i = 1;
    if (type) { query += ` AND type = $${i++}`; params.push(type); }
    if (employeeId) { query += ` AND employee_id = $${i++}`; params.push(employeeId); }
    if (status) { query += ` AND status = $${i++}`; params.push(status); }
    query += ' ORDER BY created_at DESC';
    const { rows } = await pool.query(query, params);
    res.json(rows.map(snakeToCamel));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/pendencies/:employeeId', async (req: Request, res: Response) => {
  try {
    const pendencies = await getPendencies(parseInt(req.params.employeeId as string));
    res.json(pendencies);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id/pendencies', async (req: Request, res: Response) => {
  try {
    const { rows: docRows } = await pool.query('SELECT * FROM documents WHERE id = $1', [req.params.id]);
    if (docRows.length === 0) return res.status(404).json({ error: 'Not found' });
    const empId = docRows[0].employee_id;
    const pendencies = await getPendencies(empId);
    res.json(pendencies);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { rows } = await pool.query('SELECT * FROM documents WHERE id = $1', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
    const doc = snakeToCamel(rows[0]);
    const lines = await pool.query('SELECT * FROM document_lines WHERE document_id = $1 ORDER BY line_number', [req.params.id]);
    doc.lines = lines.rows.map(snakeToCamel);
    res.json(doc);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

async function getPendencies(employeeId: number) {
  const { rows: epiDeliveries } = await pool.query(
    `SELECT pd.id, pd.ppe_name as item_name, pd.date as delivery_date, 'epi' as item_type
     FROM ppe_deliveries pd
     WHERE pd.employee_id = $1`,
    [employeeId]
  );

  const { rows: returnedEpi } = await pool.query(
    `SELECT dl.item_id FROM document_lines dl
     JOIN documents d ON dl.document_id = d.id
     WHERE d.employee_id = $1 AND dl.item_type = 'epi' AND dl.return_code IS NOT NULL AND dl.return_code != ''`,
    [employeeId]
  );
  const returnedEpiIds = new Set(returnedEpi.map((r: any) => r.item_id));

  const pendingEpi = epiDeliveries.filter((d: any) => !returnedEpiIds.has(d.id)).map((d: any) => {
    const deliveryDate = new Date(d.delivery_date);
    const now = new Date();
    const daysOpen = Math.floor((now.getTime() - deliveryDate.getTime()) / (1000 * 60 * 60 * 24));
    return { ...d, daysOpen };
  });

  const { rows: equipDocs } = await pool.query(
    `SELECT dl.item_id, dl.description_snapshot as item_name, dl.delivery_date
     FROM document_lines dl
     JOIN documents d ON dl.document_id = d.id
     WHERE d.employee_id = $1 AND dl.item_type = 'equipment' AND d.type = 'cautela_ferramental' AND d.status != 'canceled'`,
    [employeeId]
  );

  const { rows: returnedEquip } = await pool.query(
    `SELECT dl.item_id FROM document_lines dl
     JOIN documents d ON dl.document_id = d.id
     WHERE d.employee_id = $1 AND dl.item_type = 'equipment' AND dl.return_code IS NOT NULL AND dl.return_code != ''`,
    [employeeId]
  );
  const returnedEquipIds = new Set(returnedEquip.map((r: any) => r.item_id));

  const pendingEquip = equipDocs.filter((d: any) => !returnedEquipIds.has(d.item_id)).map((d: any) => {
    const deliveryDate = new Date(d.delivery_date);
    const now = new Date();
    const daysOpen = Math.floor((now.getTime() - deliveryDate.getTime()) / (1000 * 60 * 60 * 24));
    return { id: d.item_id, itemName: d.item_name, deliveryDate: d.delivery_date, itemType: 'equipment', daysOpen };
  });

  const allPendencies = [...pendingEpi, ...pendingEquip];
  return { pendencies: allPendencies, hasPendencies: allPendencies.length > 0 };
}

router.post('/', async (req: Request, res: Response) => {
  try {
    const { employeeId, type, contract, locationDate, createdByUserId, createdByName } = req.body;

    const { rows: empRows } = await pool.query('SELECT * FROM employees WHERE id = $1', [employeeId]);
    if (empRows.length === 0) return res.status(404).json({ error: 'Colaborador não encontrado' });
    const emp = empRows[0];

    if (type === 'nada_consta') {
      const pendencies = await getPendencies(employeeId);
      const status = pendencies.hasPendencies ? 'draft' : 'issued';
      const { rows } = await pool.query(
        `INSERT INTO documents (employee_id, employee_name, type, status, issue_date, contract, location_date, created_by_user_id, created_by_name, payload_json)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
        [employeeId, emp.name, type, status, new Date().toISOString().split('T')[0], contract || '', locationDate || '', createdByUserId, createdByName, JSON.stringify({ pendencies: pendencies.pendencies })]
      );
      const pdfUrl = await generatePDF(rows[0].id);
      await pool.query('UPDATE documents SET generated_pdf_url = $1 WHERE id = $2', [pdfUrl, rows[0].id]);
      const { rows: final } = await pool.query('SELECT * FROM documents WHERE id = $1', [rows[0].id]);
      return res.status(201).json(snakeToCamel(final[0]));
    }

    let lines: any[] = [];
    if (type === 'ficha_epi') {
      const { rows: deliveries } = await pool.query(
        `SELECT pd.*, p.ca, p.validity_months FROM ppe_deliveries pd
         LEFT JOIN ppes p ON pd.ppe_id = p.id
         WHERE pd.employee_id = $1 ORDER BY pd.date`, [employeeId]
      );
      lines = deliveries.map((d: any, idx: number) => ({
        lineNumber: idx + 1,
        itemType: 'epi',
        itemId: d.id,
        descriptionSnapshot: d.ppe_name,
        qty: 1,
        unit: 'Un',
        ca: d.ca || '',
        manufacturerModel: '',
        badgeId: emp.badge_id || '',
        deliveryDate: d.date,
        signature: d.signature || '',
        rubric: '',
        returnCode: '',
        returnDate: '',
        returnSub: false,
        warehouseName: '',
      }));
    } else if (type === 'cautela_ferramental') {
      const { rows: equips } = await pool.query('SELECT * FROM equipments ORDER BY id');
      lines = equips.map((eq: any, idx: number) => ({
        lineNumber: idx + 1,
        itemType: 'equipment',
        itemId: eq.id,
        descriptionSnapshot: eq.name,
        qty: 1,
        unit: 'Un',
        ca: '',
        manufacturerModel: `${eq.brand || ''} ${eq.model || ''}`.trim(),
        tagSerial: eq.serial_number || '',
        badgeId: emp.badge_id || '',
        deliveryDate: new Date().toISOString().split('T')[0],
        signature: '',
        rubric: '',
        returnCode: '',
        returnDate: '',
        returnSub: false,
        warehouseName: '',
      }));
    }

    const { rows } = await pool.query(
      `INSERT INTO documents (employee_id, employee_name, type, status, issue_date, contract, location_date, created_by_user_id, created_by_name, payload_json)
       VALUES ($1, $2, $3, 'issued', $4, $5, $6, $7, $8, $9) RETURNING *`,
      [employeeId, emp.name, type, new Date().toISOString().split('T')[0], contract || '', locationDate || '', createdByUserId, createdByName, JSON.stringify({ linesCount: lines.length })]
    );
    const docId = rows[0].id;

    for (const line of lines) {
      await pool.query(
        `INSERT INTO document_lines (document_id, line_number, item_type, item_id, description_snapshot, qty, unit, ca, manufacturer_model, tag_serial, badge_id, delivery_date, signature, rubric, return_code, return_date, return_sub, warehouse_name)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)`,
        [docId, line.lineNumber, line.itemType, line.itemId, line.descriptionSnapshot, line.qty, line.unit, line.ca, line.manufacturerModel || '', line.tagSerial || '', line.badgeId, line.deliveryDate, line.signature, line.rubric, line.returnCode, line.returnDate, line.returnSub, line.warehouseName]
      );
    }

    const pdfUrl = await generatePDF(docId);
    await pool.query('UPDATE documents SET generated_pdf_url = $1 WHERE id = $2', [pdfUrl, docId]);

    const { rows: final } = await pool.query('SELECT * FROM documents WHERE id = $1', [docId]);
    res.status(201).json(snakeToCamel(final[0]));
  } catch (err: any) {
    console.error('Document creation error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id/status', async (req: Request, res: Response) => {
  try {
    const { status } = req.body;
    const updates: string[] = ['status = $1', 'updated_at = NOW()'];
    const params: any[] = [status];
    if (status === 'signed') {
      updates.push(`signed_date = $${params.length + 1}`);
      params.push(new Date().toISOString().split('T')[0]);
    }
    params.push(req.params.id);
    const { rows } = await pool.query(
      `UPDATE documents SET ${updates.join(',')} WHERE id = $${params.length} RETURNING *`, params
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(snakeToCamel(rows[0]));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/upload-signed', upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Nenhum arquivo enviado' });
    const signedUrl = `/uploads/${req.file.filename}`;
    const { rows } = await pool.query(
      `UPDATE documents SET signed_pdf_url = $1, status = 'signed', signed_date = $2, updated_at = NOW() WHERE id = $3 RETURNING *`,
      [signedUrl, new Date().toISOString().split('T')[0], req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(snakeToCamel(rows[0]));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id/pdf', async (req: Request, res: Response) => {
  try {
    const { rows } = await pool.query('SELECT * FROM documents WHERE id = $1', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
    const doc = rows[0];

    if (doc.generated_pdf_url) {
      const filePath = path.resolve(__dirname, '..', doc.generated_pdf_url.replace(/^\//, ''));
      if (fs.existsSync(filePath)) {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="documento_${doc.id}.pdf"`);
        return fs.createReadStream(filePath).pipe(res);
      }
    }

    const pdfUrl = await generatePDF(doc.id);
    await pool.query('UPDATE documents SET generated_pdf_url = $1 WHERE id = $2', [pdfUrl, doc.id]);
    const filePath = path.resolve(__dirname, '..', pdfUrl.replace(/^\//, ''));
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="documento_${doc.id}.pdf"`);
    fs.createReadStream(filePath).pipe(res);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await pool.query('DELETE FROM document_lines WHERE document_id = $1', [req.params.id]);
    const { rowCount } = await pool.query('DELETE FROM documents WHERE id = $1', [req.params.id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Not found' });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

async function generatePDF(docId: number): Promise<string> {
  const { rows: docRows } = await pool.query('SELECT * FROM documents WHERE id = $1', [docId]);
  if (docRows.length === 0) throw new Error('Document not found');
  const doc = docRows[0];

  const { rows: empRows } = await pool.query('SELECT * FROM employees WHERE id = $1', [doc.employee_id]);
  const emp = empRows[0] || {};

  const { rows: lineRows } = await pool.query('SELECT * FROM document_lines WHERE document_id = $1 ORDER BY line_number', [docId]);

  const pdfDir = path.resolve(__dirname, '..', 'uploads');
  if (!fs.existsSync(pdfDir)) fs.mkdirSync(pdfDir, { recursive: true });
  const pdfPath = path.join(pdfDir, `doc_${docId}_v${doc.version || 1}.pdf`);

  return new Promise((resolve, reject) => {
    const pdf = new PDFDocument({ size: 'A4', margin: 30, bufferPages: true });
    const stream = fs.createWriteStream(pdfPath);
    pdf.pipe(stream);

    const pageW = pdf.page.width - 60;

    if (doc.type === 'ficha_epi') {
      renderEpiPdf(pdf, doc, emp, lineRows, pageW);
    } else if (doc.type === 'cautela_ferramental') {
      renderEquipmentPdf(pdf, doc, emp, lineRows, pageW);
    } else if (doc.type === 'nada_consta') {
      renderNadaConstaPdf(pdf, doc, emp, pageW);
    }

    pdf.end();
    stream.on('finish', () => resolve(`/uploads/doc_${docId}_v${doc.version || 1}.pdf`));
    stream.on('error', reject);
  });
}

function drawTableCell(pdf: PDFKit.PDFDocument, x: number, y: number, w: number, h: number, text: string, opts?: { fontSize?: number, bold?: boolean, align?: string, bg?: string }) {
  if (opts?.bg) {
    pdf.save().rect(x, y, w, h).fill(opts.bg).restore();
  }
  pdf.rect(x, y, w, h).stroke();
  const fontSize = opts?.fontSize || 6;
  if (opts?.bold) pdf.font('Helvetica-Bold');
  else pdf.font('Helvetica');
  pdf.fontSize(fontSize).text(text || '', x + 2, y + 2, { width: w - 4, height: h - 4, align: (opts?.align as any) || 'left' });
}

function renderEpiPdf(pdf: PDFKit.PDFDocument, doc: any, emp: any, lines: any[], pageW: number) {
  const startX = 30;
  let y = 30;

  pdf.font('Helvetica-Bold').fontSize(14).text('CAUTELA DE EPI', startX, y, { width: pageW, align: 'center' });
  y += 16;
  pdf.fontSize(10).text('EQUIPAMENTO DE PROTEÇÃO INDIVIDUAL', startX, y, { width: pageW, align: 'center' });
  y += 18;

  pdf.font('Helvetica-Bold').fontSize(9);
  pdf.text(`CONTRATO: ${doc.contract || ''}`, startX + pageW - 200, y - 34, { width: 200, align: 'right' });

  pdf.font('Helvetica').fontSize(9);
  pdf.text(`NOME: ${emp.name || doc.employee_name || ''}`, startX, y);
  y += 14;
  pdf.text(`FUNÇÃO: ${emp.role || ''}          MATRÍCULA: ${emp.badge_id || ''}`, startX, y);
  y += 18;

  pdf.font('Helvetica-Bold').fontSize(8).text('TERMO DE RESPONSABILIDADE', startX, y, { width: pageW, align: 'center' });
  y += 12;
  pdf.font('Helvetica').fontSize(6.5);
  const termoText = 'POR MEIO DESTE DECLARO QUE RECEBI DA EMPRESA GRATUITAMENTE, TREINAMENTO SOBRE EQUIPAMENTO DE PROTEÇÃO INDIVIDUAL (EPI). OS EQUIPAMENTOS DE PROTEÇÃO INDIVIDUAL, DESCRIMINADOS ABAIXO E NO VERSO, SÃO PARA USO CONSTANTE E OBRIGATÓRIO NO SERVIÇO SOB PENA DE DEMISSÃO POR "JUSTA CAUSA" QUANDO NÃO UTILIZADOS PARA A FINALIDADE A QUE SE DESTINAM, CONFORME A ORIENTAÇÃO DA NR-01 e NR-06 DA PORTARIA MTE 3.214/78. ASSUMO PELOS MESMOS INTEIRA RESPONSABILIDADE DE GUARDA, CONSERVAÇÃO E TROCA CASO ESTEJA IMPRÓPRIO PARA O USO.';
  pdf.text(termoText, startX, y, { width: pageW, align: 'justify' });
  y += 42;

  pdf.fontSize(6.5);
  pdf.text('ASSUMIREI O ÔNUS EM CASO:', startX, y);
  y += 10;
  pdf.text('1º Perda ou extravio / 2º Adulteração / 3º Não devolução à Empresa se afastado do serviço ou por rescisão de contrato.', startX, y, { width: pageW });
  y += 14;

  pdf.font('Helvetica-Bold').fontSize(8);
  pdf.text(`LOCAL E DATA: ${doc.location_date || ''}`, startX, y);
  y += 14;
  pdf.text('ASSINATURA DO INTEGRANTE: _________________________________', startX + pageW / 2 - 50, y);
  y += 20;

  const colWidths = [25, 25, 90, 25, 70, 35, 40, 55, 40, 55, 22, 35, 80];
  const headers1 = ['ITEM', 'QTD.', 'DESCRIÇÃO', 'UN', 'CARACTERÍSTICAS', '', 'REGISTRO ENTREGA', '', 'RECEBI EPI', '', 'DEVOLUÇÃO', '', ''];
  const headers2 = ['', '', '', '', '(Fabricante/mod.)', 'CA', 'MATRIC.', 'ASSINATURA', 'DATA', 'RUBRICA INTEG.', 'SUB.', 'CÓD.', 'DATA  |  NOME ALMOX.'];

  let hx = startX;
  for (let c = 0; c < colWidths.length; c++) {
    drawTableCell(pdf, hx, y, colWidths[c], 12, headers1[c], { fontSize: 5, bold: true, align: 'center', bg: '#e2e8f0' });
    hx += colWidths[c];
  }
  y += 12;
  hx = startX;
  for (let c = 0; c < colWidths.length; c++) {
    drawTableCell(pdf, hx, y, colWidths[c], 12, headers2[c], { fontSize: 5, bold: true, align: 'center', bg: '#f1f5f9' });
    hx += colWidths[c];
  }
  y += 12;

  const maxLines = lines.length || 20;
  const rowH = 14;
  for (let r = 0; r < Math.max(maxLines, 15); r++) {
    if (y + rowH > pdf.page.height - 80) {
      pdf.addPage();
      y = 30;
    }
    const line = lines[r] || {};
    const vals = [
      String(r + 1),
      line.qty ? String(line.qty) : '',
      line.description_snapshot || '',
      line.unit || '',
      line.manufacturer_model || '',
      line.ca || '',
      line.badge_id || '',
      line.signature || '',
      line.delivery_date || '',
      line.rubric || '',
      line.return_sub ? 'X' : '',
      line.return_code || '',
      `${line.return_date || ''}  ${line.warehouse_name || ''}`,
    ];
    hx = startX;
    for (let c = 0; c < colWidths.length; c++) {
      drawTableCell(pdf, hx, y, colWidths[c], rowH, vals[c], { fontSize: 5.5 });
      hx += colWidths[c];
    }
    y += rowH;
  }

  y += 8;
  pdf.font('Helvetica-Bold').fontSize(6.5);
  pdf.text('CÓDIGO DE SUBSTITUIÇÃO', startX, y, { width: pageW, align: 'center' });
  y += 10;
  pdf.font('Helvetica').fontSize(6);
  pdf.text('[PE] PERDA OU EXTRAVIO  -  [DT] DANIFICADO NO TRABALHO  -  [IU] IMPRÓPRIO PARA O USO  -  [DV] DEVOLUÇÃO  -  [SP] SUBSTITUIÇÃO POR PERDA DA VIDA ÚTIL', startX, y, { width: pageW, align: 'center' });
  y += 12;
  pdf.font('Helvetica-Bold').fontSize(7);
  pdf.text('OBSERVAÇÕES:', startX, y);
  y += 20;
  pdf.moveTo(startX, y).lineTo(startX + pageW, y).stroke();
  y += 10;
  pdf.moveTo(startX, y).lineTo(startX + pageW, y).stroke();

  pdf.fontSize(5).font('Helvetica').text('FO.PL.SMS 004-01 r01', startX, pdf.page.height - 40, { width: pageW, align: 'right' });
}

function renderEquipmentPdf(pdf: PDFKit.PDFDocument, doc: any, emp: any, lines: any[], pageW: number) {
  const startX = 30;
  let y = 30;

  pdf.font('Helvetica-Bold').fontSize(14).text('CAUTELA DE', startX, y, { width: pageW, align: 'center' });
  y += 16;
  pdf.fontSize(10).text('EQUIPAMENTOS E FERRAMENTAL', startX, y, { width: pageW, align: 'center' });
  y += 18;

  pdf.font('Helvetica-Bold').fontSize(9);
  pdf.text(`CONTRATO: ${doc.contract || ''}`, startX + pageW - 200, y - 34, { width: 200, align: 'right' });

  pdf.font('Helvetica').fontSize(9);
  pdf.text(`NOME: ${emp.name || doc.employee_name || ''}`, startX, y);
  y += 14;
  pdf.text(`FUNÇÃO: ${emp.role || ''}          MATRÍCULA: ${emp.badge_id || ''}`, startX, y);
  y += 18;

  pdf.font('Helvetica-Bold').fontSize(8).text('TERMO DE RESPONSABILIDADE', startX, y, { width: pageW, align: 'center' });
  y += 12;
  pdf.font('Helvetica').fontSize(6.5);
  const termoText = 'POR MEIO DESTE, DECLARO QUE RECEBI DA EMPRESA GRATUITAMENTE, TREINAMENTO SOBRE USO DOS EQUIPAMENTOS DISCRIMINADOS ABAIXO E NO VERSO. ASSUMO TOTAL RESPONSABILIDADE PELA GUARDA, CONSERVAÇÃO DO MATERIAL, SELO DE IDENTIFICAÇÃO E USO DOS EQUIPAMENTOS ENQUANTO EM MEU PODER ESTIVER. ESTOU CIENTE QUE A TRANSFERÊNCIA DE POSSE, SOMENTE SERÁ VÁLIDA, MEDIANTE ASSINATURA DE DEVOLUÇÃO E RETIRADA DOS MESMOS. A DEVOLUÇÃO DOS EQUIPAMENTOS DEVERÁ SER REALIZADA, SOMENTE PELO MESMO INTEGRANTE QUE OS RETIROU. ASSUMIREI O ÔNUS EM CASO DE PERDA, EXTRAVIO, ADULTERAÇÃO, MÁ CONSERVAÇÃO E NÃO DEVOLUÇÃO À EMPRESA, EM CASO DE DESEMBARQUE, AFASTAMENTO OU RESCISÃO DE CONTRATO.';
  pdf.text(termoText, startX, y, { width: pageW, align: 'justify' });
  y += 48;

  pdf.font('Helvetica-Bold').fontSize(8);
  pdf.text(`LOCAL E DATA: ${doc.location_date || ''}`, startX, y);
  y += 14;
  pdf.text('ASSINATURA DO INTEGRANTE: _________________________________', startX + pageW / 2 - 50, y);
  y += 20;

  const colWidths = [25, 120, 65, 45, 70, 40, 55, 22, 35, 60];
  const headers1 = ['ITEM', 'EQUIPAMENTO/FERRAMENTAL', 'TAG/SERIAL', 'REGISTRO ENTREGA', '', 'RECEBIMENTO', '', 'DEVOLUÇÃO', '', ''];
  const headers2 = ['', '', '', 'MATRIC.', 'NOME ALMOXARIFADO', 'DATA', 'RUBRICA INTEG.', 'SUB.', 'CÓD.', 'DATA  |  NOME ALMOX.'];

  let hx = startX;
  for (let c = 0; c < colWidths.length; c++) {
    drawTableCell(pdf, hx, y, colWidths[c], 12, headers1[c], { fontSize: 5, bold: true, align: 'center', bg: '#e2e8f0' });
    hx += colWidths[c];
  }
  y += 12;
  hx = startX;
  for (let c = 0; c < colWidths.length; c++) {
    drawTableCell(pdf, hx, y, colWidths[c], 12, headers2[c], { fontSize: 5, bold: true, align: 'center', bg: '#f1f5f9' });
    hx += colWidths[c];
  }
  y += 12;

  const rowH = 14;
  for (let r = 0; r < Math.max(lines.length, 17); r++) {
    if (y + rowH > pdf.page.height - 80) {
      pdf.addPage();
      y = 30;
      hx = startX;
      for (let c = 0; c < colWidths.length; c++) {
        drawTableCell(pdf, hx, y, colWidths[c], 12, headers1[c], { fontSize: 5, bold: true, align: 'center', bg: '#e2e8f0' });
        hx += colWidths[c];
      }
      y += 12;
      hx = startX;
      for (let c = 0; c < colWidths.length; c++) {
        drawTableCell(pdf, hx, y, colWidths[c], 12, headers2[c], { fontSize: 5, bold: true, align: 'center', bg: '#f1f5f9' });
        hx += colWidths[c];
      }
      y += 12;
    }
    const line = lines[r] || {};
    const vals = [
      String(r + 1),
      line.description_snapshot || '',
      line.tag_serial || '',
      line.badge_id || '',
      line.warehouse_name || '',
      line.delivery_date || '',
      line.rubric || '',
      line.return_sub ? 'X' : '',
      line.return_code || '',
      `${line.return_date || ''}  ${line.warehouse_name || ''}`,
    ];
    hx = startX;
    for (let c = 0; c < colWidths.length; c++) {
      drawTableCell(pdf, hx, y, colWidths[c], rowH, vals[c], { fontSize: 5.5 });
      hx += colWidths[c];
    }
    y += rowH;
  }

  y += 8;
  pdf.font('Helvetica-Bold').fontSize(6.5);
  pdf.text('CÓDIGO DE SUBSTITUIÇÃO', startX, y, { width: pageW, align: 'center' });
  y += 10;
  pdf.font('Helvetica').fontSize(6);
  pdf.text('[PE] PERDA OU EXTRAVIO  -  [DT] DANIFICADO NO TRABALHO  -  [IU] IMPRÓPRIO PARA O USO  -  [DV] DEVOLUÇÃO  -  [SP] SUBSTITUIÇÃO POR PERDA DA VIDA ÚTIL', startX, y, { width: pageW, align: 'center' });
  y += 12;
  pdf.font('Helvetica-Bold').fontSize(7);
  pdf.text('OBSERVAÇÕES:', startX, y);
}

function renderNadaConstaPdf(pdf: PDFKit.PDFDocument, doc: any, emp: any, pageW: number) {
  const startX = 30;
  let y = 50;

  pdf.font('Helvetica-Bold').fontSize(18).text('NADA CONSTA', startX, y, { width: pageW, align: 'center' });
  y += 30;
  pdf.font('Helvetica').fontSize(11).text('Certidão de Regularidade de Materiais e Equipamentos', startX, y, { width: pageW, align: 'center' });
  y += 40;

  const payload = doc.payload_json || {};
  const hasPendencies = payload.pendencies && payload.pendencies.length > 0;

  if (hasPendencies && doc.status === 'draft') {
    pdf.save();
    pdf.rotate(-45, { origin: [pdf.page.width / 2, pdf.page.height / 2] });
    pdf.font('Helvetica-Bold').fontSize(60).fillColor('#ff000030').text('PENDENTE', 100, pdf.page.height / 2 - 30, { width: 500, align: 'center' });
    pdf.restore();
    pdf.fillColor('#000000');
  }

  pdf.font('Helvetica').fontSize(10);
  pdf.text('Certificamos que o(a) colaborador(a) abaixo identificado(a):', startX, y, { width: pageW });
  y += 25;

  const infoLines = [
    `Nome: ${emp.name || doc.employee_name || ''}`,
    `Matrícula: ${emp.badge_id || ''}`,
    `Função: ${emp.role || ''}`,
    `Setor: ${emp.department_name || ''}`,
    `Contrato: ${doc.contract || ''}`,
  ];

  for (const info of infoLines) {
    pdf.font('Helvetica').fontSize(10).text(info, startX + 40, y);
    y += 18;
  }
  y += 15;

  if (!hasPendencies || doc.status !== 'draft') {
    pdf.font('Helvetica').fontSize(10);
    pdf.text(
      `NÃO POSSUI PENDÊNCIAS de devolução de materiais, EPIs, equipamentos ou ferramentas junto ao almoxarifado da empresa até a presente data (${doc.issue_date || new Date().toISOString().split('T')[0]}).`,
      startX, y, { width: pageW, align: 'justify' }
    );
  } else {
    pdf.font('Helvetica-Bold').fontSize(10).fillColor('#dc2626');
    pdf.text('PENDÊNCIAS ENCONTRADAS:', startX, y);
    y += 18;
    pdf.font('Helvetica').fontSize(9).fillColor('#000000');
    for (const p of payload.pendencies) {
      pdf.text(`• ${p.item_name} - Entregue em ${p.delivery_date} - ${p.daysOpen} dias em aberto (${p.item_type === 'epi' ? 'EPI' : 'Equipamento'})`, startX + 20, y, { width: pageW - 40 });
      y += 14;
    }
  }

  y += 40;
  pdf.font('Helvetica').fontSize(10);
  pdf.text(`Data de emissão: ${doc.issue_date || ''}`, startX, y);
  y += 40;
  pdf.text('_________________________________________', startX + pageW / 2 - 120, y, { width: 240, align: 'center' });
  y += 14;
  pdf.text('Responsável pelo Almoxarifado', startX + pageW / 2 - 120, y, { width: 240, align: 'center' });
}

export default router;
