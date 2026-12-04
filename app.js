// ==========================================
// ระบบสร้างเอกสารราชการอัจฉริยะ (สกร.) - Standalone GitHub Pages Build
// เริ่มต้นด้วยแบบฟอร์มหนังสือขอตรวจสอบวุฒิการศึกษา + บัญชีรายชื่อ (2 หน้า)
// ==========================================

const STORAGE_KEY = 'sarabun_krumint_templates_v2';
const GARUDA_SRC = './garuda.png';

const DEFAULT_TEMPLATES = [
  {
    id: 'external-verify-letter',
    name: 'หนังสือภายนอก — ขอความอนุเคราะห์ตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษา + บัญชีรายชื่อ',
    shortName: 'หนังสือขอตรวจสอบวุฒิ + บัญชีรายชื่อ',
    category: 'external',
    isSystem: true,
    includeCopyStampDefault: false,
    includeAttachmentList: true,
    attachmentTitle: 'บัญชีรายชื่อนักศึกษาที่ขอตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษา',
    signOffPhrase: 'ขอแสดงความนับถือ',
    fields: [
      { key: 'docNumber', label: 'ที่', type: 'text', defaultValue: 'ศธ 07058.02/' },
      { key: 'agencyName', label: 'ส่วนราชการเจ้าของเรื่อง', type: 'text', defaultValue: 'ศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง' },
      { key: 'agencyAddress', label: 'ที่ตั้งส่วนราชการ', type: 'textarea', defaultValue: '40/4 หมู่ 7 ตำบลคลองสอง อำเภอคลองหลวง\nจังหวัดปทุมธานี 12120' },
      { key: 'docDate', label: 'วัน เดือน ปี', type: 'text', defaultValue: 'สิงหาคม 2569' },
      { key: 'subject', label: 'เรื่อง', type: 'text', defaultValue: 'ขอความอนุเคราะห์ตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษา' },
      { key: 'recipient', label: 'เรียน', type: 'text', defaultValue: 'ผู้อำนวยการโรงเรียนวันครู2502' },
      { key: 'attachments', label: 'สิ่งที่ส่งมาด้วย', type: 'textarea', defaultValue: '1. บัญชีรายชื่อขอตรวจสอบวุฒิการศึกษา          จำนวน 1 ชุด\n2. สำเนาหนังสือสำคัญแสดงวุฒิการศึกษา          จำนวน 1 ชุด' },
      { key: 'responseDays', label: 'กำหนดส่งผลตรวจสอบ', type: 'text', defaultValue: '30 วัน' },
      { key: 'signerName', label: 'ชื่อผู้ลงนาม', type: 'text', defaultValue: 'นางทัศดาพร ลองชัย' },
      { key: 'signerPosition', label: 'ตำแหน่งผู้ลงนาม', type: 'text', defaultValue: 'ผู้อำนวยการศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง' },
      { key: 'footerUnit', label: 'กลุ่ม/งานเจ้าของเรื่อง', type: 'text', defaultValue: 'งานการเรียนรู้เพื่อคุณวุฒิตามระดับ' },
      { key: 'footerPhone', label: 'โทร.', type: 'text', defaultValue: '02-5240645' },
      { key: 'footerEmail', label: 'ไปรษณีย์อิเล็กทรอนิกส์', type: 'text', defaultValue: 'pte.akl_nfedc@dole.go.th' }
    ],
    bodyParagraphs: [
      'ด้วย {{agencyName}} มีความจำเป็นต้องตรวจสอบวุฒิการศึกษาของผู้ที่นำสำเนาหนังสือสำคัญแสดงวุฒิการศึกษามาใช้เป็นหลักฐานการสมัครเข้าเรียนต่อว่าเป็นหนังสือสำคัญแสดงวุฒิการศึกษาที่สถานศึกษาของท่านเป็นผู้ออกให้จริง เพื่อป้องกันการใช้วุฒิการศึกษาปลอม ในการสมัครเป็นนักศึกษา',
      '{{agencyName}} ใคร่ขอความอนุเคราะห์จากท่าน โปรดตรวจสอบสำเนาหนังสือสำคัญแสดงวุฒิการศึกษาดังรายชื่อที่แนบมาพร้อมนี้ ว่าเป็นสำเนาวุฒิการศึกษาที่ออกให้โดยสถานศึกษาของท่าน และมีข้อความตรงตามเอกสารต้นฉบับจริงหรือไม่ โปรดส่งผลการตรวจสอบวุฒิการศึกษา และสำเนาวุฒิการศึกษาที่ผ่านการตรวจสอบให้ทราบภายใน {{responseDays}} นับแต่วันที่ได้รับหนังสือฉบับนี้',
      'จึงเรียนมาเพื่อโปรดพิจารณาให้ความอนุเคราะห์ และขอขอบพระคุณเป็นอย่างสูงมา ณ โอกาสนี้'
    ]
  }
];

let templates = [];
let activeTemplateId = 'external-verify-letter';
let fieldValues = {};
let peopleList = [];
let printMode = 'combined';
let includeAttachment = true;
let includeCopyStamp = false;
let autoBodySync = true;
let customBodyText = '';

// ==========================================
// Storage & Universal JSON Importer
// ==========================================
function loadTemplates() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        templates = parsed;
        return;
      }
    }
  } catch (e) {
    console.warn('loadTemplates error:', e);
  }
  templates = JSON.parse(JSON.stringify(DEFAULT_TEMPLATES));
  saveTemplates();
}

function saveTemplates() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
  } catch (e) {
    console.warn('saveTemplates error:', e);
  }
}

