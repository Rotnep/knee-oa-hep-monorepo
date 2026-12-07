import type { Language } from "./tokens";

const THAI_MONTHS_SHORT = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
] as const;

const THAI_MONTHS_LONG = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
] as const;

const THAI_WEEKDAYS = [
  "อาทิตย์",
  "จันทร์",
  "อังคาร",
  "พุธ",
  "พฤหัสบดี",
  "ศุกร์",
  "เสาร์",
] as const;

const EN_MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const EN_MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const EN_WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export const translations: Record<Language, Record<string, string>> = {
  th: {
    // ── Shared & Accessibility ──────────────────────────────────────────────
    "app.client.title": "ดูแลข้อเข่าประจำวัน",
    "app.client.subtitle": "โปรแกรมกายภาพบำบัดที่บ้านอย่างปลอดภัย",
    "app.pt.title": "ระบบคลินิกกายภาพบำบัด (PT Oversight)",
    "app.pt.subtitle": "โปรแกรมบริหารข้อเข่าเสื่อมและคัดกรองความปลอดภัย",
    "common.lang.th": "ไทย",
    "common.lang.en": "EN",
    "common.lang.label": "ภาษา",
    "common.fontSize.label": "ขนาดตัวอักษร",
    "common.fontSize.normal": "ปกติ",
    "common.fontSize.xlarge": "ใหญ่พิเศษ",
    "common.back": "← ย้อนกลับ",
    "common.next": "ถัดไป →",
    "common.home": "หน้าหลัก",
    "common.save": "บันทึก",
    "common.cancel": "ยกเลิก",
    "common.edit": "แก้ไข",
    "common.close": "ปิด",
    "common.yes": "มี",
    "common.no": "ไม่มี",
    "common.today": "วันนี้",
    "common.yesterday": "เมื่อวาน",
    "common.none": "ไม่มี",
    "common.optional": "ไม่บังคับ",
    "common.loading": "กำลังโหลดข้อมูล...",
    "common.liveSyncActive": "เชื่อมต่อซิงก์ข้อมูลแบบเรียลไทม์แล้ว",
    "common.switchPatient": "เปลี่ยนผู้ใช้งาน",
    "common.activeProfile": "ผู้ใช้งานปัจจุบัน",
    "common.ageYears": "อายุ {age} ปี",
    "common.conditionKneeOa": "ข้อเข่าเสื่อม (Knee OA)",

    // ── Shared Statuses ─────────────────────────────────────────────────────
    "status.CLEARED": "พร้อมออกกำลังกาย",
    "status.LOCK_HEP": "งดออกกำลังกายชั่วคราว",
    "status.REFER_PT_REASSESS": "รอพบนักกายภาพบำบัด",
    "status.PENDING_CHECKIN": "ยังไม่เช็กอาการวันนี้",

    // ── Client App: Navigation & Home ───────────────────────────────────────
    "client.nav.home": "หน้าหลัก",
    "client.nav.hep": "ท่าออกกำลังกาย",
    "client.nav.history": "ประวัติรายวัน",
    "client.home.greeting": "สวัสดีค่ะคุณ{name}",
    "client.home.greetingGeneric": "สวัสดีค่ะ ยินดีต้อนรับ",
    "client.home.reassure": "เช็กอาการสั้นๆ ทุกวัน เพื่อให้แน่ใจว่าท่าฝึกวันนี้ปลอดภัยกับเข่าของคุณ",
    "client.home.cta.startCheckin": "บันทึกอาการวันนี้",
    "client.home.cta.viewHep": "ดูท่าออกกำลังกายวันนี้",
    "client.home.cta.editCheckin": "แก้ไขอาการวันนี้",
    "client.home.summary.painToday": "ความปวดวันนี้",
    "client.home.summary.notLogged": "ยังไม่ได้บันทึกวันนี้",
    "client.home.summary.exercisesProgress": "ทำแล้ว {done} จาก {total} ท่า",
    "client.home.summary.exercisesPaused": "งดฝึกชั่วคราวเพื่อความปลอดภัย",
    "client.home.summary.ptCeiling": "ระดับท่าที่นักกายภาพบำบัดดูแล: ระดับ {tier}",
    "client.home.banner.imported": "นำเข้าข้อมูลจากนักกายภาพบำบัดเรียบร้อยแล้ว ({name})",

    // ── Client App: 4-Step Daily Check-In Wizard ────────────────────────────
    "client.wizard.progress": "ขั้นตอนที่ {step} จาก 4",
    "client.wizard.step1.title": "เช็กอาการสำคัญก่อนออกกำลังกาย",
    "client.wizard.step1.subtitle": "กรุณาตอบคำถาม 3 ข้อนี้เพื่อความปลอดภัยของข้อเข่าในวันนี้",
    "client.wizard.step1.fever.question": "มีไข้ตัวร้อนไหม?",
    "client.wizard.step1.fever.help": "เช่น รู้สึกครั่นเนื้อครั่นตัว ตัวร้อน หรือมีไข้",
    "client.wizard.step1.nightPain.question": "ปวดเข่ามากตอนกลางคืนจนตื่นไหม?",
    "client.wizard.step1.nightPain.help": "ปวดตุบๆ รุนแรงตอนนอนพักจนรบกวนการนอนหลับ",
    "client.wizard.step1.swelling.question": "เข่าบวม แดง หรือร้อนผิดปกติไหม?",
    "client.wizard.step1.swelling.help": "สังเกตว่าเข่าดูบวมโตขึ้น จับแล้วอุ่นร้อน หรือมีรอยแดงชัดเจน",
    "client.wizard.step2.title": "วันนี้รู้สึกปวดหรือตึงที่บริเวณไหน?",
    "client.wizard.step2.subtitle": "แตะที่รูปเข่า หรือกดปุ่มด้านล่าง (เลือกได้มากกว่า 1 จุด)",
    "client.wizard.step2.selectedLabel": "ตำแหน่งที่เลือก:",
    "client.wizard.step2.noneSelected": "ยังไม่ได้เลือกตำแหน่ง",
    "client.wizard.step2.noPainToday": "วันนี้ไม่ปวด",
    "client.wizard.step2.noPainHelper": "หากวันนี้สบายดี ไม่ปวดเข่า สามารถกดปุ่มนี้ได้เลย",
    "client.wizard.step3.title": "ระดับและลักษณะอาการปวด",
    "client.wizard.step3.painLabel": "ระดับความปวดวันนี้ (0–10)",
    "client.wizard.step3.painHint": "0 = ไม่ปวดเลย  •  10 = ปวดมากที่สุดเท่าที่เคยปวด",
    "client.wizard.step3.painAnchorNone": "ไม่ปวด",
    "client.wizard.step3.painAnchorMild": "ปวดเล็กน้อย",
    "client.wizard.step3.painAnchorModerate": "ปวดปานกลาง",
    "client.wizard.step3.painAnchorSevere": "ปวดมาก",
    "client.wizard.step3.painSelectedReadout": "ระดับที่เลือก: {score} / 10 ({level})",
    "client.wizard.step3.qualityLabel": "อาการปวดหรือความรู้สึกที่เข่าเป็นแบบไหน?",
    "client.wizard.step3.qualityHint": "เลือกได้มากกว่า 1 ข้อ (ถ้าวันนี้ไม่ปวด ไม่ต้องเลือกก็ได้)",
    "client.wizard.step3.noteLabel": "บันทึกเพิ่มเติมถึงนักกายภาพบำบัด (ถ้ามี)",
    "client.wizard.step3.notePlaceholder": "เช่น เดินขึ้นบันไดแล้วตึงขึ้นเล็กน้อย (ไม่จำเป็นต้องกรอก)",
    "client.wizard.step4.title": "ตรวจสอบข้อมูลก่อนบันทึก",
    "client.wizard.step4.subtitle": "หากข้อมูลถูกต้องแล้ว กดปุ่มสีเขียวด้านล่างเพื่อรับท่าออกกำลังกายวันนี้",
    "client.wizard.step4.safetySummary": "อาการเตือนสำคัญ 3 ข้อ",
    "client.wizard.step4.allNo": "ไม่มีอาการเตือน",
    "client.wizard.step4.hasAlert": "พบอาการที่แจ้งไว้",
    "client.wizard.step4.zonesSummary": "ตำแหน่งที่ปวด/ตึง",
    "client.wizard.step4.painSummary": "ระดับความปวดวันนี้",
    "client.wizard.step4.qualitySummary": "ลักษณะอาการ",
    "client.wizard.step4.noteSummary": "บันทึกเพิ่มเติม",
    "client.wizard.submit": "บันทึกและรับท่าออกกำลังกายวันนี้",

    // ── Client App: Today's HEP & Safety Result Views ───────────────────────
    "client.hep.title": "โปรแกรมฝึกเข่าวันนี้",
    "client.hep.emptyTitle": "ยังไม่มีท่าออกกำลังกายสำหรับวันนี้",
    "client.hep.emptyBody": "กรุณาเช็กอาการสั้นๆ 4 ขั้นตอนก่อน เพื่อรับท่าฝึกที่เหมาะสมและปลอดภัยกับเข่าของคุณวันนี้",
    "client.hep.safetyBanner":
      "ฝึกในพื้นที่โล่ง พื้นไม่ลื่น และมีเก้าอี้มั่นคงหรือราวจับใกล้ตัว หยุดพักทันทีหากปวดเกินระดับปลอดภัยหรือเข่าบวมร้อนมากขึ้น",
    "client.hep.swellingNoticeTitle": "ข้อควรระวังพิเศษวันนี้: พบอาการเข่าบวมหรืออุ่นร้อน",
    "client.hep.swellingNoticeBody":
      "ระบบได้ปรับลดความหนักเป็นท่าเบาระดับ 1 เพื่อลดแรงกดในข้อเข่า และแจ้งเตือนให้นักกายภาพบำบัดทราบแล้ว หากฝึกแล้วบวมหรือปวดมากขึ้นให้หยุดพักทันที",
    "client.hep.progressSummary": "ความคืบหน้าวันนี้: ทำแล้ว {done} จาก {total} ท่า",
    "client.hep.allDoneBanner": "เก่งมากค่ะ! คุณทำท่าออกกำลังกายวันนี้ครบทุกท่าแล้ว",
    "client.hep.dosage.reps": "จำนวนครั้ง",
    "client.hep.dosage.sets": "จำนวนเซต",
    "client.hep.dosage.hold": "ค้างไว้",
    "client.hep.dosage.freq": "ความถี่",
    "client.hep.stepsTitle": "วิธีทำทีละขั้น",
    "client.hep.precautionTitle": "ข้อควรระวัง",
    "client.hep.markDone": "ทำเสร็จแล้ว ✓",
    "client.hep.markedDone": "ทำเสร็จแล้ว ✓ (แตะเพื่อยกเลิก)",
    "client.hep.tierLabel": "ระดับท่าฝึก {tier}",

    // ── Client App: LOCK_HEP & REFER_PT_REASSESS Views ──────────────────────
    "client.lock.title": "งดออกกำลังกายชั่วคราว",
    "client.lock.subtitle": "เพื่อความปลอดภัยของข้อเข่า วันนี้ยังไม่ควรฝึกท่าบริหารด้วยตนเอง",
    "client.lock.triggersLabel": "อาการเตือนที่ตรวจพบวันนี้:",
    "client.lock.actionTitle": "สิ่งที่ควรทำตอนนี้",
    "client.lock.actionBody":
      "กรุณาพักข้อเข่า หลีกเลี่ยงการลงน้ำหนักมากเกินไป และติดต่อนักกายภาพบำบัดหรือแพทย์เพื่อประเมินอาการก่อนกลับมาเริ่มฝึกต่อ",
    "client.refer.title": "แนะนำให้ปรึกษานักกายภาพบำบัดก่อนฝึก",
    "client.refer.subtitle": "พบอาการชาหรือปวดร้าวลงขา ซึ่งอาจไม่ได้เกิดจากข้อเข่าเพียงอย่างเดียว",
    "client.refer.triggersLabel": "อาการที่รายงานวันนี้:",
    "client.refer.actionBody":
      "กรุณาหยุดท่าบริหารชั่วคราว และแจ้งนักกายภาพบำบัดที่ดูแลคุณเพื่อตรวจประเมินเพิ่มเติมก่อนจัดท่าฝึกที่เหมาะสมต่อไป",
    "client.result.recheckButton": "แก้ไขอาการที่บันทึกวันนี้",

    // ── Client App: Daily History Screen ────────────────────────────────────
    "client.history.title": "ประวัติอาการรายวัน",
    "client.history.subtitle": "ติดตามระดับความปวดและความสม่ำเสมอในการออกกำลังกายของคุณ",
    "client.history.trend7dTitle": "ความปวดย้อนหลัง 7 วันล่าสุด",
    "client.history.exercisesDone": "ฝึกครบ {done}/{total} ท่า",
    "client.history.pausedDay": "งดฝึกเพื่อความปลอดภัย",
    "client.history.noLogs": "ยังไม่มีประวัติการเช็กอาการ",

    // ── PT App: Navigation & Context Header ─────────────────────────────────
    "pt.nav.dashboard": "ภาพรวมผู้ป่วย (Triage)",
    "pt.nav.assessment": "ประเมินร่างกาย & Body Chart",
    "pt.nav.monitor": "ติดตามอาการรายวัน",
    "pt.nav.audit": "ตรวจสอบ Decision Tree",
    "pt.nav.sync": "ซิงก์ & ส่งต่อข้อมูล",
    "pt.header.patientId": "รหัสผู้ป่วย",
    "pt.header.condition": "กลุ่มอาการ",
    "pt.header.safetyCeiling": "เพดานความปลอดภัย",
    "pt.header.latestStatus": "สถานะล่าสุด",
    "pt.header.lastCheckin": "เช็กอาการล่าสุด",
    "pt.header.adherence7d": "ความสม่ำเสมอ 7 วัน",
    "pt.header.noCheckin": "ยังไม่มีข้อมูล",

    // ── PT App: Dashboard & Triage Queue ────────────────────────────────────
    "pt.dashboard.title": "คิวคัดกรองและติดตามผู้ป่วย (PT Triage Queue)",
    "pt.dashboard.subtitle": "ตรวจจับสัญญาณอันตราย Red Flags อาการทางระบบประสาท และจัดการ Safety Ceiling แบบเรียลไทม์",
    "pt.dashboard.kpi.total": "ผู้ป่วยทั้งหมด",
    "pt.dashboard.kpi.lock": "สัญญาณอันตราย (LOCK_HEP)",
    "pt.dashboard.kpi.refer": "รอ PT ประเมินซ้ำ",
    "pt.dashboard.kpi.cleared": "พร้อมฝึกตามแผน",
    "pt.dashboard.searchPlaceholder": "ค้นหาชื่อหรือรหัสผู้ป่วย...",
    "pt.dashboard.filter.all": "ทั้งหมด",
    "pt.dashboard.filter.alerts": "เฉพาะผู้ป่วยแจ้งเตือน",
    "pt.dashboard.filter.cleared": "พร้อมฝึก (Cleared)",
    "pt.dashboard.newPatient": "+ เพิ่มผู้ป่วยใหม่",
    "pt.dashboard.col.patient": "ผู้ป่วย",
    "pt.dashboard.col.status": "สถานะความปลอดภัย",
    "pt.dashboard.col.nprs": "NPRS ล่าสุด",
    "pt.dashboard.col.lastCheckin": "วันที่เช็กอาการล่าสุด",
    "pt.dashboard.col.adherence": "Adherence 7 วัน",
    "pt.dashboard.col.ceiling": "เพดานระดับท่า",
    "pt.dashboard.col.actions": "จัดการ",
    "pt.dashboard.action.openChart": "เปิดประวัติ",
    "pt.dashboard.action.assess": "ประเมิน PT",
    "pt.dashboard.modal.newTitle": "ลงทะเบียนผู้ป่วยใหม่",
    "pt.dashboard.modal.nameTh": "ชื่อ-นามสกุล (ภาษาไทย)",
    "pt.dashboard.modal.nameEn": "ชื่อ-นามสกุล (English)",
    "pt.dashboard.modal.age": "อายุ (ปี)",
    "pt.dashboard.modal.sex": "เพศ",
    "pt.dashboard.modal.phone": "เบอร์โทรศัพท์",
    "pt.dashboard.modal.create": "สร้างแฟ้มผู้ป่วย",

    // ── PT App: Clinical Assessment & SVG Body Chart ────────────────────────
    "pt.assess.title": "แบบประเมินทางกายภาพบำบัด & เพดานความปลอดภัย",
    "pt.assess.subtitle": "บันทึกจุดตรวจบน SVG Body Chart ค่ากำลังกล้ามเนื้อ มุมข้อเข่า และกำหนด Max Allowed Tier",
    "pt.assess.colLeftTitle": "SVG Body Chart & ประวัติอาการ",
    "pt.assess.colRightTitle": "การตรวจร่างกาย & Safety Ceiling",
    "pt.assess.affectedSide": "ข้างที่มีอาการ (Affected Side)",
    "pt.assess.side.left": "ซ้าย (Left)",
    "pt.assess.side.right": "ขวา (Right)",
    "pt.assess.side.bilateral": "ทั้งสองข้าง (Bilateral)",
    "pt.assess.findingsList": "รายการจุดตรวจที่บันทึก ({count})",
    "pt.assess.noFindings": "ยังไม่มีจุดตรวจ — แตะตำแหน่งบนรูปเข่าเพื่อเพิ่มผลการตรวจ",
    "pt.assess.symptomSummary": "อาการสำคัญและประวัติ (Chief Complaint & Symptom Summary)",
    "pt.assess.symptomSummaryPlaceholder": "ระบุตำแหน่งปวด ระยะเวลา อาการที่กระตุ้น/ทุเลา...",
    "pt.assess.mmtQuad": "กำลังกล้ามเนื้อต้นขาด้านหน้า (Quadriceps MMT 0–5)",
    "pt.assess.aromFlex": "มุมงอเข่าทำเอง (Active Flexion ROM)",
    "pt.assess.promFlex": "มุมงอเข่าผู้ตรวจช่วย (Passive Flexion ROM)",
    "pt.assess.muscleTight": "ความตึงตัวของกล้ามเนื้อรอบเข่า",
    "pt.assess.tight.none": "ไม่ตึง (None)",
    "pt.assess.tight.mild": "ตึงเล็กน้อย (Mild)",
    "pt.assess.tight.moderate": "ตึงปานกลาง (Moderate)",
    "pt.assess.tight.severe": "ตึงมาก (Severe)",
    "pt.assess.funcStairs": "ความปวดขณะขึ้น-ลงบันได (0–10)",
    "pt.assess.conservativeDefaultBadge": "ใช้ค่าปลอดภัยตั้งต้น: {value}",
    "pt.assess.safetyCeilingTitle": "เพดานความปลอดภัย (Max Allowed Tier)",
    "pt.assess.safetyCeilingHint": "ระบบ Decision Tree จะไม่อนุญาตให้จ่ายท่าที่สูงกว่า Tier ที่เลือกในทุกกรณี",
    "pt.assess.extraTitle": "การตรวจออร์โธปิดิกส์เพิ่มเติม (Extensible Exam Fields)",
    "pt.assess.extraEffusion": "อาการบวม/น้ำในข้อ (Effusion / Brush Test)",
    "pt.assess.extraCrepitus": "เสียงกรอบแกรบในข้อ (Crepitus)",
    "pt.assess.extraGait": "ลักษณะการเดิน (Gait Observation)",
    "pt.assess.extraSpecialTests": "การตรวจพิเศษ (Special Tests)",
    "pt.assess.clinicalNotes": "บันทึกทางคลินิกและเป้าหมายการรักษา",
    "pt.assess.saveButton": "บันทึกผลตรวจและอัปเดตเพดานความปลอดภัย",
    "pt.assess.savedToast": "บันทึกผลตรวจแล้ว และคำนวณท่าฝึกวันนี้ให้ผู้ป่วยใหม่เรียบร้อย",

    // ── PT App: Daily Symptom Monitor ───────────────────────────────────────
    "pt.monitor.title": "ติดตามอาการรายวันและแนวโน้มรายสัปดาห์",
    "pt.monitor.subtitle": "กราฟแนวโน้มระดับ NPRS พร้อมเส้นเกณฑ์ LOCK_HEP (NPRS ≥ 7) และสถิติตำแหน่งปวด",
    "pt.monitor.range.7d": "7 วัน",
    "pt.monitor.range.14d": "14 วัน",
    "pt.monitor.range.30d": "30 วัน",
    "pt.monitor.chartTitle": "แนวโน้มระดับความปวดรายวัน (NPRS 0–10)",
    "pt.monitor.lockThreshold": "เกณฑ์หยุดฝึก LOCK_HEP (NPRS ≥ 7)",
    "pt.monitor.zoneFreqTitle": "ความถี่ตำแหน่งปวดที่ผู้ป่วยรายงาน",
    "pt.monitor.qualityFreqTitle": "ความถี่ลักษณะอาการที่รายงาน",
    "pt.monitor.tableTitle": "ตารางบันทึกอาการรายวัน",
    "pt.monitor.col.date": "วันที่",
    "pt.monitor.col.flags": "Red Flags / บวมอุ่น",
    "pt.monitor.col.zones": "ตำแหน่งปวด",
    "pt.monitor.col.qualities": "ลักษณะอาการ",
    "pt.monitor.col.completed": "ความก้าวหน้าฝึก",

    // ── PT App: Explainable Decision Tree Audit ─────────────────────────────
    "pt.audit.title": "ตรวจสอบการตัดสินใจของ Hybrid Inference Engine",
    "pt.audit.subtitle": "ตรวจสอบ Stage 1 Safety Gate และเส้นทาง Decision Tree แบบโปร่งใสทุกขั้นตอน",
    "pt.audit.stage1Title": "Stage 1: Deterministic Safety Gate",
    "pt.audit.stage1Passed": "ผ่านการคัดกรอง (ไม่พบ Red Flag หรืออาการทางระบบประสาท)",
    "pt.audit.stage1Triggered": "หยุดระบบอัตโนมัติ (Safety Gate ทำงาน)",
    "pt.audit.stage2Title": "Stage 2: Multi-Label Decision Tree Path",
    "pt.audit.leafNode": "Leaf Node",
    "pt.audit.tierCapTitle": "การบังคับใช้เพดานความปลอดภัย (Safety Ceiling)",
    "pt.audit.tierCappedBanner": "จำกัดระดับท่าฝึกไว้ไม่เกิน Tier {tier} — ท่าที่เกินเพดานถูกแทนที่ด้วยท่าปลอดภัยระดับล่าง",
    "pt.audit.uncappedBanner": "ท่าที่แนะนำทั้งหมดอยู่ภายในเพดาน Tier {tier}",
    "pt.audit.defaultsUsed": "ค่าปลอดภัยตั้งต้นที่ถูกนำมาใช้",
    "pt.audit.simulatorTitle": "จำลองอาการผู้ป่วย (Simulate Check-In Sandbox)",
    "pt.audit.simulatorRun": "ทดสอบผลลัพธ์จาก Engine",
    "pt.audit.simulatorReset": "กลับไปใช้บันทึกล่าสุดของผู้ป่วย",

    // ── PT App: Sync & Handoff ──────────────────────────────────────────────
    "pt.sync.title": "ซิงก์ข้อมูลและส่งต่อให้ผู้ป่วย (Sync & Handoff)",
    "pt.sync.subtitle": "สร้างลิงก์สำหรับ Client App และสำรอง/นำเข้าข้อมูล JSON สำหรับสภาพแวดล้อม Prototype",
    "pt.sync.copyLink": "คัดลอกลิงก์ Client App สำหรับผู้ป่วยรายนี้",
    "pt.sync.linkCopied": "คัดลอกลิงก์แล้ว! เปิดในหน้าต่าง Client App ได้ทันที",
    "pt.sync.exportPatient": "สร้างรหัสซิงก์ผู้ป่วย (KEOA1:...)",
    "pt.sync.exportAll": "ดาวน์โหลดไฟล์สำรองข้อมูลทั้งหมด (.json)",
    "pt.sync.importTitle": "นำเข้าข้อมูลจากรหัส KEOA1 หรือ JSON",
    "pt.sync.importPlaceholder": "วางรหัส KEOA1:..., URL ที่มี #sync=..., หรือ JSON ที่นี่",
    "pt.sync.importButton": "นำเข้าข้อมูล",
    "pt.sync.resetSeed": "รีเซ็ตเป็นข้อมูลตัวอย่างเริ่มต้น (3 เคส)",
    "pt.sync.adapterNote": "หมายเหตุสถาปัตยกรรม: ใช้ DataRepository Adapter (เปลี่ยนเป็น Supabase ได้โดยไม่แก้ UI)",
  },

  en: {
    // ── Shared & Accessibility ──────────────────────────────────────────────
    "app.client.title": "Daily Knee Care",
    "app.client.subtitle": "Safe Home Exercise Program for Knee OA",
    "app.pt.title": "PT Clinical Oversight",
    "app.pt.subtitle": "Knee OA Safety Screening & HEP Management",
    "common.lang.th": "ไทย",
    "common.lang.en": "EN",
    "common.lang.label": "Language",
    "common.fontSize.label": "Text Size",
    "common.fontSize.normal": "Normal",
    "common.fontSize.xlarge": "Extra Large",
    "common.back": "← Back",
    "common.next": "Next →",
    "common.home": "Home",
    "common.save": "Save",
    "common.cancel": "Cancel",
    "common.edit": "Edit",
    "common.close": "Close",
    "common.yes": "Yes",
    "common.no": "No",
    "common.today": "Today",
    "common.yesterday": "Yesterday",
    "common.none": "None",
    "common.optional": "Optional",
    "common.loading": "Loading...",
    "common.liveSyncActive": "Real-time Sync Active",
    "common.switchPatient": "Switch Profile",
    "common.activeProfile": "Active Profile",
    "common.ageYears": "Age {age}",
    "common.conditionKneeOa": "Knee Osteoarthritis (Knee OA)",

    // ── Shared Statuses ─────────────────────────────────────────────────────
    "status.CLEARED": "Cleared for HEP",
    "status.LOCK_HEP": "HEP Locked (Pause)",
    "status.REFER_PT_REASSESS": "PT Reassessment Needed",
    "status.PENDING_CHECKIN": "Pending Check-In",

    // ── Client App: Navigation & Home ───────────────────────────────────────
    "client.nav.home": "Home",
    "client.nav.hep": "Exercises",
    "client.nav.history": "Daily History",
    "client.home.greeting": "Hello, {name}",
    "client.home.greetingGeneric": "Hello and Welcome",
    "client.home.reassure": "Complete a short daily check-in so we can make sure today's exercises are safe for your knee.",
    "client.home.cta.startCheckin": "Log Today's Symptoms",
    "client.home.cta.viewHep": "View Today's Exercises",
    "client.home.cta.editCheckin": "Update Today's Check-In",
    "client.home.summary.painToday": "Today's Pain",
    "client.home.summary.notLogged": "Not logged yet today",
    "client.home.summary.exercisesProgress": "Completed {done} of {total} exercises",
    "client.home.summary.exercisesPaused": "Exercises paused for your safety today",
    "client.home.summary.ptCeiling": "PT Safety Ceiling: Tier {tier}",
    "client.home.banner.imported": "Imported updated PT plan for {name}.",

    // ── Client App: 4-Step Daily Check-In Wizard ────────────────────────────
    "client.wizard.progress": "Step {step} of 4",
    "client.wizard.step1.title": "Safety Check Before Exercising",
    "client.wizard.step1.subtitle": "Please answer these 3 quick safety questions before starting today.",
    "client.wizard.step1.fever.question": "Do you have a fever or feel unusually hot?",
    "client.wizard.step1.fever.help": "For example, feeling feverish, chills, or body warmth.",
    "client.wizard.step1.nightPain.question": "Does knee pain wake you up severely at night?",
    "client.wizard.step1.nightPain.help": "Strong throbbing knee pain at rest that wakes you from sleep.",
    "client.wizard.step1.swelling.question": "Is your knee noticeably swollen, red, or warm?",
    "client.wizard.step1.swelling.help": "New puffiness around the knee, visible redness, or warmth to the touch.",
    "client.wizard.step2.title": "Where does your knee hurt or feel tight today?",
    "client.wizard.step2.subtitle": "Tap the knee diagram or use the large buttons below (you may choose more than one).",
    "client.wizard.step2.selectedLabel": "Selected areas:",
    "client.wizard.step2.noneSelected": "No area selected yet",
    "client.wizard.step2.noPainToday": "No pain today",
    "client.wizard.step2.noPainHelper": "If your knee feels comfortable today, tap this button.",
    "client.wizard.step3.title": "Pain Level & How It Feels",
    "client.wizard.step3.painLabel": "Today's Pain Level (0–10)",
    "client.wizard.step3.painHint": "0 = No pain at all  •  10 = Worst pain imaginable",
    "client.wizard.step3.painAnchorNone": "No Pain",
    "client.wizard.step3.painAnchorMild": "Mild",
    "client.wizard.step3.painAnchorModerate": "Moderate",
    "client.wizard.step3.painAnchorSevere": "Severe",
    "client.wizard.step3.painSelectedReadout": "Selected level: {score} / 10 ({level})",
    "client.wizard.step3.qualityLabel": "What does the knee discomfort feel like?",
    "client.wizard.step3.qualityHint": "Select all that apply (optional if you have no pain today).",
    "client.wizard.step3.noteLabel": "Optional Note for Your PT",
    "client.wizard.step3.notePlaceholder": "e.g. Felt slightly stiff going up stairs (leave blank if none)",
    "client.wizard.step4.title": "Review Before Saving",
    "client.wizard.step4.subtitle": "Check your answers below, then tap the green button to get today's safe exercises.",
    "client.wizard.step4.safetySummary": "3 Safety Questions",
    "client.wizard.step4.allNo": "No warning signs",
    "client.wizard.step4.hasAlert": "Warning sign reported",
    "client.wizard.step4.zonesSummary": "Selected Knee Areas",
    "client.wizard.step4.painSummary": "Today's Pain Level",
    "client.wizard.step4.qualitySummary": "Symptom Feel",
    "client.wizard.step4.noteSummary": "Optional Note",
    "client.wizard.submit": "Save & Get Today's Exercises",

    // ── Client App: Today's HEP & Safety Result Views ───────────────────────
    "client.hep.title": "Today's Knee Exercises",
    "client.hep.emptyTitle": "No Exercises Generated Yet for Today",
    "client.hep.emptyBody": "Please complete the quick 4-step daily check-in first to confirm which exercises are safe today.",
    "client.hep.safetyBanner":
      "Exercise in a clear, non-slip area near a sturdy chair or rail. Stop immediately if pain increases beyond your safe limit or acute swelling/warmth appears.",
    "client.hep.swellingNoticeTitle": "Extra Precaution Today: Joint Swelling or Warmth Noted",
    "client.hep.swellingNoticeBody":
      "Your plan has been safely kept at gentle Tier 1 unloaded exercises and your PT has been flagged. Stop immediately if swelling or pain worsens.",
    "client.hep.progressSummary": "Today's Progress: {done} of {total} exercises completed",
    "client.hep.allDoneBanner": "Great job! You completed all of today's exercises.",
    "client.hep.dosage.reps": "Reps",
    "client.hep.dosage.sets": "Sets",
    "client.hep.dosage.hold": "Hold",
    "client.hep.dosage.freq": "Frequency",
    "client.hep.stepsTitle": "Step-by-Step Instructions",
    "client.hep.precautionTitle": "Precaution",
    "client.hep.markDone": "Done ✓",
    "client.hep.markedDone": "Completed ✓ (Tap to undo)",
    "client.hep.tierLabel": "Exercise Tier {tier}",

    // ── Client App: LOCK_HEP & REFER_PT_REASSESS Views ──────────────────────
    "client.lock.title": "Pause Exercises Today",
    "client.lock.subtitle": "For your safety, home exercises are locked today.",
    "client.lock.triggersLabel": "What triggered this safety pause:",
    "client.lock.actionTitle": "What to Do Next",
    "client.lock.actionBody":
      "Please rest your knee, avoid heavy weight-bearing, and contact your physical therapist or doctor for evaluation before resuming exercises.",
    "client.refer.title": "Check With Your PT Before Exercising",
    "client.refer.subtitle": "Numbness or radiating pain may involve nerves outside typical knee osteoarthritis.",
    "client.refer.triggersLabel": "Symptoms reported today:",
    "client.refer.actionBody":
      "Please pause automated exercises and let your physical therapist assess your symptoms before continuing.",
    "client.result.recheckButton": "Update Today's Check-In",

    // ── Client App: Daily History Screen ────────────────────────────────────
    "client.history.title": "Daily Symptom History",
    "client.history.subtitle": "Track your daily comfort and exercise consistency.",
    "client.history.trend7dTitle": "Last 7 Days Pain Overview",
    "client.history.exercisesDone": "{done}/{total} exercises done",
    "client.history.pausedDay": "Paused for safety",
    "client.history.noLogs": "No check-in history yet.",

    // ── PT App: Navigation & Context Header ─────────────────────────────────
    "pt.nav.dashboard": "Patient Triage",
    "pt.nav.assessment": "Clinical Assessment",
    "pt.nav.monitor": "Symptom Monitor",
    "pt.nav.audit": "Decision Tree Audit",
    "pt.nav.sync": "Sync & Handoff",
    "pt.header.patientId": "Patient ID",
    "pt.header.condition": "Condition",
    "pt.header.safetyCeiling": "Safety Ceiling",
    "pt.header.latestStatus": "Latest Status",
    "pt.header.lastCheckin": "Last Check-In",
    "pt.header.adherence7d": "7-Day Adherence",
    "pt.header.noCheckin": "No check-in yet",

    // ── PT App: Dashboard & Triage Queue ────────────────────────────────────
    "pt.dashboard.title": "Patient Dashboard & Triage Queue",
    "pt.dashboard.subtitle": "Monitor safety gates, neurological screens, adherence, and active Tier ceilings.",
    "pt.dashboard.kpi.total": "Total Active Patients",
    "pt.dashboard.kpi.lock": "Red-Flag Alerts (LOCK_HEP)",
    "pt.dashboard.kpi.refer": "Reassessment Needed",
    "pt.dashboard.kpi.cleared": "Active Cleared",
    "pt.dashboard.searchPlaceholder": "Search by patient name or ID...",
    "pt.dashboard.filter.all": "All Patients",
    "pt.dashboard.filter.alerts": "Alerts Only",
    "pt.dashboard.filter.cleared": "Cleared",
    "pt.dashboard.newPatient": "+ New Patient",
    "pt.dashboard.col.patient": "Patient",
    "pt.dashboard.col.status": "Safety Status",
    "pt.dashboard.col.nprs": "Latest NPRS",
    "pt.dashboard.col.lastCheckin": "Last Check-In",
    "pt.dashboard.col.adherence": "7-Day Adherence",
    "pt.dashboard.col.ceiling": "Max Tier",
    "pt.dashboard.col.actions": "Actions",
    "pt.dashboard.action.openChart": "Open Chart",
    "pt.dashboard.action.assess": "Assess",
    "pt.dashboard.modal.newTitle": "Register New Patient",
    "pt.dashboard.modal.nameTh": "Full Name (Thai)",
    "pt.dashboard.modal.nameEn": "Full Name (English)",
    "pt.dashboard.modal.age": "Age (years)",
    "pt.dashboard.modal.sex": "Sex",
    "pt.dashboard.modal.phone": "Phone",
    "pt.dashboard.modal.create": "Create Patient Chart",

    // ── PT App: Clinical Assessment & SVG Body Chart ────────────────────────
    "pt.assess.title": "PT Clinical Assessment & Safety Ceiling",
    "pt.assess.subtitle": "Record anatomical findings on the SVG Body Chart, physical exam metrics, and Max Allowed Tier.",
    "pt.assess.colLeftTitle": "Interactive Body Chart & Symptom Record",
    "pt.assess.colRightTitle": "Physical Examination & Safety Ceiling",
    "pt.assess.affectedSide": "Affected Side",
    "pt.assess.side.left": "Left",
    "pt.assess.side.right": "Right",
    "pt.assess.side.bilateral": "Bilateral",
    "pt.assess.findingsList": "Recorded Clinical Findings ({count})",
    "pt.assess.noFindings": "No zone findings yet — click a knee zone on the diagram to tag findings.",
    "pt.assess.symptomSummary": "Chief Complaint & Symptom Summary",
    "pt.assess.symptomSummaryPlaceholder": "Document onset, aggravating/easing factors, and key complaint...",
    "pt.assess.mmtQuad": "Quadriceps MMT Grade (0–5)",
    "pt.assess.aromFlex": "Active Knee Flexion (AROM)",
    "pt.assess.promFlex": "Passive Knee Flexion (PROM)",
    "pt.assess.muscleTight": "Periarticular Muscle Tightness",
    "pt.assess.tight.none": "None",
    "pt.assess.tight.mild": "Mild",
    "pt.assess.tight.moderate": "Moderate",
    "pt.assess.tight.severe": "Severe",
    "pt.assess.funcStairs": "Pain During Stairs (0–10)",
    "pt.assess.conservativeDefaultBadge": "Using conservative default: {value}",
    "pt.assess.safetyCeilingTitle": "Safety Ceiling (Max Allowed Tier)",
    "pt.assess.safetyCeilingHint": "The inference engine strictly enforces exercise.tier <= max_allowed_tier.",
    "pt.assess.extraTitle": "Additional Orthopedic Findings (Extensible Exam)",
    "pt.assess.extraEffusion": "Effusion / Brush Test",
    "pt.assess.extraCrepitus": "Crepitus",
    "pt.assess.extraGait": "Gait Observation",
    "pt.assess.extraSpecialTests": "Special Tests",
    "pt.assess.clinicalNotes": "Clinical Notes & Reassessment Goals",
    "pt.assess.saveButton": "Save Baseline & Update Patient Safety Ceiling",
    "pt.assess.savedToast": "Baseline saved and today's patient prescription re-evaluated.",

    // ── PT App: Daily Symptom Monitor ───────────────────────────────────────
    "pt.monitor.title": "Daily Symptom Trajectory & Weekly Summary",
    "pt.monitor.subtitle": "Track daily NPRS against the LOCK_HEP threshold (NPRS ≥ 7) and weekly symptom distributions.",
    "pt.monitor.range.7d": "7 Days",
    "pt.monitor.range.14d": "14 Days",
    "pt.monitor.range.30d": "30 Days",
    "pt.monitor.chartTitle": "Daily NPRS Trajectory (0–10)",
    "pt.monitor.lockThreshold": "LOCK_HEP Threshold (NPRS ≥ 7)",
    "pt.monitor.zoneFreqTitle": "Client-Reported Pain Zone Frequency",
    "pt.monitor.qualityFreqTitle": "Client-Reported Symptom Quality Frequency",
    "pt.monitor.tableTitle": "Daily Check-In Log Table",
    "pt.monitor.col.date": "Date",
    "pt.monitor.col.flags": "Red Flags / Acute Flare",
    "pt.monitor.col.zones": "Pain Zones",
    "pt.monitor.col.qualities": "Qualities",
    "pt.monitor.col.completed": "Exercises",

    // ── PT App: Explainable Decision Tree Audit ─────────────────────────────
    "pt.audit.title": "Explainable Decision Tree & Safety Auditor",
    "pt.audit.subtitle": "Inspect the Stage 1 Safety Gate and every Stage 2 Decision Tree split node.",
    "pt.audit.stage1Title": "Stage 1: Deterministic Safety Gate",
    "pt.audit.stage1Passed": "Passed (No Red Flags or Neurological Screen triggers)",
    "pt.audit.stage1Triggered": "Triggered (Automated HEP Hold)",
    "pt.audit.stage2Title": "Stage 2: Multi-Label Decision Tree Path",
    "pt.audit.leafNode": "Leaf Node",
    "pt.audit.tierCapTitle": "Safety Ceiling Enforcement",
    "pt.audit.tierCappedBanner": "Capped at Tier {tier} — higher-tier exercises were replaced with safe lower-tier alternatives.",
    "pt.audit.uncappedBanner": "All selected exercises fit within Tier {tier}.",
    "pt.audit.defaultsUsed": "Conservative Defaults Applied",
    "pt.audit.simulatorTitle": "Simulate Check-In Sandbox",
    "pt.audit.simulatorRun": "Run Simulation",
    "pt.audit.simulatorReset": "Reset to Latest Patient Log",

    // ── PT App: Sync & Handoff ──────────────────────────────────────────────
    "pt.sync.title": "Sync & Handoff Utility",
    "pt.sync.subtitle": "Generate shareable Client App links and export/import JSON or KEOA1 sync payloads.",
    "pt.sync.copyLink": "Copy Client Demo Link",
    "pt.sync.linkCopied": "Client sync link copied! Paste in the Client App browser tab.",
    "pt.sync.exportPatient": "Generate Patient Sync Code (KEOA1:...)",
    "pt.sync.exportAll": "Export Full JSON Backup",
    "pt.sync.importTitle": "Import KEOA1 Sync Code or JSON Backup",
    "pt.sync.importPlaceholder": "Paste a KEOA1:... token, #sync=... URL, or JSON backup here",
    "pt.sync.importButton": "Import Payload",
    "pt.sync.resetSeed": "Reset to Demo Seed Data (3 Cases)",
    "pt.sync.adapterNote": "Architecture Note: Backed by DataRepository interface for zero-refactor Supabase migration.",
  },
};

