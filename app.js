// =========================================================================
// ระบบสร้างเอกสารราชการ (สกร.) - ไฟล์ app.js
// ขอบกระดาษ: ซ้าย 3ซม. | ขวา 2ซม. | บน 2ซม. | ล่าง 2ซม.
// ครุฑ: ภายนอก 3ซม. | ภายใน (บันทึกข้อความ) 1.5ซม.
// หัวข้อบันทึกข้อความ: "บันทึกข้อความ" 28pt | "ส่วนราชการ ที่ วันที่ เรื่อง เรียน" 20pt
// =========================================================================

const DEFAULT_GARUDA_SVG = `
<svg viewBox="0 0 120 130" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;fill:#000000;">
  <path d="M60 4 L64 16 L72 13 L66 23 L78 24 L69 31 C76 34 83 39 87 46 C96 42 108 42 117 47 C110 52 102 54 93 54 C104 59 112 67 116 76 C106 74 96 70 88 64 C93 74 94 84 91 93 C84 87 79 80 76 72 C75 84 72 95 66 105 L69 124 L60 115 L51 124 L54 105 C48 95 45 84 44 72 C41 80 36 87 29 93 C26 84 27 74 32 64 C24 70 14 74 4 76 C8 67 16 59 27 54 C18 54 10 52 3 47 C12 42 24 42 33 46 C37 39 44 34 51 31 L42 24 L54 23 L48 13 L56 16 Z M60 32 C55 32 51 36 51 41 C51 46 55 50 60 50 C65 50 69 46 69 41 C69 36 65 32 60 32 Z"/>
</svg>`;

const STORAGE_KEYS = {
  CUSTOM_TEMPLATES: 'sgr_custom_templates_v1',
  HISTORY: 'sgr_doc_history_v1',
  GARUDA_IMG: 'sgr_custom_garuda_v1'
};

function getDefaultThaiMonthYear() {
  const months = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];
  const d = new Date();
  return `${months[d.getMonth()]} ${d.getFullYear() + 543}`;
}

