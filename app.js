const STORAGE_KEYS = {
  CUSTOM_TEMPLATES: 'sgr_custom_templates_v2',
  GARUDA_IMG: 'sgr_garuda_img_v2',
  HISTORY: 'sgr_doc_history_v2'
};

const DEFAULT_GARUDA_SVG = `<svg viewBox="0 0 100 108" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#111" stroke-width="2.2">
  <path d="M50 8 C46 14 44 20 46 26 L50 30 L54 26 C56 20 54 14 50 8 Z" fill="#111"/>
  <path d="M46 28 C34 22 16 26 8 38 C16 40 24 38 30 35 C20 42 12 52 14 60 C22 56 30 50 36 45 C32 54 32 64 38 72 L45 64 L44 92 L50 98 L56 92 L55 64 L62 72 C68 64 68 54 64 45 C70 50 78 56 86 60 C88 52 80 42 70 35 C76 38 84 40 92 38 C84 26 66 22 54 28 Z"/>
  <circle cx="50" cy="46" r="6" fill="#fff"/>
</svg>`;

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function nl2br(str) {
  return esc(str)
    .replace(/ {2,}/g, m => ' ' + '&nbsp;'.repeat(m.length - 1))
    .replace(/\n/g, '<br/>');
}

function getGarudaHtml() {
  const customImg = localStorage.getItem(STORAGE_KEYS.GARUDA_IMG);
  if (customImg) {
    return `<img src="${customImg}" alt="ตราครุฑ" style="width:100%;height:100%;object-fit:contain;" />`;
  }
  return `
    <img src="garuda.png" alt="ตราครุฑ" style="width:100%;height:100%;object-fit:contain;"
         onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='block';" />
    <div style="display:none; width:100%; height:100%;">${DEFAULT_GARUDA_SVG}</div>
  `;
}

function parseBatchPeople(raw) {
  const text = (raw || '').trim();
  if (!text) return [];
  if (text.includes('\t')) {
    return text.split(/\r?\n/).map(s => s.trim()).filter(Boolean).map(line => {
      const cols = line.split('\t').map(c => c.trim());
      if (cols.length >= 2 && /^\d+$/.test(cols[0])) {
        return { id: cols[0], name: cols[1], degree: cols[2] || '', year: cols[3] || '', school: cols[4] || '', note: cols[5] || '' };
      }
      return { id: '', name: cols[0] || '', degree: cols[1] || '', year: cols[2] || '', school: cols[3] || '', note: cols[4] || '' };
    });
  }
  return text.split(/[,\n]+/).map(s => s.trim()).filter(Boolean).map(item => {
    if (item.includes('|')) {
      const p = item.split('|').map(x => x.trim());
      return { id: p[0] || '', name: p[1] || p[0] || '', degree: p[2] || '', year: p[3] || '', school: p[4] || '', note: p[5] || '' };
    }
    return { id: '', name: item, degree: '', year: '', school: '', note: '' };
  });
}

function buildPeopleTableHtml(people) {
  const rows = people.length > 0 ? people : [{ id: '', name: '', degree: '', year: '', note: '' }];
  return `
    <table class="doc-table">
      <thead>
        <tr>
          <th style="width:7%;">ที่</th>
          <th style="width:15%;">รหัสประจำตัว</th>
          <th style="width:33%;">ชื่อ – นามสกุล</th>
          <th style="width:17%;">วุฒิการศึกษา</th>
          <th style="width:11%;">ปีที่จบ</th>
          <th style="width:17%;">หมายเหตุ</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map((p, i) => `
          <tr>
            <td style="text-align:center;">${i + 1}</td>
            <td style="text-align:center;">${esc(p.id || '-')}</td>
            <td>${esc(p.name || '')}</td>
            <td style="text-align:center;">${esc(p.degree || '-')}</td>
            <td style="text-align:center;">${esc(p.year || '-')}</td>
            <td>${esc(p.note || '')}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function buildAttachmentPageHtml(orgName, attachmentTitle, people) {
  return `
    <div class="a4-page attachment-page doc-font">
      <div style="text-align:center; font-weight:bold; font-size:16pt; line-height:1.4; margin-bottom:14px;">
        <div>${esc(orgName || '')}</div>
        <div>${esc(attachmentTitle || 'บัญชีรายชื่อนักศึกษาที่ขอตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษา')}</div>
      </div>

      ${buildPeopleTableHtml(people)}

      <div style="margin-top:16px; padding-left:14mm; line-height:1.6; font-size:16pt;">
        <div style="margin-bottom:6px;">
          <span class="word-checkbox"></span>สำเร็จการศึกษาจริง และเป็นวุฒิการศึกษาที่ถูกต้องทุกรายการ จำนวน ............ ราย
        </div>
        <div>
          <span class="word-checkbox"></span>เป็นเอกสารที่ไม่ถูกต้อง จำนวน ............ ราย (โปรดระบุรายละเอียดในช่องหมายเหตุ)
        </div>
      </div>

      <div style="margin-top:24px; font-size:16pt;">ตรวจสอบ และตรวจทานถูกต้องแล้ว</div>

      <table style="width:100%; border-collapse:collapse; margin-top:24px; font-size:16pt; line-height:1.45;">
        <tr>
          <td style="width:26%;"></td>
          <td style="width:74%;">
            <div style="margin-bottom:22px;">
              <div>(ลงชื่อ) ........................................................ นายทะเบียน</div>
              <div style="padding-left:48px;">(..................................................)</div>
            </div>
            <div>
              <div>(ลงชื่อ) ........................................................ หัวหน้าสถานศึกษา</div>
              <div style="padding-left:48px;">(..................................................)</div>
            </div>
          </td>
        </tr>
      </table>

      <div style="text-align:center; margin-top:42px; font-size:16pt;">
        โปรดประทับตราสถาบันด้วยจึงสมบูรณ์
      </div>
    </div>
  `;
}

function replacePlaceholders(text, data, person) {
  const p = person || { id: '', name: '', degree: '', year: '', school: '', note: '' };
  let out = String(text ?? '')
    .replace(/\{\{ชื่อ-นามสกุล\}\}/g, p.name || '')
    .replace(/\{\{name\}\}/g, p.name || '')
    .replace(/\{\{รหัสประจำตัว\}\}/g, p.id || '')
    .replace(/\{\{id\}\}/g, p.id || '')
    .replace(/\{\{วุฒิการศึกษา\}\}/g, p.degree || '')
    .replace(/\{\{degree\}\}/g, p.degree || '')
    .replace(/\{\{ปีที่จบ\}\}/g, p.year || '')
    .replace(/\{\{year\}\}/g, p.year || '')
    .replace(/\{\{สถานศึกษาเดิม\}\}/g, p.school || '')
    .replace(/\{\{school\}\}/g, p.school || '');

  Object.keys(data).forEach(k => {
    if (k === '__customBodyText') return;
    out = out.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), data[k] ?? '');
  });
  return out;
}

