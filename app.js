// ==========================================
// ระบบสร้างเอกสารราชการอัจฉริยะ (สกร.)
// - ฝัง Web App URL สำหรับซิงค์ Google Sheets อัตโนมัติทุกเครื่องแล้ว
// - โหมดหมึกดำสนิท (#000000) ทั้งตัวหนังสือและเส้นตาราง เพื่อความคมชัดสูงสุดเวลาปริ้น
// - ปลดล็อคจัดอิสระทั้งหน้าอัตโนมัติ (ไม่มีล็อค) เมื่อกด "💾 บันทึกฟอร์ม (ล็อค)" ค่อยล็อคฟอร์ม
// - ปุ่ม "📥 นำเข้าข้อมูลลงฟอร์ม" เติมเฉพาะรายชื่อลงตาราง (ล็อคความกว้าง) + เรื่อง/เรียน โดยไม่เขียนทับเนื้อหาที่จัดไว้
// - ล็อคจุดตัดบรรทัดจากหน้าจอก่อนสั่งพิมพ์ทุกครั้ง (กันบรรทัดขยับเวลาสั่งพิมพ์/PDF)
// ==========================================

const STORAGE_KEY_TEMPLATES = 'sarabun_krumint_templates_v3';
const STORAGE_KEY_SITE = 'sarabun_krumint_site_config_v3';
const STORAGE_KEY_PEOPLE = 'sarabun_krumint_people_v1';
const STORAGE_KEY_SAVED_PAGES = 'sarabun_krumint_saved_pages_v1';
const STORAGE_KEY_APPS_SCRIPT_URL = 'sarabun_krumint_apps_script_url_v1';
const GARUDA_SRC = './garuda.png';

// Web App URL จาก Google Apps Script (ซิงค์อัตโนมัติทุกเครื่อง)
const DEFAULT_APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwYyDF0mzJbW_X2S02RhQcLuGkG8b-Bar727bA2vltM5QlsYhcHpbrCn7zk_q1auh12/exec';

const DEFAULT_LAYOUT_CONFIG = {
  fontSizePt: 16,
  lineHeight: 1.28,
  marginTopCm: 2.5,
  marginRightCm: 2.0,
  marginBottomCm: 2.0,
  marginLeftCm: 3.0,
  memoMarginTopCm: 1.8,
  attachmentMarginTopCm: 2.2,
  attachmentMarginLeftCm: 2.5,
  indentMm: 25,
  paragraphGapPt: 6,
  agencyTopCm: 2.25,
  dateLeftPct: 42,
  labelGapPx: 12,
  signLeftPct: 22,
  signGapPt: 38,
  footerTopPt: 20,
  closingLetterSpacingPx: -0.35,
  closingNoWrap: true
};

const MASTER_COLUMNS = [
  { key: 'prefix', label: 'คำนำหน้า', minWidth: '100px' },
  { key: 'firstName', label: 'ชื่อ', minWidth: '150px' },
  { key: 'lastName', label: 'นามสกุล', minWidth: '150px' },
  { key: 'recipient', label: 'เรียนใคร', minWidth: '210px' },
  { key: 'subject', label: 'เรื่อง', minWidth: '210px' },
  { key: 'studentCode', label: 'รหัส', minWidth: '110px' },
  { key: 'qualification', label: 'วุฒิ', minWidth: '130px' },
  { key: 'graduationYear', label: 'ปีจบ', minWidth: '90px' },
  { key: 'previousSchool', label: 'สถานศึกษาเดิม', minWidth: '180px' },
  { key: 'note', label: 'หมายเหตุ', minWidth: '150px' }
];

const DEFAULT_ATTACHMENT_COLUMNS = [
  { key: '__index', label: 'ที่', width: 7, align: 'center' },
  { key: 'studentCode', label: 'รหัสประจำตัว', width: 15, align: 'center' },
  { key: 'fullName', label: 'ชื่อ – นามสกุล', width: 33, align: 'left' },
  { key: 'qualification', label: 'วุฒิการศึกษา', width: 17, align: 'center' },
  { key: 'graduationYear', label: 'ปีที่จบ', width: 11, align: 'center' },
  { key: 'note', label: 'หมายเหตุ', width: 17, align: 'left' }
];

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
    layoutConfig: Object.assign({}, DEFAULT_LAYOUT_CONFIG),
    customLineStyles: {},
    savedFormHtml: '',
    tableColumns: [
      { key: 'prefix', label: 'คำนำหน้า' },
      { key: 'firstName', label: 'ชื่อ' },
      { key: 'lastName', label: 'นามสกุล' },
      { key: 'recipient', label: 'เรียนใคร' },
      { key: 'subject', label: 'เรื่อง' },
      { key: 'studentCode', label: 'รหัส' },
      { key: 'qualification', label: 'วุฒิ' },
      { key: 'graduationYear', label: 'ปีจบ' },
      { key: 'previousSchool', label: 'สถานศึกษาเดิม' },
      { key: 'note', label: 'หมายเหตุ' }
    ],
    attachmentColumns: DEFAULT_ATTACHMENT_COLUMNS.map((c) => Object.assign({}, c)),
    fields: [
      { key: 'docNumber', label: 'ที่', type: 'text', defaultValue: 'ศธ 07058.02/' },
      { key: 'agencyName', label: 'ส่วนราชการเจ้าของเรื่อง', type: 'text', defaultValue: 'ศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง' },
      { key: 'agencyAddress', label: 'ที่ตั้งส่วนราชการ', type: 'textarea', defaultValue: '40/4 หมู่ 7 ตำบลคลองสอง อำเภอคลองหลวง\nจังหวัดปทุมธานี 12120' },
      { key: 'docDate', label: 'วัน เดือน ปี', type: 'text', defaultValue: 'สิงหาคม 2569' },
      { key: 'subject', label: 'เรื่อง (ค่าเริ่มต้น)', type: 'text', defaultValue: 'ขอความอนุเคราะห์ตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษา' },
      { key: 'recipient', label: 'เรียน (ค่าเริ่มต้น)', type: 'text', defaultValue: 'ผู้อำนวยการโรงเรียนวันครู2502' },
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
  },
  {
    id: 'memo-general-person',
    name: 'บันทึกข้อความ — รายงาน / ส่งตัวนักศึกษา (อ้างอิงรายชื่อจากตาราง Excel)',
    shortName: 'บันทึกข้อความตามรายชื่อ',
    category: 'memo',
    isSystem: true,
    includeCopyStampDefault: false,
    includeAttachmentList: false,
    attachmentTitle: 'บัญชีรายชื่อแนบท้ายบันทึกข้อความ',
    signOffPhrase: '',
    layoutConfig: Object.assign({}, DEFAULT_LAYOUT_CONFIG),
    customLineStyles: {},
    savedFormHtml: '',
    tableColumns: [
      { key: 'prefix', label: 'คำนำหน้า' },
      { key: 'firstName', label: 'ชื่อ' },
      { key: 'lastName', label: 'นามสกุล' },
      { key: 'recipient', label: 'เรียนใคร' },
      { key: 'subject', label: 'เรื่อง' },
      { key: 'studentCode', label: 'รหัส' },
      { key: 'qualification', label: 'วุฒิ' },
      { key: 'note', label: 'หมายเหตุ' }
    ],
    attachmentColumns: DEFAULT_ATTACHMENT_COLUMNS.map((c) => Object.assign({}, c)),
    fields: [
      { key: 'department', label: 'ส่วนราชการ', type: 'text', defaultValue: 'ศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง งานการเรียนรู้เพื่อคุณวุฒิตามระดับ' },
      { key: 'docNumber', label: 'ที่', type: 'text', defaultValue: 'ศธ 07058.02/' },
      { key: 'docDate', label: 'วันที่', type: 'text', defaultValue: 'สิงหาคม 2569' },
      { key: 'subject', label: 'เรื่อง (ค่าเริ่มต้น)', type: 'text', defaultValue: 'ขอรายงานข้อมูลนักศึกษา' },
      { key: 'recipient', label: 'เรียน (ค่าเริ่มต้น)', type: 'text', defaultValue: 'ผู้อำนวยการศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง' },
      { key: 'signerName', label: 'ชื่อผู้ลงนาม', type: 'text', defaultValue: 'นางทัศดาพร ลองชัย' },
      { key: 'signerPosition', label: 'ตำแหน่งผู้ลงนาม', type: 'text', defaultValue: 'ผู้อำนวยการศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง' }
    ],
    bodyParagraphs: [
      'ด้วยข้าพเจ้าขอนำส่งข้อมูลของ {{คำนำหน้า}}{{ชื่อ}} {{นามสกุล}} รหัสนักศึกษา {{รหัส}} ระดับวุฒิการศึกษา {{วุฒิ}} เพื่อประกอบการพิจารณาดำเนินการในส่วนที่เกี่ยวข้องต่อไป',
      'จึงเรียนมาเพื่อโปรดพิจารณา'
    ]
  }
];

const DEFAULT_SITE_CONFIG = {
  siteTitle: 'ระบบสร้างเอกสารราชการอัจฉริยะ',
  siteSubtitle: 'TH Sarabun New 16pt · จัดอิสระทั้งหน้า เสร็จแล้วกด "💾 บันทึกฟอร์ม" เพื่อล็อค',
  bannerText: '',
  adminPassword: 'admin1234',
  buttons: [
    {
      id: 'btn_verify_doc',
      label: '📄 หนังสือตรวจสอบวุฒิ',
      actionType: 'select_template',
      targetValue: 'external-verify-letter',
      color: 'blue',
      visible: true
    },
    {
      id: 'btn_memo_doc',
      label: '📝 บันทึกข้อความ',
      actionType: 'select_template',
      targetValue: 'memo-general-person',
      color: 'violet',
      visible: true
    },
    {
      id: 'btn_open_excel',
      label: '📊 กรอกตารางรายชื่อ',
      actionType: 'open_excel',
      targetValue: '',
      color: 'emerald',
      visible: true
    }
  ]
};

// State หลัก
let templates = [];
let siteConfig = JSON.parse(JSON.stringify(DEFAULT_SITE_CONFIG));
let activeTemplateId = 'external-verify-letter';
let fieldValues = {};
let workingLayoutConfig = Object.assign({}, DEFAULT_LAYOUT_CONFIG);

let peopleList = [
  {
    prefix: 'เด็กหญิง',
    firstName: 'ณัฐมน',
    lastName: 'ขันธสิทธิ์',
    recipient: 'ผู้อำนวยการโรงเรียนวันครู2502',
    subject: 'ขอความอนุเคราะห์ตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษา',
    studentCode: '9318',
    qualification: 'ประถมศึกษา',
    graduationYear: '2567',
    previousSchool: 'โรงเรียนวันครู2502',
    note: '',
    customData: {}
  }
];

let draftPeopleList = [];
let excelModalOpen = false;
let excelHasUnsavedChanges = false;

let printMode = 'combined';
let includeAttachment = true;
let includeCopyStamp = false;
let autoBodySync = true;
let customBodyText = '';
let isAdminMode = false;

let isWordEditMode = true;
let isManualLayoutActive = false;
let isLayoutPanelOpen = false;
let currentZoomScale = 0.78;
let lastActiveBlockEl = null;
let lastActiveTableCellEl = null;
let printFrozenSnapshots = null;

function formatNowTime() {
  return new Date().toLocaleTimeString('th-TH', { hour12: false });
}

// ==========================================
// 1. การจัดการข้อมูล & Google Sheets Apps Script Sync
// ==========================================

function getActiveAppsScriptUrl() {
  if (DEFAULT_APPS_SCRIPT_URL && DEFAULT_APPS_SCRIPT_URL.trim().startsWith('http')) {
    return DEFAULT_APPS_SCRIPT_URL.trim();
  }
  try {
    const saved = localStorage.getItem(STORAGE_KEY_APPS_SCRIPT_URL);
    if (saved && saved.trim().startsWith('http')) return saved.trim();
  } catch (e) {
    console.warn('read apps script url error:', e);
  }
  return '';
}

function updateSyncBadge(state, customText) {
  const badge = document.getElementById('syncStatusBadge');
  const modalStatus = document.getElementById('cloudModalStatus');
  const refreshBtn = document.getElementById('syncRefreshBtn');
  const hasUrl = Boolean(getActiveAppsScriptUrl());

  if (refreshBtn) {
    if (hasUrl) refreshBtn.classList.remove('hidden');
    else refreshBtn.classList.add('hidden');
  }

  let text = customText;
  let cls = 'text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700';

  if (state === 'connected') {
    text = text || '🟢 ซิงค์ Google Sheets แล้ว';
    cls = 'text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40';
  } else if (state === 'syncing') {
    text = text || '⏳ กำลังซิงค์กับชีต...';
    cls = 'text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/40';
  } else if (state === 'error') {
    text = text || '🔴 เชื่อมต่อชีตไม่สำเร็จ';
    cls = 'text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-400/40';
  } else {
    text = text || '🟡 โหมดเครื่องนี้ (Offline)';
  }

  if (badge) {
    badge.textContent = text;
    badge.className = cls;
  }
  if (modalStatus) {
    modalStatus.textContent = hasUrl ? (state === 'error' ? '🔴 เชื่อมต่อชีตมีปัญหา' : '🟢 เชื่อมต่อชีตแล้ว') : '🟡 ยังไม่ได้ใส่ Web App URL';
  }
}

async function pullStateFromCloud(showNotice = false) {
  const url = getActiveAppsScriptUrl();
  if (!url) {
    updateSyncBadge('offline');
    return false;
  }

  updateSyncBadge('syncing', '⏳ กำลังดึงข้อมูลจากชีต...');
  try {
    const sep = url.includes('?') ? '&' : '?';
    const res = await fetch(`${url}${sep}t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store'
    });
    const data = await res.json();
    if (!data || !data.ok) {
      throw new Error((data && data.error) || 'รูปแบบข้อมูลตอบกลับไม่ถูกต้อง');
    }

    if (!data.siteConfig && !data.templates) {
      await pushStateToCloud(false);
      updateSyncBadge('connected', '🟢 เชื่อมต่อ Google Sheets แล้ว');
      if (showNotice) alert('เชื่อมต่อสำเร็จ! อัปโหลดข้อมูลตั้งต้นขึ้น Google Sheets เรียบร้อยแล้ว');
      return true;
    }

    if (data.siteConfig && typeof data.siteConfig === 'object') {
      siteConfig = Object.assign({}, DEFAULT_SITE_CONFIG, data.siteConfig);
      localStorage.setItem(STORAGE_KEY_SITE, JSON.stringify(siteConfig));
      applySiteConfigToUI();
    }

    if (Array.isArray(data.templates) && data.templates.length > 0) {
      templates = data.templates.map(ensureTemplateDefaults);
      localStorage.setItem(STORAGE_KEY_TEMPLATES, JSON.stringify(templates));
      renderTemplateDropdown();
      const exists = templates.some((t) => t.id === activeTemplateId);
      selectTemplate(exists ? activeTemplateId : templates[0].id);
      if (isAdminMode) renderAdminDesignerData();
    }

    updateSyncBadge('connected', '🟢 ซิงค์ Google Sheets แล้ว');
    if (showNotice) alert('ดึงข้อมูลล่าสุดจาก Google Sheets เรียบร้อยแล้ว');
    return true;
  } catch (err) {
    console.warn('pullStateFromCloud error:', err);
    updateSyncBadge('error');
    if (showNotice) alert('ดึงข้อมูลจากชีตไม่สำเร็จ: ' + err.message);
    return false;
  }
}

async function pushStateToCloud(showNotice = false) {
  const url = getActiveAppsScriptUrl();
  if (!url) return false;

  updateSyncBadge('syncing', '⏳ กำลังบันทึกขึ้นชีต...');
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        siteConfig,
        templates
      })
    });
    const data = await res.json();
    if (!data || !data.ok) {
      throw new Error((data && data.error) || 'บันทึกไม่สำเร็จ');
    }
    updateSyncBadge('connected', '🟢 บันทึกขึ้นชีตแล้ว');
    if (showNotice) alert('บันทึกฟอร์มขึ้น Google Sheets เรียบร้อยแล้ว');
    return true;
  } catch (err) {
    console.warn('pushStateToCloud error:', err);
    updateSyncBadge('error', '🔴 บันทึกขึ้นชีตไม่สำเร็จ');
    if (showNotice) alert('บันทึกขึ้นชีตไม่สำเร็จ: ' + err.message);
    return false;
  }
}

function ensureTemplateDefaults(tpl) {
  if (!tpl) return tpl;
  if (!Array.isArray(tpl.tableColumns) || tpl.tableColumns.length === 0) {
    tpl.tableColumns = MASTER_COLUMNS.map((c) => ({ key: c.key, label: c.label }));
  }
  if (!Array.isArray(tpl.attachmentColumns) || tpl.attachmentColumns.length === 0) {
    tpl.attachmentColumns = DEFAULT_ATTACHMENT_COLUMNS.map((c) => Object.assign({}, c));
  }
  tpl.layoutConfig = Object.assign({}, DEFAULT_LAYOUT_CONFIG, tpl.layoutConfig || {});
  if (!tpl.customLineStyles || typeof tpl.customLineStyles !== 'object') {
    tpl.customLineStyles = {};
  }
  if (typeof tpl.savedFormHtml !== 'string') {
    tpl.savedFormHtml = '';
  }
  return tpl;
}

function getTemplateLayoutConfig(tpl) {
  return Object.assign({}, DEFAULT_LAYOUT_CONFIG, (tpl && tpl.layoutConfig) || {});
}

function getAttachmentColumns(tpl) {
  if (tpl && Array.isArray(tpl.attachmentColumns) && tpl.attachmentColumns.length > 0) {
    return tpl.attachmentColumns;
  }
  return DEFAULT_ATTACHMENT_COLUMNS;
}

function loadLocalState() {
  try {
    const rawTpl = localStorage.getItem(STORAGE_KEY_TEMPLATES);
    if (rawTpl) {
      const parsed = JSON.parse(rawTpl);
      if (Array.isArray(parsed) && parsed.length > 0) {
        templates = parsed.map(ensureTemplateDefaults);
      }
    }
  } catch (e) {
    console.warn('loadTemplates error:', e);
  }
  if (templates.length === 0) {
    templates = JSON.parse(JSON.stringify(DEFAULT_TEMPLATES)).map(ensureTemplateDefaults);
    localStorage.setItem(STORAGE_KEY_TEMPLATES, JSON.stringify(templates));
  }

  try {
    const rawSite = localStorage.getItem(STORAGE_KEY_SITE);
    if (rawSite) {
      const parsedSite = JSON.parse(rawSite);
      if (parsedSite && typeof parsedSite === 'object') {
        siteConfig = Object.assign({}, DEFAULT_SITE_CONFIG, parsedSite);
      }
    }
  } catch (e) {
    console.warn('loadSiteConfig error:', e);
  }

  try {
    const rawPeople = localStorage.getItem(STORAGE_KEY_PEOPLE);
    if (rawPeople) {
      const parsedPeople = JSON.parse(rawPeople);
      if (Array.isArray(parsedPeople) && parsedPeople.length > 0) {
        peopleList = parsedPeople;
      }
    }
  } catch (e) {
    console.warn('loadPeople error:', e);
  }
}

function savePeopleLocal() {
  try {
    localStorage.setItem(STORAGE_KEY_PEOPLE, JSON.stringify(peopleList));
  } catch (e) {
    console.warn('savePeopleLocal error:', e);
  }
}

function saveTemplates(syncCloud = true) {
  try {
    localStorage.setItem(STORAGE_KEY_TEMPLATES, JSON.stringify(templates));
  } catch (e) {
    console.warn('saveTemplates error:', e);
  }
  if (syncCloud) pushStateToCloud(false);
}

function saveSiteConfig(syncCloud = true) {
  try {
    localStorage.setItem(STORAGE_KEY_SITE, JSON.stringify(siteConfig));
  } catch (e) {
    console.warn('saveSiteConfig error:', e);
  }
  applySiteConfigToUI();
  if (syncCloud) pushStateToCloud(false);
}

function getSavedPagesMap() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SAVED_PAGES);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function setFormSaveStatus(state, text) {
  const badge = document.getElementById('formSaveStatusBadge');
  if (!badge) return;
  if (state === 'dirty') {
    badge.textContent = text || '🔓 กำลังจัดอิสระ — กด "💾 บันทึกฟอร์ม" เพื่อล็อค';
    badge.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300';
  } else if (state === 'saved') {
    badge.textContent = text || `🔒 ล็อคฟอร์มแล้ว (${formatNowTime()})`;
    badge.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300';
  } else {
    badge.textContent = text || '🔓 จัดอิสระทั้งหน้า (ยังไม่ล็อค)';
    badge.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200';
  }
}

function setDataApplyStatus(text, isPending = false) {
  const el = document.getElementById('dataApplyStatusText');
  if (!el) return;
  el.textContent = text || '';
  el.className = isPending
    ? 'text-[11px] text-center font-semibold text-amber-700'
    : 'text-[11px] text-center font-semibold text-emerald-700';
}

function captureCustomLineStylesFromDom(tpl) {
  if (!tpl) return;
  const styles = {};
  const pageZero = document.querySelector('#a4PreviewRoot .a4-page');
  if (pageZero) {
    pageZero.querySelectorAll('[data-slot]').forEach((el) => {
      const slot = el.getAttribute('data-slot');
      if (slot) styles[slot] = el.getAttribute('style') || '';
    });
  }
  const attPage = document.querySelector('#a4PreviewRoot .a4-page[data-page-type="attachment"]');
  if (attPage) {
    attPage.querySelectorAll('[data-slot]').forEach((el) => {
      const slot = el.getAttribute('data-slot');
      if (slot) styles[slot] = el.getAttribute('style') || '';
    });
  }
  if (Object.keys(styles).length > 0) {
    tpl.customLineStyles = Object.assign({}, tpl.customLineStyles || {}, styles);
  }
}

// ==========================================
// 1.5 ปุ่มเดียว: 💾 บันทึกฟอร์ม (ล็อคฟอร์มทันทีหลังบันทึก)
// ==========================================

async function saveUnifiedForm() {
  const tpl = getActiveTemplate();
  if (!tpl) return;

  (tpl.fields || []).forEach((f) => {
    if (f.key in fieldValues) {
      f.defaultValue = fieldValues[f.key];
    }
  });
  if (!autoBodySync && customBodyText.trim()) {
    tpl.bodyParagraphs = customBodyText.split(/\n\s*\n+/).map((p) => p.trim()).filter(Boolean);
  }
  tpl.includeAttachmentList = includeAttachment;
  tpl.includeCopyStampDefault = includeCopyStamp;

  readLayoutPanelInputs();
  tpl.layoutConfig = Object.assign({}, workingLayoutConfig);

  captureCustomLineStylesFromDom(tpl);

  const pages = Array.from(document.querySelectorAll('#a4PreviewRoot .a4-page'));
  const cleanContainer = document.createElement('div');
  if (pages.length > 0) {
    const maxPages = printMode === 'individual' ? (includeAttachment ? 2 : 1) : pages.length;
    for (let i = 0; i < Math.min(maxPages, pages.length); i++) {
      const c = pages[i].cloneNode(true);
      c.removeAttribute('contenteditable');
      c.classList.remove('is-word-editing');
      c.querySelectorAll('.active-free-line').forEach((el) => el.classList.remove('active-free-line'));
      c.querySelectorAll('.active-free-cell').forEach((el) => el.classList.remove('active-free-cell'));
      cleanContainer.appendChild(c);
    }
  }
  const cleanHtml = cleanContainer.innerHTML;
  tpl.savedFormHtml = cleanHtml;
  isManualLayoutActive = true;
  isWordEditMode = false;

  const map = getSavedPagesMap();
  const timeStr = formatNowTime();
  map[tpl.id] = { html: cleanHtml, savedAt: timeStr };
  try {
    localStorage.setItem(STORAGE_KEY_SAVED_PAGES, JSON.stringify(map));
  } catch (e) {
    console.warn('saveManualSnapshot error:', e);
  }

  saveTemplates(false);
  updateWordEditStatusUI();
  setFormSaveStatus('saved', `🔒 บันทึกและล็อคฟอร์มแล้ว (${timeStr})`);

  if (getActiveAppsScriptUrl()) {
    await pushStateToCloud(false);
    alert(`บันทึกและล็อคฟอร์ม "${tpl.shortName || tpl.name}" ลงเครื่อง + Google Sheets เรียบร้อยแล้ว (${timeStr})\n\nจากนี้สามารถเลือกรายชื่อ Excel แล้วกดปุ่ม "📥 นำเข้าข้อมูลลงฟอร์ม" ได้เลยโดยฟอร์มไม่ขยับครับ`);
  } else {
    alert(`บันทึกและล็อคฟอร์ม "${tpl.shortName || tpl.name}" เรียบร้อยแล้ว (${timeStr})\n\nจากนี้สามารถเลือกรายชื่อ Excel แล้วกดปุ่ม "📥 นำเข้าข้อมูลลงฟอร์ม" ได้เลยโดยฟอร์มไม่ขยับครับ`);
  }
}

// ==========================================
// 1.6 ปุ่มที่ 2: 📥 นำเข้าข้อมูลลงฟอร์ม (คงรูปฟอร์มที่ล็อคไว้ 100%)
// ==========================================

function resolveColumnKeyFromHeaderText(headerText, attCols, colIdx) {
  const txt = (headerText || '').trim();
  if (/^ที่$|^ลำดับ/.test(txt)) return '__index';
  if (/รหัส/.test(txt)) return 'studentCode';
  if (/ชื่อ/.test(txt)) return 'fullName';
  if (/วุฒิ|ระดับ/.test(txt)) return 'qualification';
  if (/ปี/.test(txt)) return 'graduationYear';
  if (/เรียน/.test(txt)) return 'recipient';
  if (/เรื่อง/.test(txt)) return 'subject';
  if (/โรงเรียน|สถานศึกษา/.test(txt)) return 'previousSchool';
  if (/หมายเหตุ/.test(txt)) return 'note';
  if (attCols[colIdx] && attCols[colIdx].key) return attCols[colIdx].key;
  return '';
}

function replaceTbodyRowsPreservingTableDesign(tableEl, rowsList, tpl) {
  if (!tableEl) return;
  const attCols = getAttachmentColumns(tpl);
  const headerCells = tableEl.rows[0] ? Array.from(tableEl.rows[0].cells) : [];
  let tbody = tableEl.querySelector('tbody');
  if (!tbody) {
    tbody = document.createElement('tbody');
    tableEl.appendChild(tbody);
  }

  // ล็อคความกว้างคอลัมน์เดิมของตารางด้วย table-layout: fixed เพื่อไม่ให้ชื่อยาวๆ มาดันตารางขยับ
  const tblW = tableEl.getBoundingClientRect().width || 600;
  headerCells.forEach((hCell) => {
    if (!hCell.style.width) {
      const pct = Math.max(5, Math.round((hCell.getBoundingClientRect().width / tblW) * 100));
      hCell.style.width = `${pct}%`;
    }
  });
  tableEl.style.tableLayout = 'fixed';
  tableEl.style.width = '100%';

  const sampleRow = tbody.rows[0] || tableEl.rows[1] || tableEl.rows[0];
  const colStyles = headerCells.map((hCell, cIdx) => {
    const refTd = sampleRow && sampleRow.cells[cIdx] ? sampleRow.cells[cIdx] : hCell;
    const align = refTd?.style?.textAlign || (cIdx === 0 || cIdx === 1 ? 'center' : 'left');
    const border = refTd?.style?.border || '1px solid #000000';
    const pt = refTd?.style?.paddingTop || '4pt';
    const pb = refTd?.style?.paddingBottom || '4pt';
    const pl = refTd?.style?.paddingLeft || '6pt';
    const pr = refTd?.style?.paddingRight || '6pt';
    const fs = refTd?.style?.fontSize || `${workingLayoutConfig.fontSizePt || 16}pt`;
    const lh = refTd?.style?.lineHeight || String(workingLayoutConfig.lineHeight || 1.28);
    const va = refTd?.style?.verticalAlign || 'middle';
    const key = resolveColumnKeyFromHeaderText(hCell.innerText, attCols, cIdx);
    return {
      key,
      cssText: `border:${border}; padding-top:${pt}; padding-bottom:${pb}; padding-left:${pl}; padding-right:${pr}; text-align:${align}; font-size:${fs}; line-height:${lh}; vertical-align:${va}; color:#000000; word-wrap:break-word;`
    };
  });

  const effectiveRows = rowsList.length > 0 ? rowsList : [createEmptyRow()];
  tbody.innerHTML = effectiveRows.map((person, rIdx) => {
    const tds = colStyles.map((cs) => {
      const val = cs.key ? getAttachmentCellDisplayValue(person, cs.key, rIdx) : '';
      return `<td style="${cs.cssText}">${val ? escapeHtml(val) : '&nbsp;'}</td>`;
    }).join('');
    return `<tr>${tds}</tr>`;
  }).join('');
}