function buildPeopleTableHtml(personList) {
  const rows = (personList && personList.length > 0)
    ? personList
    : [{ id: '', name: '', degree: '', year: '', school: '' }];

  return `
    <table class="doc-table">
      <thead>
        <tr>
          <th style="width:7%;">ที่</th>
          <th style="width:15%;">รหัสประจำตัว</th>
          <th style="width:33%;">ชื่อ - นามสกุล</th>
          <th style="width:18%;">วุฒิการศึกษา</th>
          <th style="width:11%;">ปีที่จบ</th>
          <th style="width:16%;">หมายเหตุ</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map((p, idx) => `
          <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td style="text-align:center;">${esc(p.id || '')}</td>
            <td>${esc(p.name || '')}</td>
            <td style="text-align:center;">${esc(p.degree || '')}</td>
            <td style="text-align:center;">${esc(p.year || '')}</td>
            <td>${esc(p.school || '')}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

// =========================================================================
// คลังแบบฟอร์มมาตรฐาน
// =========================================================================
const BUILTIN_TEMPLATES = [
  {
    id: 'memo_individual_verify',
    name: '1. บันทึกข้อความ (ตรวจสอบรายบุคคล / แยกฉบับละ 1 คน)',
    layout: 'memo',
    fields: [
      { key: 'org', label: 'ส่วนราชการ', type: 'text', default: 'งานการเรียนรู้เพื่อคุณวุฒิตามระดับ ศรช.คลองหลวง โทร. 02-5240645' },
      { key: 'docNo', label: 'ที่', type: 'text', default: 'ศธ 07058.02/' },
      { key: 'date', label: 'วันที่', type: 'text', default: getDefaultThaiMonthYear() },
      { key: 'subject', label: 'เรื่อง', type: 'text', default: 'ขอความอนุเคราะห์ตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษารายบุคคล' },
      { key: 'to', label: 'เรียน', type: 'text', default: 'ผู้อำนวยการศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง' },
      { key: 'teacherName', label: 'ผู้บันทึก (ลงชื่อ)', type: 'text', default: 'นางสาวสิรินดา โมลาศูน์' },
      { key: 'teacherPos', label: 'ตำแหน่งผู้บันทึก', type: 'text', default: 'ครูศูนย์การเรียนชุมชน' },
      { key: 'note', label: 'รายละเอียดเพิ่มเติม / เหตุผล', type: 'textarea', default: 'เพื่อใช้เป็นหลักฐานประกอบการรับสมัครเข้าเรียนและป้องกันการใช้วุฒิการศึกษาปลอมในการสมัครเป็นนักศึกษา ประจำภาคเรียนที่ 2 ปีการศึกษา 2569' }
    ],
    render: (data, people, mode) => {
      const renderOne = (personList, singlePerson) => {
        const personText = singlePerson
          ? `<b>${esc(singlePerson.name)}</b>` +
            (singlePerson.id ? ` รหัสประจำตัว <b>${esc(singlePerson.id)}</b>` : '') +
            (singlePerson.degree ? ` วุฒิการศึกษา <b>${esc(singlePerson.degree)}</b>` : '') +
            (singlePerson.year ? ` ปีที่จบการศึกษา <b>${esc(singlePerson.year)}</b>` : '') +
            (singlePerson.school ? ` จากสถานศึกษา <b>${esc(singlePerson.school)}</b>` : '')
          : `นักศึกษาจำนวนทั้งสิ้น <b>${personList.length}</b> ราย ดังบัญชีรายชื่อแนบท้าย`;

        const tableHtml = (!singlePerson && personList.length > 0) ? buildPeopleTableHtml(personList) : '';

        return buildMemoShell(data, `
          <p class="doc-indent" style="margin-bottom:6px;">
            ด้วย ข้าพเจ้า ${esc(data.teacherName)} ตำแหน่ง ${esc(data.teacherPos)} มีความจำเป็นต้องขอตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษาของ ${personText} ${esc(data.note)}
          </p>
          ${tableHtml}
          <p class="doc-indent" style="margin-bottom:6px;">
            บัดนี้ ข้าพเจ้าได้รวบรวมสำเนาหนังสือสำคัญแสดงวุฒิการศึกษาของผู้สมัครเรียบร้อยแล้ว จึงขออนุญาตจัดทำหนังสือขอความอนุเคราะห์ตรวจสอบวุฒิการศึกษาไปยังสถานศึกษาเดิม เพื่อยืนยันความถูกต้องตามเอกสารต้นฉบับจริง
          </p>
          <p class="doc-indent" style="margin-bottom:12px;">
            จึงเรียนมาเพื่อโปรดพิจารณาอนุญาต
          </p>

          <table style="width:100%; border-collapse:collapse; margin-top:20px;">
            <tr>
              <td style="width:45%;"></td>
              <td style="width:55%; text-align:center;">
                <div style="margin-bottom:24px;">(ลงชื่อ)....................................................</div>
                <div>(${esc(data.teacherName)})</div>
                <div>${esc(data.teacherPos)}</div>
              </td>
            </tr>
          </table>

          <div style="margin-top:24px; border-top:1px dashed #999; padding-top:10px;">
            <div><b>ความเห็นผู้บังคับบัญชา / ผลการตรวจสอบ</b></div>
            <div style="margin-top:6px;">[ ] อนุญาต / วุฒิการศึกษาถูกต้อง &nbsp;&nbsp;&nbsp; [ ] ไม่อนุญาต / ข้อมูลไม่ตรงต้นฉบับ</div>
            <div style="margin-top:22px; text-align:right; padding-right:1.5cm;">
              ลงชื่อ....................................................ผู้อนุมัติ
            </div>
          </div>
        `);
      };

      if (mode === 'per_person') {
        const list = people.length > 0 ? people : [{ name: '........................................' }];
        return list.map(p => renderOne(list, p));
      }
      return [renderOne(people, null)];
    }
  },

  {
    id: 'external_verify_package',
    name: '2. หนังสือขอความอนุเคราะห์ตรวจสอบวุฒิ + บัญชีรายชื่อ (ตามภาพ 1 และ 2)',
    layout: 'external',
    fields: [
      { key: 'docNo', label: 'เลขที่หนังสือ', type: 'text', default: 'ศธ 07058.02/' },
      { key: 'orgName', label: 'ชื่อหน่วยงาน (หัวกระดาษขวา)', type: 'text', default: 'ศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง' },
      { key: 'orgAddress', label: 'ที่อยู่หน่วยงาน', type: 'textarea', default: '40/4 หมู่ 7 ตำบลคลองสอง อำเภอคลองหลวง\nจังหวัดปทุมธานี 12120' },
      { key: 'date', label: 'เดือน ปี', type: 'text', default: getDefaultThaiMonthYear() },
      { key: 'subject', label: 'เรื่อง', type: 'text', default: 'ขอความอนุเคราะห์ตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษา' },
      { key: 'to', label: 'เรียน (เช่น ผู้อำนวยการโรงเรียน...)', type: 'text', default: 'ผู้อำนวยการโรงเรียนวันครู2502' },
      { key: 'directorName', label: 'ชื่อผู้อำนวยการ (ผู้ลงนาม)', type: 'text', default: 'นางทัศดาพร ลองชัย' },
      { key: 'directorPos', label: 'ตำแหน่งผู้ลงนาม', type: 'text', default: 'ผู้อำนวยการศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง' },
      { key: 'footerUnit', label: 'งานเจ้าของเรื่อง (ท้ายกระดาษ)', type: 'text', default: 'งานการเรียนรู้เพื่อคุณวุฒิตามระดับ' },
      { key: 'phone', label: 'โทร.', type: 'text', default: '02-5240645' },
      { key: 'email', label: 'ไปรษณีย์อิเล็กทรอนิกส์', type: 'text', default: 'pte.akl_nfedc@dole.go.th' }
    ],
    render: (data, people, mode) => {
      const renderSet = (personList, targetSchool) => {
        const toText = targetSchool ? `ผู้อำนวยการ${targetSchool}` : data.to;

        const letterPage = `
          <div class="a4-page doc-font">
            <table style="width:100%; border-collapse:collapse;">
              <tr>
                <td style="width:36%; vertical-align:top; padding-top:1.5cm;">
                  ที่ ${esc(data.docNo)}
                </td>
                <td style="width:28%; vertical-align:top; text-align:center;">
                  <div style="width:3cm; height:3cm; margin:0 auto;" class="garuda-slot">
                    ${getGarudaHtml()}
                  </div>
                </td>
                <td style="width:36%; vertical-align:top; padding-top:1.5cm; line-height:1.15;">
                  <div>${esc(data.orgName)}</div>
                  <div>${nl2br(data.orgAddress)}</div>
                </td>
              </tr>
            </table>

            <div style="text-align:center; margin-top:10px; margin-bottom:12px;">
              ${esc(data.date)}
            </div>

            <table style="width:100%; border-collapse:collapse; margin-bottom:8px;">
              <tr>
                <td style="width:85px; vertical-align:top;">เรื่อง</td>
                <td>${esc(data.subject)}</td>
              </tr>
              <tr>
                <td style="vertical-align:top; padding-top:3px;">เรียน</td>
                <td style="padding-top:3px;">${esc(toText)}</td>
              </tr>
              <tr>
                <td style="vertical-align:top; padding-top:3px;">สิ่งที่ส่งมาด้วย</td>
                <td style="padding-top:3px;">
                  <table style="width:100%; border-collapse:collapse;">
                    <tr>
                      <td style="width:65%;">1. บัญชีรายชื่อขอตรวจสอบวุฒิการศึกษา</td>
                      <td>จำนวน 1 ชุด</td>
                    </tr>
                    <tr>
                      <td>2. สำเนาหนังสือสำคัญแสดงวุฒิการศึกษา</td>
                      <td>จำนวน ${personList.length || 1} ชุด</td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>

            <p class="doc-indent" style="margin-top:8px; margin-bottom:6px;">
              ด้วย ${esc(data.orgName)} มีความจำเป็นต้องตรวจสอบวุฒิการศึกษาของผู้ที่นำสำเนาหนังสือสำคัญแสดงวุฒิการศึกษามาใช้เป็นหลักฐานการสมัครเข้าเรียนต่อว่าเป็นหนังสือสำคัญแสดงวุฒิการศึกษาที่สถานศึกษาของท่านเป็นผู้ออกให้จริง เพื่อป้องกันการใช้วุฒิการศึกษาปลอม ในการสมัครเป็นนักศึกษา
            </p>
            <p class="doc-indent" style="margin-bottom:6px;">
              ${esc(data.orgName)} ใคร่ขอความอนุเคราะห์จากท่าน โปรดตรวจสอบสำเนาหนังสือสำคัญแสดงวุฒิการศึกษาดังรายชื่อที่แนบมาพร้อมนี้ ว่าเป็นสำเนาวุฒิการศึกษาที่ออกให้โดยสถานศึกษาของท่าน และมีข้อความตรงตามเอกสารต้นฉบับจริงหรือไม่ โปรดส่งผลการตรวจสอบวุฒิการศึกษา และสำเนาวุฒิการศึกษาที่ผ่านการตรวจสอบให้ทราบภายใน 30 วัน นับแต่วันที่ได้รับหนังสือฉบับนี้
            </p>
            <p class="doc-indent" style="margin-bottom:16px;">
              จึงเรียนมาเพื่อโปรดพิจารณาให้ความอนุเคราะห์ และขอขอบพระคุณเป็นอย่างสูงมา ณ โอกาสนี้
            </p>

            <table style="width:100%; border-collapse:collapse; margin-top:16px;">
              <tr>
                <td style="width:42%;"></td>
                <td style="width:58%; text-align:center;">
                  <div style="margin-bottom:34px;">ขอแสดงความนับถือ</div>
                  <div>(${esc(data.directorName)})</div>
                  <div>${esc(data.directorPos)}</div>
                </td>
              </tr>
            </table>

            <div style="position:absolute; bottom:2cm; left:3cm; font-size:15pt; line-height:1.15;">
              <div>${esc(data.footerUnit)}</div>
              <div>โทร. ${esc(data.phone)}</div>
              <div>ไปรษณีย์อิเล็กทรอนิกส์ : ${esc(data.email)}</div>
            </div>
          </div>
        `;

        const listPage = `
          <div class="a4-page doc-font">
            <div style="text-align:center; font-weight:bold; font-size:18pt; margin-bottom:2px;">
              ${esc(data.orgName)}
            </div>
            <div style="text-align:center; font-weight:bold; font-size:17pt; margin-bottom:12px;">
              บัญชีรายชื่อนักศึกษาที่ขอตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษา
            </div>

            ${buildPeopleTableHtml(personList)}

            <div style="margin-top:18px; padding-left:15px; line-height:1.5;">
              <div>[ ] สำเร็จการศึกษาจริง และเป็นวุฒิการศึกษาที่ถูกต้องทุกรายการ จำนวน ............... ราย</div>
              <div>[ ] เป็นเอกสารที่ไม่ถูกต้อง จำนวน ............... ราย (โปรดระบุรายละเอียดในช่องหมายเหตุ)</div>
            </div>

            <div style="margin-top:20px; padding-left:15px;">ตรวจสอบ และตรวจทานถูกต้องแล้ว</div>

            <div style="margin-top:22px; margin-left:25%; line-height:1.35;">
              <div style="margin-bottom:16px;">
                (ลงชื่อ) ........................................................ นายทะเบียน<br/>
                <span style="padding-left:45px;">( ........................................................ )</span>
              </div>
              <div>
                (ลงชื่อ) ........................................................ หัวหน้าสถานศึกษา<br/>
                <span style="padding-left:45px;">( ........................................................ )</span>
              </div>
            </div>

            <div style="text-align:center; margin-top:30px;">
              โปรดประทับตราสถาบันด้วยจึงสมบูรณ์
            </div>
          </div>
        `;

        return [letterPage, listPage];
      };

      if (mode === 'per_person' && people.length > 0) {
        return people.flatMap(p => renderSet([p], p.school));
      }
      return renderSet(people, '');
    }
  },

  {
    id: 'memo_lesson_plan',
    name: '3. บันทึกข้อความขออนุญาตส่งแผนการจัดการเรียนรู้ (ตามภาพที่ 3)',
    layout: 'memo',
    fields: [
      { key: 'org', label: 'ส่วนราชการ', type: 'text', default: 'งานการเรียนรู้เพื่อคุณวุฒิตามระดับ ศรช.คลองหลวง โทร. 02-5240645' },
      { key: 'docNo', label: 'ที่', type: 'text', default: 'ศธ 07058.02/' },
      { key: 'date', label: 'วันที่', type: 'text', default: getDefaultThaiMonthYear() },
      { key: 'subject', label: 'เรื่อง', type: 'text', default: 'ขออนุญาตส่งแผนการจัดการเรียนรู้รายสัปดาห์ ระดับ ม.ปลาย ศรช.คลองหลวง' },
      { key: 'to', label: 'เรียน', type: 'text', default: 'ผู้อำนวยการศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง' },
      { key: 'teacherName', label: 'ชื่อผู้สอน (หากใส่หลายคนด้านบนจะแทนที่อัตโนมัติ)', type: 'text', default: 'นางสาวสิรินดา โมลาศูน์' },
      { key: 'teacherPos', label: 'ตำแหน่ง', type: 'text', default: 'ครูศูนย์การเรียนชุมชน' },
      { key: 'planDetail', label: 'รายละเอียดแผนฯ', type: 'textarea', default: 'ระดับ ม.ปลาย รายสัปดาห์ ครั้งที่ 5 วันที่ 29 พฤศจิกายน 2569 หลักสูตรส่งเสริมการเรียนรู้เพื่อคุณวุฒิตามระดับการศึกษาขั้นพื้นฐาน พุทธศักราช 2567 วิชาสังคมศึกษา ประวัติศาสตร์และหน้าที่พลเมือง ให้กับนักศึกษาระดับมัธยมศึกษาตอนปลาย ประจำภาคเรียนที่ 2 ปีการศึกษา 2569 ณ ศรช.ระดับตำบลคลองหลวง' },
      { key: 'committee1', label: 'ประธานกรรมการ', type: 'text', default: 'นายเกียรติศักดิ์ หมั่นอุตสาห์' },
      { key: 'committee2', label: 'กรรมการ (คนที่ 1)', type: 'text', default: 'นางสาวบุศรินทร์ กิตติศิลป์ธนากร' },
      { key: 'committee3', label: 'กรรมการ (คนที่ 2)', type: 'text', default: 'นางสาวนิศารัตน์ ดอนปัญญาไพร' }
    ],
    render: (data, people, mode) => {
      const targets = (mode === 'per_person' && people.length > 0)
        ? people.map(p => p.name)
        : [data.teacherName];

      return targets.map(tName => buildMemoShell(data, `
        <p class="doc-indent" style="margin-bottom:6px;">
          ด้วย ข้าพเจ้า ${esc(tName)} ${esc(data.teacherPos)} ได้จัดทำแผนการเรียนรู้${esc(data.planDetail)}
        </p>
        <p class="doc-indent" style="margin-bottom:6px;">
          บัดนี้ ข้าพเจ้า ได้ดำเนินการจัดการแผนการจัดการเรียนรู้ เสร็จสิ้นเรียบร้อย ขอส่งแผนการจัดการการสอนของหลักสูตรส่งเสริมการเรียนรู้เพื่อคุณวุฒิตามระดับการศึกษาขั้นพื้นฐาน พุทธศักราช 2567 ให้กับนักศึกษาระดับมัธยมศึกษาตอนปลาย ประจำภาคเรียนที่ 2 ปีการศึกษา 2569 ตามเอกสารดังแนบ
        </p>
        <div style="margin-left:2.5cm; margin-bottom:2px;">จึงเรียนมาเพื่อโปรด</div>
        <div style="margin-left:2.5cm;">1. ทราบ</div>
        <div style="margin-left:2.5cm; margin-bottom:14px;">2. อนุญาตแผนการจัดการเรียนรู้รายสัปดาห์ ภาคเรียนที่ 2 ปีการศึกษา 2569</div>

        <table style="width:100%; border-collapse:collapse; margin-top:16px; margin-bottom:20px;">
          <tr>
            <td style="width:45%;"></td>
            <td style="width:55%; text-align:center;">
              <div>(${esc(tName)})</div>
              <div>${esc(data.teacherPos)}</div>
            </td>
          </tr>
        </table>

        <div style="line-height:1.2; margin-top:8px;">
          <div style="margin-bottom:14px;">
            ลงชื่อ.................................................ประธานกรรมการ<br/>
            <span style="padding-left:38px;">(${esc(data.committee1)})</span><br/>
            <span style="padding-left:48px;">ครูศูนย์การเรียนรู้</span>
          </div>
          <div style="margin-bottom:14px;">
            ลงชื่อ.................................................กรรมการ<br/>
            <span style="padding-left:38px;">(${esc(data.committee2)})</span><br/>
            <span style="padding-left:48px;">ครูศูนย์การเรียนรู้</span>
          </div>
          <div>
            ลงชื่อ.................................................กรรมการ<br/>
            <span style="padding-left:38px;">(${esc(data.committee3)})</span><br/>
            <span style="padding-left:48px;">ครูศูนย์การเรียนรู้</span>
          </div>
        </div>
      `));
    }
  }
];

// โครงร่าง "บันทึกข้อความ":
// ครุฑ 1.5 ซม. | บันทึกข้อความ 28pt | ส่วนราชการ/ที่/วันที่/เรื่อง/เรียน 20pt ตัวหนา
function buildMemoShell(data, innerBodyHtml) {
  return `
    <div class="a4-page memo-page doc-font">
      <table style="width:100%; border-collapse:collapse; margin-bottom:6px;">
        <tr>
          <td style="width:1.6cm; vertical-align:bottom; padding:0;">
            <div style="width:1.5cm; height:1.5cm;" class="garuda-slot">
              ${getGarudaHtml()}
            </div>
          </td>
          <td style="text-align:center; vertical-align:bottom; font-size:28pt; font-weight:bold; line-height:1; padding-right:1.6cm;">
            บันทึกข้อความ
          </td>
        </tr>
      </table>

      <div style="border-bottom:1px solid #000; padding-bottom:4px; margin-bottom:6px; line-height:1.15;">
        <div><span style="font-size:20pt; font-weight:bold;">ส่วนราชการ</span> ${esc(data.org || '')}</div>
        <table style="width:100%; border-collapse:collapse;">
          <tr>
            <td style="width:52%; padding:0;"><span style="font-size:20pt; font-weight:bold;">ที่</span> ${esc(data.docNo || '')}</td>
            <td style="width:48%; padding:0;"><span style="font-size:20pt; font-weight:bold;">วันที่</span> ${esc(data.date || '')}</td>
          </tr>
        </table>
        <div><span style="font-size:20pt; font-weight:bold;">เรื่อง</span> ${esc(data.subject || '')}</div>
      </div>

      <div style="margin-bottom:8px;">
        <span style="font-size:20pt; font-weight:bold;">เรียน</span> ${esc(data.to || '')}
      </div>

      <div style="text-align:left;">
        ${innerBodyHtml}
      </div>
    </div>
  `;
}

// =========================================================================
// โครงสร้างหัวกระดาษสำหรับแบบฟอร์มที่แอดมินสร้างเอง
// =========================================================================
function buildExternalCustomShell(data, innerBodyHtml) {
  return `
    <div class="a4-page doc-font">
      <table style="width:100%; border-collapse:collapse;">
        <tr>
          <td style="width:36%; vertical-align:top; padding-top:1.5cm;">ที่ ${esc(data.docNo || '')}</td>
          <td style="width:28%; vertical-align:top; text-align:center;">
            <div style="width:3cm; height:3cm; margin:0 auto;" class="garuda-slot">${getGarudaHtml()}</div>
          </td>
          <td style="width:36%; vertical-align:top; padding-top:1.5cm; line-height:1.15;">
            <div>${esc(data.org || '')}</div>
          </td>
        </tr>
      </table>
      <div style="text-align:center; margin-top:10px; margin-bottom:12px;">${esc(data.date || '')}</div>
      <table style="width:100%; border-collapse:collapse; margin-bottom:8px;">
        <tr><td style="width:65px; vertical-align:top;">เรื่อง</td><td>${esc(data.subject || '')}</td></tr>
        <tr><td style="vertical-align:top; padding-top:3px;">เรียน</td><td style="padding-top:3px;">${esc(data.to || '')}</td></tr>
      </table>
      <div style="text-align:left;">${innerBodyHtml}</div>
    </div>
  `;
}

function buildPlainCustomShell(data, innerBodyHtml) {
  return `
    <div class="a4-page doc-font">
      <div style="text-align:center; font-weight:bold; font-size:18pt; margin-bottom:2px;">${esc(data.org || '')}</div>
      <div style="text-align:center; font-weight:bold; font-size:17pt; margin-bottom:12px;">${esc(data.subject || '')}</div>
      <div style="text-align:left;">${innerBodyHtml}</div>
    </div>
  `;
}

// =========================================================================
// State และ Helper Functions
// =========================================================================
let allTemplates = [];
let currentTemplateId = BUILTIN_TEMPLATES[0].id;
let formValues = {};

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function nl2br(str) {
  return esc(str).replace(/\n/g, '<br/>');
}

function getGarudaHtml() {
  const customImg = localStorage.getItem(STORAGE_KEYS.GARUDA_IMG);
  if (customImg) {
    return `<img src="${customImg}" alt="ตราครุฑ" style="width:100%;height:100%;object-fit:contain;" />`;
  }
  return `
    <img src="garuda.png" alt="ตราครุฑ"
         style="width:100%;height:100%;object-fit:contain;"
         onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='block';" />
    <div style="display:none; width:100%; height:100%;">${DEFAULT_GARUDA_SVG}</div>
  `;
}

function parseBatchPeople(raw) {
  const text = (raw || '').trim();
  if (!text) return [];

  const hasTabs = text.includes('\t');
  let items = [];

  if (hasTabs) {
    items = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    return items.map(line => {
      const cols = line.split('\t').map(c => c.trim());
      if (cols.length >= 2 && /^\d+$/.test(cols[0])) {
        return { id: cols[0], name: cols[1], degree: cols[2] || '', year: cols[3] || '', school: cols[4] || '' };
      }
      return { id: '', name: cols[0] || '', degree: cols[1] || '', year: cols[2] || '', school: cols[3] || '' };
    });
  }

  items = text.split(/[,\n]+/).map(s => s.trim()).filter(Boolean);
  return items.map(item => {
    if (item.includes('|')) {
      const parts = item.split('|').map(p => p.trim());
      return {
        id: parts[0] || '',
        name: parts[1] || parts[0] || '',
        degree: parts[2] || '',
        year: parts[3] || '',
        school: parts[4] || ''
      };
    }
    return { id: '', name: item, degree: '', year: '', school: '' };
  });
}

function loadAllTemplates() {
  const savedCustom = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_TEMPLATES) || '[]');
  const hydratedCustom = savedCustom.map(tpl => {
    const baseFields = [
      { key: 'org', label: 'ส่วนราชการ / หน่วยงาน', type: 'text', default: 'ศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง' },
      { key: 'docNo', label: 'ที่ / เลขที่หนังสือ', type: 'text', default: 'ศธ 07058.02/' },
      { key: 'date', label: 'วันที่', type: 'text', default: getDefaultThaiMonthYear() },
      { key: 'subject', label: 'เรื่อง', type: 'text', default: tpl.defaultSubject || '' },
      { key: 'to', label: 'เรียน', type: 'text', default: 'ผู้อำนวยการศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง' },
      ...(tpl.customFields || []),
      { key: 'signerName', label: 'ชื่อผู้ลงนาม', type: 'text', default: tpl.defaultSigner || 'นางสาวสิรินดา โมลาศูน์' },
      { key: 'signerPos', label: 'ตำแหน่งผู้ลงนาม', type: 'text', default: tpl.defaultSignerPos || 'ครูศูนย์การเรียนชุมชน' }
    ];

    return {
      ...tpl,
      isCustom: true,
      fields: baseFields,
      render: (data, people, mode) => {
        const renderDoc = (personList, singlePerson) => {
          const tableMarker = '___TABLE_PLACEHOLDER___';
          let rawBody = tpl.bodyTemplate || '';

          // แทนที่ตัวแปรของข้อมูลบุคคล
          const p = singlePerson || personList[0] || { name: '', id: '', degree: '', year: '', school: '' };
          const allNames = personList.map(x => x.name).filter(Boolean).join(', ');

          rawBody = rawBody
            .replace(/\{\{name\}\}/g, singlePerson ? (p.name || '') : (allNames || ''))
            .replace(/\{\{id\}\}/g, p.id || '')
            .replace(/\{\{degree\}\}/g, p.degree || '')
            .replace(/\{\{year\}\}/g, p.year || '')
            .replace(/\{\{school\}\}/g, p.school || '')
            .replace(/\{\{table\}\}/g, tableMarker);

          // แทนที่ตัวแปรจากช่องกรอกทั้งหมด (ทั้งพื้นฐานและที่แอดมินเพิ่มเอง)
          Object.keys(data).forEach(k => {
            const regex = new RegExp(`\\{\\{${k}\\}\\}`, 'g');
            rawBody = rawBody.replace(regex, data[k] || '');
          });

          const paragraphsHtml = rawBody.split(/\n\n+/).map(para => {
            const trimmed = para.trim();
            if (trimmed === tableMarker) {
              return buildPeopleTableHtml(singlePerson ? [singlePerson] : personList);
            }
            const safeHtml = nl2br(trimmed).replace(tableMarker, buildPeopleTableHtml(singlePerson ? [singlePerson] : personList));
            return `<p class="doc-indent" style="margin-bottom:6px;">${safeHtml}</p>`;
          }).join('');

          const signatureHtml = `
            <table style="width:100%; border-collapse:collapse; margin-top:26px;">
              <tr>
                <td style="width:45%;"></td>
                <td style="width:55%; text-align:center;">
                  <div style="margin-bottom:28px;">(ลงชื่อ)....................................................</div>
                  <div>(${esc(data.signerName || '')})</div>
                  <div>${esc(data.signerPos || '')}</div>
                </td>
              </tr>
            </table>
          `;

          if (tpl.layout === 'external') return buildExternalCustomShell(data, paragraphsHtml + signatureHtml);
          if (tpl.layout === 'plain') return buildPlainCustomShell(data, paragraphsHtml + signatureHtml);
          return buildMemoShell(data, paragraphsHtml + signatureHtml);
        };

        if (mode === 'per_person' && people.length > 0) {
          return people.map(p => renderDoc(people, p));
        }
        return [renderDoc(people, null)];
      }
    };
  });

  allTemplates = [...BUILTIN_TEMPLATES, ...hydratedCustom];
}

