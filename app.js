// ==========================================
// ระบบสร้างเอกสารราชการอัจฉริยะ (สกร.)
// - ตั้งจำนวนซองต่อหน้าได้เอง (1, 2, 3, 4... ซอง/หน้า) + ตั้งแนวกระดาษ (แนวตั้ง/แนวนอน)
// - พร้อมปริ้น "ซองสีขาวจดหมายราชการ" (235×108 มม. · 1 ซอง/หน้า ไม่มีกรอบ)
// - แยกหมวดหมู่ "งาน" + ปลดล็อคจัดอิสระทั้งหน้า + ปุ่มจิ้มวางตัวแปร {{...}} ตรงไหนบนกระดาษก็ได้
// - ปุ่มบันทึกฟอร์มเดียว (💾 บันทึกฟอร์ม) + ปุ่มนำเข้าข้อมูลลงฟอร์ม (📥) โดยฟอร์มที่ล็อคไว้ไม่ขยับ
// - ซิงค์กับ Google Sheets (Apps Script) อัตโนมัติทุกเครื่อง
// ==========================================

const STORAGE_KEY_TEMPLATES = 'sarabun_krumint_templates_v3';
const STORAGE_KEY_SITE = 'sarabun_krumint_site_config_v3';
const STORAGE_KEY_PEOPLE = 'sarabun_krumint_people_v1';
const STORAGE_KEY_SAVED_PAGES = 'sarabun_krumint_saved_pages_v1';
const STORAGE_KEY_APPS_SCRIPT_URL = 'sarabun_krumint_apps_script_url_v1';
const STORAGE_KEY_EXCEL_HEADERS = 'sarabun_krumint_excel_headers_v1';
const GARUDA_SRC = './garuda.png';

const DEFAULT_APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwYyDF0mzJbW_X2S02RhQcLuGkG8b-Bar727bA2vltM5QlsYhcHpbrCn7zk_q1auh12/exec';

const DEFAULT_WORK_GROUPS = [
  {
    id: 'work-qualification',
    name: 'งานคุณวุฒิ',
    description: 'งานการเรียนรู้เพื่อคุณวุฒิตามระดับ (ตรวจสอบวุฒิ, บันทึกข้อความ, จ่าหน้าซองจดหมาย)',
    icon: '🎓'
  }
];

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
  envelopeMarginTopCm: 0.8,
  envelopeMarginSideCm: 1.2,
  indentMm: 25,
  paragraphGapPt: 6,
  agencyTopCm: 2.25,
  dateLeftPct: 42,
  labelGapPx: 12,
  signLeftPct: 22,
  signGapPt: 38,
  footerTopPt: 20,
  closingLetterSpacingPx: -0.35,
  closingNoWrap: true,
  paperSize: 'A4',
  paperOrientation: '',
  customWidthMm: 235,
  customHeightMm: 108,
  envelopePerPage: 2,
  envelopeGridCols: 0,
  envelopeShowBorder: true
};

const PAPER_SIZE_PRESETS = {
  A4: { shortMm: 210, longMm: 297, label: 'A4' },
  ENV_9_TH: { shortMm: 108, longMm: 235, label: 'ซองขาวราชการ 9/125' },
  ENV_DL: { shortMm: 110, longMm: 220, label: 'ซองขาว เบอร์ 9/DL' },
  ENV_C5: { shortMm: 162, longMm: 229, label: 'ซองขาว C5' },
  ENV_C4: { shortMm: 229, longMm: 324, label: 'ซองเอกสาร C4' }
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
  { key: 'previousSchool', label: 'สถานศึกษาเดิม', minWidth: '200px' },
  { key: 'schoolAddress', label: 'ที่อยู่สถานศึกษา', minWidth: '250px' },
  { key: 'schoolPhone', label: 'เบอร์โทรสถานศึกษา', minWidth: '140px' },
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
    workGroupId: 'work-qualification',
    name: 'หนังสือภายนอก — ขอความอนุเคราะห์ตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษา + บัญชีรายชื่อ',
    shortName: 'หนังสือขอตรวจสอบวุฒิ + บัญชีรายชื่อ',
    category: 'external',
    orientation: 'portrait',
    isSystem: true,
    includeCopyStampDefault: false,
    includeAttachmentList: true,
    attachmentTitle: 'บัญชีรายชื่อนักศึกษาที่ขอตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษา',
    signOffPhrase: 'ขอแสดงความนับถือ',
    layoutConfig: Object.assign({}, DEFAULT_LAYOUT_CONFIG),
    customLineStyles: {},
    excelColumnMap: {},
    slotBindings: {},
    savedFormHtml: '',
    tableColumns: MASTER_COLUMNS.map((c) => ({ key: c.key, label: c.label })),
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
    workGroupId: 'work-qualification',
    name: 'บันทึกข้อความ — รายงาน / ส่งตัวนักศึกษา (อ้างอิงรายชื่อจากตาราง Excel)',
    shortName: 'บันทึกข้อความตามรายชื่อ',
    category: 'memo',
    orientation: 'portrait',
    isSystem: true,
    includeCopyStampDefault: false,
    includeAttachmentList: false,
    attachmentTitle: 'บัญชีรายชื่อแนบท้ายบันทึกข้อความ',
    signOffPhrase: '',
    layoutConfig: Object.assign({}, DEFAULT_LAYOUT_CONFIG),
    customLineStyles: {},
    excelColumnMap: {},
    slotBindings: {},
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
  },
  {
    id: 'envelope-outbound-verify',
    workGroupId: 'work-qualification',
    name: 'จ่าหน้าซองจดหมาย — ส่งออกตรวจสอบวุฒิ (ซองขาวราชการพร้อมปริ้น)',
    shortName: 'จ่าหน้าซองส่งออกตรวจสอบวุฒิ',
    category: 'envelope',
    envelopeMode: 'outbound',
    orientation: 'landscape',
    isSystem: true,
    includeCopyStampDefault: false,
    includeAttachmentList: false,
    layoutConfig: Object.assign({}, DEFAULT_LAYOUT_CONFIG, {
      fontSizePt: 15,
      lineHeight: 1.22,
      marginTopCm: 0.8,
      marginRightCm: 1.2,
      marginBottomCm: 0.8,
      marginLeftCm: 1.2,
      paperSize: 'ENV_9_TH',
      paperOrientation: 'landscape',
      envelopePerPage: 1,
      envelopeGridCols: 0,
      envelopeShowBorder: false
    }),
    customLineStyles: {},
    excelColumnMap: {},
    slotBindings: {},
    savedFormHtml: '',
    tableColumns: [
      { key: 'recipient', label: 'เรียนใคร' },
      { key: 'previousSchool', label: 'สถานศึกษาเดิม' },
      { key: 'schoolAddress', label: 'ที่อยู่สถานศึกษา' },
      { key: 'schoolPhone', label: 'เบอร์โทรสถานศึกษา' },
      { key: 'prefix', label: 'คำนำหน้า' },
      { key: 'firstName', label: 'ชื่อ' },
      { key: 'lastName', label: 'นามสกุล' },
      { key: 'studentCode', label: 'รหัส' },
      { key: 'note', label: 'หมายเหตุ' }
    ],
    attachmentColumns: DEFAULT_ATTACHMENT_COLUMNS.map((c) => Object.assign({}, c)),
    fields: [
      { key: 'senderName', label: 'ชื่อหน่วยงานผู้ส่ง (มุมซ้ายบน)', type: 'text', defaultValue: 'ศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง' },
      { key: 'senderAddress', label: 'ที่อยู่ผู้ส่ง (มุมซ้ายบน)', type: 'textarea', defaultValue: '40/4 หมู่ 7 ตำบลคลองสอง อำเภอคลองหลวง\nจังหวัดปทุมธานี 12120' },
      { key: 'permitBoxText', label: 'กรอบใบอนุญาตไปรษณีย์ (เว้นว่างได้ถ้าติดแสตมป์)', type: 'textarea', defaultValue: 'ชำระค่าบริการเป็นเงินเชื่อ\nใบอนุญาตเลขที่ 3/2544\nปณ.คลองหลวง' },
      { key: 'recipient', label: 'เรียน (ค่าเริ่มต้นเมื่อตารางว่าง)', type: 'text', defaultValue: 'ผู้อำนวยการวิทยาลัยเทคโนโลยีทักษิณาบริหารธุรกิจ' },
      { key: 'previousSchool', label: 'ชื่อสถานศึกษา (ค่าเริ่มต้น)', type: 'text', defaultValue: 'วิทยาลัยเทคโนโลยีทักษิณาบริหารธุรกิจ' },
      { key: 'schoolAddress', label: 'ที่อยู่สถานศึกษา (ค่าเริ่มต้น)', type: 'textarea', defaultValue: 'เลขที่ 850 ถนนรามอินทรา กม.12 แขวงคันนายาว\nเขตคันนายาว กรุงเทพฯ 10230' },
      { key: 'schoolPhone', label: 'เบอร์โทรสถานศึกษา (ค่าเริ่มต้น)', type: 'text', defaultValue: '02-517-3999' }
    ],
    bodyParagraphs: []
  },
  {
    id: 'envelope-return-verify',
    workGroupId: 'work-qualification',
    name: 'จ่าหน้าซองจดหมาย — ตอบกลับตรวจสอบวุฒิ (ซองขาวราชการพร้อมปริ้น)',
    shortName: 'จ่าหน้าซองตอบกลับตรวจสอบวุฒิ',
    category: 'envelope',
    envelopeMode: 'return',
    orientation: 'landscape',
    isSystem: true,
    includeCopyStampDefault: false,
    includeAttachmentList: false,
    layoutConfig: Object.assign({}, DEFAULT_LAYOUT_CONFIG, {
      fontSizePt: 15,
      lineHeight: 1.22,
      marginTopCm: 0.8,
      marginRightCm: 1.2,
      marginBottomCm: 0.8,
      marginLeftCm: 1.2,
      paperSize: 'ENV_9_TH',
      paperOrientation: 'landscape',
      envelopePerPage: 1,
      envelopeGridCols: 0,
      envelopeShowBorder: false
    }),
    customLineStyles: {},
    excelColumnMap: {},
    slotBindings: {},
    savedFormHtml: '',
    tableColumns: [
      { key: 'recipient', label: 'เรียนใคร' },
      { key: 'previousSchool', label: 'สถานศึกษาเดิม' },
      { key: 'schoolAddress', label: 'ที่อยู่สถานศึกษา' },
      { key: 'schoolPhone', label: 'เบอร์โทรสถานศึกษา' },
      { key: 'prefix', label: 'คำนำหน้า' },
      { key: 'firstName', label: 'ชื่อ' },
      { key: 'lastName', label: 'นามสกุล' },
      { key: 'studentCode', label: 'รหัส' },
      { key: 'note', label: 'หมายเหตุ' }
    ],
    attachmentColumns: DEFAULT_ATTACHMENT_COLUMNS.map((c) => Object.assign({}, c)),
    fields: [
      { key: 'previousSchool', label: 'ชื่อสถานศึกษาผู้ส่งกลับ (ค่าเริ่มต้น)', type: 'text', defaultValue: 'วิทยาลัยเทคโนโลยีทักษิณาบริหารธุรกิจ' },
      { key: 'schoolAddress', label: 'ที่อยู่สถานศึกษาผู้ส่งกลับ (ค่าเริ่มต้น)', type: 'textarea', defaultValue: 'เลขที่ 850 ถนนรามอินทรา กม.12 แขวงคันนายาว\nเขตคันนายาว กรุงเทพฯ 10230' },
      { key: 'schoolPhone', label: 'โทร. สถานศึกษาผู้ส่งกลับ (ไม่บังคับ)', type: 'text', defaultValue: '' },
      { key: 'permitBoxText', label: 'กรอบมุมขวาบน (เว้นว่างได้ถ้าติดแสตมป์)', type: 'textarea', defaultValue: 'ชำระค่าบริการเป็นเงินเชื่อ\nใบอนุญาตเลขที่ 3/2544\nปณ.คลองหลวง' },
      { key: 'returnRecipient', label: 'เรียน (ผู้รับซองตอบกลับ)', type: 'text', defaultValue: 'ผู้อำนวยการศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง' },
      { key: 'returnAgencyName', label: 'ชื่อหน่วยงานผู้รับตอบกลับ', type: 'text', defaultValue: 'ศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง (งานคุณวุฒิ)' },
      { key: 'returnAddress', label: 'ที่อยู่ผู้รับตอบกลับ', type: 'textarea', defaultValue: '40/4 หมู่ 7 ตำบลคลองสอง อำเภอคลองหลวง\nจังหวัดปทุมธานี 12120' },
      { key: 'returnPhone', label: 'เบอร์โทรหน่วยงานผู้รับตอบกลับ', type: 'text', defaultValue: '02-5240645' }
    ],
    bodyParagraphs: []
  }
];

const DEFAULT_SITE_CONFIG = {
  siteTitle: 'ระบบสร้างเอกสารราชการอัจฉริยะ',
  siteSubtitle: 'TH Sarabun New 16pt · จัดอิสระทั้งหน้า เสร็จแล้วกด "💾 บันทึกฟอร์ม" เพื่อล็อค',
  bannerText: '',
  adminPassword: 'admin1234',
  workGroups: JSON.parse(JSON.stringify(DEFAULT_WORK_GROUPS)),
  buttons: [
    { id: 'btn_verify_doc', label: '📄 หนังสือตรวจสอบวุฒิ', actionType: 'select_template', targetValue: 'external-verify-letter', color: 'blue', visible: true },
    { id: 'btn_memo_doc', label: '📝 บันทึกข้อความ', actionType: 'select_template', targetValue: 'memo-general-person', color: 'violet', visible: true },
    { id: 'btn_env_out', label: '✉️ ซองส่งออกวุฒิ', actionType: 'select_template', targetValue: 'envelope-outbound-verify', color: 'amber', visible: true },
    { id: 'btn_env_ret', label: '📩 ซองตอบกลับวุฒิ', actionType: 'select_template', targetValue: 'envelope-return-verify', color: 'slate', visible: true },
    { id: 'btn_open_excel', label: '📊 กรอกตารางรายชื่อ', actionType: 'open_excel', targetValue: '', color: 'emerald', visible: true }
  ]
};

let templates = [];
let siteConfig = JSON.parse(JSON.stringify(DEFAULT_SITE_CONFIG));
let activeWorkGroupId = 'work-qualification';
let activeTemplateId = 'external-verify-letter';
let fieldValues = {};
let workingLayoutConfig = Object.assign({}, DEFAULT_LAYOUT_CONFIG);
let lastExcelHeaders = [];

let peopleList = [
  {
    prefix: 'เด็กหญิง',
    firstName: 'ณัฐมน',
    lastName: 'ขันธสิทธิ์',
    recipient: 'ผู้อำนวยการวิทยาลัยเทคโนโลยีทักษิณาบริหารธุรกิจ',
    subject: 'ขอความอนุเคราะห์ตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษา',
    studentCode: '9318',
    qualification: 'ประถมศึกษา',
    graduationYear: '2567',
    previousSchool: 'วิทยาลัยเทคโนโลยีทักษิณาบริหารธุรกิจ',
    schoolAddress: 'เลขที่ 850 ถนนรามอินทรา กม.12 แขวงคันนายาว\nเขตคันนายาว กรุงเทพฯ 10230',
    schoolPhone: '02-517-3999',
    note: '',
    customData: {},
    rawRow: {}
  },
  {
    prefix: 'นาย',
    firstName: 'ตัวอย่าง',
    lastName: 'นักเรียนสอง',
    recipient: 'ผู้อำนวยการวิทยาลัยอาชีวศึกษาปทุมธานี',
    subject: 'ขอความอนุเคราะห์ตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษา',
    studentCode: '9319',
    qualification: 'มัธยมศึกษาตอนต้น',
    graduationYear: '2567',
    previousSchool: 'วิทยาลัยอาชีวศึกษาปทุมธานี',
    schoolAddress: 'ตำบลบางพูน อำเภอเมืองปทุมธานี\nจังหวัดปทุมธานี 12000',
    schoolPhone: '02-5670784',
    note: '',
    customData: {},
    rawRow: {}
  }
];

let draftPeopleList = [];
let excelModalOpen = false;
let excelHasUnsavedChanges = false;
let printMode = 'combined';
let includeAttachment = true;
let includeCopyStamp = false;
let dedupeSchoolsForEnvelope = true;
let autoBodySync = true;
let customBodyText = '';
let isAdminMode = false;
let isWordEditMode = true;
let isManualLayoutActive = false;
let isLayoutPanelOpen = false;
let currentZoomScale = 0.72;
let lastActiveBlockEl = null;
let lastActiveTableCellEl = null;
let printFrozenSnapshots = null;
let lastFocusedMapperInput = null;

function formatNowTime() {
  return new Date().toLocaleTimeString('th-TH', { hour12: false });
}

// ==========================================
// 1. การจัดการข้อมูล & Google Sheets Sync
// ==========================================

function getActiveAppsScriptUrl() {
  if (DEFAULT_APPS_SCRIPT_URL && DEFAULT_APPS_SCRIPT_URL.trim().startsWith('http')) {
    return DEFAULT_APPS_SCRIPT_URL.trim();
  }
  try {
    const saved = localStorage.getItem(STORAGE_KEY_APPS_SCRIPT_URL);
    if (saved && saved.trim().startsWith('http')) return saved.trim();
  } catch { /* ignore */ }
  return '';
}

function updateSyncBadge(state, customText) {
  const badge = document.getElementById('syncStatusBadge');
  const modalStatus = document.getElementById('cloudModalStatus');
  const refreshBtn = document.getElementById('syncRefreshBtn');
  const hasUrl = Boolean(getActiveAppsScriptUrl());
  if (refreshBtn) refreshBtn.classList.toggle('hidden', !hasUrl);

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
  if (badge) { badge.textContent = text; badge.className = cls; }
  if (modalStatus) {
    modalStatus.textContent = hasUrl ? (state === 'error' ? '🔴 เชื่อมต่อชีตมีปัญหา' : '🟢 เชื่อมต่อชีตแล้ว') : '🟡 ยังไม่ได้ใส่ Web App URL';
  }
}

function ensureSiteConfigDefaults(cfg) {
  const merged = Object.assign({}, DEFAULT_SITE_CONFIG, cfg || {});
  if (!Array.isArray(merged.workGroups) || merged.workGroups.length === 0) {
    merged.workGroups = JSON.parse(JSON.stringify(DEFAULT_WORK_GROUPS));
  }
  if (!merged.workGroups.some((w) => w.id === 'work-qualification')) {
    merged.workGroups.unshift(JSON.parse(JSON.stringify(DEFAULT_WORK_GROUPS[0])));
  }
  if (!Array.isArray(merged.buttons)) {
    merged.buttons = JSON.parse(JSON.stringify(DEFAULT_SITE_CONFIG.buttons));
  }
  return merged;
}

function mergeMissingSystemTemplates(list) {
  const out = list.map(ensureTemplateDefaults);
  DEFAULT_TEMPLATES.forEach((sysTpl) => {
    if (!out.some((t) => t.id === sysTpl.id)) {
      out.push(ensureTemplateDefaults(JSON.parse(JSON.stringify(sysTpl))));
    }
  });
  return out;
}

async function pullStateFromCloud(showNotice = false) {
  const url = getActiveAppsScriptUrl();
  if (!url) { updateSyncBadge('offline'); return false; }
  updateSyncBadge('syncing', '⏳ กำลังดึงข้อมูลจากชีต...');
  try {
    const sep = url.includes('?') ? '&' : '?';
    const res = await fetch(`${url}${sep}t=${Date.now()}`, { method: 'GET', cache: 'no-store' });
    const data = await res.json();
    if (!data || !data.ok) throw new Error((data && data.error) || 'รูปแบบข้อมูลตอบกลับไม่ถูกต้อง');

    if (!data.siteConfig && !data.templates) {
      await pushStateToCloud(false);
      updateSyncBadge('connected', '🟢 เชื่อมต่อ Google Sheets แล้ว');
      if (showNotice) alert('เชื่อมต่อสำเร็จ! อัปโหลดข้อมูลตั้งต้นขึ้น Google Sheets เรียบร้อยแล้ว');
      return true;
    }
    if (data.siteConfig && typeof data.siteConfig === 'object') {
      siteConfig = ensureSiteConfigDefaults(data.siteConfig);
      localStorage.setItem(STORAGE_KEY_SITE, JSON.stringify(siteConfig));
      applySiteConfigToUI();
    }
    if (Array.isArray(data.templates) && data.templates.length > 0) {
      templates = mergeMissingSystemTemplates(data.templates);
      localStorage.setItem(STORAGE_KEY_TEMPLATES, JSON.stringify(templates));
      renderWorkGroupDropdowns();
      const activeTpl = templates.find((t) => t.id === activeTemplateId) || templates[0];
      activeWorkGroupId = activeTpl.workGroupId || siteConfig.workGroups[0].id;
      renderTemplateDropdown();
      selectTemplate(activeTpl.id);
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
      body: JSON.stringify({ siteConfig, templates })
    });
    const data = await res.json();
    if (!data || !data.ok) throw new Error((data && data.error) || 'บันทึกไม่สำเร็จ');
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
  if (!tpl.workGroupId) tpl.workGroupId = 'work-qualification';
  if (!tpl.orientation) tpl.orientation = tpl.category === 'envelope' ? 'landscape' : 'portrait';
  if (!Array.isArray(tpl.tableColumns) || tpl.tableColumns.length === 0) {
    tpl.tableColumns = MASTER_COLUMNS.map((c) => ({ key: c.key, label: c.label }));
  }
  if (!Array.isArray(tpl.attachmentColumns) || tpl.attachmentColumns.length === 0) {
    tpl.attachmentColumns = DEFAULT_ATTACHMENT_COLUMNS.map((c) => Object.assign({}, c));
  }
  tpl.layoutConfig = Object.assign({}, DEFAULT_LAYOUT_CONFIG, tpl.layoutConfig || {});
  if (!tpl.customLineStyles || typeof tpl.customLineStyles !== 'object') tpl.customLineStyles = {};
  if (!tpl.excelColumnMap || typeof tpl.excelColumnMap !== 'object') tpl.excelColumnMap = {};
  if (!tpl.slotBindings || typeof tpl.slotBindings !== 'object') tpl.slotBindings = {};
  if (typeof tpl.savedFormHtml !== 'string') tpl.savedFormHtml = '';
  return tpl;
}

function getTemplateLayoutConfig(tpl) {
  return Object.assign({}, DEFAULT_LAYOUT_CONFIG, (tpl && tpl.layoutConfig) || {});
}

function getAttachmentColumns(tpl) {
  return (tpl && Array.isArray(tpl.attachmentColumns) && tpl.attachmentColumns.length > 0)
    ? tpl.attachmentColumns
    : DEFAULT_ATTACHMENT_COLUMNS;
}

function loadLocalState() {
  try {
    const rawSite = localStorage.getItem(STORAGE_KEY_SITE);
    if (rawSite) siteConfig = ensureSiteConfigDefaults(JSON.parse(rawSite));
  } catch { /* ignore */ }
  siteConfig = ensureSiteConfigDefaults(siteConfig);

  try {
    const rawTpl = localStorage.getItem(STORAGE_KEY_TEMPLATES);
    if (rawTpl) {
      const parsed = JSON.parse(rawTpl);
      if (Array.isArray(parsed) && parsed.length > 0) templates = mergeMissingSystemTemplates(parsed);
    }
  } catch { /* ignore */ }
  if (templates.length === 0) {
    templates = JSON.parse(JSON.stringify(DEFAULT_TEMPLATES)).map(ensureTemplateDefaults);
    localStorage.setItem(STORAGE_KEY_TEMPLATES, JSON.stringify(templates));
  }

  try {
    const rawPeople = localStorage.getItem(STORAGE_KEY_PEOPLE);
    if (rawPeople) {
      const parsedPeople = JSON.parse(rawPeople);
      if (Array.isArray(parsedPeople) && parsedPeople.length > 0) peopleList = parsedPeople;
    }
  } catch { /* ignore */ }

  try {
    const rawHdrs = localStorage.getItem(STORAGE_KEY_EXCEL_HEADERS);
    if (rawHdrs) {
      const parsedHdrs = JSON.parse(rawHdrs);
      if (Array.isArray(parsedHdrs)) lastExcelHeaders = parsedHdrs;
    }
  } catch { /* ignore */ }
}

function savePeopleLocal() {
  try { localStorage.setItem(STORAGE_KEY_PEOPLE, JSON.stringify(peopleList)); } catch { /* ignore */ }
}

