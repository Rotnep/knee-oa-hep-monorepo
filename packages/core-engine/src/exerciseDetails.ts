import type { ExerciseDetail } from "./schemas";

export const EXERCISE_DETAILS: Record<string, ExerciseDetail> = {
  ex_knee_iso_quad: {
    precaution_th:
      "หลีกเลี่ยงการกดเข่าแอ่นไปด้านหลังแรงเกินไป หากมีอาการตึงหรือเจ็บข้อเข่าด้านหลัง",
    steps_th: [
      "นอนหงายเหยียดขาตรง หรือวางผ้าขนหนูม้วนเล็กๆ รองใต้ข้อพับเข่า",
      "ค่อยๆ เกร็งกล้ามเนื้อต้นขาด้านหน้า กดหลังเข่าลงเบาๆ จนรู้สึกตึงที่หน้าขา",
      "เกร็งค้างไว้ 5–10 วินาที โดยไม่กลั้นหายใจ แล้วค่อยๆ คลาย",
      "ทำซ้ำ 10 ครั้ง นับเป็น 1 เซต ทำวันละ 2 เซต",
    ],
    steps_en: [
      "Lie on your back with your leg straight, or place a small rolled towel under your knee.",
      "Gently tighten the front thigh muscle by pressing the back of your knee down lightly.",
      "Hold the contraction for 5–10 seconds while breathing normally, then relax slowly.",
      "Repeat 10 times per set for 2 sets each day.",
    ],
    dosage_badges: {
      reps_th: "10 ครั้ง",
      reps_en: "10 reps",
      sets_th: "2 เซต",
      sets_en: "2 sets",
      hold_th: "ค้าง 5–10 วินาที",
      hold_en: "Hold 5–10 sec",
      freq_th: "2 เซต/วัน",
      freq_en: "2 sets/day",
    },
  },
  ex_knee_heel_slide: {
    precaution_th:
      "ห้ามฝืนงอเข่าจนสุดหากรู้สึกตึงแน่นหรือมีน้ำบวมในข้อ ให้ทำเฉพาะช่วงที่ไม่เจ็บ",
    steps_th: [
      "นอนหงายเหยียดขาบนเตียงหรือเสื่อที่เรียบและมั่นคง",
      "ค่อยๆ ลากส้นเท้าเลื่อนเข้าหาสะโพกเพื่อให้งอเข่าอย่างช้าๆ เท่าที่ไม่รู้สึกเจ็บ",
      "หยุดเมื่อรู้สึกตึงพอดี แล้วค่อยๆ เลื่อนส้นเท้ากลับไปท่าเหยียดตรง",
      "ทำซ้ำช้าๆ 10–15 ครั้ง นับเป็น 1 เซต ทำวันละ 2 เซต",
    ],
    steps_en: [
      "Lie flat on your back on a firm bed or exercise mat with legs straight.",
      "Slowly slide your heel along the surface toward your buttocks within a pain-free range.",
      "Pause briefly when you feel a gentle stretch, then smoothly slide your heel back out.",
      "Perform 10–15 slow repetitions per set, 2 sets per day.",
    ],
    dosage_badges: {
      reps_th: "10–15 ครั้ง",
      reps_en: "10–15 reps",
      sets_th: "2 เซต",
      sets_en: "2 sets",
      hold_th: "ลากช้าๆ ไม่เจ็บ",
      hold_en: "Pain-free arc",
      freq_th: "2 เซต/วัน",
      freq_en: "2 sets/day",
    },
  },
  ex_knee_seated_dangle: {
    precaution_th:
      "แกว่งขาช่วงสั้นๆ อย่างผ่อนคลาย ห้ามเตะหรือเหวี่ยงขาแรงๆ",
    steps_th: [
      "นั่งบนเก้าอี้หรือขอบเตียงที่มั่นคง ให้ปลายเท้าลอยพ้นพื้นเล็กน้อย",
      "ปล่อยกล้ามเนื้อขาให้ผ่อนคลาย ไม่เกร็ง",
      "ค่อยๆ แกว่งขาท่อนล่างไปมาเบาๆ เป็นช่วงสั้นๆ ต่อเนื่อง 1–2 นาที",
      "พักเมื่อครบเวลา ทำวันละ 2–3 รอบ เพื่อลดแรงกดและช่วยให้ข้อเข่าคลายตัว",
    ],
    steps_en: [
      "Sit securely on a sturdy chair or bed edge with your feet slightly off the floor.",
      "Let your lower leg relax completely without tensing the thigh.",
      "Gently swing your lower leg back and forth in a small, comfortable arc for 1–2 minutes.",
      "Rest and repeat 2–3 times per day to gently unload the joint.",
    ],
    dosage_badges: {
      reps_th: "แกว่ง 1–2 นาที",
      reps_en: "1–2 min swing",
      sets_th: "2–3 รอบ",
      sets_en: "2–3 times",
      hold_th: "ปล่อยสบายๆ",
      hold_en: "Relaxed arc",
      freq_th: "2–3 ครั้ง/วัน",
      freq_en: "2–3 times/day",
    },
  },
  ex_hip_iso_abd: {
    precaution_th:
      "รักษาหลังส่วนล่างให้แนบพื้นเป็นธรรมชาติ อย่าแอ่นหลังขณะเกร็ง",
    steps_th: [
      "นอนหงายชันเข่าทั้งสองข้างขึ้น ใช้ผ้าพันหรือยางยืดคล้องรอบเข่าทั้งสองข้าง",
      "รักษาหลังส่วนล่างให้ราบเป็นธรรมชาติ ไม่แอ่นหลัง",
      "ออกแรงดันเข่าทั้งสองข้างแยกออกจากกันต้านแรงผ้าหรือยางยืด โดยเข่าขยับเล็กน้อย",
      "เกร็งค้าง 6–8 วินาที แล้วค่อยๆ ผ่อนแรง ทำ 10 ครั้ง วันละ 2 เซต",
    ],
    steps_en: [
      "Lie on your back with knees bent and a towel or band looped snugly around both knees.",
      "Keep your lower back relaxed and neutral without arching off the surface.",
      "Gently press both knees outward against the towel or band resistance.",
      "Hold for 6–8 seconds, relax slowly, and repeat 10 times for 2 sets per day.",
    ],
    dosage_badges: {
      reps_th: "10 ครั้ง",
      reps_en: "10 reps",
      sets_th: "2 เซต",
      sets_en: "2 sets",
      hold_th: "ค้าง 6–8 วินาที",
      hold_en: "Hold 6–8 sec",
      freq_th: "2 เซต/วัน",
      freq_en: "2 sets/day",
    },
  },
  ex_knee_slr: {
    precaution_th:
      "ต้องเกร็งเข่าให้เหยียดตรงก่อนยกเสมอ หากเข่างอหรือตกขณะยกให้กลับไปฝึกท่าเกร็งหน้าขาแทน",
    steps_th: [
      "นอนหงาย ชันเข่าข้างที่ไม่เจ็บขึ้น ส่วนขาข้างที่ฝึกให้เหยียดตรง",
      "เกร็งกล้ามเนื้อหน้าขาให้เข่าเหยียดตรงมั่นคงก่อนเริ่มยก",
      "ค่อยๆ ยกขาที่เหยียดตรงขึ้นช้าๆ สูงประมาณ 45 องศา (ระดับเดียวกับเข่าอีกข้าง)",
      "ค่อยๆ วางขาลงช้าๆ ทำ 10 ครั้งต่อเซต วันละ 2–3 เซต",
    ],
    steps_en: [
      "Lie on your back with one knee bent (foot flat) and the exercise leg straight.",
      "Tighten your front thigh muscle first to lock the knee completely straight.",
      "Slowly lift the straight leg up to about 45 degrees (level with the opposite bent knee).",
      "Lower the leg with control; complete 10 reps for 2–3 sets.",
    ],
    dosage_badges: {
      reps_th: "10 ครั้ง",
      reps_en: "10 reps",
      sets_th: "2–3 เซต",
      sets_en: "2–3 sets",
      hold_th: "ยกช้าๆ ถึง 45°",
      hold_en: "Lift slowly 45°",
      freq_th: "2–3 เซต/วัน",
      freq_en: "2–3 sets/day",
    },
  },
  ex_knee_saq: {
    precaution_th:
      "หากมีอาการปวดแปล๊บที่ลูกสะบ้าหรือหน้าเข่าช่วงเหยียดสุด (30–0 องศา) ให้เปลี่ยนไปใช้ท่ายกขาตรงหรือเกร็งหน้าขาแทน",
    steps_th: [
      "นอนหงาย วางหมอนหรือผ้าขนหนูม้วนหนาใต้ข้อเข่าให้เข่างอประมาณ 30 องศา",
      "ค่อยๆ ยกปลายเท้าและหน้าแข้งขึ้นจนเข่าเหยียดตรง",
      "เกร็งค้างไว้ด้านบน 2 วินาที แล้วค่อยๆ วางส้นเท้าลงอย่างนุ่มนวล",
      "ทำ 10–12 ครั้งต่อเซต วันละ 2–3 เซต",
    ],
    steps_en: [
      "Lie on your back with a rolled pillow or bolster under your knee (about 30° bend).",
      "Slowly lift your heel and lower leg until the knee is fully straight.",
      "Pause and squeeze the thigh for 2 seconds at the top, then lower slowly.",
      "Complete 10–12 reps for 2–3 sets.",
    ],
    dosage_badges: {
      reps_th: "10–12 ครั้ง",
      reps_en: "10–12 reps",
      sets_th: "2–3 เซต",
      sets_en: "2–3 sets",
      hold_th: "ค้าง 2 วินาที",
      hold_en: "Pause 2 sec",
      freq_th: "2–3 เซต/วัน",
      freq_en: "2–3 sets/day",
    },
  },
  ex_hip_clamshell: {
    precaution_th:
      "ระวังอย่าให้สะโพกและลำตัวหงายไปด้านหลัง และวางหมอนคั่นระหว่างเข่าได้หากนอนตะแคงแล้วไม่สบายเข่า",
    steps_th: [
      "นอนตะแคงทับข้างที่สบาย งอสะโพกและเข่าเล็กน้อย ให้ส้นเท้าทั้งสองข้างชิดกัน",
      "วางมืออีกข้างไว้ที่สะโพกเพื่อให้แน่ใจว่าลำตัวไม่หงายไปด้านหลัง",
      "ค่อยๆ เปิดเข่าด้านบนขึ้นคล้ายเปลือกหอยโดยที่ปลายเท้ายังแตะกันอยู่",
      "ค่อยๆ หุบเข่าลงช้าๆ ทำ 12–15 ครั้งต่อข้าง วันละ 2–3 เซต",
    ],
    steps_en: [
      "Lie on your side with knees slightly bent and heels stacked together.",
      "Keep your hips steady and stacked vertically so your pelvis does not roll backward.",
      "Slowly lift the top knee open like a clamshell while keeping your feet touching.",
      "Lower smoothly and repeat 12–15 reps per side for 2–3 sets.",
    ],
    dosage_badges: {
      reps_th: "12–15 ครั้ง/ข้าง",
      reps_en: "12–15 reps/side",
      sets_th: "2–3 เซต",
      sets_en: "2–3 sets",
      hold_th: "ควบคุมจังหวะ",
      hold_en: "Controlled tempo",
      freq_th: "2–3 เซต/วัน",
      freq_en: "2–3 sets/day",
    },
  },
  ex_hip_glute_bridge: {
    precaution_th:
      "วางส้นเท้าในระยะที่สบาย ไม่ต้องงอเข่าลึกเกิน 90 องศา เพื่อลดอาการขัดหรือเสียวในข้อเข่า",
    steps_th: [
      "นอนหงาย ชันเข่าทั้งสองข้างในระยะที่สบาย วางเท้ากว้างระดับสะโพก",
      "กดส้นเท้าลงพื้นเบาๆ แล้วยกสะโพกขึ้นจนลำตัวและต้นขาตรงเป็นแนวเดียวกัน",
      "เกร็งก้นค้างไว้ด้านบน 3 วินาที โดยไม่แอ่นหลัง",
      "ค่อยๆ วางสะโพกลงช้าๆ ทำ 10–12 ครั้งต่อเซต วันละ 2–3 เซต",
    ],
    steps_en: [
      "Lie on your back with knees comfortably bent and feet flat, hip-width apart.",
      "Press gently through your heels to lift your hips until thighs and torso align.",
      "Squeeze your glutes and hold at the top for 3 seconds without arching your low back.",
      "Lower hips slowly and repeat 10–12 reps for 2–3 sets.",
    ],
    dosage_badges: {
      reps_th: "10–12 ครั้ง",
      reps_en: "10–12 reps",
      sets_th: "2–3 เซต",
      sets_en: "2–3 sets",
      hold_th: "ค้าง 3 วินาที",
      hold_en: "Hold 3 sec",
      freq_th: "2–3 เซต/วัน",
      freq_en: "2–3 sets/day",
    },
  },
  ex_ckc_sit_to_stand: {
    precaution_th:
      "หากรู้สึกปวดเข่ามากขึ้นขณะลุกนั่ง ให้ใช้เบาะรองเก้าอี้ให้สูงขึ้น และจัดแนวเข่าให้ตรงกับปลายนิ้วเท้าเสมอ",
    steps_th: [
      "นั่งบนเก้าอี้ที่มั่นคงและไม่ลื่น วางเท้าทั้งสองข้างราบกับพื้นกว้างเท่าช่วงสะโพก",
      "โน้มตัวไปด้านหน้าเล็กน้อย จัดแนวเข่าให้ตรงกับปลายเท้า แล้วดันตัวลุกขึ้นยืน",
      "ค่อยๆ ย่อตัวนั่งลงอย่างช้าๆ นับ 1–2–3 วินาที จนก้นแตะเก้าอี้เบาๆ",
      "ทำ 8–10 ครั้งต่อเซต วันละ 2–3 เซต โดยมีโต๊ะหรือราวจับใกล้ตัว",
    ],
    steps_en: [
      "Sit near the front of a sturdy, non-slip chair with feet flat and hip-width apart.",
      "Lean slightly forward, keep knees aligned over your second toes, and stand up smoothly.",
      "Control the descent back down over a slow 3-second count until seated lightly.",
      "Perform 8–10 reps for 2–3 sets near a sturdy support.",
    ],
    dosage_badges: {
      reps_th: "8–10 ครั้ง",
      reps_en: "8–10 reps",
      sets_th: "2–3 เซต",
      sets_en: "2–3 sets",
      hold_th: "นั่งลงช้าๆ 3 วินาที",
      hold_en: "3-sec slow descent",
      freq_th: "2–3 เซต/วัน",
      freq_en: "2–3 sets/day",
    },
  },
  ex_ckc_wall_mini_squat: {
    precaution_th:
      "ไม่ย่อเข่าลึกเกิน 45 องศา และวางเท้าห่างกำแพงเล็กน้อยเพื่อลดแรงกดที่ลูกสะบ้า",
    steps_th: [
      "ยืนหันหลังพิงกำแพงที่เรียบ ก้าวเท้ามาด้านหน้าห่างกำแพงประมาณ 1 ฝ่าเท้า",
      "ค่อยๆ ไถลหลังลงตามกำแพงจนเข่างอเพียงตื้นๆ (ประมาณ 30–45 องศา ไม่เกินนี้)",
      "อาจค้างไว้ 5 วินาทีหากไม่ปวด แล้วค่อยๆ ดันส้นเท้ายืดตัวกลับขึ้น",
      "ทำซ้ำ 10 ครั้งต่อเซต วันละ 2–3 เซต",
    ],
    steps_en: [
      "Stand with your back flat against a smooth wall and feet about one foot forward.",
      "Slowly slide down the wall into a shallow bend (30° to at most 45°), keeping knees over toes.",
      "Optionally hold for 5 seconds at 30°, then press through your heels to stand back up.",
      "Repeat 10 reps for 2–3 sets.",
    ],
    dosage_badges: {
      reps_th: "10 ครั้ง",
      reps_en: "10 reps",
      sets_th: "2–3 เซต",
      sets_en: "2–3 sets",
      hold_th: "ค้าง 5 วินาที (เลือกทำ)",
      hold_en: "Opt. 5s hold at 30°",
      freq_th: "2–3 เซต/วัน",
      freq_en: "2–3 sets/day",
    },
  },
  ex_ckc_step_up_low: {
    precaution_th:
      "หากตอนก้าวลงมีอาการปวดแปล๊บที่หน้าเข่า ให้เปลี่ยนไปฝึกท่าพิงกำแพงย่อเข่าตื้นหรือลุกนั่งเก้าอี้แทน",
    steps_th: [
      "วางแท่นเตี้ยที่มั่นคงสูง 10–15 ซม. ใกล้ราวจับหรือเคาน์เตอร์ที่แข็งแรง",
      "มือจับราวประคองตัว วางเท้าข้างที่ฝึกบนแท่นให้เต็มฝ่าเท้า แล้วค่อยๆ ก้าวขึ้น",
      "ค่อยๆ ก้าวลงอย่างนุ่มนวลและควบคุมจังหวะ ไม่กระแทกส้นเท้า",
      "ทำ 8–10 ครั้งต่อข้าง วันละ 2 เซต",
    ],
    steps_en: [
      "Place a stable 10–15 cm step platform beside a sturdy handrail or counter.",
      "Hold the rail for balance, place your full foot on the step, and step up smoothly.",
      "Lower yourself back down with slow control without dropping heavily onto the heel.",
      "Complete 8–10 reps per leg for 2 sets.",
    ],
    dosage_badges: {
      reps_th: "8–10 ครั้ง/ข้าง",
      reps_en: "8–10 reps/leg",
      sets_th: "2 เซต",
      sets_en: "2 sets",
      hold_th: "จับราวมั่นคง",
      hold_en: "Hold rail",
      freq_th: "2 เซต/วัน",
      freq_en: "2 sets/day",
    },
  },
  ex_balance_tandem_stand: {
    precaution_th:
      "ต้องยืนข้างเคาน์เตอร์หรือเก้าอี้ที่มั่นคงเสมอ และงอเข่าเล็กน้อยไม่ล็อกเข่าตึง",
    steps_th: [
      "ยืนข้างเคาน์เตอร์ครัวหรือพนักเก้าอี้ที่แข็งแรง ใช้มือแตะประคองเบาๆ",
      "วางเท้าข้างหนึ่งต่อหน้าเท้าอีกข้างเป็นแนวตรง (ส้นเท้าหน้าใกล้ปลายเท้าหลัง)",
      "งอเข่าเล็กน้อยพอสบาย มองตรงไปข้างหน้าและทรงตัวนิ่ง 20–30 วินาที",
      "สลับขาหน้า-หลัง ทำข้างละ 3 รอบ",
    ],
    steps_en: [
      "Stand next to a sturdy counter or heavy chair with your hand resting lightly for safety.",
      "Place one foot directly in front of the other in a heel-to-toe tandem stance.",
      "Keep a slight soft bend in your knees, look forward, and balance for 20–30 seconds.",
      "Switch which foot is in front and repeat 3 reps per side.",
    ],
    dosage_badges: {
      reps_th: "3 รอบ/ข้าง",
      reps_en: "3 reps/side",
      sets_th: "1–2 เซต",
      sets_en: "1–2 sets",
      hold_th: "ค้าง 20–30 วินาที",
      hold_en: "Hold 20–30 sec",
      freq_th: "1–2 ครั้ง/วัน",
      freq_en: "1–2 times/day",
    },
  },
  ex_ckc_split_squat_assisted: {
    precaution_th:
      "รักษาหน้าแข้งขาหน้าให้ตั้งตรง ไม่ให้เข่าเลยปลายเท้ามากเกินไป เพื่อลดแรงกดที่ลูกสะบ้า",
    steps_th: [
      "ยืนก้าวเท้าข้างหนึ่งไปข้างหน้าและอีกข้างไปข้างหลัง พร้อมใช้มือจับพนักเก้าอี้มั่นคง",
      "ค่อยๆ ย่อตัวลงตรงๆ เพียงตื้นๆ ให้หน้าแข้งขาหน้าตั้งฉากกับพื้น",
      "ระวังไม่ให้เข่าหน้าพับเข้าด้านใน จากนั้นออกแรงขาหน้าดันตัวกลับขึ้นยืน",
      "ทำ 8–10 ครั้งต่อข้าง วันละ 2–3 เซต",
    ],
    steps_en: [
      "Stand in a staggered split stance with one hand resting on a sturdy chair back for support.",
      "Lower straight down into a shallow lunge, keeping the front shin vertical.",
      "Keep the front knee aligned straight ahead, then press up through the front foot.",
      "Complete 8–10 reps per side for 2–3 sets.",
    ],
    dosage_badges: {
      reps_th: "8–10 ครั้ง/ข้าง",
      reps_en: "8–10 reps/side",
      sets_th: "2–3 เซต",
      sets_en: "2–3 sets",
      hold_th: "ย่อช้าๆ ควบคุม",
      hold_en: "Controlled lunge",
      freq_th: "2–3 เซต/วัน",
      freq_en: "2–3 sets/day",
    },
  },
  ex_hip_monster_walk: {
    precaution_th:
      "งอเข่าเล็กน้อย (ประมาณ 20 องศา) และระวังอย่าให้เข่าบิดหุบเข้าด้านในขณะก้าวเดิน",
    steps_th: [
      "คล้องยางยืดรอบต้นขาเหนือเข่าหรือข้อเท้า ยืนแยกเท้ากว้างเท่าสะโพก",
      "ย่อเข่าเล็กน้อยประมาณ 20 องศา และให้เข่าชี้ตรงไปข้างหน้าไม่หุบเข้าด้านใน",
      "ก้าวขาออกไปด้านข้างอย่างช้าๆ 10 ก้าว โดยรักษายางยืดให้ตึงอยู่เสมอ",
      "ก้าวกลับอีกทิศทาง 10 ก้าว นับเป็น 1 เซต ทำ 2–3 เซตในพื้นที่โล่งไม่ลื่น",
    ],
    steps_en: [
      "Place a resistance mini-band around your lower thighs or ankles and stand hip-width apart.",
      "Softly bend both knees (~20°) while keeping knees aligned over toes without caving inward.",
      "Take 10 controlled sideways steps to the left, keeping constant light tension on the band.",
      "Take 10 steps back to the right to complete 1 set; perform 2–3 sets on a clear non-slip floor.",
    ],
    dosage_badges: {
      reps_th: "ซ้าย 10 + ขวา 10 ก้าว",
      reps_en: "10L + 10R steps",
      sets_th: "2–3 เซต",
      sets_en: "2–3 sets",
      hold_th: "งอเข่า ~20°",
      hold_en: "~20° knee bend",
      freq_th: "2–3 เซต/วัน",
      freq_en: "2–3 sets/day",
    },
  },
  ex_knee_iso_hamstring: {
    precaution_th:
      "หยุดทำทันทีหากรู้สึกเป็นตะคริวที่น่องหรือต้นขาด้านหลัง หรือเจ็บเสียวบริเวณเอ็นหลังข้อเข่า",
    steps_th: [
      "นอนหงาย ชันเข่าข้างที่ฝึกขึ้นเล็กน้อย (งอเข่าประมาณ 30 องศา) วางส้นเท้าแตะพื้น",
      "กระดกปลายเท้าขึ้นเล็กน้อย แล้วออกแรงกดส้นเท้าลงพื้นและดึงส้นเท้าเข้าหาตัวเบาๆ โดยไม่ขยับข้อเข่า",
      "เกร็งค้างไว้ 5–8 วินาทีจนรู้สึกตึงที่กล้ามเนื้อต้นขาด้านหลัง แล้วค่อยๆ คลายแรง",
      "ทำซ้ำ 10 ครั้งต่อเซต วันละ 2 เซต",
    ],
    steps_en: [
      "Lie on your back with the exercise knee slightly bent (~30°) and heel resting on the mat.",
      "Lightly point toes upward, then press the heel gently downward/backward as if sliding it without moving the joint.",
      "Hold the contraction at the back of your thigh for 5–8 seconds while breathing normally, then relax.",
      "Repeat 10 reps per set for 2 sets each day.",
    ],
    dosage_badges: {
      reps_th: "10 ครั้ง",
      reps_en: "10 reps",
      sets_th: "2 เซต",
      sets_en: "2 sets",
      hold_th: "ค้าง 5–8 วินาที",
      hold_en: "Hold 5–8 sec",
      freq_th: "2 เซต/วัน",
      freq_en: "2 sets/day",
    },
  },
  ex_stretch_hamstring_calf: {
    precaution_th:
      "รักษาแผ่นหลังให้ตรงตลอดเวลา พับตัวจากข้อสะโพกเบาๆ ไม่ก้มหลังงอหรือกระชากข้อเข่า",
    steps_th: [
      "นั่งบริเวณขอบเก้าอี้ที่มั่นคง เหยียดขาข้างหนึ่งไปด้านหน้า วางส้นเท้าบนพื้นและกระดกปลายเท้าขึ้น",
      "วางมือทั้งสองข้างบนต้นขาอีกข้างที่งอตั้งฉากกับพื้น",
      "ยืดหลังให้ตรงแล้วค่อยๆ โน้มตัวไปด้านหน้าเล็กน้อยจนรู้สึกตึงสบายที่ต้นขาด้านหลังและน่อง",
      "ค้างไว้ 20–30 วินาที หายใจเข้าออกสม่ำเสมอ ทำข้างละ 3 รอบ วันละ 2 เซต",
    ],
    steps_en: [
      "Sit near the front edge of a sturdy chair, extend one leg straight with heel on the floor and toes pointing up.",
      "Rest both hands lightly on the opposite bent thigh for stable support.",
      "Keeping your back straight, hinge forward slightly at your hips until you feel a gentle stretch behind thigh and calf.",
      "Hold for 20–30 seconds while breathing comfortably; perform 3 reps per side, 2 sets/day.",
    ],
    dosage_badges: {
      reps_th: "3 รอบ/ข้าง",
      reps_en: "3 reps/side",
      sets_th: "2 เซต",
      sets_en: "2 sets",
      hold_th: "ค้าง 20–30 วินาที",
      hold_en: "Hold 20–30 sec",
      freq_th: "2 เซต/วัน",
      freq_en: "2 sets/day",
    },
  },
  ex_knee_standing_hamstring_curl: {
    precaution_th:
      "ใช้มือจับพนักเก้าอี้หรือเคาน์เตอร์ให้มั่นคง ไม่งอเข่าเกิน 90 องศา และไม่แอ่นหลังขณะพับขา",
    steps_th: [
      "ยืนตัวตรงหลังพนักเก้าอี้หรือข้างเคาน์เตอร์ ใช้มือจับประคองให้มั่นคง",
      "แนบต้นขาข้างที่ฝึกให้อยู่แนวเดียวกับขาอีกข้างโดยไม่ยื่นเข่าไปด้านหน้า",
      "ค่อยๆ พับเข่างอส้นเท้าขึ้นไปด้านหลังช้าๆ จนหน้าแข้งขนานพื้น (ไม่เกิน 90 องศา)",
      "ค่อยๆ วางเท้าลงช้าๆ ทำ 10–12 ครั้งต่อข้าง วันละ 2–3 เซต",
    ],
    steps_en: [
      "Stand upright behind a sturdy chair or counter with both hands resting lightly for balance.",
      "Keep both thighs aligned side-by-side without letting the exercise knee drift forward.",
      "Slowly bend your knee to lift your heel toward your buttock up to at most 90 degrees.",
      "Lower your foot smoothly back to the floor; complete 10–12 reps per leg for 2–3 sets.",
    ],
    dosage_badges: {
      reps_th: "10–12 ครั้ง/ข้าง",
      reps_en: "10–12 reps/leg",
      sets_th: "2–3 เซต",
      sets_en: "2–3 sets",
      hold_th: "งอช้าๆ ≤90°",
      hold_en: "Slow bend ≤90°",
      freq_th: "2–3 เซต/วัน",
      freq_en: "2–3 sets/day",
    },
  },
  ex_hip_sidelying_abd: {
    precaution_th:
      "ปลายเท้าชี้ตรงไปด้านหน้า ไม่หมุนปลายเท้าขึ้นเพดานและไม่ปล่อยให้สะโพกหงายไปด้านหลัง",
    steps_th: [
      "นอนตะแคงทับข้างที่สบาย งอเข่าขาล่างเล็กน้อยเพื่อช่วยทรงตัว และเหยียดขาบนตรง",
      "วางมืออีกข้างแตะพื้นด้านหน้าอกเพื่อกันลำตัวโคลงเคลง",
      "เกร็งเข่าขาบนให้เหยียดตรง ให้ปลายเท้าชี้ไปข้างหน้า แล้วค่อยๆ ยกขาขึ้นด้านข้างประมาณ 30–40 องศา",
      "ค่อยๆ ลดขาลงช้าๆ ทำ 10–12 ครั้งต่อข้าง วันละ 2–3 เซต",
    ],
    steps_en: [
      "Lie on your side with the bottom knee slightly bent for balance and top leg fully straight.",
      "Place your top hand lightly on the mat in front of your chest to keep hips stacked vertically.",
      "Keep toes pointing straight forward (not upward) and lift the straight top leg 30–40 degrees.",
      "Lower slowly with control; repeat 10–12 reps per side for 2–3 sets.",
    ],
    dosage_badges: {
      reps_th: "10–12 ครั้ง/ข้าง",
      reps_en: "10–12 reps/side",
      sets_th: "2–3 เซต",
      sets_en: "2–3 sets",
      hold_th: "ยกช้าๆ 30–40°",
      hold_en: "Lift 30–40°",
      freq_th: "2–3 เซต/วัน",
      freq_en: "2–3 sets/day",
    },
  },
  ex_ankle_calf_raise: {
    precaution_th:
      "จับพนักเก้าอี้หรือเคาน์เตอร์เสมอตลอดเวลาที่ฝึก ขึ้นและลงอย่างช้าๆ ไม่กระแทกส้นเท้า",
    steps_th: [
      "ยืนตัวตรงด้านหลังเก้าอี้ที่มั่นคง วางเท้าทั้งสองข้างกว้างเท่าช่วงสะโพก มือจับพนักเก้าอี้",
      "เขย่งส้นเท้าทั้งสองข้างขึ้นจากพื้นช้าๆ จนรู้สึกตึงที่กล้ามเนื้อน่อง",
      "ค้างไว้ด้านบน 1–2 วินาที โดยไม่เกร็งข้อเข่าแอ่นไปด้านหลัง",
      "ค่อยๆ วางส้นเท้าลงอย่างนุ่มนวล ทำ 12–15 ครั้งต่อเซต วันละ 2–3 เซต",
    ],
    steps_en: [
      "Stand tall behind a sturdy chair or counter with feet flat hip-width apart and hands resting lightly.",
      "Slowly rise onto the balls of both feet by lifting your heels smoothly upward.",
      "Pause briefly for 1–2 seconds at the top without locking knees backward.",
      "Lower your heels gently back down; repeat 12–15 reps for 2–3 sets.",
    ],
    dosage_badges: {
      reps_th: "12–15 ครั้ง",
      reps_en: "12–15 reps",
      sets_th: "2–3 เซต",
      sets_en: "2–3 sets",
      hold_th: "ค้าง 1–2 วินาที",
      hold_en: "Pause 1–2 sec",
      freq_th: "2–3 เซต/วัน",
      freq_en: "2–3 sets/day",
    },
  },
  ex_knee_terminal_ext_band: {
    precaution_th:
      "ไม่กระชากเข่าแอ่นไปด้านหลังตอนเหยียดตรง ให้ควบคุมจังหวะตอนปล่อยเข่างอกลับมาอย่างช้าๆ",
    steps_th: [
      "คล้องยางยืดกับขาโต๊ะหรือเสาที่มั่นคง แล้วสอดขาข้างที่ฝึกเข้าไปให้ยางยืดพาดหลังข้อพับเข่า",
      "ก้าวถอยหลังเล็กน้อยพอให้ยางยืดตึง ยืนงอเข่าข้างที่ฝึกประมาณ 20–30 องศา ส้นเท้าแตะพื้นตลอด",
      "ออกแรงเกร็งกล้ามเนื้อต้นขาด้านหน้าดันเข่าให้เหยียดตรงต้านแรงยางยืด (ระวังไม่ให้เข่าแอ่น)",
      "ค้าง 2 วินาทีแล้วค่อยๆ ผ่อนกลับ ทำ 12 ครั้งต่อข้าง วันละ 2–3 เซต",
    ],
    steps_en: [
      "Anchor a resistance band safely around a sturdy post and loop it behind your exercise knee.",
      "Step back until light tension is felt, keeping your heel flat on the floor with knee bent 20–30°.",
      "Tighten your front thigh muscle to straighten the knee gently against band tension without hyperextending.",
      "Hold for 2 seconds and slowly return; complete 12 reps per leg for 2–3 sets.",
    ],
    dosage_badges: {
      reps_th: "12 ครั้ง/ข้าง",
      reps_en: "12 reps/leg",
      sets_th: "2–3 เซต",
      sets_en: "2–3 sets",
      hold_th: "ค้าง 2 วินาที",
      hold_en: "Hold 2 sec",
      freq_th: "2–3 เซต/วัน",
      freq_en: "2–3 sets/day",
    },
  },
};