function renderTemplateDropdown() {
  const select = document.getElementById('templateSelect');
  select.innerHTML = allTemplates.map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('');
  select.value = currentTemplateId;
}

function renderDynamicFields() {
  const tpl = allTemplates.find(t => t.id === currentTemplateId) || allTemplates[0];
  const container = document.getElementById('dynamicFields');
  formValues = {};

  container.innerHTML = tpl.fields.map(f => {
    formValues[f.key] = f.default || '';
    if (f.type === 'textarea') {
      return `
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">${esc(f.label)}</label>
          <textarea data-key="${esc(f.key)}" rows="3"
            class="field-input w-full p-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">${esc(f.default || '')}</textarea>
        </div>
      `;
    }
    return `
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">${esc(f.label)}</label>
        <input data-key="${esc(f.key)}" type="text" value="${esc(f.default || '')}"
          class="field-input w-full p-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
      </div>
    `;
  }).join('');

  container.querySelectorAll('.field-input').forEach(el => {
    el.addEventListener('input', (e) => {
      formValues[e.target.dataset.key] = e.target.value;
      updatePreview();
    });
  });
}

function updatePreview() {
  const tpl = allTemplates.find(t => t.id === currentTemplateId) || allTemplates[0];
  const rawPeople = document.getElementById('batchPeopleInput').value;
  const people = parseBatchPeople(rawPeople);
  const mode = document.querySelector('input[name="batchMode"]:checked').value;

  const badge = document.getElementById('parsedCountBadge');
  badge.textContent = people.length > 0
    ? `✅ ตรวจพบรายชื่อทั้งหมด ${people.length} คน (${mode === 'per_person' ? 'สร้างแยกฉบับละ 1 คน' : 'รวมทุกคนในชุดเดียว'})`
    : 'ℹ️ ยังไม่ได้ระบุรายชื่อ (ระบบจะแสดงฟอร์มตัวอย่าง 1 ฉบับ)';

  const pagesHtml = tpl.render(formValues, people, mode);
  document.getElementById('previewContainer').innerHTML = pagesHtml.join('');
  document.getElementById('desktopPageCount').textContent = pagesHtml.length;
  document.getElementById('mobilePageCount').textContent = pagesHtml.length;
}

