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

function drawCell(pdf: PDFKit.PDFDocument, x: number, y: number, w: number, h: number, text: string, opts?: { fontSize?: number, bold?: boolean, align?: string, bg?: string, underline?: boolean, vAlign?: string }) {
  if (opts?.bg) {
    pdf.save().rect(x, y, w, h).fill(opts.bg).restore();
  }
  pdf.rect(x, y, w, h).stroke();
  const fontSize = opts?.fontSize || 6;
  if (opts?.bold) pdf.font('Helvetica-Bold');
  else pdf.font('Helvetica');
  if (opts?.underline) pdf.font('Helvetica-Bold');
  const textY = opts?.vAlign === 'center' ? y + (h - fontSize) / 2 : y + 2;
  pdf.fontSize(fontSize).text(text || '', x + 2, textY, { width: w - 4, height: h - 4, align: (opts?.align as any) || 'left' });
}

function drawMergedHeader(pdf: PDFKit.PDFDocument, x: number, y: number, w: number, h: number, text: string, opts?: { fontSize?: number, bold?: boolean, align?: string, bg?: string }) {
  if (opts?.bg) {
    pdf.save().rect(x, y, w, h).fill(opts.bg).restore();
  }
  pdf.rect(x, y, w, h).stroke();
  const fontSize = opts?.fontSize || 6;
  if (opts?.bold) pdf.font('Helvetica-Bold');
  else pdf.font('Helvetica');
  pdf.fontSize(fontSize).text(text || '', x + 2, y + (h - fontSize) / 2, { width: w - 4, align: (opts?.align as any) || 'center' });
}