const BUILTIN_TEMPLATES = [
  {
    id: 'external_verify_package',
    name: 'หนังสือภายนอก — ขอความอนุเคราะห์ตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษา (2 หน้าตามภาพ)',
    fields: [
      { key: 'docNo', label: 'ที่', type: 'text', default: 'ศธ 07058.02/' },
      { key: 'orgName', label: 'ส่วนราชการเจ้าของเรื่อง', type: 'text', default: 'ศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง' },
      { key: 'orgAddress', label: 'ที่ตั้งส่วนราชการ', type: 'textarea', default: '40/4 หมู่ 7 ตำบลคลองสอง อำเภอคลองหลวง\nจังหวัดปทุมธานี 12120' },
      { key: 'date', label: 'วัน เดือน ปี', type: 'text', default: 'สิงหาคม 2569' },
      { key: 'subject', label: 'เรื่อง', type: 'text', default: 'ขอความอนุเคราะห์ตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษา' },
      { key: 'to', label: 'เรียน', type: 'text', default: 'ผู้อำนวยการโรงเรียนวันครู2502' },
      { key: 'attachments', label: 'สิ่งที่ส่งมาด้วย', type: 'textarea', default: '1. บัญชีรายชื่อขอตรวจสอบวุฒิการศึกษา          จำนวน 1 ชุด\n2. สำเนาหนังสือสำคัญแสดงวุฒิการศึกษา          จำนวน 1 ชุด' },
      { key: 'responseDays', label: 'กำหนดส่งผลตรวจสอบ', type: 'text', default: '30 วัน' },
      { key: 'directorName', label: 'ชื่อผู้ลงนาม', type: 'text', default: 'นางทัศดาพร ลองชัย' },
      { key: 'directorPos', label: 'ตำแหน่งผู้ลงนาม', type: 'text', default: 'ผู้อำนวยการศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง' },
      { key: 'footerUnit', label: 'งานเจ้าของเรื่อง (ท้ายกระดาษ)', type: 'text', default: 'งานการเรียนรู้เพื่อคุณวุฒิตามระดับ' },
      { key: 'phone', label: 'โทร.', type: 'text', default: '02-5240645' },
      { key: 'email', label: 'ไปรษณีย์อิเล็กทรอนิกส์', type: 'text', default: 'pte.akl_nfedc@dole.go.th' }
    ],
    getDefaultBody: (data) => [
      `ด้วย ${data.orgName || ''} มีความจำเป็นต้องตรวจสอบวุฒิการศึกษาของผู้ที่นำสำเนาหนังสือสำคัญแสดงวุฒิการศึกษามาใช้เป็นหลักฐานการสมัครเข้าเรียนต่อว่าเป็นหนังสือสำคัญแสดงวุฒิการศึกษาที่สถานศึกษาของท่านเป็นผู้ออกให้จริง เพื่อป้องกันการใช้วุฒิการศึกษาปลอม ในการสมัครเป็นนักศึกษา`,
      `${data.orgName || ''} ใคร่ขอความอนุเคราะห์จากท่าน โปรดตรวจสอบสำเนาหนังสือสำคัญแสดงวุฒิการศึกษาดังรายชื่อที่แนบมาพร้อมนี้ ว่าเป็นสำเนาวุฒิการศึกษาที่ออกให้โดยสถานศึกษาของท่าน และมีข้อความตรงตามเอกสารต้นฉบับจริงหรือไม่ โปรดส่งผลการตรวจสอบวุฒิการศึกษา และสำเนาวุฒิการศึกษาที่ผ่านการตรวจสอบให้ทราบภายใน ${data.responseDays || '30 วัน'} นับแต่วันที่ได้รับหนังสือฉบับนี้`,
      `จึงเรียนมาเพื่อโปรดพิจารณาให้ความอนุเคราะห์ และขอขอบพระคุณเป็นอย่างสูงมา ณ โอกาสนี้`
    ].join('\n\n'),
    render: (data, people, mode) => {
      const renderSet = (personList, targetSchool) => {
        const toText = targetSchool ? `ผู้อำนวยการ${targetSchool}` : data.to;
        const bodyRaw = (data.__customBodyText && data.__customBodyText.trim())
          ? data.__customBodyText
          : BUILTIN_TEMPLATES[0].getDefaultBody(data);
        const bodyParagraphsHtml = bodyRaw
          .split(/\n\s*\n+/)
          .map(p => p.trimEnd())
          .filter(p => p.trim().length > 0)
          .map(p => `<p class="doc-indent" style="margin:0 0 8px 0;">${nl2br(replacePlaceholders(p, data, personList[0]))}</p>`)
          .join('');

        const page1 = `
          <div class="a4-page external-page doc-font">
            <div>
              <table style="width:100%; border-collapse:collapse; margin-bottom:8px;">
                <tr>
                  <td style="width:31%; vertical-align:bottom; padding-bottom:4px;">ที่&nbsp;&nbsp;${esc(data.docNo)}</td>
                  <td style="width:24%; vertical-align:bottom; text-align:center;">
                    <div style="width:3cm; height:3cm; margin:0 auto;" class="garuda-slot">${getGarudaHtml()}</div>
                  </td>
                  <td style="width:45%; vertical-align:bottom; padding-bottom:4px; padding-left:6px; line-height:1.32;">
                    <div>${esc(data.orgName)}</div>
                    <div>${nl2br(data.orgAddress)}</div>
                  </td>
                </tr>
              </table>

              <div style="padding-left:48%; margin:10px 0 12px 0;">${esc(data.date)}</div>

              <table style="width:100%; border-collapse:collapse; margin-bottom:10px; font-size:16pt;">
                <tr>
                  <td style="width:92px; vertical-align:top; padding-bottom:5px;">เรื่อง</td>
                  <td style="vertical-align:top; padding-bottom:5px;">${esc(data.subject)}</td>
                </tr>
                <tr>
                  <td style="vertical-align:top; padding-bottom:5px;">เรียน</td>
                  <td style="vertical-align:top; padding-bottom:5px;">${esc(toText)}</td>
                </tr>
                <tr>
                  <td style="vertical-align:top; white-space:nowrap; padding-right:10px;">สิ่งที่ส่งมาด้วย</td>
                  <td style="vertical-align:top;">${nl2br(data.attachments)}</td>
                </tr>
              </table>

              ${bodyParagraphsHtml}

              <table style="width:100%; border-collapse:collapse; margin-top:26px;">
                <tr>
                  <td style="width:42%;"></td>
                  <td style="width:58%; text-align:center; line-height:1.38;">
                    <div style="margin-bottom:38px;">ขอแสดงความนับถือ</div>
                    <div>(${esc(data.directorName)})</div>
                    <div>${esc(data.directorPos)}</div>
                  </td>
                </tr>
              </table>
            </div>

            <div style="margin-top:32px; font-size:16pt; line-height:1.38;">
              <div>${esc(data.footerUnit)}</div>
              <div>โทร.&nbsp;&nbsp;${esc(data.phone)}</div>
              <div>ไปรษณีย์อิเล็กทรอนิกส์ : ${esc(data.email)}</div>
            </div>
          </div>
        `;
        const page2 = buildAttachmentPageHtml(
          data.orgName,
          'บัญชีรายชื่อนักศึกษาที่ขอตรวจสอบหนังสือสำคัญแสดงวุฒิการศึกษา',
          personList
        );
        return [page1, page2];
      };

      if (mode === 'per_person' && people.length > 0) {
        return people.flatMap(p => renderSet([p], p.school));
      }
      return renderSet(people, '');
    }
  }
];

