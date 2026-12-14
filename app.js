// ==========================================
// ระบบสร้างเอกสารราชการอัจฉริยะ (สกร.)
// - ตารางป๊อปอัพ Excel + ป้องกันกดพลาดขณะกรอกไม่ครบ
// - แยกทุกบรรทัดเป็นอิสระ 100% + ปรับตารางหน้ากระดาษได้อิสระ (+แถว/+คอลัมน์/ความกว้าง/ความโปร่ง/เส้นขอบ)
// - รองรับกำหนดคอลัมน์ตารางหน้า 2 ผ่าน JSON (attachmentColumns)
// - จำค่าจัดหน้า (layoutConfig + customLineStyles) ถาวร แม้หลังนำเข้า Excel หรืออัพเดทข้อความ
// - เชื่อมต่อ Google Sheets (Apps Script) เพื่อซิงค์ข้อมูลข้ามเครื่องไม่สูญหาย
// ==========================================

const STORAGE_KEY_TEMPLATES = 'sarabun_krumint_templates_v3';
const STORAGE_KEY_SITE = 'sarabun_krumint_site_config_v3';
const STORAGE_KEY_PEOPLE = 'sarabun_krumint_people_v1';
const STORAGE_KEY_SAVED_PAGES = 'sarabun_krumint_saved_pages_v1';
const STORAGE_KEY_APPS_SCRIPT_URL = 'sarabun_krumint_apps_script_url_v1';
const GARUDA_SRC = './garuda.png';

// 👉 นำ Web App URL ที่ Deploy จาก Google Apps Script มาวางที่นี่เพื่อให้ทุกเครื่องซิงค์อัตโนมัติ:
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
  siteSubtitle: 'TH Sarabun New 16pt · จัดบรรทัดและปรับตารางได้อิสระเหมือน Word',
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

let isWordEditMode = false;
let isManualLayoutActive = false;
let isLayoutPanelOpen = false;
let currentZoomScale = 0.78;
let lastActiveBlockEl = null;
let lastActiveTableCellEl = null;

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
      if (!exists && templates[0]) {
        selectTemplate(templates[0].id);
      } else {
        const activeTpl = getActiveTemplate();
        workingLayoutConfig = getTemplateLayoutConfig(activeTpl);
        applyLayoutStylesToDocument(workingLayoutConfig);
        syncLayoutPanelInputs();
        renderPeopleSummaryBox();
        if (!isManualLayoutActive) {
          renderPreview(false, true);
        }
      }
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
    if (showNotice) alert('บันทึกปุ่ม ค่าจัดหน้า และแบบฟอร์มทั้งหมดขึ้น Google Sheets เรียบร้อยแล้ว');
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

function captureCustomLineStylesFromDom(tpl) {
  if (!tpl) return;
  const styles = {};
  const pageZero = document.querySelector('#a4PreviewRoot .a4-page');
  if (pageZero) {
    pageZero.querySelectorAll('[data-slot]').forEach((el) => {
      const slot = el.getAttribute('data-slot');
      if (slot) {
        styles[slot] = el.getAttribute('style') || '';
      }
    });
  }
  const attPage = document.querySelector('#a4PreviewRoot .a4-page[data-page-type="attachment"]');
  if (attPage) {
    attPage.querySelectorAll('[data-slot]').forEach((el) => {
      const slot = el.getAttribute('data-slot');
      if (slot) {
        styles[slot] = el.getAttribute('style') || '';
      }
    });
  }
  if (Object.keys(styles).length > 0) {
    tpl.customLineStyles = Object.assign({}, tpl.customLineStyles || {}, styles);
  }
}

function applySavedCustomLineStyles(tpl) {
  if (!tpl || !tpl.customLineStyles) return;
  const styles = tpl.customLineStyles;
  if (Object.keys(styles).length === 0) return;

  document.querySelectorAll('#a4PreviewRoot .a4-page').forEach((pageEl) => {
    unlockPageForFreeEditing(pageEl);
    pageEl.querySelectorAll('[data-slot]').forEach((el) => {
      const slot = el.getAttribute('data-slot');
      if (slot && styles[slot] !== undefined) {
        el.setAttribute('style', styles[slot]);
      }
    });
  });
}

function saveManualSnapshotForTemplate(tplId) {
  const root = document.getElementById('a4PreviewRoot');
  const tpl = getActiveTemplate();
  if (!root || !tplId) return;

  if (tpl) {
    readLayoutPanelInputs();
    tpl.layoutConfig = Object.assign({}, workingLayoutConfig);
    captureCustomLineStylesFromDom(tpl);
    saveTemplates(true);
  }

  const clone = root.cloneNode(true);
  clone.querySelectorAll('.active-free-line').forEach((el) => el.classList.remove('active-free-line'));
  clone.querySelectorAll('.active-free-cell').forEach((el) => el.classList.remove('active-free-cell'));
  clone.querySelectorAll('.a4-page').forEach((p) => {
    p.removeAttribute('contenteditable');
    p.classList.remove('is-word-editing');
  });
  const map = getSavedPagesMap();
  const timeStr = formatNowTime();
  map[tplId] = {
    html: clone.innerHTML,
    savedAt: timeStr
  };
  try {
    localStorage.setItem(STORAGE_KEY_SAVED_PAGES, JSON.stringify(map));
  } catch (e) {
    console.warn('saveManualSnapshot error:', e);
  }
  setWordSaveStatus('saved', `✅ บันทึกอัพเดทหน้ากระดาษและตารางแล้ว (${timeStr})`);
}

function clearManualSnapshotForTemplate(tplId) {
  if (!tplId) return;
  const map = getSavedPagesMap();
  if (map[tplId]) {
    delete map[tplId];
    try {
      localStorage.setItem(STORAGE_KEY_SAVED_PAGES, JSON.stringify(map));
    } catch (e) {
      console.warn('clearManualSnapshot error:', e);
    }
  }
}

function setSidebarSyncStatus(state, text) {
  const badge = document.getElementById('sidebarSyncStatusBadge');
  if (!badge) return;
  if (state === 'pending') {
    badge.textContent = text || '🟠 แก้ไขฝั่งซ้ายแล้ว — กดปุ่มอัพเดท';
    badge.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300';
  } else if (state === 'saved') {
    badge.textContent = text || `✅ บันทึกอัพเดทค่าฟอร์มแล้ว (${formatNowTime()})`;
    badge.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300';
  } else {
    badge.textContent = text || `✅ อัพเดทตรงกับหน้ากระดาษแล้ว (${formatNowTime()})`;
    badge.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200';
  }
}