function renderEpiPdf(pdf: PDFKit.PDFDocument, doc: any, emp: any, lines: any[], pageW: number) {
  const startX = 30;
  const tableW = pageW;
  let y = 30;

  const titleW = tableW - 100;
  pdf.rect(startX, y, tableW, 30).stroke();
  pdf.rect(startX + titleW, y, 100, 30).stroke();
  pdf.font('Helvetica-Bold').fontSize(11).text('CAUTELA DE EPI', startX, y + 3, { width: titleW, align: 'center' });
  pdf.fontSize(8).text('EQUIPAMENTO DE PROTEÇÃO INDIVIDUAL', startX, y + 16, { width: titleW, align: 'center' });
  pdf.fontSize(8).text('CONTRATO', startX + titleW, y + 4, { width: 100, align: 'center' });
  pdf.font('Helvetica').fontSize(8).text(doc.contract || '', startX + titleW, y + 16, { width: 100, align: 'center' });
  y += 30;

  const nameW = tableW * 0.45;
  const funcW = tableW * 0.35;
  const matW = tableW - nameW - funcW;
  pdf.rect(startX, y, nameW, 16).stroke();
  pdf.rect(startX + nameW, y, funcW, 16).stroke();
  pdf.rect(startX + nameW + funcW, y, matW, 16).stroke();
  pdf.font('Helvetica-Bold').fontSize(7);
  pdf.text('NOME:', startX + 3, y + 2);
  pdf.font('Helvetica').fontSize(7).text(emp.name || doc.employee_name || '', startX + 35, y + 2, { width: nameW - 38 });
  pdf.font('Helvetica-Bold').fontSize(7).text('FUNÇÃO:', startX + nameW + 3, y + 2);
  pdf.font('Helvetica').fontSize(7).text(emp.role || '', startX + nameW + 42, y + 2, { width: funcW - 45 });
  pdf.font('Helvetica-Bold').fontSize(7).text('MATRÍCULA:', startX + nameW + funcW + 3, y + 2);
  pdf.font('Helvetica').fontSize(7).text(emp.badge_id || '', startX + nameW + funcW + 55, y + 2, { width: matW - 58 });
  y += 16;

  y += 4;
  pdf.font('Helvetica-Bold').fontSize(8).text('TERMO DE RESPONSABILIDADE', startX, y, { width: tableW, align: 'center' });
  y += 12;
  pdf.font('Helvetica').fontSize(5.8);
  const termoText = 'POR MEIO DESTE DECLARO QUE RECEBI DA EMPRESA GRATUITAMENTE, ';
  const termoTextBold = 'TREINAMENTO SOBRE EQUIPAMENTO DE PROTEÇÃO INDIVIDUAL (EPI).';
  const termoText2 = ' OS EQUIPAMENTOS DE PROTEÇÃO INDIVIDUAL, DESCRIMINADOS ABAIXO E NO VERSO, SÃO PARA USO CONSTANTE E OBRIGATÓRIO NO SERVIÇO SOB PENA DE DEMISSÃO POR "JUSTA CAUSA" QUANDO NÃO UTILIZADOS ';
  const termoTextBold2 = 'PARA A FINALIDADE A QUE SE DESTINAM,';
  const termoText3 = ' CONFORME A ORIENTAÇÃO DA NR-01 e NR-06 DA PORTARIA MTE 3.214/78. ';
  const termoTextBold3 = 'ASSUMO PELOS MESMOS INTEIRA RESPONSABILIDADE DE GUARDA, CONSERVAÇÃO E TROCA CASO ESTEJA IMPRÓPRIO PARA O USO.';
  const fullTermo = termoText + termoTextBold + termoText2 + termoTextBold2 + termoText3 + termoTextBold3;
  pdf.text(fullTermo, startX, y, { width: tableW, align: 'justify' });
  y += 36;

  y += 6;
  pdf.font('Helvetica-Bold').fontSize(6.5).text('ASSUMIREI O ÔNUS EM CASO:', startX + tableW / 2 - 100, y, { width: 200, align: 'center' });
  y += 10;
  pdf.font('Helvetica').fontSize(6);
  pdf.text('1º Perda ou extravio / 2º Adulteração / 3º Não devolução à Empresa se afastado do serviço ou por rescisão de contrato.', startX, y, { width: tableW, align: 'center' });
  y += 12;

  pdf.font('Helvetica-Bold').fontSize(7);
  pdf.text(`LOCAL E DATA:  ${doc.location_date || ''}`, startX, y);
  y += 14;
  pdf.text('ASSINATURA DO INTEGRANTE', startX + tableW - 200, y, { width: 200, align: 'right' });
  y += 16;

  const epiCols = {
    item: 22, qtd: 22, desc: 95, un: 22,
    fab: 62, ca: 32,
    matric: 38, assinatura: 52,
    data: 38, rubrica: 52,
    codSub: 20, dataDev: 35, nomeAlmox: 45
  };
  const totalCols = Object.values(epiCols).reduce((a, b) => a + b, 0);
  const scale = tableW / totalCols;
  const cw = Object.fromEntries(Object.entries(epiCols).map(([k, v]) => [k, Math.floor(v * scale)]));
  const remainder = tableW - Object.values(cw).reduce((a: number, b: number) => a + b, 0);
  cw.desc += remainder;

  function drawEpiHeaders(pdf: PDFKit.PDFDocument, startX: number, y: number, cw: any): number {
    const headerH = 14;
    const subHeaderH = 14;
    let cx = startX;

    drawMergedHeader(pdf, cx, y, cw.item, headerH * 2, 'ITEM', { fontSize: 5, bold: true, bg: '#e8e8e8' });
    cx += cw.item;
    drawMergedHeader(pdf, cx, y, cw.qtd, headerH * 2, 'QTD.', { fontSize: 5, bold: true, bg: '#e8e8e8' });
    cx += cw.qtd;
    drawMergedHeader(pdf, cx, y, cw.desc, headerH * 2, 'DESCRIÇÃO', { fontSize: 5, bold: true, bg: '#e8e8e8' });
    cx += cw.desc;
    drawMergedHeader(pdf, cx, y, cw.un, headerH * 2, 'UN', { fontSize: 5, bold: true, bg: '#e8e8e8' });
    cx += cw.un;

    const caracW = cw.fab + cw.ca;
    drawMergedHeader(pdf, cx, y, caracW, headerH, 'CARACTERÍSTICAS', { fontSize: 5, bold: true, bg: '#e8e8e8' });

    const regEntregaW = cw.matric + cw.assinatura;
    drawMergedHeader(pdf, cx + caracW, y, regEntregaW, headerH, 'REGISTRO DE ENTREGA DO EPI AO\nINTEGRANTE', { fontSize: 4.5, bold: true, bg: '#e8e8e8' });

    const recebiW = cw.data + cw.rubrica;
    drawMergedHeader(pdf, cx + caracW + regEntregaW, y, recebiW, headerH, 'RECEBEI O EPI E TREINAMENTO PARA\nUTILIZAÇÃO', { fontSize: 4.5, bold: true, bg: '#e8e8e8' });

    const devW = cw.codSub + cw.dataDev + cw.nomeAlmox;
    drawMergedHeader(pdf, cx + caracW + regEntregaW + recebiW, y, devW, headerH, 'DEVOLUÇÃO', { fontSize: 5, bold: true, bg: '#e8e8e8' });
    y += headerH;

    cx = startX + cw.item + cw.qtd + cw.desc + cw.un;
    drawCell(pdf, cx, y, cw.fab, subHeaderH, '(Fabricante/mod.)', { fontSize: 4.5, bold: true, align: 'center', bg: '#f0f0f0' });
    cx += cw.fab;
    drawCell(pdf, cx, y, cw.ca, subHeaderH, 'C.A.', { fontSize: 5, bold: true, align: 'center', bg: '#f0f0f0' });
    cx += cw.ca;
    drawCell(pdf, cx, y, cw.matric, subHeaderH, 'MATRIC.', { fontSize: 5, bold: true, align: 'center', bg: '#f0f0f0' });
    cx += cw.matric;
    drawCell(pdf, cx, y, cw.assinatura, subHeaderH, 'ASSINATURA', { fontSize: 5, bold: true, align: 'center', bg: '#f0f0f0' });
    cx += cw.assinatura;
    drawCell(pdf, cx, y, cw.data, subHeaderH, 'DATA', { fontSize: 5, bold: true, align: 'center', bg: '#f0f0f0' });
    cx += cw.data;
    drawCell(pdf, cx, y, cw.rubrica, subHeaderH, 'RUBRICA INTEGRANTE', { fontSize: 4, bold: true, align: 'center', bg: '#f0f0f0' });
    cx += cw.rubrica;
    drawCell(pdf, cx, y, cw.codSub, subHeaderH, 'CÓD.\nSUB.', { fontSize: 4, bold: true, align: 'center', bg: '#f0f0f0' });
    cx += cw.codSub;
    drawCell(pdf, cx, y, cw.dataDev, subHeaderH, 'DATA', { fontSize: 5, bold: true, align: 'center', bg: '#f0f0f0' });
    cx += cw.dataDev;
    drawCell(pdf, cx, y, cw.nomeAlmox, subHeaderH, 'NOME ALMOXARIFADO', { fontSize: 3.8, bold: true, align: 'center', bg: '#f0f0f0' });
    return y + subHeaderH;
  }

  y = drawEpiHeaders(pdf, startX, y, cw);

  const rowH = 14;
  const totalRows = Math.max(lines.length, 15);
  for (let r = 0; r < totalRows; r++) {
    if (y + rowH > pdf.page.height - 80) {
      pdf.addPage();
      y = 30;
      y = drawEpiHeaders(pdf, startX, y, cw);
    }
    const line = lines[r] || {};
    let cx = startX;
    drawCell(pdf, cx, y, cw.item, rowH, String(r + 1), { fontSize: 5.5, align: 'center' }); cx += cw.item;
    drawCell(pdf, cx, y, cw.qtd, rowH, line.qty ? String(line.qty) : '', { fontSize: 5.5, align: 'center' }); cx += cw.qtd;
    drawCell(pdf, cx, y, cw.desc, rowH, line.description_snapshot || '', { fontSize: 5.5 }); cx += cw.desc;
    drawCell(pdf, cx, y, cw.un, rowH, line.unit || '', { fontSize: 5.5, align: 'center' }); cx += cw.un;
    drawCell(pdf, cx, y, cw.fab, rowH, line.manufacturer_model || '', { fontSize: 5 }); cx += cw.fab;
    drawCell(pdf, cx, y, cw.ca, rowH, line.ca || '', { fontSize: 5, align: 'center' }); cx += cw.ca;
    drawCell(pdf, cx, y, cw.matric, rowH, line.badge_id || '', { fontSize: 5, align: 'center' }); cx += cw.matric;
    drawCell(pdf, cx, y, cw.assinatura, rowH, line.signature || '', { fontSize: 5 }); cx += cw.assinatura;
    drawCell(pdf, cx, y, cw.data, rowH, line.delivery_date || '', { fontSize: 5, align: 'center' }); cx += cw.data;
    drawCell(pdf, cx, y, cw.rubrica, rowH, line.rubric || '', { fontSize: 5 }); cx += cw.rubrica;
    drawCell(pdf, cx, y, cw.codSub, rowH, line.return_sub ? 'X' : '', { fontSize: 5, align: 'center' }); cx += cw.codSub;
    drawCell(pdf, cx, y, cw.dataDev, rowH, line.return_date || '', { fontSize: 5, align: 'center' }); cx += cw.dataDev;
    drawCell(pdf, cx, y, cw.nomeAlmox, rowH, line.warehouse_name || '', { fontSize: 5 });
    y += rowH;
  }

  y += 6;
  pdf.font('Helvetica-Bold').fontSize(7).text('CÓDIGO DE SUBSTITUIÇÃO', startX, y, { width: tableW, align: 'center' });
  y += 10;
  pdf.font('Helvetica').fontSize(5.5);
  pdf.text('[PE] PERDA OU EXTRAVIO  -  [DT] DANIFICADO NO TRABALHO  -  [IU] IMPRÓPRIO PARA O USO  -  [DV] DEVOLUÇÃO  -  [SP] SUBSTITUIÇÃO POR PERDA DA VIDA ÚTIL', startX, y, { width: tableW, align: 'center' });
  y += 12;
  pdf.font('Helvetica-Bold').fontSize(7).text('OBSERVAÇÕES:', startX, y);
  y += 14;
  pdf.moveTo(startX, y).lineTo(startX + tableW, y).stroke();
  y += 10;
  pdf.moveTo(startX, y).lineTo(startX + tableW, y).stroke();
}