function saveExcelHeadersLocal() {
  try { localStorage.setItem(STORAGE_KEY_EXCEL_HEADERS, JSON.stringify(lastExcelHeaders)); } catch { /* ignore */ }
}

function saveTemplates(syncCloud = true) {
  try { localStorage.setItem(STORAGE_KEY_TEMPLATES, JSON.stringify(templates)); } catch { /* ignore */ }
  if (syncCloud) pushStateToCloud(false);
}

function saveSiteConfig(syncCloud = true) {
  try { localStorage.setItem(STORAGE_KEY_SITE, JSON.stringify(siteConfig)); } catch { /* ignore */ }
  applySiteConfigToUI();
  renderWorkGroupDropdowns();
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
    if (f.key in fieldValues) f.defaultValue = fieldValues[f.key];
  });
  if (!autoBodySync && customBodyText.trim()) {
    tpl.bodyParagraphs = customBodyText.split(/\n\s*\n+/).map((p) => p.trim()).filter(Boolean);
  }
  tpl.includeAttachmentList = includeAttachment;
  tpl.includeCopyStampDefault = includeCopyStamp;
  readLayoutPanelInputs();
  tpl.layoutConfig = Object.assign({}, workingLayoutConfig);
  tpl.orientation = getEffectivePageGeometry(tpl, workingLayoutConfig).orientation;
  captureCustomLineStylesFromDom(tpl);

  const pages = Array.from(document.querySelectorAll('#a4PreviewRoot .a4-page'));
  const cleanContainer = document.createElement('div');
  if (pages.length > 0) {
    let maxPages = pages.length;
    if (tpl.category === 'envelope') maxPages = 1;
    else if (printMode === 'individual') maxPages = includeAttachment ? 2 : 1;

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
  try { localStorage.setItem(STORAGE_KEY_SAVED_PAGES, JSON.stringify(map)); } catch { /* ignore */ }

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
// 1.6 นำเข้าข้อมูลลงฟอร์ม + รองรับตัวแปรชิป + ซองจดหมาย (ตั้งหน้าละกี่ซองก็ได้)
// ==========================================

function applyBoundChipsInElement(containerEl, eff, person, tpl) {
  if (!containerEl) return;
  containerEl.querySelectorAll('[data-bind-tpl]').forEach((chip) => {
    const rawTpl = chip.getAttribute('data-bind-tpl');
    if (!rawTpl) return;
    const val = resolveTokens(rawTpl, eff, person, tpl);
    chip.innerHTML = val ? escapeHtml(val) : '';
  });
}

function getEnvelopeSchoolsList() {
  const baseRows = peopleList.length > 0 ? peopleList : [createEmptyRow()];
  if (!dedupeSchoolsForEnvelope) return baseRows;

  const map = new Map();
  baseRows.forEach((p, idx) => {
    const keyRaw = (p.previousSchool || p.recipient || p.schoolAddress || `row_${idx}`).trim().replace(/\s+/g, ' ');
    const key = keyRaw || `row_${idx}`;
    if (!map.has(key)) {
      map.set(key, Object.assign({}, p));
    } else {
      const existing = map.get(key);
      if (!existing.recipient && p.recipient) existing.recipient = p.recipient;
      if (!existing.previousSchool && p.previousSchool) existing.previousSchool = p.previousSchool;
      if (!existing.schoolAddress && p.schoolAddress) existing.schoolAddress = p.schoolAddress;
      if (!existing.schoolPhone && p.schoolPhone) existing.schoolPhone = p.schoolPhone;
      if (p.rawRow && existing.rawRow) {
        Object.keys(p.rawRow).forEach((k) => {
          if (!existing.rawRow[k] && p.rawRow[k]) existing.rawRow[k] = p.rawRow[k];
        });
      }
    }
  });
  return Array.from(map.values());
}

function getEnvelopeSlotDefaults(tpl) {
  if (tpl && tpl.envelopeMode === 'return') {
    return {
      senderName: '{{previousSchool}}',
      senderAddress: '{{schoolAddress}}',
      senderPhone: '{{schoolPhone}}',
      permitBoxText: '{{permitBoxText}}',
      recTitle: '{{returnRecipient}}',
      recSchool: '{{returnAgencyName}}',
      recAddress: '{{returnAddress}}',
      recPhone: '{{returnPhone}}'
    };
  }
  return {
    senderName: '{{senderName}}',
    senderAddress: '{{senderAddress}}',
    permitBoxText: '{{permitBoxText}}',
    recTitle: '{{recipient}}',
    recSchool: '{{previousSchool}}',
    recAddress: '{{schoolAddress}}',
    recPhone: '{{schoolPhone}}'
  };
}

function resolveEnvelopeSlotValues(tpl, vals, schoolRow) {
  const eff = getEffectiveValuesForPerson(vals, schoolRow);
  const defs = getEnvelopeSlotDefaults(tpl);
  const sb = (tpl && tpl.slotBindings) || {};

  const evalSlot = (role) => {
    const formula = (sb[role] !== undefined && sb[role] !== null) ? String(sb[role]) : (defs[role] || '');
    return resolveTokens(formula, eff, schoolRow, tpl).trim();
  };

  let sName = evalSlot('senderName');
  let sAddr = evalSlot('senderAddress');
  if (tpl.envelopeMode === 'return' && (!sb.senderAddress)) {
    const sPhone = resolveTokens(defs.senderPhone || '', eff, schoolRow, tpl).trim();
    sAddr = [sAddr, sPhone ? `โทร. ${sPhone}` : ''].filter(Boolean).join('\n');
  }

  let rTitle = evalSlot('recTitle');
  let rSchool = evalSlot('recSchool');

  if (!sb.recTitle && !rTitle && rSchool) {
    rTitle = rSchool.startsWith('ผู้อำนวยการ') ? rSchool : `ผู้อำนวยการ${rSchool}`;
    if (!sb.recSchool) rSchool = '';
  }
  if (!sb.recSchool && rTitle && rSchool && rTitle.includes(rSchool)) {
    rSchool = '';
  }

  return {
    eff,
    sName,
    sAddr,
    permitText: evalSlot('permitBoxText'),
    rTitle,
    rSchool,
    rAddr: evalSlot('recAddress'),
    rPhone: evalSlot('recPhone')
  };
}

function populateEnvelopeBoxFromData(boxEl, tpl, vals, schoolRow) {
  if (!boxEl || !tpl) return;
  const data = resolveEnvelopeSlotValues(tpl, vals, schoolRow);

  const setRoleHtml = (role, textVal) => {
    const els = Array.from(boxEl.querySelectorAll(`[data-env-role="${role}"]`));
    if (els.length === 0) return;
    for (let i = 1; i < els.length; i++) els[i].remove();
    const el = els[0];
    if (el.querySelector('[data-bind-tpl]')) {
      applyBoundChipsInElement(el, data.eff, schoolRow, tpl);
      return;
    }
    el.innerHTML = textVal ? escapeHtml(textVal) : '&nbsp;';
    if (role === 'permitBoxText') {
      const boxTd = el.closest('td');
      if (boxTd) boxTd.style.visibility = textVal ? 'visible' : 'hidden';
    }
    if (!textVal && (role === 'recPhone' || role === 'senderPhone' || role === 'recSchool')) {
      el.style.display = 'none';
    } else {
      el.style.display = '';
    }
  };

  setRoleHtml('senderName', data.sName);
  setRoleHtml('senderAddress', data.sAddr);
  setRoleHtml('permitBoxText', data.permitText);
  setRoleHtml('recTitle', data.rTitle);
  setRoleHtml('recSchool', data.rSchool);
  setRoleHtml('recAddress', data.rAddr);
  setRoleHtml('recPhone', data.rPhone);

  applyBoundChipsInElement(boxEl, data.eff, schoolRow, tpl);
}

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
  if (slotEl.querySelector('[data-bind-tpl]')) return;
  const curHtml = slotEl.innerHTML;
  const m = curHtml.match(new RegExp(`^((?:<[^>]+>)*${labelWord}(?:<[^>]+>|&nbsp;|\\s)*)`));
  const prefixHtml = m ? m[1] : `${labelWord}&nbsp;&nbsp;&nbsp;`;
  slotEl.innerHTML = `${prefixHtml}${escapeHtml(newValue)}`;
}

function applyExcelPersonToPage1PreservingLayout(pageEl, tpl, vals, person) {
  if (!pageEl || !tpl || !person) return;
  const eff = getEffectiveValuesForPerson(vals, person);
  const sb = tpl.slotBindings || {};

  applyBoundChipsInElement(pageEl, eff, person, tpl);

  if (sb.subject) {
    const sVal = resolveTokens(sb.subject, eff, person, tpl);
    const subjSlot = pageEl.querySelector('[data-slot="subject_0"]');
    if (subjSlot && !subjSlot.querySelector('[data-bind-tpl]')) updatePrefixedSlotPreserveSpacing(subjSlot, 'เรื่อง', sVal);
  } else if (person.subject && person.subject.trim()) {
    const subjectVal = resolveTokens(person.subject.trim(), eff, person, tpl);
    const subjSlot = pageEl.querySelector('[data-slot="subject_0"]');
    if (subjSlot) updatePrefixedSlotPreserveSpacing(subjSlot, 'เรื่อง', subjectVal);
    else {
      const subjReg = pageEl.querySelector('[data-doc-region="subject"]');
      if (subjReg) subjReg.innerHTML = tpl.category === 'memo' ? `<b>เรื่อง</b>&nbsp;&nbsp;${escapeHtml(subjectVal)}` : escapeHtml(subjectVal);
    }
  }

  if (sb.recipient) {
    const rVal = resolveTokens(sb.recipient, eff, person, tpl);
    const recSlot = pageEl.querySelector('[data-slot="recipient_0"]');
    if (recSlot && !recSlot.querySelector('[data-bind-tpl]')) updatePrefixedSlotPreserveSpacing(recSlot, 'เรียน', rVal);
  } else if (person.recipient && person.recipient.trim()) {
    const recVal = resolveTokens(person.recipient.trim(), eff, person, tpl);
    const recSlot = pageEl.querySelector('[data-slot="recipient_0"]');
    if (recSlot) updatePrefixedSlotPreserveSpacing(recSlot, 'เรียน', recVal);
    else {
      const recReg = pageEl.querySelector('[data-doc-region="recipient"]');
      if (recReg) recReg.innerHTML = tpl.category === 'memo' ? `<b>เรียน</b>&nbsp;&nbsp;${escapeHtml(recVal)}` : escapeHtml(recVal);
    }
  }

  const personTokenRegex = /\{\{([^}]+)\}\}/;
  const sourceParagraphs = !autoBodySync && customBodyText && customBodyText.trim().length > 0
    ? customBodyText.split(/\n\s*\n+/)
    : (tpl.bodyParagraphs || []);

  const bodyReg = pageEl.querySelector('[data-doc-region="body"]');
  if (bodyReg) {
    const existingPs = Array.from(bodyReg.children);
    sourceParagraphs.forEach((rawP, i) => {
      if (existingPs[i] && !existingPs[i].querySelector('[data-bind-tpl]') && personTokenRegex.test(rawP)) {
        const hasPersonOnly = /\{\{(คำนำหน้า|ชื่อ|นามสกุล|ชื่อ-นามสกุล|ชื่อนามสกุล|รหัส|รหัสประจำตัว|วุฒิ|วุฒิการศึกษา|ปีจบ|ปีที่จบ|สถานศึกษาเดิม|โรงเรียน|ที่อยู่สถานศึกษา|เบอร์โทรสถานศึกษา|หมายเหตุ|เรียนใคร|เรื่อง)\}\}/.test(rawP);
        if (hasPersonOnly) {
          existingPs[i].innerHTML = escapeHtml(resolveTokens(rawP, eff, person, tpl));
          if (existingPs[i].dataset.justifyMode) {
            applyThaiJustifyToBlock(existingPs[i], existingPs[i].dataset.justifyMode === 'full');
          }
        }
      }
    });
  } else {
    let bIdx = 0;
    sourceParagraphs.forEach((rawP) => {
      const hasPersonOnly = /\{\{(คำนำหน้า|ชื่อ|นามสกุล|ชื่อ-นามสกุล|ชื่อนามสกุล|รหัส|รหัสประจำตัว|วุฒิ|วุฒิการศึกษา|ปีจบ|ปีที่จบ|สถานศึกษาเดิม|โรงเรียน|ที่อยู่สถานศึกษา|เบอร์โทรสถานศึกษา|หมายเหตุ|เรียนใคร|เรื่อง)\}\}/.test(rawP);
      const rawLines = rawP.split('\n');
      rawLines.forEach((rawLn) => {
        const slotEl = pageEl.querySelector(`[data-slot="body_${bIdx}"]`);
        if (slotEl && hasPersonOnly && !slotEl.querySelector('[data-bind-tpl]')) {
          const jMode = slotEl.dataset.justifyMode;
          slotEl.innerHTML = escapeHtml(resolveTokens(rawLn, eff, person, tpl));
          if (jMode) applyThaiJustifyToBlock(slotEl, jMode === 'full');
        }
        bIdx++;
      });
    });
  }
}