// =========================================================================
// ส่งออกไฟล์ Word (.doc)
// =========================================================================
async function imageUrlToDataUrl(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 240;
        canvas.height = img.naturalHeight || 260;
        canvas.getContext('2d').drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve('');
      }
    };
    img.onerror = () => resolve('');
    img.src = url;
  });
}

async function svgToPngDataUrl(svgHtml) {
  return new Promise((resolve) => {
    try {
      const wrappedSvg = svgHtml.includes('xmlns=') ? svgHtml : svgHtml.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
      const base64 = btoa(unescape(encodeURIComponent(wrappedSvg)));
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 240;
        canvas.height = 260;
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => resolve('');
      img.src = 'data:image/svg+xml;base64,' + base64;
    } catch {
      resolve('');
    }
  });
}

async function exportToWordDoc() {
  const previewClone = document.getElementById('previewContainer').cloneNode(true);
  const customGaruda = localStorage.getItem(STORAGE_KEYS.GARUDA_IMG);
  const garudaPng = customGaruda
    || await imageUrlToDataUrl('garuda.png')
    || await svgToPngDataUrl(DEFAULT_GARUDA_SVG);

  if (garudaPng) {
    previewClone.querySelectorAll('.garuda-slot').forEach(slot => {
      const isMemo = slot.closest('.memo-page') !== null;
      const sizePx = isMemo ? '57' : '113';
      const sizeCm = isMemo ? '1.5cm' : '3cm';
      slot.innerHTML = `<img src="${garudaPng}" width="${sizePx}" height="${sizePx}" style="height:${sizeCm}; width:auto;" />`;
    });
  }

  const pages = Array.from(previewClone.querySelectorAll('.a4-page'));
  const wordBody = pages.map((page, idx) => {
    const pageBreak = idx < pages.length - 1 ? '<br clear="all" style="page-break-before:always;" />' : '';
    return `<div>${page.innerHTML}</div>${pageBreak}`;
  }).join('');

  const htmlContent = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8" />
      <style>
        @page WordSection1 {
          size: 21cm 29.7cm;
          margin: 2cm 2cm 2cm 3cm;
        }
        div.WordSection1 { page: WordSection1; }
        body, div, p, td, th {
          font-family: "TH SarabunPSK", "TH Sarabun New", "Sarabun", sans-serif;
          font-size: 16pt;
          text-align: left;
        }
        .doc-indent { text-indent: 2.5cm; }
        table.doc-table { width: 100%; border-collapse: collapse; }
        table.doc-table th, table.doc-table td { border: 1pt solid #000; padding: 4pt; }
      </style>
    </head>
    <body>
      <div class="WordSection1">${wordBody}</div>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', htmlContent], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `เอกสาร_${formValues.subject ? formValues.subject.slice(0, 25) : 'สกร'}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// =========================================================================
// ประวัติในเครื่อง & ตัวสร้างฟอร์มแอดมิน (Admin Form Builder)
// =========================================================================
function renderHistoryList() {
  const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]');
  const el = document.getElementById('savedHistoryList');
  if (list.length === 0) {
    el.innerHTML = '<div class="text-slate-400">ยังไม่มีข้อมูลที่บันทึกไว้</div>';
    return;
  }
  el.innerHTML = list.map((item, idx) => `
    <div class="flex items-center justify-between bg-white p-2 rounded border">
      <button class="text-left truncate flex-1 hover:text-blue-600" onclick="loadHistoryItem(${idx})">
        <div class="font-medium truncate">${esc(item.title)}</div>
        <div class="text-[10px] text-slate-400">${esc(item.savedAt)}</div>
      </button>
      <button onclick="deleteHistoryItem(${idx})" class="text-red-500 ml-2 px-1">&times;</button>
    </div>
  `).join('');
}

window.loadHistoryItem = (idx) => {
  const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]');
  const item = list[idx];
  if (!item) return;
  currentTemplateId = item.templateId;
  document.getElementById('templateSelect').value = currentTemplateId;
  renderDynamicFields();
  Object.assign(formValues, item.formValues);
  document.querySelectorAll('.field-input').forEach(el => {
    if (formValues[el.dataset.key] !== undefined) el.value = formValues[el.dataset.key];
  });
  document.getElementById('batchPeopleInput').value = item.batchPeople || '';
  updatePreview();
};