function convertLegacyTemplate(item) {
  if (!item || typeof item !== 'object' || typeof item.name !== 'string') return null;
  if (Array.isArray(item.fields)) {
    return Object.assign({}, item, { isSystem: Boolean(item.isSystem) });
  }
  if (typeof item.bodyTemplate !== 'string') return null;

  const category = item.layout === 'external' ? 'external' : 'memo';
  const customFields = Array.isArray(item.customFields)
    ? item.customFields.map((f, idx) => ({
        key: String(f.key || `custom_${idx + 1}`),
        label: String(f.label || `ช่องข้อมูล ${idx + 1}`),
        type: f.type === 'textarea' ? 'textarea' : 'text',
        defaultValue: String(f.default ?? f.defaultValue ?? '')
      }))
    : [];

  const cleanBody = String(item.bodyTemplate || '')
    .replace(/\{\{org\}\}/g, '{{agencyName}}')
    .replace(/\{\{name\}\}/g, '{{ชื่อ-นามสกุล}}')
    .replace(/\{\{id\}\}/g, '{{รหัสประจำตัว}}')
    .replace(/\{\{degree\}\}/g, '{{วุฒิการศึกษา}}')
    .replace(/\{\{year\}\}/g, '{{ปีที่จบ}}')
    .replace(/\{\{school\}\}/g, '{{สถานศึกษาเดิม}}');

  const paragraphs = cleanBody
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const baseFields = category === 'external'
    ? [
        { key: 'docNumber', label: 'ที่', type: 'text', defaultValue: 'ศธ 07058.02/' },
        { key: 'agencyName', label: 'ส่วนราชการเจ้าของเรื่อง', type: 'text', defaultValue: 'ศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง' },
        { key: 'agencyAddress', label: 'ที่ตั้งส่วนราชการ', type: 'textarea', defaultValue: '40/4 หมู่ 7 ตำบลคลองสอง อำเภอคลองหลวง\nจังหวัดปทุมธานี 12120' }
      ]
    : [
        { key: 'department', label: 'ส่วนราชการ', type: 'text', defaultValue: 'ศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง' },
        { key: 'docNumber', label: 'ที่', type: 'text', defaultValue: 'ศธ 07058.02/' }
      ];

  return {
    id: String(item.id || `imported-${Date.now()}-${Math.floor(Math.random() * 1000)}`),
    name: String(item.name),
    shortName: String(item.shortName || item.name).slice(0, 60),
    category,
    isSystem: false,
    includeCopyStampDefault: Boolean(item.includeCopyStampDefault),
    includeAttachmentList: Boolean(item.includeAttachmentList || cleanBody.includes('{{table}}')),
    attachmentTitle: String(item.attachmentTitle || 'บัญชีรายชื่อนักศึกษาแนบท้าย'),
    signOffPhrase: category === 'external' ? 'ขอแสดงความนับถือ' : '',
    fields: [
      ...baseFields,
      { key: 'docDate', label: 'วัน เดือน ปี', type: 'text', defaultValue: 'สิงหาคม 2569' },
      { key: 'subject', label: 'เรื่อง', type: 'text', defaultValue: String(item.defaultSubject || '') },
      { key: 'recipient', label: 'เรียน', type: 'text', defaultValue: 'ผู้อำนวยการศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง' },
      ...customFields,
      { key: 'signerName', label: 'ชื่อผู้ลงนาม', type: 'text', defaultValue: String(item.defaultSigner || '') },
      { key: 'signerPosition', label: 'ตำแหน่งผู้ลงนาม', type: 'text', defaultValue: String(item.defaultSignerPos || '') }
    ],
    bodyParagraphs: paragraphs.length ? paragraphs : ['{{subject}}']
  };
}

function normalizeImportedJson(parsed) {
  let list = [];
  if (Array.isArray(parsed)) {
    list = parsed;
  } else if (parsed && typeof parsed === 'object') {
    if (Array.isArray(parsed.templates)) {
      list = parsed.templates;
    } else {
      list = [parsed];
    }
  }
  return list.map(convertLegacyTemplate).filter(Boolean);
}

// ==========================================
// Helpers & Parsers
// ==========================================
function getActiveTemplate() {
  return templates.find((t) => t.id === activeTemplateId) || templates[0];
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/ {2,}/g, (match) => ` ${'&nbsp;'.repeat(match.length - 1)}`)
    .replace(/\n/g, '<br/>');
}

function parsePeople(rawText) {
  const tokens = String(rawText || '')
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  return tokens.map((token, idx) => {
    if (token.includes('|')) {
      const parts = token.split('|').map((p) => p.trim());
      return {
        studentCode: parts[0] || '',
        fullName: parts[1] || parts[0] || `รายชื่อที่ ${idx + 1}`,
        qualification: parts[2] || '',
        graduationYear: parts[3] || '',
        previousSchool: parts[4] || '',
        note: parts[5] || ''
      };
    }
    return {
      studentCode: '',
      fullName: token,
      qualification: '',
      graduationYear: '',
      previousSchool: '',
      note: ''
    };
  });
}

function resolveTokens(text, vals, person, tpl) {
  if (!text) return '';
  const map = Object.assign({}, vals, {
    'ส่วนราชการ': vals.department || vals.agencyName || '',
    'หน่วยงาน': vals.agencyName || vals.department || '',
    'ที่': vals.docNumber || '',
    'วันที่': vals.docDate || '',
    'เรื่อง': vals.subject || '',
    'เรียน': vals.recipient || '',
    'ผู้ลงนาม': vals.signerName || '',
    'ตำแหน่งผู้ลงนาม': vals.signerPosition || '',
    'ชื่อ-นามสกุล': (person && person.fullName) || '............................................',
    'ชื่อนามสกุล': (person && person.fullName) || '............................................',
    'รหัสประจำตัว': (person && person.studentCode) || '-',
    'วุฒิการศึกษา': (person && person.qualification) || '-',
    'ปีที่จบ': (person && person.graduationYear) || '-',
    'สถานศึกษาเดิม': (person && person.previousSchool) || '-',
    'หมายเหตุ': (person && person.note) || ''
  });
  if (tpl && Array.isArray(tpl.fields)) {
    tpl.fields.forEach((f) => {
      if (!(f.key in map) && f.defaultValue) map[f.key] = f.defaultValue;
      if (f.label && !(f.label in map)) map[f.label] = vals[f.key] ?? f.defaultValue ?? '';
    });
  }
  const pass = (s) => s.replace(/\{\{([^}]+)\}\}/g, (_, k) => (map[k.trim()] !== undefined ? map[k.trim()] : ''));
  return pass(pass(String(text)));
}