function updatePrefixedSlotPreserveSpacing(slotEl, labelWord, newValue) {
  if (!slotEl || !newValue) return;
  const curHtml = slotEl.innerHTML;
  const m = curHtml.match(new RegExp(`^((?:<[^>]+>)*${labelWord}(?:<[^>]+>|&nbsp;|\\s)*)`));
  const prefixHtml = m ? m[1] : `${labelWord}&nbsp;&nbsp;&nbsp;`;
  slotEl.innerHTML = `${prefixHtml}${escapeHtml(newValue)}`;
}

// ใช้ตอนกด "📥 นำเข้าข้อมูลลงฟอร์ม" -> แตะเฉพาะ เรื่อง/เรียน (ถ้ากรอกใน Excel) และย่อหน้าที่มีตัวแปรบุคคล {{...}} เท่านั้น
// ห้ามเขียนทับเนื้อหา/ที่/วันที่/ลงนาม/ส่วนติดต่อที่คุณจัดไว้บนกระดาษ!
function applyExcelPersonToPage1PreservingLayout(pageEl, tpl, vals, person) {
  if (!pageEl || !tpl || !person) return;
  const eff = getEffectiveValuesForPerson(vals, person);

  // 1) อัปเดต "เรื่อง" เฉพาะถ้าในแถว Excel มีกรอกคอลัมน์เรื่องไว้
  if (person.subject && person.subject.trim()) {
    const subjectVal = resolveTokens(person.subject.trim(), eff, person, tpl);
    const subjSlot = pageEl.querySelector('[data-slot="subject_0"]');
    if (subjSlot) {
      updatePrefixedSlotPreserveSpacing(subjSlot, 'เรื่อง', subjectVal);
    } else {
      const subjReg = pageEl.querySelector('[data-doc-region="subject"]');
      if (subjReg) subjReg.innerHTML = tpl.category === 'memo' ? `<b>เรื่อง</b>&nbsp;&nbsp;${escapeHtml(subjectVal)}` : escapeHtml(subjectVal);
    }
  }

  // 2) อัปเดต "เรียน" เฉพาะถ้าในแถว Excel มีกรอกคอลัมน์เรียนใครไว้
  if (person.recipient && person.recipient.trim()) {
    const recVal = resolveTokens(person.recipient.trim(), eff, person, tpl);
    const recSlot = pageEl.querySelector('[data-slot="recipient_0"]');
    if (recSlot) {
      updatePrefixedSlotPreserveSpacing(recSlot, 'เรียน', recVal);
    } else {
      const recReg = pageEl.querySelector('[data-doc-region="recipient"]');
      if (recReg) recReg.innerHTML = tpl.category === 'memo' ? `<b>เรียน</b>&nbsp;&nbsp;${escapeHtml(recVal)}` : escapeHtml(recVal);
    }
  }

  // 3) ย่อหน้าเนื้อหา: แทนที่เฉพาะย่อหน้าที่มีตัวแปรบุคคล ({{ชื่อ}}, {{นามสกุล}}, {{รหัส}}, {{วุฒิ}}, ฯลฯ) เท่านั้น!
  const personTokenRegex = /\{\{(คำนำหน้า|ชื่อ|นามสกุล|ชื่อ-นามสกุล|ชื่อนามสกุล|รหัส|รหัสประจำตัว|วุฒิ|วุฒิการศึกษา|ปีจบ|ปีที่จบ|สถานศึกษาเดิม|โรงเรียน|หมายเหตุ|เรียนใคร|เรื่อง)\}\}/;
  const sourceParagraphs = !autoBodySync && customBodyText && customBodyText.trim().length > 0
    ? customBodyText.split(/\n\s*\n+/)
    : (tpl.bodyParagraphs || []);

  const bodyReg = pageEl.querySelector('[data-doc-region="body"]');
  if (bodyReg) {
    const existingPs = Array.from(bodyReg.children);
    sourceParagraphs.forEach((rawP, i) => {
      if (personTokenRegex.test(rawP) && existingPs[i]) {
        existingPs[i].innerHTML = escapeHtml(resolveTokens(rawP, eff, person, tpl));
        if (existingPs[i].dataset.justifyMode) {
          applyThaiJustifyToBlock(existingPs[i], existingPs[i].dataset.justifyMode === 'full');
        }
      }
    });
  } else {
    let bIdx = 0;
    sourceParagraphs.forEach((rawP) => {
      const hasPersonToken = personTokenRegex.test(rawP);
      const rawLines = rawP.split('\n');
      rawLines.forEach((rawLn) => {
        const slotEl = pageEl.querySelector(`[data-slot="body_${bIdx}"]`);
        if (slotEl && hasPersonToken) {
          const jMode = slotEl.dataset.justifyMode;
          slotEl.innerHTML = escapeHtml(resolveTokens(rawLn, eff, person, tpl));
          if (jMode) {
            applyThaiJustifyToBlock(slotEl, jMode === 'full');
          }
        }
        bIdx++;
      });
    });
  }
}

// ใช้ตอนผู้ใช้พิมพ์แก้ไขช่องกรอกด้านซ้ายโดยตรง (Side Panel Input)
function updatePage1DataFromSidebar(pageEl, tpl, vals, person) {
  if (!pageEl || !tpl) return;
  const cfg = workingLayoutConfig;
  const eff = getEffectiveValuesForPerson(vals, person);

  const setSlotHtmlKeepStyle = (slotName, newHtml) => {
    const el = pageEl.querySelector(`[data-slot="${slotName}"]`);
    if (el) el.innerHTML = newHtml;
  };

  const docNum = resolveTokens(eff.docNumber || '', eff, person, tpl);
  const docNumEl = pageEl.querySelector('[data-slot="docNum_0"], [data-doc-region="docNumber"]');
  if (docNumEl) {
    updatePrefixedSlotPreserveSpacing(docNumEl, 'ที่', docNum);
  }

  const docDate = resolveTokens(eff.docDate || '', eff, person, tpl);
  const docDateEl = pageEl.querySelector('[data-slot="docDate_0"], [data-doc-region="docDate"]');
  if (docDateEl) {
    if (tpl.category === 'memo') updatePrefixedSlotPreserveSpacing(docDateEl, 'วันที่', docDate);
    else docDateEl.innerHTML = escapeHtml(docDate);
  }

  const subject = resolveTokens(eff.subject || '', eff, person, tpl);
  const subjSlot = pageEl.querySelector('[data-slot="subject_0"]');
  if (subjSlot) {
    updatePrefixedSlotPreserveSpacing(subjSlot, 'เรื่อง', subject);
  } else {
    const subjReg = pageEl.querySelector('[data-doc-region="subject"]');
    if (subjReg) subjReg.innerHTML = tpl.category === 'memo' ? `<b>เรื่อง</b>&nbsp;&nbsp;${escapeHtml(subject)}` : escapeHtml(subject);
  }

  const recipient = resolveTokens(eff.recipient || '', eff, person, tpl);
  const recSlot = pageEl.querySelector('[data-slot="recipient_0"]');
  if (recSlot) {
    updatePrefixedSlotPreserveSpacing(recSlot, 'เรียน', recipient);
  } else {
    const recReg = pageEl.querySelector('[data-doc-region="recipient"]');
    if (recReg) recReg.innerHTML = tpl.category === 'memo' ? `<b>เรียน</b>&nbsp;&nbsp;${escapeHtml(recipient)}` : escapeHtml(recipient);
  }

  const paragraphs = getEffectiveParagraphs(tpl, eff, person);
  const bodyReg = pageEl.querySelector('[data-doc-region="body"]');
  if (bodyReg) {
    const existingPs = Array.from(bodyReg.children);
    paragraphs.forEach((pText, i) => {
      if (existingPs[i]) {
        existingPs[i].innerHTML = escapeHtml(pText);
        if (existingPs[i].dataset.justifyMode) {
          applyThaiJustifyToBlock(existingPs[i], existingPs[i].dataset.justifyMode === 'full');
        }
      }
    });
  } else {
    let bIdx = 0;
    paragraphs.forEach((pText) => {
      const lines = pText.split('\n');
      lines.forEach((ln) => {
        const slotEl = pageEl.querySelector(`[data-slot="body_${bIdx}"]`);
        if (slotEl) {
          const jMode = slotEl.dataset.justifyMode;
          slotEl.innerHTML = escapeHtml(ln);
          if (jMode) {
            applyThaiJustifyToBlock(slotEl, jMode === 'full');
          }
        }
        bIdx++;
      });
    });
  }

  const signerName = resolveTokens(eff.signerName || '', eff, person, tpl);
  const signerPos = resolveTokens(eff.signerPosition || '', eff, person, tpl);
  setSlotHtmlKeepStyle('signer_1', `(${escapeHtml(signerName || '.............................................')})`);
  setSlotHtmlKeepStyle('signer_2', escapeHtml(signerPos));
}

function injectDataIntoForm() {
  const tpl = getActiveTemplate();
  if (!tpl) return;

  const root = document.getElementById('a4PreviewRoot');
  const savedHtml = tpl.savedFormHtml || getSavedPagesMap()[tpl.id]?.html || '';

  let templatePage1 = root.querySelector('.a4-page[data-page-type="external"], .a4-page[data-page-type="memo"]');
  let templatePage2 = root.querySelector('.a4-page[data-page-type="attachment"]');

  if ((!templatePage1 || (!templatePage2 && includeAttachment)) && savedHtml) {
    const tmp = document.createElement('div');
    tmp.innerHTML = savedHtml;
    if (!templatePage1) templatePage1 = tmp.querySelector('.a4-page[data-page-type="external"], .a4-page[data-page-type="memo"]');
    if (!templatePage2) templatePage2 = tmp.querySelector('.a4-page[data-page-type="attachment"]');
  }

  if (printMode === 'individual' && peopleList.length > 0) {
    if (!templatePage1) {
      renderPreview(true, true);
      setDataApplyStatus(`✅ นำเข้า ${peopleList.length} รายชื่อลงฟอร์มแล้ว`);
      return;
    }

    const baseP1 = templatePage1.cloneNode(true);
    let baseP2 = templatePage2 ? templatePage2.cloneNode(true) : null;
    if (includeAttachment && !baseP2) {
      const tmp = document.createElement('div');
      tmp.innerHTML = renderAttachmentPageHtml(tpl, fieldValues, [peopleList[0]], 1);
      baseP2 = tmp.firstElementChild;
    }

    const newFrag = document.createDocumentFragment();
    peopleList.forEach((person) => {
      const p1 = baseP1.cloneNode(true);
      p1.setAttribute('data-page-idx', String(newFrag.children.length));
      newFrag.appendChild(p1);
      applyExcelPersonToPage1PreservingLayout(p1, tpl, fieldValues, person);

      if (includeAttachment && baseP2) {
        const p2 = baseP2.cloneNode(true);
        p2.setAttribute('data-page-idx', String(newFrag.children.length));
        const attTbl = p2.querySelector('table');
        replaceTbodyRowsPreservingTableDesign(attTbl, [person], tpl);
        newFrag.appendChild(p2);
      }
    });

    root.innerHTML = '';
    root.appendChild(newFrag);
    root.querySelectorAll('.a4-page[data-page-type="external"], .a4-page[data-page-type="memo"]').forEach((p) => {
      p.querySelectorAll('[data-justify-mode]').forEach((blk) => {
        applyThaiJustifyToBlock(blk, blk.dataset.justifyMode === 'full');
      });
    });
  } else {
    if (!templatePage1) {
      renderPreview(true, true);
    } else {
      applyExcelPersonToPage1PreservingLayout(templatePage1, tpl, fieldValues, peopleList[0]);

      if (includeAttachment) {
        if (!templatePage2) {
          const tmp = document.createElement('div');
          tmp.innerHTML = renderAttachmentPageHtml(tpl, fieldValues, peopleList, 1);
          templatePage2 = tmp.firstElementChild;
          root.appendChild(templatePage2);
        } else {
          const attTbl = templatePage2.querySelector('table');
          replaceTbodyRowsPreservingTableDesign(attTbl, peopleList, tpl);
        }
      } else if (templatePage2) {
        templatePage2.remove();
      }
    }
  }

  const totalPages = root.querySelectorAll('.a4-page').length;
  document.getElementById('previewMetaLabel').textContent =
    `ตัวอย่างกระดาษ A4 · ${peopleList.length} รายชื่อ · ${totalPages} หน้า`;
  updateWordEditStatusUI();
  setDataApplyStatus(`✅ นำเข้า ${peopleList.length} รายชื่อลงฟอร์มเรียบร้อย (คงรูปฟอร์มเดิม 100% · ${formatNowTime()})`);
}

// ==========================================
// 2. การแปลงแบบฟอร์ม JSON & ตัวแปรเอกสาร
// ==========================================