window.deleteHistoryItem = (idx) => {
  const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]');
  list.splice(idx, 1);
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(list));
  renderHistoryList();
};

// จัดการช่องกรอกพิเศษในหน้าต่างแอดมิน
let adminDraftFields = [];

function renderAdminDraftFields() {
  const container = document.getElementById('adminCustomFieldsList');
  if (adminDraftFields.length === 0) {
    container.innerHTML = '<div class="text-[11px] text-slate-400 italic">ยังไม่มีช่องกรอกเพิ่มเติม</div>';
    return;
  }
  container.innerHTML = adminDraftFields.map((f, idx) => `
    <div class="grid grid-cols-12 gap-1.5 items-center bg-white p-2 rounded border">
      <input type="text" value="${esc(f.label)}" placeholder="ชื่อช่อง (เช่น ระดับชั้น)"
        onchange="updateAdminDraftField(${idx}, 'label', this.value)"
        class="col-span-4 p-1.5 border rounded text-xs" />
      <input type="text" value="${esc(f.key)}" placeholder="ตัวแปร (เช่น level)"
        onchange="updateAdminDraftField(${idx}, 'key', this.value)"
        class="col-span-3 p-1.5 border rounded text-xs font-mono" />
      <select onchange="updateAdminDraftField(${idx}, 'type', this.value)" class="col-span-2 p-1.5 border rounded text-xs bg-white">
        <option value="text" ${f.type === 'text' ? 'selected' : ''}>ข้อความสั้น</option>
        <option value="textarea" ${f.type === 'textarea' ? 'selected' : ''}>ข้อความยาว</option>
      </select>
      <input type="text" value="${esc(f.default || '')}" placeholder="ค่าเริ่มต้น"
        onchange="updateAdminDraftField(${idx}, 'default', this.value)"
        class="col-span-2 p-1.5 border rounded text-xs" />
      <button type="button" onclick="removeAdminDraftField(${idx})" class="col-span-1 text-red-500 font-bold text-center">&times;</button>
    </div>
  `).join('');

  // อัปเดตปุ่มแทรกตัวแปรของช่องที่เพิ่มเอง
  const bar = document.getElementById('adminTokenBar');
  bar.querySelectorAll('.custom-token-btn').forEach(b => b.remove());
  adminDraftFields.forEach(f => {
    if (!f.key) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'custom-token-btn text-[11px] px-2 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 rounded border border-emerald-300';
    btn.textContent = `+ ${f.label || f.key} {{${f.key}}}`;
    btn.addEventListener('click', () => insertTokenToAdminBody(`{{${f.key}}}`));
    bar.appendChild(btn);
  });
}