function buildAutoBodyText(tpl, vals, person) {
  return (tpl.bodyParagraphs || [])
    .map((p) => resolveTokens(p, vals, person, tpl))
    .filter((p) => p.trim().length > 0)
    .join('\n\n');
}

function getEffectiveParagraphs(tpl, vals, person) {
  const source = customBodyText && customBodyText.trim().length > 0
    ? customBodyText.split(/\n\s*\n+/)
    : (tpl.bodyParagraphs || []);
  return source
    .map((p) => resolveTokens(p, vals, person, tpl))
    .filter((p) => p.trim().length > 0);
}

// ==========================================
// Preview Rendering (Browser + PDF)
// ==========================================
function renderGarudaHtml(sizeCm) {
  return `<img src="${GARUDA_SRC}" alt="ตราครุฑ" style="height:${sizeCm}cm; width:auto; display:block; margin:0 auto; object-fit:contain;" onerror="this.style.display='none'" />`;
}

function renderExternalPageHtml(tpl, vals, person) {
  const docNumber = resolveTokens(vals.docNumber || '', vals, person, tpl);
  const agencyName = resolveTokens(vals.agencyName || '', vals, person, tpl);
  const agencyAddress = resolveTokens(vals.agencyAddress || '', vals, person, tpl);
  const docDate = resolveTokens(vals.docDate || '', vals, person, tpl);
  const subject = resolveTokens(vals.subject || '', vals, person, tpl);
  const recipient = resolveTokens(vals.recipient || '', vals, person, tpl);
  const attachments = resolveTokens(vals.attachments || '', vals, person, tpl);
  const signerName = resolveTokens(vals.signerName || '', vals, person, tpl);
  const signerPosition = resolveTokens(vals.signerPosition || '', vals, person, tpl);
  const footerUnit = resolveTokens(vals.footerUnit || '', vals, person, tpl);
  const footerPhone = resolveTokens(vals.footerPhone || '', vals, person, tpl);
  const footerEmail = resolveTokens(vals.footerEmail || '', vals, person, tpl);
  const paragraphs = getEffectiveParagraphs(tpl, vals, person);

  return `
  <div class="a4-page a4-page-external">
    <div>
      ${includeCopyStamp ? '<div style="text-align:center; color:#cc1111; font-weight:bold; font-size:26pt; line-height:1; margin-bottom:4pt;">สำเนา</div>' : ''}
      <div class="ext-header-grid">
        <div style="padding-bottom:3pt;">ที่&nbsp;&nbsp;${escapeHtml(docNumber)}</div>
        <div style="display:flex; justify-content:center;">${renderGarudaHtml(3)}</div>
        <div style="padding-bottom:3pt; padding-left:4pt; line-height:1.25;">
          <div>${escapeHtml(agencyName)}</div>
          <div>${escapeHtml(agencyAddress)}</div>
        </div>
      </div>

      <div class="ext-date-row">${escapeHtml(docDate)}</div>

      <div style="display:flex; align-items:baseline; gap:12px; margin-bottom:4pt;">
        <span style="white-space:nowrap;">เรื่อง</span>
        <span style="flex:1;">${escapeHtml(subject)}</span>
      </div>

      <div style="display:flex; align-items:baseline; gap:12px; margin-bottom:4pt;">
        <span style="white-space:nowrap;">เรียน</span>
        <span style="flex:1;">${escapeHtml(recipient)}</span>
      </div>

      ${attachments ? `
      <div style="display:flex; align-items:flex-start; gap:12px; margin-bottom:6pt;">
        <span style="white-space:nowrap;">สิ่งที่ส่งมาด้วย</span>
        <div style="flex:1;">${escapeHtml(attachments)}</div>
      </div>` : ''}

      <div style="margin-top:6pt;">
        ${paragraphs.map((p) => `<p class="doc-indent" style="margin:0 0 6pt 0;">${escapeHtml(p)}</p>`).join('')}
      </div>

      <div class="ext-sign-grid">
        <div></div>
        <div style="text-align:center; line-height:1.3;">
          <div style="margin-bottom:24pt;">${escapeHtml(tpl.signOffPhrase || 'ขอแสดงความนับถือ')}</div>
          <div>(${escapeHtml(signerName || '.............................................')})</div>
          <div>${escapeHtml(signerPosition)}</div>
        </div>
      </div>
    </div>

    <div style="margin-top:22pt; font-size:16pt; line-height:1.3;">
      ${footerUnit ? `<div>${escapeHtml(footerUnit)}</div>` : ''}
      ${footerPhone ? `<div>โทร.&nbsp;&nbsp;${escapeHtml(footerPhone)}</div>` : ''}
      ${footerEmail ? `<div>ไปรษณีย์อิเล็กทรอนิกส์ : ${escapeHtml(footerEmail)}</div>` : ''}
    </div>
  </div>`;
}

function renderMemoPageHtml(tpl, vals, person) {
  const department = resolveTokens(vals.department || vals.agencyName || '', vals, person, tpl);
  const docNumber = resolveTokens(vals.docNumber || '', vals, person, tpl);
  const docDate = resolveTokens(vals.docDate || '', vals, person, tpl);
  const subject = resolveTokens(vals.subject || '', vals, person, tpl);
  const recipient = resolveTokens(vals.recipient || '', vals, person, tpl);
  const signerName = resolveTokens(vals.signerName || '', vals, person, tpl);
  const signerPosition = resolveTokens(vals.signerPosition || '', vals, person, tpl);
  const paragraphs = getEffectiveParagraphs(tpl, vals, person);

  return `
  <div class="a4-page a4-page-memo">
    ${includeCopyStamp ? '<div style="text-align:center; color:#cc1111; font-weight:bold; font-size:24pt; line-height:1; margin-bottom:4pt;">สำเนา</div>' : ''}
    <div style="position:relative; display:flex; align-items:flex-end; justify-content:center; min-height:1.6cm; margin-bottom:10pt;">
      <div style="position:absolute; left:0; bottom:0;">${renderGarudaHtml(1.5)}</div>
      <div style="font-size:29pt; font-weight:bold; line-height:1;">บันทึกข้อความ</div>
    </div>

    <div style="margin-bottom:3pt;"><b>ส่วนราชการ</b>&nbsp;&nbsp;${escapeHtml(department)}</div>
    <div style="display:grid; grid-template-columns:52% 48%; margin-bottom:3pt;">
      <div><b>ที่</b>&nbsp;&nbsp;${escapeHtml(docNumber)}</div>
      <div><b>วันที่</b>&nbsp;&nbsp;${escapeHtml(docDate)}</div>
    </div>
    <div style="border-bottom:1px solid #111; padding-bottom:4pt; margin-bottom:8pt;">
      <b>เรื่อง</b>&nbsp;&nbsp;${escapeHtml(subject)}
    </div>
    <div style="margin-bottom:8pt;"><b>เรียน</b>&nbsp;&nbsp;${escapeHtml(recipient)}</div>

    <div>
      ${paragraphs.map((p) => `<p class="doc-indent" style="margin:0 0 8pt 0;">${escapeHtml(p)}</p>`).join('')}
    </div>

    <div style="display:grid; grid-template-columns:42% 58%; margin-top:26pt;">
      <div></div>
      <div style="text-align:center; line-height:1.4;">
        <div>(ลงชื่อ)......................................................</div>
        <div style="margin-top:4pt;">(${escapeHtml(signerName || '.............................................')})</div>
        <div>${escapeHtml(signerPosition)}</div>
      </div>
    </div>
  </div>`;
}