function setWordSaveStatus(state, text) {
  const badge = document.getElementById('wordSaveStatusBadge');
  if (!badge) return;
  if (state === 'dirty') {
    badge.textContent = text || '🟡 มีการแก้ไขบนกระดาษ/ตาราง (ยังไม่กดบันทึกอัพเดท)';
    badge.className = 'text-[11px] font-semibold bg-amber-100 text-amber-900 border border-amber-300 px-2.5 py-0.5 rounded-full';
    badge.classList.remove('hidden');
  } else if (state === 'saved') {
    badge.textContent = text || `✅ บันทึกอัพเดทหน้ากระดาษแล้ว (${formatNowTime()})`;
    badge.className = 'text-[11px] font-semibold bg-emerald-100 text-emerald-900 border border-emerald-300 px-2.5 py-0.5 rounded-full';
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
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
// 3. ระบบจัดช่องไฟ, แยกอิสระทุกบรรทัด และปรับตารางอิสระ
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
      @media screen {
        .a4-page-external { padding: ${cfg.marginTopCm}cm ${cfg.marginRightCm}cm ${cfg.marginBottomCm}cm ${cfg.marginLeftCm}cm !important; }
        .a4-page-memo { padding: ${cfg.memoMarginTopCm}cm ${cfg.marginRightCm}cm ${cfg.marginBottomCm}cm ${cfg.marginLeftCm}cm !important; }
        .a4-page-attachment { padding: ${cfg.attachmentMarginTopCm}cm ${cfg.marginRightCm}cm ${cfg.marginBottomCm}cm ${cfg.attachmentMarginLeftCm}cm !important; }
      }
      @media print {
        @page { size: A4 portrait; margin: ${cfg.marginTopCm}cm ${cfg.marginRightCm}cm ${cfg.marginBottomCm}cm ${cfg.marginLeftCm}cm; }
        @page attachment { size: A4 portrait; margin: ${cfg.attachmentMarginTopCm}cm ${cfg.marginRightCm}cm ${cfg.marginBottomCm}cm ${cfg.attachmentMarginLeftCm}cm; }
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
  const scale = Math.max(0.2, currentZoomScale || 1);

  if (pType === 'external' && pageEl.children.length >= 2) {
    const topWrap = pageEl.children[0];
    const footerWrap = pageEl.children[1];

    const r0 = topWrap.getBoundingClientRect();
    const r1 = footerWrap.getBoundingClientRect();
    const measuredGapPx = Math.max(20, Math.round((r1.top - r0.bottom) / scale));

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
      tbl.style.cssText = 'width:100%; table-layout:fixed; border-collapse:collapse; margin-bottom:6pt;';

      const leftCellHtml = docNumLines
        .map((ln, idx) => `<p data-free-block="1" data-slot="docNum_${idx}" style="margin:${idx === 0 ? `${docNumTopPx}px` : '0'} 0 0 0;">${ln}</p>`)
        .join('');
      const rightCellHtml = agencyLines
        .map((ln, idx) => `<p data-free-block="1" data-slot="agency_${idx}" style="margin:${idx === 0 ? `${cfg.agencyTopCm}cm` : '0'} 0 0 0;">${ln}</p>`)
        .join('');

      tbl.innerHTML = `
        <tr>
          <td style="width:37.5%; vertical-align:top; padding:0 4pt 0 0;">${leftCellHtml}</td>
          <td style="width:18.75%; text-align:center; vertical-align:top; padding:0;">${garudaHtml}</td>
          <td style="width:43.75%; vertical-align:top; padding:0 0 0 4pt; line-height:1.24;">${rightCellHtml}</td>
        </tr>
      `;
      frag.appendChild(tbl);
    }

    const dateEl = topWrap.querySelector('[data-doc-region="docDate"]');
    if (dateEl) {
      splitHtmlOnBr(dateEl.innerHTML).forEach((ln, idx) => {
        frag.appendChild(makeFreeP(ln, `margin:6pt 0; padding-left:${cfg.dateLeftPct}%;`, `docDate_${idx}`));
      });
    }

    const gapSpaces = '&nbsp;'.repeat(Math.max(2, Math.round(cfg.labelGapPx / 4)));
    const subjEl = topWrap.querySelector('[data-doc-region="subject"]');
    if (subjEl) {
      const lines = splitHtmlOnBr(subjEl.innerHTML);
      lines.forEach((ln, idx) => {
        const isLast = idx === lines.length - 1;
        if (idx === 0) {
          frag.appendChild(makeFreeP(`เรื่อง${gapSpaces}${ln}`, `margin:0 0 ${isLast ? '4pt' : '0'} 0;`, `subject_${idx}`));
        } else {
          frag.appendChild(makeFreeP(ln, `margin:0 0 ${isLast ? '4pt' : '0'} 0; padding-left:45pt;`, `subject_${idx}`));
        }
      });
    }

    const recEl = topWrap.querySelector('[data-doc-region="recipient"]');
    if (recEl) {
      const lines = splitHtmlOnBr(recEl.innerHTML);
      lines.forEach((ln, idx) => {
        const isLast = idx === lines.length - 1;
        if (idx === 0) {
          frag.appendChild(makeFreeP(`เรียน${gapSpaces}${ln}`, `margin:0 0 ${isLast ? '4pt' : '0'} 0;`, `recipient_${idx}`));
        } else {
          frag.appendChild(makeFreeP(ln, `margin:0 0 ${isLast ? '4pt' : '0'} 0; padding-left:45pt;`, `recipient_${idx}`));
        }
      });
    }

    const attEl = topWrap.querySelector('[data-doc-region="attachments"]');
    if (attEl) {
      const lines = splitHtmlOnBr(attEl.innerHTML);
      lines.forEach((ln, idx) => {
        const isLast = idx === lines.length - 1;
        if (idx === 0) {
          frag.appendChild(makeFreeP(`สิ่งที่ส่งมาด้วย${gapSpaces}${ln}`, `margin:0 0 ${isLast ? '6pt' : '0'} 0; padding-left:82pt; text-indent:-82pt;`, `att_${idx}`));
        } else {
          frag.appendChild(makeFreeP(ln, `margin:0 0 ${isLast ? '6pt' : '0'} 0; padding-left:82pt;`, `att_${idx}`));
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
          let css = `margin:0 0 ${mbVal} 0; text-indent:${indentVal}; text-align:left; white-space:pre-wrap;`;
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
          frag.appendChild(makeFreeP(ln, `margin:16pt 0 ${cfg.signGapPt}pt 0; padding-left:${cfg.signLeftPct}%; text-align:center; line-height:1.3;`, `signer_${idx}`));
        } else {
          frag.appendChild(makeFreeP(ln, `margin:0 0 2pt 0; padding-left:${cfg.signLeftPct}%; text-align:center; line-height:1.3;`, `signer_${idx}`));
        }
      });
    }

    const footerLines = [];
    Array.from(footerWrap.children).forEach((ln) => {
      splitHtmlOnBr(ln.innerHTML).forEach((part) => footerLines.push(part));
    });
    footerLines.forEach((ln, idx) => {
      frag.appendChild(makeFreeP(ln, `margin:${idx === 0 ? `${measuredGapPx}px` : '0'} 0 2pt 0; line-height:${cfg.lineHeight};`, `footer_${idx}`));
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
    hdrTbl.style.cssText = 'width:100%; border-collapse:collapse; margin-bottom:10pt;';
    hdrTbl.innerHTML = `
      <tr>
        <td style="width:20%; vertical-align:bottom; padding:0;">${garudaHtml}</td>
        <td style="width:80%; text-align:center; vertical-align:bottom; font-size:29pt; font-weight:bold; padding-right:15%;"><p data-free-block="1" data-slot="memoTitle_0" style="margin:0;">บันทึกข้อความ</p></td>
      </tr>
    `;
    frag.appendChild(hdrTbl);

    const agEl = pageEl.querySelector('[data-doc-region="agencyBlock"]');
    if (agEl) {
      splitHtmlOnBr(agEl.innerHTML).forEach((ln, idx, arr) => {
        frag.appendChild(makeFreeP(ln, `margin:0 0 ${idx === arr.length - 1 ? '3pt' : '0'} 0;`, `agency_${idx}`));
      });
    }

    const docNumEl = pageEl.querySelector('[data-doc-region="docNumber"]');
    const docDateEl = pageEl.querySelector('[data-doc-region="docDate"]');
    if (docNumEl || docDateEl) {
      const metaTbl = document.createElement('table');
      metaTbl.setAttribute('data-free-header-table', '1');
      metaTbl.style.cssText = 'width:100%; border-collapse:collapse; margin-bottom:3pt;';
      metaTbl.innerHTML = `
        <tr>
          <td style="width:52%; vertical-align:top; padding:0;"><p data-free-block="1" data-slot="docNum_0" style="margin:0;">${docNumEl ? docNumEl.innerHTML : ''}</p></td>
          <td style="width:48%; vertical-align:top; padding:0;"><p data-free-block="1" data-slot="docDate_0" style="margin:0;">${docDateEl ? docDateEl.innerHTML : ''}</p></td>
        </tr>
      `;
      frag.appendChild(metaTbl);
    }

    const subjEl = pageEl.querySelector('[data-doc-region="subject"]');
    if (subjEl) {
      splitHtmlOnBr(subjEl.innerHTML).forEach((ln, idx, arr) => {
        const isLast = idx === arr.length - 1;
        frag.appendChild(makeFreeP(ln, `margin:0 0 ${isLast ? '8pt' : '0'} 0;${isLast ? ' border-bottom:1px solid #111; padding-bottom:4pt;' : ''}`, `subject_${idx}`));
      });
    }

    const recEl = pageEl.querySelector('[data-doc-region="recipient"]');
    if (recEl) {
      splitHtmlOnBr(recEl.innerHTML).forEach((ln, idx, arr) => {
        frag.appendChild(makeFreeP(ln, `margin:0 0 ${idx === arr.length - 1 ? '8pt' : '0'} 0;`, `recipient_${idx}`));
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
          frag.appendChild(makeFreeP(ln, `margin:0 0 ${isLast ? `${cfg.paragraphGapPt}pt` : '0'} 0; text-indent:${isFirst ? `${cfg.indentMm}mm` : '0mm'}; text-align:left; white-space:pre-wrap;`, `body_${bodyLineCounter++}`));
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
        frag.appendChild(makeFreeP(ln, `margin:${idx === 0 ? '26pt' : '2pt'} 0 0 0; padding-left:${leftPct}%; text-align:center; line-height:1.4;`, `signer_${idx}`));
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
          frag.appendChild(makeFreeP(ln, `text-align:center; font-weight:bold; font-size:${cfg.fontSizePt}pt; line-height:1.35; margin:0 0 ${isVeryLast ? '10pt' : '0'} 0;`, `attHeader_${attHIdx++}`));
        });
      });
    }

    const tbl = pageEl.querySelector('table');
    if (tbl) {
      const clonedTbl = tbl.cloneNode(true);
      clonedTbl.setAttribute('data-slot', 'attTable_0');
      frag.appendChild(clonedTbl);
    }

    const chkWrap = pageEl.querySelector('[data-doc-region="attachmentCheckboxes"]');
    if (chkWrap) {
      Array.from(chkWrap.children).forEach((row, idx, arr) => {
        const textSpan = row.querySelectorAll('span')[1];
        const html = `<span class="square-checkbox">&nbsp;</span>&nbsp;&nbsp;&nbsp;${textSpan ? textSpan.innerHTML : row.innerText}`;
        const mb = idx === arr.length - 1 ? '18pt' : '6pt';
        frag.appendChild(makeFreeP(html, `margin:0 0 ${mb} 0; padding-left:14mm; font-size:${cfg.fontSizePt}pt;`, `attChk_${idx}`));
      });
    }

    const verifiedEl = pageEl.querySelector('[data-doc-region="attachmentVerified"]');
    if (verifiedEl) {
      frag.appendChild(makeFreeP(verifiedEl.innerHTML, `margin:0 0 22pt 0; font-size:${cfg.fontSizePt}pt;`, 'attVerified_0'));
    }

    const signWrap = pageEl.querySelector('[data-doc-region="attachmentSigners"]');
    if (signWrap) {
      signWrap.querySelectorAll('[data-att-sign-line]').forEach((ln, idx) => {
        const pl = ln.getAttribute('data-pl') || '20%';
        const mb = ln.getAttribute('data-mb') || '0pt';
        frag.appendChild(makeFreeP(ln.innerHTML, `margin:0 0 ${mb} 0; padding-left:${pl}; font-size:${cfg.fontSizePt}pt; line-height:1.4;`, `attSign_${idx}`));
      });
    }

    const stampNote = pageEl.querySelector('[data-doc-region="attachmentStampNote"]');
    if (stampNote) {
      frag.appendChild(makeFreeP(stampNote.innerHTML, `text-align:center; font-size:${cfg.fontSizePt}pt; margin:20pt 0 0 0;`, 'attStamp_0'));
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
  const saveSnapBtn = document.getElementById('saveWordEditSnapshotBtn');
  const ribbon = document.getElementById('wordRibbon');
  const resetBtn = document.getElementById('resetWordEditBtn');
  const editedBadge = document.getElementById('editedLayoutBadge');

  if (isWordEditMode) {
    try {
      document.execCommand('defaultParagraphSeparator', false, 'p');
    } catch { /* ignore */ }
    toggleBtn.textContent = '✅ จบโหมดจัดบรรทัด (ล็อกหน้ากระดาษ)';
    toggleBtn.className = 'px-3 py-1.5 text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg shadow-xs cursor-pointer transition';
    ribbon.classList.remove('hidden');
    ribbon.classList.add('flex');
    saveSnapBtn.classList.remove('hidden');
  } else {
    toggleBtn.textContent = '✏️ จัดบรรทัดและตารางอิสระ (เหมือน Word)';
    toggleBtn.className = 'px-3 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-xs cursor-pointer transition';
    ribbon.classList.add('hidden');
    ribbon.classList.remove('flex');
    if (isManualLayoutActive) {
      saveSnapBtn.classList.remove('hidden');
    } else {
      saveSnapBtn.classList.add('hidden');
    }
    document.querySelectorAll('#a4PreviewRoot .active-free-line').forEach((el) => el.classList.remove('active-free-line'));
    document.querySelectorAll('#a4PreviewRoot .active-free-cell').forEach((el) => el.classList.remove('active-free-cell'));
  }

  if (isManualLayoutActive) {
    resetBtn.classList.remove('hidden');
    editedBadge.classList.remove('hidden');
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
  const tpl = getActiveTemplate();
  if (tpl) {
    captureCustomLineStylesFromDom(tpl);
    saveTemplates(false);
  }
  setWordSaveStatus('dirty');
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
  blank.innerHTML = `<p data-free-block="1" style="margin:0 0 ${workingLayoutConfig.paragraphGapPt}pt 0; text-indent:${workingLayoutConfig.indentMm}mm; text-align:left;">(พิมพ์ข้อความหรือจัดหน้าเพิ่มเติมในหน้านี้...)</p>`;
  root.appendChild(blank);
  markManualLayoutDirty();
  blank.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
    // ถ้าคัดลอกจากแถวหัวตาราง (<th>) ให้แปลงเป็น <td> สำหรับแถวข้อมูล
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
    newCell.style.cssText = refCell ? refCell.style.cssText : 'border:1px solid #111; padding:4pt 6pt;';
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
      c.style.border = '1px solid #111111';
    }
  });
  markManualLayoutDirty();
}

function insertNewEditableTable() {
  if (!isWordEditMode) return;
  const cfg = workingLayoutConfig;
  const tableHtml = `
    <table style="width:100%; border-collapse:collapse; margin:8pt 0; font-size:${cfg.fontSizePt}pt; line-height:${cfg.lineHeight};">
      <thead>
        <tr>
          <th style="border:1px solid #111; padding:5pt; width:10%; text-align:center; font-weight:bold;">ที่</th>
          <th style="border:1px solid #111; padding:5pt; width:45%; text-align:center; font-weight:bold;">รายการ</th>
          <th style="border:1px solid #111; padding:5pt; width:45%; text-align:center; font-weight:bold;">หมายเหตุ</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td style="border:1px solid #111; padding:4pt 6pt; text-align:center;">1</td>
          <td style="border:1px solid #111; padding:4pt 6pt;">&nbsp;</td>
          <td style="border:1px solid #111; padding:4pt 6pt;">&nbsp;</td>
        </tr>
        <tr>
          <td style="border:1px solid #111; padding:4pt 6pt; text-align:center;">2</td>
          <td style="border:1px solid #111; padding:4pt 6pt;">&nbsp;</td>
          <td style="border:1px solid #111; padding:4pt 6pt;">&nbsp;</td>
        </tr>
      </tbody>
    </table>
    <p data-free-block="1" style="margin:6pt 0 0 0;">&nbsp;</p>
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
// 4. การแสดงผลกระดาษ A4 และส่งออก Word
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
      <div style="font-size:29pt; font-weight:bold; line-height:1;">บันทึกข้อความ</div>
    </div>

    <div data-doc-region="agencyBlock" style="margin-bottom:3pt;"><b>ส่วนราชการ</b>&nbsp;&nbsp;${escapeHtml(department)}</div>
    <div style="display:grid; grid-template-columns:52% 48%; margin-bottom:3pt;">
      <div data-doc-region="docNumber"><b>ที่</b>&nbsp;&nbsp;${escapeHtml(docNumber)}</div>
      <div data-doc-region="docDate"><b>วันที่</b>&nbsp;&nbsp;${escapeHtml(docDate)}</div>
    </div>
    <div data-doc-region="subject" style="border-bottom:1px solid #111; padding-bottom:4pt; margin-bottom:8pt;">
      <b>เรื่อง</b>&nbsp;&nbsp;${escapeHtml(subject)}
    </div>
    <div data-doc-region="recipient" style="margin-bottom:8pt;"><b>เรียน</b>&nbsp;&nbsp;${escapeHtml(recipient)}</div>

    <div data-doc-region="body">
      ${paragraphs.map((p) => `<p class="doc-indent" style="margin:0 0 ${cfg.paragraphGapPt}pt 0;">${escapeHtml(p)}</p>`).join('')}
    </div>

    <div style="display:grid; grid-template-columns:${Math.max(25, cfg.signLeftPct + 15)}% ${Math.min(75, 85 - cfg.signLeftPct)}%; margin-top:26pt;">
      <div></div>
      <div data-doc-region="signerBlock" style="text-align:center; line-height:1.4;">
        <div>(ลงชื่อ)......................................................</div>
        <div style="margin-top:4pt;">(${escapeHtml(signerName || '.............................................')})</div>
        <div>${escapeHtml(signerPosition)}</div>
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
    return `<th style="border:1px solid #111; padding:5pt; ${wStyle} text-align:center; font-weight:bold;">${escapeHtml(col.label)}</th>`;
  }).join('');

  const rowsHtml = effectiveRows.map((p, idx) => `
    <tr>
      ${attCols.map((col) => {
        const align = col.align || (col.key === '__index' || col.key === 'studentCode' ? 'center' : 'left');
        const val = getAttachmentCellDisplayValue(p, col.key, idx);
        return `<td style="border:1px solid #111; padding:4pt 6pt; text-align:${align};">${escapeHtml(val)}</td>`;
      }).join('')}
    </tr>`).join('');

  return `
  <div class="a4-page a4-page-attachment" data-page-type="attachment" data-page-idx="${pageIdx}">
    <div data-doc-region="attachmentHeader" style="text-align:center; margin-bottom:10pt; line-height:1.35;">
      <div style="font-size:${cfg.fontSizePt}pt; font-weight:bold;">${escapeHtml(agencyName)}</div>
      <div style="font-size:${cfg.fontSizePt}pt; font-weight:bold;">${escapeHtml(title)}</div>
    </div>

    <table style="width:100%; border-collapse:collapse; margin-bottom:14pt; font-size:${cfg.fontSizePt}pt; line-height:${cfg.lineHeight};">
      <thead>
        <tr>${headersHtml}</tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div data-doc-region="attachmentCheckboxes" style="padding-left:14mm; margin-bottom:18pt; font-size:${cfg.fontSizePt}pt;">
      <div style="display:flex; align-items:center; gap:12px; margin-bottom:6pt;">
        <span class="square-checkbox"></span>
        <span>สำเร็จการศึกษาจริง และเป็นวุฒิการศึกษาที่ถูกต้องทุกรายการ จำนวน ............ ราย</span>
      </div>
      <div style="display:flex; align-items:center; gap:12px;">
        <span class="square-checkbox"></span>
        <span>เป็นเอกสารที่ไม่ถูกต้อง จำนวน ............ ราย (โปรดระบุรายละเอียดในช่องหมายเหตุ)</span>
      </div>
    </div>

    <div data-doc-region="attachmentVerified" style="margin-bottom:22pt; font-size:${cfg.fontSizePt}pt;">ตรวจสอบ และตรวจทานถูกต้องแล้ว</div>

    <div data-doc-region="attachmentSigners" style="display:grid; grid-template-columns:20% 80%; margin-bottom:28pt; font-size:${cfg.fontSizePt}pt; line-height:1.4;">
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

    <div data-doc-region="attachmentStampNote" style="text-align:center; font-size:${cfg.fontSizePt}pt; margin-top:20pt;">โปรดประทับตราสถาบันด้วยจึงสมบูรณ์</div>
  </div>`;
}

function renderPreview(forceResetManual = false, preserveCustomStyles = false) {
  const tpl = getActiveTemplate();
  if (!tpl) return;

  if (forceResetManual) {
    isManualLayoutActive = false;
    clearManualSnapshotForTemplate(activeTemplateId);
    if (!preserveCustomStyles) {
      tpl.customLineStyles = {};
      saveTemplates(false);
    }
    setWordSaveStatus('hidden');
  }

  if (isManualLayoutActive && !forceResetManual) {
    updateWordEditStatusUI();
    return;
  }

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

  if (tpl.customLineStyles && Object.keys(tpl.customLineStyles).length > 0) {
    applySavedCustomLineStyles(tpl);
  }

  setSidebarSyncStatus('synced');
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

function convertUnlockedPageElToWordHtml(pageEl, garudaPng, cfg) {
  const clone = pageEl.cloneNode(true);
  clone.removeAttribute('contenteditable');
  clone.removeAttribute('spellcheck');
  clone.querySelectorAll('.active-free-line').forEach((el) => el.classList.remove('active-free-line'));
  clone.querySelectorAll('.active-free-cell').forEach((el) => el.classList.remove('active-free-cell'));
  const pType = clone.getAttribute('data-page-type');

  clone.querySelectorAll('img').forEach((img) => {
    if (garudaPng) img.setAttribute('src', garudaPng);
    if (pType === 'memo') {
      img.setAttribute('width', '54');
      img.setAttribute('height', '50');
    } else {
      img.setAttribute('width', '108');
      img.setAttribute('height', '100');
    }
    img.removeAttribute('onerror');
  });

  clone.querySelectorAll('.doc-indent').forEach((el) => {
    if (!el.style.textIndent) el.style.textIndent = `${cfg.indentMm}mm`;
  });
  clone.querySelectorAll('.doc-indent-singleline').forEach((el) => {
    if (!el.style.textIndent) el.style.textIndent = `${cfg.indentMm}mm`;
    el.style.letterSpacing = `${cfg.closingLetterSpacingPx}px`;
  });
  clone.querySelectorAll('th, td').forEach((cell) => {
    if (cell.style.border === 'none' || cell.style.borderStyle === 'none') {
      cell.style.border = 'none';
    } else if (cell.style.border) {
      cell.style.border = '1pt solid #111';
    }
  });

  return `<div style="font-family:'TH Sarabun New','Sarabun',sans-serif; font-size:${cfg.fontSizePt}pt; line-height:${cfg.lineHeight}; color:#111;">${clone.innerHTML}</div>`;
}

function buildExternalWordHtml(tpl, vals, person, garudaPng) {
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
  <div style="font-family:'TH Sarabun New','Sarabun',sans-serif; font-size:${cfg.fontSizePt}pt; line-height:${cfg.lineHeight}; color:#111;">
    ${includeCopyStamp ? '<div style="text-align:center; color:#cc0000; font-size:24pt; font-weight:bold; margin-bottom:2pt;">สำเนา</div>' : ''}
    <table style="width:100%; table-layout:fixed; border-collapse:collapse;">
      <tr>
        <td style="width:37.5%; vertical-align:bottom; padding-bottom:2pt;">ที่&nbsp;&nbsp;${escapeHtml(docNumber)}</td>
        <td style="width:18.75%; text-align:center; vertical-align:top;">
          ${garudaPng ? `<img src="${garudaPng}" width="108" height="100" />` : ''}
        </td>
        <td style="width:43.75%; vertical-align:top; padding-top:${cfg.agencyTopCm}cm; padding-left:4pt; line-height:1.24;">
          ${escapeHtml(agencyName)}<br/>${escapeHtml(agencyAddress)}
        </td>
      </tr>
    </table>
    <p style="margin:8pt 0 8pt ${cfg.dateLeftPct}%;">${escapeHtml(docDate)}</p>
    <p style="margin:4pt 0;">เรื่อง&nbsp;&nbsp;&nbsp;${escapeHtml(subject)}</p>
    <p style="margin:4pt 0;">เรียน&nbsp;&nbsp;&nbsp;${escapeHtml(recipient)}</p>
    ${attachments ? `
    <table style="width:100%; border-collapse:collapse; margin:4pt 0 6pt 0; font-size:${cfg.fontSizePt}pt;">
      <tr>
        <td style="width:19%; vertical-align:top;">สิ่งที่ส่งมาด้วย</td>
        <td style="width:81%; vertical-align:top;">${escapeHtml(attachments)}</td>
      </tr>
    </table>` : ''}
    ${paragraphs.map((p) => {
      const isClosing = cfg.closingNoWrap && p.trim().startsWith('จึงเรียนมา') && p.trim().length <= 105 && !p.includes('\n');
      return `<p style="margin:0 0 ${cfg.paragraphGapPt}pt 0; text-indent:${cfg.indentMm}mm; text-align:left;${isClosing ? ` letter-spacing:${cfg.closingLetterSpacingPx}px; white-space:nowrap;` : ''}">${escapeHtml(p)}</p>`;
    }).join('')}
    <table style="width:100%; border-collapse:collapse; margin-top:16pt; font-size:${cfg.fontSizePt}pt;">
      <tr>
        <td style="width:${cfg.signLeftPct}%;"></td>
        <td style="width:${100 - cfg.signLeftPct}%; text-align:center;">
          <p style="margin:0 0 ${cfg.signGapPt}pt 0;">${escapeHtml(tpl.signOffPhrase || 'ขอแสดงความนับถือ')}</p>
          <p style="margin:0;">(${escapeHtml(signerName || '.............................................')})</p>
          <p style="margin:2pt 0 0 0;">${escapeHtml(signerPosition)}</p>
        </td>
      </tr>
    </table>
    <div style="margin-top:${cfg.footerTopPt}pt; font-size:${cfg.fontSizePt}pt; line-height:${cfg.lineHeight};">
      ${footerUnit ? `<div>${escapeHtml(footerUnit)}</div>` : ''}
      ${footerPhone ? `<div>โทร.&nbsp;&nbsp;${escapeHtml(footerPhone)}</div>` : ''}
      ${footerEmail ? `<div>ไปรษณีย์อิเล็กทรอนิกส์ : ${escapeHtml(footerEmail)}</div>` : ''}
    </div>
  </div>`;
}

function buildMemoWordHtml(tpl, vals, person, garudaPng) {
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
  <div style="font-family:'TH Sarabun New','Sarabun',sans-serif; font-size:${cfg.fontSizePt}pt; line-height:${cfg.lineHeight}; color:#111;">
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
    ${paragraphs.map((p) => `<p style="margin:0 0 ${cfg.paragraphGapPt}pt 0; text-indent:${cfg.indentMm}mm; text-align:left;">${escapeHtml(p)}</p>`).join('')}
    <table style="width:100%; border-collapse:collapse; margin-top:22pt;">
      <tr>
        <td style="width:${Math.max(25, cfg.signLeftPct + 15)}%;"></td>
        <td style="width:${Math.min(75, 85 - cfg.signLeftPct)}%; text-align:center;">
          <p style="margin:0;">(ลงชื่อ).......................................................</p>
          <p style="margin:4pt 0 0 0;">(${escapeHtml(signerName || '.............................................')})</p>
          <p style="margin:2pt 0 0 0;">${escapeHtml(signerPosition)}</p>
        </td>
      </tr>
    </table>
  </div>`;
}

function buildAttachmentWordHtml(tpl, vals, rows) {
  const cfg = workingLayoutConfig;
  const attCols = getAttachmentColumns(tpl);
  const agencyName = resolveTokens(vals.agencyName || vals.department || '', vals, rows[0], tpl);
  const title = tpl.attachmentTitle || 'บัญชีรายชื่อนักศึกษาที่ขอตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษา';
  const effectiveRows = rows.length > 0 ? rows : [createEmptyRow()];

  const headersHtml = attCols.map((col) => {
    const wStyle = col.width ? `width:${col.width}%;` : '';
    return `<th style="border:1pt solid #111; padding:5pt; ${wStyle} text-align:center;">${escapeHtml(col.label)}</th>`;
  }).join('');

  const rowsHtml = effectiveRows.map((p, idx) => `
    <tr>
      ${attCols.map((col) => {
        const align = col.align || (col.key === '__index' || col.key === 'studentCode' ? 'center' : 'left');
        const val = getAttachmentCellDisplayValue(p, col.key, idx);
        return `<td style="border:1pt solid #111; padding:4pt 6pt; text-align:${align};">${escapeHtml(val)}</td>`;
      }).join('')}
    </tr>`).join('');

  return `
  <div style="font-family:'TH Sarabun New','Sarabun',sans-serif; font-size:${cfg.fontSizePt}pt; line-height:1.35; color:#111;">
    <div style="text-align:center; margin-bottom:10pt;">
      <div style="font-size:${cfg.fontSizePt}pt; font-weight:bold;">${escapeHtml(agencyName)}</div>
      <div style="font-size:${cfg.fontSizePt}pt; font-weight:bold;">${escapeHtml(title)}</div>
    </div>
    <table style="width:100%; border-collapse:collapse; margin-bottom:14pt; font-size:${cfg.fontSizePt}pt;">
      <thead>
        <tr>${headersHtml}</tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <table style="width:100%; border-collapse:collapse; margin:8pt 0 14pt 0; font-size:${cfg.fontSizePt}pt;">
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
    <table style="width:100%; border-collapse:collapse; margin-top:16pt; font-size:${cfg.fontSizePt}pt;">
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
  const cfg = workingLayoutConfig;
  const garudaPng = await loadGarudaDataUrl();
  const sections = [];

  if (isManualLayoutActive || (tpl.customLineStyles && Object.keys(tpl.customLineStyles).length > 0)) {
    document.querySelectorAll('#a4PreviewRoot .a4-page').forEach((pageEl) => {
      sections.push(convertUnlockedPageElToWordHtml(pageEl, garudaPng, cfg));
    });
  } else {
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
  }

  const joined = sections
    .map((html, idx) => (idx === 0 ? html : `<br clear="all" style="page-break-before:always" />${html}`))
    .join('\n');

  const docHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office"
xmlns:w="urn:schemas-microsoft-com:office:word"
xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8" /><title>${escapeHtml(tpl.shortName || tpl.name)}</title>
<style>
  @page Section1 { size: 21cm 29.7cm; margin: ${cfg.marginTopCm}cm ${cfg.marginRightCm}cm ${cfg.marginBottomCm}cm ${cfg.marginLeftCm}cm; mso-paper-source: 0; }
  div.Section1 { page: Section1; }
  body { font-family: 'TH Sarabun New', 'Sarabun', sans-serif; font-size: ${cfg.fontSizePt}pt; }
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
// 5. ระบบ Popup ตาราง Excel + กล่องสรุปแถบข้าง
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

function cloneRows(list) {
  return JSON.parse(JSON.stringify(Array.isArray(list) ? list : []));
}

function getActiveTableColumns() {
  const tpl = getActiveTemplate();
  return (tpl && Array.isArray(tpl.tableColumns) && tpl.tableColumns.length > 0)
    ? tpl.tableColumns
    : MASTER_COLUMNS;
}

function getRowCellValue(row, colKey) {
  if (!row) return '';
  if (colKey in row && row[colKey] !== undefined) return row[colKey];
  if (row.customData && row.customData[colKey] !== undefined) return row.customData[colKey];
  return '';
}

function setRowCellValue(row, colKey, val) {
  const stdKeys = ['prefix', 'firstName', 'lastName', 'recipient', 'subject', 'studentCode', 'qualification', 'graduationYear', 'previousSchool', 'note'];
  if (stdKeys.includes(colKey)) {
    row[colKey] = val;
  } else {
    if (!row.customData) row.customData = {};
    row.customData[colKey] = val;
  }
}

function renderPeopleSummaryBox() {
  const box = document.getElementById('peoplePreviewBox');
  const validRows = peopleList.filter((r) => getPersonFullName(r) || r.studentCode || r.recipient);
  document.getElementById('peopleSummary').textContent = `${validRows.length} รายชื่อ`;

  if (peopleList.length === 0 || (peopleList.length === 1 && !getPersonFullName(peopleList[0]) && !peopleList[0].studentCode)) {
    box.innerHTML = `
      <div class="p-4 text-center text-xs text-slate-400">
        ยังไม่มีรายชื่อ — คลิกที่นี่เพื่อเปิดตารางกรอกข้อมูล
      </div>
    `;
    return;
  }

  box.innerHTML = peopleList.map((row, idx) => {
    const name = getPersonFullName(row) || '(ยังไม่ระบุชื่อ-นามสกุล)';
    const subParts = [];
    if (row.studentCode) subParts.push(`รหัส: ${row.studentCode}`);
    if (row.qualification) subParts.push(`วุฒิ: ${row.qualification}`);
    if (row.recipient) subParts.push(`เรียน: ${row.recipient}`);
    return `
      <div data-open-row="${idx}" class="px-3 py-2 hover:bg-blue-50/70 flex items-start justify-between gap-2 transition">
        <div class="min-w-0">
          <div class="text-xs font-semibold text-slate-800 truncate">${idx + 1}. ${escapeHtml(name)}</div>
          <div class="text-[11px] text-slate-500 truncate">${escapeHtml(subParts.join(' · ') || 'คลิกเพื่อกรอกรายละเอียดเพิ่มเติม')}</div>
        </div>
        <span class="text-[10px] text-blue-600 font-medium shrink-0 mt-0.5">แก้ไข</span>
      </div>
    `;
  }).join('');

  box.querySelectorAll('[data-open-row]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(el.getAttribute('data-open-row'), 10);
      openExcelModal(idx);
    });
  });
}