function updatePage1DataFromSidebar(pageEl, tpl, vals, person) {
  if (!pageEl || !tpl) return;
  if (tpl.category === 'envelope') {
    const boxes = pageEl.querySelectorAll('.envelope-box:not(.envelope-box-empty)');
    const schools = getEnvelopeSchoolsList();
    const envGrid = getEnvelopeGridMetrics(workingLayoutConfig);
    const pageIdx = parseInt(pageEl.getAttribute('data-page-idx') || '0', 10);
    boxes.forEach((b, slotIdx) => {
      const schoolRow = schools[pageIdx * envGrid.perPage + slotIdx];
      if (schoolRow) populateEnvelopeBoxFromData(b, tpl, vals, schoolRow);
    });
    return;
  }

  const eff = getEffectiveValuesForPerson(vals, person);
  const setSlotHtmlKeepStyle = (slotName, newHtml) => {
    const el = pageEl.querySelector(`[data-slot="${slotName}"]`);
    if (el && !el.querySelector('[data-bind-tpl]')) el.innerHTML = newHtml;
  };

  const docNum = resolveTokens(eff.docNumber || '', eff, person, tpl);
  const docNumEl = pageEl.querySelector('[data-slot="docNum_0"], [data-doc-region="docNumber"]');
  if (docNumEl) updatePrefixedSlotPreserveSpacing(docNumEl, 'ที่', docNum);

  const docDate = resolveTokens(eff.docDate || '', eff, person, tpl);
  const docDateEl = pageEl.querySelector('[data-slot="docDate_0"], [data-doc-region="docDate"]');
  if (docDateEl && !docDateEl.querySelector('[data-bind-tpl]')) {
    if (tpl.category === 'memo') updatePrefixedSlotPreserveSpacing(docDateEl, 'วันที่', docDate);
    else docDateEl.innerHTML = escapeHtml(docDate);
  }

  const subject = resolveTokens(eff.subject || '', eff, person, tpl);
  const subjSlot = pageEl.querySelector('[data-slot="subject_0"]');
  if (subjSlot) updatePrefixedSlotPreserveSpacing(subjSlot, 'เรื่อง', subject);
  else {
    const subjReg = pageEl.querySelector('[data-doc-region="subject"]');
    if (subjReg) subjReg.innerHTML = tpl.category === 'memo' ? `<b>เรื่อง</b>&nbsp;&nbsp;${escapeHtml(subject)}` : escapeHtml(subject);
  }

  const recipient = resolveTokens(eff.recipient || '', eff, person, tpl);
  const recSlot = pageEl.querySelector('[data-slot="recipient_0"]');
  if (recSlot) updatePrefixedSlotPreserveSpacing(recSlot, 'เรียน', recipient);
  else {
    const recReg = pageEl.querySelector('[data-doc-region="recipient"]');
    if (recReg) recReg.innerHTML = tpl.category === 'memo' ? `<b>เรียน</b>&nbsp;&nbsp;${escapeHtml(recipient)}` : escapeHtml(recipient);
  }

  const paragraphs = getEffectiveParagraphs(tpl, eff, person);
  const bodyReg = pageEl.querySelector('[data-doc-region="body"]');
  if (bodyReg) {
    const existingPs = Array.from(bodyReg.children);
    paragraphs.forEach((pText, i) => {
      if (existingPs[i] && !existingPs[i].querySelector('[data-bind-tpl]')) {
        existingPs[i].innerHTML = escapeHtml(pText);
        if (existingPs[i].dataset.justifyMode) applyThaiJustifyToBlock(existingPs[i], existingPs[i].dataset.justifyMode === 'full');
      }
    });
  } else {
    let bIdx = 0;
    paragraphs.forEach((pText) => {
      const lines = pText.split('\n');
      lines.forEach((ln) => {
        const slotEl = pageEl.querySelector(`[data-slot="body_${bIdx}"]`);
        if (slotEl && !slotEl.querySelector('[data-bind-tpl]')) {
          const jMode = slotEl.dataset.justifyMode;
          slotEl.innerHTML = escapeHtml(ln);
          if (jMode) applyThaiJustifyToBlock(slotEl, jMode === 'full');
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

  if (tpl.category === 'envelope') {
    const schools = getEnvelopeSchoolsList();
    const geom = getEffectivePageGeometry(tpl, workingLayoutConfig);
    const envGrid = getEnvelopeGridMetrics(workingLayoutConfig);
    const perPage = envGrid.perPage;
    let baseEnvPage = root.querySelector('.a4-page[data-page-type="envelope"]');
    if (!baseEnvPage && savedHtml) {
      const tmp = document.createElement('div');
      tmp.innerHTML = savedHtml;
      baseEnvPage = tmp.querySelector('.a4-page[data-page-type="envelope"]');
    }
    const baseBox = baseEnvPage ? baseEnvPage.querySelector('.envelope-box:not(.envelope-box-empty)') : null;

    if (!baseEnvPage || !baseBox) {
      renderFreshPreviewFromTemplate();
      setDataApplyStatus(`✅ นำเข้า ${schools.length} ซอง (${perPage} ซอง/หน้า) เรียบร้อยแล้ว`);
      return;
    }

    const pageShell = baseEnvPage.cloneNode(true);
    const boxTemplate = baseBox.cloneNode(true);
    const frag = document.createDocumentFragment();
    const totalSlots = envGrid.cols * envGrid.rows;

    for (let i = 0; i < schools.length; i += perPage) {
      const pIdx = Math.floor(i / perPage);
      const pClone = pageShell.cloneNode(true);
      pClone.setAttribute('data-page-idx', String(pIdx));
      pClone.setAttribute('data-orientation', geom.orientation);
      pClone.classList.toggle('a4-page-landscape', geom.isLandscape);
      pClone.classList.toggle('envelope-single', perPage === 1);
      pClone.classList.toggle('envelope-no-border', workingLayoutConfig.envelopeShowBorder === false);

      const grid = pClone.querySelector('.envelope-sheet-grid');
      if (grid) {
        grid.innerHTML = '';
        for (let slotIdx = 0; slotIdx < totalSlots; slotIdx++) {
          const schoolRow = slotIdx < perPage ? schools[i + slotIdx] : null;
          if (schoolRow) {
            const box = boxTemplate.cloneNode(true);
            box.setAttribute('data-envelope-slot', String(slotIdx));
            populateEnvelopeBoxFromData(box, tpl, fieldValues, schoolRow);
            const bot = box.querySelector('[data-env-bottom="1"]');
            if (bot && (perPage >= 3 || geom.heightMm <= 125)) {
              const mt = parseFloat(bot.style.marginTop);
              if (Number.isFinite(mt) && mt > 28) bot.style.marginTop = '20px';
            }
            grid.appendChild(box);
          } else if (totalSlots > 1) {
            const emptySlot = document.createElement('div');
            emptySlot.className = 'envelope-box envelope-box-empty';
            emptySlot.style.cssText = 'visibility:hidden; border:none;';
            grid.appendChild(emptySlot);
          }
        }
      }
      frag.appendChild(pClone);
    }

    root.innerHTML = '';
    root.appendChild(frag);
    const totalPages = root.querySelectorAll('.a4-page').length;
    document.getElementById('previewMetaLabel').textContent =
      `${geom.label} · ${geom.isLandscape ? 'แนวนอน' : 'แนวตั้ง'} · ${schools.length} ซอง (${perPage} ซอง/หน้า) · ${totalPages} หน้า`;
    syncPageDomClassesOnly();
    updateWordEditStatusUI();
    setDataApplyStatus(`✅ นำเข้า ${schools.length} โรงเรียน ลงซอง ${totalPages} หน้า (${perPage} ซอง/หน้า · ${formatNowTime()})`);
    return;
  }

  let templatePage1 = root.querySelector('.a4-page[data-page-type="external"], .a4-page[data-page-type="memo"], .a4-page[data-page-type="free"]');
  let templatePage2 = root.querySelector('.a4-page[data-page-type="attachment"]');

  if ((!templatePage1 || (!templatePage2 && includeAttachment)) && savedHtml) {
    const tmp = document.createElement('div');
    tmp.innerHTML = savedHtml;
    if (!templatePage1) templatePage1 = tmp.querySelector('.a4-page[data-page-type="external"], .a4-page[data-page-type="memo"], .a4-page[data-page-type="free"]');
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
  const geom = getEffectivePageGeometry(tpl, workingLayoutConfig);
  document.getElementById('previewMetaLabel').textContent =
    `${geom.label} · ${peopleList.length} รายชื่อ · ${totalPages} หน้า`;
  syncPageDomClassesOnly();
  updateWordEditStatusUI();
  setDataApplyStatus(`✅ นำเข้า ${peopleList.length} รายชื่อลงฟอร์มเรียบร้อย (คงรูปฟอร์มเดิม 100% · ${formatNowTime()})`);
}

// ==========================================
// 2. แปลงแบบฟอร์ม JSON & ตัวแปรเอกสาร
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

  const paragraphs = cleanBody.split(/\n\s*\n+/).map((p) => p.trim()).filter(Boolean);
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
    workGroupId: item.workGroupId || activeWorkGroupId || 'work-qualification',
    name: String(item.name),
    shortName: String(item.shortName || item.name).slice(0, 60),
    category,
    orientation: 'portrait',
    isSystem: false,
    includeCopyStampDefault: Boolean(item.includeCopyStampDefault),
    includeAttachmentList: Boolean(item.includeAttachmentList || cleanBody.includes('{{table}}')),
    attachmentTitle: String(item.attachmentTitle || 'บัญชีรายชื่อนักศึกษาแนบท้าย'),
    signOffPhrase: category === 'external' ? 'ขอแสดงความนับถือ' : '',
    layoutConfig: Object.assign({}, DEFAULT_LAYOUT_CONFIG),
    customLineStyles: {},
    excelColumnMap: {},
    slotBindings: {},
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
  if (Array.isArray(parsed)) list = parsed;
  else if (parsed && typeof parsed === 'object') list = Array.isArray(parsed.templates) ? parsed.templates : [parsed];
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
    if (person.recipient && person.recipient.trim()) effective.recipient = person.recipient.trim();
    if (person.subject && person.subject.trim()) effective.subject = person.subject.trim();
    if (person.previousSchool && person.previousSchool.trim()) effective.previousSchool = person.previousSchool.trim();
    if (person.schoolAddress && person.schoolAddress.trim()) effective.schoolAddress = person.schoolAddress.trim();
    if (person.schoolPhone && person.schoolPhone.trim()) effective.schoolPhone = person.schoolPhone.trim();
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
  const fullName = getPersonFullName(person) || '';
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
    'รหัส': (person && person.studentCode) || '',
    'รหัสประจำตัว': (person && person.studentCode) || '',
    'วุฒิ': (person && person.qualification) || '',
    'วุฒิการศึกษา': (person && person.qualification) || '',
    'ปีจบ': (person && person.graduationYear) || '',
    'ปีที่จบ': (person && person.graduationYear) || '',
    'สถานศึกษาเดิม': effVals.previousSchool || (person && person.previousSchool) || '',
    'ชื่อสถานศึกษา': effVals.previousSchool || (person && person.previousSchool) || '',
    'โรงเรียน': effVals.previousSchool || (person && person.previousSchool) || '',
    'ที่อยู่สถานศึกษา': effVals.schoolAddress || (person && person.schoolAddress) || '',
    'เบอร์โทรสถานศึกษา': effVals.schoolPhone || (person && person.schoolPhone) || '',
    'หมายเหตุ': (person && person.note) || ''
  });

  if (person && person.rawRow) {
    Object.keys(person.rawRow).forEach((k) => {
      if (person.rawRow[k] !== undefined && String(person.rawRow[k]).trim() !== '') {
        map[k] = person.rawRow[k];
      }
    });
  }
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
// 3. ระบบจัดช่องไฟ, แนวกระดาษ, จำนวนซอง/หน้า, ซองขาวราชการ, ปลดล็อคอิสระ
// ==========================================

function getEnvelopeGridMetrics(cfg) {
  const c = cfg || workingLayoutConfig;
  const perPage = Math.max(1, Math.min(12, parseInt(c.envelopePerPage, 10) || 1));
  let cols = parseInt(c.envelopeGridCols, 10) || 0;
  if (!cols || cols < 1) {
    if (perPage <= 3) cols = 1;
    else if (perPage <= 8) cols = 2;
    else cols = 3;
  }
  const rows = Math.max(1, Math.ceil(perPage / cols));
  const gapMm = perPage === 1 ? 0 : (perPage >= 4 ? 4 : 6);
  const boxPadCss = c.envelopeShowBorder === false
    ? (perPage === 1 ? '0' : '2mm 4mm')
    : (perPage >= 4 ? '3mm 4mm' : (perPage === 3 ? '4mm 6mm' : '6mm 9mm'));
  return { perPage, cols, rows, gapMm, boxPadCss };
}

function getEffectivePageGeometry(tpl, cfg) {
  const c = cfg || workingLayoutConfig;
  const orientation = c.paperOrientation || (tpl && tpl.orientation) || (tpl && tpl.category === 'envelope' ? 'landscape' : 'portrait');
  const isLandscape = orientation === 'landscape';
  const paperSize = c.paperSize || 'A4';

  let widthMm = 210;
  let heightMm = 297;
  let label = 'A4';

  if (paperSize === 'CUSTOM') {
    const w = Math.max(70, Math.min(450, Number(c.customWidthMm) || 235));
    const h = Math.max(70, Math.min(450, Number(c.customHeightMm) || 108));
    widthMm = w;
    heightMm = h;
    label = 'กำหนดเอง';
  } else {
    const preset = PAPER_SIZE_PRESETS[paperSize] || PAPER_SIZE_PRESETS.A4;
    widthMm = isLandscape ? preset.longMm : preset.shortMm;
    heightMm = isLandscape ? preset.shortMm : preset.longMm;
    label = preset.label;
  }

  return {
    paperSize,
    orientation,
    isLandscape,
    widthMm,
    heightMm,
    label: `${label} (${widthMm}×${heightMm} มม.)`
  };
}

function applyLayoutStylesToDocument(cfg) {
  const root = document.documentElement;
  root.style.setProperty('--doc-font-size', `${cfg.fontSizePt}pt`);
  root.style.setProperty('--doc-line-height', `${cfg.lineHeight}`);
  root.style.setProperty('--doc-indent', `${cfg.indentMm}mm`);
  root.style.setProperty('--doc-closing-spacing', `${cfg.closingLetterSpacingPx}px`);

  const tpl = getActiveTemplate();
  const geom = getEffectivePageGeometry(tpl, cfg);
  const envGrid = getEnvelopeGridMetrics(cfg);
  const isEnv = tpl && tpl.category === 'envelope';
  const styleEl = document.getElementById('dynamicPrintPageStyle');

  if (styleEl) {
    const envTop = isEnv ? cfg.marginTopCm : (cfg.envelopeMarginTopCm || 0.8);
    const envBottom = isEnv ? cfg.marginBottomCm : (cfg.envelopeMarginTopCm || 0.8);
    const envLeft = isEnv ? cfg.marginLeftCm : (cfg.envelopeMarginSideCm || 1.2);
    const envRight = isEnv ? cfg.marginRightCm : (cfg.envelopeMarginSideCm || 1.2);
    const printH = Math.max(50, geom.heightMm - 1);

    styleEl.textContent = `
      @media screen {
        .a4-page {
          width: ${geom.widthMm}mm !important;
          min-height: ${geom.heightMm}mm !important;
        }
        .a4-page-envelope {
          height: ${geom.heightMm}mm !important;
        }
      }
      @media screen, print {
        .a4-page-external { padding: ${cfg.marginTopCm}cm ${cfg.marginRightCm}cm ${cfg.marginBottomCm}cm ${cfg.marginLeftCm}cm !important; }
        .a4-page-memo { padding: ${cfg.memoMarginTopCm}cm ${cfg.marginRightCm}cm ${cfg.marginBottomCm}cm ${cfg.marginLeftCm}cm !important; }
        .a4-page-attachment { padding: ${cfg.attachmentMarginTopCm}cm ${cfg.marginRightCm}cm ${cfg.marginBottomCm}cm ${cfg.attachmentMarginLeftCm}cm !important; }
        .a4-page-envelope { padding: ${envTop}cm ${envRight}cm ${envBottom}cm ${envLeft}cm !important; }
        .a4-page-envelope .envelope-sheet-grid {
          display: grid !important;
          grid-template-columns: repeat(${envGrid.cols}, minmax(0, 1fr)) !important;
          grid-template-rows: repeat(${envGrid.rows}, minmax(0, 1fr)) !important;
          gap: ${envGrid.gapMm}mm !important;
        }
        .a4-page-envelope .envelope-box {
          padding: ${envGrid.boxPadCss} !important;
        }
      }
      @media print {
        @page { size: ${geom.widthMm}mm ${geom.heightMm}mm; margin: 0mm; }
        @page portraitPage { size: ${geom.widthMm}mm ${geom.heightMm}mm; margin: 0mm; }
        @page landscapePage { size: ${geom.widthMm}mm ${geom.heightMm}mm; margin: 0mm; }
        @page attachment { size: ${geom.widthMm}mm ${geom.heightMm}mm; margin: 0mm; }
        .a4-page:not(.a4-page-envelope) {
          width: ${geom.widthMm}mm !important;
          min-height: ${Math.max(50, geom.heightMm - 2)}mm !important;
          height: auto !important;
          max-height: none !important;
          overflow: visible !important;
        }
        .a4-page-envelope {
          width: ${geom.widthMm}mm !important;
          min-height: ${printH}mm !important;
          height: ${printH}mm !important;
          max-height: ${printH}mm !important;
          overflow: hidden !important;
        }
      }
    `;
  }
}

function syncPaperAndEnvelopeUI() {
  const tpl = getActiveTemplate();
  const cfg = workingLayoutConfig;
  const geom = getEffectivePageGeometry(tpl, cfg);
  const envGrid = getEnvelopeGridMetrics(cfg);

  const pBtn = document.getElementById('quickPortraitBtn');
  const lBtn = document.getElementById('quickLandscapeBtn');
  if (pBtn && lBtn) {
    const activeCls = 'px-2.5 py-1 rounded-md font-semibold cursor-pointer transition bg-blue-600 text-white shadow-xs';
    const idleCls = 'px-2.5 py-1 rounded-md font-semibold cursor-pointer transition text-slate-700 hover:bg-slate-200';
    pBtn.className = geom.isLandscape ? idleCls : activeCls;
    lBtn.className = geom.isLandscape ? activeCls : idleCls;
  }

  const badge = document.getElementById('paperSizeMetaBadge');
  if (badge) {
    const envInfo = tpl?.category === 'envelope' ? ` · ${envGrid.perPage} ซอง/หน้า` : '';
    badge.textContent = `${geom.label} · ${geom.isLandscape ? 'แนวนอน' : 'แนวตั้ง'}${envInfo}`;
  }

  const borderChk = document.getElementById('envShowBorderChk');
  if (borderChk) borderChk.checked = cfg.envelopeShowBorder !== false;

  const perPageInp = document.getElementById('envPerPageInput');
  if (perPageInp) perPageInp.value = String(envGrid.perPage);

  const colsSel = document.getElementById('envGridColsSelect');
  if (colsSel) colsSel.value = String(cfg.envelopeGridCols || 0);

  document.querySelectorAll('#envPerPageQuickBtns [data-quick-per-page]').forEach((btn) => {
    const val = parseInt(btn.getAttribute('data-quick-per-page'), 10);
    const active = val === envGrid.perPage;
    btn.className = active
      ? 'py-1 text-[11px] font-bold rounded border bg-blue-600 text-white border-blue-600 cursor-pointer'
      : 'py-1 text-[11px] font-semibold rounded border bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-300 cursor-pointer';
  });

  const presetSel = document.getElementById('envPresetSelect');
  if (presetSel) {
    const ps = cfg.paperSize || 'A4';
    if (ps === 'ENV_9_TH') presetSel.value = 'WHITE_9_TH';
    else if (ps === 'ENV_DL') presetSel.value = 'WHITE_DL';
    else if (ps === 'ENV_C5') presetSel.value = 'WHITE_C5';
    else if (ps === 'ENV_C4') presetSel.value = 'WHITE_C4';
    else if (ps === 'A4') presetSel.value = geom.isLandscape ? 'A4_MULTI_LAND' : 'A4_MULTI_PORT';
    else presetSel.value = 'CUSTOM';
  }
}

function syncPageDomClassesOnly() {
  const tpl = getActiveTemplate();
  const geom = getEffectivePageGeometry(tpl, workingLayoutConfig);
  const envGrid = getEnvelopeGridMetrics(workingLayoutConfig);
  const noBorder = workingLayoutConfig.envelopeShowBorder === false;

  applyLayoutStylesToDocument(workingLayoutConfig);
  syncPaperAndEnvelopeUI();

  document.querySelectorAll('#a4PreviewRoot .a4-page').forEach((p) => {
    p.setAttribute('data-orientation', geom.orientation);
    p.classList.toggle('a4-page-landscape', geom.isLandscape);
    if (p.getAttribute('data-page-type') === 'envelope') {
      p.classList.toggle('envelope-single', envGrid.perPage === 1);
      p.classList.toggle('envelope-no-border', noBorder);
    }
  });
}

function syncLayoutPanelInputs() {
  const cfg = workingLayoutConfig;
  const tpl = getActiveTemplate();
  const geom = getEffectivePageGeometry(tpl, cfg);
  const envGrid = getEnvelopeGridMetrics(cfg);
  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
  setVal('lyPaperSize', cfg.paperSize || 'A4');
  setVal('lyPaperOrientation', geom.orientation);
  setVal('lyCustomWidthMm', geom.widthMm);
  setVal('lyCustomHeightMm', geom.heightMm);
  setVal('lyEnvelopePerPage', envGrid.perPage);
  const lyBorderChk = document.getElementById('lyEnvelopeShowBorder');
  if (lyBorderChk) lyBorderChk.checked = cfg.envelopeShowBorder !== false;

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

  syncPaperAndEnvelopeUI();
}

function readLayoutPanelInputs() {
  const num = (id, fallback) => {
    const el = document.getElementById(id);
    if (!el) return fallback;
    const v = parseFloat(el.value);
    return Number.isFinite(v) ? v : fallback;
  };
  const paperSize = document.getElementById('lyPaperSize')?.value || workingLayoutConfig.paperSize || 'A4';
  const paperOrientation = document.getElementById('lyPaperOrientation')?.value || workingLayoutConfig.paperOrientation || '';
  const envPerPage = Math.max(1, Math.min(12, parseInt(document.getElementById('lyEnvelopePerPage')?.value || String(workingLayoutConfig.envelopePerPage || 1), 10) || 1));
  const envBorderEl = document.getElementById('lyEnvelopeShowBorder');

  workingLayoutConfig = Object.assign({}, workingLayoutConfig, {
    paperSize,
    paperOrientation,
    customWidthMm: num('lyCustomWidthMm', workingLayoutConfig.customWidthMm || 235),
    customHeightMm: num('lyCustomHeightMm', workingLayoutConfig.customHeightMm || 108),
    envelopePerPage: envPerPage,
    envelopeShowBorder: envBorderEl ? Boolean(envBorderEl.checked) : true,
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

  if (pType === 'envelope') {
    pageEl.querySelectorAll('.envelope-box:not(.envelope-box-empty)').forEach((box) => {
      const topTbl = box.children[0];
      const botTbl = box.children[1];
      if (topTbl && botTbl) {
        const rTop = topTbl.getBoundingClientRect();
        const rBot = botTbl.getBoundingClientRect();
        const gapPx = (rTop.height > 5 && rBot.top > rTop.bottom)
          ? Math.max(4, Math.round((rBot.top - rTop.bottom) / scale))
          : 34;
        box.style.display = 'block';
        botTbl.setAttribute('data-env-bottom', '1');
        botTbl.style.marginTop = `${gapPx}px`;
      }
    });
    pageEl.classList.add('is-unlocked-free');
    return;
  }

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
        Array.from(agencyEl.children).forEach((child) => splitHtmlOnBr(child.innerHTML).forEach((ln) => agencyLines.push(ln)));
      }
      const tbl = document.createElement('table');
      tbl.setAttribute('data-free-header-table', '1');
      tbl.style.cssText = `width:100%; table-layout:fixed; border-collapse:collapse; margin-bottom:6pt; font-size:${cfg.fontSizePt}pt; line-height:${cfg.lineHeight}; color:#000000;`;
      const leftCellHtml = docNumLines.map((ln, idx) => `<p data-free-block="1" data-slot="docNum_${idx}" style="margin:${idx === 0 ? `${docNumTopPx}px` : '0'} 0 0 0; font-size:${cfg.fontSizePt}pt; color:#000000;">${ln}</p>`).join('');
      const rightCellHtml = agencyLines.map((ln, idx) => `<p data-free-block="1" data-slot="agency_${idx}" style="margin:${idx === 0 ? `${cfg.agencyTopCm}cm` : '0'} 0 0 0; font-size:${cfg.fontSizePt}pt; color:#000000;">${ln}</p>`).join('');
      tbl.innerHTML = `<tr><td style="width:37.5%; vertical-align:top; padding:0 4pt 0 0; font-size:${cfg.fontSizePt}pt; color:#000000;">${leftCellHtml}</td><td style="width:18.75%; text-align:center; vertical-align:top; padding:0;">${garudaHtml}</td><td style="width:43.75%; vertical-align:top; padding:0 0 0 4pt; line-height:1.24; font-size:${cfg.fontSizePt}pt; color:#000000;">${rightCellHtml}</td></tr>`;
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
        frag.appendChild(makeFreeP(idx === 0 ? `เรื่อง${gapSpaces}${ln}` : ln, `margin:0 0 ${isLast ? '4pt' : '0'} 0;${idx > 0 ? ' padding-left:45pt;' : ''} font-size:${cfg.fontSizePt}pt; color:#000000;`, `subject_${idx}`));
      });
    }

    const recEl = topWrap.querySelector('[data-doc-region="recipient"]');
    if (recEl) {
      const lines = splitHtmlOnBr(recEl.innerHTML);
      lines.forEach((ln, idx) => {
        const isLast = idx === lines.length - 1;
        frag.appendChild(makeFreeP(idx === 0 ? `เรียน${gapSpaces}${ln}` : ln, `margin:0 0 ${isLast ? '4pt' : '0'} 0;${idx > 0 ? ' padding-left:45pt;' : ''} font-size:${cfg.fontSizePt}pt; color:#000000;`, `recipient_${idx}`));
      });
    }

    const attEl = topWrap.querySelector('[data-doc-region="attachments"]');
    if (attEl) {
      const lines = splitHtmlOnBr(attEl.innerHTML);
      lines.forEach((ln, idx) => {
        const isLast = idx === lines.length - 1;
        frag.appendChild(makeFreeP(idx === 0 ? `สิ่งที่ส่งมาด้วย${gapSpaces}${ln}` : ln, `margin:0 0 ${isLast ? '6pt' : '0'} 0; padding-left:82pt;${idx === 0 ? ' text-indent:-82pt;' : ''} font-size:${cfg.fontSizePt}pt; color:#000000;`, `att_${idx}`));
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
          let css = `margin:0 0 ${isLast ? `${cfg.paragraphGapPt}pt` : '0'} 0; text-indent:${isFirst ? `${cfg.indentMm}mm` : '0mm'}; text-align:left; white-space:pre-wrap; font-size:${cfg.fontSizePt}pt; color:#000000;`;
          if (child.classList.contains('doc-indent-singleline')) css += ` letter-spacing:${cfg.closingLetterSpacingPx}px;`;
          frag.appendChild(makeFreeP(ln, css, `body_${bodyLineCounter++}`));
        });
      });
    }

    const signEl = topWrap.querySelector('[data-doc-region="signerBlock"]');
    if (signEl) {
      const signLines = [];
      Array.from(signEl.children).forEach((ln) => splitHtmlOnBr(ln.innerHTML).forEach((part) => signLines.push(part)));
      signLines.forEach((ln, idx) => {
        frag.appendChild(makeFreeP(ln, `margin:${idx === 0 ? `16pt 0 ${cfg.signGapPt}pt` : '0 0 2pt'} 0; padding-left:${cfg.signLeftPct}%; text-align:center; line-height:1.3; font-size:${cfg.fontSizePt}pt; color:#000000;`, `signer_${idx}`));
      });
    }

    const footerLines = [];
    Array.from(footerWrap.children).forEach((ln) => splitHtmlOnBr(ln.innerHTML).forEach((part) => footerLines.push(part)));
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
    hdrTbl.innerHTML = `<tr><td style="width:20%; vertical-align:bottom; padding:0;">${garudaHtml}</td><td style="width:80%; text-align:center; vertical-align:bottom; font-size:29pt; font-weight:bold; padding-right:15%; color:#000000;"><p data-free-block="1" data-slot="memoTitle_0" style="margin:0; font-size:29pt; font-weight:bold; color:#000000;">บันทึกข้อความ</p></td></tr>`;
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
      metaTbl.innerHTML = `<tr><td style="width:52%; vertical-align:top; padding:0; font-size:${cfg.fontSizePt}pt; color:#000000;"><p data-free-block="1" data-slot="docNum_0" style="margin:0; font-size:${cfg.fontSizePt}pt; color:#000000;">${docNumEl ? docNumEl.innerHTML : ''}</p></td><td style="width:48%; vertical-align:top; padding:0; font-size:${cfg.fontSizePt}pt; color:#000000;"><p data-free-block="1" data-slot="docDate_0" style="margin:0; font-size:${cfg.fontSizePt}pt; color:#000000;">${docDateEl ? docDateEl.innerHTML : ''}</p></td></tr>`;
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
      Array.from(signEl.children).forEach((ln) => splitHtmlOnBr(ln.innerHTML).forEach((p) => signLines.push(p)));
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
        frag.appendChild(makeFreeP(html, `margin:0 0 ${idx === arr.length - 1 ? '18pt' : '6pt'} 0; padding-left:14mm; font-size:${cfg.fontSizePt}pt; color:#000000;`, `attChk_${idx}`));
      });
    }

    const verifiedEl = pageEl.querySelector('[data-doc-region="attachmentVerified"]');
    if (verifiedEl) frag.appendChild(makeFreeP(verifiedEl.innerHTML, `margin:0 0 22pt 0; font-size:${cfg.fontSizePt}pt; color:#000000;`, 'attVerified_0'));

    const signWrap = pageEl.querySelector('[data-doc-region="attachmentSigners"]');
    if (signWrap) {
      signWrap.querySelectorAll('[data-att-sign-line]').forEach((ln, idx) => {
        frag.appendChild(makeFreeP(ln.innerHTML, `margin:0 0 ${ln.getAttribute('data-mb') || '0pt'} 0; padding-left:${ln.getAttribute('data-pl') || '20%'}; font-size:${cfg.fontSizePt}pt; line-height:1.4; color:#000000;`, `attSign_${idx}`));
      });
    }

    const stampNote = pageEl.querySelector('[data-doc-region="attachmentStampNote"]');
    if (stampNote) frag.appendChild(makeFreeP(stampNote.innerHTML, `text-align:center; font-size:${cfg.fontSizePt}pt; margin:20pt 0 0 0; color:#000000;`, 'attStamp_0'));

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
    try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch { /* ignore */ }
    toggleBtn.textContent = '🔓 กำลังจัดอิสระทั้งหน้า (กด "💾 บันทึกฟอร์ม" เพื่อล็อค)';
    toggleBtn.className = 'px-3 py-1.5 text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg shadow-xs cursor-pointer transition';
    ribbon.classList.remove('hidden');
    ribbon.classList.add('flex');
    renderExcelVarButtons();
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
    editedBadge.classList.toggle('hidden', isWordEditMode);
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
    if (cell) { lastActiveTableCellEl = cell; setActiveCellHighlight(cell); return cell; }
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
    if (cell) { lastActiveTableCellEl = cell; setActiveCellHighlight(cell); }
    let cur = node;
    while (cur && cur.parentElement) {
      if (cur.tagName === 'P' || cur.tagName === 'LI' || cur.hasAttribute('data-free-block')) {
        lastActiveBlockEl = cur; setActiveLineHighlight(cur); return cur;
      }
      if (cur.parentElement.classList?.contains('a4-page')) {
        if (cur.tagName === 'TABLE' || cur.tagName === 'TBODY') break;
        lastActiveBlockEl = cur; setActiveLineHighlight(cur); return cur;
      }
      if (cur.tagName === 'TD' || cur.tagName === 'TH') {
        lastActiveBlockEl = cur; setActiveLineHighlight(cur); return cur;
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
  if (!block) { alert('กรุณาคลิกวางเคอร์เซอร์ที่บรรทัดที่ต้องการขยับก่อน'); return; }

  const envRole = block.getAttribute('data-env-role');
  const envBottom = block.closest('[data-env-bottom="1"]');
  if (envBottom && envRole === 'recLabel') {
    const spacerTd = envBottom.rows[0]?.cells[0];
    if (spacerTd) {
      const curPct = parseFloat(spacerTd.style.width) || 20;
      const stepPct = deltaMm > 0 ? 2.5 : -2.5;
      const nextPct = Math.max(0, Math.min(55, curPct + stepPct));
      spacerTd.style.width = `${nextPct}%`;
      const rightTd = envBottom.rows[0]?.cells[2];
      if (rightTd) rightTd.style.width = `${Math.max(20, 91 - nextPct)}%`;
      markManualLayoutDirty();
      return;
    }
  }

  const curPx = parseFloat(getComputedStyle(block).paddingLeft) || 0;
  const curMm = Math.round(curPx / 3.779527559);
  const nextMm = Math.max(0, curMm + deltaMm);
  block.style.paddingLeft = `${nextMm}mm`;
  if (block.dataset.justifyMode) applyThaiJustifyToBlock(block, block.dataset.justifyMode === 'full');
  markManualLayoutDirty();
}

function adjustBlockIndent(deltaMm) {
  if (!isWordEditMode) return;
  const block = getCurrentEditableBlock();
  if (!block) { alert('กรุณาคลิกวางเคอร์เซอร์ที่บรรทัดที่ต้องการปรับย่อหน้าก่อน'); return; }
  const curPx = parseFloat(getComputedStyle(block).textIndent) || 0;
  const curMm = Math.round(curPx / 3.779527559);
  const nextMm = Math.max(0, curMm + deltaMm);
  block.classList.remove('doc-indent', 'doc-indent-singleline');
  block.style.textIndent = `${nextMm}mm`;
  if (block.dataset.justifyMode) applyThaiJustifyToBlock(block, block.dataset.justifyMode === 'full');
  markManualLayoutDirty();
}

function toggleParagraphIndentAtCaret() {
  if (!isWordEditMode) return;
  const block = getCurrentEditableBlock();
  if (!block) { alert('กรุณาคลิกวางเคอร์เซอร์ที่บรรทัดที่ต้องการก่อน'); return; }
  const curPx = parseFloat(getComputedStyle(block).textIndent) || 0;
  block.classList.remove('doc-indent', 'doc-indent-singleline');
  block.style.textIndent = curPx > 4 ? '0mm' : `${workingLayoutConfig.indentMm}mm`;
  if (block.dataset.justifyMode) applyThaiJustifyToBlock(block, block.dataset.justifyMode === 'full');
  markManualLayoutDirty();
}

function adjustBlockMarginTop(deltaPt) {
  if (!isWordEditMode) return;
  const block = getCurrentEditableBlock();
  if (!block) { alert('กรุณาคลิกวางเคอร์เซอร์ที่บรรทัดที่ต้องการปรับช่องว่างก่อน'); return; }

  const envBottom = block.closest('[data-env-bottom="1"]');
  const envRole = block.getAttribute('data-env-role');
  if (envBottom && (envRole === 'recLabel' || envRole === 'recTitle')) {
    const curPx = parseFloat(getComputedStyle(envBottom).marginTop) || 0;
    const curPt = Math.round(curPx * 0.75);
    const nextPt = Math.max(0, curPt + deltaPt);
    envBottom.style.marginTop = `${nextPt}pt`;
    markManualLayoutDirty();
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
  if (!block || !block.parentElement) { alert('กรุณาคลิกวางเคอร์เซอร์ที่บรรทัดที่ต้องการย้ายก่อน'); return; }
  const parent = block.parentElement;
  if (!parent.classList.contains('a4-page') && parent.tagName !== 'TD' && parent.tagName !== 'TH') {
    alert('กรุณาคลิกที่บรรทัดข้อความที่ต้องการย้าย');
    return;
  }
  if (direction < 0) {
    const prev = block.previousElementSibling;
    if (prev && prev.tagName !== 'TABLE') { parent.insertBefore(block, prev); markManualLayoutDirty(); }
  } else {
    const next = block.nextElementSibling;
    if (next && next.tagName !== 'TABLE') { parent.insertBefore(next, block); markManualLayoutDirty(); }
  }
}

function insertHtmlAtCaret(htmlStr) {
  if (!isWordEditMode) return;
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return;
  const anchorEl = sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode;
  if (!anchorEl || !anchorEl.closest('#a4PreviewRoot .a4-page')) {
    alert('กรุณาคลิกวางเคอร์เซอร์บนหน้ากระดาษก่อนแทรก');
    return;
  }
  document.execCommand('insertHTML', false, htmlStr);
  markManualLayoutDirty();
}

function addBlankA4Page() {
  const root = document.getElementById('a4PreviewRoot');
  const tpl = getActiveTemplate();
  const geom = getEffectivePageGeometry(tpl, workingLayoutConfig);
  const pageCount = root.querySelectorAll('.a4-page').length;
  const blank = document.createElement('div');
  blank.className = `a4-page ${geom.isLandscape ? 'a4-page-landscape' : 'a4-page-external'} is-unlocked-free`;
  blank.setAttribute('data-page-type', 'blank');
  blank.setAttribute('data-orientation', geom.orientation);
  blank.setAttribute('data-page-idx', String(pageCount));
  if (isWordEditMode) {
    blank.setAttribute('contenteditable', 'true');
    blank.setAttribute('spellcheck', 'false');
    blank.classList.add('is-word-editing');
  }
  blank.innerHTML = `<p data-free-block="1" style="margin:0 0 ${workingLayoutConfig.paragraphGapPt}pt 0; text-indent:${workingLayoutConfig.indentMm}mm; text-align:left; font-size:${workingLayoutConfig.fontSizePt}pt; color:#000000;">(พิมพ์ข้อความหรือจัดหน้าเพิ่มเติมในหน้านี้...)</p>`;
  root.appendChild(blank);
  syncPageDomClassesOnly();
  markManualLayoutDirty();
  blank.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ==========================================
// 3.2 ปุ่มจิ้มวางตัวแปร Excel บนกระดาษ + เต็มแนว + บีบอัดอักษร
// ==========================================

function getAllAvailableVariableKeys() {
  const tpl = getActiveTemplate();
  const keys = [];
  const addKey = (k) => {
    if (k && !keys.includes(k)) keys.push(k);
  };
  ['เรียนใคร', 'สถานศึกษาเดิม', 'ที่อยู่สถานศึกษา', 'เบอร์โทรสถานศึกษา', 'คำนำหน้า', 'ชื่อ', 'นามสกุล', 'ชื่อ-นามสกุล', 'รหัส', 'วุฒิ', 'ปีจบ', 'เรื่อง', 'หมายเหตุ'].forEach(addKey);
  if (tpl && Array.isArray(tpl.tableColumns)) {
    tpl.tableColumns.forEach((c) => addKey(c.label));
  }
  lastExcelHeaders.forEach(addKey);
  return keys;
}

function renderExcelVarButtons() {
  const wrap = document.getElementById('excelVarButtonsWrap');
  if (!wrap) return;
  const keys = getAllAvailableVariableKeys();
  wrap.innerHTML = keys.map((k) =>
    `<button type="button" data-insert-var="${escapeHtml(k)}" class="px-2 py-0.5 bg-sky-50 hover:bg-sky-100 border border-sky-300 text-sky-900 rounded text-[11px] font-medium cursor-pointer" title="แทรก {{${escapeHtml(k)}}} ลงจุดที่วางเคอร์เซอร์">+ {{${escapeHtml(k)}}}</button>`
  ).join('');

  wrap.querySelectorAll('[data-insert-var]').forEach((btn) => {
    btn.addEventListener('click', () => {
      insertExcelVarChip(btn.getAttribute('data-insert-var'));
    });
  });
}

function insertExcelVarChip(varName) {
  if (!isWordEditMode) return;
  const tpl = getActiveTemplate();
  const sampleRow = peopleList[0] || createEmptyRow();
  const previewVal = resolveTokens(`{{${varName}}}`, fieldValues, sampleRow, tpl) || `{{${varName}}}`;
  const chipHtml = `<span data-bind-tpl="{{${escapeHtml(varName)}}}" class="excel-var-chip">${escapeHtml(previewVal)}</span>&nbsp;`;
  insertHtmlAtCaret(chipHtml);
}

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
  const scale = pageEl ? Math.max(0.2, pageEl.getBoundingClientRect().width / Math.max(1, pageEl.offsetWidth)) : Math.max(0.2, currentZoomScale || 1);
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
  while ((tn = walker.nextNode())) { if (tn.nodeValue && tn.nodeValue.length > 0) textNodes.push(tn); }
  if (textNodes.length === 0) return;

  const seg = (typeof Intl !== 'undefined' && Intl.Segmenter) ? new Intl.Segmenter('th', { granularity: 'grapheme' }) : null;
  const graphemes = [];
  textNodes.forEach((node) => {
    const val = node.nodeValue;
    if (seg) {
      for (const part of seg.segment(val)) graphemes.push({ node, start: part.index, end: part.index + part.segment.length, text: part.segment });
    } else {
      let idx = 0;
      for (const ch of val) { graphemes.push({ node, start: idx, end: idx + ch.length, text: ch }); idx += ch.length; }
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
      if (curTop === null) curTop = rect.top;
      else if ((rect.top - curTop) > lineJumpThreshold) {
        lines.push(currentLine);
        currentLine = { graphemes: [], hardBreakAfter: false };
        curTop = rect.top;
      }
    }
    currentLine.graphemes.push(g);
  }
  if (currentLine.graphemes.length > 0) lines.push(currentLine);
  if (lines.length === 0) return;

  const lineSpecs = lines.map((line, idx) => {
    const gs = line.graphemes.slice();
    if (idx > 0 && !lines[idx - 1].hardBreakAfter) while (gs.length > 0 && /^[\s\u00a0]+$/.test(gs[0].text)) gs.shift();
    while (gs.length > 0 && /^[\s\u00a0]+$/.test(gs[gs.length - 1].text)) gs.pop();
    const isEndLine = (idx === lines.length - 1) || line.hardBreakAfter;
    const shouldJustify = justifyLastLine ? (gs.length > 1) : (!isEndLine && gs.length > 1);
    const addBrAfter = (!line.hardBreakAfter && idx < lines.length - 1);
    if (gs.length === 0) return { valid: false, addBrAfter };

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
          perCharPt = Math.max(-1.0, Math.min(20, Math.round(((extraPx / (gs.length - 1)) * 0.75) * 1000) / 1000));
        }
      }
    }
    return { valid: true, startNode: firstG.node, startOffset: firstG.start, endNode: lastG.node, endOffset: lastG.end, perCharPt, shouldJustify, addBrAfter };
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
      if (spec.shouldJustify && spec.perCharPt !== 0) span.style.letterSpacing = `${spec.perCharPt}pt`;
      span.appendChild(frag);
      r.insertNode(span);
      if (spec.addBrAfter) {
        const br = document.createElement('br');
        br.setAttribute('data-jbr', '1');
        span.after(br);
      }
    } catch { /* ignore */ }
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
        if (i1 >= 0 && i2 >= 0) return { mode: 'blocks', elements: allBlocks.slice(Math.min(i1, i2), Math.max(i1, i2) + 1) };
      }
      const existingSpan = startEl.closest('span[data-word-span="1"]');
      if (existingSpan && existingSpan === endEl.closest('span[data-word-span="1"]') && existingSpan.textContent.trim() === sel.toString().trim()) {
        return { mode: 'span', element: existingSpan };
      }
      try {
        const span = document.createElement('span');
        span.setAttribute('data-word-span', '1');
        span.appendChild(range.extractContents());
        range.insertNode(span);
        const newRange = document.createRange();
        newRange.selectNodeContents(span);
        sel.removeAllRanges();
        sel.addRange(newRange);
        return { mode: 'span', element: span };
      } catch { /* fallback */ }
    }
  }
  const block = getCurrentEditableBlock();
  return block ? { mode: 'blocks', elements: [block] } : null;
}