function renderAttachmentPageHtml(tpl, vals, rows) {
  const agencyName = resolveTokens(vals.agencyName || vals.department || '', vals, rows[0], tpl);
  const title = tpl.attachmentTitle || 'บัญชีรายชื่อนักศึกษาที่ขอตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษา';
  const effectiveRows = rows.length > 0
    ? rows
    : [{ studentCode: '', fullName: '', qualification: '', graduationYear: '', note: '' }];

  const rowsHtml = effectiveRows.map((p, idx) => `
    <tr>
      <td style="border:1px solid #111; padding:4pt 6pt; text-align:center;">${idx + 1}</td>
      <td style="border:1px solid #111; padding:4pt 6pt; text-align:center;">${escapeHtml(p.studentCode || '-')}</td>
      <td style="border:1px solid #111; padding:4pt 6pt;">${escapeHtml(p.fullName || '')}</td>
      <td style="border:1px solid #111; padding:4pt 6pt; text-align:center;">${escapeHtml(p.qualification || '-')}</td>
      <td style="border:1px solid #111; padding:4pt 6pt; text-align:center;">${escapeHtml(p.graduationYear || '-')}</td>
      <td style="border:1px solid #111; padding:4pt 6pt;">${escapeHtml(p.note || '')}</td>
    </tr>`).join('');

  return `
  <div class="a4-page a4-page-attachment">
    <div style="text-align:center; margin-bottom:10pt; line-height:1.35;">
      <div style="font-size:16pt; font-weight:bold;">${escapeHtml(agencyName)}</div>
      <div style="font-size:16pt; font-weight:bold;">${escapeHtml(title)}</div>
    </div>

    <table style="width:100%; border-collapse:collapse; margin-bottom:14pt; font-size:16pt; line-height:1.3;">
      <thead>
        <tr>
          <th style="border:1px solid #111; padding:5pt; width:7%; text-align:center; font-weight:bold;">ที่</th>
          <th style="border:1px solid #111; padding:5pt; width:15%; text-align:center; font-weight:bold;">รหัสประจำตัว</th>
          <th style="border:1px solid #111; padding:5pt; width:33%; text-align:center; font-weight:bold;">ชื่อ – นามสกุล</th>
          <th style="border:1px solid #111; padding:5pt; width:17%; text-align:center; font-weight:bold;">วุฒิการศึกษา</th>
          <th style="border:1px solid #111; padding:5pt; width:11%; text-align:center; font-weight:bold;">ปีที่จบ</th>
          <th style="border:1px solid #111; padding:5pt; width:17%; text-align:center; font-weight:bold;">หมายเหตุ</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div style="padding-left:14mm; margin-bottom:18pt; font-size:16pt;">
      <div style="display:flex; align-items:center; gap:12px; margin-bottom:6pt;">
        <span class="square-checkbox"></span>
        <span>สำเร็จการศึกษาจริง และเป็นวุฒิการศึกษาที่ถูกต้องทุกรายการ จำนวน ............ ราย</span>
      </div>
      <div style="display:flex; align-items:center; gap:12px;">
        <span class="square-checkbox"></span>
        <span>เป็นเอกสารที่ไม่ถูกต้อง จำนวน ............ ราย (โปรดระบุรายละเอียดในช่องหมายเหตุ)</span>
      </div>
    </div>

    <div style="margin-bottom:22pt; font-size:16pt;">ตรวจสอบ และตรวจทานถูกต้องแล้ว</div>

    <div style="display:grid; grid-template-columns:20% 80%; margin-bottom:28pt; font-size:16pt; line-height:1.4;">
      <div></div>
      <div>
        <div style="margin-bottom:16pt;">
          <div style="white-space:nowrap;">(ลงชื่อ) .................................................... นายทะเบียน</div>
          <div style="padding-left:34pt;">(..................................................)</div>
        </div>
        <div>
          <div style="white-space:nowrap;">(ลงชื่อ) .................................................... หัวหน้าสถานศึกษา</div>
          <div style="padding-left:34pt;">(..................................................)</div>
        </div>
      </div>
    </div>

    <div style="text-align:center; font-size:16pt; margin-top:20pt;">โปรดประทับตราสถาบันด้วยจึงสมบูรณ์</div>
  </div>`;
}

function renderPreview() {
  const tpl = getActiveTemplate();
  if (!tpl) return;
  const pages = [];

  if (printMode === 'individual' && peopleList.length > 0) {
    peopleList.forEach((person) => {
      pages.push(tpl.category === 'memo'
        ? renderMemoPageHtml(tpl, fieldValues, person)
        : renderExternalPageHtml(tpl, fieldValues, person));
      if (includeAttachment) {
        pages.push(renderAttachmentPageHtml(tpl, fieldValues, [person]));
      }
    });
  } else {
    pages.push(tpl.category === 'memo'
      ? renderMemoPageHtml(tpl, fieldValues, peopleList[0])
      : renderExternalPageHtml(tpl, fieldValues, peopleList[0]));
    if (includeAttachment) {
      pages.push(renderAttachmentPageHtml(tpl, fieldValues, peopleList));
    }
  }

  document.getElementById('a4PreviewRoot').innerHTML = pages.join('');
  document.getElementById('previewMetaLabel').textContent =
    `ตัวอย่างกระดาษ A4 · ${peopleList.length} รายชื่อ · ${pages.length} หน้า`;
}