function setExcelUnsavedState(dirty) {
  excelHasUnsavedChanges = dirty;
  const badge = document.getElementById('excelUnsavedBadge');
  if (badge) {
    if (dirty) badge.classList.remove('hidden');
    else badge.classList.add('hidden');
  }
}

function updateModalRowCounter() {
  const list = draftPeopleList;
  const validCount = list.filter((r) => getPersonFullName(r) || r.studentCode || r.recipient).length;
  const incompleteCount = list.filter((r) => {
    const hasAny = getPersonFullName(r) || r.studentCode || r.recipient || r.subject;
    const missingName = !r.firstName && !r.lastName && !r.fullName;
    return hasAny && missingName;
  }).length;

  const modalCount = document.getElementById('excelModalRowCount');
  if (modalCount) {
    modalCount.textContent = `ทั้งหมด ${list.length} แถว · กรอกชื่อแล้ว ${validCount} รายชื่อ` +
      (incompleteCount > 0 ? ` (⚠️ มี ${incompleteCount} แถวที่ยังกรอกไม่ครบ)` : '');
  }
}

function renderPopupExcelTable(focusRowIdx = null) {
  const headEl = document.getElementById('fullExcelHead');
  const bodyEl = document.getElementById('fullExcelBody');
  const cols = getActiveTableColumns();

  headEl.innerHTML = `
    <tr>
      <th class="border border-slate-300 px-3 py-2.5 text-center w-12 bg-slate-100 sticky left-0 z-20">#</th>
      ${cols.map((c) => {
        const master = MASTER_COLUMNS.find((m) => m.key === c.key);
        const minW = master ? master.minWidth : '140px';
        return `<th class="border border-slate-300 px-3 py-2.5 text-left font-bold whitespace-nowrap bg-slate-100" style="min-width:${minW};">${escapeHtml(c.label)}</th>`;
      }).join('')}
      <th class="border border-slate-300 px-3 py-2.5 text-center w-14 bg-slate-100">ลบ</th>
    </tr>
  `;

  if (draftPeopleList.length === 0) {
    draftPeopleList.push(createEmptyRow());
  }

  bodyEl.innerHTML = draftPeopleList.map((row, rowIdx) => `
    <tr class="hover:bg-blue-50/40">
      <td class="border border-slate-200 px-3 py-1.5 text-center text-slate-500 font-mono bg-slate-50 sticky left-0 z-10">${rowIdx + 1}</td>
      ${cols.map((col) => `
        <td class="border border-slate-200 p-0">
          <input
            type="text"
            data-row-idx="${rowIdx}"
            data-col-key="${escapeHtml(col.key)}"
            value="${escapeHtml(getRowCellValue(row, col.key))}"
            placeholder="${escapeHtml(col.label)}"
          />
        </td>
      `).join('')}
      <td class="border border-slate-200 px-2 py-1 text-center">
        <button type="button" data-remove-row="${rowIdx}" class="text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded font-bold px-2 py-1 cursor-pointer" title="ลบแถว">&times;</button>
      </td>
    </tr>
  `).join('');

  bodyEl.querySelectorAll('input[data-row-idx]').forEach((input) => {
    input.addEventListener('input', (e) => {
      const rIdx = parseInt(e.target.getAttribute('data-row-idx'), 10);
      const cKey = e.target.getAttribute('data-col-key');
      if (!draftPeopleList[rIdx]) return;
      setRowCellValue(draftPeopleList[rIdx], cKey, e.target.value);
      setExcelUnsavedState(true);
      updateModalRowCounter();
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const rIdx = parseInt(e.target.getAttribute('data-row-idx'), 10);
        const cKey = e.target.getAttribute('data-col-key');
        const nextRowIdx = rIdx + 1;
        if (nextRowIdx >= draftPeopleList.length) {
          draftPeopleList.push(createEmptyRow());
          setExcelUnsavedState(true);
          renderPopupExcelTable(nextRowIdx);
          const nextInput = document.querySelector(`#fullExcelBody input[data-row-idx="${nextRowIdx}"][data-col-key="${CSS.escape(cKey)}"]`);
          if (nextInput) nextInput.focus();
        } else {
          const nextInput = document.querySelector(`#fullExcelBody input[data-row-idx="${nextRowIdx}"][data-col-key="${CSS.escape(cKey)}"]`);
          if (nextInput) nextInput.focus();
        }
      }
    });
  });

  bodyEl.querySelectorAll('button[data-remove-row]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rIdx = parseInt(btn.getAttribute('data-remove-row'), 10);
      if (draftPeopleList.length <= 1) {
        draftPeopleList = [createEmptyRow()];
      } else {
        draftPeopleList.splice(rIdx, 1);
      }
      setExcelUnsavedState(true);
      renderPopupExcelTable();
    });
  });

  updateModalRowCounter();

  if (focusRowIdx !== null && focusRowIdx !== undefined) {
    const firstCol = cols[0];
    if (firstCol) {
      const target = bodyEl.querySelector(`input[data-row-idx="${focusRowIdx}"][data-col-key="${CSS.escape(firstCol.key)}"]`);
      if (target) setTimeout(() => target.focus(), 50);
    }
  }
}