function getElementLetterSpacingPt(el) {
  if (!el) return 0;
  if (el.dataset.lsPt !== undefined) return parseFloat(el.dataset.lsPt) || 0;
  const inline = el.style.letterSpacing;
  if (inline && inline.endsWith('pt')) return parseFloat(inline) || 0;
  const comp = getComputedStyle(el).letterSpacing;
  return (!comp || comp === 'normal') ? 0 : Math.round((parseFloat(comp) * 0.75) * 100) / 100;
}

function getElementFontSizePt(el) {
  if (!el) return workingLayoutConfig.fontSizePt || 16;
  if (el.dataset.fsPt !== undefined) return parseFloat(el.dataset.fsPt) || 16;
  const inline = el.style.fontSize;
  if (inline && inline.endsWith('pt')) return parseFloat(inline) || 16;
  const compPx = parseFloat(getComputedStyle(el).fontSize);
  return Number.isFinite(compPx) ? Math.round(compPx * 0.75 * 2) / 2 : (workingLayoutConfig.fontSizePt || 16);
}

function updateWordCharStatusUI(el) {
  const badge = document.getElementById('wordCharStatus');
  if (!badge) return;
  if (!el) { badge.textContent = 'ช่องไฟ: ปกติ'; return; }
  const jMode = el.dataset?.justifyMode;
  const lsPt = getElementLetterSpacingPt(el);
  const fsPt = getElementFontSizePt(el);
  const lsText = jMode === 'full' ? 'กระจายเต็มบรรทัด' : (jMode === 'justify' ? 'เต็มแนวไทย' : (lsPt === 0 ? 'ปกติ' : `${lsPt > 0 ? '+' : ''}${lsPt}pt`));
  badge.textContent = `${lsText} · อักษร: ${fsPt}pt`;
}

function adjustCharSpacing(deltaPt) {
  if (!isWordEditMode) return;
  const target = getTargetForCharFormatting();
  if (!target) { alert('กรุณาคลิกที่ย่อหน้า หรือลากคลุมข้อความที่ต้องการบีบอัดก่อน'); return; }
  const els = target.mode === 'span' ? [target.element] : target.elements;
  els.forEach((el) => { if (el.querySelector && el.querySelector('span[data-jline]')) { unwrapJustifySpans(el); delete el.dataset.justifyMode; } });
  const nextPt = Math.max(-3, Math.min(8, Math.round((getElementLetterSpacingPt(els[0]) + deltaPt) * 100) / 100));
  els.forEach((el) => { el.dataset.lsPt = String(nextPt); el.style.letterSpacing = nextPt === 0 ? '' : `${nextPt}pt`; });
  updateWordCharStatusUI(els[0]);
  markManualLayoutDirty();
}

