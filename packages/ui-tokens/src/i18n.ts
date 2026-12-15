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
    "app.client.subtitle": "โปรแกรมฝึกบริหารเข่าที่บ้านอย่างปลอดภัย",
    "app.pt.title": "ระบบติดตามผู้ป่วยกายภาพบำบัด",
    "app.pt.subtitle": "โปรแกรมประเมินและดูแลท่าบริหารข้อเข่าเสื่อม",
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
    "common.liveSyncActive": "เชื่อมต่อข้อมูลแบบเรียลไทม์แล้ว",
    "common.switchPatient": "เปลี่ยนผู้ใช้งาน",
    "common.activeProfile": "ผู้ใช้งานปัจจุบัน",
    "common.ageYears": "อายุ {age} ปี",
    "common.conditionKneeOa": "ข้อเข่าเสื่อม",

    // ── Shared Statuses ─────────────────────────────────────────────────────
    "status.CLEARED": "พร้อมออกกำลังกายตามโปรแกรม",
    "status.LOCK_HEP": "งดออกกำลังกายชั่วคราว (พบสัญญาณอันตราย)",
    "status.REFER_PT_REASSESS": "ส่งต่อนักกายภาพบำบัดประเมินซ้ำ",
    "status.PENDING_CHECKIN": "รอผู้ป่วยบันทึกอาการวันนี้",

    // ── Client App: Navigation & Home ───────────────────────────────────────
    "client.nav.home": "หน้าหลัก",
    "client.nav.hep": "ท่าออกกำลังกาย",
    "client.nav.history": "ประวัติรายวัน",
    "client.home.greeting": "สวัสดีคุณ{name}",
    "client.home.greetingGeneric": "สวัสดี ยินดีต้อนรับ",
    "client.home.reassure": "เช็กอาการสั้นๆ ทุกวัน เพื่อให้แน่ใจว่าท่าฝึกวันนี้ปลอดภัยกับเข่าของคุณ",
    "client.home.cta.startCheckin": "บันทึกอาการวันนี้",
    "client.home.cta.viewHep": "ดูท่าออกกำลังกายวันนี้",
    "client.home.cta.editCheckin": "แก้ไขอาการวันนี้",
    "client.home.summary.painToday": "ระดับความปวดวันนี้",
    "client.home.summary.notLogged": "ยังไม่ได้บันทึกวันนี้",
    "client.home.summary.exercisesProgress": "ทำแล้ว {done} จาก {total} ท่า",
    "client.home.summary.exercisesPaused": "งดฝึกชั่วคราวเพื่อความปลอดภัย",
    "client.home.summary.ptCeiling": "ระดับท่าฝึกที่นักกายภาพบำบัดแนะนำ: ระดับ {tier}",
    "client.home.banner.imported": "นำเข้าข้อมูลจากนักกายภาพบำบัดเรียบร้อยแล้ว ({name})",

    // ── Client App: 4-Step Daily Check-In Wizard ────────────────────────────
    "client.wizard.progress": "ขั้นตอนที่ {step} จาก 4",
    "client.wizard.step1.title": "เช็กอาการสำคัญก่อนฝึก",
    "client.wizard.step1.subtitle": "กรุณาตอบคำถาม 3 ข้อนี้ เพื่อให้แน่ใจว่าวันนี้สามารถออกกำลังกายได้อย่างปลอดภัย",
    "client.wizard.step1.fever.question": "มีไข้ตัวร้อนไหม?",
    "client.wizard.step1.fever.help": "เช่น รู้สึกครั่นเนื้อครั่นตัว ตัวร้อน หรือมีไข้",
    "client.wizard.step1.nightPain.question": "ปวดเข่ามากตอนกลางคืนจนตื่นไหม?",
    "client.wizard.step1.nightPain.help": "ปวดตุบๆ รุนแรงตอนนอนพักจนรบกวนการนอนหลับ",
    "client.wizard.step1.swelling.question": "เข่าบวม แดง หรือร้อนผิดปกติไหม?",
    "client.wizard.step1.swelling.help": "สังเกตว่าเข่าดูบวมโตขึ้น จับแล้วอุ่นร้อน หรือมีรอยแดงชัดเจน",
    "client.wizard.step2.title": "วันนี้รู้สึกปวดหรือตึงที่บริเวณไหน?",
    "client.wizard.step2.subtitle": "แตะที่รูปเข่า หรือกดปุ่มด้านล่าง (เลือกได้มากกว่า 1 ตำแหน่ง)",
    "client.wizard.step2.selectedLabel": "ตำแหน่งที่เลือก:",
    "client.wizard.step2.noneSelected": "ยังไม่ได้เลือกตำแหน่ง",
    "client.wizard.step2.noPainToday": "วันนี้ไม่ปวด",
    "client.wizard.step2.noPainHelper": "หากวันนี้สบายดี ไม่ปวดเข่า สามารถกดปุ่มนี้ได้เลย",
    "client.wizard.step3.title": "ระดับความปวดและลักษณะอาการ",
    "client.wizard.step3.painLabel": "ระดับความปวดวันนี้ (0–10)",
    "client.wizard.step3.painHint": "0 = ไม่ปวดเลย  •  10 = ปวดมากที่สุดเท่าที่เคยปวด",
    "client.wizard.step3.painAnchorNone": "ไม่ปวด",
    "client.wizard.step3.painAnchorMild": "ปวดเล็กน้อย",
    "client.wizard.step3.painAnchorModerate": "ปวดปานกลาง",
    "client.wizard.step3.painAnchorSevere": "ปวดมาก",
    "client.wizard.step3.painSelectedReadout": "ระดับความปวดวันนี้: {score} / 10 ({level})",
    "client.wizard.step3.qualityLabel": "อาการปวดหรือความรู้สึกที่เข่าเป็นแบบไหน?",
    "client.wizard.step3.qualityHint": "เลือกได้มากกว่า 1 ข้อ (ถ้าวันนี้ไม่ปวด ไม่ต้องเลือกก็ได้)",
    "client.wizard.step3.noteLabel": "ข้อความเพิ่มเติมถึงนักกายภาพบำบัด (ถ้ามี)",
    "client.wizard.step3.notePlaceholder": "เช่น เดินขึ้นบันไดแล้วตึงขึ้นเล็กน้อย (ไม่จำเป็นต้องกรอก)",
    "client.wizard.step4.title": "ตรวจสอบข้อมูลก่อนบันทึก",
    "client.wizard.step4.subtitle": "ตรวจสอบคำตอบด้านล่าง หากถูกต้องแล้ว กดปุ่มสีเขียวเพื่อรับท่าฝึกวันนี้",
    "client.wizard.step4.safetySummary": "เช็กอาการสำคัญ 3 ข้อ",
    "client.wizard.step4.allNo": "ไม่พบอาการผิดปกติ",
    "client.wizard.step4.hasAlert": "พบอาการที่แจ้งไว้",
    "client.wizard.step4.zonesSummary": "ตำแหน่งที่ปวดหรือตึง",
    "client.wizard.step4.painSummary": "ระดับความปวดวันนี้",
    "client.wizard.step4.qualitySummary": "ลักษณะอาการ",
    "client.wizard.step4.noteSummary": "ข้อความเพิ่มเติม",
    "client.wizard.submit": "บันทึกและรับท่าออกกำลังกายวันนี้",

    // ── Client App: Today's HEP & Safety Result Views ───────────────────────
    "client.hep.title": "ท่าออกกำลังกายสำหรับวันนี้",
    "client.hep.emptyTitle": "ยังไม่มีท่าออกกำลังกายสำหรับวันนี้",
    "client.hep.emptyBody": "กรุณาเช็กอาการสั้นๆ 4 ขั้นตอนก่อน เพื่อรับท่าฝึกที่เหมาะสมและปลอดภัยกับเข่าของคุณวันนี้",
    "client.hep.safetyBanner":
      "ควรฝึกในพื้นที่โล่ง พื้นไม่ลื่น และมีเก้าอี้มั่นคงหรือราวจับใกล้ตัว หากรู้สึกปวดมากขึ้นหรือเข่าบวมร้อนผิดปกติ ให้หยุดพักทันที",
    "client.hep.swellingNoticeTitle": "คำแนะนำความปลอดภัยพิเศษวันนี้: พบอาการเข่าบวมหรืออุ่นร้อน",
    "client.hep.swellingNoticeBody":
      "ระบบได้ปรับลดความหนักเป็นท่าเบาระดับ 1 เพื่อถนอมข้อเข่า และแจ้งให้นักกายภาพบำบัดทราบแล้ว หากฝึกแล้วบวมหรือปวดมากขึ้นให้หยุดพักทันที",
    "client.hep.progressSummary": "ความคืบหน้าวันนี้: ทำแล้ว {done} จาก {total} ท่า",
    "client.hep.allDoneBanner": "เยี่ยมมาก! วันนี้คุณฝึกครบทุกท่าเรียบร้อยแล้ว",
    "client.hep.dosage.reps": "จำนวนครั้ง",
    "client.hep.dosage.sets": "จำนวนเซต",
    "client.hep.dosage.hold": "เวลาค้าง / จังหวะ",
    "client.hep.dosage.freq": "ความถี่",
    "client.hep.stepsTitle": "วิธีฝึกทีละขั้นตอน",
    "client.hep.precautionTitle": "คำแนะนำความปลอดภัย",
    "client.hep.markDone": "ทำเสร็จแล้ว ✓",
    "client.hep.markedDone": "ทำเสร็จแล้ว ✓ (แตะเพื่อยกเลิก)",
    "client.hep.tierLabel": "ท่าฝึกความหนักระดับ {tier}",

    // ── Client App: LOCK_HEP & REFER_PT_REASSESS Views ──────────────────────
    "client.lock.title": "วันนี้ควรงดออกกำลังกายชั่วคราว",
    "client.lock.subtitle": "เพื่อความปลอดภัยของข้อเข่า วันนี้ยังไม่ควรฝึกท่าบริหารด้วยตนเอง",
    "client.lock.triggersLabel": "อาการสำคัญที่พบวันนี้:",
    "client.lock.actionTitle": "สิ่งที่ควรปฏิบัติตอนนี้",
    "client.lock.actionBody":
      "กรุณาพักข้อเข่า หลีกเลี่ยงการลงน้ำหนักมากเกินไป และติดต่อนักกายภาพบำบัดหรือแพทย์เพื่อประเมินอาการก่อนกลับมาเริ่มฝึกต่อ",
    "client.refer.title": "แนะนำให้ปรึกษานักกายภาพบำบัดก่อนฝึก",
    "client.refer.subtitle": "พบอาการชาหรือปวดร้าวลงขา ซึ่งอาจไม่ได้เกิดจากข้อเข่าเพียงอย่างเดียว",
    "client.refer.triggersLabel": "อาการที่รายงานวันนี้:",
    "client.refer.actionBody":
      "กรุณาพักการฝึกไว้ก่อน และแจ้งนักกายภาพบำบัดที่ดูแลคุณเพื่อตรวจประเมินเพิ่มเติมก่อนจัดท่าฝึกที่เหมาะสมต่อไป",
    "client.result.recheckButton": "แก้ไขอาการที่บันทึกวันนี้",

    // ── Client App: Daily History Screen ────────────────────────────────────
    "client.history.title": "ประวัติอาการรายวัน",
    "client.history.subtitle": "ติดตามระดับความปวดและความสม่ำเสมอในการออกกำลังกายของคุณ",
    "client.history.trend7dTitle": "ความปวดย้อนหลัง 7 วันล่าสุด",
    "client.history.exercisesDone": "ฝึกครบ {done}/{total} ท่า",
    "client.history.pausedDay": "งดฝึกเพื่อความปลอดภัย",
    "client.history.noLogs": "ยังไม่มีประวัติการเช็กอาการ",

    // ── PT App: Navigation & Context Header ─────────────────────────────────
    "pt.nav.dashboard": "ภาพรวมผู้ป่วย",
    "pt.nav.assessment": "ตรวจประเมินร่างกาย",
    "pt.nav.monitor": "รายงานติดตามอาการ",
    "pt.nav.audit": "รายงานการประเมินโปรแกรมฝึก",
    "pt.nav.sync": "ซิงก์ & ส่งต่อข้อมูล",
    "pt.header.patientId": "เลขประจำตัวผู้ป่วย",
    "pt.header.condition": "กลุ่มอาการ",
    "pt.header.safetyCeiling": "เพดานความหนักที่อนุญาต",
    "pt.header.latestStatus": "สถานะล่าสุด",
    "pt.header.lastCheckin": "บันทึกล่าสุด",
    "pt.header.adherence7d": "ความสม่ำเสมอ 7 วัน",
    "pt.header.noCheckin": "ยังไม่มีข้อมูล",

    // ── PT App: Dashboard & Patient Caseload ────────────────────────────────
    "pt.dashboard.title": "รายชื่อผู้ป่วยในการดูแล",
    "pt.dashboard.subtitle": "ติดตามอาการประจำวัน คัดกรองสัญญาณอันตราย และปรับระดับท่าฝึกอย่างเหมาะสม",
    "pt.dashboard.kpi.total": "ผู้ป่วยทั้งหมด",
    "pt.dashboard.kpi.lock": "งดฝึก (สัญญาณอันตราย)",
    "pt.dashboard.kpi.refer": "รอนักกายภาพฯ ประเมินซ้ำ",
    "pt.dashboard.kpi.cleared": "พร้อมออกกำลังกาย",
    "pt.dashboard.searchPlaceholder": "พิมพ์ชื่อผู้ป่วยหรือรหัสเพื่อค้นหา...",
    "pt.dashboard.filter.all": "ทั้งหมด",
    "pt.dashboard.filter.alerts": "เฉพาะผู้ป่วยแจ้งเตือน",
    "pt.dashboard.filter.cleared": "พร้อมออกกำลังกาย",
    "pt.dashboard.newPatient": "+ เพิ่มผู้ป่วยใหม่",
    "pt.dashboard.col.patient": "ผู้ป่วย",
    "pt.dashboard.col.status": "สถานะทางคลินิก",
    "pt.dashboard.col.nprs": "ความปวดล่าสุด",
    "pt.dashboard.col.lastCheckin": "วันที่บันทึกล่าสุด",
    "pt.dashboard.col.adherence": "ความสม่ำเสมอ 7 วัน",
    "pt.dashboard.col.ceiling": "ระดับท่าสูงสุด",
    "pt.dashboard.col.actions": "ดำเนินการ",
    "pt.dashboard.action.openChart": "รายงานอาการ",
    "pt.dashboard.action.assess": "ตรวจประเมิน",
    "pt.dashboard.modal.newTitle": "ลงทะเบียนผู้ป่วยใหม่",
    "pt.dashboard.modal.nameTh": "ชื่อ-นามสกุล (ภาษาไทย)",
    "pt.dashboard.modal.nameEn": "ชื่อ-นามสกุล (ภาษาอังกฤษ)",
    "pt.dashboard.modal.age": "อายุ (ปี)",
    "pt.dashboard.modal.sex": "เพศ",
    "pt.dashboard.modal.phone": "เบอร์โทรศัพท์",
    "pt.dashboard.modal.create": "สร้างแฟ้มผู้ป่วย",

    // ── PT App: Clinical Assessment & Knee Body Chart ───────────────────────
    "pt.assess.title": "แบบประเมินทางกายภาพบำบัด",
    "pt.assess.subtitle": "บันทึกจุดตรวจบนแผนภาพข้อเข่า ผลการตรวจร่างกาย และกำหนดระดับความหนักท่าฝึกที่เหมาะสม",
    "pt.assess.colLeftTitle": "แผนภาพข้อเข่าและอาการสำคัญ",
    "pt.assess.colRightTitle": "ผลการตรวจร่างกายและเพดานท่าฝึก",
    "pt.assess.affectedSide": "ข้างที่มีอาการ",
    "pt.assess.side.left": "เข่าซ้าย",
    "pt.assess.side.right": "เข่าขวา",
    "pt.assess.side.bilateral": "ทั้งสองข้าง",
    "pt.assess.findingsList": "รายการจุดตรวจที่บันทึก ({count})",
    "pt.assess.noFindings": "ยังไม่มีจุดตรวจ — แตะตำแหน่งบนรูปเข่าเพื่อเพิ่มผลการตรวจ",
    "pt.assess.symptomSummary": "อาการสำคัญและประวัติทางคลินิก",
    "pt.assess.symptomSummaryPlaceholder": "ระบุตำแหน่งปวด ระยะเวลา อาการที่กระตุ้นหรือทุเลา...",
    "pt.assess.mmtQuad": "กำลังกล้ามเนื้อหน้าขา (Quad MMT เกณฑ์ 0–5 แบบมีขั้ว +/-)",
    "pt.assess.aromFlex": "องศาการงอเข่าด้วยตนเอง (AROM)",
    "pt.assess.promFlex": "องศาการงอเข่าโดยผู้ตรวจ (PROM)",
    "pt.assess.muscleTight": "ความตึงตัวของกล้ามเนื้อรอบเข่า",
    "pt.assess.tight.none": "ไม่ตึง",
    "pt.assess.tight.mild": "ตึงเล็กน้อย",
    "pt.assess.tight.moderate": "ตึงปานกลาง",
    "pt.assess.tight.severe": "ตึงมาก",
    "pt.assess.funcStairs": "ความปวดขณะขึ้น-ลงบันได (0–10)",
    "pt.assess.conservativeDefaultBadge": "ยังไม่ได้ระบุ · ใช้ค่าเบื้องต้น {value}",
    "pt.assess.safetyCeilingTitle": "เพดานความหนักของท่าฝึกสูงสุดที่แนะนำ",
    "pt.assess.safetyCeilingHint": "ระบบจะคัดเลือกเฉพาะท่าบริหารที่มีระดับความหนักไม่เกินระดับที่นักกายภาพบำบัดกำหนด",
    "pt.assess.extraTitle": "การตรวจประเมินออร์โธปิดิกส์เพิ่มเติม",
    "pt.assess.extraEffusion": "อาการบวม / น้ำในข้อ",
    "pt.assess.extraCrepitus": "เสียงกรอบแกรบในข้อ",
    "pt.assess.extraGait": "ลักษณะการเดิน",
    "pt.assess.extraSpecialTests": "การตรวจพิเศษเฉพาะข้อเข่า",
    "pt.assess.clinicalNotes": "บันทึกทางคลินิกและเป้าหมายการรักษา",
    "pt.assess.saveButton": "บันทึกผลตรวจและอัปเดตเพดานท่าฝึก",
    "pt.assess.savedToast": "บันทึกผลตรวจแล้ว และคำนวณท่าฝึกวันนี้ให้ผู้ป่วยเรียบร้อย",

    // ── PT App: Clinical Progress Report (/monitor) ─────────────────────────
    "pt.monitor.title": "รายงานติดตามอาการและความก้าวหน้าทางคลินิก",
    "pt.monitor.subtitle": "สรุปแนวโน้มระดับความปวด (NPRS) ความถี่อาการ และบันทึกการฝึกประจำวัน",
    "pt.monitor.range.7d": "7 วัน",
    "pt.monitor.range.14d": "14 วัน",
    "pt.monitor.range.30d": "30 วัน",
    "pt.monitor.chartTitle": "แนวโน้มระดับความปวดรายวัน (NPRS 0–10)",
    "pt.monitor.lockThreshold": "เกณฑ์หยุดพัก (ความปวด 7 คะแนนขึ้นไป)",
    "pt.monitor.zoneFreqTitle": "ตำแหน่งอาการที่ผู้ป่วยรายงานบ่อย",
    "pt.monitor.qualityFreqTitle": "ลักษณะอาการที่รายงานบ่อย",
    "pt.monitor.tableTitle": "บันทึกอาการและการฝึกประจำวัน",
    "pt.monitor.col.date": "วันที่",
    "pt.monitor.col.flags": "สัญญาณอันตราย / อาการบวมอุ่น",
    "pt.monitor.col.zones": "ตำแหน่งปวด",
    "pt.monitor.col.qualities": "ลักษณะอาการ",
    "pt.monitor.col.completed": "การฝึกประจำวัน",

    // ── PT App: Clinical Screening & Prescription Report (/audit) ───────────
    "pt.audit.title": "รายงานสรุปผลคัดกรองและการเลือกท่าบริหาร",
    "pt.audit.subtitle": "สรุปผลการคัดกรองความปลอดภัย เกณฑ์ทางคลินิกที่ใช้พิจารณา และท่าบริหารที่แนะนำ",
    "pt.audit.stage1Title": "1. การคัดกรองความปลอดภัยเบื้องต้น",
    "pt.audit.stage1Passed": "ผ่านเกณฑ์ความปลอดภัย (ไม่พบสัญญาณอันตรายหรืออาการทางระบบประสาท)",
    "pt.audit.stage1Triggered": "งดออกกำลังกายชั่วคราวตามเกณฑ์ความปลอดภัยทางคลินิก",
    "pt.audit.stage2Title": "2. เกณฑ์การพิจารณาทางคลินิกและท่าบริหารที่แนะนำ",
    "pt.audit.leafNode": "กลุ่มโปรแกรมแนะนำ",
    "pt.audit.tierCapTitle": "การปรับระดับความหนักตามเพดานความปลอดภัย",
    "pt.audit.tierCappedBanner": "จำกัดท่าฝึกไม่เกินระดับ {tier} และเลือกท่าที่ปลอดภัยในระดับที่เหมาะสมแทน",
    "pt.audit.uncappedBanner": "ท่าบริหารทั้งหมดอยู่ภายในระดับ {tier} ตามที่นักกายภาพบำบัดกำหนด",
    "pt.audit.defaultsUsed": "รายการตรวจร่างกายที่ใช้ค่าปลอดภัยเบื้องต้นแทนช่องที่เว้นว่าง",
    "pt.audit.simulatorTitle": "จำลองการปรับโปรแกรมตามอาการผู้ป่วย",
    "pt.audit.simulatorRun": "ดูผลประเมินจำลอง",
    "pt.audit.simulatorReset": "กลับไปใช้บันทึกล่าสุดของผู้ป่วย",

    // ── Shared Sync (Legacy key compatibility) ──────────────────────────────
    "pt.sync.title": "ซิงก์ข้อมูล",
    "pt.sync.subtitle": "จัดการการเชื่อมต่อข้อมูลผู้ป่วย",
    "pt.sync.copyLink": "คัดลอกลิงก์ผู้ป่วย",
    "pt.sync.linkCopied": "คัดลอกลิงก์แล้ว",
    "pt.sync.exportPatient": "ส่งออกข้อมูลผู้ป่วย",
    "pt.sync.exportAll": "สำรองข้อมูลทั้งหมด",
    "pt.sync.importTitle": "นำเข้าข้อมูล",
    "pt.sync.importPlaceholder": "วางข้อมูลที่นี่",
    "pt.sync.importButton": "นำเข้าข้อมูล",
    "pt.sync.resetSeed": "รีเซ็ตข้อมูลตัวอย่าง",
    "pt.sync.adapterNote": "เชื่อมต่อระบบจัดเก็บข้อมูลเรียบร้อยแล้ว",
    "pt.common.notRecorded": "ไม่ได้บันทึก",
    "pt.nav.exercises": "คลังท่าออกกำลังกาย",
    "pt.exercises.title": "คลังท่าออกกำลังกายข้อเข่า",
    "pt.exercises.subtitle": "แบ่งกลุ่มท่าแยกกล้ามเนื้อ (Isolated) และหลายข้อต่อ (Compound) พร้อมปักหมุดหรือยกเว้นเฉพาะรายบุคคล",
    "pt.exercises.filterAll": "ทั้งหมด",
    "pt.exercises.filterIsolated": "แยกกล้ามเนื้อ (Isolated)",
    "pt.exercises.filterCompound": "หลายข้อต่อ (Compound)",
    "pt.exercises.groupMovement": "จัดกลุ่มตามลักษณะการเคลื่อนไหว",
    "pt.exercises.groupTier": "จัดกลุ่มตามระดับความหนัก",
    "pt.exercises.pin": "ปักหมุดให้ผู้ป่วย",
    "pt.exercises.unpin": "ถอนหมุด",
    "pt.exercises.exclude": "งดท่านี้",
    "pt.exercises.restore": "ยกเลิกการงดท่า",
    "pt.vitals.title": "สัญญาณชีพ (คัดกรองอาการอันตราย)",
    "pt.vitals.bp": "ความดันโลหิต (mmHg)",
    "pt.vitals.bpSystolic": "ตัวบน (SBP)",
    "pt.vitals.bpDiastolic": "ตัวล่าง (DBP)",
    "pt.vitals.hr": "ชีพจร (ครั้ง/นาที)",
    "pt.vitals.temp": "อุณหภูมิร่างกาย (°C)",
    "pt.vitals.spo2": "ออกซิเจนปลายนิ้ว (%)",
    "pt.vitals.rr": "อัตราการหายใจ (ครั้ง/นาที)",
    "pt.vitals.status.not_measured": "ยังไม่ได้วัดสัญญาณชีพ",
    "pt.vitals.status.normal": "สัญญาณชีพปกติ",
    "pt.vitals.status.caution": "เฝ้าระวังสัญญาณชีพ (จำกัดท่าฝึกไม่เกินระดับ 2)",
    "pt.vitals.status.danger": "พบสัญญาณชีพอันตราย (งดออกกำลังกายชั่วคราวทันที)",
    "pt.mmt.quad": "ต้นขาด้านหน้า (Quadriceps)",
    "pt.mmt.hamstring": "ต้นขาด้านหลัง (Hamstrings)",
    "pt.mmt.hipAbd": "กางสะโพก (Hip Abductors)",
    "pt.mmt.hipExt": "เหยียดสะโพก (Hip Extensors)",
    "pt.mmt.calf": "น่องและข้อเท้า (Calf / Ankle)",
    "pt.structural.title": "โครงสร้างข้อเข่า ความยาวขา และประวัติผ่าตัด",
    "pt.structural.deformity.none": "ไม่มีความผิดรูปชัดเจน",
    "pt.structural.deformity.varus": "เข่าโก่งเข้าด้านใน (Varus)",
    "pt.structural.deformity.valgus": "เข่าฉิ่งออกด้านนอก (Valgus)",
    "pt.structural.deformity.flexion_contracture": "ข้อเข่ายึดงอเหยียดไม่สุด (Flexion Contracture)",
    "pt.structural.deformity.recurvatum": "ข้อเข่าแอ่นเกินปกติ (Genu Recurvatum)",
    "pt.structural.lld.none": "ความยาวขาสองข้างเท่ากัน",
    "pt.structural.lld.true_structural": "ความยาวขาสั้นยาวไม่เท่ากันจริง (True LLD)",
    "pt.structural.lld.apparent_functional": "ความยาวขาต่างกันจากการเอียงของเชิงกราน/กล้ามเนื้อ (Apparent LLD)",
    "pt.structural.lld.rightCm": "ข้างขวา (ซม.)",
    "pt.structural.lld.leftCm": "ข้างซ้าย (ซม.)",
    "pt.structural.lld.diffCm": "ผลต่าง (ซม.)",
    "pt.structural.lld.shorterSide": "ข้างที่สั้นกว่า",
    "pt.structural.surgical.none": "ไม่มีประวัติผ่าตัดข้อเข่า",
    "pt.structural.surgical.tka": "ผ่าตัดเปลี่ยนข้อเข่าเทียมทั้งข้อ (TKA)",
    "pt.structural.surgical.uka": "ผ่าตัดเปลี่ยนข้อเข่าเทียมบางส่วน (UKA)",
    "pt.structural.surgical.arthroscopy": "ผ่าตัดส่องกล้องข้อเข่า (Arthroscopy)",
    "pt.structural.surgical.hto": "ผ่าตัดจัดแนวกระดูกหน้าแข้ง (HTO)",
    "pt.structural.surgical.acl_ligament": "ผ่าตัดซ่อมเอ็นไขว้ข้อเข่า (ACL / Ligament)",
    "pt.structural.surgical.other": "ผ่าตัดข้อเข่าอื่น ๆ",
    "pt.structural.phase.acute_early": "ระยะหลังผ่าตัดช่วงแรก (Acute / Early Post-Op)",
    "pt.structural.phase.subacute": "ระยะฟื้นฟูช่วงกลาง (Subacute Post-Op)",
    "pt.structural.phase.chronic_healed": "ระยะฟื้นตัวสมบูรณ์ / เกิน 3 เดือน (Chronic / Healed)",
    "pt.structural.woundDvtFlag": "พบแผลผ่าตัดบวมแดงร้อน มีหนอง หรือน่องบวมปวดสงสัยลิ่มเลือดอุดตัน (งดฝึกทันที)",
    "pt.priority.title": "เป้าหมายหลักการฟื้นฟูและรูปแบบท่าฝึก",
    "pt.priority.pain_relief": "ลดปวดและลดการอักเสบ",
    "pt.priority.rom_mobility": "เพิ่มมุมการงอ-เหยียดข้อเข่า",
    "pt.priority.quad_strength": "เสริมกำลังต้นขาด้านหน้า",
    "pt.priority.hip_hamstring_strength": "เสริมกำลังสะโพกและต้นขาด้านหลัง",
    "pt.priority.functional_ckc": "ฝึกใช้งานจริงแบบลงน้ำหนัก (Functional CKC)",
    "pt.priority.balance_stability": "ฝึกการทรงตัวและความมั่นคงข้อเข่า",
    "pt.priority.movement.auto": "อัตโนมัติตามเกณฑ์คลินิก",
    "pt.priority.movement.isolated": "เน้นท่าแยกกล้ามเนื้อ (Isolated)",
    "pt.priority.movement.compound": "เน้นท่าหลายข้อต่อ (Compound)",
    "pt.absolute.title": "คำสั่งเฉพาะของนักกายภาพบำบัด (PT Absolute)",
    "pt.absolute.clinicalHold": "สั่งพักการออกกำลังกายชั่วคราวทั้งหมด (PT Clinical Hold)",
    "pt.absolute.restriction.none": "ไม่จำกัดรูปแบบเพิ่มเติมนอกจากเพดานระดับ",
    "pt.absolute.restriction.isolated_only": "อนุญาตเฉพาะท่าแยกกล้ามเนื้อ (Isolated Only)",
    "pt.absolute.restriction.non_weight_bearing": "งดท่าลงน้ำหนักทั้งหมด (Non-Weight-Bearing Only)",
    "pt.absolute.restriction.compound_only": "อนุญาตเฉพาะท่าหลายข้อต่อ (Compound Only)",
    "pt.absolute.usePinnedOnly": "ใช้เฉพาะท่าที่นักกายภาพฯ ปักหมุดเท่านั้น",
    "pt.absolute.dosage.reps": "จำนวนครั้ง",
    "pt.absolute.dosage.sets": "จำนวนเซต",
    "pt.absolute.dosage.hold": "ค้างท่า",
    "pt.absolute.dosage.freq": "ความถี่ต่อวัน",
    "pt.absolute.dosage.precaution": "ข้อควรระวังเฉพาะผู้ป่วย",
  },

  en: {
    // ── Shared & Accessibility ──────────────────────────────────────────────
    "app.client.title": "Daily Knee Care",
    "app.client.subtitle": "Safe Home Exercise Program for Knee OA",
    "app.pt.title": "PT Clinical Oversight",
    "app.pt.subtitle": "Knee OA Safety Screening & Exercise Oversight",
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
    "common.liveSyncActive": "Real-Time Sync Active",
    "common.switchPatient": "Switch Profile",
    "common.activeProfile": "Active Profile",
    "common.ageYears": "Age {age}",
    "common.conditionKneeOa": "Knee Osteoarthritis (Knee OA)",

    // ── Shared Statuses ─────────────────────────────────────────────────────
    "status.CLEARED": "Cleared for Home Exercises",
    "status.LOCK_HEP": "Exercises Paused (Red-Flag Alert)",
    "status.REFER_PT_REASSESS": "Refer for PT Reassessment",
    "status.PENDING_CHECKIN": "Awaiting Today's Check-In",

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
    "client.home.summary.painToday": "Today's Pain Level",
    "client.home.summary.notLogged": "Not logged yet today",
    "client.home.summary.exercisesProgress": "Completed {done} of {total} exercises",
    "client.home.summary.exercisesPaused": "Exercises paused for your safety today",
    "client.home.summary.ptCeiling": "PT-Recommended Intensity: Tier {tier}",
    "client.home.banner.imported": "Imported updated PT plan for {name}.",

    // ── Client App: 4-Step Daily Check-In Wizard ────────────────────────────
    "client.wizard.progress": "Step {step} of 4",
    "client.wizard.step1.title": "Important Safety Check Before Exercise",
    "client.wizard.step1.subtitle": "Please answer these 3 quick questions before starting your routine today.",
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
    "client.wizard.step3.painSelectedReadout": "Today's pain level: {score} / 10 ({level})",
    "client.wizard.step3.qualityLabel": "What does the knee discomfort feel like?",
    "client.wizard.step3.qualityHint": "Select all that apply (optional if you have no pain today).",
    "client.wizard.step3.noteLabel": "Optional Note for Your Physical Therapist",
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
      "Exercise in a clear, non-slip area near a sturdy chair or rail. Stop immediately if pain increases beyond your safe limit or swelling/warmth appears.",
    "client.hep.swellingNoticeTitle": "Safety Guidance Today: Joint Swelling or Warmth Noted",
    "client.hep.swellingNoticeBody":
      "Your plan has been safely kept at gentle Tier 1 unloaded exercises and your physical therapist has been notified. Stop immediately if swelling or pain worsens.",
    "client.hep.progressSummary": "Today's Progress: {done} of {total} exercises completed",
    "client.hep.allDoneBanner": "Great job! You completed all of today's exercises.",
    "client.hep.dosage.reps": "Reps",
    "client.hep.dosage.sets": "Sets",
    "client.hep.dosage.hold": "Hold / Pace",
    "client.hep.dosage.freq": "Frequency",
    "client.hep.stepsTitle": "Step-by-Step Instructions",
    "client.hep.precautionTitle": "Safety Guidance",
    "client.hep.markDone": "Done ✓",
    "client.hep.markedDone": "Completed ✓ (Tap to undo)",
    "client.hep.tierLabel": "Exercise Tier {tier}",

    // ── Client App: LOCK_HEP & REFER_PT_REASSESS Views ──────────────────────
    "client.lock.title": "Pause Exercises Today",
    "client.lock.subtitle": "For your safety, home exercises are paused today.",
    "client.lock.triggersLabel": "What triggered this safety pause:",
    "client.lock.actionTitle": "What to Do Next",
    "client.lock.actionBody":
      "Please rest your knee, avoid heavy weight-bearing, and contact your physical therapist or doctor for evaluation before resuming exercises.",
    "client.refer.title": "Check With Your Physical Therapist Before Exercising",
    "client.refer.subtitle": "Numbness or radiating pain may involve nerves outside typical knee osteoarthritis.",
    "client.refer.triggersLabel": "Symptoms reported today:",
    "client.refer.actionBody":
      "Please pause home exercises and let your physical therapist assess your symptoms before continuing.",
    "client.result.recheckButton": "Update Today's Check-In",

    // ── Client App: Daily History Screen ────────────────────────────────────
    "client.history.title": "Daily Symptom History",
    "client.history.subtitle": "Track your daily comfort and exercise consistency.",
    "client.history.trend7dTitle": "Last 7 Days Pain Overview",
    "client.history.exercisesDone": "{done}/{total} exercises done",
    "client.history.pausedDay": "Paused for safety",
    "client.history.noLogs": "No check-in history yet.",

    // ── PT App: Navigation & Context Header ─────────────────────────────────
    "pt.nav.dashboard": "Patient Overview",
    "pt.nav.assessment": "Clinical Assessment",
    "pt.nav.monitor": "Clinical Progress Report",
    "pt.nav.audit": "Prescription Report",
    "pt.nav.sync": "Sync & Handoff",
    "pt.header.patientId": "Chart Code",
    "pt.header.condition": "Condition",
    "pt.header.safetyCeiling": "Intensity Ceiling",
    "pt.header.latestStatus": "Clinical Status",
    "pt.header.lastCheckin": "Last Check-In",
    "pt.header.adherence7d": "7-Day Consistency",
    "pt.header.noCheckin": "No check-in yet",

    // ── PT App: Dashboard & Patient Caseload ────────────────────────────────
    "pt.dashboard.title": "Patient Caseload & Clinical Screening",
    "pt.dashboard.subtitle": "Monitor daily check-ins, safety screening alerts, adherence, and active intensity ceilings.",
    "pt.dashboard.kpi.total": "Total Active Patients",
    "pt.dashboard.kpi.lock": "Paused (Red-Flag Alert)",
    "pt.dashboard.kpi.refer": "PT Reassessment",
    "pt.dashboard.kpi.cleared": "Cleared for Exercise",
    "pt.dashboard.searchPlaceholder": "Type patient name or chart code...",
    "pt.dashboard.filter.all": "All Patients",
    "pt.dashboard.filter.alerts": "Alerts Only",
    "pt.dashboard.filter.cleared": "Cleared",
    "pt.dashboard.newPatient": "+ New Patient",
    "pt.dashboard.col.patient": "Patient",
    "pt.dashboard.col.status": "Clinical Status",
    "pt.dashboard.col.nprs": "Latest Pain",
    "pt.dashboard.col.lastCheckin": "Last Check-In",
    "pt.dashboard.col.adherence": "7-Day Consistency",
    "pt.dashboard.col.ceiling": "Intensity Ceiling",
    "pt.dashboard.col.actions": "Actions",
    "pt.dashboard.action.openChart": "Progress Report",
    "pt.dashboard.action.assess": "Assess",
    "pt.dashboard.modal.newTitle": "Register New Patient",
    "pt.dashboard.modal.nameTh": "Full Name (Thai)",
    "pt.dashboard.modal.nameEn": "Full Name (English)",
    "pt.dashboard.modal.age": "Age (years)",
    "pt.dashboard.modal.sex": "Sex",
    "pt.dashboard.modal.phone": "Phone",
    "pt.dashboard.modal.create": "Create Patient Chart",

    // ── PT App: Clinical Assessment & Knee Body Chart ───────────────────────
    "pt.assess.title": "PT Clinical Assessment & Intensity Ceiling",
    "pt.assess.subtitle": "Record anatomical findings, physical examination metrics, and safe exercise ceiling.",
    "pt.assess.colLeftTitle": "Anatomical Knee Chart & Symptom Record",
    "pt.assess.colRightTitle": "Physical Examination & Intensity Ceiling",
    "pt.assess.affectedSide": "Affected Side",
    "pt.assess.side.left": "Left",
    "pt.assess.side.right": "Right",
    "pt.assess.side.bilateral": "Bilateral",
    "pt.assess.findingsList": "Recorded Clinical Findings ({count})",
    "pt.assess.noFindings": "No zone findings yet — click a knee zone on the diagram to tag findings.",
    "pt.assess.symptomSummary": "Chief Complaint & Symptom Summary",
    "pt.assess.symptomSummaryPlaceholder": "Document onset, aggravating/easing factors, and key complaint...",
    "pt.assess.mmtQuad": "Quadriceps Strength (Quad MMT 0–5 with +/-)",
    "pt.assess.aromFlex": "Active Knee Flexion (AROM)",
    "pt.assess.promFlex": "Passive Knee Flexion (PROM)",
    "pt.assess.muscleTight": "Periarticular Muscle Tightness",
    "pt.assess.tight.none": "None",
    "pt.assess.tight.mild": "Mild",
    "pt.assess.tight.moderate": "Moderate",
    "pt.assess.tight.severe": "Severe",
    "pt.assess.funcStairs": "Pain During Stairs (0–10)",
    "pt.assess.conservativeDefaultBadge": "Not entered · Using {value}",
    "pt.assess.safetyCeilingTitle": "Recommended Exercise Intensity Ceiling",
    "pt.assess.safetyCeilingHint": "Only exercises within or below the clinician-selected intensity tier will be prescribed.",
    "pt.assess.extraTitle": "Additional Orthopedic Findings",
    "pt.assess.extraEffusion": "Effusion / Swelling",
    "pt.assess.extraCrepitus": "Crepitus",
    "pt.assess.extraGait": "Gait Observation",
    "pt.assess.extraSpecialTests": "Special Tests",
    "pt.assess.clinicalNotes": "Clinical Notes & Reassessment Goals",
    "pt.assess.saveButton": "Save Baseline & Update Exercise Ceiling",
    "pt.assess.savedToast": "Baseline saved and today's patient prescription updated.",

    // ── PT App: Clinical Progress Report (/monitor) ─────────────────────────
    "pt.monitor.title": "Clinical Progress & Symptom Report",
    "pt.monitor.subtitle": "Track daily pain intensity (NPRS) against safety thresholds and weekly symptom patterns.",
    "pt.monitor.range.7d": "7 Days",
    "pt.monitor.range.14d": "14 Days",
    "pt.monitor.range.30d": "30 Days",
    "pt.monitor.chartTitle": "Daily Pain Trajectory (NPRS 0–10)",
    "pt.monitor.lockThreshold": "Safety Hold Threshold (Pain ≥ 7/10)",
    "pt.monitor.zoneFreqTitle": "Reported Pain Zone Frequency",
    "pt.monitor.qualityFreqTitle": "Reported Symptom Quality Frequency",
    "pt.monitor.tableTitle": "Daily Symptom & Exercise Log",
    "pt.monitor.col.date": "Date",
    "pt.monitor.col.flags": "Safety Alerts / Joint Flare",
    "pt.monitor.col.zones": "Pain Zones",
    "pt.monitor.col.qualities": "Qualities",
    "pt.monitor.col.completed": "Exercises",

    // ── PT App: Clinical Screening & Prescription Report (/audit) ───────────
    "pt.audit.title": "Clinical Screening & Exercise Selection Report",
    "pt.audit.subtitle": "Review clinical safety screening results, key clinical factors, and prescribed exercises.",
    "pt.audit.stage1Title": "1. Clinical Safety Screening",
    "pt.audit.stage1Passed": "Passed (No Red Flags or Neurological Symptoms Reported)",
    "pt.audit.stage1Triggered": "Program Paused Under Clinical Safety Screening",
    "pt.audit.stage2Title": "2. Clinical Reasoning & Exercise Prescription",
    "pt.audit.leafNode": "Prescription Group",
    "pt.audit.tierCapTitle": "Intensity Ceiling Enforcement",
    "pt.audit.tierCappedBanner": "Restricted to Tier {tier} or below — higher-intensity drills replaced with safer alternatives.",
    "pt.audit.uncappedBanner": "All selected exercises are within the Tier {tier} clinical ceiling.",
    "pt.audit.defaultsUsed": "Unmeasured Exam Items Using Safe Preliminary Values",
    "pt.audit.simulatorTitle": "Clinical Scenario Simulator",
    "pt.audit.simulatorRun": "Preview Clinical Result",
    "pt.audit.simulatorReset": "Reset to Latest Patient Log",

    // ── Shared Sync (Legacy key compatibility) ──────────────────────────────
    "pt.sync.title": "Data Sync",
    "pt.sync.subtitle": "Manage patient data synchronization",
    "pt.sync.copyLink": "Copy Patient Link",
    "pt.sync.linkCopied": "Link copied",
    "pt.sync.exportPatient": "Export Patient Summary",
    "pt.sync.exportAll": "Backup All Data",
    "pt.sync.importTitle": "Import Data",
    "pt.sync.importPlaceholder": "Paste data here",
    "pt.sync.importButton": "Import",
    "pt.sync.resetSeed": "Reset Demo Data",
    "pt.sync.adapterNote": "Real-time clinical synchronization connected.",
    "pt.common.notRecorded": "Not recorded",
    "pt.nav.exercises": "Exercise Library",
    "pt.exercises.title": "Knee Exercise Library",
    "pt.exercises.subtitle": "Browse Isolated and Compound movements by tier or target muscle, and pin/exclude per patient.",
    "pt.exercises.filterAll": "All",
    "pt.exercises.filterIsolated": "Isolated",
    "pt.exercises.filterCompound": "Compound",
    "pt.exercises.groupMovement": "Group by Movement Type",
    "pt.exercises.groupTier": "Group by Tier",
    "pt.exercises.pin": "Pin for Patient",
    "pt.exercises.unpin": "Unpin",
    "pt.exercises.exclude": "Exclude",
    "pt.exercises.restore": "Restore",
    "pt.vitals.title": "Vital Signs (Danger Screening)",
    "pt.vitals.bp": "Blood Pressure (mmHg)",
    "pt.vitals.bpSystolic": "Systolic (SBP)",
    "pt.vitals.bpDiastolic": "Diastolic (DBP)",
    "pt.vitals.hr": "Heart Rate (bpm)",
    "pt.vitals.temp": "Temperature (°C)",
    "pt.vitals.spo2": "SpO₂ (%)",
    "pt.vitals.rr": "Resp. Rate (/min)",
    "pt.vitals.status.not_measured": "Not recorded",
    "pt.vitals.status.normal": "Vital signs within normal range",
    "pt.vitals.status.caution": "Vital sign caution (capped at Tier 2)",
    "pt.vitals.status.danger": "Vital sign danger flag (Immediate HEP hold)",
    "pt.mmt.quad": "Quadriceps",
    "pt.mmt.hamstring": "Hamstrings",
    "pt.mmt.hipAbd": "Hip Abductors",
    "pt.mmt.hipExt": "Hip Extensors",
    "pt.mmt.calf": "Calf / Ankle",
    "pt.structural.title": "Alignment, Leg Length & Surgical History",
    "pt.structural.deformity.none": "No visible deformity",
    "pt.structural.deformity.varus": "Genu Varum (Bow-leg)",
    "pt.structural.deformity.valgus": "Genu Valgum (Knock-knee)",
    "pt.structural.deformity.flexion_contracture": "Knee Flexion Contracture",
    "pt.structural.deformity.recurvatum": "Genu Recurvatum (Hyperextension)",
    "pt.structural.lld.none": "Equal leg length",
    "pt.structural.lld.true_structural": "True Structural LLD",
    "pt.structural.lld.apparent_functional": "Apparent / Functional LLD",
    "pt.structural.lld.rightCm": "Right Leg (cm)",
    "pt.structural.lld.leftCm": "Left Leg (cm)",
    "pt.structural.lld.diffCm": "Difference (cm)",
    "pt.structural.lld.shorterSide": "Shorter Side",
    "pt.structural.surgical.none": "No knee surgical history",
    "pt.structural.surgical.tka": "Total Knee Arthroplasty (TKA)",
    "pt.structural.surgical.uka": "Unicompartmental Knee Arthroplasty (UKA)",
    "pt.structural.surgical.arthroscopy": "Knee Arthroscopy",
    "pt.structural.surgical.hto": "High Tibial Osteotomy (HTO)",
    "pt.structural.surgical.acl_ligament": "ACL / Ligament Reconstruction",
    "pt.structural.surgical.other": "Other Knee Surgery",
    "pt.structural.phase.acute_early": "Acute / Early Post-Op Phase",
    "pt.structural.phase.subacute": "Subacute Post-Op Phase",
    "pt.structural.phase.chronic_healed": "Chronic / Healed (> 3 months)",
    "pt.structural.woundDvtFlag": "Wound infection, warmth/pus, or DVT suspicion (Immediate HEP lock)",
    "pt.priority.title": "Rehabilitation Priority & Movement Preference",
    "pt.priority.pain_relief": "Pain Relief & Anti-Inflammation",
    "pt.priority.rom_mobility": "ROM & Joint Mobility",
    "pt.priority.quad_strength": "Quadriceps Strengthening",
    "pt.priority.hip_hamstring_strength": "Hip & Hamstring Strengthening",
    "pt.priority.functional_ckc": "Functional CKC Loading",
    "pt.priority.balance_stability": "Balance & Joint Stability",
    "pt.priority.movement.auto": "Auto (Clinical Tree)",
    "pt.priority.movement.isolated": "Prefer Isolated",
    "pt.priority.movement.compound": "Prefer Compound",
    "pt.absolute.title": "PT Absolute Orders",
    "pt.absolute.clinicalHold": "Place Patient on Immediate Clinical Hold",
    "pt.absolute.restriction.none": "No additional movement restriction",
    "pt.absolute.restriction.isolated_only": "Isolated Movements Only",
    "pt.absolute.restriction.non_weight_bearing": "Non-Weight-Bearing Only",
    "pt.absolute.restriction.compound_only": "Compound Movements Only",
    "pt.absolute.usePinnedOnly": "Use PT-Pinned Exercises Only",
    "pt.absolute.dosage.reps": "Reps",
    "pt.absolute.dosage.sets": "Sets",
    "pt.absolute.dosage.hold": "Hold",
    "pt.absolute.dosage.freq": "Frequency",
    "pt.absolute.dosage.precaution": "Patient-Specific Precaution",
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