function convertImportedTemplate(raw) {
  if (!raw || typeof raw !== 'object') return null;

  if (Array.isArray(raw.fields) && Array.isArray(raw.bodyParagraphs)) {
    return {
      id: raw.id || 'custom_' + Date.now(),
      name: raw.name || 'แบบฟอร์มนำเข้า',
      layout: raw.category === 'external' ? 'external' : 'memo',
      includeAttachmentList: Boolean(raw.includeAttachmentList),
      attachmentTitle: raw.attachmentTitle || 'บัญชีรายชื่อนักศึกษาแนบท้าย',
      signOffPhrase: raw.signOffPhrase || (raw.category === 'external' ? 'ขอแสดงความนับถือ' : ''),
      committeeMembers: Array.isArray(raw.committeeMembers) ? raw.committeeMembers : [],
      fields: raw.fields.map(f => ({
        key: f.key,
        label: f.label,
        type: f.type === 'textarea' ? 'textarea' : 'text',
        default: f.defaultValue ?? f.default ?? ''
      })),
      bodyParagraphs: raw.bodyParagraphs
    };
  }

  if (typeof raw.bodyTemplate === 'string') {
    const isExt = raw.layout === 'external';
    const customFields = Array.isArray(raw.customFields) ? raw.customFields : [];
    return {
      id: raw.id || 'custom_' + Date.now(),
      name: raw.name || 'แบบฟอร์มนำเข้า',
      layout: isExt ? 'external' : 'memo',
      includeAttachmentList: Boolean(raw.includeAttachmentList),
      attachmentTitle: raw.attachmentTitle || 'บัญชีรายชื่อนักศึกษาแนบท้าย',
      signOffPhrase: isExt ? 'ขอแสดงความนับถือ' : '',
      committeeMembers: Array.isArray(raw.committeeMembers) ? raw.committeeMembers : [],
      fields: [
        { key: 'docNo', label: 'ที่', type: 'text', default: 'ศธ 07058.02/' },
        { key: 'agencyName', label: isExt ? 'ส่วนราชการเจ้าของเรื่อง' : 'ส่วนราชการ', type: 'text', default: 'ศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง' },
        ...(isExt ? [{ key: 'agencyAddress', label: 'ที่ตั้งส่วนราชการ', type: 'textarea', default: '40/4 หมู่ 7 ตำบลคลองสอง อำเภอคลองหลวง\nจังหวัดปทุมธานี 12120' }] : []),
        { key: 'docDate', label: 'วัน เดือน ปี', type: 'text', default: 'สิงหาคม 2569' },
        { key: 'subject', label: 'เรื่อง', type: 'text', default: raw.defaultSubject || '' },
        { key: 'recipient', label: 'เรียน', type: 'text', default: 'ผู้อำนวยการศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง' },
        ...customFields.map(f => ({ key: f.key, label: f.label, type: f.type || 'text', default: f.default || '' })),
        { key: 'signerName', label: 'ชื่อผู้ลงนาม', type: 'text', default: raw.defaultSigner || '' },
        { key: 'signerPosition', label: 'ตำแหน่งผู้ลงนาม', type: 'text', default: raw.defaultSignerPos || '' }
      ],
      bodyParagraphs: raw.bodyTemplate.split(/\n\n+/).map(s => s.trim()).filter(Boolean)
    };
  }
  return null;
}