function adjustTargetFontSize(deltaPt) {
  if (!isWordEditMode) return;
  const target = getTargetForCharFormatting();
  if (!target) { alert('กรุณาคลิกที่ย่อหน้า หรือลากคลุมข้อความที่ต้องการปรับขนาดก่อน'); return; }
  const els = target.mode === 'span' ? [target.element] : target.elements;
  const nextPt = Math.max(8, Math.min(36, Math.round((getElementFontSizePt(els[0]) + deltaPt) * 2) / 2));
  els.forEach((el) => {
    el.dataset.fsPt = String(nextPt);
    el.style.fontSize = `${nextPt}pt`;
    if (el.dataset.justifyMode) applyThaiJustifyToBlock(el, el.dataset.justifyMode === 'full');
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
    delete el.dataset.justifyMode; delete el.dataset.lsPt; delete el.dataset.fsPt;
    el.style.letterSpacing = ''; el.style.fontSize = ''; el.style.textAlign = 'left';
    el.style.textAlignLast = ''; el.style.textJustify = ''; el.style.backgroundColor = ''; el.style.color = '#000000';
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
    const sEl = range.startContainer.nodeType === 3 ? range.startContainer.parentElement : range.startContainer;
    const eEl = range.endContainer.nodeType === 3 ? range.endContainer.parentElement : range.endContainer;
    const b1 = sEl?.closest('p, [data-free-block], td, th');
    const b2 = eEl?.closest('p, [data-free-block], td, th');
    if (b1 && b2 && b1 !== b2) {
      const all = Array.from(b1.closest('.a4-page').querySelectorAll('p, [data-free-block]'));
      const i1 = all.indexOf(b1), i2 = all.indexOf(b2);
      if (i1 >= 0 && i2 >= 0) blocks = all.slice(Math.min(i1, i2), Math.max(i1, i2) + 1);
    }
  }
  if (blocks.length === 0) { const blk = getCurrentEditableBlock(); if (blk) blocks = [blk]; }
  if (blocks.length === 0) { alert('กรุณาคลิกที่บรรทัดหรือย่อหน้าที่ต้องการจัดแนว'); return; }
  blocks.forEach((b) => {
    if (alignMode === 'justify') applyThaiJustifyToBlock(b, false);
    else { unwrapJustifySpans(b); delete b.dataset.justifyMode; b.style.textAlign = alignMode; b.style.textJustify = ''; b.style.textAlignLast = ''; }
  });
  updateWordCharStatusUI(blocks[0]);
  markManualLayoutDirty();
}

function distributeLineFullWidth() {
  if (!isWordEditMode) return;
  const blk = getCurrentEditableBlock();
  if (!blk) { alert('กรุณาคลิกวางเคอร์เซอร์ที่บรรทัดหรือย่อหน้าที่ต้องการกระจายเต็มบรรทัดก่อน'); return; }
  applyThaiJustifyToBlock(blk, true);
  updateWordCharStatusUI(blk);
  markManualLayoutDirty();
}

function justifyAllBodyParagraphs() {
  if (!isWordEditMode) return;
  let count = 0;
  document.querySelectorAll('#a4PreviewRoot .a4-page [data-slot^="body_"]').forEach((blk) => {
    if ((blk.innerText || '').trim().startsWith('จึงเรียนมา')) return;
    applyThaiJustifyToBlock(blk, false);
    count++;
  });
  if (count === 0) { alert('ไม่พบย่อหน้าเนื้อหาให้จัดเต็มแนว'); return; }
  updateWordCharStatusUI(getCurrentEditableBlock());
  markManualLayoutDirty();
}

function equalizePageFontSizes() {
  const targetPt = workingLayoutConfig.fontSizePt || 16;
  const targetFont = "'TH Sarabun New', 'THSarabunNewWeb', 'TH SarabunPSK', 'Sarabun', sans-serif";
  document.querySelectorAll('#a4PreviewRoot .a4-page').forEach((page) => {
    page.style.fontSize = `${targetPt}pt`;
    page.style.fontFamily = targetFont;
    page.style.color = '#000000';
    page.querySelectorAll('p, div, span, td, th, b, i, u, strong, em, font').forEach((el) => {
      const slot = el.getAttribute('data-slot') || '';
      const region = el.getAttribute('data-doc-region') || '';
      if (slot === 'memoTitle_0' || region === 'copyStamp' || slot.startsWith('copyStamp') || el.closest('td')?.querySelector('[data-slot="memoTitle_0"]')) return;
      if (el.tagName === 'FONT') { el.removeAttribute('size'); el.removeAttribute('face'); }
      delete el.dataset.fsPt;
      el.style.fontFamily = targetFont;
      el.style.fontSize = `${targetPt}pt`;
      el.style.color = '#000000';
      if (!el.classList.contains('square-checkbox') && !el.classList.contains('excel-var-chip')) el.style.backgroundColor = '';
    });
    page.querySelectorAll('[data-justify-mode]').forEach((blk) => applyThaiJustifyToBlock(blk, blk.dataset.justifyMode === 'full'));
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
  if (!cell) { alert('กรุณาคลิกในช่องตารางที่ต้องการเพิ่มแถวก่อน'); return; }
  const tr = cell.closest('tr'), table = cell.closest('table');
  if (!tr || !table) return;
  const newTr = tr.cloneNode(true);
  Array.from(newTr.cells).forEach((c, idx) => {
    if (c.tagName === 'TH') {
      const td = document.createElement('td');
      td.style.cssText = c.style.cssText; td.style.fontWeight = 'normal'; c.replaceWith(td); c = td;
    }
    c.classList.remove('active-free-cell');
    c.innerHTML = (idx === 0 && /^\d+$/.test((c.innerText || '').trim())) ? String(table.rows.length) : '&nbsp;';
  });
  if (tr.parentElement && tr.parentElement.tagName === 'THEAD') {
    let tbody = table.querySelector('tbody');
    if (!tbody) { tbody = document.createElement('tbody'); table.appendChild(tbody); }
    tbody.insertBefore(newTr, tbody.firstChild);
  } else {
    tr.parentElement.insertBefore(newTr, tr.nextSibling);
  }
  markManualLayoutDirty();
}

function tableDeleteRow() {
  if (!isWordEditMode) return;
  const cell = getCurrentTableCell();
  if (!cell) { alert('กรุณาคลิกในช่องตารางที่ต้องการลบแถวก่อน'); return; }
  const tr = cell.closest('tr'), table = cell.closest('table');
  if (!tr || !table || table.rows.length <= 1) { alert('ตารางต้องมีอย่างน้อย 1 แถว'); return; }
  tr.remove(); lastActiveTableCellEl = null; markManualLayoutDirty();
}

function tableAddColumn() {
  if (!isWordEditMode) return;
  const cell = getCurrentTableCell();
  if (!cell) { alert('กรุณาคลิกในช่องตารางที่ต้องการเพิ่มคอลัมน์ก่อน'); return; }
  const table = cell.closest('table');
  if (!table) return;
  const colIdx = cell.cellIndex;
  Array.from(table.rows).forEach((row, rIdx) => {
    const refCell = row.cells[colIdx] || row.cells[row.cells.length - 1];
    const isHeader = refCell && refCell.tagName === 'TH';
    const newCell = document.createElement(isHeader ? 'th' : 'td');
    newCell.style.cssText = refCell ? refCell.style.cssText : 'border:1px solid #000000; padding:4pt 6pt; color:#000000;';
    newCell.style.width = rIdx === 0 ? '14%' : '';
    newCell.innerHTML = isHeader ? 'หัวข้อใหม่' : '&nbsp;';
    if (refCell && refCell.nextSibling) row.insertBefore(newCell, refCell.nextSibling);
    else row.appendChild(newCell);
  });
  markManualLayoutDirty();
}

function tableDeleteColumn() {
  if (!isWordEditMode) return;
  const cell = getCurrentTableCell();
  if (!cell) { alert('กรุณาคลิกในช่องตารางที่ต้องการลบคอลัมน์ก่อน'); return; }
  const table = cell.closest('table');
  if (!table || (table.rows[0]?.cells.length || 0) <= 1) { alert('ตารางต้องมีอย่างน้อย 1 คอลัมน์'); return; }
  const colIdx = cell.cellIndex;
  Array.from(table.rows).forEach((row) => { if (row.cells[colIdx]) row.cells[colIdx].remove(); });
  lastActiveTableCellEl = null; markManualLayoutDirty();
}

function tableAdjustColumnWidth(deltaPct) {
  if (!isWordEditMode) return;
  const cell = getCurrentTableCell();
  if (!cell) { alert('กรุณาคลิกในคอลัมน์ที่ต้องการปรับความกว้างก่อน'); return; }
  const table = cell.closest('table');
  if (!table || !table.rows[0]) return;
  const headerCell = table.rows[0].cells[cell.cellIndex];
  if (!headerCell) return;
  const tblWidth = table.getBoundingClientRect().width || 600;
  let curPct = parseFloat(headerCell.style.width);
  if (!headerCell.style.width.includes('%') || !Number.isFinite(curPct)) curPct = Math.round((headerCell.getBoundingClientRect().width / tblWidth) * 100);
  headerCell.style.width = `${Math.max(4, Math.min(85, Math.round(curPct + deltaPct)))}%`;
  table.style.tableLayout = 'fixed';
  markManualLayoutDirty();
}

function tableAdjustCellPadding(deltaPt) {
  if (!isWordEditMode) return;
  const cell = getCurrentTableCell();
  if (!cell) { alert('กรุณาคลิกในตารางที่ต้องการปรับระยะความโปร่งก่อน'); return; }
  const table = cell.closest('table');
  if (!table) return;
  table.querySelectorAll('th, td').forEach((c) => {
    const nextPt = Math.max(1, Math.round((parseFloat(getComputedStyle(c).paddingTop) || 4) * 0.75) + deltaPt);
    c.style.paddingTop = `${nextPt}pt`; c.style.paddingBottom = `${nextPt}pt`;
  });
  markManualLayoutDirty();
}

function tableToggleBorders() {
  if (!isWordEditMode) return;
  const cell = getCurrentTableCell();
  if (!cell) { alert('กรุณาคลิกในตารางที่ต้องการเปิด/ปิดเส้นขอบก่อน'); return; }
  const table = cell.closest('table');
  if (!table) return;
  const firstCell = table.querySelector('th, td');
  const hasBorder = firstCell && getComputedStyle(firstCell).borderTopStyle !== 'none' && parseFloat(getComputedStyle(firstCell).borderTopWidth) > 0;
  table.querySelectorAll('th, td').forEach((c) => { c.style.border = hasBorder ? 'none' : '1px solid #000000'; });
  markManualLayoutDirty();
}

function insertNewEditableTable() {
  if (!isWordEditMode) return;
  const cfg = workingLayoutConfig;
  const tableHtml = `<table style="width:100%; table-layout:fixed; border-collapse:collapse; margin:8pt 0; font-size:${cfg.fontSizePt}pt; line-height:${cfg.lineHeight}; color:#000000;"><thead><tr><th style="border:1px solid #000000; padding:5pt; width:10%; text-align:center; font-weight:bold; color:#000000;">ที่</th><th style="border:1px solid #000000; padding:5pt; width:45%; text-align:center; font-weight:bold; color:#000000;">รายการ</th><th style="border:1px solid #000000; padding:5pt; width:45%; text-align:center; font-weight:bold; color:#000000;">หมายเหตุ</th></tr></thead><tbody><tr><td style="border:1px solid #000000; padding:4pt 6pt; text-align:center; color:#000000;">1</td><td style="border:1px solid #000000; padding:4pt 6pt; color:#000000;">&nbsp;</td><td style="border:1px solid #000000; padding:4pt 6pt; color:#000000;">&nbsp;</td></tr><tr><td style="border:1px solid #000000; padding:4pt 6pt; text-align:center; color:#000000;">2</td><td style="border:1px solid #000000; padding:4pt 6pt; color:#000000;">&nbsp;</td><td style="border:1px solid #000000; padding:4pt 6pt; color:#000000;">&nbsp;</td></tr></tbody></table><p data-free-block="1" style="margin:6pt 0 0 0; font-size:${cfg.fontSizePt}pt; color:#000000;">&nbsp;</p>`;
  const sel = window.getSelection();
  const anchorEl = sel && sel.rangeCount > 0 ? (sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode) : null;
  if (anchorEl && anchorEl.closest && anchorEl.closest('#a4PreviewRoot .a4-page')) insertHtmlAtCaret(tableHtml);
  else {
    const firstPage = document.querySelector('#a4PreviewRoot .a4-page');
    if (firstPage) { const div = document.createElement('div'); div.innerHTML = tableHtml; while (div.firstChild) firstPage.appendChild(div.firstChild); markManualLayoutDirty(); }
  }
}
// ==========================================
// 4. การแสดงผลกระดาษ A4 / ซองขาว (1, 2, 3, 4+ ซอง/หน้า), ล็อคพิมพ์ และส่งออก Word
// ==========================================

function renderGarudaHtml(sizeCm) {
  return `<img src="${GARUDA_SRC}" alt="ตราครุฑ" style="height:${sizeCm}cm; width:auto; display:block; margin:0 auto; object-fit:contain;" onerror="this.style.display='none'" />`;
}

function renderExternalPageHtml(tpl, vals, person, pageIdx = 0) {
  const cfg = workingLayoutConfig;
  const eff = getEffectiveValuesForPerson(vals, person);
  const sb = tpl.slotBindings || {};
  const docNumber = resolveTokens(sb.docNumber || eff.docNumber || '', eff, person, tpl);
  const agencyName = resolveTokens(eff.agencyName || '', eff, person, tpl);
  const agencyAddress = resolveTokens(eff.agencyAddress || '', eff, person, tpl);
  const docDate = resolveTokens(sb.docDate || eff.docDate || '', eff, person, tpl);
  const subject = resolveTokens(sb.subject || eff.subject || '', eff, person, tpl);
  const recipient = resolveTokens(sb.recipient || eff.recipient || '', eff, person, tpl);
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
      ${attachments ? `<div style="display:flex; align-items:flex-start; gap:${cfg.labelGapPx}px; margin-bottom:6pt;"><span style="white-space:nowrap;">สิ่งที่ส่งมาด้วย</span><div data-doc-region="attachments" style="flex:1;">${escapeHtml(attachments)}</div></div>` : ''}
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
  const sb = tpl.slotBindings || {};
  const department = resolveTokens(eff.department || eff.agencyName || '', eff, person, tpl);
  const docNumber = resolveTokens(sb.docNumber || eff.docNumber || '', eff, person, tpl);
  const docDate = resolveTokens(sb.docDate || eff.docDate || '', eff, person, tpl);
  const subject = resolveTokens(sb.subject || eff.subject || '', eff, person, tpl);
  const recipient = resolveTokens(sb.recipient || eff.recipient || '', eff, person, tpl);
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
      <div data-doc-region="subject" style="border-bottom:1px solid #000000; padding-bottom:4pt; margin-bottom:8pt; font-size:${cfg.fontSizePt}pt; color:#000000;"><b>เรื่อง</b>&nbsp;&nbsp;${escapeHtml(subject)}</div>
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

function renderEnvelopeBoxHtml(tpl, vals, schoolRow, slotIdx = 0) {
  const cfg = workingLayoutConfig;
  const fs = cfg.fontSizePt || 15;
  const lh = cfg.lineHeight || 1.22;
  const d = resolveEnvelopeSlotValues(tpl, vals, schoolRow);

  return `
  <div class="envelope-box" data-envelope-slot="${slotIdx}">
    <table data-env-top="1" style="width:100%; table-layout:fixed; border-collapse:collapse; color:#000000;">
      <tr>
        <td style="width:68%; vertical-align:top; padding:0 8pt 0 0; font-size:${fs}pt; line-height:${lh}; color:#000000;">
          <p data-free-block="1" data-env-role="senderName" style="margin:0; font-size:${fs}pt; line-height:${lh}; color:#000000;">${d.sName ? escapeHtml(d.sName) : '&nbsp;'}</p>
          <p data-free-block="1" data-env-role="senderAddress" style="margin:0; font-size:${fs}pt; line-height:${lh}; color:#000000;">${d.sAddr ? escapeHtml(d.sAddr) : '&nbsp;'}</p>
        </td>
        <td style="width:32%; vertical-align:top; text-align:right; padding:0;${d.permitText ? '' : ' visibility:hidden;'}">
          <table style="border-collapse:collapse; margin-left:auto;">
            <tr>
              <td style="border:1.3px solid #000000; padding:4pt 10pt; text-align:center; font-size:${Math.max(12.5, fs - 1)}pt; line-height:1.22; color:#000000;">
                <p data-free-block="1" data-env-role="permitBoxText" style="margin:0; text-align:center; font-size:${Math.max(12.5, fs - 1)}pt; line-height:1.22; color:#000000;">${d.permitText ? escapeHtml(d.permitText) : '&nbsp;'}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <table data-env-bottom="1" style="width:100%; table-layout:fixed; border-collapse:collapse; margin-top:6pt; color:#000000;">
      <tr>
        <td style="width:24%; padding:0;"></td>
        <td style="width:9%; vertical-align:top; padding:0 4pt 0 0; font-size:${fs}pt; line-height:${lh}; white-space:nowrap; color:#000000;">
          <p data-free-block="1" data-env-role="recLabel" style="margin:0; font-size:${fs}pt; line-height:${lh}; color:#000000;">เรียน</p>
        </td>
        <td style="width:67%; vertical-align:top; padding:0; font-size:${fs}pt; line-height:${lh}; color:#000000;">
          <p data-free-block="1" data-env-role="recTitle" style="margin:0; font-size:${fs}pt; line-height:${lh}; color:#000000;">${d.rTitle ? escapeHtml(d.rTitle) : '&nbsp;'}</p>
          <p data-free-block="1" data-env-role="recSchool" style="margin:0; font-size:${fs}pt; line-height:${lh}; color:#000000;${d.rSchool ? '' : ' display:none;'}">${d.rSchool ? escapeHtml(d.rSchool) : '&nbsp;'}</p>
          <p data-free-block="1" data-env-role="recAddress" style="margin:0; font-size:${fs}pt; line-height:${lh}; color:#000000;">${d.rAddr ? escapeHtml(d.rAddr) : '&nbsp;'}</p>
          <p data-free-block="1" data-env-role="recPhone" style="margin:0; font-size:${fs}pt; line-height:${lh}; color:#000000;${d.rPhone ? '' : ' display:none;'}">${d.rPhone ? escapeHtml(d.rPhone) : '&nbsp;'}</p>
        </td>
      </tr>
    </table>
  </div>`;
}

function renderEnvelopePageHtml(tpl, vals, schoolSlice, pageIdx = 0) {
  const cfg = workingLayoutConfig;
  const geom = getEffectivePageGeometry(tpl, cfg);
  const envGrid = getEnvelopeGridMetrics(cfg);
  const cls = [
    'a4-page',
    'a4-page-envelope',
    geom.isLandscape ? 'a4-page-landscape' : '',
    envGrid.perPage === 1 ? 'envelope-single' : '',
    cfg.envelopeShowBorder === false ? 'envelope-no-border' : ''
  ].filter(Boolean).join(' ');

  const totalSlots = envGrid.cols * envGrid.rows;
  const boxesHtml = [];
  for (let slotIdx = 0; slotIdx < totalSlots; slotIdx++) {
    const schoolRow = slotIdx < envGrid.perPage ? schoolSlice[slotIdx] : null;
    if (schoolRow) {
      boxesHtml.push(renderEnvelopeBoxHtml(tpl, vals, schoolRow, slotIdx));
    } else if (totalSlots > 1) {
      boxesHtml.push('<div class="envelope-box envelope-box-empty" style="visibility:hidden; border:none;"></div>');
    }
  }

  return `<div class="${cls}" data-page-type="envelope" data-orientation="${geom.orientation}" data-page-idx="${pageIdx}"><div class="envelope-sheet-grid">${boxesHtml.join('')}</div></div>`;
}

function renderFreePageHtml(tpl, vals, person, pageIdx = 0) {
  const cfg = workingLayoutConfig;
  const geom = getEffectivePageGeometry(tpl, cfg);
  const eff = getEffectiveValuesForPerson(vals, person);
  const subject = resolveTokens(eff.subject || tpl.name || '', eff, person, tpl);
  const paragraphs = getEffectiveParagraphs(tpl, eff, person);
  return `<div class="a4-page ${geom.isLandscape ? 'a4-page-landscape' : 'a4-page-external'}" data-page-type="free" data-orientation="${geom.orientation}" data-page-idx="${pageIdx}"><div>${subject ? `<p data-free-block="1" data-slot="subject_0" style="margin:0 0 10pt 0; font-weight:bold; font-size:${cfg.fontSizePt}pt; color:#000000;">${escapeHtml(subject)}</p>` : ''}<div data-doc-region="body">${paragraphs.map((p, i) => `<p data-free-block="1" data-slot="body_${i}" style="margin:0 0 ${cfg.paragraphGapPt}pt 0; text-indent:${cfg.indentMm}mm; font-size:${cfg.fontSizePt}pt; color:#000000;">${escapeHtml(p)}</p>`).join('')}</div></div></div>`;
}

function renderAttachmentPageHtml(tpl, vals, rows, pageIdx = 1) {
  const cfg = workingLayoutConfig;
  const attCols = getAttachmentColumns(tpl);
  const agencyName = resolveTokens(vals.agencyName || vals.department || '', vals, rows[0], tpl);
  const title = tpl.attachmentTitle || 'บัญชีรายชื่อนักศึกษาที่ขอตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษา';
  const effectiveRows = rows.length > 0 ? rows : [createEmptyRow()];
  const headersHtml = attCols.map((col) => `<th style="border:1px solid #000000; padding:5pt; ${col.width ? `width:${col.width}%;` : ''} text-align:center; font-weight:bold; color:#000000;">${escapeHtml(col.label)}</th>`).join('');
  const rowsHtml = effectiveRows.map((p, idx) => `<tr>${attCols.map((col) => `<td style="border:1px solid #000000; padding:4pt 6pt; text-align:${col.align || (col.key === '__index' || col.key === 'studentCode' ? 'center' : 'left')}; font-size:${cfg.fontSizePt}pt; line-height:${cfg.lineHeight}; color:#000000; word-wrap:break-word;">${escapeHtml(getAttachmentCellDisplayValue(p, col.key, idx))}</td>`).join('')}</tr>`).join('');
  return `<div class="a4-page a4-page-attachment" data-page-type="attachment" data-page-idx="${pageIdx}"><div data-doc-region="attachmentHeader" style="text-align:center; margin-bottom:10pt; line-height:1.35; color:#000000;"><div style="font-size:${cfg.fontSizePt}pt; font-weight:bold; color:#000000;">${escapeHtml(agencyName)}</div><div style="font-size:${cfg.fontSizePt}pt; font-weight:bold; color:#000000;">${escapeHtml(title)}</div></div><table style="width:100%; table-layout:fixed; border-collapse:collapse; margin-bottom:14pt; font-size:${cfg.fontSizePt}pt; line-height:${cfg.lineHeight}; color:#000000;"><thead><tr>${headersHtml}</tr></thead><tbody>${rowsHtml}</tbody></table><div data-doc-region="attachmentCheckboxes" style="padding-left:14mm; margin-bottom:18pt; font-size:${cfg.fontSizePt}pt; color:#000000;"><div style="display:flex; align-items:center; gap:12px; margin-bottom:6pt;"><span class="square-checkbox"></span><span>สำเร็จการศึกษาจริง และเป็นวุฒิการศึกษาที่ถูกต้องทุกรายการ จำนวน ............ ราย</span></div><div style="display:flex; align-items:center; gap:12px;"><span class="square-checkbox"></span><span>เป็นเอกสารที่ไม่ถูกต้อง จำนวน ............ ราย (โปรดระบุรายละเอียดในช่องหมายเหตุ)</span></div></div><div data-doc-region="attachmentVerified" style="margin-bottom:22pt; font-size:${cfg.fontSizePt}pt; color:#000000;">ตรวจสอบ และตรวจทานถูกต้องแล้ว</div><div data-doc-region="attachmentSigners" style="display:grid; grid-template-columns:20% 80%; margin-bottom:28pt; font-size:${cfg.fontSizePt}pt; line-height:1.4; color:#000000;"><div></div><div><div style="margin-bottom:16pt;"><div data-att-sign-line="1" data-pl="20%" data-mb="0pt" style="white-space:nowrap;">(ลงชื่อ) .................................................... นายทะเบียน</div><div data-att-sign-line="1" data-pl="calc(20% + 34pt)" data-mb="16pt" style="padding-left:34pt;">(..................................................)</div></div><div><div data-att-sign-line="1" data-pl="20%" data-mb="0pt" style="white-space:nowrap;">(ลงชื่อ) .................................................... หัวหน้าสถานศึกษา</div><div data-att-sign-line="1" data-pl="calc(20% + 34pt)" data-mb="0pt" style="padding-left:34pt;">(..................................................)</div></div></div></div><div data-doc-region="attachmentStampNote" style="text-align:center; font-size:${cfg.fontSizePt}pt; margin-top:20pt; color:#000000;">โปรดประทับตราสถาบันด้วยจึงสมบูรณ์</div></div>`;
}

function renderFreshPreviewFromTemplate() {
  const tpl = getActiveTemplate();
  if (!tpl) return;
  const pages = [];
  const geom = getEffectivePageGeometry(tpl, workingLayoutConfig);

  if (tpl.category === 'envelope') {
    const schools = getEnvelopeSchoolsList();
    const envGrid = getEnvelopeGridMetrics(workingLayoutConfig);
    const perPage = envGrid.perPage;
    for (let i = 0; i < schools.length; i += perPage) {
      pages.push(renderEnvelopePageHtml(tpl, fieldValues, schools.slice(i, i + perPage), pages.length));
    }
    document.getElementById('a4PreviewRoot').innerHTML = pages.join('');
    document.getElementById('previewMetaLabel').textContent =
      `${geom.label} · ${geom.isLandscape ? 'แนวนอน' : 'แนวตั้ง'} · ${schools.length} ซอง (${perPage} ซอง/หน้า) · ${pages.length} หน้า`;
    syncPageDomClassesOnly();
    updateWordEditStatusUI();
    return;
  }

  if (tpl.category === 'free') {
    if (printMode === 'individual' && peopleList.length > 0) peopleList.forEach((p) => pages.push(renderFreePageHtml(tpl, fieldValues, p, pages.length)));
    else pages.push(renderFreePageHtml(tpl, fieldValues, peopleList[0], pages.length));
  } else if (printMode === 'individual' && peopleList.length > 0) {
    peopleList.forEach((person) => {
      pages.push(tpl.category === 'memo' ? renderMemoPageHtml(tpl, fieldValues, person, pages.length) : renderExternalPageHtml(tpl, fieldValues, person, pages.length));
      if (includeAttachment) pages.push(renderAttachmentPageHtml(tpl, fieldValues, [person], pages.length));
    });
  } else {
    pages.push(tpl.category === 'memo' ? renderMemoPageHtml(tpl, fieldValues, peopleList[0], pages.length) : renderExternalPageHtml(tpl, fieldValues, peopleList[0], pages.length));
    if (includeAttachment) pages.push(renderAttachmentPageHtml(tpl, fieldValues, peopleList, pages.length));
  }
  document.getElementById('a4PreviewRoot').innerHTML = pages.join('');
  document.getElementById('previewMetaLabel').textContent = `${geom.label} · ${peopleList.length} รายชื่อ · ${pages.length} หน้า`;
  syncPageDomClassesOnly();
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
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      } catch { resolve(''); }
    };
    img.onerror = () => resolve('');
    img.src = GARUDA_SRC;
  });
}

function convertEnvelopePageForWord(pageClone, cfg, geom) {
  const boxes = Array.from(pageClone.querySelectorAll('.envelope-box:not(.envelope-box-empty)'));
  if (boxes.length === 0) return pageClone.innerHTML;
  const envGrid = getEnvelopeGridMetrics(cfg);
  const borderCss = cfg.envelopeShowBorder === false ? 'border:none;' : 'border:1.5px solid #000000;';
  const padCss = cfg.envelopeShowBorder === false ? 'padding:0;' : `padding:${envGrid.boxPadCss};`;
  const availHCm = Math.max(4, (geom.heightMm / 10) - cfg.marginTopCm - cfg.marginBottomCm - 0.4);
  const rowHCm = (availHCm / Math.max(1, envGrid.rows)).toFixed(1);

  if (envGrid.cols === 1) {
    return boxes.map((box, idx) => {
      const gapRow = idx < boxes.length - 1 ? '<p style="margin:0; font-size:6pt; line-height:0.4cm;">&nbsp;</p>' : '';
      return `<table style="width:100%; border-collapse:collapse; ${borderCss} height:${rowHCm}cm; font-family:'TH Sarabun New','Sarabun',sans-serif; font-size:${cfg.fontSizePt}pt;"><tr style="height:${rowHCm}cm;"><td style="${borderCss} ${padCss} vertical-align:middle; color:#000000;">${box.innerHTML}</td></tr></table>${gapRow}`;
    }).join('\n');
  }

  const trs = [];
  for (let i = 0; i < boxes.length; i += envGrid.cols) {
    const tds = [];
    for (let c = 0; c < envGrid.cols; c++) {
      const b = boxes[i + c];
      const wPct = Math.floor(100 / envGrid.cols);
      tds.push(`<td style="width:${wPct}%; ${b ? borderCss : 'border:none;'} ${padCss} vertical-align:middle; color:#000000;">${b ? b.innerHTML : '&nbsp;'}</td>`);
    }
    trs.push(`<tr style="height:${rowHCm}cm;">${tds.join('')}</tr>`);
  }
  return `<table style="width:100%; table-layout:fixed; border-collapse:separate; border-spacing:4mm; font-family:'TH Sarabun New','Sarabun',sans-serif; font-size:${cfg.fontSizePt}pt;">${trs.join('')}</table>`;
}