// ==========================================
// Word (.doc) Export Helpers
// ==========================================
async function loadGarudaDataUrl() {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 220;
        canvas.height = Math.round(220 * (img.naturalHeight / Math.max(1, img.naturalWidth)));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve('');
      }
    };
    img.onerror = () => resolve('');
    img.src = GARUDA_SRC;
  });
}

function buildExternalWordHtml(tpl, vals, person, garudaPng) {
  const docNumber = resolveTokens(vals.docNumber || '', vals, person, tpl);
  const agencyName = resolveTokens(vals.agencyName || '', vals, person, tpl);
  const agencyAddress = resolveTokens(vals.agencyAddress || '', vals, person, tpl);
  const docDate = resolveTokens(vals.docDate || '', vals, person, tpl);
  const subject = resolveTokens(vals.subject || '', vals, person, tpl);
  const recipient = resolveTokens(vals.recipient || '', vals, person, tpl);
  const attachments = resolveTokens(vals.attachments || '', vals, person, tpl);
  const signerName = resolveTokens(vals.signerName || '', vals, person, tpl);
  const signerPosition = resolveTokens(vals.signerPosition || '', vals, person, tpl);
  const footerUnit = resolveTokens(vals.footerUnit || '', vals, person, tpl);
  const footerPhone = resolveTokens(vals.footerPhone || '', vals, person, tpl);
  const footerEmail = resolveTokens(vals.footerEmail || '', vals, person, tpl);
  const paragraphs = getEffectiveParagraphs(tpl, vals, person);

  return `
  <div style="font-family:'TH Sarabun New','Sarabun',sans-serif; font-size:16pt; line-height:1.3; color:#111;">
    ${includeCopyStamp ? '<div style="text-align:center; color:#cc0000; font-size:24pt; font-weight:bold; margin-bottom:2pt;">สำเนา</div>' : ''}
    <table style="width:100%; table-layout:fixed; border-collapse:collapse;">
      <tr>
        <td style="width:37.5%; vertical-align:bottom; padding-bottom:4pt;">ที่&nbsp;&nbsp;${escapeHtml(docNumber)}</td>
        <td style="width:18.75%; text-align:center; vertical-align:top;">
          ${garudaPng ? `<img src="${garudaPng}" width="108" height="100" />` : ''}
        </td>
        <td style="width:43.75%; vertical-align:bottom; padding-bottom:4pt; padding-left:4pt;">
          ${escapeHtml(agencyName)}<br/>${escapeHtml(agencyAddress)}
        </td>
      </tr>
    </table>
    <p style="margin:8pt 0 8pt 47%;">${escapeHtml(docDate)}</p>
    <p style="margin:4pt 0;">เรื่อง&nbsp;&nbsp;&nbsp;${escapeHtml(subject)}</p>
    <p style="margin:4pt 0;">เรียน&nbsp;&nbsp;&nbsp;${escapeHtml(recipient)}</p>
    ${attachments ? `
    <table style="width:100%; border-collapse:collapse; margin:4pt 0 8pt 0; font-size:16pt;">
      <tr>
        <td style="width:19%; vertical-align:top;">สิ่งที่ส่งมาด้วย</td>
        <td style="width:81%; vertical-align:top;">${escapeHtml(attachments)}</td>
      </tr>
    </table>` : ''}
    ${paragraphs.map((p) => `<p style="margin:0 0 6pt 0; text-indent:2.5cm; text-align:left;">${escapeHtml(p)}</p>`).join('')}
    <table style="width:100%; border-collapse:collapse; margin-top:16pt; font-size:16pt;">
      <tr>
        <td style="width:22%;"></td>
        <td style="width:78%; text-align:center;">
          <p style="margin:0 0 24pt 0;">${escapeHtml(tpl.signOffPhrase || 'ขอแสดงความนับถือ')}</p>
          <p style="margin:0;">(${escapeHtml(signerName || '.............................................')})</p>
          <p style="margin:2pt 0 0 0;">${escapeHtml(signerPosition)}</p>
        </td>
      </tr>
    </table>
    <div style="margin-top:24pt; font-size:16pt; line-height:1.3;">
      ${footerUnit ? `<div>${escapeHtml(footerUnit)}</div>` : ''}
      ${footerPhone ? `<div>โทร.&nbsp;&nbsp;${escapeHtml(footerPhone)}</div>` : ''}
      ${footerEmail ? `<div>ไปรษณีย์อิเล็กทรอนิกส์ : ${escapeHtml(footerEmail)}</div>` : ''}
    </div>
  </div>`;
}