export function t(
  lang: Language,
  key: string,
  params?: Record<string, string | number>,
): string {
  const dict = translations[lang] ?? translations.th;
  const template = dict[key] ?? translations.en[key] ?? translations.th[key] ?? key;

  if (!params) {
    return template;
  }

  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, paramKey: string) => {
    if (Object.prototype.hasOwnProperty.call(params, paramKey)) {
      const value = params[paramKey];
      if (value !== undefined && value !== null) {
        return String(value);
      }
    }
    return match;
  });
}

interface ParsedCalendarDate {
  year: number;
  monthIndex: number;
  day: number;
  weekdayIndex: number;
}

function parseCalendarDate(ymdOrIso: string): ParsedCalendarDate | null {
  const trimmed = ymdOrIso.trim();
  if (!trimmed) {
    return null;
  }

  const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const monthIndex = Number(ymdMatch[2]) - 1;
    const day = Number(ymdMatch[3]);
    const probe = new Date(year, monthIndex, day);
    if (
      Number.isNaN(probe.getTime()) ||
      probe.getFullYear() !== year ||
      probe.getMonth() !== monthIndex ||
      probe.getDate() !== day
    ) {
      return null;
    }
    return {
      year,
      monthIndex,
      day,
      weekdayIndex: probe.getDay(),
    };
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return {
    year: parsed.getFullYear(),
    monthIndex: parsed.getMonth(),
    day: parsed.getDate(),
    weekdayIndex: parsed.getDay(),
  };
}

export interface FormatDisplayDateOptions {
  style?: "short" | "long";
}

export function formatDisplayDate(
  ymdOrIso: string,
  lang: Language,
  options?: FormatDisplayDateOptions,
): string {
  const parsed = parseCalendarDate(ymdOrIso);
  if (!parsed) {
    return ymdOrIso;
  }

  const style = options?.style ?? "short";
  const { year, monthIndex, day, weekdayIndex } = parsed;

  if (lang === "th") {
    const beYear = year + 543;
    if (style === "long") {
      return `วัน${THAI_WEEKDAYS[weekdayIndex]}ที่ ${day} ${THAI_MONTHS_LONG[monthIndex]} พ.ศ. ${beYear}`;
    }
    return `${day} ${THAI_MONTHS_SHORT[monthIndex]} ${beYear}`;
  }

  if (style === "long") {
    return `${EN_WEEKDAYS[weekdayIndex]}, ${EN_MONTHS_LONG[monthIndex]} ${day}, ${year}`;
  }
  return `${EN_MONTHS_SHORT[monthIndex]} ${day}, ${year}`;
}