function hydrateCustomTemplate(tpl) {
  return {
    ...tpl,
    isCustom: true,
    getDefaultBody: (data, person) => (tpl.bodyParagraphs || []).map(p => replacePlaceholders(p, data, person)).join('\n\n'),
    render: (data, people, mode) => {
      const renderDoc = (personList, singlePerson) => {
        const person = singlePerson || personList[0] || {};
        const bodyRaw = (data.__customBodyText && data.__customBodyText.trim())
          ? data.__customBodyText
          : (tpl.bodyParagraphs || []).join('\n\n');
        const paras = bodyRaw.split(/\n\s*\n+/).filter(p => p.trim().length > 0).map(p => {
          const text = replacePlaceholders(p, data, person);
          return `<p class="doc-indent" style="margin:0 0 8px 0;">${nl2br(text)}</p>`;
        }).join('');

        const orgName = data.agencyName || data.department || data.orgName || 'ศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอคลองหลวง';
        const docNo = data.docNo || data.docNumber || '';
        const docDate = data.docDate || data.date || '';
        const recipient = data.recipient || data.to || '';
        const signerName = data.signerName || data.directorName || '';
        const signerPos = data.signerPosition || data.directorPos || '';

        const committeeHtml = Array.isArray(tpl.committeeMembers) && tpl.committeeMembers.length > 0
          ? `<div style="margin-top:22px; font-size:15pt; line-height:1.38;">
              ${tpl.committeeMembers.map(m => `
                <div style="margin-bottom:14px;">
                  <div>ลงชื่อ......................................................${esc(m.role || '')}</div>
                  <div style="padding-left:40px;">(${esc(m.name || '')})</div>
                  <div style="padding-left:56px;">${esc(m.position || '')}</div>
                </div>
              `).join('')}
            </div>`
          : '';

        let page1 = '';
        if (tpl.layout === 'external') {
          page1 = `
            <div class="a4-page external-page doc-font">
              <div>
                <table style="width:100%; border-collapse:collapse; margin-bottom:8px;">
                  <tr>
                    <td style="width:31%; vertical-align:bottom; padding-bottom:4px;">ที่&nbsp;&nbsp;${esc(docNo)}</td>
                    <td style="width:24%; vertical-align:bottom; text-align:center;">
                      <div style="width:3cm; height:3cm; margin:0 auto;" class="garuda-slot">${getGarudaHtml()}</div>
                    </td>
                    <td style="width:45%; vertical-align:bottom; padding-bottom:4px; padding-left:6px; line-height:1.32;">
                      <div>${esc(orgName)}</div>
                      <div>${nl2br(data.agencyAddress || '')}</div>
                    </td>
                  </tr>
                </table>
                <div style="padding-left:48%; margin:10px 0 12px 0;">${esc(docDate)}</div>
                <table style="width:100%; border-collapse:collapse; margin-bottom:10px; font-size:16pt;">
                  <tr><td style="width:92px; vertical-align:top; padding-bottom:5px;">เรื่อง</td><td style="padding-bottom:5px;">${esc(data.subject || '')}</td></tr>
                  <tr><td style="vertical-align:top; padding-bottom:5px;">เรียน</td><td style="padding-bottom:5px;">${esc(recipient)}</td></tr>
                  ${data.attachments ? `<tr><td style="vertical-align:top; white-space:nowrap; padding-right:10px;">สิ่งที่ส่งมาด้วย</td><td>${nl2br(data.attachments)}</td></tr>` : ''}
                </table>
                ${paras}
                <table style="width:100%; border-collapse:collapse; margin-top:26px;">
                  <tr>
                    <td style="width:42%;"></td>
                    <td style="width:58%; text-align:center; line-height:1.38;">
                      <div style="margin-bottom:38px;">${esc(tpl.signOffPhrase || 'ขอแสดงความนับถือ')}</div>
                      <div>(${esc(signerName)})</div>
                      <div>${esc(signerPos)}</div>
                    </td>
                  </tr>
                </table>
                ${committeeHtml}
              </div>
              ${(data.footerUnit || data.footerPhone || data.footerEmail) ? `
                <div style="margin-top:32px; font-size:16pt; line-height:1.38;">
                  ${data.footerUnit ? `<div>${esc(data.footerUnit)}</div>` : ''}
                  ${data.footerPhone ? `<div>โทร.&nbsp;&nbsp;${esc(data.footerPhone)}</div>` : ''}
                  ${data.footerEmail ? `<div>ไปรษณีย์อิเล็กทรอนิกส์ : ${esc(data.footerEmail)}</div>` : ''}
                </div>
              ` : '<div></div>'}
            </div>
          `;
        } else {
          page1 = `
            <div class="a4-page memo-page doc-font">
              <table style="width:100%; border-collapse:collapse; margin-bottom:6px;">
                <tr>
                  <td style="width:2cm; vertical-align:bottom;"><div style="width:1.5cm; height:1.5cm;" class="garuda-slot">${getGarudaHtml()}</div></td>
                  <td style="text-align:center; vertical-align:bottom; font-size:28pt; font-weight:bold; padding-right:1.5cm;">บันทึกข้อความ</td>
                </tr>
              </table>
              <div style="border-bottom:1px solid #000; padding-bottom:4px; margin-bottom:8px;">
                <div><b style="font-size:20pt;">ส่วนราชการ</b> ${esc(orgName)}</div>
                <table style="width:100%; border-collapse:collapse;">
                  <tr>
                    <td style="width:50%;"><b style="font-size:20pt;">ที่</b> ${esc(docNo)}</td>
                    <td style="width:50%;"><b style="font-size:20pt;">วันที่</b> ${esc(docDate)}</td>
                  </tr>
                </table>
                <div><b style="font-size:20pt;">เรื่อง</b> ${esc(data.subject || '')}</div>
              </div>
              <div style="margin-bottom:10px;">เรียน ${esc(recipient)}</div>
              ${paras}
              <table style="width:100%; border-collapse:collapse; margin-top:28px;">
                <tr>
                  <td style="width:45%;"></td>
                  <td style="width:55%; text-align:center; line-height:1.38;">
                    <div style="margin-bottom:28px;">(ลงชื่อ)....................................................</div>
                    <div>(${esc(signerName)})</div>
                    <div>${esc(signerPos)}</div>
                  </td>
                </tr>
              </table>
              ${committeeHtml}
            </div>
          `;
        }

        if (tpl.includeAttachmentList) {
          return [page1, buildAttachmentPageHtml(orgName, tpl.attachmentTitle, personList)];
        }
        return [page1];
      };

      if (mode === 'per_person' && people.length > 0) {
        return people.flatMap(p => renderDoc([p], p));
      }
      return renderDoc(people, null);
    }
  };
}