function openExcelModal(focusRowIdx = null) {
  const tpl = getActiveTemplate();
  document.getElementById('excelModalTplName').textContent = tpl ? (tpl.shortName || tpl.name) : '';
  draftPeopleList = cloneRows(peopleList);
  if (draftPeopleList.length === 0) draftPeopleList.push(createEmptyRow());
  setExcelUnsavedState(false);
  excelModalOpen = true;
  renderPopupExcelTable(focusRowIdx);
  const m = document.getElementById('excelModal');
  m.classList.remove('hidden');
  m.classList.add('flex');
}

function saveAndCloseExcelModal() {
  peopleList = cloneRows(draftPeopleList);
  if (peopleList.length === 0) peopleList = [createEmptyRow()];
  savePeopleLocal();
  setExcelUnsavedState(false);
  excelModalOpen = false;
  const m = document.getElementById('excelModal');
  m.classList.add('hidden');
  m.classList.remove('flex');
  onPeopleListChanged();
}

function attemptCancelExcelModal() {
  if (excelHasUnsavedChanges) {
    const ok = confirm('คุณกรอกหรือแก้ไขข้อมูลค้างไว้และยังไม่ได้กด "บันทึกและปิด"\nต้องการปิดหน้าต่างโดยไม่บันทึกใช่หรือไม่?');
    if (!ok) return;
  }
  setExcelUnsavedState(false);
  excelModalOpen = false;
  const m = document.getElementById('excelModal');
  m.classList.add('hidden');
  m.classList.remove('flex');
}