function convertLegacyTemplate(item) {
  if (!item || typeof item !== 'object' || typeof item.name !== 'string') return null;
  if (Array.isArray(item.fields)) {
    return ensureTemplateDefaults(Object.assign({}, item, { isSystem: Boolean(item.isSystem) }));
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
    .replace(/\{\{id\}\}/g, '{{รหัส}}')
    .replace(/\{\{degree\}\}/g, '{{วุฒิ}}')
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

  return ensureTemplateDefaults({
    id: String(item.id || `imported-${Date.now()}-${Math.floor(Math.random() * 1000)}`),
    name: String(item.name),
    shortName: String(item.shortName || item.name).slice(0, 60),
    category,
    isSystem: false,
    includeCopyStampDefault: Boolean(item.includeCopyStampDefault),
    includeAttachmentList: Boolean(item.includeAttachmentList || cleanBody.includes('{{table}}')),
    attachmentTitle: String(item.attachmentTitle || 'บัญชีรายชื่อนักศึกษาแนบท้าย'),
    signOffPhrase: category === 'external' ? 'ขอแสดงความนับถือ' : '',
    layoutConfig: Object.assign({}, DEFAULT_LAYOUT_CONFIG),
    customLineStyles: {},
    savedFormHtml: '',
    tableColumns: MASTER_COLUMNS.map((c) => ({ key: c.key, label: c.label })),
    attachmentColumns: DEFAULT_ATTACHMENT_COLUMNS.map((c) => Object.assign({}, c)),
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
  });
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

function getPersonFullName(person) {
  if (!person) return '';
  if (person.fullName && !person.firstName && !person.lastName) return person.fullName;
  const prefix = (person.prefix || '').trim();
  const first = (person.firstName || '').trim();
  const last = (person.lastName || '').trim();
  const namePart = [first, last].filter(Boolean).join(' ');
  if (prefix && namePart) {
    return `${prefix}${prefix.endsWith('.') ? '' : ' '}${namePart}`.replace(/\s+/g, ' ').trim();
  }
  return (prefix || namePart || person.fullName || '').trim();
}

function getAttachmentCellDisplayValue(person, colKey, rowIndex) {
  if (colKey === '__index' || colKey === 'index') return String(rowIndex + 1);
  if (!person) return '';
  if (colKey === 'fullName') return getPersonFullName(person);
  if (colKey === 'recipient') return person.recipient || '-';
  if (colKey === 'subject') return person.subject || '-';
  const val = getRowCellValue(person, colKey);
  if (colKey === 'note') return val || '';
  return val || '-';
}

function getEffectiveValuesForPerson(vals, person) {
  const effective = Object.assign({}, vals);
  if (person) {
    if (person.recipient && person.recipient.trim()) {
      effective.recipient = person.recipient.trim();
    }
    if (person.subject && person.subject.trim()) {
      effective.subject = person.subject.trim();
    }
    if (person.customData && typeof person.customData === 'object') {
      Object.keys(person.customData).forEach((k) => {
        if (person.customData[k] !== undefined && String(person.customData[k]).trim() !== '') {
          effective[k] = person.customData[k];
        }
      });
    }
  }
  return effective;
}

function resolveTokens(text, vals, person, tpl) {
  if (!text) return '';
  const effVals = getEffectiveValuesForPerson(vals, person);
  const fullName = getPersonFullName(person) || '............................................';
  const map = Object.assign({}, effVals, {
    'ส่วนราชการ': effVals.department || effVals.agencyName || '',
    'หน่วยงาน': effVals.agencyName || effVals.department || '',
    'ที่': effVals.docNumber || '',
    'วันที่': effVals.docDate || '',
    'เรื่อง': effVals.subject || '',
    'เรียน': effVals.recipient || '',
    'เรียนใคร': effVals.recipient || '',
    'ผู้ลงนาม': effVals.signerName || '',
    'ตำแหน่งผู้ลงนาม': effVals.signerPosition || '',
    'คำนำหน้า': (person && person.prefix) || '',
    'ชื่อ': (person && person.firstName) || '',
    'นามสกุล': (person && person.lastName) || '',
    'ชื่อ-นามสกุล': fullName,
    'ชื่อนามสกุล': fullName,
    'รหัส': (person && person.studentCode) || '-',
    'รหัสประจำตัว': (person && person.studentCode) || '-',
    'วุฒิ': (person && person.qualification) || '-',
    'วุฒิการศึกษา': (person && person.qualification) || '-',
    'ปีจบ': (person && person.graduationYear) || '-',
    'ปีที่จบ': (person && person.graduationYear) || '-',
    'สถานศึกษาเดิม': (person && person.previousSchool) || '-',
    'โรงเรียน': (person && person.previousSchool) || '-',
    'หมายเหตุ': (person && person.note) || ''
  });

  if (person && person.customData) {
    Object.keys(person.customData).forEach((k) => {
      map[k] = person.customData[k];
    });
  }

  if (tpl && Array.isArray(tpl.fields)) {
    tpl.fields.forEach((f) => {
      if (!(f.key in map) && f.defaultValue) map[f.key] = f.defaultValue;
      if (f.label && !(f.label in map)) map[f.label] = effVals[f.key] ?? f.defaultValue ?? '';
    });
  }
  if (tpl && Array.isArray(tpl.tableColumns)) {
    tpl.tableColumns.forEach((col) => {
      if (col.label && !(col.label in map) && person) {
        map[col.label] = person[col.key] ?? (person.customData && person.customData[col.key]) ?? '';
      }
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
  const source = !autoBodySync && customBodyText && customBodyText.trim().length > 0
    ? customBodyText.split(/\n\s*\n+/)
    : (tpl.bodyParagraphs || []);
  return source
    .map((p) => resolveTokens(p, vals, person, tpl))
    .filter((p) => p.trim().length > 0);
}

// ==========================================
// 3. ระบบจัดช่องไฟ ล็อคหน้าพิมพ์ 1:1 และจัดอิสระทั้งหน้า
// ==========================================

function applyLayoutStylesToDocument(cfg) {
  const root = document.documentElement;
  root.style.setProperty('--doc-font-size', `${cfg.fontSizePt}pt`);
  root.style.setProperty('--doc-line-height', `${cfg.lineHeight}`);
  root.style.setProperty('--doc-indent', `${cfg.indentMm}mm`);
  root.style.setProperty('--doc-closing-spacing', `${cfg.closingLetterSpacingPx}px`);

  const styleEl = document.getElementById('dynamicPrintPageStyle');
  if (styleEl) {
    styleEl.textContent = `
      @media screen, print {
        .a4-page-external { padding: ${cfg.marginTopCm}cm ${cfg.marginRightCm}cm ${cfg.marginBottomCm}cm ${cfg.marginLeftCm}cm !important; }
        .a4-page-memo { padding: ${cfg.memoMarginTopCm}cm ${cfg.marginRightCm}cm ${cfg.marginBottomCm}cm ${cfg.marginLeftCm}cm !important; }
        .a4-page-attachment { padding: ${cfg.attachmentMarginTopCm}cm ${cfg.marginRightCm}cm ${cfg.marginBottomCm}cm ${cfg.attachmentMarginLeftCm}cm !important; }
      }
      @media print {
        @page { size: 210mm 297mm; margin: 0mm; }
        @page attachment { size: 210mm 297mm; margin: 0mm; }
      }
    `;
  }
}

function syncLayoutPanelInputs() {
  const cfg = workingLayoutConfig;
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  };
  setVal('lyFontSizePt', cfg.fontSizePt);
  setVal('lyLineHeight', cfg.lineHeight);
  setVal('lyIndentMm', cfg.indentMm);
  setVal('lyParagraphGapPt', cfg.paragraphGapPt);
  setVal('lyMarginTopCm', cfg.marginTopCm);
  setVal('lyMarginLeftCm', cfg.marginLeftCm);
  setVal('lyMarginRightCm', cfg.marginRightCm);
  setVal('lyMarginBottomCm', cfg.marginBottomCm);
  setVal('lyAgencyTopCm', cfg.agencyTopCm);
  setVal('lyDateLeftPct', cfg.dateLeftPct);
  setVal('lyLabelGapPx', cfg.labelGapPx);
  setVal('lySignGapPt', cfg.signGapPt);
  setVal('lySignLeftPct', cfg.signLeftPct);
  setVal('lyFooterTopPt', cfg.footerTopPt);
  setVal('lyClosingLetterSpacingPx', cfg.closingLetterSpacingPx);
  const chk = document.getElementById('lyClosingNoWrap');
  if (chk) chk.checked = Boolean(cfg.closingNoWrap);
}

function readLayoutPanelInputs() {
  const num = (id, fallback) => {
    const el = document.getElementById(id);
    if (!el) return fallback;
    const v = parseFloat(el.value);
    return Number.isFinite(v) ? v : fallback;
  };
  workingLayoutConfig = Object.assign({}, workingLayoutConfig, {
    fontSizePt: num('lyFontSizePt', DEFAULT_LAYOUT_CONFIG.fontSizePt),
    lineHeight: num('lyLineHeight', DEFAULT_LAYOUT_CONFIG.lineHeight),
    indentMm: num('lyIndentMm', DEFAULT_LAYOUT_CONFIG.indentMm),
    paragraphGapPt: num('lyParagraphGapPt', DEFAULT_LAYOUT_CONFIG.paragraphGapPt),
    marginTopCm: num('lyMarginTopCm', DEFAULT_LAYOUT_CONFIG.marginTopCm),
    marginLeftCm: num('lyMarginLeftCm', DEFAULT_LAYOUT_CONFIG.marginLeftCm),
    marginRightCm: num('lyMarginRightCm', DEFAULT_LAYOUT_CONFIG.marginRightCm),
    marginBottomCm: num('lyMarginBottomCm', DEFAULT_LAYOUT_CONFIG.marginBottomCm),
    agencyTopCm: num('lyAgencyTopCm', DEFAULT_LAYOUT_CONFIG.agencyTopCm),
    dateLeftPct: num('lyDateLeftPct', DEFAULT_LAYOUT_CONFIG.dateLeftPct),
    labelGapPx: num('lyLabelGapPx', DEFAULT_LAYOUT_CONFIG.labelGapPx),
    signGapPt: num('lySignGapPt', DEFAULT_LAYOUT_CONFIG.signGapPt),
    signLeftPct: num('lySignLeftPct', DEFAULT_LAYOUT_CONFIG.signLeftPct),
    footerTopPt: num('lyFooterTopPt', DEFAULT_LAYOUT_CONFIG.footerTopPt),
    closingLetterSpacingPx: num('lyClosingLetterSpacingPx', DEFAULT_LAYOUT_CONFIG.closingLetterSpacingPx),
    closingNoWrap: Boolean(document.getElementById('lyClosingNoWrap')?.checked)
  });
}

function splitHtmlOnBr(htmlStr) {
  return String(htmlStr || '')
    .split(/<br\s*\/?>/i)
    .map((part) => part.trim())
    .filter((part, idx, arr) => part.length > 0 || (arr.length === 1 && idx === 0));
}

function makeFreeP(html, cssText, slotName = '') {
  const p = document.createElement('p');
  p.setAttribute('data-free-block', '1');
  if (slotName) p.setAttribute('data-slot', slotName);
  p.style.cssText = cssText;
  p.innerHTML = html || '&nbsp;';
  return p;
}

function unlockPageForFreeEditing(pageEl) {
  if (!pageEl || pageEl.classList.contains('is-unlocked-free')) return;
  const pType = pageEl.getAttribute('data-page-type');
  const cfg = workingLayoutConfig;
  const scale = Math.max(0.2, (pageEl.getBoundingClientRect().width / Math.max(1, pageEl.offsetWidth)) || currentZoomScale || 1);

  if (pType === 'external' && pageEl.children.length >= 2) {
    const topWrap = pageEl.children[0];
    const footerWrap = pageEl.children[1];

    const r0 = topWrap.getBoundingClientRect();
    const r1 = footerWrap.getBoundingClientRect();
    const measuredGapPx = (r0.height > 10 && r1.top > r0.bottom)
      ? Math.max(20, Math.round((r1.top - r0.bottom) / scale))
      : Math.max(20, Math.round((cfg.footerTopPt || 20) * 1.333));

    const frag = document.createDocumentFragment();

    const copyEl = topWrap.querySelector('[data-doc-region="copyStamp"]');
    if (copyEl) {
      splitHtmlOnBr(copyEl.innerHTML).forEach((ln, idx) => {
        frag.appendChild(makeFreeP(ln, 'text-align:center; color:#cc1111; font-weight:bold; font-size:26pt; line-height:1; margin:0 0 4pt 0;', `copyStamp_${idx}`));
      });
    }

    const hdrGrid = topWrap.querySelector('.ext-header-grid');
    if (hdrGrid) {
      const docNumEl = hdrGrid.querySelector('[data-doc-region="docNumber"]');
      const hdrRect = hdrGrid.getBoundingClientRect();
      const docNumRect = docNumEl ? docNumEl.getBoundingClientRect() : hdrRect;
      const docNumLines = docNumEl ? splitHtmlOnBr(docNumEl.innerHTML) : [''];
      const docNumTopPx = Math.max(0, Math.round((docNumRect.bottom - hdrRect.top) / scale) - 24);

      const garudaHtml = hdrGrid.querySelector('img')?.outerHTML || '';

      const agencyEl = hdrGrid.querySelector('[data-doc-region="agencyBlock"]');
      const agencyLines = [];
      if (agencyEl) {
        Array.from(agencyEl.children).forEach((child) => {
          splitHtmlOnBr(child.innerHTML).forEach((ln) => agencyLines.push(ln));
        });
      }

      const tbl = document.createElement('table');
      tbl.setAttribute('data-free-header-table', '1');
      tbl.style.cssText = `width:100%; table-layout:fixed; border-collapse:collapse; margin-bottom:6pt; font-size:${cfg.fontSizePt}pt; line-height:${cfg.lineHeight}; color:#000000;`;

      const leftCellHtml = docNumLines
        .map((ln, idx) => `<p data-free-block="1" data-slot="docNum_${idx}" style="margin:${idx === 0 ? `${docNumTopPx}px` : '0'} 0 0 0; font-size:${cfg.fontSizePt}pt; color:#000000;">${ln}</p>`)
        .join('');
      const rightCellHtml = agencyLines
        .map((ln, idx) => `<p data-free-block="1" data-slot="agency_${idx}" style="margin:${idx === 0 ? `${cfg.agencyTopCm}cm` : '0'} 0 0 0; font-size:${cfg.fontSizePt}pt; color:#000000;">${ln}</p>`)
        .join('');

      tbl.innerHTML = `
        <tr>
          <td style="width:37.5%; vertical-align:top; padding:0 4pt 0 0; font-size:${cfg.fontSizePt}pt; color:#000000;">${leftCellHtml}</td>
          <td style="width:18.75%; text-align:center; vertical-align:top; padding:0;">${garudaHtml}</td>
          <td style="width:43.75%; vertical-align:top; padding:0 0 0 4pt; line-height:1.24; font-size:${cfg.fontSizePt}pt; color:#000000;">${rightCellHtml}</td>
        </tr>
      `;
      frag.appendChild(tbl);
    }

    const dateEl = topWrap.querySelector('[data-doc-region="docDate"]');
    if (dateEl) {
      splitHtmlOnBr(dateEl.innerHTML).forEach((ln, idx) => {
        frag.appendChild(makeFreeP(ln, `margin:6pt 0; padding-left:${cfg.dateLeftPct}%; font-size:${cfg.fontSizePt}pt; color:#000000;`, `docDate_${idx}`));
      });
    }

    const gapSpaces = '&nbsp;'.repeat(Math.max(2, Math.round(cfg.labelGapPx / 4)));
    const subjEl = topWrap.querySelector('[data-doc-region="subject"]');
    if (subjEl) {
      const lines = splitHtmlOnBr(subjEl.innerHTML);
      lines.forEach((ln, idx) => {
        const isLast = idx === lines.length - 1;
        if (idx === 0) {
          frag.appendChild(makeFreeP(`เรื่อง${gapSpaces}${ln}`, `margin:0 0 ${isLast ? '4pt' : '0'} 0; font-size:${cfg.fontSizePt}pt; color:#000000;`, `subject_${idx}`));
        } else {
          frag.appendChild(makeFreeP(ln, `margin:0 0 ${isLast ? '4pt' : '0'} 0; padding-left:45pt; font-size:${cfg.fontSizePt}pt; color:#000000;`, `subject_${idx}`));
        }
      });
    }

    const recEl = topWrap.querySelector('[data-doc-region="recipient"]');
    if (recEl) {
      const lines = splitHtmlOnBr(recEl.innerHTML);
      lines.forEach((ln, idx) => {
        const isLast = idx === lines.length - 1;
        if (idx === 0) {
          frag.appendChild(makeFreeP(`เรียน${gapSpaces}${ln}`, `margin:0 0 ${isLast ? '4pt' : '0'} 0; font-size:${cfg.fontSizePt}pt; color:#000000;`, `recipient_${idx}`));
        } else {
          frag.appendChild(makeFreeP(ln, `margin:0 0 ${isLast ? '4pt' : '0'} 0; padding-left:45pt; font-size:${cfg.fontSizePt}pt; color:#000000;`, `recipient_${idx}`));
        }
      });
    }

    const attEl = topWrap.querySelector('[data-doc-region="attachments"]');
    if (attEl) {
      const lines = splitHtmlOnBr(attEl.innerHTML);
      lines.forEach((ln, idx) => {
        const isLast = idx === lines.length - 1;
        if (idx === 0) {
          frag.appendChild(makeFreeP(`สิ่งที่ส่งมาด้วย${gapSpaces}${ln}`, `margin:0 0 ${isLast ? '6pt' : '0'} 0; padding-left:82pt; text-indent:-82pt; font-size:${cfg.fontSizePt}pt; color:#000000;`, `att_${idx}`));
        } else {
          frag.appendChild(makeFreeP(ln, `margin:0 0 ${isLast ? '6pt' : '0'} 0; padding-left:82pt; font-size:${cfg.fontSizePt}pt; color:#000000;`, `att_${idx}`));
        }
      });
    }

    const bodyEl = topWrap.querySelector('[data-doc-region="body"]');
    if (bodyEl) {
      let bodyLineCounter = 0;
      Array.from(bodyEl.children).forEach((child) => {
        const lines = splitHtmlOnBr(child.innerHTML);
        lines.forEach((ln, idx) => {
          const isFirst = idx === 0;
          const isLast = idx === lines.length - 1;
          const indentVal = isFirst ? `${cfg.indentMm}mm` : '0mm';
          const mbVal = isLast ? `${cfg.paragraphGapPt}pt` : '0';
          let css = `margin:0 0 ${mbVal} 0; text-indent:${indentVal}; text-align:left; white-space:pre-wrap; font-size:${cfg.fontSizePt}pt; color:#000000;`;
          if (child.classList.contains('doc-indent-singleline')) {
            css += ` letter-spacing:${cfg.closingLetterSpacingPx}px;`;
          }
          frag.appendChild(makeFreeP(ln, css, `body_${bodyLineCounter++}`));
        });
      });
    }

    const signEl = topWrap.querySelector('[data-doc-region="signerBlock"]');
    if (signEl) {
      const signLines = [];
      Array.from(signEl.children).forEach((ln) => {
        splitHtmlOnBr(ln.innerHTML).forEach((part) => signLines.push(part));
      });
      signLines.forEach((ln, idx) => {
        if (idx === 0) {
          frag.appendChild(makeFreeP(ln, `margin:16pt 0 ${cfg.signGapPt}pt 0; padding-left:${cfg.signLeftPct}%; text-align:center; line-height:1.3; font-size:${cfg.fontSizePt}pt; color:#000000;`, `signer_${idx}`));
        } else {
          frag.appendChild(makeFreeP(ln, `margin:0 0 2pt 0; padding-left:${cfg.signLeftPct}%; text-align:center; line-height:1.3; font-size:${cfg.fontSizePt}pt; color:#000000;`, `signer_${idx}`));
        }
      });
    }

    const footerLines = [];
    Array.from(footerWrap.children).forEach((ln) => {
      splitHtmlOnBr(ln.innerHTML).forEach((part) => footerLines.push(part));
    });
    footerLines.forEach((ln, idx) => {
      frag.appendChild(makeFreeP(ln, `margin:${idx === 0 ? `${measuredGapPx}px` : '0'} 0 2pt 0; line-height:${cfg.lineHeight}; font-size:${cfg.fontSizePt}pt; color:#000000;`, `footer_${idx}`));
    });

    pageEl.innerHTML = '';
    pageEl.appendChild(frag);
    pageEl.classList.add('is-unlocked-free');
  } else if (pType === 'memo') {
    const frag = document.createDocumentFragment();
    const copyEl = pageEl.querySelector('[data-doc-region="copyStamp"]');
    if (copyEl) {
      splitHtmlOnBr(copyEl.innerHTML).forEach((ln, idx) => {
        frag.appendChild(makeFreeP(ln, 'text-align:center; color:#cc1111; font-weight:bold; font-size:24pt; line-height:1; margin:0 0 4pt 0;', `copyStamp_${idx}`));
      });
    }

    const garudaHtml = pageEl.querySelector('img')?.outerHTML || '';
    const hdrTbl = document.createElement('table');
    hdrTbl.setAttribute('data-free-header-table', '1');
    hdrTbl.style.cssText = 'width:100%; border-collapse:collapse; margin-bottom:10pt; color:#000000;';
    hdrTbl.innerHTML = `
      <tr>
        <td style="width:20%; vertical-align:bottom; padding:0;">${garudaHtml}</td>
        <td style="width:80%; text-align:center; vertical-align:bottom; font-size:29pt; font-weight:bold; padding-right:15%; color:#000000;"><p data-free-block="1" data-slot="memoTitle_0" style="margin:0; font-size:29pt; font-weight:bold; color:#000000;">บันทึกข้อความ</p></td>
      </tr>
    `;
    frag.appendChild(hdrTbl);

    const agEl = pageEl.querySelector('[data-doc-region="agencyBlock"]');
    if (agEl) {
      splitHtmlOnBr(agEl.innerHTML).forEach((ln, idx, arr) => {
        frag.appendChild(makeFreeP(ln, `margin:0 0 ${idx === arr.length - 1 ? '3pt' : '0'} 0; font-size:${cfg.fontSizePt}pt; color:#000000;`, `agency_${idx}`));
      });
    }

    const docNumEl = pageEl.querySelector('[data-doc-region="docNumber"]');
    const docDateEl = pageEl.querySelector('[data-doc-region="docDate"]');
    if (docNumEl || docDateEl) {
      const metaTbl = document.createElement('table');
      metaTbl.setAttribute('data-free-header-table', '1');
      metaTbl.style.cssText = `width:100%; border-collapse:collapse; margin-bottom:3pt; font-size:${cfg.fontSizePt}pt; line-height:${cfg.lineHeight}; color:#000000;`;
      metaTbl.innerHTML = `
        <tr>
          <td style="width:52%; vertical-align:top; padding:0; font-size:${cfg.fontSizePt}pt; color:#000000;"><p data-free-block="1" data-slot="docNum_0" style="margin:0; font-size:${cfg.fontSizePt}pt; color:#000000;">${docNumEl ? docNumEl.innerHTML : ''}</p></td>
          <td style="width:48%; vertical-align:top; padding:0; font-size:${cfg.fontSizePt}pt; color:#000000;"><p data-free-block="1" data-slot="docDate_0" style="margin:0; font-size:${cfg.fontSizePt}pt; color:#000000;">${docDateEl ? docDateEl.innerHTML : ''}</p></td>
        </tr>
      `;
      frag.appendChild(metaTbl);
    }

    const subjEl = pageEl.querySelector('[data-doc-region="subject"]');
    if (subjEl) {
      splitHtmlOnBr(subjEl.innerHTML).forEach((ln, idx, arr) => {
        const isLast = idx === arr.length - 1;
        frag.appendChild(makeFreeP(ln, `margin:0 0 ${isLast ? '8pt' : '0'} 0;${isLast ? ' border-bottom:1px solid #000000; padding-bottom:4pt;' : ''} font-size:${cfg.fontSizePt}pt; color:#000000;`, `subject_${idx}`));
      });
    }

    const recEl = pageEl.querySelector('[data-doc-region="recipient"]');
    if (recEl) {
      splitHtmlOnBr(recEl.innerHTML).forEach((ln, idx, arr) => {
        frag.appendChild(makeFreeP(ln, `margin:0 0 ${idx === arr.length - 1 ? '8pt' : '0'} 0; font-size:${cfg.fontSizePt}pt; color:#000000;`, `recipient_${idx}`));
      });
    }

    const bodyEl = pageEl.querySelector('[data-doc-region="body"]');
    if (bodyEl) {
      let bodyLineCounter = 0;
      Array.from(bodyEl.children).forEach((child) => {
        const lines = splitHtmlOnBr(child.innerHTML);
        lines.forEach((ln, idx) => {
          const isFirst = idx === 0;
          const isLast = idx === lines.length - 1;
          frag.appendChild(makeFreeP(ln, `margin:0 0 ${isLast ? `${cfg.paragraphGapPt}pt` : '0'} 0; text-indent:${isFirst ? `${cfg.indentMm}mm` : '0mm'}; text-align:left; white-space:pre-wrap; font-size:${cfg.fontSizePt}pt; color:#000000;`, `body_${bodyLineCounter++}`));
        });
      });
    }

    const signEl = pageEl.querySelector('[data-doc-region="signerBlock"]');
    if (signEl) {
      const leftPct = Math.max(25, cfg.signLeftPct + 15);
      const signLines = [];
      Array.from(signEl.children).forEach((ln) => {
        splitHtmlOnBr(ln.innerHTML).forEach((p) => signLines.push(p));
      });
      signLines.forEach((ln, idx) => {
        frag.appendChild(makeFreeP(ln, `margin:${idx === 0 ? '26pt' : '2pt'} 0 0 0; padding-left:${leftPct}%; text-align:center; line-height:1.4; font-size:${cfg.fontSizePt}pt; color:#000000;`, `signer_${idx}`));
      });
    }

    pageEl.innerHTML = '';
    pageEl.appendChild(frag);
    pageEl.classList.add('is-unlocked-free');
  } else if (pType === 'attachment') {
    const frag = document.createDocumentFragment();
    const hdr = pageEl.querySelector('[data-doc-region="attachmentHeader"]');
    if (hdr) {
      let attHIdx = 0;
      Array.from(hdr.children).forEach((c, idx, arr) => {
        splitHtmlOnBr(c.innerHTML).forEach((ln, j, jArr) => {
          const isVeryLast = idx === arr.length - 1 && j === jArr.length - 1;
          frag.appendChild(makeFreeP(ln, `text-align:center; font-weight:bold; font-size:${cfg.fontSizePt}pt; line-height:1.35; margin:0 0 ${isVeryLast ? '10pt' : '0'} 0; color:#000000;`, `attHeader_${attHIdx++}`));
        });
      });
    }

    const tbl = pageEl.querySelector('table');
    if (tbl) {
      const clonedTbl = tbl.cloneNode(true);
      clonedTbl.setAttribute('data-slot', 'attTable_0');
      clonedTbl.style.tableLayout = 'fixed';
      frag.appendChild(clonedTbl);
    }

    const chkWrap = pageEl.querySelector('[data-doc-region="attachmentCheckboxes"]');
    if (chkWrap) {
      Array.from(chkWrap.children).forEach((row, idx, arr) => {
        const textSpan = row.querySelectorAll('span')[1];
        const html = `<span class="square-checkbox">&nbsp;</span>&nbsp;&nbsp;&nbsp;${textSpan ? textSpan.innerHTML : row.innerText}`;
        const mb = idx === arr.length - 1 ? '18pt' : '6pt';
        frag.appendChild(makeFreeP(html, `margin:0 0 ${mb} 0; padding-left:14mm; font-size:${cfg.fontSizePt}pt; color:#000000;`, `attChk_${idx}`));
      });
    }

    const verifiedEl = pageEl.querySelector('[data-doc-region="attachmentVerified"]');
    if (verifiedEl) {
      frag.appendChild(makeFreeP(verifiedEl.innerHTML, `margin:0 0 22pt 0; font-size:${cfg.fontSizePt}pt; color:#000000;`, 'attVerified_0'));
    }

    const signWrap = pageEl.querySelector('[data-doc-region="attachmentSigners"]');
    if (signWrap) {
      signWrap.querySelectorAll('[data-att-sign-line]').forEach((ln, idx) => {
        const pl = ln.getAttribute('data-pl') || '20%';
        const mb = ln.getAttribute('data-mb') || '0pt';
        frag.appendChild(makeFreeP(ln.innerHTML, `margin:0 0 ${mb} 0; padding-left:${pl}; font-size:${cfg.fontSizePt}pt; line-height:1.4; color:#000000;`, `attSign_${idx}`));
      });
    }

    const stampNote = pageEl.querySelector('[data-doc-region="attachmentStampNote"]');
    if (stampNote) {
      frag.appendChild(makeFreeP(stampNote.innerHTML, `text-align:center; font-size:${cfg.fontSizePt}pt; margin:20pt 0 0 0; color:#000000;`, 'attStamp_0'));
    }

    pageEl.innerHTML = '';
    pageEl.appendChild(frag);
    pageEl.classList.add('is-unlocked-free');
  } else {
    pageEl.classList.add('is-unlocked-free');
  }
}

function updateWordEditStatusUI() {
  const toggleBtn = document.getElementById('toggleWordEditBtn');
  const ribbon = document.getElementById('wordRibbon');
  const resetBtn = document.getElementById('resetWordEditBtn');
  const editedBadge = document.getElementById('editedLayoutBadge');

  if (isWordEditMode) {
    try {
      document.execCommand('defaultParagraphSeparator', false, 'p');
    } catch { /* ignore */ }
    toggleBtn.textContent = '🔓 กำลังจัดอิสระทั้งหน้า (กด "💾 บันทึกฟอร์ม" เพื่อล็อค)';
    toggleBtn.className = 'px-3 py-1.5 text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg shadow-xs cursor-pointer transition';
    ribbon.classList.remove('hidden');
    ribbon.classList.add('flex');
  } else {
    toggleBtn.textContent = '🔓 ปลดล็อคจัดอิสระทั้งหน้า (เหมือน Word)';
    toggleBtn.className = 'px-3 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-xs cursor-pointer transition';
    ribbon.classList.add('hidden');
    ribbon.classList.remove('flex');
    document.querySelectorAll('#a4PreviewRoot .active-free-line').forEach((el) => el.classList.remove('active-free-line'));
    document.querySelectorAll('#a4PreviewRoot .active-free-cell').forEach((el) => el.classList.remove('active-free-cell'));
  }

  if (isManualLayoutActive) {
    resetBtn.classList.remove('hidden');
    if (isWordEditMode) editedBadge.classList.add('hidden');
    else editedBadge.classList.remove('hidden');
  } else {
    resetBtn.classList.add('hidden');
    editedBadge.classList.add('hidden');
  }

  document.querySelectorAll('#a4PreviewRoot .a4-page').forEach((pageEl) => {
    if (isWordEditMode) {
      unlockPageForFreeEditing(pageEl);
      pageEl.setAttribute('contenteditable', 'true');
      pageEl.setAttribute('spellcheck', 'false');
      pageEl.classList.add('is-word-editing');
    } else {
      pageEl.removeAttribute('contenteditable');
      pageEl.classList.remove('is-word-editing');
    }
  });
}

function markManualLayoutDirty() {
  isManualLayoutActive = true;
  setFormSaveStatus('dirty', '🔓 กำลังจัดอิสระ — กด "💾 บันทึกฟอร์ม" เพื่อล็อค');
  updateWordEditStatusUI();
}

function setActiveLineHighlight(el) {
  document.querySelectorAll('#a4PreviewRoot .active-free-line').forEach((prev) => {
    if (prev !== el) prev.classList.remove('active-free-line');
  });
  if (el) el.classList.add('active-free-line');
}

function setActiveCellHighlight(cell) {
  document.querySelectorAll('#a4PreviewRoot .active-free-cell').forEach((prev) => {
    if (prev !== cell) prev.classList.remove('active-free-cell');
  });
  if (cell) cell.classList.add('active-free-cell');
}

function getCurrentTableCell() {
  const sel = window.getSelection();
  let node = sel && sel.rangeCount > 0 ? sel.anchorNode : null;
  if (node && node.nodeType === 3) node = node.parentElement;

  if (node && node.closest) {
    const cell = node.closest('#a4PreviewRoot .a4-page td, #a4PreviewRoot .a4-page th');
    if (cell) {
      lastActiveTableCellEl = cell;
      setActiveCellHighlight(cell);
      return cell;
    }
  }
  if (lastActiveTableCellEl && document.body.contains(lastActiveTableCellEl)) {
    setActiveCellHighlight(lastActiveTableCellEl);
    return lastActiveTableCellEl;
  }
  return null;
}

function getCurrentEditableBlock() {
  const sel = window.getSelection();
  let node = sel && sel.rangeCount > 0 ? sel.anchorNode : null;

  if (node && node.nodeType === 3) {
    const parent = node.parentElement;
    if (parent && (parent.classList.contains('a4-page') || parent.tagName === 'TD' || parent.tagName === 'TH')) {
      const p = document.createElement('p');
      p.setAttribute('data-free-block', '1');
      p.style.margin = '0';
      parent.insertBefore(p, node);
      p.appendChild(node);
      const range = document.createRange();
      range.selectNodeContents(p);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
      lastActiveBlockEl = p;
      setActiveLineHighlight(p);
      return p;
    }
    node = parent;
  }

  if (node && node.closest && node.closest('#a4PreviewRoot .a4-page')) {
    const cell = node.closest('td, th');
    if (cell) {
      lastActiveTableCellEl = cell;
      setActiveCellHighlight(cell);
    }

    let cur = node;
    while (cur && cur.parentElement) {
      if (cur.tagName === 'P' || cur.tagName === 'LI' || cur.hasAttribute('data-free-block')) {
        lastActiveBlockEl = cur;
        setActiveLineHighlight(cur);
        return cur;
      }
      if (cur.parentElement.classList?.contains('a4-page')) {
        if (cur.tagName === 'TABLE' || cur.tagName === 'TBODY') break;
        lastActiveBlockEl = cur;
        setActiveLineHighlight(cur);
        return cur;
      }
      if (cur.tagName === 'TD' || cur.tagName === 'TH') {
        lastActiveBlockEl = cur;
        setActiveLineHighlight(cur);
        return cur;
      }
      if (cur.tagName === 'TR' || cur.tagName === 'TABLE') break;
      cur = cur.parentElement;
    }
  }

  if (lastActiveBlockEl && document.body.contains(lastActiveBlockEl)) {
    setActiveLineHighlight(lastActiveBlockEl);
    return lastActiveBlockEl;
  }
  return null;
}

function execWordCommand(cmd, val = null) {
  if (!isWordEditMode) return;
  document.execCommand(cmd, false, val);
  markManualLayoutDirty();
}

function shiftBlockHorizontal(deltaMm) {
  if (!isWordEditMode) return;
  const block = getCurrentEditableBlock();
  if (!block) {
    alert('กรุณาคลิกวางเคอร์เซอร์ที่บรรทัดที่ต้องการขยับก่อน');
    return;
  }
  const curPx = parseFloat(getComputedStyle(block).paddingLeft) || 0;
  const curMm = Math.round(curPx / 3.779527559);
  const nextMm = Math.max(0, curMm + deltaMm);
  block.style.paddingLeft = `${nextMm}mm`;
  if (block.dataset.justifyMode) {
    applyThaiJustifyToBlock(block, block.dataset.justifyMode === 'full');
  }
  markManualLayoutDirty();
}

function adjustBlockIndent(deltaMm) {
  if (!isWordEditMode) return;
  const block = getCurrentEditableBlock();
  if (!block) {
    alert('กรุณาคลิกวางเคอร์เซอร์ที่บรรทัดที่ต้องการปรับย่อหน้าก่อน');
    return;
  }
  const curPx = parseFloat(getComputedStyle(block).textIndent) || 0;
  const curMm = Math.round(curPx / 3.779527559);
  const nextMm = Math.max(0, curMm + deltaMm);
  block.classList.remove('doc-indent', 'doc-indent-singleline');
  block.style.textIndent = `${nextMm}mm`;
  if (block.dataset.justifyMode) {
    applyThaiJustifyToBlock(block, block.dataset.justifyMode === 'full');
  }
  markManualLayoutDirty();
}

function toggleParagraphIndentAtCaret() {
  if (!isWordEditMode) return;
  const block = getCurrentEditableBlock();
  if (!block) {
    alert('กรุณาคลิกวางเคอร์เซอร์ที่บรรทัดที่ต้องการก่อน');
    return;
  }
  const curPx = parseFloat(getComputedStyle(block).textIndent) || 0;
  block.classList.remove('doc-indent', 'doc-indent-singleline');
  if (curPx > 4) {
    block.style.textIndent = '0mm';
  } else {
    block.style.textIndent = `${workingLayoutConfig.indentMm}mm`;
  }
  if (block.dataset.justifyMode) {
    applyThaiJustifyToBlock(block, block.dataset.justifyMode === 'full');
  }
  markManualLayoutDirty();
}

function adjustBlockMarginTop(deltaPt) {
  if (!isWordEditMode) return;
  const block = getCurrentEditableBlock();
  if (!block) {
    alert('กรุณาคลิกวางเคอร์เซอร์ที่บรรทัดที่ต้องการปรับช่องว่างก่อน');
    return;
  }
  const curPx = parseFloat(getComputedStyle(block).marginTop) || 0;
  const curPt = Math.round(curPx * 0.75);
  const nextPt = Math.max(0, curPt + deltaPt);
  block.style.marginTop = `${nextPt}pt`;
  markManualLayoutDirty();
}

function moveBlockVertical(direction) {
  if (!isWordEditMode) return;
  const block = getCurrentEditableBlock();
  if (!block || !block.parentElement) {
    alert('กรุณาคลิกวางเคอร์เซอร์ที่บรรทัดที่ต้องการย้ายก่อน');
    return;
  }
  const parent = block.parentElement;
  if (!parent.classList.contains('a4-page') && parent.tagName !== 'TD' && parent.tagName !== 'TH') {
    alert('กรุณาคลิกที่บรรทัดข้อความที่ต้องการย้าย');
    return;
  }

  if (direction < 0) {
    const prev = block.previousElementSibling;
    if (prev && prev.tagName !== 'TABLE') {
      parent.insertBefore(block, prev);
      markManualLayoutDirty();
    }
  } else {
    const next = block.nextElementSibling;
    if (next && next.tagName !== 'TABLE') {
      parent.insertBefore(next, block);
      markManualLayoutDirty();
    }
  }
}

function insertHtmlAtCaret(htmlStr) {
  if (!isWordEditMode) return;
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return;
  const anchorEl = sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode;
  if (!anchorEl || !anchorEl.closest('#a4PreviewRoot .a4-page')) {
    alert('กรุณาคลิกวางเคอร์เซอร์บนหน้ากระดาษ A4 ก่อนแทรก');
    return;
  }
  document.execCommand('insertHTML', false, htmlStr);
  markManualLayoutDirty();
}

function addBlankA4Page() {
  const root = document.getElementById('a4PreviewRoot');
  const pageCount = root.querySelectorAll('.a4-page').length;
  const blank = document.createElement('div');
  blank.className = 'a4-page a4-page-external is-unlocked-free';
  blank.setAttribute('data-page-type', 'blank');
  blank.setAttribute('data-page-idx', String(pageCount));
  if (isWordEditMode) {
    blank.setAttribute('contenteditable', 'true');
    blank.setAttribute('spellcheck', 'false');
    blank.classList.add('is-word-editing');
  }
  blank.innerHTML = `<p data-free-block="1" style="margin:0 0 ${workingLayoutConfig.paragraphGapPt}pt 0; text-indent:${workingLayoutConfig.indentMm}mm; text-align:left; font-size:${workingLayoutConfig.fontSizePt}pt; color:#000000;">(พิมพ์ข้อความหรือจัดหน้าเพิ่มเติมในหน้านี้...)</p>`;
  root.appendChild(blank);
  markManualLayoutDirty();
  blank.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ==========================================
// 3.2 เต็มแนวภาษาไทยแท้จริง + บีบอัดอักษร + อักษรเท่ากันทั้งหน้า
// ==========================================

function unwrapJustifySpans(blk) {
  if (!blk) return;
  blk.querySelectorAll('span[data-jline]').forEach((sp) => {
    while (sp.firstChild) sp.parentNode.insertBefore(sp.firstChild, sp);
    sp.remove();
  });
  blk.querySelectorAll('br[data-jbr]').forEach((br) => br.remove());
  blk.normalize();
}

function applyThaiJustifyToBlock(blk, justifyLastLine = false) {
  if (!blk) return;
  unwrapJustifySpans(blk);

  blk.style.letterSpacing = '';
  blk.style.wordSpacing = '';
  blk.style.textAlign = 'left';
  blk.style.textJustify = '';
  blk.style.textAlignLast = '';
  blk.style.whiteSpace = 'pre-wrap';

  const pageEl = blk.closest('.a4-page');
  const scale = pageEl
    ? Math.max(0.2, pageEl.getBoundingClientRect().width / Math.max(1, pageEl.offsetWidth))
    : Math.max(0.2, currentZoomScale || 1);
  const cs = getComputedStyle(blk);
  const padL = parseFloat(cs.paddingLeft) || 0;
  const padR = parseFloat(cs.paddingRight) || 0;
  const indentPx = parseFloat(cs.textIndent) || 0;
  const fullAvailPx = blk.clientWidth - padL - padR;
  const firstLineAvailPx = fullAvailPx - indentPx;
  const fontSizePx = parseFloat(cs.fontSize) || 21.3;
  const lineJumpThreshold = Math.max(6, fontSizePx * 0.45 * scale);

  const walker = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT, null);
  const textNodes = [];
  let tn;
  while ((tn = walker.nextNode())) {
    if (tn.nodeValue && tn.nodeValue.length > 0) textNodes.push(tn);
  }
  if (textNodes.length === 0) return;

  const seg = (typeof Intl !== 'undefined' && Intl.Segmenter)
    ? new Intl.Segmenter('th', { granularity: 'grapheme' })
    : null;

  const graphemes = [];
  textNodes.forEach((node) => {
    const val = node.nodeValue;
    if (seg) {
      for (const part of seg.segment(val)) {
        graphemes.push({
          node,
          start: part.index,
          end: part.index + part.segment.length,
          text: part.segment
        });
      }
    } else {
      let idx = 0;
      for (const ch of val) {
        graphemes.push({ node, start: idx, end: idx + ch.length, text: ch });
        idx += ch.length;
      }
    }
  });

  if (graphemes.length === 0) return;

  const lines = [];
  let currentLine = { graphemes: [], hardBreakAfter: false };
  let curTop = null;

  const measRange = document.createRange();
  for (let i = 0; i < graphemes.length; i++) {
    const g = graphemes[i];
    if (g.text === '\n' || g.text === '\r') {
      currentLine.hardBreakAfter = true;
      lines.push(currentLine);
      currentLine = { graphemes: [], hardBreakAfter: false };
      curTop = null;
      continue;
    }

    measRange.setStart(g.node, g.start);
    measRange.setEnd(g.node, g.end);
    const rect = measRange.getBoundingClientRect();

    if (rect.height > 1 && rect.width > 0.1) {
      if (curTop === null) {
        curTop = rect.top;
      } else if ((rect.top - curTop) > lineJumpThreshold) {
        lines.push(currentLine);
        currentLine = { graphemes: [], hardBreakAfter: false };
        curTop = rect.top;
      }
    }
    currentLine.graphemes.push(g);
  }
  if (currentLine.graphemes.length > 0) {
    lines.push(currentLine);
  }

  if (lines.length === 0) return;

  const lineSpecs = lines.map((line, idx) => {
    const gs = line.graphemes.slice();
    if (idx > 0 && !lines[idx - 1].hardBreakAfter) {
      while (gs.length > 0 && /^[\s\u00a0]+$/.test(gs[0].text)) gs.shift();
    }
    while (gs.length > 0 && /^[\s\u00a0]+$/.test(gs[gs.length - 1].text)) gs.pop();

    const isEndLine = (idx === lines.length - 1) || line.hardBreakAfter;
    const shouldJustify = justifyLastLine ? (gs.length > 1) : (!isEndLine && gs.length > 1);
    const addBrAfter = (!line.hardBreakAfter && idx < lines.length - 1);

    if (gs.length === 0) {
      return { valid: false, addBrAfter };
    }

    const firstG = gs[0];
    const lastG = gs[gs.length - 1];
    let perCharPt = 0;

    if (shouldJustify) {
      const lr = document.createRange();
      lr.setStart(firstG.node, firstG.start);
      lr.setEnd(lastG.node, lastG.end);
      const rects = Array.from(lr.getClientRects()).filter((rt) => rt.width > 0.1 && rt.height > 1);
      if (rects.length > 0) {
        const lineW = (Math.max(...rects.map((rt) => rt.right)) - Math.min(...rects.map((rt) => rt.left))) / scale;
        const targetW = (idx === 0) ? firstLineAvailPx : fullAvailPx;
        const extraPx = targetW - lineW - 1.25;
        if (Math.abs(extraPx) > 0.3 && gs.length > 1) {
          const perCharPx = extraPx / (gs.length - 1);
          perCharPt = Math.max(-1.0, Math.min(20, Math.round((perCharPx * 0.75) * 1000) / 1000));
        }
      }
    }

    return {
      valid: true,
      startNode: firstG.node,
      startOffset: firstG.start,
      endNode: lastG.node,
      endOffset: lastG.end,
      perCharPt,
      shouldJustify,
      addBrAfter
    };
  });

  for (let i = lineSpecs.length - 1; i >= 0; i--) {
    const spec = lineSpecs[i];
    if (!spec.valid) continue;

    try {
      const r = document.createRange();
      r.setStart(spec.startNode, spec.startOffset);
      r.setEnd(spec.endNode, spec.endOffset);
      const frag = r.extractContents();

      const span = document.createElement('span');
      span.setAttribute('data-jline', '1');
      if (spec.shouldJustify && spec.perCharPt !== 0) {
        span.style.letterSpacing = `${spec.perCharPt}pt`;
      }
      span.appendChild(frag);
      r.insertNode(span);

      if (spec.addBrAfter) {
        const br = document.createElement('br');
        br.setAttribute('data-jbr', '1');
        span.after(br);
      }
    } catch (e) {
      console.warn('justify line wrap skipped:', e);
    }
  }

  blk.dataset.justifyMode = justifyLastLine ? 'full' : 'justify';
  delete blk.dataset.lsPt;
}

function getTargetForCharFormatting() {
  const sel = window.getSelection();
  if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
    const range = sel.getRangeAt(0);
    const startEl = range.startContainer.nodeType === 3 ? range.startContainer.parentElement : range.startContainer;
    const endEl = range.endContainer.nodeType === 3 ? range.endContainer.parentElement : range.endContainer;

    if (startEl?.closest('#a4PreviewRoot .a4-page') && endEl?.closest('#a4PreviewRoot .a4-page')) {
      const startBlock = startEl.closest('p, [data-free-block], td, th');
      const endBlock = endEl.closest('p, [data-free-block], td, th');

      if (startBlock && endBlock && startBlock !== endBlock) {
        const page = startBlock.closest('.a4-page');
        const allBlocks = Array.from(page.querySelectorAll('p, [data-free-block]'));
        const i1 = allBlocks.indexOf(startBlock);
        const i2 = allBlocks.indexOf(endBlock);
        if (i1 >= 0 && i2 >= 0) {
          return { mode: 'blocks', elements: allBlocks.slice(Math.min(i1, i2), Math.max(i1, i2) + 1) };
        }
      }

      const existingSpan = startEl.closest('span[data-word-span="1"]');
      if (existingSpan && existingSpan === endEl.closest('span[data-word-span="1"]') &&
          existingSpan.textContent.trim() === sel.toString().trim()) {
        return { mode: 'span', element: existingSpan };
      }

      try {
        const span = document.createElement('span');
        span.setAttribute('data-word-span', '1');
        const frag = range.extractContents();
        span.appendChild(frag);
        range.insertNode(span);

        const newRange = document.createRange();
        newRange.selectNodeContents(span);
        sel.removeAllRanges();
        sel.addRange(newRange);
        return { mode: 'span', element: span };
      } catch {
        // fallback ปรับทั้งย่อหน้า
      }
    }
  }

  const block = getCurrentEditableBlock();
  if (block) return { mode: 'blocks', elements: [block] };
  return null;
}

function getElementLetterSpacingPt(el) {
  if (!el) return 0;
  if (el.dataset.lsPt !== undefined) return parseFloat(el.dataset.lsPt) || 0;
  const inline = el.style.letterSpacing;
  if (inline && inline.endsWith('pt')) return parseFloat(inline) || 0;
  const comp = getComputedStyle(el).letterSpacing;
  if (!comp || comp === 'normal') return 0;
  return Math.round((parseFloat(comp) * 0.75) * 100) / 100;
}

function getElementFontSizePt(el) {
  if (!el) return workingLayoutConfig.fontSizePt || 16;
  if (el.dataset.fsPt !== undefined) return parseFloat(el.dataset.fsPt) || 16;
  const inline = el.style.fontSize;
  if (inline && inline.endsWith('pt')) return parseFloat(inline) || 16;
  const compPx = parseFloat(getComputedStyle(el).fontSize);
  if (!Number.isFinite(compPx)) return workingLayoutConfig.fontSizePt || 16;
  return Math.round(compPx * 0.75 * 2) / 2;
}

function updateWordCharStatusUI(el) {
  const badge = document.getElementById('wordCharStatus');
  if (!badge) return;
  if (!el) {
    badge.textContent = 'ช่องไฟ: ปกติ';
    return;
  }
  const jMode = el.dataset?.justifyMode;
  const lsPt = getElementLetterSpacingPt(el);
  const fsPt = getElementFontSizePt(el);
  const lsText = jMode === 'full'
    ? 'กระจายเต็มบรรทัด'
    : (jMode === 'justify' ? 'เต็มแนวไทย' : (lsPt === 0 ? 'ปกติ' : `${lsPt > 0 ? '+' : ''}${lsPt}pt`));
  badge.textContent = `${lsText} · อักษร: ${fsPt}pt`;
}

function adjustCharSpacing(deltaPt) {
  if (!isWordEditMode) return;
  const target = getTargetForCharFormatting();
  if (!target) {
    alert('กรุณาคลิกที่ย่อหน้า หรือลากคลุมข้อความที่ต้องการบีบอัดก่อน');
    return;
  }
  const els = target.mode === 'span' ? [target.element] : target.elements;
  els.forEach((el) => {
    if (el.querySelector && el.querySelector('span[data-jline]')) {
      unwrapJustifySpans(el);
      delete el.dataset.justifyMode;
    }
  });

  const basePt = getElementLetterSpacingPt(els[0]);
  const nextPt = Math.max(-3, Math.min(8, Math.round((basePt + deltaPt) * 100) / 100));

  els.forEach((el) => {
    el.dataset.lsPt = String(nextPt);
    el.style.letterSpacing = nextPt === 0 ? '' : `${nextPt}pt`;
  });

  updateWordCharStatusUI(els[0]);
  markManualLayoutDirty();
}

function adjustTargetFontSize(deltaPt) {
  if (!isWordEditMode) return;
  const target = getTargetForCharFormatting();
  if (!target) {
    alert('กรุณาคลิกที่ย่อหน้า หรือลากคลุมข้อความที่ต้องการปรับขนาดก่อน');
    return;
  }
  const els = target.mode === 'span' ? [target.element] : target.elements;
  const basePt = getElementFontSizePt(els[0]);
  const nextPt = Math.max(8, Math.min(36, Math.round((basePt + deltaPt) * 2) / 2));

  els.forEach((el) => {
    el.dataset.fsPt = String(nextPt);
    el.style.fontSize = `${nextPt}pt`;
    if (el.dataset.justifyMode) {
      applyThaiJustifyToBlock(el, el.dataset.justifyMode === 'full');
    }
  });

  updateWordCharStatusUI(els[0]);
  markManualLayoutDirty();
}

function resetTargetCharFormat() {
  if (!isWordEditMode) return;
  const target = getTargetForCharFormatting();
  if (!target) return;
  const els = target.mode === 'span' ? [target.element] : target.elements;

  els.forEach((el) => {
    unwrapJustifySpans(el);
    delete el.dataset.justifyMode;
    delete el.dataset.lsPt;
    delete el.dataset.fsPt;
    el.style.letterSpacing = '';
    el.style.fontSize = '';
    el.style.textAlign = 'left';
    el.style.textAlignLast = '';
    el.style.textJustify = '';
    el.style.backgroundColor = '';
    el.style.color = '#000000';
  });

  updateWordCharStatusUI(els[0]);
  markManualLayoutDirty();
}

function setBlockTextAlign(alignMode) {
  if (!isWordEditMode) return;
  const sel = window.getSelection();
  let blocks = [];

  if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
    const range = sel.getRangeAt(0);
    const startEl = range.startContainer.nodeType === 3 ? range.startContainer.parentElement : range.startContainer;
    const endEl = range.endContainer.nodeType === 3 ? range.endContainer.parentElement : range.endContainer;
    const b1 = startEl?.closest('p, [data-free-block], td, th');
    const b2 = endEl?.closest('p, [data-free-block], td, th');
    if (b1 && b2 && b1 !== b2) {
      const page = b1.closest('.a4-page');
      const all = Array.from(page.querySelectorAll('p, [data-free-block]'));
      const i1 = all.indexOf(b1);
      const i2 = all.indexOf(b2);
      if (i1 >= 0 && i2 >= 0) {
        blocks = all.slice(Math.min(i1, i2), Math.max(i1, i2) + 1);
      }
    }
  }

  if (blocks.length === 0) {
    const blk = getCurrentEditableBlock();
    if (blk) blocks = [blk];
  }
  if (blocks.length === 0) {
    alert('กรุณาคลิกที่บรรทัดหรือย่อหน้าที่ต้องการจัดแนว');
    return;
  }

  blocks.forEach((b) => {
    if (alignMode === 'justify') {
      applyThaiJustifyToBlock(b, false);
    } else {
      unwrapJustifySpans(b);
      delete b.dataset.justifyMode;
      b.style.textAlign = alignMode;
      b.style.textJustify = '';
      b.style.textAlignLast = '';
    }
  });

  updateWordCharStatusUI(blocks[0]);
  markManualLayoutDirty();
}

function distributeLineFullWidth() {
  if (!isWordEditMode) return;
  const blk = getCurrentEditableBlock();
  if (!blk) {
    alert('กรุณาคลิกวางเคอร์เซอร์ที่บรรทัดหรือย่อหน้าที่ต้องการกระจายเต็มบรรทัดก่อน');
    return;
  }
  applyThaiJustifyToBlock(blk, true);
  updateWordCharStatusUI(blk);
  markManualLayoutDirty();
}

function justifyAllBodyParagraphs() {
  if (!isWordEditMode) return;
  let count = 0;
  document.querySelectorAll('#a4PreviewRoot .a4-page [data-slot^="body_"]').forEach((blk) => {
    const txt = (blk.innerText || '').trim();
    if (txt.startsWith('จึงเรียนมา')) return;
    applyThaiJustifyToBlock(blk, false);
    count++;
  });
  if (count === 0) {
    alert('ไม่พบย่อหน้าเนื้อหาให้จัดเต็มแนว');
    return;
  }
  updateWordCharStatusUI(getCurrentEditableBlock());
  markManualLayoutDirty();
}

function equalizePageFontSizes() {
  const cfg = workingLayoutConfig;
  const targetPt = cfg.fontSizePt || 16;
  const targetFont = "'TH Sarabun New', 'THSarabunNewWeb', 'TH SarabunPSK', 'Sarabun', sans-serif";

  document.querySelectorAll('#a4PreviewRoot .a4-page').forEach((page) => {
    page.style.fontSize = `${targetPt}pt`;
    page.style.fontFamily = targetFont;
    page.style.color = '#000000';

    page.querySelectorAll('p, div, span, td, th, b, i, u, strong, em, font').forEach((el) => {
      const slot = el.getAttribute('data-slot') || '';
      const region = el.getAttribute('data-doc-region') || '';
      if (slot === 'memoTitle_0' || region === 'copyStamp' || slot.startsWith('copyStamp')) {
        return;
      }
      if (el.closest('td')?.querySelector('[data-slot="memoTitle_0"]')) {
        return;
      }
      if (el.tagName === 'FONT') {
        el.removeAttribute('size');
        el.removeAttribute('face');
      }
      delete el.dataset.fsPt;
      el.style.fontFamily = targetFont;
      el.style.fontSize = `${targetPt}pt`;
      el.style.color = '#000000';
      if (!el.classList.contains('square-checkbox')) {
        el.style.backgroundColor = '';
      }
    });

    page.querySelectorAll('[data-justify-mode]').forEach((blk) => {
      applyThaiJustifyToBlock(blk, blk.dataset.justifyMode === 'full');
    });
  });

  updateWordCharStatusUI(getCurrentEditableBlock());
  markManualLayoutDirty();
}

// ==========================================
// 3.5 เครื่องมือปรับตารางอิสระบนหน้ากระดาษ A4
// ==========================================

function tableAddRow() {
  if (!isWordEditMode) return;
  const cell = getCurrentTableCell();
  if (!cell) {
    alert('กรุณาคลิกในช่องตารางที่ต้องการเพิ่มแถวก่อน');
    return;
  }
  const tr = cell.closest('tr');
  const table = cell.closest('table');
  if (!tr || !table) return;

  const newTr = tr.cloneNode(true);
  Array.from(newTr.cells).forEach((c, idx) => {
    if (c.tagName === 'TH') {
      const td = document.createElement('td');
      td.style.cssText = c.style.cssText;
      td.style.fontWeight = 'normal';
      c.replaceWith(td);
      c = td;
    }
    c.classList.remove('active-free-cell');
    if (idx === 0 && /^\d+$/.test((c.innerText || '').trim())) {
      c.innerHTML = String(table.rows.length);
    } else {
      c.innerHTML = '&nbsp;';
    }
  });

  if (tr.parentElement && tr.parentElement.tagName === 'THEAD') {
    let tbody = table.querySelector('tbody');
    if (!tbody) {
      tbody = document.createElement('tbody');
      table.appendChild(tbody);
    }
    tbody.insertBefore(newTr, tbody.firstChild);
  } else {
    tr.parentElement.insertBefore(newTr, tr.nextSibling);
  }
  markManualLayoutDirty();
}

function tableDeleteRow() {
  if (!isWordEditMode) return;
  const cell = getCurrentTableCell();
  if (!cell) {
    alert('กรุณาคลิกในช่องตารางที่ต้องการลบแถวก่อน');
    return;
  }
  const tr = cell.closest('tr');
  const table = cell.closest('table');
  if (!tr || !table) return;
  if (table.rows.length <= 1) {
    alert('ตารางต้องมีอย่างน้อย 1 แถว');
    return;
  }
  tr.remove();
  lastActiveTableCellEl = null;
  markManualLayoutDirty();
}

function tableAddColumn() {
  if (!isWordEditMode) return;
  const cell = getCurrentTableCell();
  if (!cell) {
    alert('กรุณาคลิกในช่องตารางที่ต้องการเพิ่มคอลัมน์ก่อน');
    return;
  }
  const table = cell.closest('table');
  if (!table) return;
  const colIdx = cell.cellIndex;

  Array.from(table.rows).forEach((row, rIdx) => {
    const refCell = row.cells[colIdx] || row.cells[row.cells.length - 1];
    const isHeader = refCell && refCell.tagName === 'TH';
    const newCell = document.createElement(isHeader ? 'th' : 'td');
    newCell.style.cssText = refCell ? refCell.style.cssText : 'border:1px solid #000000; padding:4pt 6pt; color:#000000;';
    if (rIdx === 0) {
      newCell.style.width = '14%';
    } else {
      newCell.style.width = '';
    }
    newCell.innerHTML = isHeader ? 'หัวข้อใหม่' : '&nbsp;';
    if (refCell && refCell.nextSibling) {
      row.insertBefore(newCell, refCell.nextSibling);
    } else {
      row.appendChild(newCell);
    }
  });
  markManualLayoutDirty();
}

function tableDeleteColumn() {
  if (!isWordEditMode) return;
  const cell = getCurrentTableCell();
  if (!cell) {
    alert('กรุณาคลิกในช่องตารางที่ต้องการลบคอลัมน์ก่อน');
    return;
  }
  const table = cell.closest('table');
  if (!table) return;
  const colIdx = cell.cellIndex;
  if ((table.rows[0]?.cells.length || 0) <= 1) {
    alert('ตารางต้องมีอย่างน้อย 1 คอลัมน์');
    return;
  }

  Array.from(table.rows).forEach((row) => {
    if (row.cells[colIdx]) {
      row.cells[colIdx].remove();
    }
  });
  lastActiveTableCellEl = null;
  markManualLayoutDirty();
}

function tableAdjustColumnWidth(deltaPct) {
  if (!isWordEditMode) return;
  const cell = getCurrentTableCell();
  if (!cell) {
    alert('กรุณาคลิกในคอลัมน์ที่ต้องการปรับความกว้างก่อน');
    return;
  }
  const table = cell.closest('table');
  if (!table || !table.rows[0]) return;
  const colIdx = cell.cellIndex;
  const headerCell = table.rows[0].cells[colIdx];
  if (!headerCell) return;

  const tblWidth = table.getBoundingClientRect().width || 600;
  let curPct = parseFloat(headerCell.style.width);
  if (!headerCell.style.width.includes('%') || !Number.isFinite(curPct)) {
    curPct = Math.round((headerCell.getBoundingClientRect().width / tblWidth) * 100);
  }
  const nextPct = Math.max(4, Math.min(85, Math.round(curPct + deltaPct)));
  headerCell.style.width = `${nextPct}%`;
  table.style.tableLayout = 'fixed';
  markManualLayoutDirty();
}

function tableAdjustCellPadding(deltaPt) {
  if (!isWordEditMode) return;
  const cell = getCurrentTableCell();
  if (!cell) {
    alert('กรุณาคลิกในตารางที่ต้องการปรับระยะความโปร่งก่อน');
    return;
  }
  const table = cell.closest('table');
  if (!table) return;

  table.querySelectorAll('th, td').forEach((c) => {
    const curTopPx = parseFloat(getComputedStyle(c).paddingTop) || 4;
    const curPt = Math.round(curTopPx * 0.75);
    const nextPt = Math.max(1, curPt + deltaPt);
    c.style.paddingTop = `${nextPt}pt`;
    c.style.paddingBottom = `${nextPt}pt`;
  });
  markManualLayoutDirty();
}

function tableToggleBorders() {
  if (!isWordEditMode) return;
  const cell = getCurrentTableCell();
  if (!cell) {
    alert('กรุณาคลิกในตารางที่ต้องการเปิด/ปิดเส้นขอบก่อน');
    return;
  }
  const table = cell.closest('table');
  if (!table) return;

  const firstCell = table.querySelector('th, td');
  const hasBorder = firstCell && getComputedStyle(firstCell).borderTopStyle !== 'none' && parseFloat(getComputedStyle(firstCell).borderTopWidth) > 0;

  table.querySelectorAll('th, td').forEach((c) => {
    if (hasBorder) {
      c.style.border = 'none';
    } else {
      c.style.border = '1px solid #000000';
    }
  });
  markManualLayoutDirty();
}

function insertNewEditableTable() {
  if (!isWordEditMode) return;
  const cfg = workingLayoutConfig;
  const tableHtml = `
    <table style="width:100%; table-layout:fixed; border-collapse:collapse; margin:8pt 0; font-size:${cfg.fontSizePt}pt; line-height:${cfg.lineHeight}; color:#000000;">
      <thead>
        <tr>
          <th style="border:1px solid #000000; padding:5pt; width:10%; text-align:center; font-weight:bold; color:#000000;">ที่</th>
          <th style="border:1px solid #000000; padding:5pt; width:45%; text-align:center; font-weight:bold; color:#000000;">รายการ</th>
          <th style="border:1px solid #000000; padding:5pt; width:45%; text-align:center; font-weight:bold; color:#000000;">หมายเหตุ</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td style="border:1px solid #000000; padding:4pt 6pt; text-align:center; color:#000000;">1</td>
          <td style="border:1px solid #000000; padding:4pt 6pt; color:#000000;">&nbsp;</td>
          <td style="border:1px solid #000000; padding:4pt 6pt; color:#000000;">&nbsp;</td>
        </tr>
        <tr>
          <td style="border:1px solid #000000; padding:4pt 6pt; text-align:center; color:#000000;">2</td>
          <td style="border:1px solid #000000; padding:4pt 6pt; color:#000000;">&nbsp;</td>
          <td style="border:1px solid #000000; padding:4pt 6pt; color:#000000;">&nbsp;</td>
        </tr>
      </tbody>
    </table>
    <p data-free-block="1" style="margin:6pt 0 0 0; font-size:${cfg.fontSizePt}pt; color:#000000;">&nbsp;</p>
  `;
  const sel = window.getSelection();
  const anchorEl = sel && sel.rangeCount > 0 ? (sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode) : null;
  if (anchorEl && anchorEl.closest && anchorEl.closest('#a4PreviewRoot .a4-page')) {
    insertHtmlAtCaret(tableHtml);
  } else {
    const firstPage = document.querySelector('#a4PreviewRoot .a4-page');
    if (firstPage) {
      const div = document.createElement('div');
      div.innerHTML = tableHtml;
      while (div.firstChild) firstPage.appendChild(div.firstChild);
      markManualLayoutDirty();
    }
  }
}

// ==========================================
// 4. การแสดงผลกระดาษ A4, ล็อคบรรทัดก่อนพิมพ์ และส่งออก Word
// ==========================================

function renderGarudaHtml(sizeCm) {
  return `<img src="${GARUDA_SRC}" alt="ตราครุฑ" style="height:${sizeCm}cm; width:auto; display:block; margin:0 auto; object-fit:contain;" onerror="this.style.display='none'" />`;
}

function renderExternalPageHtml(tpl, vals, person, pageIdx = 0) {
  const cfg = workingLayoutConfig;
  const eff = getEffectiveValuesForPerson(vals, person);
  const docNumber = resolveTokens(eff.docNumber || '', eff, person, tpl);
  const agencyName = resolveTokens(eff.agencyName || '', eff, person, tpl);
  const agencyAddress = resolveTokens(eff.agencyAddress || '', eff, person, tpl);
  const docDate = resolveTokens(eff.docDate || '', eff, person, tpl);
  const subject = resolveTokens(eff.subject || '', eff, person, tpl);
  const recipient = resolveTokens(eff.recipient || '', eff, person, tpl);
  const attachments = resolveTokens(eff.attachments || '', eff, person, tpl);
  const signerName = resolveTokens(eff.signerName || '', eff, person, tpl);
  const signerPosition = resolveTokens(eff.signerPosition || '', eff, person, tpl);
  const footerUnit = resolveTokens(eff.footerUnit || '', eff, person, tpl);
  const footerPhone = resolveTokens(eff.footerPhone || '', eff, person, tpl);
  const footerEmail = resolveTokens(eff.footerEmail || '', eff, person, tpl);
  const paragraphs = getEffectiveParagraphs(tpl, eff, person);

  return `
  <div class="a4-page a4-page-external" data-page-type="external" data-page-idx="${pageIdx}">
    <div>
      ${includeCopyStamp ? '<div data-doc-region="copyStamp" style="text-align:center; color:#cc1111; font-weight:bold; font-size:26pt; line-height:1; margin-bottom:4pt;">สำเนา</div>' : ''}
      <div class="ext-header-grid">
        <div data-doc-region="docNumber" style="align-self:end; padding-bottom:2pt;">ที่&nbsp;&nbsp;${escapeHtml(docNumber)}</div>
        <div style="display:flex; justify-content:center;">${renderGarudaHtml(3)}</div>
        <div data-doc-region="agencyBlock" style="padding-top:${cfg.agencyTopCm}cm; padding-left:4pt; line-height:1.24;">
          <div>${escapeHtml(agencyName)}</div>
          <div>${escapeHtml(agencyAddress)}</div>
        </div>
      </div>

      <div class="ext-date-row" data-doc-region="docDate" style="padding-left:${cfg.dateLeftPct}%;">${escapeHtml(docDate)}</div>

      <div style="display:flex; align-items:baseline; gap:${cfg.labelGapPx}px; margin-bottom:4pt;">
        <span style="white-space:nowrap;">เรื่อง</span>
        <span data-doc-region="subject" style="flex:1;">${escapeHtml(subject)}</span>
      </div>

      <div style="display:flex; align-items:baseline; gap:${cfg.labelGapPx}px; margin-bottom:4pt;">
        <span style="white-space:nowrap;">เรียน</span>
        <span data-doc-region="recipient" style="flex:1;">${escapeHtml(recipient)}</span>
      </div>

      ${attachments ? `
      <div style="display:flex; align-items:flex-start; gap:${cfg.labelGapPx}px; margin-bottom:6pt;">
        <span style="white-space:nowrap;">สิ่งที่ส่งมาด้วย</span>
        <div data-doc-region="attachments" style="flex:1;">${escapeHtml(attachments)}</div>
      </div>` : ''}

      <div data-doc-region="body" style="margin-top:6pt;">
        ${paragraphs.map((p) => {
          const isClosing = cfg.closingNoWrap && p.trim().startsWith('จึงเรียนมา') && p.trim().length <= 105 && !p.includes('\n');
          return `<p class="${isClosing ? 'doc-indent-singleline' : 'doc-indent'}" style="margin:0 0 ${cfg.paragraphGapPt}pt 0;">${escapeHtml(p)}</p>`;
        }).join('')}
      </div>

      <div class="ext-sign-grid" style="grid-template-columns:${cfg.signLeftPct}% ${100 - cfg.signLeftPct}%;">
        <div></div>
        <div data-doc-region="signerBlock" style="text-align:center; line-height:1.3;">
          <div style="margin-bottom:${cfg.signGapPt}pt;">${escapeHtml(tpl.signOffPhrase || 'ขอแสดงความนับถือ')}</div>
          <div>(${escapeHtml(signerName || '.............................................')})</div>
          <div>${escapeHtml(signerPosition)}</div>
        </div>
      </div>
    </div>

    <div data-doc-region="footerBlock" style="margin-top:${cfg.footerTopPt}pt; font-size:${cfg.fontSizePt}pt; line-height:${cfg.lineHeight};">
      ${footerUnit ? `<div>${escapeHtml(footerUnit)}</div>` : ''}
      ${footerPhone ? `<div>โทร.&nbsp;&nbsp;${escapeHtml(footerPhone)}</div>` : ''}
      ${footerEmail ? `<div>ไปรษณีย์อิเล็กทรอนิกส์ : ${escapeHtml(footerEmail)}</div>` : ''}
    </div>
  </div>`;
}

function renderMemoPageHtml(tpl, vals, person, pageIdx = 0) {
  const cfg = workingLayoutConfig;
  const eff = getEffectiveValuesForPerson(vals, person);
  const department = resolveTokens(eff.department || eff.agencyName || '', eff, person, tpl);
  const docNumber = resolveTokens(eff.docNumber || '', eff, person, tpl);
  const docDate = resolveTokens(eff.docDate || '', eff, person, tpl);
  const subject = resolveTokens(eff.subject || '', eff, person, tpl);
  const recipient = resolveTokens(eff.recipient || '', eff, person, tpl);
  const signerName = resolveTokens(eff.signerName || '', eff, person, tpl);
  const signerPosition = resolveTokens(eff.signerPosition || '', eff, person, tpl);
  const paragraphs = getEffectiveParagraphs(tpl, eff, person);

  return `
  <div class="a4-page a4-page-memo" data-page-type="memo" data-page-idx="${pageIdx}">
    ${includeCopyStamp ? '<div data-doc-region="copyStamp" style="text-align:center; color:#cc1111; font-weight:bold; font-size:24pt; line-height:1; margin-bottom:4pt;">สำเนา</div>' : ''}
    <div style="position:relative; display:flex; align-items:flex-end; justify-content:center; min-height:1.6cm; margin-bottom:10pt;">
      <div style="position:absolute; left:0; bottom:0;">${renderGarudaHtml(1.5)}</div>
      <div style="font-size:29pt; font-weight:bold; line-height:1; color:#000000;">บันทึกข้อความ</div>
    </div>

    <div style="font-size:${cfg.fontSizePt}pt; line-height:${cfg.lineHeight}; color:#000000;">
      <div data-doc-region="agencyBlock" style="margin-bottom:3pt; font-size:${cfg.fontSizePt}pt; color:#000000;"><b>ส่วนราชการ</b>&nbsp;&nbsp;${escapeHtml(department)}</div>
      <div style="display:grid; grid-template-columns:52% 48%; margin-bottom:3pt; font-size:${cfg.fontSizePt}pt; color:#000000;">
        <div data-doc-region="docNumber" style="font-size:${cfg.fontSizePt}pt; color:#000000;"><b>ที่</b>&nbsp;&nbsp;${escapeHtml(docNumber)}</div>
        <div data-doc-region="docDate" style="font-size:${cfg.fontSizePt}pt; color:#000000;"><b>วันที่</b>&nbsp;&nbsp;${escapeHtml(docDate)}</div>
      </div>
      <div data-doc-region="subject" style="border-bottom:1px solid #000000; padding-bottom:4pt; margin-bottom:8pt; font-size:${cfg.fontSizePt}pt; color:#000000;">
        <b>เรื่อง</b>&nbsp;&nbsp;${escapeHtml(subject)}
      </div>
      <div data-doc-region="recipient" style="margin-bottom:8pt; font-size:${cfg.fontSizePt}pt; color:#000000;"><b>เรียน</b>&nbsp;&nbsp;${escapeHtml(recipient)}</div>

      <div data-doc-region="body" style="font-size:${cfg.fontSizePt}pt; color:#000000;">
        ${paragraphs.map((p) => `<p class="doc-indent" style="margin:0 0 ${cfg.paragraphGapPt}pt 0; font-size:${cfg.fontSizePt}pt; color:#000000;">${escapeHtml(p)}</p>`).join('')}
      </div>

      <div style="display:grid; grid-template-columns:${Math.max(25, cfg.signLeftPct + 15)}% ${Math.min(75, 85 - cfg.signLeftPct)}%; margin-top:26pt; font-size:${cfg.fontSizePt}pt; color:#000000;">
        <div></div>
        <div data-doc-region="signerBlock" style="text-align:center; line-height:1.4; font-size:${cfg.fontSizePt}pt; color:#000000;">
          <div>(ลงชื่อ)......................................................</div>
          <div style="margin-top:4pt;">(${escapeHtml(signerName || '.............................................')})</div>
          <div>${escapeHtml(signerPosition)}</div>
        </div>
      </div>
    </div>
  </div>`;
}

function renderAttachmentPageHtml(tpl, vals, rows, pageIdx = 1) {
  const cfg = workingLayoutConfig;
  const attCols = getAttachmentColumns(tpl);
  const agencyName = resolveTokens(vals.agencyName || vals.department || '', vals, rows[0], tpl);
  const title = tpl.attachmentTitle || 'บัญชีรายชื่อนักศึกษาที่ขอตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษา';
  const effectiveRows = rows.length > 0 ? rows : [createEmptyRow()];

  const headersHtml = attCols.map((col) => {
    const wStyle = col.width ? `width:${col.width}%;` : '';
    return `<th style="border:1px solid #000000; padding:5pt; ${wStyle} text-align:center; font-weight:bold; color:#000000;">${escapeHtml(col.label)}</th>`;
  }).join('');

  const rowsHtml = effectiveRows.map((p, idx) => `
    <tr>
      ${attCols.map((col) => {
        const align = col.align || (col.key === '__index' || col.key === 'studentCode' ? 'center' : 'left');
        const val = getAttachmentCellDisplayValue(p, col.key, idx);
        return `<td style="border:1px solid #000000; padding:4pt 6pt; text-align:${align}; font-size:${cfg.fontSizePt}pt; line-height:${cfg.lineHeight}; color:#000000; word-wrap:break-word;">${escapeHtml(val)}</td>`;
      }).join('')}
    </tr>`).join('');

  return `
  <div class="a4-page a4-page-attachment" data-page-type="attachment" data-page-idx="${pageIdx}">
    <div data-doc-region="attachmentHeader" style="text-align:center; margin-bottom:10pt; line-height:1.35; color:#000000;">
      <div style="font-size:${cfg.fontSizePt}pt; font-weight:bold; color:#000000;">${escapeHtml(agencyName)}</div>
      <div style="font-size:${cfg.fontSizePt}pt; font-weight:bold; color:#000000;">${escapeHtml(title)}</div>
    </div>

    <table style="width:100%; table-layout:fixed; border-collapse:collapse; margin-bottom:14pt; font-size:${cfg.fontSizePt}pt; line-height:${cfg.lineHeight}; color:#000000;">
      <thead>
        <tr>${headersHtml}</tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div data-doc-region="attachmentCheckboxes" style="padding-left:14mm; margin-bottom:18pt; font-size:${cfg.fontSizePt}pt; color:#000000;">
      <div style="display:flex; align-items:center; gap:12px; margin-bottom:6pt;">
        <span class="square-checkbox"></span>
        <span>สำเร็จการศึกษาจริง และเป็นวุฒิการศึกษาที่ถูกต้องทุกรายการ จำนวน ............ ราย</span>
      </div>
      <div style="display:flex; align-items:center; gap:12px;">
        <span class="square-checkbox"></span>
        <span>เป็นเอกสารที่ไม่ถูกต้อง จำนวน ............ ราย (โปรดระบุรายละเอียดในช่องหมายเหตุ)</span>
      </div>
    </div>

    <div data-doc-region="attachmentVerified" style="margin-bottom:22pt; font-size:${cfg.fontSizePt}pt; color:#000000;">ตรวจสอบ และตรวจทานถูกต้องแล้ว</div>

    <div data-doc-region="attachmentSigners" style="display:grid; grid-template-columns:20% 80%; margin-bottom:28pt; font-size:${cfg.fontSizePt}pt; line-height:1.4; color:#000000;">
      <div></div>
      <div>
        <div style="margin-bottom:16pt;">
          <div data-att-sign-line="1" data-pl="20%" data-mb="0pt" style="white-space:nowrap;">(ลงชื่อ) .................................................... นายทะเบียน</div>
          <div data-att-sign-line="1" data-pl="calc(20% + 34pt)" data-mb="16pt" style="padding-left:34pt;">(..................................................)</div>
        </div>
        <div>
          <div data-att-sign-line="1" data-pl="20%" data-mb="0pt" style="white-space:nowrap;">(ลงชื่อ) .................................................... หัวหน้าสถานศึกษา</div>
          <div data-att-sign-line="1" data-pl="calc(20% + 34pt)" data-mb="0pt" style="padding-left:34pt;">(..................................................)</div>
        </div>
      </div>
    </div>

    <div data-doc-region="attachmentStampNote" style="text-align:center; font-size:${cfg.fontSizePt}pt; margin-top:20pt; color:#000000;">โปรดประทับตราสถาบันด้วยจึงสมบูรณ์</div>
  </div>`;
}

function renderFreshPreviewFromTemplate() {
  const tpl = getActiveTemplate();
  if (!tpl) return;
  const pages = [];

  if (printMode === 'individual' && peopleList.length > 0) {
    peopleList.forEach((person) => {
      pages.push(tpl.category === 'memo'
        ? renderMemoPageHtml(tpl, fieldValues, person, pages.length)
        : renderExternalPageHtml(tpl, fieldValues, person, pages.length));
      if (includeAttachment) {
        pages.push(renderAttachmentPageHtml(tpl, fieldValues, [person], pages.length));
      }
    });
  } else {
    pages.push(tpl.category === 'memo'
      ? renderMemoPageHtml(tpl, fieldValues, peopleList[0], pages.length)
      : renderExternalPageHtml(tpl, fieldValues, peopleList[0], pages.length));
    if (includeAttachment) {
      pages.push(renderAttachmentPageHtml(tpl, fieldValues, peopleList, pages.length));
    }
  }

  document.getElementById('a4PreviewRoot').innerHTML = pages.join('');
  document.getElementById('previewMetaLabel').textContent =
    `ตัวอย่างกระดาษ A4 · ${peopleList.length} รายชื่อ · ${pages.length} หน้า`;
  updateWordEditStatusUI();
}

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

async function exportToWordDoc() {
  const tpl = getActiveTemplate();
  if (!tpl) return;
  const cfg = workingLayoutConfig;
  const garudaDataUrl = await loadGarudaDataUrl();

  const root = document.getElementById('a4PreviewRoot');
  const clone = root.cloneNode(true);
  clone.querySelectorAll('.active-free-line').forEach((el) => el.classList.remove('active-free-line'));
  clone.querySelectorAll('.active-free-cell').forEach((el) => el.classList.remove('active-free-cell'));

  if (garudaDataUrl) {
    clone.querySelectorAll('img').forEach((img) => {
      img.setAttribute('src', garudaDataUrl);
    });
  }

  const pages = Array.from(clone.querySelectorAll('.a4-page'));
  const pagesHtml = pages.map((page, idx) => {
    page.removeAttribute('contenteditable');
    page.classList.remove('is-word-editing');
    page.style.width = '100%';
    page.style.minHeight = 'auto';
    page.style.padding = '0';
    page.style.margin = '0';
    page.style.boxShadow = 'none';
    page.style.color = '#000000';
    const pageBreak = idx < pages.length - 1
      ? '<br clear="all" style="page-break-before:always; mso-break-type:section-break;" />'
      : '';
    return `<div style="font-family:'TH Sarabun New','Sarabun',sans-serif; font-size:${cfg.fontSizePt}pt; line-height:${cfg.lineHeight}; color:#000000;">${page.innerHTML}</div>${pageBreak}`;
  }).join('\n');

  const wordHtml = `
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(tpl.shortName || tpl.name)}</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
      <w:DoNotOptimizeForBrowser/>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page WordSection1 {
      size: 21cm 29.7cm;
      margin: ${cfg.marginTopCm}cm ${cfg.marginRightCm}cm ${cfg.marginBottomCm}cm ${cfg.marginLeftCm}cm;
      mso-header-margin: 1.25cm;
      mso-footer-margin: 1.25cm;
      mso-paper-source: 0;
    }
    div.WordSection1 { page: WordSection1; }
    body, p, td, th, div, span {
      font-family: 'TH Sarabun New', 'TH SarabunPSK', 'Sarabun', sans-serif;
      font-size: ${cfg.fontSizePt}pt;
      line-height: ${cfg.lineHeight};
      color: #000000;
    }
    .doc-indent, .doc-indent-singleline {
      text-indent: ${cfg.indentMm}mm;
    }
    table { border-collapse: collapse; }
  </style>
</head>
<body>
  <div class="WordSection1">${pagesHtml}</div>
</body>
</html>`;

  const blob = new Blob(['\ufeff', wordHtml], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = (tpl.shortName || tpl.name || 'document').replace(/[\\/:*?"<>|]/g, '_');
  a.href = url;
  a.download = `${safeName}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function freezeScreenLinesForPrint() {
  if (printFrozenSnapshots) return;
  const pages = Array.from(document.querySelectorAll('#a4PreviewRoot .a4-page'));
  if (pages.length === 0) return;

  printFrozenSnapshots = pages.map((p) => p.innerHTML);

  pages.forEach((pageEl) => {
    const actualScale = Math.max(0.2, pageEl.getBoundingClientRect().width / Math.max(1, pageEl.offsetWidth));

    pageEl.querySelectorAll('p, [data-free-block="1"]').forEach((blk) => {
      if (blk.closest('table') || blk.querySelector('span[data-jline]') || blk.querySelector('span[data-print-line]')) {
        return;
      }
      const txt = (blk.innerText || '').trim();
      if (!txt) return;

      const cs = getComputedStyle(blk);
      const padL = parseFloat(cs.paddingLeft) || 0;
      const padR = parseFloat(cs.paddingRight) || 0;
      const indentPx = parseFloat(cs.textIndent) || 0;
      const fullAvailPx = blk.clientWidth - padL - padR;
      const firstLineAvailPx = fullAvailPx - indentPx;
      const fontSizePx = parseFloat(cs.fontSize) || 21.3;
      const lineJumpThreshold = Math.max(6, fontSizePx * 0.45 * actualScale);

      const walker = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT, null);
      const textNodes = [];
      let tn;
      while ((tn = walker.nextNode())) {
        if (tn.nodeValue && tn.nodeValue.length > 0) textNodes.push(tn);
      }
      if (textNodes.length === 0) return;

      const seg = (typeof Intl !== 'undefined' && Intl.Segmenter)
        ? new Intl.Segmenter('th', { granularity: 'grapheme' })
        : null;
      const graphemes = [];
      textNodes.forEach((node) => {
        const val = node.nodeValue;
        if (seg) {
          for (const part of seg.segment(val)) {
            graphemes.push({ node, start: part.index, end: part.index + part.segment.length, text: part.segment });
          }
        } else {
          let idx = 0;
          for (const ch of val) {
            graphemes.push({ node, start: idx, end: idx + ch.length, text: ch });
            idx += ch.length;
          }
        }
      });

      const lines = [];
      let curLine = { graphemes: [], hardBreakAfter: false };
      let curTop = null;
      const mr = document.createRange();

      for (let i = 0; i < graphemes.length; i++) {
        const g = graphemes[i];
        if (g.text === '\n' || g.text === '\r') {
          curLine.hardBreakAfter = true;
          lines.push(curLine);
          curLine = { graphemes: [], hardBreakAfter: false };
          curTop = null;
          continue;
        }
        mr.setStart(g.node, g.start);
        mr.setEnd(g.node, g.end);
        const rect = mr.getBoundingClientRect();
        if (rect.height > 1 && rect.width > 0.1) {
          if (curTop === null) curTop = rect.top;
          else if ((rect.top - curTop) > lineJumpThreshold) {
            lines.push(curLine);
            curLine = { graphemes: [], hardBreakAfter: false };
            curTop = rect.top;
          }
        }
        curLine.graphemes.push(g);
      }
      if (curLine.graphemes.length > 0) lines.push(curLine);
      if (lines.length <= 1) return;

      const specs = lines.map((line, idx) => {
        const gs = line.graphemes.slice();
        if (idx > 0 && !lines[idx - 1].hardBreakAfter) {
          while (gs.length > 0 && /^[\s\u00a0]+$/.test(gs[0].text)) gs.shift();
        }
        while (gs.length > 0 && /^[\s\u00a0]+$/.test(gs[gs.length - 1].text)) gs.pop();
        const addBrAfter = (!line.hardBreakAfter && idx < lines.length - 1);
        if (gs.length === 0) return { valid: false, addBrAfter };

        const firstG = gs[0];
        const lastG = gs[gs.length - 1];
        let tightenPt = 0;
        const lr = document.createRange();
        lr.setStart(firstG.node, firstG.start);
        lr.setEnd(lastG.node, lastG.end);
        const rects = Array.from(lr.getClientRects()).filter((rt) => rt.width > 0.1 && rt.height > 1);
        if (rects.length > 0 && gs.length > 1) {
          const lineW = (Math.max(...rects.map((rt) => rt.right)) - Math.min(...rects.map((rt) => rt.left))) / actualScale;
          const targetW = (idx === 0) ? firstLineAvailPx : fullAvailPx;
          if (lineW > targetW - 1.5) {
            const overPx = lineW - (targetW - 1.5);
            tightenPt = Math.max(-0.5, Math.round((-(overPx / (gs.length - 1)) * 0.75) * 1000) / 1000);
          }
        }
        return {
          valid: true,
          startNode: firstG.node,
          startOffset: firstG.start,
          endNode: lastG.node,
          endOffset: lastG.end,
          tightenPt,
          addBrAfter
        };
      });

      for (let i = specs.length - 1; i >= 0; i--) {
        const sp = specs[i];
        if (!sp.valid) continue;
        try {
          const r = document.createRange();
          r.setStart(sp.startNode, sp.startOffset);
          r.setEnd(sp.endNode, sp.endOffset);
          const frag = r.extractContents();
          const span = document.createElement('span');
          span.setAttribute('data-print-line', '1');
          span.style.whiteSpace = 'nowrap';
          if (sp.tightenPt < 0) span.style.letterSpacing = `${sp.tightenPt}pt`;
          span.appendChild(frag);
          r.insertNode(span);
          if (sp.addBrAfter) {
            const br = document.createElement('br');
            br.setAttribute('data-print-br', '1');
            span.after(br);
          }
        } catch { /* ignore */ }
      }
    });
  });
}

function unfreezeScreenLinesAfterPrint() {
  if (!printFrozenSnapshots) return;
  const pages = Array.from(document.querySelectorAll('#a4PreviewRoot .a4-page'));
  pages.forEach((p, idx) => {
    if (printFrozenSnapshots[idx] !== undefined) {
      p.innerHTML = printFrozenSnapshots[idx];
    }
  });
  printFrozenSnapshots = null;
}

window.addEventListener('beforeprint', freezeScreenLinesForPrint);
window.addEventListener('afterprint', unfreezeScreenLinesAfterPrint);

function printPdf() {
  const wasEditing = isWordEditMode;
  if (wasEditing) {
    document.querySelectorAll('#a4PreviewRoot .a4-page').forEach((p) => {
      p.classList.remove('is-word-editing');
      p.removeAttribute('contenteditable');
    });
  }
  freezeScreenLinesForPrint();
  window.print();
  setTimeout(() => {
    unfreezeScreenLinesAfterPrint();
    if (wasEditing) updateWordEditStatusUI();
  }, 300);
}

function renderPreview(forceFresh = false, ignoreSaved = false) {
  const tpl = getActiveTemplate();
  if (!tpl) return;

  const savedHtml = (!forceFresh && !ignoreSaved)
    ? (tpl.savedFormHtml || getSavedPagesMap()[tpl.id]?.html || '')
    : '';

  if (savedHtml) {
    const root = document.getElementById('a4PreviewRoot');
    root.innerHTML = savedHtml;
    isManualLayoutActive = true;
    const totalPages = root.querySelectorAll('.a4-page').length;
    document.getElementById('previewMetaLabel').textContent =
      `ตัวอย่างกระดาษ A4 · ${peopleList.length} รายชื่อ · ${totalPages} หน้า (ล็อคฟอร์มที่บันทึกไว้)`;
    updateWordEditStatusUI();
    return;
  }

  isManualLayoutActive = false;
  renderFreshPreviewFromTemplate();

  if (!forceFresh && tpl.customLineStyles && Object.keys(tpl.customLineStyles).length > 0) {
    const root = document.getElementById('a4PreviewRoot');
    Object.keys(tpl.customLineStyles).forEach((slot) => {
      const el = root.querySelector(`[data-slot="${slot}"]`);
      if (el && tpl.customLineStyles[slot]) {
        el.setAttribute('style', tpl.customLineStyles[slot]);
      }
    });
  }
}

// ==========================================
// 5. การเลือกแบบฟอร์ม และช่องกรอกฝั่งซ้าย
// ==========================================

function renderTemplateDropdown() {
  const select = document.getElementById('templateSelect');
  const btnSelect = document.getElementById('btnTargetTplSelect');
  if (select) {
    select.innerHTML = templates
      .map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}</option>`)
      .join('');
    select.value = activeTemplateId;
  }
  if (btnSelect) {
    btnSelect.innerHTML = templates
      .map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.shortName || t.name)}</option>`)
      .join('');
  }
}

function renderDynamicFields() {
  const tpl = getActiveTemplate();
  const container = document.getElementById('dynamicFieldsContainer');
  if (!tpl || !container) return;

  container.innerHTML = (tpl.fields || []).map((f) => {
    if (f.type === 'textarea') {
      return `
        <div>
          <label class="block text-[11px] font-medium text-slate-700 mb-1">${escapeHtml(f.label)}</label>
          <textarea data-field-key="${escapeHtml(f.key)}" rows="2" class="w-full text-xs bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"></textarea>
        </div>`;
    }
    return `
      <div>
        <label class="block text-[11px] font-medium text-slate-700 mb-1">${escapeHtml(f.label)}</label>
        <input data-field-key="${escapeHtml(f.key)}" type="text" class="w-full text-xs bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600" />
      </div>`;
  }).join('');

  container.querySelectorAll('[data-field-key]').forEach((el) => {
    const key = el.getAttribute('data-field-key');
    el.value = fieldValues[key] ?? '';
    el.addEventListener('input', () => {
      fieldValues[key] = el.value;
      if (autoBodySync) {
        customBodyText = buildAutoBodyText(tpl, fieldValues, peopleList[0]);
        document.getElementById('customBodyTextarea').value = customBodyText;
      }
      setFormSaveStatus('dirty');
      if (isManualLayoutActive || isWordEditMode) {
        document.querySelectorAll('#a4PreviewRoot .a4-page[data-page-type="external"], #a4PreviewRoot .a4-page[data-page-type="memo"]').forEach((p, idx) => {
          const person = printMode === 'individual' ? (peopleList[idx] || peopleList[0]) : peopleList[0];
          updatePage1DataFromSidebar(p, tpl, fieldValues, person);
        });
      } else {
        renderFreshPreviewFromTemplate();
      }
    });
  });
}

function selectTemplate(tplId) {
  const tpl = templates.find((t) => t.id === tplId) || templates[0];
  if (!tpl) return;

  activeTemplateId = tpl.id;
  const select = document.getElementById('templateSelect');
  if (select) select.value = tpl.id;

  lastActiveBlockEl = null;
  lastActiveTableCellEl = null;

  workingLayoutConfig = getTemplateLayoutConfig(tpl);
  applyLayoutStylesToDocument(workingLayoutConfig);
  syncLayoutPanelInputs();

  fieldValues = {};
  (tpl.fields || []).forEach((f) => {
    fieldValues[f.key] = f.defaultValue ?? '';
  });

  includeAttachment = Boolean(tpl.includeAttachmentList);
  includeCopyStamp = Boolean(tpl.includeCopyStampDefault);
  const attChk = document.getElementById('includeAttachmentChk');
  const copyChk = document.getElementById('includeCopyStampChk');
  if (attChk) attChk.checked = includeAttachment;
  if (copyChk) copyChk.checked = includeCopyStamp;

  autoBodySync = true;
  const autoChk = document.getElementById('autoBodySyncChk');
  if (autoChk) autoChk.checked = true;
  customBodyText = buildAutoBodyText(tpl, fieldValues, peopleList[0]);
  const bodyArea = document.getElementById('customBodyTextarea');
  if (bodyArea) bodyArea.value = customBodyText;

  const savedAt = getSavedPagesMap()[tpl.id]?.savedAt;
  const hasSaved = Boolean(tpl.savedFormHtml || getSavedPagesMap()[tpl.id]?.html);
  isWordEditMode = !hasSaved;

  renderDynamicFields();
  renderPeoplePreview();
  renderPreview(false, false);

  if (hasSaved) {
    setFormSaveStatus('saved', savedAt ? `🔒 ล็อคฟอร์มที่บันทึกแล้ว (${savedAt})` : '🔒 ล็อคฟอร์มที่บันทึกแล้ว');
  } else {
    setFormSaveStatus('ready', '🔓 จัดอิสระทั้งหน้า (กด "💾 บันทึกฟอร์ม" เพื่อล็อค)');
  }
  setDataApplyStatus('');
  updateWordCharStatusUI(null);

  if (isAdminMode) {
    renderAdminColumnsList();
  }
}

// ==========================================
// 6. ตารางรายชื่อ Excel (Modal + นำเข้า/ส่งออก)
// ==========================================

function createEmptyRow() {
  return {
    prefix: '',
    firstName: '',
    lastName: '',
    recipient: '',
    subject: '',
    studentCode: '',
    qualification: '',
    graduationYear: '',
    previousSchool: '',
    note: '',
    customData: {}
  };
}

function getRowCellValue(person, colKey) {
  if (!person) return '';
  const isStandard = MASTER_COLUMNS.some((c) => c.key === colKey);
  if (isStandard) return person[colKey] || '';
  return (person.customData && person.customData[colKey]) || '';
}

function setRowCellValue(person, colKey, value) {
  if (!person) return;
  const isStandard = MASTER_COLUMNS.some((c) => c.key === colKey);
  if (isStandard) {
    person[colKey] = value;
  } else {
    if (!person.customData) person.customData = {};
    person.customData[colKey] = value;
  }
}

function renderPeoplePreview() {
  const summary = document.getElementById('peopleSummary');
  const box = document.getElementById('peoplePreviewBox');
  if (summary) summary.textContent = `${peopleList.length} รายชื่อ`;
  if (!box) return;

  if (peopleList.length === 0) {
    box.innerHTML = '<div class="p-3 text-center text-xs text-slate-400">ยังไม่มีรายชื่อ — คลิกเพื่อกรอกหรือเลือกไฟล์ Excel</div>';
    return;
  }

  box.innerHTML = peopleList.map((p, idx) => {
    const fullName = getPersonFullName(p) || '(ไม่ระบุชื่อ)';
    const subParts = [
      p.studentCode ? `รหัส ${p.studentCode}` : '',
      p.qualification || '',
      p.recipient ? `เรียน: ${p.recipient}` : ''
    ].filter(Boolean).join(' · ');
    return `
      <div class="px-2.5 py-1.5 text-xs flex items-center justify-between gap-2 hover:bg-blue-50/50">
        <div class="min-w-0">
          <div class="font-medium text-slate-800 truncate">${idx + 1}. ${escapeHtml(fullName).replace(/&nbsp;/g, ' ')}</div>
          ${subParts ? `<div class="text-[11px] text-slate-500 truncate">${escapeHtml(subParts).replace(/&nbsp;/g, ' ')}</div>` : ''}
        </div>
      </div>`;
  }).join('');
}

function updateExcelRowCount() {
  const el = document.getElementById('excelModalRowCount');
  const badge = document.getElementById('excelUnsavedBadge');
  if (el) el.textContent = `จำนวนทั้งหมด ${draftPeopleList.length} แถว`;
  if (badge) {
    if (excelHasUnsavedChanges) badge.classList.remove('hidden');
    else badge.classList.add('hidden');
  }
}

function renderFullExcelTable() {
  const tpl = getActiveTemplate();
  const cols = (tpl && tpl.tableColumns) || MASTER_COLUMNS;
  const thead = document.getElementById('fullExcelHead');
  const tbody = document.getElementById('fullExcelBody');
  if (!thead || !tbody) return;

  thead.innerHTML = `
    <tr>
      <th class="border border-slate-300 px-2 py-2 text-center w-12 text-xs font-bold">#</th>
      ${cols.map((c) => `<th class="border border-slate-300 px-2.5 py-2 text-left text-xs font-bold whitespace-nowrap">${escapeHtml(c.label)}</th>`).join('')}
      <th class="border border-slate-300 px-2 py-2 text-center w-14 text-xs font-bold">ลบ</th>
    </tr>
  `;

  tbody.innerHTML = draftPeopleList.map((person, rIdx) => `
    <tr class="hover:bg-slate-50">
      <td class="border border-slate-200 text-center text-xs text-slate-500 font-mono bg-slate-50">${rIdx + 1}</td>
      ${cols.map((col, cIdx) => `
        <td class="border border-slate-200 p-0">
          <input type="text" data-row="${rIdx}" data-col="${cIdx}" data-key="${escapeHtml(col.key)}" />
        </td>`).join('')}
      <td class="border border-slate-200 text-center p-1">
        <button type="button" data-del-row="${rIdx}" class="text-rose-600 hover:bg-rose-50 px-2 py-1 rounded font-bold cursor-pointer" title="ลบแถวนี้">&times;</button>
      </td>
    </tr>
  `).join('');

  tbody.querySelectorAll('input').forEach((inp) => {
    const rIdx = parseInt(inp.getAttribute('data-row'), 10);
    const key = inp.getAttribute('data-key');
    inp.value = getRowCellValue(draftPeopleList[rIdx], key);

    inp.addEventListener('input', () => {
      setRowCellValue(draftPeopleList[rIdx], key, inp.value);
      excelHasUnsavedChanges = true;
      updateExcelRowCount();
    });

    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const cIdx = parseInt(inp.getAttribute('data-col'), 10);
        if (rIdx === draftPeopleList.length - 1) {
          draftPeopleList.push(createEmptyRow());
          excelHasUnsavedChanges = true;
          renderFullExcelTable();
        }
        const nextInp = tbody.querySelector(`input[data-row="${rIdx + 1}"][data-col="${cIdx}"]`);
        if (nextInp) nextInp.focus();
      }
    });
  });

  tbody.querySelectorAll('[data-del-row]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-del-row'), 10);
      draftPeopleList.splice(idx, 1);
      if (draftPeopleList.length === 0) draftPeopleList.push(createEmptyRow());
      excelHasUnsavedChanges = true;
      renderFullExcelTable();
    });
  });

  updateExcelRowCount();
}

function openExcelModal() {
  const tpl = getActiveTemplate();
  draftPeopleList = JSON.parse(JSON.stringify(peopleList.length > 0 ? peopleList : [createEmptyRow()]));
  excelHasUnsavedChanges = false;
  excelModalOpen = true;
  document.getElementById('excelModalTplName').textContent = tpl ? (tpl.shortName || tpl.name) : '';
  renderFullExcelTable();
  const modal = document.getElementById('excelModal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeExcelModal(force = false) {
  if (!force && excelHasUnsavedChanges) {
    if (!confirm('มีการแก้ไขรายชื่อที่ยังไม่ได้บันทึก ต้องการปิดหน้าต่างโดยไม่บันทึกใช่หรือไม่?')) {
      return;
    }
  }
  excelModalOpen = false;
  const modal = document.getElementById('excelModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function saveExcelModalChanges() {
  const cleaned = draftPeopleList.filter((row) => {
    const stdHasVal = MASTER_COLUMNS.some((c) => String(row[c.key] || '').trim() !== '');
    const customHasVal = row.customData && Object.values(row.customData).some((v) => String(v || '').trim() !== '');
    return stdHasVal || customHasVal;
  });
  peopleList = cleaned.length > 0 ? cleaned : [createEmptyRow()];
  savePeopleLocal();
  renderPeoplePreview();
  excelHasUnsavedChanges = false;
  closeExcelModal(true);
  setDataApplyStatus(`🟡 บันทึกรายชื่อในตารางแล้ว (${peopleList.length} รายชื่อ) — กด "📥 นำเข้าข้อมูลลงฟอร์ม" เพื่อเติมลงกระดาษ`, true);
}

function splitThaiFullName(fullText) {
  const s = String(fullText || '').trim().replace(/\s+/g, ' ');
  if (!s) return { prefix: '', firstName: '', lastName: '' };
  const prefixes = ['ว่าที่ร้อยตรี', 'ว่าที่ ร.ต.', 'เด็กหญิง', 'เด็กชาย', 'นางสาว', 'ด.ญ.', 'ด.ช.', 'นาย', 'นาง', 'น.ส.'];
  let prefix = '';
  let rest = s;
  for (const p of prefixes) {
    if (rest.startsWith(p)) {
      prefix = p;
      rest = rest.slice(p.length).trim();
      break;
    }
  }
  const parts = rest.split(' ').filter(Boolean);
  return {
    prefix,
    firstName: parts[0] || '',
    lastName: parts.slice(1).join(' ')
  };
}

function handleExcelFileUpload(file, applyDirectly = true) {
  if (!file || typeof XLSX === 'undefined') {
    alert('ไม่พบไลบรารีอ่านไฟล์ Excel (SheetJS)');
    return;
  }
  const reader = new FileReader();
  reader.onload = (evt) => {
    try {
      const data = new Uint8Array(evt.target.result);
      const wb = XLSX.read(data, { type: 'array' });
      const firstSheet = wb.SheetNames[0];
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[firstSheet], { defval: '' });
      if (!Array.isArray(rows) || rows.length === 0) {
        alert('ไม่พบข้อมูลในไฟล์ Excel');
        return;
      }

      const tpl = getActiveTemplate();
      const tplCols = (tpl && tpl.tableColumns) || MASTER_COLUMNS;
      const imported = rows.map((raw) => {
        const item = createEmptyRow();
        Object.keys(raw).forEach((hdr) => {
          const h = hdr.trim();
          const val = String(raw[hdr] ?? '').trim();
          if (!h || h === 'ที่' || h === 'ลำดับ' || h === '#') return;

          if (/^คำนำหน้า/.test(h)) item.prefix = val;
          else if (/^ชื่อ-?นามสกุล|^ชื่อ\s*-?\s*สกุล/.test(h)) {
            const sp = splitThaiFullName(val);
            if (!item.prefix) item.prefix = sp.prefix;
            if (!item.firstName) item.firstName = sp.firstName;
            if (!item.lastName) item.lastName = sp.lastName;
          } else if (/^ชื่อ/.test(h)) item.firstName = val;
          else if (/^นามสกุล|^สกุล/.test(h)) item.lastName = val;
          else if (/^เรียน/.test(h)) item.recipient = val;
          else if (/^เรื่อง/.test(h)) item.subject = val;
          else if (/^รหัส/.test(h)) item.studentCode = val;
          else if (/^วุฒิ|^ระดับ/.test(h)) item.qualification = val;
          else if (/^ปี/.test(h)) item.graduationYear = val;
          else if (/^สถานศึกษา|^โรงเรียน/.test(h)) item.previousSchool = val;
          else if (/^หมายเหตุ/.test(h)) item.note = val;
          else {
            const matchedCol = tplCols.find((c) => c.label === h || c.key === h);
            setRowCellValue(item, matchedCol ? matchedCol.key : h, val);
          }
        });
        return item;
      });

      if (applyDirectly) {
        peopleList = imported;
        savePeopleLocal();
        renderPeoplePreview();
        setDataApplyStatus(`🟡 อ่านไฟล์ Excel สำเร็จ (${peopleList.length} รายชื่อ) — กด "📥 นำเข้าข้อมูลลงฟอร์ม" ด้านล่างได้เลย`, true);
      } else {
        draftPeopleList = imported;
        excelHasUnsavedChanges = true;
        renderFullExcelTable();
      }
    } catch (err) {
      alert('ไม่สามารถอ่านไฟล์ Excel ได้: ' + err.message);
    }
  };
  reader.readAsArrayBuffer(file);
}

function downloadExcelTemplate() {
  if (typeof XLSX === 'undefined') return;
  const tpl = getActiveTemplate();
  const cols = (tpl && tpl.tableColumns) || MASTER_COLUMNS;
  const headerRow = cols.map((c) => c.label);
  const sampleRow = cols.map((c) => {
    if (c.key === 'prefix') return 'เด็กหญิง';
    if (c.key === 'firstName') return 'ณัฐมน';
    if (c.key === 'lastName') return 'ขันธสิทธิ์';
    if (c.key === 'recipient') return 'ผู้อำนวยการโรงเรียนวันครู2502';
    if (c.key === 'subject') return 'ขอความอนุเคราะห์ตรวจสอบวุฒิการศึกษา';
    if (c.key === 'studentCode') return '9318';
    if (c.key === 'qualification') return 'ประถมศึกษา';
    if (c.key === 'graduationYear') return '2567';
    if (c.key === 'previousSchool') return 'โรงเรียนวันครู2502';
    return '';
  });

  const ws = XLSX.utils.aoa_to_sheet([headerRow, sampleRow]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'รายชื่อ');
  XLSX.writeFile(wb, 'ตัวอย่างตารางรายชื่อ_สกร.xlsx');
}

function exportCurrentExcel(sourceList) {
  if (typeof XLSX === 'undefined') return;
  const tpl = getActiveTemplate();
  const cols = (tpl && tpl.tableColumns) || MASTER_COLUMNS;
  const list = sourceList || peopleList;
  const aoa = [
    cols.map((c) => c.label),
    ...list.map((row) => cols.map((c) => getRowCellValue(row, c.key)))
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'รายชื่อ');
  const safeName = (tpl?.shortName || 'รายชื่อ').replace(/[\\/:*?"<>|]/g, '_');
  XLSX.writeFile(wb, `${safeName}.xlsx`);
}

function openPasteModal() {
  const tpl = getActiveTemplate();
  const cols = (tpl && tpl.tableColumns) || MASTER_COLUMNS;
  document.getElementById('pasteColumnHint').textContent = cols.map((c) => c.label).join(' | ');
  document.getElementById('pasteRawTextarea').value = '';
  const modal = document.getElementById('pasteModal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closePasteModal() {
  const modal = document.getElementById('pasteModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function confirmPasteImport() {
  const raw = document.getElementById('pasteRawTextarea').value || '';
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) {
    alert('กรุณาวางข้อมูลก่อนกดนำเข้า');
    return;
  }

  const tpl = getActiveTemplate();
  const cols = (tpl && tpl.tableColumns) || MASTER_COLUMNS;
  const parsedRows = lines.map((line) => {
    const sep = line.includes('\t') ? '\t' : '|';
    const cells = line.split(sep).map((s) => s.trim());
    const row = createEmptyRow();
    cols.forEach((c, idx) => {
      if (cells[idx] !== undefined) setRowCellValue(row, c.key, cells[idx]);
    });
    return row;
  });

  const replaceAll = document.getElementById('pasteReplaceChk').checked;
  if (replaceAll) {
    draftPeopleList = parsedRows;
  } else {
    const nonEmpty = draftPeopleList.filter((r) => MASTER_COLUMNS.some((c) => String(r[c.key] || '').trim() !== ''));
    draftPeopleList = [...nonEmpty, ...parsedRows];
  }

  excelHasUnsavedChanges = true;
  renderFullExcelTable();
  closePasteModal();
}

// ==========================================
// 7. จัดการแบบฟอร์ม (.json)
// ==========================================

function renderManageTemplatesList() {
  const box = document.getElementById('manageTemplatesList');
  if (!box) return;
  box.innerHTML = templates.map((t) => `
    <div class="p-3 bg-white flex flex-wrap items-center justify-between gap-2">
      <div class="min-w-0 flex-1">
        <div class="font-semibold text-slate-800 truncate">${escapeHtml(t.name)}</div>
        <div class="text-[11px] text-slate-500">ID: <code>${escapeHtml(t.id)}</code> · ประเภท: ${t.category === 'memo' ? 'บันทึกข้อความ' : 'หนังสือภายนอก'} ${t.savedFormHtml ? '· 🔒 บันทึกและล็อคแล้ว' : '· 🔓 ยังไม่ล็อค'}</div>
      </div>
      <div class="flex items-center gap-1.5">
        <button type="button" data-use-tpl="${escapeHtml(t.id)}" class="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded font-medium cursor-pointer">ใช้งาน</button>
        ${!t.isSystem ? `<button type="button" data-del-tpl="${escapeHtml(t.id)}" class="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded font-medium cursor-pointer">ลบ</button>` : ''}
      </div>
    </div>
  `).join('');

  box.querySelectorAll('[data-use-tpl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectTemplate(btn.getAttribute('data-use-tpl'));
      closeManageModal();
    });
  });

  box.querySelectorAll('[data-del-tpl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-del-tpl');
      if (templates.length <= 1) {
        alert('ต้องมีแบบฟอร์มอย่างน้อย 1 แบบ');
        return;
      }
      if (!confirm('ยืนยันลบแบบฟอร์มนี้?')) return;
      templates = templates.filter((t) => t.id !== id);
      saveTemplates(true);
      if (activeTemplateId === id) activeTemplateId = templates[0].id;
      renderTemplateDropdown();
      selectTemplate(activeTemplateId);
      renderManageTemplatesList();
    });
  });
}

function openManageModal() {
  renderManageTemplatesList();
  const modal = document.getElementById('manageModal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeManageModal() {
  const modal = document.getElementById('manageModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

// ==========================================
// 8. ออกแบบหน้าเว็บ ปุ่มลัด และโหมดแอดมิน
// ==========================================

const BTN_COLOR_CLASSES = {
  blue: 'bg-blue-50 hover:bg-blue-100 text-blue-800 border-blue-200',
  emerald: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200',
  amber: 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300',
  slate: 'bg-slate-800 hover:bg-slate-900 text-white border-slate-800',
  rose: 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-200',
  violet: 'bg-violet-50 hover:bg-violet-100 text-violet-800 border-violet-200'
};

function executeCustomButtonAction(btn) {
  if (!btn) return;
  switch (btn.actionType) {
    case 'select_template':
      if (btn.targetValue) selectTemplate(btn.targetValue);
      break;
    case 'open_excel':
      openExcelModal();
      break;
    case 'import_excel':
      document.getElementById('excelFileInput')?.click();
      break;
    case 'download_excel_tpl':
      downloadExcelTemplate();
      break;
    case 'export_word':
      exportToWordDoc();
      break;
    case 'print_pdf':
      printPdf();
      break;
    case 'open_url':
      if (btn.targetValue) window.open(btn.targetValue, '_blank', 'noopener');
      break;
    default:
      break;
  }
}

function renderCustomButtonsBar() {
  const bar = document.getElementById('customButtonsBar');
  if (!bar) return;
  const visibleBtns = (siteConfig.buttons || []).filter((b) => b.visible !== false);
  bar.innerHTML = visibleBtns.map((b) => {
    const colorCls = BTN_COLOR_CLASSES[b.color] || BTN_COLOR_CLASSES.blue;
    return `<button type="button" data-custom-btn-id="${escapeHtml(b.id)}" class="px-3 py-1 text-xs font-semibold border rounded-lg cursor-pointer transition ${colorCls}">${escapeHtml(b.label)}</button>`;
  }).join('');

  bar.querySelectorAll('[data-custom-btn-id]').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.getAttribute('data-custom-btn-id');
      const btnObj = (siteConfig.buttons || []).find((b) => b.id === id);
      executeCustomButtonAction(btnObj);
    });
  });
}

function applySiteConfigToUI() {
  const titleEl = document.getElementById('siteTitleText');
  const subEl = document.getElementById('siteSubtitleText');
  const bannerBar = document.getElementById('siteBannerBar');
  const bannerTxt = document.getElementById('siteBannerText');

  if (titleEl) titleEl.textContent = siteConfig.siteTitle || DEFAULT_SITE_CONFIG.siteTitle;
  if (subEl) subEl.textContent = siteConfig.siteSubtitle || DEFAULT_SITE_CONFIG.siteSubtitle;

  if (bannerBar && bannerTxt) {
    const msg = (siteConfig.bannerText || '').trim();
    if (msg) {
      bannerTxt.textContent = msg;
      bannerBar.classList.remove('hidden');
    } else {
      bannerBar.classList.add('hidden');
    }
  }

  renderCustomButtonsBar();
}

function updateAdminUI() {
  const toggleBtn = document.getElementById('adminToggleBtn');
  const designerBtn = document.getElementById('openAdminDesignerBtn');
  const quickAddBtn = document.getElementById('quickAddButtonBtn');

  if (isAdminMode) {
    if (toggleBtn) {
      toggleBtn.textContent = '🔓 ออกจากโหมดแอดมิน';
      toggleBtn.className = 'px-3 py-1.5 text-xs font-bold bg-amber-400 text-slate-950 rounded-lg cursor-pointer';
    }
    designerBtn?.classList.remove('hidden');
    quickAddBtn?.classList.remove('hidden');
  } else {
    if (toggleBtn) {
      toggleBtn.textContent = '🔒 โหมดแอดมิน';
      toggleBtn.className = 'px-3 py-1.5 text-xs font-medium bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40 rounded-lg cursor-pointer';
    }
    designerBtn?.classList.add('hidden');
    quickAddBtn?.classList.add('hidden');
  }
}

function renderAdminButtonsList() {
  const list = document.getElementById('adminButtonsList');
  if (!list) return;
  const btns = siteConfig.buttons || [];
  if (btns.length === 0) {
    list.innerHTML = '<div class="p-3 text-center text-slate-400">ยังไม่มีปุ่มลัด</div>';
    return;
  }
  list.innerHTML = btns.map((b) => `
    <div class="p-2.5 flex items-center justify-between gap-2">
      <div>
        <span class="font-semibold text-slate-800">${escapeHtml(b.label)}</span>
        <span class="text-slate-500 ml-2">(${escapeHtml(b.actionType)}${b.targetValue ? `: ${escapeHtml(b.targetValue)}` : ''})</span>
      </div>
      <div class="flex items-center gap-1.5">
        <button type="button" data-edit-btn="${escapeHtml(b.id)}" class="px-2 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded cursor-pointer">แก้ไข</button>
        <button type="button" data-del-btn="${escapeHtml(b.id)}" class="px-2 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded cursor-pointer">ลบ</button>
      </div>
    </div>
  `).join('');

  list.querySelectorAll('[data-edit-btn]').forEach((el) => {
    el.addEventListener('click', () => {
      const btn = (siteConfig.buttons || []).find((b) => b.id === el.getAttribute('data-edit-btn'));
      if (!btn) return;
      document.getElementById('editBtnId').value = btn.id;
      document.getElementById('btnLabelInput').value = btn.label;
      document.getElementById('btnActionTypeInput').value = btn.actionType;
      document.getElementById('btnTargetInput').value = btn.targetValue || '';
      document.getElementById('btnColorInput').value = btn.color || 'blue';
      syncBtnTargetInputs();
    });
  });

  list.querySelectorAll('[data-del-btn]').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.getAttribute('data-del-btn');
      siteConfig.buttons = (siteConfig.buttons || []).filter((b) => b.id !== id);
      saveSiteConfig(true);
      renderAdminButtonsList();
    });
  });
}

function syncBtnTargetInputs() {
  const action = document.getElementById('btnActionTypeInput')?.value;
  const txtInput = document.getElementById('btnTargetInput');
  const tplSelect = document.getElementById('btnTargetTplSelect');
  if (!txtInput || !tplSelect) return;

  if (action === 'select_template') {
    txtInput.classList.add('hidden');
    tplSelect.classList.remove('hidden');
    if (txtInput.value) tplSelect.value = txtInput.value;
  } else if (action === 'open_url') {
    txtInput.classList.remove('hidden');
    tplSelect.classList.add('hidden');
  } else {
    txtInput.classList.add('hidden');
    tplSelect.classList.add('hidden');
  }
}

function renderAdminColumnsList() {
  const tpl = getActiveTemplate();
  const box = document.getElementById('adminColumnsList');
  const nameEl = document.getElementById('adminColTplName');
  if (nameEl && tpl) nameEl.textContent = tpl.shortName || tpl.name;
  if (!tpl || !box) return;

  const activeCols = tpl.tableColumns || [];
  const allPossible = [...MASTER_COLUMNS];
  activeCols.forEach((c) => {
    if (!allPossible.some((m) => m.key === c.key)) {
      allPossible.push(c);
    }
  });

  box.innerHTML = allPossible.map((col) => {
    const checked = activeCols.some((c) => c.key === col.key);
    return `
      <label class="flex items-center gap-2 p-2 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer">
        <input type="checkbox" data-col-key="${escapeHtml(col.key)}" data-col-label="${escapeHtml(col.label)}" ${checked ? 'checked' : ''} />
        <span class="font-medium text-slate-800">${escapeHtml(col.label)}</span>
        <span class="text-[10px] text-slate-400 font-mono">(${escapeHtml(col.key)})</span>
      </label>`;
  }).join('');

  box.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
    chk.addEventListener('change', () => {
      const key = chk.getAttribute('data-col-key');
      const label = chk.getAttribute('data-col-label');
      if (chk.checked) {
        if (!tpl.tableColumns.some((c) => c.key === key)) {
          tpl.tableColumns.push({ key, label });
        }
      } else {
        if (tpl.tableColumns.length <= 1) {
          chk.checked = true;
          alert('ต้องมีอย่างน้อย 1 คอลัมน์');
          return;
        }
        tpl.tableColumns = tpl.tableColumns.filter((c) => c.key !== key);
      }
      saveTemplates(true);
    });
  });
}

function renderAdminDesignerData() {
  renderAdminButtonsList();
  renderAdminColumnsList();
  document.getElementById('cfgSiteTitle').value = siteConfig.siteTitle || '';
  document.getElementById('cfgSiteSubtitle').value = siteConfig.siteSubtitle || '';
  document.getElementById('cfgSiteBanner').value = siteConfig.bannerText || '';
  document.getElementById('cfgAdminPassword').value = siteConfig.adminPassword || 'admin1234';
  document.getElementById('appsScriptUrlInput').value = getActiveAppsScriptUrl();
  syncBtnTargetInputs();
  updateSyncBadge(getActiveAppsScriptUrl() ? 'connected' : 'offline');
}

function openAdminDesigner() {
  renderAdminDesignerData();
  const modal = document.getElementById('adminDesignerModal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeAdminDesigner() {
  const modal = document.getElementById('adminDesignerModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

// ==========================================
// 9. เชื่อมต่อปุ่มและการทำงานทั้งหมด (Event Bindings)
// ==========================================

function applyZoom(scale) {
  currentZoomScale = scale;
  const wrap = document.getElementById('previewZoomWrap');
  const label = document.getElementById('zoomLabel');
  if (wrap) wrap.style.transform = `scale(${scale})`;
  if (label) label.textContent = `${Math.round(scale * 100)}%`;
}

function bindAllEvents() {
  document.getElementById('templateSelect')?.addEventListener('change', (e) => {
    selectTemplate(e.target.value);
  });

  document.getElementById('saveUnifiedFormBtn')?.addEventListener('click', saveUnifiedForm);
  document.getElementById('applyDataToFormBtn')?.addEventListener('click', injectDataIntoForm);
  document.getElementById('downloadDocBtn')?.addEventListener('click', exportToWordDoc);
  document.getElementById('printPdfBtn')?.addEventListener('click', printPdf);

  document.querySelectorAll('input[name="printMode"]').forEach((rad) => {
    rad.addEventListener('change', (e) => {
      printMode = e.target.value;
      setDataApplyStatus('🟡 เปลี่ยนโหมดพิมพ์แล้ว — กด "📥 นำเข้าข้อมูลลงฟอร์ม" เพื่ออัปเดตเอกสาร', true);
    });
  });

  document.getElementById('includeAttachmentChk')?.addEventListener('change', (e) => {
    includeAttachment = e.target.checked;
    setFormSaveStatus('dirty');
    if (isManualLayoutActive || isWordEditMode) {
      injectDataIntoForm();
    } else {
      renderFreshPreviewFromTemplate();
    }
  });

  document.getElementById('includeCopyStampChk')?.addEventListener('change', (e) => {
    includeCopyStamp = e.target.checked;
    setFormSaveStatus('dirty');
    if (!isManualLayoutActive && !isWordEditMode) {
      renderFreshPreviewFromTemplate();
    } else {
      const root = document.getElementById('a4PreviewRoot');
      root.querySelectorAll('.a4-page[data-page-type="external"], .a4-page[data-page-type="memo"]').forEach((p) => {
        const existing = p.querySelector('[data-doc-region="copyStamp"], [data-slot^="copyStamp"]');
        if (includeCopyStamp && !existing) {
          const stamp = makeFreeP('สำเนา', 'text-align:center; color:#cc1111; font-weight:bold; font-size:26pt; line-height:1; margin:0 0 4pt 0;', 'copyStamp_0');
          p.insertBefore(stamp, p.firstChild);
        } else if (!includeCopyStamp && existing) {
          existing.remove();
        }
      });
    }
  });

  document.getElementById('autoBodySyncChk')?.addEventListener('change', (e) => {
    autoBodySync = e.target.checked;
    const tpl = getActiveTemplate();
    if (autoBodySync && tpl) {
      customBodyText = buildAutoBodyText(tpl, fieldValues, peopleList[0]);
      document.getElementById('customBodyTextarea').value = customBodyText;
      if (!isManualLayoutActive && !isWordEditMode) renderFreshPreviewFromTemplate();
    }
  });

  document.getElementById('refreshBodyBtn')?.addEventListener('click', () => {
    const tpl = getActiveTemplate();
    if (!tpl) return;
    customBodyText = buildAutoBodyText(tpl, fieldValues, peopleList[0]);
    document.getElementById('customBodyTextarea').value = customBodyText;
    if (!isManualLayoutActive && !isWordEditMode) renderFreshPreviewFromTemplate();
  });

  document.getElementById('customBodyTextarea')?.addEventListener('input', (e) => {
    customBodyText = e.target.value;
    autoBodySync = false;
    document.getElementById('autoBodySyncChk').checked = false;
    setFormSaveStatus('dirty');
    const tpl = getActiveTemplate();
    if (isManualLayoutActive || isWordEditMode) {
      document.querySelectorAll('#a4PreviewRoot .a4-page[data-page-type="external"], #a4PreviewRoot .a4-page[data-page-type="memo"]').forEach((p, idx) => {
        const person = printMode === 'individual' ? (peopleList[idx] || peopleList[0]) : peopleList[0];
        updatePage1DataFromSidebar(p, tpl, fieldValues, person);
      });
    } else {
      renderFreshPreviewFromTemplate();
    }
  });

  const zoomRange = document.getElementById('zoomRange');
  if (zoomRange) {
    applyZoom(parseFloat(zoomRange.value) || 0.78);
    zoomRange.addEventListener('input', (e) => applyZoom(parseFloat(e.target.value)));
  }

  // Excel Modal & File Upload
  document.getElementById('openExcelModalBtn')?.addEventListener('click', openExcelModal);
  document.getElementById('peoplePreviewBox')?.addEventListener('click', openExcelModal);
  document.getElementById('closeExcelModalBtn')?.addEventListener('click', () => closeExcelModal(false));
  document.getElementById('cancelExcelModalBtn')?.addEventListener('click', () => closeExcelModal(false));
  document.getElementById('saveExcelModalBtn')?.addEventListener('click', saveExcelModalChanges);

  document.getElementById('excelFileInput')?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) handleExcelFileUpload(file, true);
    e.target.value = '';
  });

  document.getElementById('modalExcelFileInput')?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) handleExcelFileUpload(file, false);
    e.target.value = '';
  });

  document.getElementById('downloadExcelTplBtn')?.addEventListener('click', downloadExcelTemplate);
  document.getElementById('modalDownloadTplBtn')?.addEventListener('click', downloadExcelTemplate);
  document.getElementById('exportCurrentExcelBtn')?.addEventListener('click', () => exportCurrentExcel(peopleList));
  document.getElementById('modalExportExcelBtn')?.addEventListener('click', () => exportCurrentExcel(draftPeopleList));

  document.getElementById('modalAddRowBtn')?.addEventListener('click', () => {
    draftPeopleList.push(createEmptyRow());
    excelHasUnsavedChanges = true;
    renderFullExcelTable();
  });

  document.getElementById('modalClearRowsBtn')?.addEventListener('click', () => {
    if (!confirm('ต้องการล้างข้อมูลในตารางทั้งหมดหรือไม่?')) return;
    draftPeopleList = [createEmptyRow()];
    excelHasUnsavedChanges = true;
    renderFullExcelTable();
  });

  // Paste Modal
  document.getElementById('modalPasteBtn')?.addEventListener('click', openPasteModal);
  document.getElementById('closePasteModalBtn')?.addEventListener('click', closePasteModal);
  document.getElementById('cancelPasteBtn')?.addEventListener('click', closePasteModal);
  document.getElementById('confirmPasteBtn')?.addEventListener('click', confirmPasteImport);

  // Word Ribbon & Free Editing
  const wordRibbon = document.getElementById('wordRibbon');
  wordRibbon?.addEventListener('mousedown', (e) => {
    if (e.target.closest('button')) e.preventDefault();
  });

  document.getElementById('toggleWordEditBtn')?.addEventListener('click', () => {
    isWordEditMode = !isWordEditMode;
    updateWordEditStatusUI();
  });

  document.getElementById('resetWordEditBtn')?.addEventListener('click', () => {
    if (!confirm('ล้างการจัดหน้าอิสระทั้งหมดกลับไปเป็นค่าเดิมของแบบฟอร์มใช่หรือไม่?')) return;
    const tpl = getActiveTemplate();
    if (tpl) {
      tpl.savedFormHtml = '';
      tpl.customLineStyles = {};
      const map = getSavedPagesMap();
      delete map[tpl.id];
      localStorage.setItem(STORAGE_KEY_SAVED_PAGES, JSON.stringify(map));
      saveTemplates(false);
    }
    isManualLayoutActive = false;
    isWordEditMode = true;
    renderPreview(true, true);
    updateWordCharStatusUI(null);
    setFormSaveStatus('dirty', '↺ ล้างการจัดหน้าแล้ว — จัดอิสระใหม่แล้วกด "💾 บันทึกฟอร์ม" เพื่อล็อค');
  });

  const previewRoot = document.getElementById('a4PreviewRoot');
  previewRoot?.addEventListener('click', () => {
    if (isWordEditMode) {
      const blk = getCurrentEditableBlock();
      getCurrentTableCell();
      updateWordCharStatusUI(blk);
    }
  });
  previewRoot?.addEventListener('keyup', () => {
    if (isWordEditMode) {
      const blk = getCurrentEditableBlock();
      getCurrentTableCell();
      updateWordCharStatusUI(blk);
    }
  });
  previewRoot?.addEventListener('input', () => {
    if (isWordEditMode) markManualLayoutDirty();
  });

  document.getElementById('wordBoldBtn')?.addEventListener('click', () => execWordCommand('bold'));
  document.getElementById('wordItalicBtn')?.addEventListener('click', () => execWordCommand('italic'));
  document.getElementById('wordUnderlineBtn')?.addEventListener('click', () => execWordCommand('underline'));

  document.getElementById('wordAlignLeftBtn')?.addEventListener('click', () => setBlockTextAlign('left'));
  document.getElementById('wordAlignCenterBtn')?.addEventListener('click', () => setBlockTextAlign('center'));
  document.getElementById('wordAlignRightBtn')?.addEventListener('click', () => setBlockTextAlign('right'));
  document.getElementById('wordAlignJustifyBtn')?.addEventListener('click', () => setBlockTextAlign('justify'));
  document.getElementById('wordDistributeFullBtn')?.addEventListener('click', distributeLineFullWidth);
  document.getElementById('wordJustifyAllBodyBtn')?.addEventListener('click', justifyAllBodyParagraphs);

  document.getElementById('wordCondenseBtn')?.addEventListener('click', () => adjustCharSpacing(-0.15));
  document.getElementById('wordExpandBtn')?.addEventListener('click', () => adjustCharSpacing(0.15));
  document.getElementById('wordFontSmallerBtn')?.addEventListener('click', () => adjustTargetFontSize(-0.5));
  document.getElementById('wordFontLargerBtn')?.addEventListener('click', () => adjustTargetFontSize(0.5));
  document.getElementById('wordResetCharFormatBtn')?.addEventListener('click', resetTargetCharFormat);
  document.getElementById('wordEqualizeFontBtn')?.addEventListener('click', equalizePageFontSizes);

  document.getElementById('wordShiftLeftBtn')?.addEventListener('click', () => shiftBlockHorizontal(-5));
  document.getElementById('wordShiftRightBtn')?.addEventListener('click', () => shiftBlockHorizontal(5));
  document.getElementById('wordIndentMinusBtn')?.addEventListener('click', () => adjustBlockIndent(-5));
  document.getElementById('wordIndentPlusBtn')?.addEventListener('click', () => adjustBlockIndent(5));
  document.getElementById('wordToggleIndentBtn')?.addEventListener('click', toggleParagraphIndentAtCaret);
  document.getElementById('wordSpaceDownBtn')?.addEventListener('click', () => adjustBlockMarginTop(-4));
  document.getElementById('wordSpaceUpBtn')?.addEventListener('click', () => adjustBlockMarginTop(4));
  document.getElementById('wordMoveUpBtn')?.addEventListener('click', () => moveBlockVertical(-1));
  document.getElementById('wordMoveDownBtn')?.addEventListener('click', () => moveBlockVertical(1));
  document.getElementById('wordInsertTabBtn')?.addEventListener('click', () => insertHtmlAtCaret('&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;'));
  document.getElementById('wordInsertLineBtn')?.addEventListener('click', () => {
    const block = getCurrentEditableBlock();
    if (block && block.parentElement) {
      const p = makeFreeP('&nbsp;', `margin:0; font-size:${workingLayoutConfig.fontSizePt}pt; color:#000000;`);
      block.parentElement.insertBefore(p, block.nextSibling);
      markManualLayoutDirty();
    } else {
      insertHtmlAtCaret(`<p data-free-block="1" style="margin:0; font-size:${workingLayoutConfig.fontSizePt}pt; color:#000000;">&nbsp;</p>`);
    }
  });
  document.getElementById('wordAddBlankPageBtn')?.addEventListener('click', addBlankA4Page);

  // ปุ่มจัดการตารางบนหน้ากระดาษ
  document.getElementById('wordTblAddRowBtn')?.addEventListener('click', tableAddRow);
  document.getElementById('wordTblDelRowBtn')?.addEventListener('click', tableDeleteRow);
  document.getElementById('wordTblAddColBtn')?.addEventListener('click', tableAddColumn);
  document.getElementById('wordTblDelColBtn')?.addEventListener('click', tableDeleteColumn);
  document.getElementById('wordTblColWiderBtn')?.addEventListener('click', () => tableAdjustColumnWidth(3));
  document.getElementById('wordTblColNarrowerBtn')?.addEventListener('click', () => tableAdjustColumnWidth(-3));
  document.getElementById('wordTblPadMoreBtn')?.addEventListener('click', () => tableAdjustCellPadding(2));
  document.getElementById('wordTblPadLessBtn')?.addEventListener('click', () => tableAdjustCellPadding(-2));
  document.getElementById('wordTblToggleBorderBtn')?.addEventListener('click', tableToggleBorders);
  document.getElementById('wordInsertTableBtn')?.addEventListener('click', insertNewEditableTable);

  // Layout Inspector Panel
  document.getElementById('toggleLayoutPanelBtn')?.addEventListener('click', () => {
    isLayoutPanelOpen = !isLayoutPanelOpen;
    document.getElementById('layoutInspectorPanel')?.classList.toggle('hidden', !isLayoutPanelOpen);
  });

  document.getElementById('resetLayoutConfigBtn')?.addEventListener('click', () => {
    workingLayoutConfig = Object.assign({}, DEFAULT_LAYOUT_CONFIG);
    syncLayoutPanelInputs();
    applyLayoutStylesToDocument(workingLayoutConfig);
    if (!isManualLayoutActive) renderFreshPreviewFromTemplate();
    setFormSaveStatus('dirty');
  });

  const layoutInputIds = [
    'lyFontSizePt', 'lyLineHeight', 'lyIndentMm', 'lyParagraphGapPt',
    'lyMarginTopCm', 'lyMarginLeftCm', 'lyMarginRightCm', 'lyMarginBottomCm',
    'lyAgencyTopCm', 'lyDateLeftPct', 'lyLabelGapPx', 'lySignGapPt',
    'lySignLeftPct', 'lyFooterTopPt', 'lyClosingLetterSpacingPx', 'lyClosingNoWrap'
  ];
  layoutInputIds.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => {
      readLayoutPanelInputs();
      applyLayoutStylesToDocument(workingLayoutConfig);
      if (!isManualLayoutActive && !isWordEditMode) renderFreshPreviewFromTemplate();
      setFormSaveStatus('dirty');
    });
  });

  // Manage Templates (.json) Modal
  document.getElementById('openManageBtn')?.addEventListener('click', openManageModal);
  document.getElementById('closeManageModalBtn')?.addEventListener('click', closeManageModal);

  document.getElementById('importJsonInput')?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(evt.target.result);
        const imported = normalizeImportedJson(parsed);
        if (imported.length === 0) {
          alert('ไม่พบรูปแบบเอกสารที่รองรับในไฟล์ .json นี้');
          return;
        }
        const savedMap = getSavedPagesMap();
        imported.forEach((nt) => {
          if (nt.savedFormHtml) {
            savedMap[nt.id] = { html: nt.savedFormHtml, savedAt: formatNowTime() };
          } else {
            delete savedMap[nt.id];
          }
          const idx = templates.findIndex((t) => t.id === nt.id);
          if (idx >= 0) templates[idx] = nt;
          else templates.push(nt);
        });
        localStorage.setItem(STORAGE_KEY_SAVED_PAGES, JSON.stringify(savedMap));
        saveTemplates(true);
        renderTemplateDropdown();
        selectTemplate(imported[0].id);
        renderManageTemplatesList();
        alert(`นำเข้าแบบฟอร์มสำเร็จ ${imported.length} รายการ`);
      } catch (err) {
        alert('ไฟล์ .json ไม่ถูกต้อง: ' + err.message);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  });

  document.getElementById('exportJsonBtn')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(templates, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sarabun_templates_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('resetDefaultBtn')?.addEventListener('click', () => {
    if (!confirm('ยืนยันรีเซ็ตแบบฟอร์มทั้งหมดกลับเป็นค่าเริ่มต้น?')) return;
    templates = JSON.parse(JSON.stringify(DEFAULT_TEMPLATES)).map(ensureTemplateDefaults);
    localStorage.removeItem(STORAGE_KEY_SAVED_PAGES);
    saveTemplates(true);
    renderTemplateDropdown();
    selectTemplate(templates[0].id);
    renderManageTemplatesList();
  });

  document.getElementById('saveNewTplBtn')?.addEventListener('click', () => {
    const name = document.getElementById('newTplName').value.trim();
    const category = document.getElementById('newTplCategory').value;
    const subject = document.getElementById('newTplSubject').value.trim();
    const body = document.getElementById('newTplBody').value.trim();
    if (!name) {
      alert('กรุณากรอกชื่อแบบฟอร์ม');
      return;
    }
    const baseFields = category === 'external'
      ? JSON.parse(JSON.stringify(DEFAULT_TEMPLATES[0].fields))
      : JSON.parse(JSON.stringify(DEFAULT_TEMPLATES[1].fields));
    const subField = baseFields.find((f) => f.key === 'subject');
    if (subField && subject) subField.defaultValue = subject;

    const newTpl = ensureTemplateDefaults({
      id: `custom-${Date.now()}`,
      name,
      shortName: name.slice(0, 50),
      category,
      isSystem: false,
      includeCopyStampDefault: false,
      includeAttachmentList: category === 'external',
      attachmentTitle: 'บัญชีรายชื่อแนบท้าย',
      signOffPhrase: category === 'external' ? 'ขอแสดงความนับถือ' : '',
      tableColumns: MASTER_COLUMNS.map((c) => ({ key: c.key, label: c.label })),
      fields: baseFields,
      bodyParagraphs: body ? body.split(/\n\s*\n+/).map((p) => p.trim()).filter(Boolean) : ['จึงเรียนมาเพื่อโปรดพิจารณา']
    });

    templates.push(newTpl);
    saveTemplates(true);
    renderTemplateDropdown();
    selectTemplate(newTpl.id);
    renderManageTemplatesList();
    document.getElementById('newTplName').value = '';
    document.getElementById('newTplSubject').value = '';
    document.getElementById('newTplBody').value = '';
  });

  // Admin Login & Designer
  document.getElementById('adminToggleBtn')?.addEventListener('click', () => {
    if (isAdminMode) {
      isAdminMode = false;
      updateAdminUI();
    } else {
      document.getElementById('adminPasswordInput').value = '';
      const modal = document.getElementById('adminLoginModal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      setTimeout(() => document.getElementById('adminPasswordInput')?.focus(), 50);
    }
  });

  const closeAdminLogin = () => {
    const modal = document.getElementById('adminLoginModal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  };
  document.getElementById('closeAdminLoginBtn')?.addEventListener('click', closeAdminLogin);
  document.getElementById('cancelAdminLoginBtn')?.addEventListener('click', closeAdminLogin);

  const tryAdminLogin = () => {
    const pwd = document.getElementById('adminPasswordInput').value;
    if (pwd === (siteConfig.adminPassword || 'admin1234')) {
      isAdminMode = true;
      updateAdminUI();
      closeAdminLogin();
    } else {
      alert('รหัสผ่านไม่ถูกต้อง');
    }
  };
  document.getElementById('confirmAdminLoginBtn')?.addEventListener('click', tryAdminLogin);
  document.getElementById('adminPasswordInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') tryAdminLogin();
  });

  document.getElementById('openAdminDesignerBtn')?.addEventListener('click', openAdminDesigner);
  document.getElementById('quickAddButtonBtn')?.addEventListener('click', openAdminDesigner);
  document.getElementById('closeAdminDesignerBtn')?.addEventListener('click', closeAdminDesigner);
  document.getElementById('btnActionTypeInput')?.addEventListener('change', syncBtnTargetInputs);

  document.getElementById('resetBtnFormBtn')?.addEventListener('click', () => {
    document.getElementById('editBtnId').value = '';
    document.getElementById('btnLabelInput').value = '';
    document.getElementById('btnTargetInput').value = '';
  });

  document.getElementById('saveButtonConfigBtn')?.addEventListener('click', () => {
    const label = document.getElementById('btnLabelInput').value.trim();
    const actionType = document.getElementById('btnActionTypeInput').value;
    const color = document.getElementById('btnColorInput').value;
    const editId = document.getElementById('editBtnId').value;
    const targetValue = actionType === 'select_template'
      ? document.getElementById('btnTargetTplSelect').value
      : (actionType === 'open_url' ? document.getElementById('btnTargetInput').value.trim() : '');

    if (!label) {
      alert('กรุณากรอกชื่อปุ่ม');
      return;
    }

    if (!Array.isArray(siteConfig.buttons)) siteConfig.buttons = [];
    if (editId) {
      const idx = siteConfig.buttons.findIndex((b) => b.id === editId);
      if (idx >= 0) {
        siteConfig.buttons[idx] = { id: editId, label, actionType, targetValue, color, visible: true };
      }
    } else {
      siteConfig.buttons.push({ id: `btn_${Date.now()}`, label, actionType, targetValue, color, visible: true });
    }

    saveSiteConfig(true);
    renderAdminButtonsList();
    document.getElementById('resetBtnFormBtn')?.click();
  });

  document.getElementById('saveSiteAppearanceBtn')?.addEventListener('click', () => {
    siteConfig.siteTitle = document.getElementById('cfgSiteTitle').value.trim() || DEFAULT_SITE_CONFIG.siteTitle;
    siteConfig.siteSubtitle = document.getElementById('cfgSiteSubtitle').value.trim();
    siteConfig.bannerText = document.getElementById('cfgSiteBanner').value.trim();
    const newPwd = document.getElementById('cfgAdminPassword').value.trim();
    if (newPwd) siteConfig.adminPassword = newPwd;
    saveSiteConfig(true);
    alert('บันทึกการตั้งค่าหน้าเว็บเรียบร้อยแล้ว');
  });

  document.getElementById('addCustomColBtn')?.addEventListener('click', () => {
    const key = document.getElementById('newColKeyInput').value.trim();
    const label = document.getElementById('newColLabelInput').value.trim();
    const tpl = getActiveTemplate();
    if (!tpl || !key || !label) {
      alert('กรุณากรอกทั้งรหัสตัวแปร (key) และชื่อหัวคอลัมน์');
      return;
    }
    if (!tpl.tableColumns.some((c) => c.key === key)) {
      tpl.tableColumns.push({ key, label });
      saveTemplates(true);
      renderAdminColumnsList();
    }
    document.getElementById('newColKeyInput').value = '';
    document.getElementById('newColLabelInput').value = '';
  });

  // Cloud Sync (Google Sheets)
  document.getElementById('saveAppsScriptUrlBtn')?.addEventListener('click', async () => {
    const url = document.getElementById('appsScriptUrlInput').value.trim();
    localStorage.setItem(STORAGE_KEY_APPS_SCRIPT_URL, url);
    if (url) {
      await pullStateFromCloud(true);
    } else {
      updateSyncBadge('offline');
    }
  });
  document.getElementById('pullCloudNowBtn')?.addEventListener('click', () => pullStateFromCloud(true));
  document.getElementById('pushCloudNowBtn')?.addEventListener('click', () => pushStateToCloud(true));
  document.getElementById('syncRefreshBtn')?.addEventListener('click', () => pullStateFromCloud(true));
}

// ==========================================
// 10. เริ่มต้นระบบ (Bootstrap)
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
  loadLocalState();
  applySiteConfigToUI();
  renderTemplateDropdown();
  selectTemplate(templates[0].id);
  bindAllEvents();
  updateAdminUI();

  if (getActiveAppsScriptUrl()) {
    pullStateFromCloud(false);
  } else {
    updateSyncBadge('offline');
  }
});