let allTemplates = [];
let currentTemplateId = BUILTIN_TEMPLATES[0].id;
let formValues = {};
let autoBodySync = true;
let adminDraftFields = [];

function getActiveTemplate() {
  return allTemplates.find(t => t.id === currentTemplateId) || allTemplates[0];
}

function syncAutoBodyText() {
  const tpl = getActiveTemplate();
  const people = parseBatchPeople(document.getElementById('batchPeopleInput').value);
  const text = tpl.getDefaultBody ? tpl.getDefaultBody(formValues, people[0]) : '';
  formValues.__customBodyText = text;
  document.getElementById('customBodyTextarea').value = text;
}

function loadAllTemplates() {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_TEMPLATES) || '[]');
  allTemplates = [...BUILTIN_TEMPLATES, ...saved.map(hydrateCustomTemplate)];
}

function renderTemplateDropdown() {
  const select = document.getElementById('templateSelect');
  select.innerHTML = allTemplates.map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('');
  if (!allTemplates.some(t => t.id === currentTemplateId)) {
    currentTemplateId = allTemplates[0].id;
  }
  select.value = currentTemplateId;
}

function renderDynamicFields() {
  const tpl = getActiveTemplate();
  const container = document.getElementById('dynamicFields');
  formValues = {};
  container.innerHTML = tpl.fields.map(f => {
    formValues[f.key] = f.default || '';
    if (f.type === 'textarea') {
      return `
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">${esc(f.label)}</label>
          <textarea data-key="${esc(f.key)}" rows="3" class="field-input w-full p-2 text-sm border border-slate-300 rounded-lg">${esc(f.default || '')}</textarea>
        </div>
      `;
    }
    return `
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">${esc(f.label)}</label>
        <input data-key="${esc(f.key)}" type="text" value="${esc(f.default || '')}" class="field-input w-full p-2 text-sm border border-slate-300 rounded-lg" />
      </div>
    `;
  }).join('');

  autoBodySync = true;
  document.getElementById('autoBodySyncToggle').checked = true;
  syncAutoBodyText();

  container.querySelectorAll('.field-input').forEach(el => {
    el.addEventListener('input', () => {
      formValues[el.dataset.key] = el.value;
      if (autoBodySync) syncAutoBodyText();
      updatePreview();
    });
  });
}