function onPeopleListChanged() {
  renderPeopleSummaryBox();
  const tpl = getActiveTemplate();
  if (autoBodySync && tpl) {
    customBodyText = buildAutoBodyText(tpl, fieldValues, peopleList[0]);
    document.getElementById('customBodyTextarea').value = customBodyText;
  }
  if (isManualLayoutActive && tpl) {
    captureCustomLineStylesFromDom(tpl);
    saveTemplates(false);
  }
  renderPreview(true, true);
}

function mapExcelRowToPerson(rawRow, cols) {
  const row = createEmptyRow();
  const normalizedKeys = {};
  Object.keys(rawRow || {}).forEach((k) => {
    normalizedKeys[k.trim().toLowerCase()] = rawRow[k];
  });

  const findVal = (aliases) => {
    for (const alias of aliases) {
      const val = normalizedKeys[alias.toLowerCase()];
      if (val !== undefined && String(val).trim() !== '') return String(val).trim();
    }
    return '';
  };

  row.prefix = findVal(['คำนำหน้า', 'prefix', 'title']);
  row.firstName = findVal(['ชื่อ', 'firstname', 'first_name', 'name']);
  row.lastName = findVal(['นามสกุล', 'สกุล', 'lastname', 'last_name', 'surname']);
  row.recipient = findVal(['เรียนใคร', 'เรียน', 'ผู้รับ', 'เรียน (ผู้รับ)', 'recipient', 'to']);
  row.subject = findVal(['เรื่อง', 'subject']);
  row.studentCode = findVal(['รหัส', 'รหัสประจำตัว', 'รหัสนักศึกษา', 'studentcode', 'code', 'id']);
  row.qualification = findVal(['วุฒิ', 'วุฒิการศึกษา', 'ระดับชั้น', 'qualification', 'degree']);
  row.graduationYear = findVal(['ปีจบ', 'ปีที่จบ', 'graduationyear', 'year']);
  row.previousSchool = findVal(['สถานศึกษาเดิม', 'สถานศึกษา', 'โรงเรียน', 'previousschool', 'school']);
  row.note = findVal(['หมายเหตุ', 'note', 'remark']);

  const combinedName = findVal(['ชื่อ-นามสกุล', 'ชื่อ - นามสกุล', 'ชื่อ – นามสกุล', 'ชื่อนามสกุล', 'fullname']);
  if (combinedName && !row.firstName && !row.lastName) {
    const parts = combinedName.split(/\s+/).filter(Boolean);
    if (parts.length >= 3) {
      row.prefix = row.prefix || parts[0];
      row.firstName = parts[1];
      row.lastName = parts.slice(2).join(' ');
    } else if (parts.length === 2) {
      row.firstName = parts[0];
      row.lastName = parts[1];
    } else {
      row.firstName = combinedName;
    }
  }

  cols.forEach((col) => {
    if (!(col.key in row)) {
      const val = findVal([col.label, col.key]);
      if (val) row.customData[col.key] = val;
    }
  });

  return row;
}

function handleExcelFileUpload(file, intoDraft = false) {
  if (!file) return;
  if (typeof XLSX === 'undefined') {
    alert('ไม่พบไลบรารีอ่านไฟล์ Excel (กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต)');
    return;
  }
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

      if (!rawRows || rawRows.length === 0) {
        alert('ไม่พบข้อมูลแถวในไฟล์ Excel นี้');
        return;
      }

      const cols = getActiveTableColumns();
      const imported = rawRows
        .map((r) => mapExcelRowToPerson(r, cols))
        .filter((p) => getPersonFullName(p) || p.studentCode || p.recipient || p.subject);

      if (imported.length === 0) {
        alert('ไม่พบข้อมูลที่นำเข้าได้ กรุณาตรวจสอบหัวตารางในไฟล์ Excel');
        return;
      }

      if (intoDraft) {
        draftPeopleList = imported;
        setExcelUnsavedState(true);
        renderPopupExcelTable();
      } else {
        peopleList = imported;
        savePeopleLocal();
        onPeopleListChanged();
      }
      alert(`นำเข้าข้อมูลจาก Excel สำเร็จ ${imported.length} รายชื่อ (คงค่าจัดหน้าและระยะบรรทัดที่ตั้งไว้ให้เรียบร้อย)`);
    } catch (err) {
      alert('ไม่สามารถอ่านไฟล์ Excel ได้: ' + err.message);
    }
  };
  reader.readAsArrayBuffer(file);
}

function downloadExcelTemplate() {
  if (typeof XLSX === 'undefined') {
    alert('ไม่พบไลบรารี Excel');
    return;
  }
  const cols = getActiveTableColumns();
  const sampleRow = {};
  cols.forEach((col) => {
    if (col.key === 'prefix') sampleRow[col.label] = 'เด็กหญิง';
    else if (col.key === 'firstName') sampleRow[col.label] = 'ณัฐมน';
    else if (col.key === 'lastName') sampleRow[col.label] = 'ขันธสิทธิ์';
    else if (col.key === 'recipient') sampleRow[col.label] = 'ผู้อำนวยการโรงเรียนวันครู2502';
    else if (col.key === 'subject') sampleRow[col.label] = fieldValues.subject || 'ขอความอนุเคราะห์ตรวจสอบวุฒิการศึกษา';
    else if (col.key === 'studentCode') sampleRow[col.label] = '9318';
    else if (col.key === 'qualification') sampleRow[col.label] = 'ประถมศึกษา';
    else if (col.key === 'graduationYear') sampleRow[col.label] = '2567';
    else if (col.key === 'previousSchool') sampleRow[col.label] = 'โรงเรียนวันครู2502';
    else sampleRow[col.label] = '';
  });

  const ws = XLSX.utils.json_to_sheet([sampleRow]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'รายชื่อ');
  const tpl = getActiveTemplate();
  const safeName = (tpl?.shortName || 'template').replace(/[^\w\u0E00-\u0E7F-]+/g, '_');
  XLSX.writeFile(wb, `แบบฟอร์มนำเข้า_${safeName}.xlsx`);
}