async function exportToWordDoc() {
  const tpl = getActiveTemplate();
  if (!tpl) return;
  const cfg = workingLayoutConfig;
  const geom = getEffectivePageGeometry(tpl, cfg);
  const garudaDataUrl = await loadGarudaDataUrl();

  const clone = document.getElementById('a4PreviewRoot').cloneNode(true);
  clone.querySelectorAll('.active-free-line').forEach((el) => el.classList.remove('active-free-line'));
  clone.querySelectorAll('.active-free-cell').forEach((el) => el.classList.remove('active-free-cell'));
  if (garudaDataUrl) clone.querySelectorAll('img').forEach((img) => img.setAttribute('src', garudaDataUrl));

  const pages = Array.from(clone.querySelectorAll('.a4-page'));
  const pagesHtml = pages.map((page, idx) => {
    page.removeAttribute('contenteditable');
    page.classList.remove('is-word-editing');
    page.style.width = '100%'; page.style.minHeight = 'auto'; page.style.height = 'auto';
    page.style.padding = '0'; page.style.margin = '0'; page.style.boxShadow = 'none'; page.style.color = '#000000';
    const bodyContent = page.getAttribute('data-page-type') === 'envelope' ? convertEnvelopePageForWord(page, cfg, geom) : page.innerHTML;
    const pageBreak = idx < pages.length - 1 ? '<br clear="all" style="page-break-before:always; mso-break-type:section-break;" />' : '';
    return `<div style="font-family:'TH Sarabun New','Sarabun',sans-serif; font-size:${cfg.fontSizePt}pt; line-height:${cfg.lineHeight}; color:#000000;">${bodyContent}</div>${pageBreak}`;
  }).join('\n');

  const pageSizeDecl = `size: ${geom.widthMm}mm ${geom.heightMm}mm;${geom.isLandscape ? ' mso-page-orientation: landscape;' : ''}`;
  const wordHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8" /><title>${escapeHtml(tpl.shortName || tpl.name)}</title><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom><w:DoNotOptimizeForBrowser/></w:WordDocument></xml><![endif]--><style>@page WordSection1 { ${pageSizeDecl} margin: ${cfg.marginTopCm}cm ${cfg.marginRightCm}cm ${cfg.marginBottomCm}cm ${cfg.marginLeftCm}cm; mso-header-margin: 1.25cm; mso-footer-margin: 1.25cm; mso-paper-source: 0; } div.WordSection1 { page: WordSection1; } body, p, td, th, div, span { font-family: 'TH Sarabun New', 'TH SarabunPSK', 'Sarabun', sans-serif; font-size: ${cfg.fontSizePt}pt; line-height: ${cfg.lineHeight}; color: #000000; } .doc-indent, .doc-indent-singleline { text-indent: ${cfg.indentMm}mm; } table { border-collapse: collapse; }</style></head><body><div class="WordSection1">${pagesHtml}</div></body></html>`;
  const blob = new Blob(['\ufeff', wordHtml], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(tpl.shortName || tpl.name || 'document').replace(/[\\/:*?"<>|]/g, '_')}.doc`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
}

function freezeScreenLinesForPrint() {
  if (printFrozenSnapshots) return;
  const pages = Array.from(document.querySelectorAll('#a4PreviewRoot .a4-page'));
  if (pages.length === 0) return;
  printFrozenSnapshots = pages.map((p) => p.innerHTML);

  pages.forEach((pageEl) => {
    if (pageEl.getAttribute('data-page-type') === 'envelope') return;
    const actualScale = Math.max(0.2, pageEl.getBoundingClientRect().width / Math.max(1, pageEl.offsetWidth));

    pageEl.querySelectorAll('p, [data-free-block="1"]').forEach((blk) => {
      if (blk.closest('table') || blk.querySelector('span[data-jline]') || blk.querySelector('span[data-print-line]')) return;
      if (!(blk.innerText || '').trim()) return;
      const cs = getComputedStyle(blk);
      const fullAvailPx = blk.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
      const firstLineAvailPx = fullAvailPx - (parseFloat(cs.textIndent) || 0);
      const lineJumpThreshold = Math.max(6, (parseFloat(cs.fontSize) || 21.3) * 0.45 * actualScale);

      const walker = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT, null);
      const textNodes = [];
      let tn;
      while ((tn = walker.nextNode())) { if (tn.nodeValue && tn.nodeValue.length > 0) textNodes.push(tn); }
      if (textNodes.length === 0) return;

      const seg = (typeof Intl !== 'undefined' && Intl.Segmenter) ? new Intl.Segmenter('th', { granularity: 'grapheme' }) : null;
      const graphemes = [];
      textNodes.forEach((node) => {
        const val = node.nodeValue;
        if (seg) for (const part of seg.segment(val)) graphemes.push({ node, start: part.index, end: part.index + part.segment.length, text: part.segment });
        else { let idx = 0; for (const ch of val) { graphemes.push({ node, start: idx, end: idx + ch.length, text: ch }); idx += ch.length; } }
      });

      const lines = [];
      let curLine = { graphemes: [], hardBreakAfter: false };
      let curTop = null;
      const mr = document.createRange();
      for (let i = 0; i < graphemes.length; i++) {
        const g = graphemes[i];
        if (g.text === '\n' || g.text === '\r') { curLine.hardBreakAfter = true; lines.push(curLine); curLine = { graphemes: [], hardBreakAfter: false }; curTop = null; continue; }
        mr.setStart(g.node, g.start); mr.setEnd(g.node, g.end);
        const rect = mr.getBoundingClientRect();
        if (rect.height > 1 && rect.width > 0.1) {
          if (curTop === null) curTop = rect.top;
          else if ((rect.top - curTop) > lineJumpThreshold) { lines.push(curLine); curLine = { graphemes: [], hardBreakAfter: false }; curTop = rect.top; }
        }
        curLine.graphemes.push(g);
      }
      if (curLine.graphemes.length > 0) lines.push(curLine);
      if (lines.length <= 1) return;

      const specs = lines.map((line, idx) => {
        const gs = line.graphemes.slice();
        if (idx > 0 && !lines[idx - 1].hardBreakAfter) while (gs.length > 0 && /^[\s\u00a0]+$/.test(gs[0].text)) gs.shift();
        while (gs.length > 0 && /^[\s\u00a0]+$/.test(gs[gs.length - 1].text)) gs.pop();
        const addBrAfter = (!line.hardBreakAfter && idx < lines.length - 1);
        if (gs.length === 0) return { valid: false, addBrAfter };
        const firstG = gs[0], lastG = gs[gs.length - 1];
        let tightenPt = 0;
        const lr = document.createRange();
        lr.setStart(firstG.node, firstG.start); lr.setEnd(lastG.node, lastG.end);
        const rects = Array.from(lr.getClientRects()).filter((rt) => rt.width > 0.1 && rt.height > 1);
        if (rects.length > 0 && gs.length > 1) {
          const lineW = (Math.max(...rects.map((rt) => rt.right)) - Math.min(...rects.map((rt) => rt.left))) / actualScale;
          const targetW = (idx === 0) ? firstLineAvailPx : fullAvailPx;
          if (lineW > targetW - 1.5) tightenPt = Math.max(-0.5, Math.round((-((lineW - (targetW - 1.5)) / (gs.length - 1)) * 0.75) * 1000) / 1000);
        }
        return { valid: true, startNode: firstG.node, startOffset: firstG.start, endNode: lastG.node, endOffset: lastG.end, tightenPt, addBrAfter };
      });

      for (let i = specs.length - 1; i >= 0; i--) {
        const sp = specs[i];
        if (!sp.valid) continue;
        try {
          const r = document.createRange();
          r.setStart(sp.startNode, sp.startOffset); r.setEnd(sp.endNode, sp.endOffset);
          const span = document.createElement('span');
          span.setAttribute('data-print-line', '1');
          span.style.whiteSpace = 'nowrap';
          if (sp.tightenPt < 0) span.style.letterSpacing = `${sp.tightenPt}pt`;
          span.appendChild(r.extractContents());
          r.insertNode(span);
          if (sp.addBrAfter) { const br = document.createElement('br'); br.setAttribute('data-print-br', '1'); span.after(br); }
        } catch { /* ignore */ }
      }
    });
  });
}

function unfreezeScreenLinesAfterPrint() {
  if (!printFrozenSnapshots) return;
  Array.from(document.querySelectorAll('#a4PreviewRoot .a4-page')).forEach((p, idx) => {
    if (printFrozenSnapshots[idx] !== undefined) p.innerHTML = printFrozenSnapshots[idx];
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
  setTimeout(() => { unfreezeScreenLinesAfterPrint(); if (wasEditing) updateWordEditStatusUI(); }, 300);
}

function renderPreview(forceFresh = false, ignoreSaved = false) {
  const tpl = getActiveTemplate();
  if (!tpl) return;
  const savedHtml = (!forceFresh && !ignoreSaved) ? (tpl.savedFormHtml || getSavedPagesMap()[tpl.id]?.html || '') : '';
  if (savedHtml) {
    const root = document.getElementById('a4PreviewRoot');
    root.innerHTML = savedHtml;
    isManualLayoutActive = true;
    const totalPages = root.querySelectorAll('.a4-page').length;
    const geom = getEffectivePageGeometry(tpl, workingLayoutConfig);
    document.getElementById('previewMetaLabel').textContent = `${geom.label} · ${peopleList.length} รายชื่อ · ${totalPages} หน้า (ล็อคฟอร์มที่บันทึกไว้)`;
    syncPageDomClassesOnly();
    updateWordEditStatusUI();
    return;
  }
  isManualLayoutActive = false;
  renderFreshPreviewFromTemplate();
  if (!forceFresh && tpl.customLineStyles && Object.keys(tpl.customLineStyles).length > 0) {
    const root = document.getElementById('a4PreviewRoot');
    Object.keys(tpl.customLineStyles).forEach((slot) => {
      const el = root.querySelector(`[data-slot="${slot}"]`);
      if (el && tpl.customLineStyles[slot]) el.setAttribute('style', tpl.customLineStyles[slot]);
    });
  }
}

// ==========================================
// 5. การเลือกงาน, แบบฟอร์ม และช่องกรอกฝั่งซ้าย
// ==========================================

function getWorkGroups() {
  return (siteConfig && Array.isArray(siteConfig.workGroups) && siteConfig.workGroups.length > 0) ? siteConfig.workGroups : DEFAULT_WORK_GROUPS;
}

function getWorkGroupById(wgId) {
  const groups = getWorkGroups();
  return groups.find((w) => w.id === wgId) || groups[0];
}

function getTemplatesInWorkGroup(wgId) {
  return templates.filter((t) => (t.workGroupId || 'work-qualification') === wgId);
}

function renderWorkGroupDropdowns() {
  const groups = getWorkGroups();
  const optionsHtml = groups.map((w) => `<option value="${escapeHtml(w.id)}">${escapeHtml((w.icon || '📁') + ' ' + w.name)}</option>`).join('');
  const wgSelect = document.getElementById('workGroupSelect');
  if (wgSelect) {
    wgSelect.innerHTML = optionsHtml;
    if (!groups.some((w) => w.id === activeWorkGroupId)) activeWorkGroupId = groups[0].id;
    wgSelect.value = activeWorkGroupId;
  }
  const newTplWg = document.getElementById('newTplWorkGroup');
  if (newTplWg) { newTplWg.innerHTML = optionsHtml; newTplWg.value = activeWorkGroupId; }
  const btnWgSelect = document.getElementById('btnTargetWgSelect');
  if (btnWgSelect) btnWgSelect.innerHTML = optionsHtml;
}

function renderTemplateDropdown() {
  const select = document.getElementById('templateSelect');
  const btnSelect = document.getElementById('btnTargetTplSelect');
  const filtered = getTemplatesInWorkGroup(activeWorkGroupId);
  if (select) {
    if (filtered.length === 0) select.innerHTML = '<option value="">(ยังไม่มีเอกสารในงานนี้ — แอดมินเพิ่มได้ในจัดการฟอร์ม)</option>';
    else {
      select.innerHTML = filtered.map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}</option>`).join('');
      if (filtered.some((t) => t.id === activeTemplateId)) select.value = activeTemplateId;
    }
  }
  if (btnSelect) {
    btnSelect.innerHTML = templates.map((t) => `<option value="${escapeHtml(t.id)}">[${escapeHtml(getWorkGroupById(t.workGroupId).name)}] ${escapeHtml(t.shortName || t.name)}</option>`).join('');
  }
}

function selectWorkGroup(wgId) {
  if (!getWorkGroups().some((w) => w.id === wgId)) return;
  activeWorkGroupId = wgId;
  const wgSelect = document.getElementById('workGroupSelect');
  if (wgSelect) wgSelect.value = wgId;
  renderTemplateDropdown();
  const inGroup = getTemplatesInWorkGroup(wgId);
  if (inGroup.length > 0) selectTemplate(inGroup[0].id);
  else {
    document.getElementById('a4PreviewRoot').innerHTML = `<div class="a4-page a4-page-external flex items-center justify-center text-center p-10"><div class="space-y-2 text-slate-500"><div class="text-lg font-bold">ยังไม่มีเอกสารในงาน "${escapeHtml(getWorkGroupById(wgId).name)}"</div><div class="text-sm">แอดมินสามารถกดปุ่ม <b>"+ งาน/เอกสาร"</b> หรือ <b>"จัดการฟอร์ม (.json)"</b> เพื่อสร้างแบบฟอร์มใหม่ในงานนี้ได้เลยครับ</div></div></div>`;
  }
}

function renderDynamicFields() {
  const tpl = getActiveTemplate();
  const container = document.getElementById('dynamicFieldsContainer');
  if (!tpl || !container) return;
  const isEnvelope = tpl.category === 'envelope';
  document.getElementById('bodyEditorWrap')?.classList.toggle('hidden', isEnvelope);
  document.getElementById('standardPrintOptions')?.classList.toggle('hidden', isEnvelope);
  document.getElementById('envelopeOptionsRow')?.classList.toggle('hidden', !isEnvelope);

  container.innerHTML = (tpl.fields || []).map((f) => f.type === 'textarea'
    ? `<div><label class="block text-[11px] font-medium text-slate-700 mb-1">${escapeHtml(f.label)}</label><textarea data-field-key="${escapeHtml(f.key)}" rows="2" class="w-full text-xs bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"></textarea></div>`
    : `<div><label class="block text-[11px] font-medium text-slate-700 mb-1">${escapeHtml(f.label)}</label><input data-field-key="${escapeHtml(f.key)}" type="text" class="w-full text-xs bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600" /></div>`
  ).join('');

  container.querySelectorAll('[data-field-key]').forEach((el) => {
    const key = el.getAttribute('data-field-key');
    el.value = fieldValues[key] ?? '';
    el.addEventListener('input', () => {
      fieldValues[key] = el.value;
      if (autoBodySync && tpl.category !== 'envelope') {
        customBodyText = buildAutoBodyText(tpl, fieldValues, peopleList[0]);
        document.getElementById('customBodyTextarea').value = customBodyText;
      }
      setFormSaveStatus('dirty');
      if (tpl.category === 'envelope') {
        if (isManualLayoutActive || isWordEditMode) document.querySelectorAll('#a4PreviewRoot .a4-page[data-page-type="envelope"]').forEach((p) => updatePage1DataFromSidebar(p, tpl, fieldValues, peopleList[0]));
        else renderFreshPreviewFromTemplate();
      } else if (isManualLayoutActive || isWordEditMode) {
        document.querySelectorAll('#a4PreviewRoot .a4-page[data-page-type="external"], #a4PreviewRoot .a4-page[data-page-type="memo"]').forEach((p, idx) => {
          updatePage1DataFromSidebar(p, tpl, fieldValues, printMode === 'individual' ? (peopleList[idx] || peopleList[0]) : peopleList[0]);
        });
      } else renderFreshPreviewFromTemplate();
    });
  });
}

function selectTemplate(tplId) {
  const tpl = templates.find((t) => t.id === tplId) || templates[0];
  if (!tpl) return;
  activeTemplateId = tpl.id;
  if (tpl.workGroupId && tpl.workGroupId !== activeWorkGroupId) {
    activeWorkGroupId = tpl.workGroupId;
    const wgSelect = document.getElementById('workGroupSelect');
    if (wgSelect) wgSelect.value = activeWorkGroupId;
    renderTemplateDropdown();
  }
  const select = document.getElementById('templateSelect');
  if (select) select.value = tpl.id;

  lastActiveBlockEl = null; lastActiveTableCellEl = null;
  workingLayoutConfig = getTemplateLayoutConfig(tpl);
  applyLayoutStylesToDocument(workingLayoutConfig);
  syncLayoutPanelInputs();

  fieldValues = {};
  (tpl.fields || []).forEach((f) => { fieldValues[f.key] = f.defaultValue ?? ''; });
  includeAttachment = Boolean(tpl.includeAttachmentList);
  includeCopyStamp = Boolean(tpl.includeCopyStampDefault);
  const attChk = document.getElementById('includeAttachmentChk'); if (attChk) attChk.checked = includeAttachment;
  const copyChk = document.getElementById('includeCopyStampChk'); if (copyChk) copyChk.checked = includeCopyStamp;

  autoBodySync = true;
  const autoChk = document.getElementById('autoBodySyncChk'); if (autoChk) autoChk.checked = true;
  customBodyText = buildAutoBodyText(tpl, fieldValues, peopleList[0]);
  const bodyArea = document.getElementById('customBodyTextarea'); if (bodyArea) bodyArea.value = customBodyText;

  const savedAt = getSavedPagesMap()[tpl.id]?.savedAt;
  const hasSaved = Boolean(tpl.savedFormHtml || getSavedPagesMap()[tpl.id]?.html);
  isWordEditMode = !hasSaved;

  renderDynamicFields();
  renderPeoplePreview();
  renderPreview(false, false);

  if (hasSaved) setFormSaveStatus('saved', savedAt ? `🔒 ล็อคฟอร์มที่บันทึกแล้ว (${savedAt})` : '🔒 ล็อคฟอร์มที่บันทึกแล้ว');
  else setFormSaveStatus('ready', '🔓 จัดอิสระทั้งหน้า (กด "💾 บันทึกฟอร์ม" เพื่อล็อค)');
  setDataApplyStatus('');
  updateWordCharStatusUI(null);
  if (isAdminMode) renderAdminColumnsList();
}

// ==========================================
// 6. ตารางรายชื่อ Excel + Auto-Detect + Mapping
// ==========================================

function createEmptyRow() {
  return {
    prefix: '', firstName: '', lastName: '', recipient: '', subject: '',
    studentCode: '', qualification: '', graduationYear: '', previousSchool: '',
    schoolAddress: '', schoolPhone: '', note: '', customData: {}, rawRow: {}
  };
}

function getRowCellValue(person, colKey) {
  if (!person) return '';
  if (MASTER_COLUMNS.some((c) => c.key === colKey)) return person[colKey] || '';
  return (person.customData && person.customData[colKey]) || '';
}

function setRowCellValue(person, colKey, value) {
  if (!person) return;
  if (MASTER_COLUMNS.some((c) => c.key === colKey)) person[colKey] = value;
  else { if (!person.customData) person.customData = {}; person.customData[colKey] = value; }
}

function guessSystemKeyFromHeader(hdr) {
  const h = String(hdr || '').trim();
  if (!h || h === 'ที่' || h === 'ลำดับ' || h === '#') return '__skip';
  if (/^คำนำหน้า/.test(h)) return 'prefix';
  if (/^ชื่อ-?นามสกุล|^ชื่อ\s*-?\s*สกุล/.test(h)) return '__fullName';
  if (/สถานศึกษา|โรงเรียน/.test(h) && !/ที่อยู่|เบอร์|โทร/.test(h)) return 'previousSchool';
  if (/^ที่อยู่/.test(h)) return 'schoolAddress';
  if (/เบอร์|โทร/.test(h)) return 'schoolPhone';
  if (/^ชื่อ/.test(h)) return 'firstName';
  if (/^นามสกุล|^สกุล/.test(h)) return 'lastName';
  if (/^เรียน/.test(h)) return 'recipient';
  if (/^เรื่อง/.test(h)) return 'subject';
  if (/^รหัส/.test(h)) return 'studentCode';
  if (/^วุฒิ|^ระดับ/.test(h)) return 'qualification';
  if (/^ปี/.test(h)) return 'graduationYear';
  if (/^หมายเหตุ/.test(h)) return 'note';
  return `__custom:${h}`;
}

function mapRawRowToPerson(raw, tpl) {
  const item = createEmptyRow();
  item.rawRow = {};
  const colMap = (tpl && tpl.excelColumnMap) || {};
  const tplCols = (tpl && tpl.tableColumns) || MASTER_COLUMNS;

  Object.keys(raw).forEach((hdr) => {
    const h = hdr.trim();
    const val = String(raw[hdr] ?? '').trim();
    if (!h) return;
    item.rawRow[h] = val;
    item.customData[h] = val;

    let targetKey = colMap[h] || guessSystemKeyFromHeader(h);
    if (targetKey === '__skip') return;

    if (targetKey === '__fullName') {
      const sp = splitThaiFullName(val);
      if (!item.prefix) item.prefix = sp.prefix;
      if (!item.firstName) item.firstName = sp.firstName;
      if (!item.lastName) item.lastName = sp.lastName;
    } else if (targetKey.startsWith('__custom:')) {
      const customKey = targetKey.slice('__custom:'.length);
      const matchedCol = tplCols.find((c) => c.label === customKey || c.key === customKey);
      setRowCellValue(item, matchedCol ? matchedCol.key : customKey, val);
    } else {
      setRowCellValue(item, targetKey, val);
    }
  });
  return item;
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
    const fullName = getPersonFullName(p) || p.previousSchool || p.recipient || '(ไม่ระบุชื่อ)';
    const subParts = [p.studentCode ? `รหัส ${p.studentCode}` : '', p.previousSchool || '', p.recipient || '', p.schoolPhone || ''].filter(Boolean).join(' · ');
    return `<div class="px-2.5 py-1.5 text-xs flex items-center justify-between gap-2 hover:bg-blue-50/50"><div class="min-w-0"><div class="font-medium text-slate-800 truncate">${idx + 1}. ${escapeHtml(fullName).replace(/&nbsp;/g, ' ')}</div>${subParts ? `<div class="text-[11px] text-slate-500 truncate">${escapeHtml(subParts).replace(/&nbsp;/g, ' ')}</div>` : ''}</div></div>`;
  }).join('');
}

function updateExcelRowCount() {
  const el = document.getElementById('excelModalRowCount');
  const badge = document.getElementById('excelUnsavedBadge');
  if (el) el.textContent = `จำนวนทั้งหมด ${draftPeopleList.length} แถว`;
  if (badge) badge.classList.toggle('hidden', !excelHasUnsavedChanges);
}

function renderFullExcelTable() {
  const tpl = getActiveTemplate();
  const cols = (tpl && tpl.tableColumns) || MASTER_COLUMNS;
  const thead = document.getElementById('fullExcelHead');
  const tbody = document.getElementById('fullExcelBody');
  if (!thead || !tbody) return;

  thead.innerHTML = `<tr><th class="border border-slate-300 px-2 py-2 text-center w-12 text-xs font-bold">#</th>${cols.map((c) => `<th class="border border-slate-300 px-2.5 py-2 text-left text-xs font-bold whitespace-nowrap">${escapeHtml(c.label)}</th>`).join('')}<th class="border border-slate-300 px-2 py-2 text-center w-14 text-xs font-bold">ลบ</th></tr>`;
  tbody.innerHTML = draftPeopleList.map((person, rIdx) => `<tr class="hover:bg-slate-50"><td class="border border-slate-200 text-center text-xs text-slate-500 font-mono bg-slate-50">${rIdx + 1}</td>${cols.map((col, cIdx) => `<td class="border border-slate-200 p-0"><input type="text" data-row="${rIdx}" data-col="${cIdx}" data-key="${escapeHtml(col.key)}" /></td>`).join('')}<td class="border border-slate-200 text-center p-1"><button type="button" data-del-row="${rIdx}" class="text-rose-600 hover:bg-rose-50 px-2 py-1 rounded font-bold cursor-pointer" title="ลบแถวนี้">&times;</button></td></tr>`).join('');

  tbody.querySelectorAll('input').forEach((inp) => {
    const rIdx = parseInt(inp.getAttribute('data-row'), 10);
    const key = inp.getAttribute('data-key');
    inp.value = getRowCellValue(draftPeopleList[rIdx], key);
    inp.addEventListener('input', () => { setRowCellValue(draftPeopleList[rIdx], key, inp.value); excelHasUnsavedChanges = true; updateExcelRowCount(); });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const cIdx = parseInt(inp.getAttribute('data-col'), 10);
        if (rIdx === draftPeopleList.length - 1) { draftPeopleList.push(createEmptyRow()); excelHasUnsavedChanges = true; renderFullExcelTable(); }
        tbody.querySelector(`input[data-row="${rIdx + 1}"][data-col="${cIdx}"]`)?.focus();
      }
    });
  });

  tbody.querySelectorAll('[data-del-row]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draftPeopleList.splice(parseInt(btn.getAttribute('data-del-row'), 10), 1);
      if (draftPeopleList.length === 0) draftPeopleList.push(createEmptyRow());
      excelHasUnsavedChanges = true; renderFullExcelTable();
    });
  });
  updateExcelRowCount();
}

function openExcelModal() {
  const tpl = getActiveTemplate();
  draftPeopleList = JSON.parse(JSON.stringify(peopleList.length > 0 ? peopleList : [createEmptyRow()]));
  excelHasUnsavedChanges = false; excelModalOpen = true;
  document.getElementById('excelModalTplName').textContent = tpl ? (tpl.shortName || tpl.name) : '';
  renderFullExcelTable();
  const modal = document.getElementById('excelModal');
  modal.classList.remove('hidden'); modal.classList.add('flex');
}

function closeExcelModal(force = false) {
  if (!force && excelHasUnsavedChanges && !confirm('มีการแก้ไขรายชื่อที่ยังไม่ได้บันทึก ต้องการปิดหน้าต่างโดยไม่บันทึกใช่หรือไม่?')) return;
  excelModalOpen = false;
  const modal = document.getElementById('excelModal');
  modal.classList.add('hidden'); modal.classList.remove('flex');
}

function saveExcelModalChanges() {
  const cleaned = draftPeopleList.filter((row) => MASTER_COLUMNS.some((c) => String(row[c.key] || '').trim() !== '') || (row.customData && Object.values(row.customData).some((v) => String(v || '').trim() !== '')));
  peopleList = cleaned.length > 0 ? cleaned : [createEmptyRow()];
  savePeopleLocal(); renderPeoplePreview(); excelHasUnsavedChanges = false; closeExcelModal(true);
  setDataApplyStatus(`🟡 บันทึกรายชื่อในตารางแล้ว (${peopleList.length} รายชื่อ) — กด "📥 นำเข้าข้อมูลลงฟอร์ม" เพื่อเติมลงกระดาษ`, true);
}

function splitThaiFullName(fullText) {
  const s = String(fullText || '').trim().replace(/\s+/g, ' ');
  if (!s) return { prefix: '', firstName: '', lastName: '' };
  const prefixes = ['ว่าที่ร้อยตรี', 'ว่าที่ ร.ต.', 'เด็กหญิง', 'เด็กชาย', 'นางสาว', 'ด.ญ.', 'ด.ช.', 'นาย', 'นาง', 'น.ส.'];
  let prefix = '', rest = s;
  for (const p of prefixes) { if (rest.startsWith(p)) { prefix = p; rest = rest.slice(p.length).trim(); break; } }
  const parts = rest.split(' ').filter(Boolean);
  return { prefix, firstName: parts[0] || '', lastName: parts.slice(1).join(' ') };
}

function handleExcelFileUpload(file, applyDirectly = true, onHeadersLoaded = null) {
  if (!file || typeof XLSX === 'undefined') { alert('ไม่พบไลบรารีอ่านไฟล์ Excel (SheetJS)'); return; }
  const reader = new FileReader();
  reader.onload = (evt) => {
    try {
      const wb = XLSX.read(new Uint8Array(evt.target.result), { type: 'array' });
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
      if (!Array.isArray(rows) || rows.length === 0) { alert('ไม่พบข้อมูลในไฟล์ Excel'); return; }

      const headersFound = [];
      rows.forEach((raw) => Object.keys(raw).forEach((k) => {
        const tk = k.trim();
        if (tk && !tk.startsWith('__EMPTY') && !headersFound.includes(tk)) headersFound.push(tk);
      }));
      lastExcelHeaders = headersFound;
      saveExcelHeadersLocal();

      const tpl = getActiveTemplate();
      const imported = rows.map((raw) => mapRawRowToPerson(raw, tpl));

      if (applyDirectly) {
        peopleList = imported;
        savePeopleLocal();
        renderPeoplePreview();
        renderExcelVarButtons();
        setDataApplyStatus(`🟡 อ่านไฟล์ Excel สำเร็จ (${peopleList.length} รายชื่อ) — กด "📥 นำเข้าข้อมูลลงฟอร์ม" ด้านล่างได้เลย`, true);
      } else {
        draftPeopleList = imported;
        excelHasUnsavedChanges = true;
        renderFullExcelTable();
      }
      if (typeof onHeadersLoaded === 'function') onHeadersLoaded(headersFound);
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
  const sampleRow = cols.map((c) => {
    const m = { prefix: 'เด็กหญิง', firstName: 'ณัฐมน', lastName: 'ขันธสิทธิ์', recipient: 'ผู้อำนวยการวิทยาลัยเทคโนโลยีทักษิณาบริหารธุรกิจ', subject: 'ขอความอนุเคราะห์ตรวจสอบวุฒิการศึกษา', studentCode: '9318', qualification: 'ประถมศึกษา', graduationYear: '2567', previousSchool: 'วิทยาลัยเทคโนโลยีทักษิณาบริหารธุรกิจ', schoolAddress: 'เลขที่ 850 ถนนรามอินทรา กม.12 แขวงคันนายาว เขตคันนายาว กรุงเทพฯ 10230', schoolPhone: '02-517-3999' };
    return m[c.key] || '';
  });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([cols.map((c) => c.label), sampleRow]), 'รายชื่อ');
  XLSX.writeFile(wb, 'ตัวอย่างตารางรายชื่อ_สกร.xlsx');
}

function exportCurrentExcel(sourceList) {
  if (typeof XLSX === 'undefined') return;
  const tpl = getActiveTemplate();
  const cols = (tpl && tpl.tableColumns) || MASTER_COLUMNS;
  const list = sourceList || peopleList;
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([cols.map((c) => c.label), ...list.map((row) => cols.map((c) => getRowCellValue(row, c.key)))]), 'รายชื่อ');
  XLSX.writeFile(wb, `${(tpl?.shortName || 'รายชื่อ').replace(/[\\/:*?"<>|]/g, '_')}.xlsx`);
}

function openPasteModal() {
  const tpl = getActiveTemplate();
  document.getElementById('pasteColumnHint').textContent = ((tpl && tpl.tableColumns) || MASTER_COLUMNS).map((c) => c.label).join(' | ');
  document.getElementById('pasteRawTextarea').value = '';
  const modal = document.getElementById('pasteModal');
  modal.classList.remove('hidden'); modal.classList.add('flex');
}

function closePasteModal() {
  const modal = document.getElementById('pasteModal');
  modal.classList.add('hidden'); modal.classList.remove('flex');
}

function confirmPasteImport() {
  const lines = (document.getElementById('pasteRawTextarea').value || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) { alert('กรุณาวางข้อมูลก่อนกดนำเข้า'); return; }
  const tpl = getActiveTemplate();
  const cols = (tpl && tpl.tableColumns) || MASTER_COLUMNS;
  const parsedRows = lines.map((line) => {
    const cells = line.split(line.includes('\t') ? '\t' : '|').map((s) => s.trim());
    const row = createEmptyRow();
    cols.forEach((c, idx) => { if (cells[idx] !== undefined) setRowCellValue(row, c.key, cells[idx]); });
    return row;
  });
  draftPeopleList = document.getElementById('pasteReplaceChk').checked
    ? parsedRows
    : [...draftPeopleList.filter((r) => MASTER_COLUMNS.some((c) => String(r[c.key] || '').trim() !== '')), ...parsedRows];
  excelHasUnsavedChanges = true;
  renderFullExcelTable();
  closePasteModal();
}