window.updateAdminDraftField = (idx, prop, val) => {
  if (prop === 'key') val = val.replace(/[^a-zA-Z0-9_]/g, '');
  adminDraftFields[idx][prop] = val;
  renderAdminDraftFields();
};

window.removeAdminDraftField = (idx) => {
  adminDraftFields.splice(idx, 1);
  renderAdminDraftFields();
};

function insertTokenToAdminBody(token) {
  const textarea = document.getElementById('adminTplBody');
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const text = textarea.value;
  textarea.value = text.substring(0, start) + token + text.substring(end);
  textarea.focus();
  textarea.selectionStart = textarea.selectionEnd = start + token.length;
}

function resetAdminForm() {
  document.getElementById('adminEditId').value = '';
  document.getElementById('adminTplName').value = '';
  document.getElementById('adminTplLayout').value = 'memo';
  document.getElementById('adminTplSubject').value = '';
  document.getElementById('adminTplBody').value = '';
  document.getElementById('adminTplSigner').value = 'นางสาวสิรินดา โมลาศูน์';
  document.getElementById('adminTplSignerPos').value = 'ครูศูนย์การเรียนชุมชน';
  adminDraftFields = [];
  renderAdminDraftFields();
}

function renderCustomTemplateList() {
  const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_TEMPLATES) || '[]');
  const el = document.getElementById('customTemplateList');
  if (list.length === 0) {
    el.innerHTML = '<div class="text-slate-400">ยังไม่มีแบบฟอร์มที่สร้างเอง</div>';
    return;
  }
  el.innerHTML = list.map((t, i) => `
    <div class="flex items-center justify-between bg-slate-50 p-2 rounded border">
      <div>
        <div class="font-medium">${esc(t.name)}</div>
        <div class="text-[10px] text-slate-500">ประเภท: ${esc(t.layout)} • ช่องเพิ่มเติม: ${(t.customFields || []).length} ช่อง</div>
      </div>
      <div class="flex gap-2">
        <button onclick="editCustomTemplate(${i})" class="text-blue-600 hover:underline">แก้ไข</button>
        <button onclick="deleteCustomTemplate(${i})" class="text-red-600 hover:underline">ลบ</button>
      </div>
    </div>
  `).join('');
}