function buildMemoWordHtml(tpl, vals, person, garudaPng) {
  const department = resolveTokens(vals.department || vals.agencyName || '', vals, person, tpl);
  const docNumber = resolveTokens(vals.docNumber || '', vals, person, tpl);
  const docDate = resolveTokens(vals.docDate || '', vals, person, tpl);
  const subject = resolveTokens(vals.subject || '', vals, person, tpl);
  const recipient = resolveTokens(vals.recipient || '', vals, person, tpl);
  const signerName = resolveTokens(vals.signerName || '', vals, person, tpl);
  const signerPosition = resolveTokens(vals.signerPosition || '', vals, person, tpl);
  const paragraphs = getEffectiveParagraphs(tpl, vals, person);

  return `
  <div style="font-family:'TH Sarabun New','Sarabun',sans-serif; font-size:16pt; line-height:1.3; color:#111;">
    ${includeCopyStamp ? '<div style="text-align:center; color:#cc0000; font-size:22pt; font-weight:bold; margin-bottom:4pt;">สำเนา</div>' : ''}
    <table style="width:100%; border-collapse:collapse;">
      <tr>
        <td style="width:20%; vertical-align:bottom;">${garudaPng ? `<img src="${garudaPng}" width="54" height="50" />` : ''}</td>
        <td style="width:80%; text-align:center; vertical-align:bottom; font-size:29pt; font-weight:bold; padding-right:15%;">บันทึกข้อความ</td>
      </tr>
    </table>
    <p style="margin:8pt 0 2pt 0;"><b>ส่วนราชการ</b>&nbsp;&nbsp;${escapeHtml(department)}</p>
    <table style="width:100%; border-collapse:collapse; margin-bottom:2pt;">
      <tr>
        <td style="width:52%; padding:0;"><b>ที่</b>&nbsp;&nbsp;${escapeHtml(docNumber)}</td>
        <td style="width:48%; padding:0;"><b>วันที่</b>&nbsp;&nbsp;${escapeHtml(docDate)}</td>
      </tr>
    </table>
    <p style="margin:2pt 0 6pt 0; border-bottom:1pt solid #111; padding-bottom:4pt;"><b>เรื่อง</b>&nbsp;&nbsp;${escapeHtml(subject)}</p>
    <p style="margin:8pt 0 6pt 0;"><b>เรียน</b>&nbsp;&nbsp;${escapeHtml(recipient)}</p>
    ${paragraphs.map((p) => `<p style="margin:0 0 8pt 0; text-indent:2.5cm; text-align:left;">${escapeHtml(p)}</p>`).join('')}
    <table style="width:100%; border-collapse:collapse; margin-top:22pt;">
      <tr>
        <td style="width:45%;"></td>
        <td style="width:55%; text-align:center;">
          <p style="margin:0;">(ลงชื่อ).......................................................</p>
          <p style="margin:4pt 0 0 0;">(${escapeHtml(signerName || '.............................................')})</p>
          <p style="margin:2pt 0 0 0;">${escapeHtml(signerPosition)}</p>
        </td>
      </tr>
    </table>
  </div>`;
}

function buildAttachmentWordHtml(tpl, vals, rows) {
  const agencyName = resolveTokens(vals.agencyName || vals.department || '', vals, rows[0], tpl);
  const title = tpl.attachmentTitle || 'บัญชีรายชื่อนักศึกษาที่ขอตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษา';
  const effectiveRows = rows.length > 0
    ? rows
    : [{ studentCode: '', fullName: '', qualification: '', graduationYear: '', note: '' }];

  const rowsHtml = effectiveRows.map((p, idx) => `
    <tr>
      <td style="border:1pt solid #111; padding:4pt 6pt; text-align:center;">${idx + 1}</td>
      <td style="border:1pt solid #111; padding:4pt 6pt; text-align:center;">${escapeHtml(p.studentCode || '-')}</td>
      <td style="border:1pt solid #111; padding:4pt 6pt;">${escapeHtml(p.fullName || '')}</td>
      <td style="border:1pt solid #111; padding:4pt 6pt; text-align:center;">${escapeHtml(p.qualification || '-')}</td>
      <td style="border:1pt solid #111; padding:4pt 6pt; text-align:center;">${escapeHtml(p.graduationYear || '-')}</td>
      <td style="border:1pt solid #111; padding:4pt 6pt;">${escapeHtml(p.note || '')}</td>
    </tr>`).join('');

  return `
  <div style="font-family:'TH Sarabun New','Sarabun',sans-serif; font-size:16pt; line-height:1.35; color:#111;">
    <div style="text-align:center; margin-bottom:10pt;">
      <div style="font-size:16pt; font-weight:bold;">${escapeHtml(agencyName)}</div>
      <div style="font-size:16pt; font-weight:bold;">${escapeHtml(title)}</div>
    </div>
    <table style="width:100%; border-collapse:collapse; margin-bottom:14pt; font-size:16pt;">
      <thead>
        <tr>
          <th style="border:1pt solid #111; padding:5pt; width:7%; text-align:center;">ที่</th>
          <th style="border:1pt solid #111; padding:5pt; width:15%; text-align:center;">รหัสประจำตัว</th>
          <th style="border:1pt solid #111; padding:5pt; width:33%; text-align:center;">ชื่อ – นามสกุล</th>
          <th style="border:1pt solid #111; padding:5pt; width:17%; text-align:center;">วุฒิการศึกษา</th>
          <th style="border:1pt solid #111; padding:5pt; width:11%; text-align:center;">ปีที่จบ</th>
          <th style="border:1pt solid #111; padding:5pt; width:17%; text-align:center;">หมายเหตุ</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <table style="width:100%; border-collapse:collapse; margin:8pt 0 14pt 0; font-size:16pt;">
      <tr>
        <td style="width:36pt; padding:3pt 0 3pt 18pt; vertical-align:middle;">
          <table style="border-collapse:collapse;"><tr><td style="width:11pt; height:11pt; border:1pt solid #111; font-size:1pt; line-height:11pt;">&nbsp;</td></tr></table>
        </td>
        <td style="padding:3pt 0; vertical-align:middle;">สำเร็จการศึกษาจริง และเป็นวุฒิการศึกษาที่ถูกต้องทุกรายการ จำนวน ............ ราย</td>
      </tr>
      <tr>
        <td style="width:36pt; padding:3pt 0 3pt 18pt; vertical-align:middle;">
          <table style="border-collapse:collapse;"><tr><td style="width:11pt; height:11pt; border:1pt solid #111; font-size:1pt; line-height:11pt;">&nbsp;</td></tr></table>
        </td>
        <td style="padding:3pt 0; vertical-align:middle;">เป็นเอกสารที่ไม่ถูกต้อง จำนวน ............ ราย (โปรดระบุรายละเอียดในช่องหมายเหตุ)</td>
      </tr>
    </table>
    <p style="margin:10pt 0 24pt 0;">ตรวจสอบ และตรวจทานถูกต้องแล้ว</p>
    <table style="width:100%; border-collapse:collapse; margin-top:16pt; font-size:16pt;">
      <tr>
        <td style="width:22%;"></td>
        <td style="width:78%; text-align:left; padding-left:14pt;">
          <p style="margin:0; white-space:nowrap;">(ลงชื่อ) .................................................... นายทะเบียน</p>
          <p style="margin:4pt 0 20pt 34pt;">(..................................................)</p>
          <p style="margin:0; white-space:nowrap;">(ลงชื่อ) .................................................... หัวหน้าสถานศึกษา</p>
          <p style="margin:4pt 0 0 34pt;">(..................................................)</p>
        </td>
      </tr>
    </table>
    <p style="text-align:center; margin-top:24pt;">โปรดประทับตราสถาบันด้วยจึงสมบูรณ์</p>
  </div>`;
}