// ==========================================
// 6.5 Admin Modal: ตั้งค่าจับคู่คอลัมน์ Excel → จุดวางในฟอร์ม
// ==========================================

function getMapperSlotDefinitions(tpl) {
  if (!tpl) return [];
  if (tpl.category === 'envelope') {
    const defs = getEnvelopeSlotDefaults(tpl);
    return [
      { key: 'senderName', label: 'มุมซ้ายบน — ชื่อผู้ส่ง', defaultVal: defs.senderName },
      { key: 'senderAddress', label: 'มุมซ้ายบน — ที่อยู่ผู้ส่ง', defaultVal: defs.senderAddress },
      { key: 'permitBoxText', label: 'มุมขวาบน — กรอบใบอนุญาตไปรษณีย์', defaultVal: defs.permitBoxText },
      { key: 'recTitle', label: 'ซองบรรทัด "เรียน" (เช่น {{เรียนใคร}} หรือ ผู้อำนวยการ {{สถานศึกษาเดิม}})', defaultVal: defs.recTitle },
      { key: 'recSchool', label: 'ซองบรรทัดชื่อสถานศึกษา (เว้นว่างได้ถ้าใส่รวมใน "เรียน" แล้ว)', defaultVal: defs.recSchool },
      { key: 'recAddress', label: 'ซองบรรทัดที่อยู่ผู้รับ', defaultVal: defs.recAddress },
      { key: 'recPhone', label: 'ซองบรรทัดเบอร์โทรผู้รับ', defaultVal: defs.recPhone }
    ];
  }
  return [
    { key: 'docNumber', label: 'เลขที่หนังสือ (ที่)', defaultVal: '{{docNumber}}' },
    { key: 'docDate', label: 'วัน เดือน ปี', defaultVal: '{{docDate}}' },
    { key: 'subject', label: 'เรื่อง', defaultVal: '{{subject}}' },
    { key: 'recipient', label: 'เรียน (เช่น {{เรียนใคร}} หรือ ผู้อำนวยการ {{สถานศึกษาเดิม}})', defaultVal: '{{recipient}}' }
  ];
}

function renderExcelColMappingTable() {
  const tpl = getActiveTemplate();
  const tbody = document.getElementById('excelColMappingBody');
  if (!tpl || !tbody) return;

  const headers = [...lastExcelHeaders];
  (tpl.tableColumns || []).forEach((c) => { if (c.label && !headers.includes(c.label)) headers.push(c.label); });

  if (headers.length === 0) {
    tbody.innerHTML = '<tr><td colspan="2" class="p-3 text-center text-slate-400">ยังไม่มีหัวคอลัมน์จาก Excel — กด "📂 โหลดหัวคอลัมน์จากไฟล์ Excel" ด้านบนได้เลย</td></tr>';
    return;
  }

  const colMap = tpl.excelColumnMap || {};
  const targetOptions = [
    { val: '__skip', label: '— ไม่นำเข้าคอลัมน์นี้ —' },
    { val: 'prefix', label: 'คำนำหน้า (prefix)' },
    { val: 'firstName', label: 'ชื่อ (firstName)' },
    { val: 'lastName', label: 'นามสกุล (lastName)' },
    { val: '__fullName', label: 'ชื่อ-นามสกุล รวมกัน' },
    { val: 'recipient', label: 'เรียนใคร (recipient)' },
    { val: 'subject', label: 'เรื่อง (subject)' },
    { val: 'previousSchool', label: 'ชื่อสถานศึกษา / โรงเรียน (previousSchool)' },
    { val: 'schoolAddress', label: 'ที่อยู่สถานศึกษา (schoolAddress)' },
    { val: 'schoolPhone', label: 'เบอร์โทรสถานศึกษา (schoolPhone)' },
    { val: 'studentCode', label: 'รหัส (studentCode)' },
    { val: 'qualification', label: 'วุฒิ (qualification)' },
    { val: 'graduationYear', label: 'ปีจบ (graduationYear)' },
    { val: 'note', label: 'หมายเหตุ (note)' }
  ];

  tbody.innerHTML = headers.map((hdr) => {
    const curVal = colMap[hdr] || guessSystemKeyFromHeader(hdr);
    const customOpt = { val: `__custom:${hdr}`, label: `เก็บเป็นตัวแปร {{${hdr}}}` };
    const allOpts = [...targetOptions, customOpt];
    return `
      <tr>
        <td class="px-3 py-2 font-semibold text-slate-800">${escapeHtml(hdr)}</td>
        <td class="px-3 py-1.5">
          <select data-map-hdr="${escapeHtml(hdr)}" class="w-full border border-slate-300 rounded-lg px-2 py-1.5 bg-white">
            ${allOpts.map((o) => `<option value="${escapeHtml(o.val)}" ${curVal === o.val ? 'selected' : ''}>${escapeHtml(o.label)}</option>`).join('')}
          </select>
        </td>
      </tr>`;
  }).join('');
}

function renderMapperVarPills() {
  const wrap = document.getElementById('mapperVarPillsWrap');
  if (!wrap) return;
  const keys = getAllAvailableVariableKeys();
  wrap.innerHTML = keys.map((k) =>
    `<button type="button" data-mapper-pill="${escapeHtml(k)}" class="px-2 py-1 bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950 rounded text-[11px] font-medium cursor-pointer">+ {{${escapeHtml(k)}}}</button>`
  ).join('');

  wrap.querySelectorAll('[data-mapper-pill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const token = `{{${btn.getAttribute('data-mapper-pill')}}}`;
      const inp = lastFocusedMapperInput || document.querySelector('#mapperSlotsContainer input, #mapperSlotsContainer textarea');
      if (!inp) return;
      const start = inp.selectionStart ?? inp.value.length;
      const end = inp.selectionEnd ?? inp.value.length;
      inp.value = inp.value.slice(0, start) + token + inp.value.slice(end);
      inp.focus();
      inp.setSelectionRange(start + token.length, start + token.length);
    });
  });
}

function renderMapperSlots() {
  const tpl = getActiveTemplate();
  const container = document.getElementById('mapperSlotsContainer');
  if (!tpl || !container) return;
  const defs = getMapperSlotDefinitions(tpl);
  const sb = tpl.slotBindings || {};

  container.innerHTML = defs.map((d) => `
    <div class="bg-white border border-slate-200 rounded-lg p-2.5">
      <label class="block font-semibold text-slate-700 mb-1">${escapeHtml(d.label)}</label>
      <input type="text" data-slot-bind-key="${escapeHtml(d.key)}" class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono" />
    </div>`
  ).join('');

  container.querySelectorAll('[data-slot-bind-key]').forEach((inp) => {
    const key = inp.getAttribute('data-slot-bind-key');
    const def = defs.find((d) => d.key === key);
    inp.value = (sb[key] !== undefined && sb[key] !== null) ? sb[key] : (def ? def.defaultVal : '');
    inp.addEventListener('focus', () => { lastFocusedMapperInput = inp; });
  });
  lastFocusedMapperInput = container.querySelector('[data-slot-bind-key]');
}

function openFieldMapperModal() {
  const tpl = getActiveTemplate();
  if (!tpl) return;
  document.getElementById('mapperTplName').textContent = tpl.shortName || tpl.name;
  renderExcelColMappingTable();
  renderMapperVarPills();
  renderMapperSlots();
  const modal = document.getElementById('fieldMapperModal');
  modal.classList.remove('hidden'); modal.classList.add('flex');
}

function closeFieldMapperModal() {
  const modal = document.getElementById('fieldMapperModal');
  modal.classList.add('hidden'); modal.classList.remove('flex');
}

function saveFieldMapperSettings() {
  const tpl = getActiveTemplate();
  if (!tpl) return;

  const newMap = {};
  document.querySelectorAll('#excelColMappingBody [data-map-hdr]').forEach((sel) => {
    newMap[sel.getAttribute('data-map-hdr')] = sel.value;
  });
  tpl.excelColumnMap = newMap;

  const newSlots = {};
  document.querySelectorAll('#mapperSlotsContainer [data-slot-bind-key]').forEach((inp) => {
    newSlots[inp.getAttribute('data-slot-bind-key')] = inp.value;
  });
  tpl.slotBindings = newSlots;

  let remappedAny = false;
  peopleList = peopleList.map((p) => {
    if (p.rawRow && Object.keys(p.rawRow).length > 0) {
      remappedAny = true;
      return mapRawRowToPerson(p.rawRow, tpl);
    }
    return p;
  });
  if (remappedAny) savePeopleLocal();

  renderPeoplePreview();
  renderExcelVarButtons();
  saveTemplates(true);
  closeFieldMapperModal();
  injectDataIntoForm();
}

// ==========================================
// 7. จัดการแบบฟอร์ม (.json) และกลุ่มงาน
// ==========================================

function renderManageTemplatesList() {
  const box = document.getElementById('manageTemplatesList');
  if (!box) return;
  const groups = getWorkGroups();
  box.innerHTML = templates.map((t) => {
    const wgOpts = groups.map((w) => `<option value="${escapeHtml(w.id)}" ${(t.workGroupId || 'work-qualification') === w.id ? 'selected' : ''}>${escapeHtml((w.icon || '📁') + ' ' + w.name)}</option>`).join('');
    return `<div class="p-3 bg-white flex flex-wrap items-center justify-between gap-2"><div class="min-w-0 flex-1"><div class="font-semibold text-slate-800 truncate">${escapeHtml(t.name)}</div><div class="text-[11px] text-slate-500">ID: <code>${escapeHtml(t.id)}</code> · ${t.orientation === 'landscape' ? 'แนวนอน' : 'แนวตั้ง'} ${t.savedFormHtml ? '· 🔒 บันทึกและล็อคแล้ว' : '· 🔓 ยังไม่ล็อค'}</div></div><div class="flex items-center gap-1.5 flex-wrap"><select data-move-tpl-wg="${escapeHtml(t.id)}" class="text-[11px] border border-slate-300 rounded px-2 py-1 bg-slate-50" title="ย้ายไปยังงานอื่น">${wgOpts}</select><button type="button" data-use-tpl="${escapeHtml(t.id)}" class="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded font-medium cursor-pointer">ใช้งาน</button>${!t.isSystem ? `<button type="button" data-del-tpl="${escapeHtml(t.id)}" class="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded font-medium cursor-pointer">ลบ</button>` : ''}</div></div>`;
  }).join('');

  box.querySelectorAll('[data-move-tpl-wg]').forEach((sel) => {
    sel.addEventListener('change', () => {
      const tpl = templates.find((t) => t.id === sel.getAttribute('data-move-tpl-wg'));
      if (tpl) {
        tpl.workGroupId = sel.value; saveTemplates(true);
        if (tpl.id === activeTemplateId) { activeWorkGroupId = tpl.workGroupId; renderWorkGroupDropdowns(); }
        renderTemplateDropdown();
      }
    });
  });
  box.querySelectorAll('[data-use-tpl]').forEach((btn) => btn.addEventListener('click', () => { selectTemplate(btn.getAttribute('data-use-tpl')); closeManageModal(); }));
  box.querySelectorAll('[data-del-tpl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-del-tpl');
      if (templates.length <= 1) { alert('ต้องมีแบบฟอร์มอย่างน้อย 1 แบบ'); return; }
      if (!confirm('ยืนยันลบแบบฟอร์มนี้?')) return;
      templates = templates.filter((t) => t.id !== id);
      saveTemplates(true);
      if (activeTemplateId === id) activeTemplateId = templates[0].id;
      renderTemplateDropdown(); selectTemplate(activeTemplateId); renderManageTemplatesList();
    });
  });
}

function openManageModal() {
  renderWorkGroupDropdowns(); renderManageTemplatesList();
  const modal = document.getElementById('manageModal');
  modal.classList.remove('hidden'); modal.classList.add('flex');
}

function closeManageModal() {
  const modal = document.getElementById('manageModal');
  modal.classList.add('hidden'); modal.classList.remove('flex');
}

// ==========================================
// 8. ออกแบบหน้าเว็บ ปุ่มลัด จัดการงาน และโหมดแอดมิน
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
  if (btn.actionType === 'select_template' && btn.targetValue) selectTemplate(btn.targetValue);
  else if (btn.actionType === 'select_workgroup' && btn.targetValue) selectWorkGroup(btn.targetValue);
  else if (btn.actionType === 'open_excel') openExcelModal();
  else if (btn.actionType === 'import_excel') document.getElementById('excelFileInput')?.click();
  else if (btn.actionType === 'download_excel_tpl') downloadExcelTemplate();
  else if (btn.actionType === 'export_word') exportToWordDoc();
  else if (btn.actionType === 'print_pdf') printPdf();
  else if (btn.actionType === 'open_url' && btn.targetValue) window.open(btn.targetValue, '_blank', 'noopener');
}

function renderCustomButtonsBar() {
  const bar = document.getElementById('customButtonsBar');
  if (!bar) return;
  bar.innerHTML = (siteConfig.buttons || []).filter((b) => b.visible !== false).map((b) =>
    `<button type="button" data-custom-btn-id="${escapeHtml(b.id)}" class="px-3 py-1 text-xs font-semibold border rounded-lg cursor-pointer transition ${BTN_COLOR_CLASSES[b.color] || BTN_COLOR_CLASSES.blue}">${escapeHtml(b.label)}</button>`
  ).join('');
  bar.querySelectorAll('[data-custom-btn-id]').forEach((el) => {
    el.addEventListener('click', () => executeCustomButtonAction((siteConfig.buttons || []).find((b) => b.id === el.getAttribute('data-custom-btn-id'))));
  });
}

function applySiteConfigToUI() {
  const titleEl = document.getElementById('siteTitleText'), subEl = document.getElementById('siteSubtitleText');
  const bannerBar = document.getElementById('siteBannerBar'), bannerTxt = document.getElementById('siteBannerText');
  if (titleEl) titleEl.textContent = siteConfig.siteTitle || DEFAULT_SITE_CONFIG.siteTitle;
  if (subEl) subEl.textContent = siteConfig.siteSubtitle || DEFAULT_SITE_CONFIG.siteSubtitle;
  if (bannerBar && bannerTxt) {
    const msg = (siteConfig.bannerText || '').trim();
    bannerTxt.textContent = msg;
    bannerBar.classList.toggle('hidden', !msg);
  }
  renderCustomButtonsBar();
}

function updateAdminUI() {
  const toggleBtn = document.getElementById('adminToggleBtn');
  if (toggleBtn) {
    toggleBtn.textContent = isAdminMode ? '🔓 ออกจากโหมดแอดมิน' : '🔒 โหมดแอดมิน';
    toggleBtn.className = isAdminMode
      ? 'px-3 py-1.5 text-xs font-bold bg-amber-400 text-slate-950 rounded-lg cursor-pointer'
      : 'px-3 py-1.5 text-xs font-medium bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40 rounded-lg cursor-pointer';
  }
  document.getElementById('openMapperFromAdminHeaderBtn')?.classList.toggle('hidden', !isAdminMode);
  document.getElementById('openAdminDesignerBtn')?.classList.toggle('hidden', !isAdminMode);
  document.getElementById('quickAddButtonBtn')?.classList.toggle('hidden', !isAdminMode);
  document.getElementById('sidebarAdminWorkBtn')?.classList.toggle('hidden', !isAdminMode);
}

function renderAdminWorkGroupsList() {
  const list = document.getElementById('adminWorkGroupsList');
  if (!list) return;
  list.innerHTML = getWorkGroups().map((w) => `
    <div class="p-2.5 flex flex-wrap items-center justify-between gap-2">
      <div>
        <span class="font-bold text-slate-800">${escapeHtml((w.icon || '📁') + ' ' + w.name)}</span>
        <span class="text-slate-500 ml-2">(${getTemplatesInWorkGroup(w.id).length} เอกสาร)</span>
        ${w.description ? `<div class="text-[11px] text-slate-500">${escapeHtml(w.description)}</div>` : ''}
      </div>
      <div class="flex items-center gap-1.5">
        <button type="button" data-open-wg="${escapeHtml(w.id)}" class="px-2 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded cursor-pointer">เปิดงานนี้</button>
        <button type="button" data-edit-wg="${escapeHtml(w.id)}" class="px-2 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded cursor-pointer">แก้ไข</button>
        ${w.id !== 'work-qualification' ? `<button type="button" data-del-wg="${escapeHtml(w.id)}" class="px-2 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded cursor-pointer">ลบ</button>` : ''}
      </div>
    </div>`).join('');

  list.querySelectorAll('[data-open-wg]').forEach((el) => el.addEventListener('click', () => { selectWorkGroup(el.getAttribute('data-open-wg')); closeAdminDesigner(); }));
  list.querySelectorAll('[data-edit-wg]').forEach((el) => el.addEventListener('click', () => {
    const wg = getWorkGroups().find((w) => w.id === el.getAttribute('data-edit-wg'));
    if (!wg) return;
    document.getElementById('editWorkGroupId').value = wg.id;
    document.getElementById('wgIconInput').value = wg.icon || '📁';
    document.getElementById('wgNameInput').value = wg.name || '';
    document.getElementById('wgDescInput').value = wg.description || '';
  }));
  list.querySelectorAll('[data-del-wg]').forEach((el) => el.addEventListener('click', () => {
    const id = el.getAttribute('data-del-wg');
    if (getWorkGroups().length <= 1 || !confirm('ยืนยันลบหัวข้องานนี้?')) return;
    templates.forEach((t) => { if (t.workGroupId === id) t.workGroupId = 'work-qualification'; });
    siteConfig.workGroups = getWorkGroups().filter((w) => w.id !== id);
    if (activeWorkGroupId === id) activeWorkGroupId = 'work-qualification';
    saveTemplates(false); saveSiteConfig(true); renderAdminWorkGroupsList(); renderTemplateDropdown();
  }));
}

function renderAdminButtonsList() {
  const list = document.getElementById('adminButtonsList');
  if (!list) return;
  const btns = siteConfig.buttons || [];
  if (btns.length === 0) { list.innerHTML = '<div class="p-3 text-center text-slate-400">ยังไม่มีปุ่มลัด</div>'; return; }
  list.innerHTML = btns.map((b) => `<div class="p-2.5 flex items-center justify-between gap-2"><div><span class="font-semibold text-slate-800">${escapeHtml(b.label)}</span><span class="text-slate-500 ml-2">(${escapeHtml(b.actionType)}${b.targetValue ? `: ${escapeHtml(b.targetValue)}` : ''})</span></div><div class="flex items-center gap-1.5"><button type="button" data-edit-btn="${escapeHtml(b.id)}" class="px-2 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded cursor-pointer">แก้ไข</button><button type="button" data-del-btn="${escapeHtml(b.id)}" class="px-2 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded cursor-pointer">ลบ</button></div></div>`).join('');

  list.querySelectorAll('[data-edit-btn]').forEach((el) => el.addEventListener('click', () => {
    const btn = (siteConfig.buttons || []).find((b) => b.id === el.getAttribute('data-edit-btn'));
    if (!btn) return;
    document.getElementById('editBtnId').value = btn.id;
    document.getElementById('btnLabelInput').value = btn.label;
    document.getElementById('btnActionTypeInput').value = btn.actionType;
    document.getElementById('btnTargetInput').value = btn.targetValue || '';
    document.getElementById('btnColorInput').value = btn.color || 'blue';
    syncBtnTargetInputs();
  }));
  list.querySelectorAll('[data-del-btn]').forEach((el) => el.addEventListener('click', () => {
    siteConfig.buttons = (siteConfig.buttons || []).filter((b) => b.id !== el.getAttribute('data-del-btn'));
    saveSiteConfig(true); renderAdminButtonsList();
  }));
}

function syncBtnTargetInputs() {
  const action = document.getElementById('btnActionTypeInput')?.value;
  const txtInput = document.getElementById('btnTargetInput'), tplSelect = document.getElementById('btnTargetTplSelect'), wgSelect = document.getElementById('btnTargetWgSelect');
  if (!txtInput || !tplSelect) return;
  txtInput.classList.add('hidden'); tplSelect.classList.add('hidden'); if (wgSelect) wgSelect.classList.add('hidden');
  if (action === 'select_template') { tplSelect.classList.remove('hidden'); if (txtInput.value) tplSelect.value = txtInput.value; }
  else if (action === 'select_workgroup' && wgSelect) { wgSelect.classList.remove('hidden'); if (txtInput.value) wgSelect.value = txtInput.value; }
  else if (action === 'open_url') txtInput.classList.remove('hidden');
}

function renderAdminColumnsList() {
  const tpl = getActiveTemplate();
  const box = document.getElementById('adminColumnsList');
  const nameEl = document.getElementById('adminColTplName');
  if (nameEl && tpl) nameEl.textContent = tpl.shortName || tpl.name;
  if (!tpl || !box) return;
  const activeCols = tpl.tableColumns || [];
  const allPossible = [...MASTER_COLUMNS];
  activeCols.forEach((c) => { if (!allPossible.some((m) => m.key === c.key)) allPossible.push(c); });
  box.innerHTML = allPossible.map((col) => `<label class="flex items-center gap-2 p-2 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"><input type="checkbox" data-col-key="${escapeHtml(col.key)}" data-col-label="${escapeHtml(col.label)}" ${activeCols.some((c) => c.key === col.key) ? 'checked' : ''} /><span class="font-medium text-slate-800">${escapeHtml(col.label)}</span><span class="text-[10px] text-slate-400 font-mono">(${escapeHtml(col.key)})</span></label>`).join('');

  box.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
    chk.addEventListener('change', () => {
      const key = chk.getAttribute('data-col-key'), label = chk.getAttribute('data-col-label');
      if (chk.checked) { if (!tpl.tableColumns.some((c) => c.key === key)) tpl.tableColumns.push({ key, label }); }
      else { if (tpl.tableColumns.length <= 1) { chk.checked = true; alert('ต้องมีอย่างน้อย 1 คอลัมน์'); return; } tpl.tableColumns = tpl.tableColumns.filter((c) => c.key !== key); }
      saveTemplates(true); renderExcelVarButtons();
    });
  });
}

function renderAdminDesignerData() {
  renderWorkGroupDropdowns(); renderTemplateDropdown(); renderAdminWorkGroupsList(); renderAdminButtonsList(); renderAdminColumnsList();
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
  modal.classList.remove('hidden'); modal.classList.add('flex');
}

function closeAdminDesigner() {
  const modal = document.getElementById('adminDesignerModal');
  modal.classList.add('hidden'); modal.classList.remove('flex');
}

// ==========================================
// 9. เชื่อมต่อปุ่มและการทำงานทั้งหมด
// ==========================================

function applyZoom(scale) {
  currentZoomScale = scale;
  const wrap = document.getElementById('previewZoomWrap'), label = document.getElementById('zoomLabel');
  if (wrap) wrap.style.transform = `scale(${scale})`;
  if (label) label.textContent = `${Math.round(scale * 100)}%`;
}