function updatePreview() {
  const tpl = getActiveTemplate();
  const people = parseBatchPeople(document.getElementById('batchPeopleInput').value);
  const mode = document.querySelector('input[name="batchMode"]:checked').value;
  document.getElementById('parsedCountBadge').textContent = people.length > 0
    ? `พบรายชื่อทั้งหมด ${people.length} คน`
    : 'ยังไม่ได้ระบุรายชื่อ (แสดงฟอร์มตัวอย่าง)';

  const pagesHtml = tpl.render(formValues, people, mode);
  document.getElementById('previewContainer').innerHTML = pagesHtml.join('');
  document.getElementById('desktopPageCount').textContent = pagesHtml.length;
  document.getElementById('mobilePageCount').textContent = pagesHtml.length;
}

async function imageUrlToDataUrl(url) {
  return new Promise(resolve => {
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
  return new Promise(resolve => {
    try {
      const base64 = btoa(unescape(encodeURIComponent(svgHtml)));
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
  const clone = document.getElementById('previewContainer').cloneNode(true);
  const customGaruda = localStorage.getItem(STORAGE_KEYS.GARUDA_IMG);
  const garudaPng = customGaruda || await imageUrlToDataUrl('garuda.png') || await svgToPngDataUrl(DEFAULT_GARUDA_SVG);

  if (garudaPng) {
    clone.querySelectorAll('.garuda-slot').forEach(slot => {
      const isMemo = slot.closest('.memo-page') !== null;
      const px = isMemo ? '57' : '113';
      const cm = isMemo ? '1.5cm' : '3cm';
      slot.innerHTML = `<img src="${garudaPng}" width="${px}" height="${px}" style="height:${cm}; width:auto;" />`;
    });
  }

  clone.querySelectorAll('.word-checkbox').forEach(box => {
    const tbl = document.createElement('span');
    tbl.innerHTML = '<table style="display:inline-table;border-collapse:collapse;vertical-align:middle;margin-right:8pt;"><tr><td style="width:11pt;height:11pt;border:1pt solid #000000;background:#ffffff;font-size:1pt;line-height:1pt;padding:0;">&nbsp;</td></tr></table>';
    box.replaceWith(tbl);
  });

  const pages = Array.from(clone.querySelectorAll('.a4-page'));
  const wordBody = pages.map((p, i) => `<div>${p.innerHTML}</div>${i < pages.length - 1 ? '<br clear="all" style="page-break-before:always;" />' : ''}`).join('');

  const htmlContent = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8" />
      <style>
        @page WordSection1 { size: 21cm 29.7cm; margin: 1.5cm 2cm 2cm 3cm; }
        div.WordSection1 { page: WordSection1; }
        body, div, p, td, th { font-family: "TH Sarabun New", "TH SarabunPSK", "Sarabun", sans-serif; font-size: 16pt; line-height: 1.38; text-align: left; }
        .doc-indent { text-indent: 2.5cm; text-align: justify; }
        table.doc-table { width: 100%; border-collapse: collapse; font-size: 16pt; }
        table.doc-table th, table.doc-table td { border: 1pt solid #000000; padding: 4pt 6pt; }
      </style>
    </head>
    <body><div class="WordSection1">${wordBody}</div></body>
    </html>
  `;

  const blob = new Blob(['\ufeff', htmlContent], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `หนังสือตรวจสอบวุฒิ_${Date.now()}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function renderHistoryList() {
  const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]');
  const el = document.getElementById('savedHistoryList');
  if (list.length === 0) {
    el.innerHTML = '<div class="text-slate-400">ยังไม่มีข้อมูลที่บันทึกไว้</div>';
    return;
  }
  el.innerHTML = list.map((item, idx) => `
    <div class="flex items-center justify-between bg-slate-50 p-2 rounded border">
      <button type="button" class="text-left truncate flex-1 hover:text-blue-600" onclick="loadHistoryItem(${idx})">
        <div class="font-medium truncate">${esc(item.title)}</div>
        <div class="text-[10px] text-slate-400">${esc(item.savedAt)}</div>
      </button>
      <button type="button" class="text-red-500 px-1.5" onclick="deleteHistoryItem(${idx})">ลบ</button>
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
  formValues = { ...formValues, ...item.values };
  document.querySelectorAll('.field-input').forEach(el => {
    if (formValues[el.dataset.key] !== undefined) el.value = formValues[el.dataset.key];
  });
  if (item.values && item.values.__customBodyText !== undefined) {
    autoBodySync = false;
    document.getElementById('autoBodySyncToggle').checked = false;
    document.getElementById('customBodyTextarea').value = item.values.__customBodyText;
  }
  document.getElementById('batchPeopleInput').value = item.peopleRaw || '';
  updatePreview();
};

window.deleteHistoryItem = (idx) => {
  const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]');
  list.splice(idx, 1);
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(list));
  renderHistoryList();
};

function renderAdminCustomFields() {
  const container = document.getElementById('adminCustomFieldsList');
  if (adminDraftFields.length === 0) {
    container.innerHTML = '<div class="text-slate-400">ยังไม่มีช่องกรอกเพิ่มเติม</div>';
    return;
  }
  container.innerHTML = adminDraftFields.map((f, idx) => `
    <div class="flex gap-1.5 items-center bg-white p-1.5 rounded border">
      <input type="text" value="${esc(f.label)}" placeholder="ชื่อช่อง" class="flex-1 p-1 border rounded text-xs" onchange="adminDraftFields[${idx}].label=this.value" />
      <input type="text" value="${esc(f.key)}" placeholder="คีย์" class="w-24 p-1 border rounded text-xs" onchange="adminDraftFields[${idx}].key=this.value" />
      <input type="text" value="${esc(f.default || '')}" placeholder="ค่าเริ่มต้น" class="flex-1 p-1 border rounded text-xs" onchange="adminDraftFields[${idx}].default=this.value" />
      <button type="button" class="text-red-500 px-1.5" onclick="adminDraftFields.splice(${idx},1);renderAdminCustomFields()">✕</button>
    </div>
  `).join('');
}

function renderCustomTemplateList() {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_TEMPLATES) || '[]');
  const el = document.getElementById('customTemplateList');
  if (saved.length === 0) {
    el.innerHTML = '<div class="text-slate-400">ยังไม่มีแบบฟอร์มเพิ่มเติม</div>';
    return;
  }
  el.innerHTML = saved.map((t, idx) => `
    <div class="flex items-center justify-between bg-slate-50 p-2 rounded border">
      <div class="truncate font-medium">${esc(t.name)}</div>
      <div class="flex gap-2 shrink-0">
        <button type="button" class="text-blue-600 hover:underline" onclick="useCustomTemplate('${esc(t.id)}')">ใช้งาน</button>
        <button type="button" class="text-red-500 hover:underline" onclick="deleteCustomTemplate(${idx})">ลบ</button>
      </div>
    </div>
  `).join('');
}

window.useCustomTemplate = (id) => {
  currentTemplateId = id;
  renderTemplateDropdown();
  renderDynamicFields();
  updatePreview();
  document.getElementById('adminModal').classList.add('hidden');
};

window.deleteCustomTemplate = (idx) => {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_TEMPLATES) || '[]');
  saved.splice(idx, 1);
  localStorage.setItem(STORAGE_KEYS.CUSTOM_TEMPLATES, JSON.stringify(saved));
  loadAllTemplates();
  renderTemplateDropdown();
  renderDynamicFields();
  updatePreview();
  renderCustomTemplateList();
};

document.addEventListener('DOMContentLoaded', () => {
  loadAllTemplates();
  renderTemplateDropdown();
  renderDynamicFields();
  updatePreview();
  renderHistoryList();
  renderAdminCustomFields();
  renderCustomTemplateList();

  document.getElementById('templateSelect').addEventListener('change', e => {
    currentTemplateId = e.target.value;
    renderDynamicFields();
    updatePreview();
  });

  document.getElementById('autoBodySyncToggle').addEventListener('change', e => {
    autoBodySync = e.target.checked;
    if (autoBodySync) {
      syncAutoBodyText();
      updatePreview();
    }
  });

  document.getElementById('btnResetAutoBody').addEventListener('click', () => {
    autoBodySync = true;
    document.getElementById('autoBodySyncToggle').checked = true;
    syncAutoBodyText();
    updatePreview();
  });

  document.getElementById('customBodyTextarea').addEventListener('input', e => {
    autoBodySync = false;
    document.getElementById('autoBodySyncToggle').checked = false;
    formValues.__customBodyText = e.target.value;
    updatePreview();
  });

  document.getElementById('batchPeopleInput').addEventListener('input', () => {
    if (autoBodySync) syncAutoBodyText();
    updatePreview();
  });
  document.querySelectorAll('input[name="batchMode"]').forEach(r => r.addEventListener('change', updatePreview));
  document.getElementById('btnPrint').addEventListener('click', () => window.print());
  document.getElementById('btnExportDoc').addEventListener('click', exportToWordDoc);

  document.getElementById('tabEditor').addEventListener('click', () => {
    document.getElementById('editorPanel').classList.remove('hidden');
    document.getElementById('previewPanel').classList.add('hidden');
  });
  document.getElementById('tabPreview').addEventListener('click', () => {
    document.getElementById('editorPanel').classList.add('hidden');
    document.getElementById('previewPanel').classList.remove('hidden');
  });

  document.getElementById('garudaUploadInput').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      localStorage.setItem(STORAGE_KEYS.GARUDA_IMG, reader.result);
      updatePreview();
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('btnResetGaruda').addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEYS.GARUDA_IMG);
    updatePreview();
  });

  document.getElementById('btnSaveHistory').addEventListener('click', () => {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]');
    list.unshift({
      templateId: currentTemplateId,
      title: formValues.subject || 'เอกสารไม่มีชื่อเรื่อง',
      values: { ...formValues },
      peopleRaw: document.getElementById('batchPeopleInput').value,
      savedAt: new Date().toLocaleString('th-TH')
    });
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(list.slice(0, 30)));
    renderHistoryList();
  });

  const adminModal = document.getElementById('adminModal');
  document.getElementById('btnOpenAdmin').addEventListener('click', () => {
    renderCustomTemplateList();
    adminModal.classList.remove('hidden');
  });
  document.getElementById('btnCloseAdmin').addEventListener('click', () => adminModal.classList.add('hidden'));

  document.getElementById('btnAddCustomField').addEventListener('click', () => {
    adminDraftFields.push({ label: '', key: 'field_' + (adminDraftFields.length + 1), type: 'text', default: '' });
    renderAdminCustomFields();
  });

  document.querySelectorAll('.token-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const ta = document.getElementById('adminTplBody');
      ta.value += (ta.value ? ' ' : '') + btn.dataset.token;
    });
  });

  document.getElementById('btnResetAdminForm').addEventListener('click', () => {
    document.getElementById('adminEditId').value = '';
    document.getElementById('adminTplName').value = '';
    document.getElementById('adminTplSubject').value = '';
    document.getElementById('adminTplBody').value = '';
    adminDraftFields = [];
    renderAdminCustomFields();
  });

  document.getElementById('btnAddCustomTemplate').addEventListener('click', () => {
    const name = document.getElementById('adminTplName').value.trim();
    const bodyText = document.getElementById('adminTplBody').value.trim();
    if (!name || !bodyText) {
      alert('กรุณากรอกชื่อแบบฟอร์มและเนื้อหาเอกสาร');
      return;
    }
    const newTpl = convertImportedTemplate({
      id: 'custom_' + Date.now(),
      name,
      layout: document.getElementById('adminTplLayout').value,
      defaultSubject: document.getElementById('adminTplSubject').value.trim(),
      includeAttachmentList: document.getElementById('adminTplIncludeAttachment').checked,
      attachmentTitle: document.getElementById('adminTplAttachmentTitle').value.trim(),
      bodyTemplate: bodyText,
      defaultSigner: document.getElementById('adminTplSigner').value.trim(),
      defaultSignerPos: document.getElementById('adminTplSignerPos').value.trim(),
      customFields: adminDraftFields.filter(f => f.label && f.key)
    });
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_TEMPLATES) || '[]');
    saved.push(newTpl);
    localStorage.setItem(STORAGE_KEYS.CUSTOM_TEMPLATES, JSON.stringify(saved));
    loadAllTemplates();
    currentTemplateId = newTpl.id;
    renderTemplateDropdown();
    renderDynamicFields();
    updatePreview();
    renderCustomTemplateList();
    adminModal.classList.add('hidden');
  });

  document.getElementById('btnExportTemplates').addEventListener('click', () => {
    const data = localStorage.getItem(STORAGE_KEYS.CUSTOM_TEMPLATES) || '[]';
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sarabun_forms.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('importTemplatesInput').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = evt => {
      try {
        const parsed = JSON.parse(evt.target.result);
        const items = Array.isArray(parsed)
          ? parsed
          : (parsed && Array.isArray(parsed.templates) ? parsed.templates : [parsed]);
        const converted = items.map(convertImportedTemplate).filter(Boolean);
        if (converted.length === 0) throw new Error('invalid');

        const current = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_TEMPLATES) || '[]');
        const map = new Map(current.map(t => [t.id, t]));
        converted.forEach(t => map.set(t.id, t));
        localStorage.setItem(STORAGE_KEYS.CUSTOM_TEMPLATES, JSON.stringify(Array.from(map.values())));

        loadAllTemplates();
        currentTemplateId = converted[0].id;
        renderTemplateDropdown();
        renderDynamicFields();
        updatePreview();
        renderCustomTemplateList();
        alert(`นำเข้าแบบฟอร์มสำเร็จ ${converted.length} รายการ`);
      } catch {
        alert('ไฟล์ JSON ไม่ถูกต้อง');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file, 'UTF-8');
  });
});