async function exportToWord() {
  const tpl = getActiveTemplate();
  if (!tpl) return;
  const garudaPng = await loadGarudaDataUrl();
  const sections = [];

  if (printMode === 'individual' && peopleList.length > 0) {
    peopleList.forEach((person) => {
      sections.push(tpl.category === 'memo'
        ? buildMemoWordHtml(tpl, fieldValues, person, garudaPng)
        : buildExternalWordHtml(tpl, fieldValues, person, garudaPng));
      if (includeAttachment) {
        sections.push(buildAttachmentWordHtml(tpl, fieldValues, [person]));
      }
    });
  } else {
    sections.push(tpl.category === 'memo'
      ? buildMemoWordHtml(tpl, fieldValues, peopleList[0], garudaPng)
      : buildExternalWordHtml(tpl, fieldValues, peopleList[0], garudaPng));
    if (includeAttachment) {
      sections.push(buildAttachmentWordHtml(tpl, fieldValues, peopleList));
    }
  }

  const joined = sections
    .map((html, idx) => (idx === 0 ? html : `<br clear="all" style="page-break-before:always" />${html}`))
    .join('\n');

  const docHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office"
xmlns:w="urn:schemas-microsoft-com:office:word"
xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8" /><title>${escapeHtml(tpl.shortName || tpl.name)}</title>
<style>
  @page Section1 { size: 21cm 29.7cm; margin: 1.5cm 2cm 2cm 3cm; mso-paper-source: 0; }
  div.Section1 { page: Section1; }
  body { font-family: 'TH Sarabun New', 'Sarabun', sans-serif; font-size: 16pt; }
</style></head>
<body><div class="Section1">${joined}</div></body></html>`;

  const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = (tpl.shortName || 'document').replace(/[^\w\u0E00-\u0E7F-]+/g, '_');
  a.href = url;
  a.download = `${safeName}_${new Date().toISOString().slice(0, 10)}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ==========================================
// UI Setup & Event Binding
// ==========================================
function renderTemplateDropdown() {
  const select = document.getElementById('templateSelect');
  select.innerHTML = templates.map((t) => `
    <option value="${escapeHtml(t.id)}">[${t.category === 'memo' ? 'บันทึกข้อความ' : 'หนังสือภายนอก'}] ${escapeHtml(t.shortName || t.name)}</option>
  `).join('');
  if (!templates.some((t) => t.id === activeTemplateId) && templates[0]) {
    activeTemplateId = templates[0].id;
  }
  select.value = activeTemplateId;
}

function renderDynamicFields() {
  const tpl = getActiveTemplate();
  if (!tpl) return;
  const container = document.getElementById('dynamicFieldsContainer');
  container.innerHTML = '';

  (tpl.fields || []).forEach((f) => {
    const wrapper = document.createElement('div');
    const label = document.createElement('label');
    label.className = 'block text-xs font-medium text-slate-600 mb-1';
    label.textContent = f.label;
    wrapper.appendChild(label);

    const el = f.type === 'textarea' ? document.createElement('textarea') : document.createElement('input');
    if (f.type === 'textarea') {
      el.rows = 2;
    } else {
      el.type = 'text';
    }
    el.className = 'w-full text-xs bg-white border border-slate-300 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600';
    el.value = fieldValues[f.key] ?? '';
    el.addEventListener('input', (e) => {
      fieldValues[f.key] = e.target.value;
      if (autoBodySync) {
        customBodyText = buildAutoBodyText(tpl, fieldValues, peopleList[0]);
        document.getElementById('customBodyTextarea').value = customBodyText;
      }
      renderPreview();
    });
    wrapper.appendChild(el);
    container.appendChild(wrapper);
  });
}

function selectTemplate(tplId) {
  activeTemplateId = tplId;
  const tpl = getActiveTemplate();
  if (!tpl) return;
  fieldValues = {};
  (tpl.fields || []).forEach((f) => {
    fieldValues[f.key] = f.defaultValue || '';
  });
  includeAttachment = Boolean(tpl.includeAttachmentList);
  includeCopyStamp = Boolean(tpl.includeCopyStampDefault);
  autoBodySync = true;
  customBodyText = buildAutoBodyText(tpl, fieldValues, peopleList[0]);

  document.getElementById('includeAttachmentChk').checked = includeAttachment;
  document.getElementById('includeCopyStampChk').checked = includeCopyStamp;
  document.getElementById('autoBodySyncChk').checked = true;
  document.getElementById('customBodyTextarea').value = customBodyText;

  renderDynamicFields();
  renderPreview();
}

function renderManageList() {
  const box = document.getElementById('manageTemplatesList');
  box.innerHTML = templates.map((t) => `
    <div class="p-3 bg-white flex items-center justify-between gap-3">
      <div class="min-w-0">
        <div class="font-semibold text-slate-800 truncate">${escapeHtml(t.name)}</div>
        <div class="text-[11px] text-slate-500">${t.category === 'memo' ? 'บันทึกข้อความ' : 'หนังสือภายนอก'} · ${t.isSystem ? 'แบบฟอร์มเริ่มต้น' : 'นำเข้า / สร้างเอง'}</div>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <button type="button" data-use-id="${escapeHtml(t.id)}" class="px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-md font-medium cursor-pointer">ใช้งาน</button>
        ${t.isSystem ? '' : `<button type="button" data-del-id="${escapeHtml(t.id)}" class="px-2.5 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-md font-medium cursor-pointer">ลบ</button>`}
      </div>
    </div>
  `).join('');

  box.querySelectorAll('[data-use-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-use-id');
      document.getElementById('templateSelect').value = id;
      selectTemplate(id);
      closeModal();
    });
  });

  box.querySelectorAll('[data-del-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-del-id');
      templates = templates.filter((t) => t.id !== id);
      saveTemplates();
      renderTemplateDropdown();
      renderManageList();
      if (activeTemplateId === id && templates[0]) {
        selectTemplate(templates[0].id);
      }
    });
  });
}