function bindAllEvents() {
  document.getElementById('workGroupSelect')?.addEventListener('change', (e) => selectWorkGroup(e.target.value));
  document.getElementById('templateSelect')?.addEventListener('change', (e) => { if (e.target.value) selectTemplate(e.target.value); });
  document.getElementById('sidebarAdminWorkBtn')?.addEventListener('click', openAdminDesigner);

  document.getElementById('saveUnifiedFormBtn')?.addEventListener('click', saveUnifiedForm);
  document.getElementById('applyDataToFormBtn')?.addEventListener('click', injectDataIntoForm);
  document.getElementById('downloadDocBtn')?.addEventListener('click', exportToWordDoc);
  document.getElementById('printPdfBtn')?.addEventListener('click', printPdf);

  // ตั้งแนวกระดาษ (แนวตั้ง / แนวนอน) + จำนวนซองต่อหน้า + ซองขาวราชการ
  const applyOrientationChoice = (nextOrient) => {
    const tpl = getActiveTemplate();
    workingLayoutConfig.paperOrientation = nextOrient;
    if (workingLayoutConfig.paperSize === 'CUSTOM') {
      const w = Number(workingLayoutConfig.customWidthMm) || 235;
      const h = Number(workingLayoutConfig.customHeightMm) || 108;
      workingLayoutConfig.customWidthMm = nextOrient === 'landscape' ? Math.max(w, h) : Math.min(w, h);
      workingLayoutConfig.customHeightMm = nextOrient === 'landscape' ? Math.min(w, h) : Math.max(w, h);
    }
    if (tpl) tpl.orientation = nextOrient;
    syncLayoutPanelInputs();
    syncPageDomClassesOnly();
    setFormSaveStatus('dirty');
  };

  const applyEnvelopePerPageCount = (countVal) => {
    const nextCount = Math.max(1, Math.min(12, parseInt(countVal, 10) || 1));
    workingLayoutConfig.envelopePerPage = nextCount;
    syncLayoutPanelInputs();
    syncPageDomClassesOnly();
    if (getActiveTemplate()?.category === 'envelope') {
      if (isManualLayoutActive || isWordEditMode) injectDataIntoForm();
      else renderFreshPreviewFromTemplate();
    }
    setFormSaveStatus('dirty');
  };

  document.getElementById('quickPortraitBtn')?.addEventListener('click', () => applyOrientationChoice('portrait'));
  document.getElementById('quickLandscapeBtn')?.addEventListener('click', () => applyOrientationChoice('landscape'));

  // ปุ่ม 1 คลิก: พร้อมปริ้นซองขาวราชการ (235x108 มม. · 1 ซอง/หน้า ไม่มีกรอบ)
  document.getElementById('applyWhiteGovEnvBtn')?.addEventListener('click', () => {
    Object.assign(workingLayoutConfig, {
      paperSize: 'ENV_9_TH',
      paperOrientation: 'landscape',
      envelopePerPage: 1,
      envelopeGridCols: 0,
      envelopeShowBorder: false,
      fontSizePt: 15,
      lineHeight: 1.22,
      marginTopCm: 0.8,
      marginBottomCm: 0.8,
      marginLeftCm: 1.2,
      marginRightCm: 1.2
    });
    const tpl = getActiveTemplate();
    if (tpl) tpl.orientation = 'landscape';
    syncLayoutPanelInputs();
    syncPageDomClassesOnly();
    if (isManualLayoutActive || isWordEditMode) injectDataIntoForm();
    else renderFreshPreviewFromTemplate();
    setFormSaveStatus('dirty');
    setDataApplyStatus('✅ ตั้งค่าพร้อมปริ้นซองขาวราชการ (235×108 มม. · 1 ซอง/หน้า ไม่มีกรอบ) แล้ว กด "💾 บันทึกฟอร์ม" เพื่อล็อคถาวร');
  });

  document.getElementById('envPresetSelect')?.addEventListener('change', (e) => {
    const val = e.target.value;
    const prevPerPage = workingLayoutConfig.envelopePerPage;
    if (val === 'WHITE_9_TH') {
      Object.assign(workingLayoutConfig, { paperSize: 'ENV_9_TH', paperOrientation: 'landscape', envelopePerPage: 1, envelopeGridCols: 0, envelopeShowBorder: false, marginTopCm: 0.8, marginBottomCm: 0.8, marginLeftCm: 1.2, marginRightCm: 1.2 });
    } else if (val === 'WHITE_DL') {
      Object.assign(workingLayoutConfig, { paperSize: 'ENV_DL', paperOrientation: 'landscape', envelopePerPage: 1, envelopeGridCols: 0, envelopeShowBorder: false, marginTopCm: 0.8, marginBottomCm: 0.8, marginLeftCm: 1.2, marginRightCm: 1.2 });
    } else if (val === 'WHITE_C5') {
      Object.assign(workingLayoutConfig, { paperSize: 'ENV_C5', paperOrientation: 'landscape', envelopePerPage: 1, envelopeGridCols: 0, envelopeShowBorder: false, marginTopCm: 1.0, marginBottomCm: 1.0, marginLeftCm: 1.5, marginRightCm: 1.5 });
    } else if (val === 'WHITE_C4') {
      Object.assign(workingLayoutConfig, { paperSize: 'ENV_C4', paperOrientation: 'landscape', envelopePerPage: 1, envelopeGridCols: 0, envelopeShowBorder: false, marginTopCm: 1.5, marginBottomCm: 1.5, marginLeftCm: 1.8, marginRightCm: 1.8 });
    } else if (val === 'A4_MULTI_LAND') {
      Object.assign(workingLayoutConfig, { paperSize: 'A4', paperOrientation: 'landscape', envelopePerPage: Math.max(2, workingLayoutConfig.envelopePerPage || 2), envelopeShowBorder: true, marginTopCm: 1.2, marginBottomCm: 1.2, marginLeftCm: 1.5, marginRightCm: 1.5 });
    } else if (val === 'A4_MULTI_PORT') {
      Object.assign(workingLayoutConfig, { paperSize: 'A4', paperOrientation: 'portrait', envelopePerPage: Math.max(2, workingLayoutConfig.envelopePerPage || 3), envelopeShowBorder: true, marginTopCm: 1.0, marginBottomCm: 1.0, marginLeftCm: 1.2, marginRightCm: 1.2 });
    } else if (val === 'CUSTOM') {
      Object.assign(workingLayoutConfig, { paperSize: 'CUSTOM', envelopeShowBorder: false });
      isLayoutPanelOpen = true;
      document.getElementById('layoutInspectorPanel')?.classList.remove('hidden');
    }

    syncLayoutPanelInputs();
    syncPageDomClassesOnly();
    if (prevPerPage !== workingLayoutConfig.envelopePerPage || val.startsWith('A4_MULTI') || val.startsWith('WHITE_')) {
      if (isManualLayoutActive || isWordEditMode) injectDataIntoForm();
      else renderFreshPreviewFromTemplate();
    }
    setFormSaveStatus('dirty');
  });

  document.querySelectorAll('#envPerPageQuickBtns [data-quick-per-page]').forEach((btn) => {
    btn.addEventListener('click', () => applyEnvelopePerPageCount(btn.getAttribute('data-quick-per-page')));
  });
  document.getElementById('envPerPageInput')?.addEventListener('change', (e) => applyEnvelopePerPageCount(e.target.value));
  document.getElementById('envGridColsSelect')?.addEventListener('change', (e) => {
    workingLayoutConfig.envelopeGridCols = parseInt(e.target.value, 10) || 0;
    syncPageDomClassesOnly();
    if (getActiveTemplate()?.category === 'envelope') {
      if (isManualLayoutActive || isWordEditMode) injectDataIntoForm();
      else renderFreshPreviewFromTemplate();
    }
    setFormSaveStatus('dirty');
  });

  document.getElementById('envShowBorderChk')?.addEventListener('change', (e) => {
    workingLayoutConfig.envelopeShowBorder = e.target.checked;
    syncLayoutPanelInputs();
    syncPageDomClassesOnly();
    setFormSaveStatus('dirty');
  });

  document.getElementById('dedupeSchoolChk')?.addEventListener('change', (e) => { dedupeSchoolsForEnvelope = e.target.checked; injectDataIntoForm(); });
  document.querySelectorAll('input[name="printMode"]').forEach((rad) => rad.addEventListener('change', (e) => {
    printMode = e.target.value;
    setDataApplyStatus('🟡 เปลี่ยนโหมดพิมพ์แล้ว — กด "📥 นำเข้าข้อมูลลงฟอร์ม" เพื่ออัปเดตเอกสาร', true);
  }));

  document.getElementById('includeAttachmentChk')?.addEventListener('change', (e) => {
    includeAttachment = e.target.checked; setFormSaveStatus('dirty');
    if (isManualLayoutActive || isWordEditMode) injectDataIntoForm(); else renderFreshPreviewFromTemplate();
  });

  document.getElementById('includeCopyStampChk')?.addEventListener('change', (e) => {
    includeCopyStamp = e.target.checked; setFormSaveStatus('dirty');
    if (!isManualLayoutActive && !isWordEditMode) renderFreshPreviewFromTemplate();
    else {
      document.querySelectorAll('#a4PreviewRoot .a4-page[data-page-type="external"], #a4PreviewRoot .a4-page[data-page-type="memo"]').forEach((p) => {
        const existing = p.querySelector('[data-doc-region="copyStamp"], [data-slot^="copyStamp"]');
        if (includeCopyStamp && !existing) p.insertBefore(makeFreeP('สำเนา', 'text-align:center; color:#cc1111; font-weight:bold; font-size:26pt; line-height:1; margin:0 0 4pt 0;', 'copyStamp_0'), p.firstChild);
        else if (!includeCopyStamp && existing) existing.remove();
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
    const tpl = getActiveTemplate(); if (!tpl) return;
    customBodyText = buildAutoBodyText(tpl, fieldValues, peopleList[0]);
    document.getElementById('customBodyTextarea').value = customBodyText;
    if (!isManualLayoutActive && !isWordEditMode) renderFreshPreviewFromTemplate();
  });

  document.getElementById('customBodyTextarea')?.addEventListener('input', (e) => {
    customBodyText = e.target.value; autoBodySync = false; document.getElementById('autoBodySyncChk').checked = false;
    setFormSaveStatus('dirty');
    const tpl = getActiveTemplate();
    if (isManualLayoutActive || isWordEditMode) {
      document.querySelectorAll('#a4PreviewRoot .a4-page[data-page-type="external"], #a4PreviewRoot .a4-page[data-page-type="memo"]').forEach((p, idx) => {
        updatePage1DataFromSidebar(p, tpl, fieldValues, printMode === 'individual' ? (peopleList[idx] || peopleList[0]) : peopleList[0]);
      });
    } else renderFreshPreviewFromTemplate();
  });

  const zoomRange = document.getElementById('zoomRange');
  if (zoomRange) { applyZoom(parseFloat(zoomRange.value) || 0.72); zoomRange.addEventListener('input', (e) => applyZoom(parseFloat(e.target.value))); }

  // Excel Modal & File Upload
  document.getElementById('openExcelModalBtn')?.addEventListener('click', openExcelModal);
  document.getElementById('peoplePreviewBox')?.addEventListener('click', openExcelModal);
  document.getElementById('closeExcelModalBtn')?.addEventListener('click', () => closeExcelModal(false));
  document.getElementById('cancelExcelModalBtn')?.addEventListener('click', () => closeExcelModal(false));
  document.getElementById('saveExcelModalBtn')?.addEventListener('click', saveExcelModalChanges);

  document.getElementById('excelFileInput')?.addEventListener('change', (e) => { if (e.target.files[0]) handleExcelFileUpload(e.target.files[0], true); e.target.value = ''; });
  document.getElementById('modalExcelFileInput')?.addEventListener('change', (e) => { if (e.target.files[0]) handleExcelFileUpload(e.target.files[0], false); e.target.value = ''; });
  document.getElementById('downloadExcelTplBtn')?.addEventListener('click', downloadExcelTemplate);
  document.getElementById('modalDownloadTplBtn')?.addEventListener('click', downloadExcelTemplate);
  document.getElementById('exportCurrentExcelBtn')?.addEventListener('click', () => exportCurrentExcel(peopleList));
  document.getElementById('modalExportExcelBtn')?.addEventListener('click', () => exportCurrentExcel(draftPeopleList));
  document.getElementById('modalAddRowBtn')?.addEventListener('click', () => { draftPeopleList.push(createEmptyRow()); excelHasUnsavedChanges = true; renderFullExcelTable(); });
  document.getElementById('modalClearRowsBtn')?.addEventListener('click', () => { if (confirm('ต้องการล้างข้อมูลในตารางทั้งหมดหรือไม่?')) { draftPeopleList = [createEmptyRow()]; excelHasUnsavedChanges = true; renderFullExcelTable(); } });

  document.getElementById('modalPasteBtn')?.addEventListener('click', openPasteModal);
  document.getElementById('closePasteModalBtn')?.addEventListener('click', closePasteModal);
  document.getElementById('cancelPasteBtn')?.addEventListener('click', closePasteModal);
  document.getElementById('confirmPasteBtn')?.addEventListener('click', confirmPasteImport);

  // Field Mapper Modal
  document.getElementById('openMapperFromAdminHeaderBtn')?.addEventListener('click', openFieldMapperModal);
  document.getElementById('openFieldMapperBtn')?.addEventListener('click', openFieldMapperModal);
  document.getElementById('openMapperFromAdminDesignerBtn')?.addEventListener('click', () => { closeAdminDesigner(); openFieldMapperModal(); });
  document.getElementById('closeFieldMapperBtn')?.addEventListener('click', closeFieldMapperModal);
  document.getElementById('cancelFieldMapperBtn')?.addEventListener('click', closeFieldMapperModal);
  document.getElementById('saveFieldMapperBtn')?.addEventListener('click', saveFieldMapperSettings);
  document.getElementById('mapperExcelSampleInput')?.addEventListener('change', (e) => {
    if (e.target.files[0]) handleExcelFileUpload(e.target.files[0], true, () => { renderExcelColMappingTable(); renderMapperVarPills(); });
    e.target.value = '';
  });

  // Word Ribbon & Free Editing
  document.getElementById('wordRibbon')?.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
  document.getElementById('toggleWordEditBtn')?.addEventListener('click', () => { isWordEditMode = !isWordEditMode; updateWordEditStatusUI(); });
  document.getElementById('resetWordEditBtn')?.addEventListener('click', () => {
    if (!confirm('ล้างการจัดหน้าอิสระทั้งหมดกลับไปเป็นค่าเดิมของแบบฟอร์มใช่หรือไม่?')) return;
    const tpl = getActiveTemplate();
    if (tpl) {
      tpl.savedFormHtml = ''; tpl.customLineStyles = {};
      const map = getSavedPagesMap(); delete map[tpl.id];
      localStorage.setItem(STORAGE_KEY_SAVED_PAGES, JSON.stringify(map)); saveTemplates(false);
    }
    isManualLayoutActive = false; isWordEditMode = true; renderPreview(true, true); updateWordCharStatusUI(null);
    setFormSaveStatus('dirty', '↺ ล้างการจัดหน้าแล้ว — จัดอิสระใหม่แล้วกด "💾 บันทึกฟอร์ม" เพื่อล็อค');
  });

  const previewRoot = document.getElementById('a4PreviewRoot');
  previewRoot?.addEventListener('click', () => { if (isWordEditMode) { const blk = getCurrentEditableBlock(); getCurrentTableCell(); updateWordCharStatusUI(blk); } });
  previewRoot?.addEventListener('keyup', () => { if (isWordEditMode) { const blk = getCurrentEditableBlock(); getCurrentTableCell(); updateWordCharStatusUI(blk); } });
  previewRoot?.addEventListener('input', () => { if (isWordEditMode) markManualLayoutDirty(); });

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
    const tpl = getActiveTemplate();
    workingLayoutConfig = Object.assign({}, DEFAULT_LAYOUT_CONFIG, tpl?.category === 'envelope'
      ? { fontSizePt: 15, lineHeight: 1.22, marginTopCm: 0.8, marginRightCm: 1.2, marginBottomCm: 0.8, marginLeftCm: 1.2, paperSize: 'ENV_9_TH', paperOrientation: 'landscape', envelopePerPage: 1, envelopeGridCols: 0, envelopeShowBorder: false }
      : {});
    syncLayoutPanelInputs();
    syncPageDomClassesOnly();
    if (!isManualLayoutActive) renderFreshPreviewFromTemplate();
    setFormSaveStatus('dirty');
  });

  document.getElementById('lyPaperSize')?.addEventListener('change', (e) => {
    workingLayoutConfig.paperSize = e.target.value;
    syncLayoutPanelInputs();
    syncPageDomClassesOnly();
    setFormSaveStatus('dirty');
  });

  document.getElementById('lyPaperOrientation')?.addEventListener('change', (e) => {
    applyOrientationChoice(e.target.value);
  });

  ['lyCustomWidthMm', 'lyCustomHeightMm'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', () => {
      workingLayoutConfig.paperSize = 'CUSTOM';
      readLayoutPanelInputs();
      const w = workingLayoutConfig.customWidthMm;
      const h = workingLayoutConfig.customHeightMm;
      workingLayoutConfig.paperOrientation = w > h ? 'landscape' : 'portrait';
      document.getElementById('lyPaperSize').value = 'CUSTOM';
      document.getElementById('lyPaperOrientation').value = workingLayoutConfig.paperOrientation;
      syncPageDomClassesOnly();
      setFormSaveStatus('dirty');
    });
  });

  document.getElementById('lyEnvelopePerPage')?.addEventListener('change', (e) => {
    applyEnvelopePerPageCount(e.target.value);
  });

  document.getElementById('lyEnvelopeShowBorder')?.addEventListener('change', (e) => {
    workingLayoutConfig.envelopeShowBorder = e.target.checked;
    syncPaperAndEnvelopeUI();
    syncPageDomClassesOnly();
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
          if (nt.savedFormHtml) savedMap[nt.id] = { html: nt.savedFormHtml, savedAt: formatNowTime() };
          else delete savedMap[nt.id];
          const idx = templates.findIndex((t) => t.id === nt.id);
          if (idx >= 0) templates[idx] = nt;
          else templates.push(nt);
        });
        localStorage.setItem(STORAGE_KEY_SAVED_PAGES, JSON.stringify(savedMap));
        saveTemplates(true);
        renderWorkGroupDropdowns();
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
    renderWorkGroupDropdowns();
    renderTemplateDropdown();
    selectTemplate(templates[0].id);
    renderManageTemplatesList();
  });

  document.getElementById('saveNewTplBtn')?.addEventListener('click', () => {
    const name = document.getElementById('newTplName').value.trim();
    const workGroupId = document.getElementById('newTplWorkGroup').value || activeWorkGroupId || 'work-qualification';
    const catChoice = document.getElementById('newTplCategory').value;
    const subject = document.getElementById('newTplSubject').value.trim();
    const body = document.getElementById('newTplBody').value.trim();
    if (!name) {
      alert('กรุณากรอกชื่อแบบฟอร์ม');
      return;
    }

    let newTpl;
    if (catChoice === 'envelope-outbound' || catChoice === 'envelope-return' || catChoice === 'envelope-white-outbound' || catChoice === 'envelope-white-return') {
      const isReturn = catChoice === 'envelope-return' || catChoice === 'envelope-white-return';
      const isA4TwoUp = catChoice === 'envelope-outbound' || catChoice === 'envelope-return';
      newTpl = JSON.parse(JSON.stringify(DEFAULT_TEMPLATES[isReturn ? 3 : 2]));
      newTpl.id = `custom-${Date.now()}`;
      newTpl.workGroupId = workGroupId;
      newTpl.name = name;
      newTpl.shortName = name.slice(0, 50);
      newTpl.isSystem = false;
      newTpl.savedFormHtml = '';
      if (isA4TwoUp) {
        newTpl.layoutConfig = Object.assign({}, newTpl.layoutConfig, {
          paperSize: 'A4',
          paperOrientation: 'landscape',
          envelopePerPage: 2,
          envelopeGridCols: 0,
          envelopeShowBorder: true,
          marginTopCm: 1.2,
          marginBottomCm: 1.2,
          marginLeftCm: 1.5,
          marginRightCm: 1.5
        });
      }
    } else if (catChoice === 'free-portrait' || catChoice === 'free-landscape') {
      const isLand = catChoice === 'free-landscape';
      newTpl = ensureTemplateDefaults({
        id: `custom-${Date.now()}`,
        workGroupId,
        name,
        shortName: name.slice(0, 50),
        category: 'free',
        orientation: isLand ? 'landscape' : 'portrait',
        isSystem: false,
        includeCopyStampDefault: false,
        includeAttachmentList: false,
        layoutConfig: Object.assign({}, DEFAULT_LAYOUT_CONFIG, isLand ? { marginTopCm: 1.5, marginBottomCm: 1.5, marginLeftCm: 1.8, marginRightCm: 1.8 } : {}),
        tableColumns: MASTER_COLUMNS.map((c) => ({ key: c.key, label: c.label })),
        fields: [
          { key: 'subject', label: 'หัวข้อ / เรื่อง', type: 'text', defaultValue: subject || name },
          { key: 'recipient', label: 'เรียน (ถ้ามี)', type: 'text', defaultValue: '' }
        ],
        bodyParagraphs: body ? body.split(/\n\s*\n+/).map((p) => p.trim()).filter(Boolean) : ['(พิมพ์ข้อความและจัดหน้าอิสระได้เลย...)']
      });
    } else {
      const baseFields = catChoice === 'external'
        ? JSON.parse(JSON.stringify(DEFAULT_TEMPLATES[0].fields))
        : JSON.parse(JSON.stringify(DEFAULT_TEMPLATES[1].fields));
      const subField = baseFields.find((f) => f.key === 'subject');
      if (subField && subject) subField.defaultValue = subject;

      newTpl = ensureTemplateDefaults({
        id: `custom-${Date.now()}`,
        workGroupId,
        name,
        shortName: name.slice(0, 50),
        category: catChoice,
        orientation: 'portrait',
        isSystem: false,
        includeCopyStampDefault: false,
        includeAttachmentList: catChoice === 'external',
        attachmentTitle: 'บัญชีรายชื่อแนบท้าย',
        signOffPhrase: catChoice === 'external' ? 'ขอแสดงความนับถือ' : '',
        tableColumns: MASTER_COLUMNS.map((c) => ({ key: c.key, label: c.label })),
        fields: baseFields,
        bodyParagraphs: body ? body.split(/\n\s*\n+/).map((p) => p.trim()).filter(Boolean) : ['จึงเรียนมาเพื่อโปรดพิจารณา']
      });
    }

    templates.push(newTpl);
    activeWorkGroupId = workGroupId;
    saveTemplates(true);
    renderWorkGroupDropdowns();
    renderTemplateDropdown();
    selectTemplate(newTpl.id);
    renderManageTemplatesList();
    document.getElementById('newTplName').value = '';
    document.getElementById('newTplSubject').value = '';
    document.getElementById('newTplBody').value = '';
    closeManageModal();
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
  document.getElementById('openManageFromAdminBtn')?.addEventListener('click', () => { closeAdminDesigner(); openManageModal(); });

  document.getElementById('resetWorkGroupFormBtn')?.addEventListener('click', () => {
    document.getElementById('editWorkGroupId').value = '';
    document.getElementById('wgIconInput').value = '📁';
    document.getElementById('wgNameInput').value = '';
    document.getElementById('wgDescInput').value = '';
  });

  document.getElementById('saveWorkGroupBtn')?.addEventListener('click', () => {
    const name = document.getElementById('wgNameInput').value.trim();
    const icon = document.getElementById('wgIconInput').value.trim() || '📁';
    const desc = document.getElementById('wgDescInput').value.trim();
    const editId = document.getElementById('editWorkGroupId').value;
    if (!name) { alert('กรุณากรอกชื่องาน / หมวดหมู่'); return; }
    if (!Array.isArray(siteConfig.workGroups)) siteConfig.workGroups = JSON.parse(JSON.stringify(DEFAULT_WORK_GROUPS));
    if (editId) {
      const idx = siteConfig.workGroups.findIndex((w) => w.id === editId);
      if (idx >= 0) siteConfig.workGroups[idx] = { id: editId, name, icon, description: desc };
    } else {
      const newId = `work-${Date.now()}`;
      siteConfig.workGroups.push({ id: newId, name, icon, description: desc });
      activeWorkGroupId = newId;
    }
    saveSiteConfig(true);
    renderAdminWorkGroupsList();
    renderTemplateDropdown();
    document.getElementById('resetWorkGroupFormBtn')?.click();
  });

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
    let targetValue = '';
    if (actionType === 'select_template') targetValue = document.getElementById('btnTargetTplSelect').value;
    else if (actionType === 'select_workgroup') targetValue = document.getElementById('btnTargetWgSelect').value;
    else if (actionType === 'open_url') targetValue = document.getElementById('btnTargetInput').value.trim();
    if (!label) { alert('กรุณากรอกชื่อปุ่ม'); return; }

    if (!Array.isArray(siteConfig.buttons)) siteConfig.buttons = [];
    if (editId) {
      const idx = siteConfig.buttons.findIndex((b) => b.id === editId);
      if (idx >= 0) siteConfig.buttons[idx] = { id: editId, label, actionType, targetValue, color, visible: true };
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
    if (!tpl || !key || !label) { alert('กรุณากรอกทั้งรหัสตัวแปร (key) และชื่อหัวคอลัมน์'); return; }
    if (!tpl.tableColumns.some((c) => c.key === key)) {
      tpl.tableColumns.push({ key, label });
      saveTemplates(true);
      renderAdminColumnsList();
      renderExcelVarButtons();
    }
    document.getElementById('newColKeyInput').value = '';
    document.getElementById('newColLabelInput').value = '';
  });

  // Cloud Sync (Google Sheets)
  document.getElementById('saveAppsScriptUrlBtn')?.addEventListener('click', async () => {
    const url = document.getElementById('appsScriptUrlInput').value.trim();
    localStorage.setItem(STORAGE_KEY_APPS_SCRIPT_URL, url);
    if (url) await pullStateFromCloud(true);
    else updateSyncBadge('offline');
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
  renderWorkGroupDropdowns();
  activeWorkGroupId = templates[0].workGroupId || 'work-qualification';
  renderWorkGroupDropdowns();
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