function exportTableToExcel(sourceList) {
  if (typeof XLSX === 'undefined') return;
  const cols = getActiveTableColumns();
  const rows = sourceList.map((row) => {
    const obj = {};
    cols.forEach((col) => {
      obj[col.label] = getRowCellValue(row, col.key);
    });
    return obj;
  });
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'รายชื่อ');
  XLSX.writeFile(wb, `รายชื่อเอกสาร_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

function openPasteModal() {
  const cols = getActiveTableColumns();
  document.getElementById('pasteColumnHint').textContent = cols.map((c) => c.label).join('  |  ');
  document.getElementById('pasteRawTextarea').value = '';
  const m = document.getElementById('pasteModal');
  m.classList.remove('hidden');
  m.classList.add('flex');
}

function closePasteModal() {
  const m = document.getElementById('pasteModal');
  m.classList.add('hidden');
  m.classList.remove('flex');
}

function confirmPasteData() {
  const raw = document.getElementById('pasteRawTextarea').value;
  const replaceAll = document.getElementById('pasteReplaceChk').checked;
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) {
    closePasteModal();
    return;
  }

  const cols = getActiveTableColumns();
  const newRows = lines.map((line) => {
    const delimiter = line.includes('\t') ? '\t' : '|';
    const cells = line.split(delimiter).map((c) => c.trim());
    const row = createEmptyRow();
    cols.forEach((col, idx) => {
      if (cells[idx] !== undefined) {
        setRowCellValue(row, col.key, cells[idx]);
      }
    });
    return row;
  });

  if (replaceAll) {
    draftPeopleList = newRows;
  } else {
    if (draftPeopleList.length === 1 && !getPersonFullName(draftPeopleList[0]) && !draftPeopleList[0].studentCode) {
      draftPeopleList = newRows;
    } else {
      draftPeopleList = draftPeopleList.concat(newRows);
    }
  }
  setExcelUnsavedState(true);
  renderPopupExcelTable();
  closePasteModal();
}

// ==========================================
// 6. ระบบ Admin Designer
// ==========================================

const BUTTON_COLOR_CLASSES = {
  blue: 'bg-blue-600 hover:bg-blue-700 text-white',
  emerald: 'bg-emerald-600 hover:bg-emerald-700 text-white',
  amber: 'bg-amber-500 hover:bg-amber-600 text-slate-950',
  slate: 'bg-slate-800 hover:bg-slate-700 text-white',
  rose: 'bg-rose-600 hover:bg-rose-700 text-white',
  violet: 'bg-violet-600 hover:bg-violet-700 text-white'
};

function applySiteConfigToUI() {
  document.getElementById('siteTitleText').textContent = siteConfig.siteTitle || DEFAULT_SITE_CONFIG.siteTitle;
  document.getElementById('siteSubtitleText').textContent = siteConfig.siteSubtitle || DEFAULT_SITE_CONFIG.siteSubtitle;

  const bannerBar = document.getElementById('siteBannerBar');
  const bannerText = document.getElementById('siteBannerText');
  if (siteConfig.bannerText && siteConfig.bannerText.trim()) {
    bannerText.textContent = '📢 ' + siteConfig.bannerText.trim();
    bannerBar.classList.remove('hidden');
  } else {
    bannerBar.classList.add('hidden');
  }

  renderCustomButtonsBar();
}

function executeCustomButtonAction(btnCfg) {
  switch (btnCfg.actionType) {
    case 'select_template':
      if (btnCfg.targetValue && templates.some((t) => t.id === btnCfg.targetValue)) {
        document.getElementById('templateSelect').value = btnCfg.targetValue;
        selectTemplate(btnCfg.targetValue);
      } else {
        alert('ไม่พบแบบฟอร์มเป้าหมายที่ผูกไว้กับปุ่มนี้');
      }
      break;
    case 'open_excel':
      openExcelModal();
      break;
    case 'import_excel':
      document.getElementById('excelFileInput').click();
      break;
    case 'download_excel_tpl':
      downloadExcelTemplate();
      break;
    case 'export_word':
      exportToWord();
      break;
    case 'print_pdf':
      window.print();
      break;
    case 'open_url':
      if (btnCfg.targetValue) {
        window.open(btnCfg.targetValue, '_blank', 'noopener,noreferrer');
      }
      break;
    default:
      break;
  }
}

function renderCustomButtonsBar() {
  const bar = document.getElementById('customButtonsBar');
  const buttons = (siteConfig.buttons || []).filter((b) => b.visible !== false);

  if (buttons.length === 0) {
    bar.innerHTML = '<span class="text-xs text-slate-400">ยังไม่มีปุ่มลัด</span>';
    return;
  }

  bar.innerHTML = '';
  buttons.forEach((btnCfg) => {
    const wrap = document.createElement('div');
    wrap.className = 'inline-flex items-center gap-1';

    const btn = document.createElement('button');
    btn.type = 'button';
    const colorCls = BUTTON_COLOR_CLASSES[btnCfg.color] || BUTTON_COLOR_CLASSES.blue;
    btn.className = `px-3 py-1.5 text-xs font-semibold rounded-lg shadow-xs cursor-pointer transition ${colorCls}`;
    btn.textContent = btnCfg.label;
    btn.addEventListener('click', () => executeCustomButtonAction(btnCfg));
    wrap.appendChild(btn);

    if (isAdminMode) {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'text-[11px] bg-rose-100 hover:bg-rose-200 text-rose-700 font-bold px-1.5 py-1 rounded cursor-pointer';
      delBtn.title = 'ลบปุ่มนี้';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', () => {
        if (!confirm(`ลบปุ่ม "${btnCfg.label}" ใช่หรือไม่?`)) return;
        siteConfig.buttons = (siteConfig.buttons || []).filter((b) => b.id !== btnCfg.id);
        saveSiteConfig(true);
        renderAdminDesignerData();
      });
      wrap.appendChild(delBtn);
    }

    bar.appendChild(wrap);
  });
}

function updateAdminModeUI() {
  const toggleBtn = document.getElementById('adminToggleBtn');
  const designerBtn = document.getElementById('openAdminDesignerBtn');
  const quickAddBtn = document.getElementById('quickAddButtonBtn');

  if (isAdminMode) {
    toggleBtn.textContent = '🔓 ออกจากโหมดแอดมิน';
    toggleBtn.className = 'px-3 py-1.5 text-xs font-semibold bg-emerald-500 text-slate-950 rounded-lg cursor-pointer';
    designerBtn.classList.remove('hidden');
    quickAddBtn.classList.remove('hidden');
  } else {
    toggleBtn.textContent = '🔒 โหมดแอดมิน';
    toggleBtn.className = 'px-3 py-1.5 text-xs font-medium bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40 rounded-lg cursor-pointer';
    designerBtn.classList.add('hidden');
    quickAddBtn.classList.add('hidden');
  }
  renderCustomButtonsBar();
}

function renderAdminDesignerData() {
  const listEl = document.getElementById('adminButtonsList');
  const buttons = siteConfig.buttons || [];
  if (buttons.length === 0) {
    listEl.innerHTML = '<div class="p-3 text-slate-400 text-center">ยังไม่มีปุ่มในระบบ</div>';
  } else {
    listEl.innerHTML = buttons.map((b, idx) => `
      <div class="p-2.5 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="px-2 py-0.5 rounded text-[11px] font-semibold ${BUTTON_COLOR_CLASSES[b.color] || BUTTON_COLOR_CLASSES.blue}">${escapeHtml(b.label)}</span>
          <span class="text-[11px] text-slate-500">(${escapeHtml(b.actionType)}${b.targetValue ? `: ${escapeHtml(b.targetValue)}` : ''})</span>
        </div>
        <div class="flex items-center gap-1.5">
          <button type="button" data-btn-up="${idx}" class="px-2 py-1 border border-slate-200 rounded hover:bg-slate-100 cursor-pointer" ${idx === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" data-btn-down="${idx}" class="px-2 py-1 border border-slate-200 rounded hover:bg-slate-100 cursor-pointer" ${idx === buttons.length - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" data-btn-edit="${escapeHtml(b.id)}" class="px-2 py-1 bg-blue-50 text-blue-700 rounded hover:bg-blue-100 cursor-pointer">แก้ไข</button>
          <button type="button" data-btn-del="${escapeHtml(b.id)}" class="px-2 py-1 bg-rose-50 text-rose-700 rounded hover:bg-rose-100 cursor-pointer">ลบ</button>
        </div>
      </div>
    `).join('');

    listEl.querySelectorAll('[data-btn-up]').forEach((el) => {
      el.addEventListener('click', () => {
        const i = parseInt(el.getAttribute('data-btn-up'), 10);
        if (i > 0) {
          [siteConfig.buttons[i - 1], siteConfig.buttons[i]] = [siteConfig.buttons[i], siteConfig.buttons[i - 1]];
          saveSiteConfig(true);
          renderAdminDesignerData();
        }
      });
    });

    listEl.querySelectorAll('[data-btn-down]').forEach((el) => {
      el.addEventListener('click', () => {
        const i = parseInt(el.getAttribute('data-btn-down'), 10);
        if (i < siteConfig.buttons.length - 1) {
          [siteConfig.buttons[i + 1], siteConfig.buttons[i]] = [siteConfig.buttons[i], siteConfig.buttons[i + 1]];
          saveSiteConfig(true);
          renderAdminDesignerData();
        }
      });
    });

    listEl.querySelectorAll('[data-btn-edit]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-btn-edit');
        const b = siteConfig.buttons.find((x) => x.id === id);
        if (!b) return;
        document.getElementById('editBtnId').value = b.id;
        document.getElementById('btnLabelInput').value = b.label;
        document.getElementById('btnActionTypeInput').value = b.actionType;
        document.getElementById('btnTargetInput').value = b.targetValue || '';
        document.getElementById('btnColorInput').value = b.color || 'blue';
        syncTargetSelectVisibility();
      });
    });

    listEl.querySelectorAll('[data-btn-del]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-btn-del');
        siteConfig.buttons = siteConfig.buttons.filter((x) => x.id !== id);
        saveSiteConfig(true);
        renderAdminDesignerData();
      });
    });
  }

  const tplSel = document.getElementById('btnTargetTplSelect');
  tplSel.innerHTML = templates.map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.shortName || t.name)}</option>`).join('');
  syncTargetSelectVisibility();

  document.getElementById('cfgSiteTitle').value = siteConfig.siteTitle || '';
  document.getElementById('cfgSiteSubtitle').value = siteConfig.siteSubtitle || '';
  document.getElementById('cfgSiteBanner').value = siteConfig.bannerText || '';
  document.getElementById('cfgAdminPassword').value = siteConfig.adminPassword || 'admin1234';

  renderAdminColumnsSection();

  const urlInput = document.getElementById('appsScriptUrlInput');
  if (urlInput) {
    urlInput.value = getActiveAppsScriptUrl();
  }
  updateSyncBadge(getActiveAppsScriptUrl() ? 'connected' : 'offline');
}

function syncTargetSelectVisibility() {
  const actionType = document.getElementById('btnActionTypeInput').value;
  const tplSel = document.getElementById('btnTargetTplSelect');
  const txtInput = document.getElementById('btnTargetInput');
  if (actionType === 'select_template') {
    tplSel.classList.remove('hidden');
    txtInput.classList.add('hidden');
    if (txtInput.value && templates.some((t) => t.id === txtInput.value)) {
      tplSel.value = txtInput.value;
    }
  } else if (actionType === 'open_url') {
    tplSel.classList.add('hidden');
    txtInput.classList.remove('hidden');
    txtInput.placeholder = 'https://...';
  } else {
    tplSel.classList.add('hidden');
    txtInput.classList.add('hidden');
  }
}

function renderAdminColumnsSection() {
  const tpl = getActiveTemplate();
  if (!tpl) return;
  document.getElementById('adminColTplName').textContent = tpl.shortName || tpl.name;

  const activeCols = getActiveTableColumns();
  const activeMap = new Map(activeCols.map((c) => [c.key, c]));

  const allPossible = [...MASTER_COLUMNS];
  activeCols.forEach((c) => {
    if (!allPossible.some((m) => m.key === c.key)) {
      allPossible.push(c);
    }
  });

  const container = document.getElementById('adminColumnsList');
  container.innerHTML = allPossible.map((col) => {
    const checked = activeMap.has(col.key);
    return `
      <label class="flex items-center gap-2 p-2 border rounded-lg cursor-pointer ${checked ? 'bg-blue-50 border-blue-300 text-blue-950 font-medium' : 'bg-white border-slate-200 text-slate-600'}">
        <input type="checkbox" data-col-toggle="${escapeHtml(col.key)}" data-col-label="${escapeHtml(col.label)}" ${checked ? 'checked' : ''} />
        <span class="truncate">${escapeHtml(col.label)} <span class="text-[10px] text-slate-400">(${escapeHtml(col.key)})</span></span>
      </label>
    `;
  }).join('');

  container.querySelectorAll('input[data-col-toggle]').forEach((chk) => {
    chk.addEventListener('change', () => {
      const key = chk.getAttribute('data-col-toggle');
      const label = chk.getAttribute('data-col-label');
      if (!Array.isArray(tpl.tableColumns)) tpl.tableColumns = [];
      if (chk.checked) {
        if (!tpl.tableColumns.some((c) => c.key === key)) {
          tpl.tableColumns.push({ key, label });
        }
      } else {
        if (tpl.tableColumns.length <= 1) {
          alert('ต้องมีอย่างน้อย 1 คอลัมน์ในตาราง');
          chk.checked = true;
          return;
        }
        tpl.tableColumns = tpl.tableColumns.filter((c) => c.key !== key);
      }
      saveTemplates(true);
      renderPeopleSummaryBox();
      if (excelModalOpen) renderPopupExcelTable();
      renderAdminColumnsSection();
    });
  });
}

function openAdminDesignerModal() {
  renderAdminDesignerData();
  const m = document.getElementById('adminDesignerModal');
  m.classList.remove('hidden');
  m.classList.add('flex');
}

function closeAdminDesignerModal() {
  const m = document.getElementById('adminDesignerModal');
  m.classList.add('hidden');
  m.classList.remove('flex');
}

// ==========================================
// 7. การเลือกแบบฟอร์ม & จัดการ Template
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

function onSidebarFieldInputChanged() {
  if (isManualLayoutActive) {
    setSidebarSyncStatus('pending', '🟠 แก้ไขฝั่งซ้ายแล้ว — กด "อัพเดทข้อความลงหน้ากระดาษ"');
  } else {
    renderPreview(false, true);
  }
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
      onSidebarFieldInputChanged();
    });
    wrapper.appendChild(el);
    container.appendChild(wrapper);
  });
}