function openModal() {
  renderManageList();
  const modal = document.getElementById('manageModal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeModal() {
  const modal = document.getElementById('manageModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function applyZoom(val) {
  const wrap = document.getElementById('previewZoomWrap');
  wrap.style.transform = `scale(${val})`;
  wrap.style.width = `${100 / val}%`;
  document.getElementById('zoomLabel').textContent = `${Math.round(val * 100)}%`;
}

document.addEventListener('DOMContentLoaded', () => {
  loadTemplates();
  renderTemplateDropdown();

  const initialPeopleText = '9318|เด็กหญิง ณัฐมน ขันธสิทธิ์|ประถมศึกษา|2567|โรงเรียนวันครู2502';
  const peopleEl = document.getElementById('peopleInput');
  peopleEl.value = initialPeopleText;
  peopleList = parsePeople(initialPeopleText);
  document.getElementById('peopleSummary').textContent = `ตรวจพบ ${peopleList.length} รายชื่อ`;

  selectTemplate(templates[0].id);

  const initialZoom = window.innerWidth < 768 ? 0.5 : 0.78;
  document.getElementById('zoomRange').value = String(initialZoom);
  applyZoom(initialZoom);

  document.getElementById('templateSelect').addEventListener('change', (e) => {
    selectTemplate(e.target.value);
  });

  peopleEl.addEventListener('input', (e) => {
    peopleList = parsePeople(e.target.value);
    document.getElementById('peopleSummary').textContent = `ตรวจพบ ${peopleList.length} รายชื่อ`;
    if (autoBodySync) {
      customBodyText = buildAutoBodyText(getActiveTemplate(), fieldValues, peopleList[0]);
      document.getElementById('customBodyTextarea').value = customBodyText;
    }
    renderPreview();
  });

  document.querySelectorAll('input[name="printMode"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      printMode = e.target.value;
      renderPreview();
    });
  });

  document.getElementById('includeAttachmentChk').addEventListener('change', (e) => {
    includeAttachment = e.target.checked;
    renderPreview();
  });

  document.getElementById('includeCopyStampChk').addEventListener('change', (e) => {
    includeCopyStamp = e.target.checked;
    renderPreview();
  });

  document.getElementById('autoBodySyncChk').addEventListener('change', (e) => {
    autoBodySync = e.target.checked;
    if (autoBodySync) {
      customBodyText = buildAutoBodyText(getActiveTemplate(), fieldValues, peopleList[0]);
      document.getElementById('customBodyTextarea').value = customBodyText;
      renderPreview();
    }
  });

  document.getElementById('refreshBodyBtn').addEventListener('click', () => {
    autoBodySync = true;
    document.getElementById('autoBodySyncChk').checked = true;
    customBodyText = buildAutoBodyText(getActiveTemplate(), fieldValues, peopleList[0]);
    document.getElementById('customBodyTextarea').value = customBodyText;
    renderPreview();
  });

  document.getElementById('customBodyTextarea').addEventListener('input', (e) => {
    autoBodySync = false;
    document.getElementById('autoBodySyncChk').checked = false;
    customBodyText = e.target.value;
    renderPreview();
  });

  document.getElementById('zoomRange').addEventListener('input', (e) => {
    applyZoom(parseFloat(e.target.value));
  });

  document.getElementById('downloadDocBtn').addEventListener('click', exportToWord);
  document.getElementById('printPdfBtn').addEventListener('click', () => window.print());
  document.getElementById('openManageBtn').addEventListener('click', openModal);
  document.getElementById('closeManageModalBtn').addEventListener('click', closeModal);

  document.getElementById('importJsonInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        const imported = normalizeImportedJson(parsed);
        if (imported.length === 0) {
          alert('ไม่พบโครงสร้างแบบฟอร์มที่รองรับในไฟล์ JSON นี้');
          return;
        }
        const map = new Map(templates.map((t) => [t.id, t]));
        imported.forEach((t) => map.set(t.id, t));
        templates = Array.from(map.values());
        saveTemplates();
        renderTemplateDropdown();
        renderManageList();
        selectTemplate(imported[0].id);
        alert(`นำเข้าแบบฟอร์มสำเร็จ ${imported.length} รายการ`);
      } catch (err) {
        alert('ไฟล์ JSON ไม่ถูกต้อง: ' + err.message);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  });

  document.getElementById('exportJsonBtn').addEventListener('click', () => {
    const payload = { templates, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sarabun_templates_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  document.getElementById('resetDefaultBtn').addEventListener('click', () => {
    if (!confirm('ต้องการรีเซ็ตกลับไปใช้เฉพาะแบบฟอร์ม 2 หน้าเริ่มต้นใช่หรือไม่?')) return;
    templates = JSON.parse(JSON.stringify(DEFAULT_TEMPLATES));
    saveTemplates();
    renderTemplateDropdown();
    renderManageList();
    selectTemplate(templates[0].id);
  });

  document.getElementById('saveNewTplBtn').addEventListener('click', () => {
    const name = document.getElementById('newTplName').value.trim();
    const category = document.getElementById('newTplCategory').value;
    const subject = document.getElementById('newTplSubject').value.trim();
    const bodyRaw = document.getElementById('newTplBody').value.trim();
    if (!name || !bodyRaw) {
      alert('กรุณากรอกชื่อแบบฟอร์มและเนื้อหาเอกสาร');
      return;
    }
    const newTpl = convertLegacyTemplate({
      id: `custom-${Date.now()}`,
      name,
      layout: category,
      defaultSubject: subject,
      bodyTemplate: bodyRaw
    });
    templates.push(newTpl);
    saveTemplates();
    renderTemplateDropdown();
    renderManageList();
    selectTemplate(newTpl.id);
    document.getElementById('newTplName').value = '';
    document.getElementById('newTplSubject').value = '';
    document.getElementById('newTplBody').value = '';
  });
});