function renderEquipmentPdf(pdf: PDFKit.PDFDocument, doc: any, emp: any, lines: any[], pageW: number) {
  const startX = 30;
  const tableW = pageW;
  let y = 30;

  const titleW = tableW - 100;
  pdf.rect(startX, y, tableW, 30).stroke();
  pdf.rect(startX + titleW, y, 100, 30).stroke();
  pdf.font('Helvetica-Bold').fontSize(11).text('CAUTELA DE', startX, y + 3, { width: titleW, align: 'center' });
  pdf.fontSize(8).text('EQUIPAMENTOS E FERRAMENTAL', startX, y + 16, { width: titleW, align: 'center' });
  pdf.fontSize(8).text('CONTRATO', startX + titleW, y + 4, { width: 100, align: 'center' });
  pdf.font('Helvetica').fontSize(8).text(doc.contract || '', startX + titleW, y + 16, { width: 100, align: 'center' });
  y += 30;

  const nameW = tableW * 0.40;
  const funcW = tableW * 0.30;
  const matW = tableW - nameW - funcW;
  pdf.rect(startX, y, nameW, 16).stroke();
  pdf.rect(startX + nameW, y, funcW, 16).stroke();
  pdf.rect(startX + nameW + funcW, y, matW, 16).stroke();
  pdf.font('Helvetica-Bold').fontSize(7);
  pdf.text('NOME :', startX + 3, y + 2);
  pdf.font('Helvetica').fontSize(7).text(emp.name || doc.employee_name || '', startX + 35, y + 2, { width: nameW - 38 });
  pdf.font('Helvetica-Bold').fontSize(7).text('FUNÇÃO:', startX + nameW + 3, y + 2);
  pdf.font('Helvetica').fontSize(7).text(emp.role || '', startX + nameW + 42, y + 2, { width: funcW - 45 });
  pdf.font('Helvetica-Bold').fontSize(7).text('MATRÍCULA:', startX + nameW + funcW + 3, y + 2);
  pdf.font('Helvetica').fontSize(7).text(emp.badge_id || '', startX + nameW + funcW + 55, y + 2, { width: matW - 58 });
  y += 16;

  y += 4;
  pdf.font('Helvetica-Bold').fontSize(8).text('TERMO DE RESPONSABILIDADE', startX, y, { width: tableW, align: 'center' });
  y += 12;
  pdf.font('Helvetica').fontSize(5.8);
  const termoEquip = 'POR MEIO DESTE, DECLARO QUE RECEBI DA EMPRESA GRATUITAMENTE, TREINAMENTO SOBRE USO DOS EQUIPAMENTOS DISCRIMINADOS ABAIXO E NO VERSO. ASSUMO TOTAL RESPONSABILIDADE PELA GUARDA, CONSERVAÇÃO DO MATERIAL, SELO DE IDENTIFICAÇÃO E USO DOS EQUIPAMENTOS ENQUANTO EM MEU PODER ESTIVER. ESTOU CIENTE QUE A TRANSFERÊNCIA DE POSSE, SOMENTE SERÁ VÁLIDA, MEDIANTE ASSINATURA DE DEVOLUÇÃO E RETIRADA DOS MESMOS. A DEVOLUÇÃO DOS EQUIPAMENTOS DEVERÁ SER REALIZADA, SOMENTE PELO MESMO INTEGRANTE QUE OS RETIROU. ASSUMIREI O ÔNUS EM CASO DE PERDA, EXTRAVIO, ADULTERAÇÃO, MÁ CONSERVAÇÃO E NÃO DEVOLUÇÃO À EMPRESA, EM CASO DE DESEMBARQUE, AFASTAMENTO OU RESCISÃO DE CONTRATO.';
  pdf.text(termoEquip, startX, y, { width: tableW, align: 'justify' });
  y += 40;

  y += 6;
  pdf.font('Helvetica').fontSize(8).text('MACAÉ', startX + 10, y);
  y += 12;
  pdf.font('Helvetica-Bold').fontSize(7);
  pdf.text(`LOCAL  E  DATA`, startX + 10, y);
  pdf.text('ASSINATURA DO INTEGRANTE', startX + tableW - 200, y, { width: 190, align: 'right' });
  y += 16;

  const eqCols = {
    item: 25, equip: 150, tag: 70,
    matric: 40, nomeAlmox: 70,
    data: 40, rubrica: 55,
    codSub: 22, dataDev: 32, nomeAlmoxDev: 32
  };
  const totalCols = Object.values(eqCols).reduce((a, b) => a + b, 0);
  const scale = tableW / totalCols;
  const cw = Object.fromEntries(Object.entries(eqCols).map(([k, v]) => [k, Math.floor(v * scale)]));
  const remainder = tableW - Object.values(cw).reduce((a: number, b: number) => a + b, 0);
  cw.equip += remainder;

  function drawEquipHeaders(pdf: PDFKit.PDFDocument, startX: number, y: number, cw: any) {
    const headerH = 14;
    const subHeaderH = 14;
    let cx = startX;

    drawMergedHeader(pdf, cx, y, cw.item, headerH * 2, 'ITEM', { fontSize: 5.5, bold: true, bg: '#e8e8e8' });
    cx += cw.item;
    drawMergedHeader(pdf, cx, y, cw.equip, headerH * 2, 'EQUIPAMENTO/FERRAMENTAL', { fontSize: 5.5, bold: true, bg: '#e8e8e8' });
    cx += cw.equip;
    drawMergedHeader(pdf, cx, y, cw.tag, headerH * 2, 'TAG/ SERIAL', { fontSize: 5.5, bold: true, bg: '#e8e8e8' });
    cx += cw.tag;

    const regW = cw.matric + cw.nomeAlmox;
    drawMergedHeader(pdf, cx, y, regW, headerH, 'REGISTRO DE ENTREGA AO\nINTEGRANTE', { fontSize: 4.5, bold: true, bg: '#e8e8e8' });

    const recW = cw.data + cw.rubrica;
    drawMergedHeader(pdf, cx + regW, y, recW, headerH, 'RECEBIMENTO PARA UTILIZAÇÃO', { fontSize: 4.5, bold: true, bg: '#e8e8e8' });

    const devW = cw.codSub + cw.dataDev + cw.nomeAlmoxDev;
    drawMergedHeader(pdf, cx + regW + recW, y, devW, headerH, 'DEVOLUÇÃO', { fontSize: 5, bold: true, bg: '#e8e8e8' });
    const sy = y + headerH;

    cx = startX + cw.item + cw.equip + cw.tag;
    drawCell(pdf, cx, sy, cw.matric, subHeaderH, 'MATRIC.', { fontSize: 5, bold: true, align: 'center', bg: '#f0f0f0' });
    cx += cw.matric;
    drawCell(pdf, cx, sy, cw.nomeAlmox, subHeaderH, 'NOME ALMOXARIFADO', { fontSize: 4, bold: true, align: 'center', bg: '#f0f0f0' });
    cx += cw.nomeAlmox;
    drawCell(pdf, cx, sy, cw.data, subHeaderH, 'DATA', { fontSize: 5, bold: true, align: 'center', bg: '#f0f0f0' });
    cx += cw.data;
    drawCell(pdf, cx, sy, cw.rubrica, subHeaderH, 'RUBRICA INTEGRANTE', { fontSize: 4, bold: true, align: 'center', bg: '#f0f0f0' });
    cx += cw.rubrica;
    drawCell(pdf, cx, sy, cw.codSub, subHeaderH, 'CÓD.\nSUB.', { fontSize: 4, bold: true, align: 'center', bg: '#f0f0f0' });
    cx += cw.codSub;
    drawCell(pdf, cx, sy, cw.dataDev, subHeaderH, 'DATA', { fontSize: 5, bold: true, align: 'center', bg: '#f0f0f0' });
    cx += cw.dataDev;
    drawCell(pdf, cx, sy, cw.nomeAlmoxDev, subHeaderH, 'NOME\nALMOX.', { fontSize: 4, bold: true, align: 'center', bg: '#f0f0f0' });

    return sy + subHeaderH;
  }

  y = drawEquipHeaders(pdf, startX, y, cw);

  const rowH = 14;
  const totalRows = Math.max(lines.length, 39);
  for (let r = 0; r < totalRows; r++) {
    if (y + rowH > pdf.page.height - 80) {
      pdf.addPage();
      y = 30;
      y = drawEquipHeaders(pdf, startX, y, cw);
    }
    const line = lines[r] || {};
    let cx = startX;
    drawCell(pdf, cx, y, cw.item, rowH, String(r + 1), { fontSize: 5.5, align: 'center' }); cx += cw.item;
    drawCell(pdf, cx, y, cw.equip, rowH, line.description_snapshot || '', { fontSize: 5.5 }); cx += cw.equip;
    drawCell(pdf, cx, y, cw.tag, rowH, line.tag_serial || '', { fontSize: 5 }); cx += cw.tag;
    drawCell(pdf, cx, y, cw.matric, rowH, line.badge_id || '', { fontSize: 5, align: 'center' }); cx += cw.matric;
    drawCell(pdf, cx, y, cw.nomeAlmox, rowH, line.warehouse_name || '', { fontSize: 5 }); cx += cw.nomeAlmox;
    drawCell(pdf, cx, y, cw.data, rowH, line.delivery_date || '', { fontSize: 5, align: 'center' }); cx += cw.data;
    drawCell(pdf, cx, y, cw.rubrica, rowH, line.rubric || '', { fontSize: 5 }); cx += cw.rubrica;
    drawCell(pdf, cx, y, cw.codSub, rowH, line.return_sub ? 'X' : '', { fontSize: 5, align: 'center' }); cx += cw.codSub;
    drawCell(pdf, cx, y, cw.dataDev, rowH, line.return_date || '', { fontSize: 5, align: 'center' }); cx += cw.dataDev;
    drawCell(pdf, cx, y, cw.nomeAlmoxDev, rowH, line.warehouse_name || '', { fontSize: 5 });
    y += rowH;
  }

  y += 6;
  pdf.font('Helvetica-Bold').fontSize(7).text('CÓDIGO DE SUBSTITUIÇÃO', startX, y, { width: tableW, align: 'center' });
  y += 10;
  pdf.font('Helvetica').fontSize(5.5);
  pdf.text('[PE] PERDA OU EXTRAVIO  -  [DT] DANIFICADO NO TRABALHO  -  [IU] IMPRÓPRIO PARA O USO  -  [DV] DEVOLUÇÃO  -  [SP] SUBSTITUIÇÃO POR PERDA DA VIDA ÚTIL', startX, y, { width: tableW, align: 'center' });
  y += 12;
  pdf.font('Helvetica-Bold').fontSize(7).text('OBSERVAÇÕES:', startX, y);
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