function selectTemplate(tplId) {
  activeTemplateId = tplId;
  const tpl = getActiveTemplate();
  if (!tpl) return;
  ensureTemplateDefaults(tpl);
  workingLayoutConfig = getTemplateLayoutConfig(tpl);
  applyLayoutStylesToDocument(workingLayoutConfig);
  syncLayoutPanelInputs();

  fieldValues = {};
  (tpl.fields || []).forEach((f) => {
    fieldValues[f.key] = f.defaultValue || '';
  });
  includeAttachment = Boolean(tpl.includeAttachmentList);
  includeCopyStamp = Boolean(tpl.includeCopyStampDefault);
  autoBodySync = true;
  lastActiveBlockEl = null;
  lastActiveTableCellEl = null;
  customBodyText = buildAutoBodyText(tpl, fieldValues, peopleList[0]);

  document.getElementById('includeAttachmentChk').checked = includeAttachment;
  document.getElementById('includeCopyStampChk').checked = includeCopyStamp;
  document.getElementById('autoBodySyncChk').checked = true;
  document.getElementById('customBodyTextarea').value = customBodyText;

  renderDynamicFields();
  renderPeopleSummaryBox();

  const savedMap = getSavedPagesMap();
  if (savedMap[tplId] && savedMap[tplId].html) {
    isManualLayoutActive = true;
    document.getElementById('a4PreviewRoot').innerHTML = savedMap[tplId].html;
    const cnt = document.querySelectorAll('#a4PreviewRoot .a4-page').length;
    document.getElementById('previewMetaLabel').textContent = `หน้าที่จัดบรรทัดและบันทึกไว้ · ${cnt} หน้า`;
    setWordSaveStatus('saved', `✅ โหลดหน้ากระดาษที่บันทึกไว้ (${savedMap[tplId].savedAt || ''})`);
    setSidebarSyncStatus('synced', '✅ ใช้หน้ากระดาษที่บันทึกไว้ (แก้ฝั่งซ้ายแล้วกดอัพเดทได้)');
    updateWordEditStatusUI();
  } else {
    renderPreview(true, true);
  }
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
      saveTemplates(true);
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
  currentZoomScale = val;
  const wrap = document.getElementById('previewZoomWrap');
  wrap.style.transform = `scale(${val})`;
  wrap.style.width = `${100 / val}%`;
  document.getElementById('zoomLabel').textContent = `${Math.round(val * 100)}%`;
}