window.editCustomTemplate = (idx) => {
  const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_TEMPLATES) || '[]');
  const t = list[idx];
  if (!t) return;
  document.getElementById('adminEditId').value = t.id;
  document.getElementById('adminTplName').value = t.name;
  document.getElementById('adminTplLayout').value = t.layout || 'memo';
  document.getElementById('adminTplSubject').value = t.defaultSubject || '';
  document.getElementById('adminTplBody').value = t.bodyTemplate || '';
  document.getElementById('adminTplSigner').value = t.defaultSigner || '';
  document.getElementById('adminTplSignerPos').value = t.defaultSignerPos || '';
  adminDraftFields = JSON.parse(JSON.stringify(t.customFields || []));
  renderAdminDraftFields();
};

window.deleteCustomTemplate = (idx) => {
  const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_TEMPLATES) || '[]');
  list.splice(idx, 1);
  localStorage.setItem(STORAGE_KEYS.CUSTOM_TEMPLATES, JSON.stringify(list));
  loadAllTemplates();
  currentTemplateId = allTemplates[0].id;
  renderTemplateDropdown();
  renderDynamicFields();
  updatePreview();
  renderCustomTemplateList();
};

// =========================================================================
// Event Listeners
// =========================================================================
document.addEventListener('DOMContentLoaded', () => {
  loadAllTemplates();
  renderTemplateDropdown();
  renderDynamicFields();
  renderHistoryList();

  document.getElementById('batchPeopleInput').value = '9318|เด็กหญิง ณัฐมน ขันธสิทธิ์|ประถมศึกษา|2567|โรงเรียนวันครู2502';
  updatePreview();

  document.getElementById('templateSelect').addEventListener('change', (e) => {
    currentTemplateId = e.target.value;
    renderDynamicFields();
    updatePreview();
  });

  document.getElementById('batchPeopleInput').addEventListener('input', updatePreview);
  document.querySelectorAll('input[name="batchMode"]').forEach(r => r.addEventListener('change', updatePreview));

  document.getElementById('csvFileInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const lines = evt.target.result.split(/\r?\n/).filter(Boolean);
      const formatted = lines.map(line => line.split(',').map(c => c.trim()).join('|')).join('\n');
      document.getElementById('batchPeopleInput').value = formatted.replace(/\|/g, '\t');
      updatePreview();
    };
    reader.readAsText(file, 'UTF-8');
  });

  document.getElementById('btnPrintPdf').addEventListener('click', () => window.print());
  document.getElementById('btnExportDoc').addEventListener('click', exportToWordDoc);

  document.getElementById('btnSaveHistory').addEventListener('click', () => {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]');
    list.unshift({
      templateId: currentTemplateId,
      title: formValues.subject || 'เอกสารไม่มีชื่อเรื่อง',
      formValues: { ...formValues },
      batchPeople: document.getElementById('batchPeopleInput').value,
      savedAt: new Date().toLocaleString('th-TH')
    });
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(list.slice(0, 20)));
    renderHistoryList();
    alert('บันทึกข้อมูลลงในเบราว์เซอร์เรียบร้อยแล้ว');
  });

  document.getElementById('garudaUpload').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      localStorage.setItem(STORAGE_KEYS.GARUDA_IMG, evt.target.result);
      updatePreview();
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('btnResetGaruda').addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEYS.GARUDA_IMG);
    updatePreview();
  });

  const formPanel = document.getElementById('formPanel');
  const previewPanel = document.getElementById('previewPanel');
  const tabForm = document.getElementById('tabMobileForm');
  const tabPreview = document.getElementById('tabMobilePreview');

  tabForm.addEventListener('click', () => {
    formPanel.classList.remove('hidden');
    previewPanel.classList.add('hidden');
    tabForm.className = 'flex-1 py-2.5 text-center border-b-2 border-blue-600 text-blue-600 bg-blue-50/50';
    tabPreview.className = 'flex-1 py-2.5 text-center border-b-2 border-transparent text-slate-600';
  });

  tabPreview.addEventListener('click', () => {
    formPanel.classList.add('hidden');
    previewPanel.classList.remove('hidden');
    tabPreview.className = 'flex-1 py-2.5 text-center border-b-2 border-blue-600 text-blue-600 bg-blue-50/50';
    tabForm.className = 'flex-1 py-2.5 text-center border-b-2 border-transparent text-slate-600';
  });

  // ระบบแอดมิน
  const adminModal = document.getElementById('adminModal');
  document.getElementById('btnOpenAdmin').addEventListener('click', () => {
    renderCustomTemplateList();
    renderAdminDraftFields();
    adminModal.classList.remove('hidden');
  });
  document.getElementById('btnCloseAdmin').addEventListener('click', () => adminModal.classList.add('hidden'));
  document.getElementById('btnResetAdminForm').addEventListener('click', resetAdminForm);

  document.getElementById('btnAdminAddField').addEventListener('click', () => {
    const idx = adminDraftFields.length + 1;
    adminDraftFields.push({ label: `ช่องเพิ่มเติม ${idx}`, key: `field${idx}`, type: 'text', default: '' });
    renderAdminDraftFields();
  });

  document.querySelectorAll('.token-btn').forEach(btn => {
    btn.addEventListener('click', () => insertTokenToAdminBody(btn.dataset.token));
  });

  document.getElementById('btnAddCustomTemplate').addEventListener('click', () => {
    const editId = document.getElementById('adminEditId').value;
    const name = document.getElementById('adminTplName').value.trim();
    const layout = document.getElementById('adminTplLayout').value;
    const defaultSubject = document.getElementById('adminTplSubject').value.trim();
    const bodyTemplate = document.getElementById('adminTplBody').value.trim();
    const defaultSigner = document.getElementById('adminTplSigner').value.trim();
    const defaultSignerPos = document.getElementById('adminTplSignerPos').value.trim();

    if (!name || !bodyTemplate) {
      alert('กรุณากรอกชื่อแบบฟอร์มและเนื้อหาเอกสาร');
      return;
    }

    const cleanFields = adminDraftFields.filter(f => f.label && f.key);
    const savedCustom = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_TEMPLATES) || '[]');
    const targetId = editId || ('custom_' + Date.now());
    const newTpl = {
      id: targetId,
      name,
      layout,
      defaultSubject,
      bodyTemplate,
      defaultSigner,
      defaultSignerPos,
      customFields: cleanFields
    };

    if (editId) {
      const idx = savedCustom.findIndex(t => t.id === editId);
      if (idx !== -1) savedCustom[idx] = newTpl;
      else savedCustom.push(newTpl);
    } else {
      savedCustom.push(newTpl);
    }

    localStorage.setItem(STORAGE_KEYS.CUSTOM_TEMPLATES, JSON.stringify(savedCustom));
    loadAllTemplates();
    currentTemplateId = targetId;
    renderTemplateDropdown();
    renderDynamicFields();
    updatePreview();
    renderCustomTemplateList();
    resetAdminForm();
    adminModal.classList.add('hidden');
  });

  // สำรอง/นำเข้าแบบฟอร์ม (.json)
  document.getElementById('btnExportTemplates').addEventListener('click', () => {
    const data = localStorage.getItem(STORAGE_KEYS.CUSTOM_TEMPLATES) || '[]';
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sgr_custom_templates.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('importTemplatesInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const imported = JSON.parse(evt.target.result);
        if (!Array.isArray(imported)) throw new Error('invalid');
        const current = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_TEMPLATES) || '[]');
        localStorage.setItem(STORAGE_KEYS.CUSTOM_TEMPLATES, JSON.stringify([...current, ...imported]));
        loadAllTemplates();
        renderTemplateDropdown();
        renderCustomTemplateList();
        alert(`นำเข้าแบบฟอร์มสำเร็จ ${imported.length} รายการ`);
      } catch {
        alert('ไฟล์ JSON ไม่ถูกต้อง');
      }
    };
    reader.readAsText(file, 'UTF-8');
  });
});