// ==========================================
// 8. เริ่มต้นทำงาน (DOMContentLoaded)
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
  loadLocalState();
  applySiteConfigToUI();
  renderTemplateDropdown();

  const initialZoom = window.innerWidth < 768 ? 0.5 : 0.78;
  document.getElementById('zoomRange').value = String(initialZoom);
  applyZoom(initialZoom);

  selectTemplate(templates[0].id);

  if (getActiveAppsScriptUrl()) {
    pullStateFromCloud(false);
  } else {
    updateSyncBadge('offline');
  }

  document.getElementById('syncRefreshBtn').addEventListener('click', () => pullStateFromCloud(true));

  document.getElementById('templateSelect').addEventListener('change', (e) => {
    selectTemplate(e.target.value);
  });

  // ==========================================
  // ปุ่มอัพเดท & บันทึกอัพเดท
  // ==========================================
  document.getElementById('syncSidebarToPreviewBtn').addEventListener('click', () => {
    lastActiveBlockEl = null;
    lastActiveTableCellEl = null;
    const tpl = getActiveTemplate();
    if (tpl && isManualLayoutActive) {
      captureCustomLineStylesFromDom(tpl);
      saveTemplates(false);
    }
    renderPreview(true, true);
    setSidebarSyncStatus('synced', `✅ อัพเดทลงหน้ากระดาษแล้ว (${formatNowTime()})`);
  });

  document.getElementById('saveFieldsAsDefaultBtn').addEventListener('click', async () => {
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
    if (isManualLayoutActive) {
      captureCustomLineStylesFromDom(tpl);
    }
    saveTemplates(true);

    if (!isManualLayoutActive) {
      renderPreview(false, true);
    }
    const timeStr = formatNowTime();
    setSidebarSyncStatus('saved', `✅ บันทึกอัพเดทค่าฟอร์มและระยะหน้าแล้ว (${timeStr})`);
    alert(`บันทึกอัพเดทข้อความและระยะจัดหน้าของ "${tpl.shortName || tpl.name}" เรียบร้อยแล้ว (${timeStr})`);
  });

  document.getElementById('saveWordEditSnapshotBtn').addEventListener('click', () => {
    saveManualSnapshotForTemplate(activeTemplateId);
  });

  // ==========================================
  // โหมดแก้ไขบนหน้ากระดาษอิสระเหมือน Word & เครื่องมือปรับตาราง
  // ==========================================
  document.getElementById('toggleWordEditBtn').addEventListener('click', () => {
    isWordEditMode = !isWordEditMode;
    updateWordEditStatusUI();
  });

  document.getElementById('resetWordEditBtn').addEventListener('click', () => {
    if (!confirm('ต้องการล้างการจัดบรรทัดและตารางที่แก้เองทั้งหมด และคืนค่ามาตรฐานจากฟอร์มซ้ายมือใช่หรือไม่?')) return;
    lastActiveBlockEl = null;
    lastActiveTableCellEl = null;
    renderPreview(true, false);
  });

  const previewRoot = document.getElementById('a4PreviewRoot');
  previewRoot.addEventListener('input', () => {
    if (isWordEditMode) markManualLayoutDirty();
  });

  const rememberBlockHandler = () => {
    if (isWordEditMode) {
      getCurrentEditableBlock();
      getCurrentTableCell();
    }
  };
  previewRoot.addEventListener('mouseup', rememberBlockHandler);
  previewRoot.addEventListener('keyup', rememberBlockHandler);
  previewRoot.addEventListener('focusin', rememberBlockHandler);

  previewRoot.addEventListener('keydown', (e) => {
    if (!isWordEditMode) return;
    if (e.key === 'Tab') {
      e.preventDefault();
      const cell = getCurrentTableCell();
      if (cell) {
        // ในตาราง: Tab ข้ามไปช่องถัดไป / Shift+Tab ย้อนกลับช่องก่อนหน้า
        const table = cell.closest('table');
        const allCells = table ? Array.from(table.querySelectorAll('th, td')) : [];
        const idx = allCells.indexOf(cell);
        const nextCell = e.shiftKey ? allCells[idx - 1] : allCells[idx + 1];
        if (nextCell) {
          const range = document.createRange();
          range.selectNodeContents(nextCell);
          range.collapse(false);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
          lastActiveTableCellEl = nextCell;
          setActiveCellHighlight(nextCell);
          return;
        }
      }
      if (e.shiftKey) {
        adjustBlockIndent(-5);
      } else {
        insertHtmlAtCaret('&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;');
      }
    }
  });

  document.querySelectorAll('#wordRibbon button').forEach((btn) => {
    btn.addEventListener('mousedown', (e) => e.preventDefault());
  });

  document.getElementById('wordBoldBtn').addEventListener('click', () => execWordCommand('bold'));
  document.getElementById('wordItalicBtn').addEventListener('click', () => execWordCommand('italic'));
  document.getElementById('wordUnderlineBtn').addEventListener('click', () => execWordCommand('underline'));
  document.getElementById('wordAlignLeftBtn').addEventListener('click', () => execWordCommand('justifyLeft'));
  document.getElementById('wordAlignCenterBtn').addEventListener('click', () => execWordCommand('justifyCenter'));
  document.getElementById('wordAlignRightBtn').addEventListener('click', () => execWordCommand('justifyRight'));

  document.getElementById('wordShiftLeftBtn').addEventListener('click', () => shiftBlockHorizontal(-5));
  document.getElementById('wordShiftRightBtn').addEventListener('click', () => shiftBlockHorizontal(5));
  document.getElementById('wordIndentMinusBtn').addEventListener('click', () => adjustBlockIndent(-5));
  document.getElementById('wordIndentPlusBtn').addEventListener('click', () => adjustBlockIndent(5));
  document.getElementById('wordToggleIndentBtn').addEventListener('click', toggleParagraphIndentAtCaret);
  document.getElementById('wordSpaceDownBtn').addEventListener('click', () => adjustBlockMarginTop(-4));
  document.getElementById('wordSpaceUpBtn').addEventListener('click', () => adjustBlockMarginTop(4));
  document.getElementById('wordMoveUpBtn').addEventListener('click', () => moveBlockVertical(-1));
  document.getElementById('wordMoveDownBtn').addEventListener('click', () => moveBlockVertical(1));
  document.getElementById('wordInsertTabBtn').addEventListener('click', () => insertHtmlAtCaret('&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;'));
  document.getElementById('wordInsertLineBtn').addEventListener('click', () => insertHtmlAtCaret(`<p data-free-block="1" style="margin:0 0 ${workingLayoutConfig.paragraphGapPt}pt 0;"><br/></p>`));
  document.getElementById('wordAddBlankPageBtn').addEventListener('click', addBlankA4Page);

  // ปุ่มปรับตารางบนหน้ากระดาษ A4
  document.getElementById('wordTblAddRowBtn').addEventListener('click', tableAddRow);
  document.getElementById('wordTblDelRowBtn').addEventListener('click', tableDeleteRow);
  document.getElementById('wordTblAddColBtn').addEventListener('click', tableAddColumn);
  document.getElementById('wordTblDelColBtn').addEventListener('click', tableDeleteColumn);
  document.getElementById('wordTblColWiderBtn').addEventListener('click', () => tableAdjustColumnWidth(3));
  document.getElementById('wordTblColNarrowerBtn').addEventListener('click', () => tableAdjustColumnWidth(-3));
  document.getElementById('wordTblPadMoreBtn').addEventListener('click', () => tableAdjustCellPadding(2));
  document.getElementById('wordTblPadLessBtn').addEventListener('click', () => tableAdjustCellPadding(-2));
  document.getElementById('wordTblToggleBorderBtn').addEventListener('click', tableToggleBorders);
  document.getElementById('wordInsertTableBtn').addEventListener('click', insertNewEditableTable);

  document.getElementById('toggleLayoutPanelBtn').addEventListener('click', () => {
    isLayoutPanelOpen = !isLayoutPanelOpen;
    const panel = document.getElementById('layoutInspectorPanel');
    if (isLayoutPanelOpen) {
      syncLayoutPanelInputs();
      panel.classList.remove('hidden');
    } else {
      panel.classList.add('hidden');
    }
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
    el.addEventListener('input', () => {
      readLayoutPanelInputs();
      applyLayoutStylesToDocument(workingLayoutConfig);
      const tpl = getActiveTemplate();
      if (tpl) {
        tpl.layoutConfig = Object.assign({}, workingLayoutConfig);
        saveTemplates(false);
      }
      if (!isManualLayoutActive) {
        renderPreview(false, true);
      }
    });
  });

  document.getElementById('resetLayoutConfigBtn').addEventListener('click', () => {
    workingLayoutConfig = Object.assign({}, DEFAULT_LAYOUT_CONFIG);
    syncLayoutPanelInputs();
    applyLayoutStylesToDocument(workingLayoutConfig);
    const tpl = getActiveTemplate();
    if (tpl) {
      tpl.layoutConfig = Object.assign({}, workingLayoutConfig);
      saveTemplates(false);
    }
    if (!isManualLayoutActive) renderPreview(false, true);
  });

  document.getElementById('saveLayoutConfigBtn').addEventListener('click', async () => {
    const tpl = getActiveTemplate();
    if (!tpl) return;
    readLayoutPanelInputs();
    tpl.layoutConfig = Object.assign({}, workingLayoutConfig);
    if (isManualLayoutActive) {
      captureCustomLineStylesFromDom(tpl);
    }
    saveTemplates(false);
    if (getActiveAppsScriptUrl()) {
      await pushStateToCloud(true);
    } else {
      alert(`บันทึกค่าระยะช่องว่าง เว้นวรรค และย่อหน้าของแบบฟอร์ม "${tpl.shortName || tpl.name}" ลงในเครื่องเรียบร้อยแล้ว`);
    }
  });

  // ==========================================
  // ตารางป๊อปอัพ Excel
  // ==========================================
  document.getElementById('openExcelModalBtn').addEventListener('click', () => openExcelModal());
  document.getElementById('peoplePreviewBox').addEventListener('click', () => openExcelModal());

  document.getElementById('excelFileInput').addEventListener('change', (e) => {
    handleExcelFileUpload(e.target.files[0], false);
    e.target.value = '';
  });
  document.getElementById('modalExcelFileInput').addEventListener('change', (e) => {
    handleExcelFileUpload(e.target.files[0], true);
    e.target.value = '';
  });

  document.getElementById('downloadExcelTplBtn').addEventListener('click', downloadExcelTemplate);
  document.getElementById('modalDownloadTplBtn').addEventListener('click', downloadExcelTemplate);
  document.getElementById('exportCurrentExcelBtn').addEventListener('click', () => exportTableToExcel(peopleList));
  document.getElementById('modalExportExcelBtn').addEventListener('click', () => exportTableToExcel(draftPeopleList));

  document.getElementById('modalAddRowBtn').addEventListener('click', () => {
    draftPeopleList.push(createEmptyRow());
    setExcelUnsavedState(true);
    renderPopupExcelTable(draftPeopleList.length - 1);
  });

  document.getElementById('modalClearRowsBtn').addEventListener('click', () => {
    if (!confirm('ล้างข้อมูลในตารางทั้งหมดใช่หรือไม่?')) return;
    draftPeopleList = [createEmptyRow()];
    setExcelUnsavedState(true);
    renderPopupExcelTable();
  });

  document.getElementById('saveExcelModalBtn').addEventListener('click', saveAndCloseExcelModal);
  document.getElementById('closeExcelModalBtn').addEventListener('click', attemptCancelExcelModal);
  document.getElementById('cancelExcelModalBtn').addEventListener('click', attemptCancelExcelModal);

  document.getElementById('excelModal').addEventListener('click', (e) => {
    if (e.target.id === 'excelModal') {
      const dlg = document.getElementById('excelModalDialog');
      dlg.classList.add('ring-4', 'ring-amber-400/70');
      setTimeout(() => dlg.classList.remove('ring-4', 'ring-amber-400/70'), 350);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && excelModalOpen) {
      e.preventDefault();
    }
  });

  document.getElementById('modalPasteBtn').addEventListener('click', openPasteModal);
  document.getElementById('closePasteModalBtn').addEventListener('click', closePasteModal);
  document.getElementById('cancelPasteBtn').addEventListener('click', closePasteModal);
  document.getElementById('confirmPasteBtn').addEventListener('click', confirmPasteData);

  // ==========================================
  // โหมดพิมพ์ & เนื้อหาด้านซ้าย
  // ==========================================
  document.querySelectorAll('input[name="printMode"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      printMode = e.target.value;
      onSidebarFieldInputChanged();
    });
  });

  document.getElementById('includeAttachmentChk').addEventListener('change', (e) => {
    includeAttachment = e.target.checked;
    onSidebarFieldInputChanged();
  });

  document.getElementById('includeCopyStampChk').addEventListener('change', (e) => {
    includeCopyStamp = e.target.checked;
    onSidebarFieldInputChanged();
  });

  document.getElementById('autoBodySyncChk').addEventListener('change', (e) => {
    autoBodySync = e.target.checked;
    if (autoBodySync) {
      customBodyText = buildAutoBodyText(getActiveTemplate(), fieldValues, peopleList[0]);
      document.getElementById('customBodyTextarea').value = customBodyText;
      onSidebarFieldInputChanged();
    }
  });

  document.getElementById('refreshBodyBtn').addEventListener('click', () => {
    autoBodySync = true;
    document.getElementById('autoBodySyncChk').checked = true;
    customBodyText = buildAutoBodyText(getActiveTemplate(), fieldValues, peopleList[0]);
    document.getElementById('customBodyTextarea').value = customBodyText;
    renderPreview(true, true);
  });

  document.getElementById('customBodyTextarea').addEventListener('input', (e) => {
    autoBodySync = false;
    document.getElementById('autoBodySyncChk').checked = false;
    customBodyText = e.target.value;
    onSidebarFieldInputChanged();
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
        saveTemplates(true);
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
    if (!confirm('ต้องการรีเซ็ตกลับไปใช้แบบฟอร์มเริ่มต้นใช่หรือไม่?')) return;
    templates = JSON.parse(JSON.stringify(DEFAULT_TEMPLATES)).map(ensureTemplateDefaults);
    saveTemplates(true);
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
    saveTemplates(true);
    renderTemplateDropdown();
    renderManageList();
    selectTemplate(newTpl.id);
    document.getElementById('newTplName').value = '';
    document.getElementById('newTplSubject').value = '';
    document.getElementById('newTplBody').value = '';
  });

  // ==========================================
  // ระบบล็อกอินและออกแบบหน้าเว็บของแอดมิน
  // ==========================================
  const loginModal = document.getElementById('adminLoginModal');
  const closeLoginModal = () => {
    loginModal.classList.add('hidden');
    loginModal.classList.remove('flex');
    document.getElementById('adminPasswordInput').value = '';
  };

  document.getElementById('adminToggleBtn').addEventListener('click', () => {
    if (isAdminMode) {
      isAdminMode = false;
      updateAdminModeUI();
      return;
    }
    loginModal.classList.remove('hidden');
    loginModal.classList.add('flex');
    document.getElementById('adminPasswordInput').focus();
  });

  document.getElementById('closeAdminLoginBtn').addEventListener('click', closeLoginModal);
  document.getElementById('cancelAdminLoginBtn').addEventListener('click', closeLoginModal);

  const attemptAdminLogin = () => {
    const pwd = document.getElementById('adminPasswordInput').value;
    const expected = siteConfig.adminPassword || 'admin1234';
    if (pwd === expected) {
      isAdminMode = true;
      closeLoginModal();
      updateAdminModeUI();
    } else {
      alert('รหัสผ่านแอดมินไม่ถูกต้อง');
    }
  };
  document.getElementById('confirmAdminLoginBtn').addEventListener('click', attemptAdminLogin);
  document.getElementById('adminPasswordInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') attemptAdminLogin();
  });

  document.getElementById('openAdminDesignerBtn').addEventListener('click', openAdminDesignerModal);
  document.getElementById('quickAddButtonBtn').addEventListener('click', openAdminDesignerModal);
  document.getElementById('closeAdminDesignerBtn').addEventListener('click', closeAdminDesignerModal);

  document.getElementById('btnActionTypeInput').addEventListener('change', syncTargetSelectVisibility);

  document.getElementById('resetBtnFormBtn').addEventListener('click', () => {
    document.getElementById('editBtnId').value = '';
    document.getElementById('btnLabelInput').value = '';
    document.getElementById('btnTargetInput').value = '';
  });

  document.getElementById('saveButtonConfigBtn').addEventListener('click', () => {
    const editId = document.getElementById('editBtnId').value;
    const label = document.getElementById('btnLabelInput').value.trim();
    const actionType = document.getElementById('btnActionTypeInput').value;
    const color = document.getElementById('btnColorInput').value;
    let targetValue = '';
    if (actionType === 'select_template') {
      targetValue = document.getElementById('btnTargetTplSelect').value;
    } else if (actionType === 'open_url') {
      targetValue = document.getElementById('btnTargetInput').value.trim();
    }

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
      siteConfig.buttons.push({
        id: `btn_${Date.now()}`,
        label,
        actionType,
        targetValue,
        color,
        visible: true
      });
    }

    saveSiteConfig(true);
    renderAdminDesignerData();
    document.getElementById('editBtnId').value = '';
    document.getElementById('btnLabelInput').value = '';
    document.getElementById('btnTargetInput').value = '';
  });

  document.getElementById('saveSiteAppearanceBtn').addEventListener('click', () => {
    siteConfig.siteTitle = document.getElementById('cfgSiteTitle').value.trim() || DEFAULT_SITE_CONFIG.siteTitle;
    siteConfig.siteSubtitle = document.getElementById('cfgSiteSubtitle').value.trim();
    siteConfig.bannerText = document.getElementById('cfgSiteBanner').value.trim();
    const newPwd = document.getElementById('cfgAdminPassword').value.trim();
    if (newPwd) siteConfig.adminPassword = newPwd;
    saveSiteConfig(true);
    alert('บันทึกการตั้งค่าหน้าเว็บแล้ว');
  });

  document.getElementById('addCustomColBtn').addEventListener('click', () => {
    const tpl = getActiveTemplate();
    if (!tpl) return;
    const rawKey = document.getElementById('newColKeyInput').value.trim();
    const label = document.getElementById('newColLabelInput').value.trim();
    if (!rawKey || !label) {
      alert('กรุณากรอกทั้งรหัสตัวแปร (key) และชื่อหัวคอลัมน์');
      return;
    }
    const key = rawKey.replace(/\s+/g, '_');
    if (!Array.isArray(tpl.tableColumns)) tpl.tableColumns = [];
    if (tpl.tableColumns.some((c) => c.key === key)) {
      alert('มีรหัสตัวแปรนี้อยู่แล้ว');
      return;
    }
    tpl.tableColumns.push({ key, label });
    saveTemplates(true);
    renderPeopleSummaryBox();
    if (excelModalOpen) renderPopupExcelTable();
    renderAdminColumnsSection();
    document.getElementById('newColKeyInput').value = '';
    document.getElementById('newColLabelInput').value = '';
  });

  document.getElementById('saveAppsScriptUrlBtn').addEventListener('click', async () => {
    const raw = document.getElementById('appsScriptUrlInput').value.trim();
    if (!raw) {
      localStorage.removeItem(STORAGE_KEY_APPS_SCRIPT_URL);
      updateSyncBadge('offline');
      alert('ล้างลิงก์ Google Apps Script ในเครื่องนี้แล้ว');
      return;
    }
    if (!raw.startsWith('http')) {
      alert('กรุณากรอก Web App URL ให้ถูกต้อง (ขึ้นต้นด้วย https://script.google.com/...)');
      return;
    }
    localStorage.setItem(STORAGE_KEY_APPS_SCRIPT_URL, raw);
    await pullStateFromCloud(true);
  });

  document.getElementById('pullCloudNowBtn').addEventListener('click', () => pullStateFromCloud(true));
  document.getElementById('pushCloudNowBtn').addEventListener('click', async () => {
    if (!getActiveAppsScriptUrl()) {
      alert('กรุณาวางลิงก์ Web App URL ของ Google Apps Script ก่อน');
      return;
    }
    await pushStateToCloud(true);
  });
});
