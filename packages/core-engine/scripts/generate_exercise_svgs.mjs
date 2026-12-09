import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const EXERCISES_JSON_PATH = path.resolve(__dirname, "../src/exercises.json");

function wrapSvg(bodyContent, titleText) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220" width="400" height="220" role="img" aria-label="${titleText}">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#F8FAFC"/>
      <stop offset="100%" stop-color="#F0FDFA"/>
    </linearGradient>
    <marker id="arrowOrange" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#EA580C"/>
    </marker>
    <marker id="arrowTeal" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#0F766E"/>
    </marker>
  </defs>
  <rect x="2" y="2" width="396" height="216" rx="18" fill="url(#bgGrad)" stroke="#CBD5E1" stroke-width="2"/>
  ${bodyContent}
</svg>`;
}

function toDataUri(svgMarkup) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
}

const ILLUSTRATIONS = {
  ex_knee_iso_quad: {
    alt_th: "ภาพประกอบท่าเกร็งกล้ามเนื้อต้นขาด้านหน้าโดยวางผ้าขนหนูม้วนเล็กใต้ข้อพับเข่า",
    alt_en: "Illustration of Isometric Quadriceps Setting with a small rolled towel under the knee",
    svg: wrapSvg(
      `
      <!-- Mat -->
      <rect x="34" y="176" width="332" height="14" rx="7" fill="#CBD5E1"/>
      <!-- Supine pillow -->
      <ellipse cx="78" cy="166" rx="22" ry="10" fill="#E2E8F0" stroke="#94A3B8" stroke-width="2"/>
      <!-- Head -->
      <circle cx="80" cy="144" r="18" fill="#E2E8F0" stroke="#334155" stroke-width="3"/>
      <!-- Torso & pelvis -->
      <path d="M 98 158 L 195 160" stroke="#334155" stroke-width="18" stroke-linecap="round"/>
      <!-- Arm resting beside body -->
      <path d="M 118 158 L 178 170" stroke="#64748B" stroke-width="9" stroke-linecap="round"/>
      <!-- Rolled towel under knee -->
      <circle cx="258" cy="164" r="13" fill="#0284C7" fill-opacity="0.22" stroke="#0284C7" stroke-width="3"/>
      <ellipse cx="258" cy="164" rx="6" ry="6" fill="#0284C7"/>
      <!-- Active Thigh & Shin -->
      <path d="M 192 160 L 256 149 L 332 161" fill="none" stroke="#0F766E" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- Quadriceps muscle highlight -->
      <ellipse cx="224" cy="145" rx="26" ry="8" transform="rotate(-7 224 145)" fill="#14B8A6" fill-opacity="0.38" stroke="#0F766E" stroke-width="2" stroke-dasharray="4 3"/>
      <!-- Knee highlight ring -->
      <circle cx="256" cy="149" r="9" fill="#FFFFFF" stroke="#0F766E" stroke-width="3"/>
      <!-- Ankle flexed up -->
      <path d="M 332 161 L 336 142" stroke="#0F766E" stroke-width="10" stroke-linecap="round"/>
      <!-- Downward press arrow onto towel -->
      <line x1="256" y1="106" x2="256" y2="136" stroke="#EA580C" stroke-width="4" stroke-linecap="round" marker-end="url(#arrowOrange)"/>
      <!-- Quad squeeze arrows inward -->
      <path d="M 206 125 L 222 135 M 242 125 L 228 135" stroke="#EA580C" stroke-width="2.5" stroke-linecap="round"/>
      `,
      "Isometric Quadriceps Setting"
    ),
  },

  ex_knee_heel_slide: {
    alt_th: "ภาพประกอบท่านอนหงายค่อยๆ ลากส้นเท้าเลื่อนเข้าหาสะโพกเพื่อฝึกงอเข่า",
    alt_en: "Illustration of Supine Heel Slides bending the knee gently along the mat",
    svg: wrapSvg(
      `
      <!-- Mat -->
      <rect x="34" y="176" width="332" height="14" rx="7" fill="#CBD5E1"/>
      <!-- Head -->
      <circle cx="76" cy="148" r="18" fill="#E2E8F0" stroke="#334155" stroke-width="3"/>
      <!-- Torso -->
      <path d="M 94 162 L 188 162" stroke="#334155" stroke-width="18" stroke-linecap="round"/>
      <!-- Opposite resting straight leg (ghost) -->
      <path d="M 188 164 L 336 164" stroke="#94A3B8" stroke-width="11" stroke-linecap="round" opacity="0.45"/>
      <!-- Starting leg outline (dashed) -->
      <path d="M 188 162 L 328 162" stroke="#0F766E" stroke-width="4" stroke-dasharray="6 5" opacity="0.35"/>
      <!-- Bent active leg sliding heel toward hip -->
      <path d="M 188 160 L 244 102 L 268 164" fill="none" stroke="#0F766E" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- Knee ring -->
      <circle cx="244" cy="102" r="9" fill="#FFFFFF" stroke="#0F766E" stroke-width="3"/>
      <!-- Foot flat -->
      <path d="M 268 164 L 286 166" stroke="#0F766E" stroke-width="10" stroke-linecap="round"/>
      <!-- Heel slide horizontal motion arrow -->
      <line x1="334" y1="150" x2="282" y2="150" stroke="#EA580C" stroke-width="4" stroke-linecap="round" marker-end="url(#arrowOrange)"/>
      <!-- Upward knee flex cue -->
      <path d="M 252 130 Q 248 112 238 96" fill="none" stroke="#EA580C" stroke-width="3" stroke-dasharray="4 3" marker-end="url(#arrowOrange)"/>
      `,
      "Supine Heel Slides"
    ),
  },

  ex_knee_seated_dangle: {
    alt_th: "ภาพประกอบท่านั่งบนเก้าอี้มั่นคงแล้วแกว่งขาช่วงล่างไปมาเบาๆ ลดแรงกดในข้อเข่า",
    alt_en: "Illustration of Seated Gentle Knee Dangling swinging the lower leg gently",
    svg: wrapSvg(
      `
      <!-- Floor -->
      <rect x="44" y="192" width="312" height="8" rx="4" fill="#CBD5E1"/>
      <!-- Sturdy chair -->
      <rect x="112" y="132" width="102" height="12" rx="4" fill="#94A3B8"/>
      <rect x="116" y="72" width="12" height="62" rx="4" fill="#94A3B8"/>
      <line x1="124" y1="144" x2="124" y2="192" stroke="#64748B" stroke-width="8" stroke-linecap="round"/>
      <line x1="202" y1="144" x2="202" y2="192" stroke="#64748B" stroke-width="8" stroke-linecap="round"/>
      <!-- Seated person: Head & Torso -->
      <circle cx="152" cy="52" r="17" fill="#E2E8F0" stroke="#334155" stroke-width="3"/>
      <path d="M 148 72 L 152 124" stroke="#334155" stroke-width="18" stroke-linecap="round"/>
      <!-- Arm resting on seat -->
      <path d="M 152 84 L 182 126" stroke="#64748B" stroke-width="9" stroke-linecap="round"/>
      <!-- Active Thigh -->
      <path d="M 152 124 L 222 124" stroke="#0F766E" stroke-width="16" stroke-linecap="round"/>
      <!-- Swing arc ghost positions -->
      <path d="M 222 124 L 200 176" stroke="#0F766E" stroke-width="9" stroke-linecap="round" stroke-dasharray="5 5" opacity="0.35"/>
      <path d="M 222 124 L 254 174" stroke="#0F766E" stroke-width="9" stroke-linecap="round" stroke-dasharray="5 5" opacity="0.35"/>
      <!-- Center active shin -->
      <path d="M 222 124 L 222 178" stroke="#0F766E" stroke-width="13" stroke-linecap="round"/>
      <path d="M 222 178 L 240 178" stroke="#0F766E" stroke-width="9" stroke-linecap="round"/>
      <!-- Joint focus -->
      <circle cx="222" cy="124" r="9" fill="#FFFFFF" stroke="#0F766E" stroke-width="3"/>
      <!-- Gentle bi-directional swing arc -->
      <path d="M 192 162 Q 224 186 260 162" fill="none" stroke="#EA580C" stroke-width="3.5" stroke-linecap="round" marker-start="url(#arrowOrange)" marker-end="url(#arrowOrange)"/>
      `,
      "Seated Gentle Knee Dangling"
    ),
  },

  ex_hip_iso_abd: {
    alt_th: "ภาพประกอบท่านอนหงายชันเข่าคล้องผ้าหรือยางยืดรอบเข่าแล้วดันเข่าออกด้านข้าง",
    alt_en: "Illustration of Supine Isometric Hip Abduction pressing knees outward against a band",
    svg: wrapSvg(
      `
      <!-- Top-down / front angled clarity view on mat -->
      <rect x="44" y="24" width="312" height="172" rx="14" fill="#F1F5F9" stroke="#CBD5E1" stroke-width="2"/>
      <!-- Pelvis base -->
      <ellipse cx="200" cy="160" rx="54" ry="18" fill="#E2E8F0" stroke="#334155" stroke-width="3"/>
      <!-- Torso up toward top -->
      <path d="M 164 156 L 172 72 L 228 72 L 236 156 Z" fill="#E2E8F0" stroke="#334155" stroke-width="3"/>
      <circle cx="200" cy="48" r="15" fill="#E2E8F0" stroke="#334155" stroke-width="3"/>
      <!-- Two knees flexed up (symmetrical V) -->
      <path d="M 170 156 L 138 112" stroke="#0F766E" stroke-width="16" stroke-linecap="round"/>
      <path d="M 230 156 L 262 112" stroke="#0F766E" stroke-width="16" stroke-linecap="round"/>
      <!-- Feet flat -->
      <ellipse cx="166" cy="168" rx="12" ry="7" fill="#334155"/>
      <ellipse cx="234" cy="168" rx="12" ry="7" fill="#334155"/>
      <!-- Band/Towel loop around outer knees -->
      <rect x="128" y="102" width="144" height="18" rx="9" fill="none" stroke="#0284C7" stroke-width="4.5"/>
      <!-- Knee rings -->
      <circle cx="138" cy="112" r="8" fill="#FFFFFF" stroke="#0F766E" stroke-width="3"/>
      <circle cx="262" cy="112" r="8" fill="#FFFFFF" stroke="#0F766E" stroke-width="3"/>
      <!-- Outward push arrows -->
      <line x1="122" y1="112" x2="84" y2="112" stroke="#EA580C" stroke-width="4" stroke-linecap="round" marker-end="url(#arrowOrange)"/>
      <line x1="278" y1="112" x2="316" y2="112" stroke="#EA580C" stroke-width="4" stroke-linecap="round" marker-end="url(#arrowOrange)"/>
      <!-- Hip stabilizer glow -->
      <circle cx="160" cy="156" r="10" fill="#14B8A6" fill-opacity="0.45"/>
      <circle cx="240" cy="156" r="10" fill="#14B8A6" fill-opacity="0.45"/>
      `,
      "Supine Isometric Hip Abduction"
    ),
  },

  ex_knee_slr: {
    alt_th: "ภาพประกอบท่านอนหงายชันเข่าข้างหนึ่งและยกขาอีกข้างเหยียดตรงขึ้นประมาณ 45 องศา",
    alt_en: "Illustration of Straight Leg Raise lifting one straight leg to 45 degrees",
    svg: wrapSvg(
      `
      <!-- Mat -->
      <rect x="34" y="176" width="332" height="14" rx="7" fill="#CBD5E1"/>
      <!-- Head & Torso -->
      <circle cx="76" cy="148" r="18" fill="#E2E8F0" stroke="#334155" stroke-width="3"/>
      <path d="M 94 162 L 194 162" stroke="#334155" stroke-width="18" stroke-linecap="round"/>
      <!-- Opposite support knee bent with foot flat -->
      <path d="M 194 162 L 246 112 L 284 166" fill="none" stroke="#64748B" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" opacity="0.65"/>
      <!-- Dashed starting position on mat -->
      <line x1="194" y1="166" x2="332" y2="166" stroke="#0F766E" stroke-width="4" stroke-dasharray="6 5" opacity="0.4"/>
      <!-- Straight active leg lifted 45 deg -->
      <path d="M 194 160 L 298 80" stroke="#0F766E" stroke-width="15" stroke-linecap="round"/>
      <!-- Foot perpendicular -->
      <path d="M 298 80 L 287 64" stroke="#0F766E" stroke-width="10" stroke-linecap="round"/>
      <!-- Locked knee indicator -->
      <circle cx="246" cy="120" r="9" fill="#FFFFFF" stroke="#0F766E" stroke-width="3"/>
      <!-- 45 degree arc & upward arrow -->
      <path d="M 326 158 A 120 120 0 0 0 308 92" fill="none" stroke="#EA580C" stroke-width="3.5" stroke-linecap="round" marker-end="url(#arrowOrange)"/>
      <text x="330" y="132" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#EA580C">45°</text>
      `,
      "Straight Leg Raise"
    ),
  },

  ex_knee_saq: {
    alt_th: "ภาพประกอบท่านอนหงายวางหมอนหรือผ้าม้วนใต้ข้อเข่าแล้วเหยียดหน้าแข้งขึ้นสุด",
    alt_en: "Illustration of Short Arc Quad extending lower leg from 30 degrees to full straight over a bolster",
    svg: wrapSvg(
      `
      <!-- Mat -->
      <rect x="34" y="176" width="332" height="14" rx="7" fill="#CBD5E1"/>
      <!-- Head & Torso -->
      <circle cx="76" cy="148" r="18" fill="#E2E8F0" stroke="#334155" stroke-width="3"/>
      <path d="M 94 162 L 194 162" stroke="#334155" stroke-width="18" stroke-linecap="round"/>
      <!-- Bolster / Pillow roll under knee -->
      <ellipse cx="256" cy="154" rx="26" ry="18" fill="#0284C7" fill-opacity="0.22" stroke="#0284C7" stroke-width="3"/>
      <!-- Ghost bent starting shin (~30 deg) -->
      <path d="M 256 132 L 328 166" stroke="#0F766E" stroke-width="11" stroke-linecap="round" opacity="0.32" stroke-dasharray="5 4"/>
      <!-- Thigh resting over bolster -->
      <path d="M 194 160 L 256 132" stroke="#0F766E" stroke-width="16" stroke-linecap="round"/>
      <!-- Raised extended lower leg to 0 deg -->
      <path d="M 256 132 L 334 106" stroke="#0F766E" stroke-width="14" stroke-linecap="round"/>
      <path d="M 334 106 L 328 89" stroke="#0F766E" stroke-width="10" stroke-linecap="round"/>
      <!-- Knee pivot highlight -->
      <circle cx="256" cy="132" r="9" fill="#FFFFFF" stroke="#0F766E" stroke-width="3"/>
      <!-- Upward extension arc arrow -->
      <path d="M 338 156 Q 350 132 342 114" fill="none" stroke="#EA580C" stroke-width="3.5" stroke-linecap="round" marker-end="url(#arrowOrange)"/>
      <text x="346" y="142" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#EA580C">0°</text>
      `,
      "Short Arc Quad"
    ),
  },

  ex_hip_clamshell: {
    alt_th: "ภาพประกอบท่านอนตะแคงงอเข่าและเปิดเข่าด้านบนขึ้นคล้ายเปลือกหอยโดยเท้ายังชิดกัน",
    alt_en: "Illustration of Side-Lying Clamshell opening the top knee with feet kept together",
    svg: wrapSvg(
      `
      <!-- Mat -->
      <rect x="34" y="176" width="332" height="14" rx="7" fill="#CBD5E1"/>
      <!-- Side-lying figure: arm cushion, head, torso -->
      <circle cx="84" cy="144" r="17" fill="#E2E8F0" stroke="#334155" stroke-width="3"/>
      <path d="M 102 152 L 194 152" stroke="#334155" stroke-width="20" stroke-linecap="round"/>
      <!-- Pelvis marker (steady upright) -->
      <line x1="194" y1="118" x2="194" y2="162" stroke="#64748B" stroke-width="2.5" stroke-dasharray="3 3"/>
      <!-- Bottom leg resting on mat (thigh forward, shin back) -->
      <path d="M 194 156 L 266 164 L 220 168" fill="none" stroke="#64748B" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" opacity="0.65"/>
      <!-- Top active leg opened upward (feet still touching at back) -->
      <path d="M 194 148 L 264 102 L 222 164" fill="none" stroke="#0F766E" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- Feet touching circle -->
      <circle cx="221" cy="166" r="8" fill="#0F766E"/>
      <!-- Top knee focus -->
      <circle cx="264" cy="102" r="9" fill="#FFFFFF" stroke="#0F766E" stroke-width="3"/>
      <!-- Clamshell opening arc arrow -->
      <path d="M 278 150 Q 290 124 274 104" fill="none" stroke="#EA580C" stroke-width="3.5" stroke-linecap="round" marker-end="url(#arrowOrange)"/>
      <!-- Gluteus medius highlight -->
      <circle cx="192" cy="144" r="12" fill="#14B8A6" fill-opacity="0.4" stroke="#0F766E" stroke-width="2" stroke-dasharray="3 2"/>
      `,
      "Side-Lying Clamshell"
    ),
  },

  ex_hip_glute_bridge: {
    alt_th: "ภาพประกอบท่านอนหงายชันเข่ายกสะโพกขึ้นให้ลำตัวและต้นขาตรงเป็นแนวเดียวกัน",
    alt_en: "Illustration of Double-Leg Glute Bridge lifting hips into alignment with knees bent",
    svg: wrapSvg(
      `
      <!-- Mat -->
      <rect x="34" y="176" width="332" height="14" rx="7" fill="#CBD5E1"/>
      <!-- Ghost resting spine on mat -->
      <line x1="114" y1="166" x2="206" y2="166" stroke="#94A3B8" stroke-width="5" stroke-dasharray="5 5" opacity="0.5"/>
      <!-- Head & Shoulders grounded -->
      <circle cx="78" cy="154" r="17" fill="#E2E8F0" stroke="#334155" stroke-width="3"/>
      <!-- Arm flat for stability -->
      <path d="M 106 158 L 194 170" stroke="#64748B" stroke-width="9" stroke-linecap="round"/>
      <!-- Bridge Torso + Thigh straight diagonal alignment -->
      <path d="M 102 158 L 192 114 L 266 96" fill="none" stroke="#0F766E" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- Shin down to flat feet -->
      <path d="M 266 96 L 284 166" stroke="#0F766E" stroke-width="14" stroke-linecap="round"/>
      <path d="M 284 166 L 304 166" stroke="#0F766E" stroke-width="10" stroke-linecap="round"/>
      <!-- Knee & Hip alignment highlights -->
      <circle cx="266" cy="96" r="9" fill="#FFFFFF" stroke="#0F766E" stroke-width="3"/>
      <circle cx="192" cy="114" r="12" fill="#14B8A6" fill-opacity="0.4" stroke="#0F766E" stroke-width="2.5"/>
      <!-- Upward hip lift arrow -->
      <line x1="192" y1="158" x2="192" y2="128" stroke="#EA580C" stroke-width="4" stroke-linecap="round" marker-end="url(#arrowOrange)"/>
      `,
      "Double-Leg Glute Bridge"
    ),
  },

  ex_ckc_sit_to_stand: {
    alt_th: "ภาพประกอบท่าฝึกลุกขึ้นยืนและค่อยๆ ย่อตัวนั่งลงบนเก้าอี้อย่างช้าๆ",
    alt_en: "Illustration of Controlled Sit-to-Stand rising smoothly from a sturdy chair",
    svg: wrapSvg(
      `
      <!-- Floor -->
      <rect x="44" y="192" width="312" height="8" rx="4" fill="#CBD5E1"/>
      <!-- Sturdy chair -->
      <rect x="94" y="132" width="74" height="10" rx="4" fill="#94A3B8"/>
      <rect x="96" y="76" width="10" height="58" rx="4" fill="#94A3B8"/>
      <line x1="102" y1="142" x2="102" y2="192" stroke="#64748B" stroke-width="7" stroke-linecap="round"/>
      <line x1="158" y1="142" x2="158" y2="192" stroke="#64748B" stroke-width="7" stroke-linecap="round"/>
      <!-- Ghost standing figure -->
      <g opacity="0.28">
        <circle cx="182" cy="40" r="14" fill="#64748B"/>
        <line x1="182" y1="54" x2="182" y2="112" stroke="#64748B" stroke-width="14" stroke-linecap="round"/>
        <line x1="182" y1="112" x2="188" y2="186" stroke="#64748B" stroke-width="12" stroke-linecap="round"/>
      </g>
      <!-- Active controlled rising/lowering figure (slightly leaned forward, knees over toes) -->
      <circle cx="176" cy="56" r="15" fill="#E2E8F0" stroke="#334155" stroke-width="3"/>
      <path d="M 170 74 L 146 122" stroke="#334155" stroke-width="16" stroke-linecap="round"/>
      <!-- Arms forward for balance -->
      <path d="M 164 82 L 214 92" stroke="#64748B" stroke-width="9" stroke-linecap="round"/>
      <!-- Thigh & vertical shin -->
      <path d="M 146 122 L 200 132 L 194 186" fill="none" stroke="#0F766E" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 194 186 L 214 186" stroke="#0F766E" stroke-width="9" stroke-linecap="round"/>
      <!-- Knee alignment ring -->
      <circle cx="200" cy="132" r="8" fill="#FFFFFF" stroke="#0F766E" stroke-width="3"/>
      <!-- Vertical control arrow (up & slow down) -->
      <line x1="258" y1="126" x2="258" y2="66" stroke="#EA580C" stroke-width="4" stroke-linecap="round" marker-start="url(#arrowOrange)" marker-end="url(#arrowOrange)"/>
      <text x="272" y="102" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#EA580C">3s</text>
      `,
      "Controlled Sit-to-Stand"
    ),
  },

  ex_ckc_wall_mini_squat: {
    alt_th: "ภาพประกอบท่ายืนหลังพิงกำแพงแล้วค่อยๆ ย่อเข่าลงเพียงตื้นๆ ไม่เกิน 45 องศา",
    alt_en: "Illustration of Wall-Supported Mini-Squat sliding gently down to 0-45 degrees",
    svg: wrapSvg(
      `
      <!-- Floor & Wall -->
      <rect x="64" y="192" width="272" height="8" rx="4" fill="#CBD5E1"/>
      <rect x="118" y="20" width="16" height="172" rx="4" fill="#94A3B8"/>
      <!-- Person back flat against wall -->
      <circle cx="152" cy="48" r="15" fill="#E2E8F0" stroke="#334155" stroke-width="3"/>
      <path d="M 145 66 L 145 118" stroke="#334155" stroke-width="17" stroke-linecap="round"/>
      <!-- Shallow squat leg (feet well forward of wall) -->
      <path d="M 146 118 L 194 142 L 192 186" fill="none" stroke="#0F766E" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 192 186 L 212 186" stroke="#0F766E" stroke-width="9" stroke-linecap="round"/>
      <!-- Wall slide indicator arrows -->
      <line x1="100" y1="68" x2="100" y2="122" stroke="#EA580C" stroke-width="4" stroke-linecap="round" marker-start="url(#arrowOrange)" marker-end="url(#arrowOrange)"/>
      <!-- Shallow angle arc at knee -->
      <circle cx="194" cy="142" r="8" fill="#FFFFFF" stroke="#0F766E" stroke-width="3"/>
      <text x="212" y="144" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#EA580C">30°–45°</text>
      `,
      "Wall-Supported Mini-Squat"
    ),
  },

  ex_ckc_step_up_low: {
    alt_th: "ภาพประกอบท่าก้าวขึ้น-ลงแท่นเตี้ยสูง 10-15 ซม. โดยมีราวจับประคองตัวด้านข้าง",
    alt_en: "Illustration of Low Forward Step-Up onto a 10-15 cm step while holding a handrail",
    svg: wrapSvg(
      `
      <!-- Floor -->
      <rect x="44" y="192" width="312" height="8" rx="4" fill="#CBD5E1"/>
      <!-- Handrail post -->
      <line x1="256" y1="76" x2="256" y2="192" stroke="#64748B" stroke-width="7" stroke-linecap="round"/>
      <line x1="204" y1="78" x2="274" y2="78" stroke="#475569" stroke-width="8" stroke-linecap="round"/>
      <!-- Low 10-15 cm Step -->
      <rect x="196" y="160" width="96" height="32" rx="6" fill="#0284C7" fill-opacity="0.22" stroke="#0284C7" stroke-width="3"/>
      <!-- Standing figure stepping up -->
      <circle cx="166" cy="42" r="15" fill="#E2E8F0" stroke="#334155" stroke-width="3"/>
      <path d="M 164 60 L 160 112" stroke="#334155" stroke-width="16" stroke-linecap="round"/>
      <!-- Hand holding rail -->
      <path d="M 164 68 L 210 78" stroke="#64748B" stroke-width="9" stroke-linecap="round"/>
      <!-- Trailing leg pushing off floor -->
      <path d="M 160 112 L 154 186" stroke="#64748B" stroke-width="12" stroke-linecap="round" opacity="0.7"/>
      <!-- Lead stepping leg on step -->
      <path d="M 160 112 L 210 120 L 216 158" fill="none" stroke="#0F766E" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 216 158 L 236 158" stroke="#0F766E" stroke-width="9" stroke-linecap="round"/>
      <circle cx="210" cy="120" r="8" fill="#FFFFFF" stroke="#0F766E" stroke-width="3"/>
      <!-- Step-up arrow -->
      <path d="M 184 152 Q 202 140 228 140" fill="none" stroke="#EA580C" stroke-width="3.5" stroke-linecap="round" marker-end="url(#arrowOrange)"/>
      <text x="242" y="182" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#0369A1">10–15 cm</text>
      `,
      "Low Forward Step-Up"
    ),
  },

  ex_balance_tandem_stand: {
    alt_th: "ภาพประกอบท่ายืนต่อเท้าเป็นแนวตรงข้างเคาน์เตอร์หรือพนักเก้าอี้พร้อมใช้มือแตะประคอง",
    alt_en: "Illustration of Supported Tandem Balance standing heel-to-toe beside a sturdy support",
    svg: wrapSvg(
      `
      <!-- Floor -->
      <rect x="44" y="192" width="312" height="8" rx="4" fill="#CBD5E1"/>
      <!-- Sturdy support counter / chair back on left -->
      <rect x="82" y="88" width="52" height="104" rx="6" fill="#E2E8F0" stroke="#94A3B8" stroke-width="3"/>
      <line x1="78" y1="88" x2="140" y2="88" stroke="#475569" stroke-width="8" stroke-linecap="round"/>
      <!-- Balanced upright person beside support -->
      <circle cx="196" cy="42" r="15" fill="#E2E8F0" stroke="#334155" stroke-width="3"/>
      <path d="M 196 60 L 196 116" stroke="#334155" stroke-width="16" stroke-linecap="round"/>
      <!-- Light hand support -->
      <path d="M 190 68 L 132 88" stroke="#64748B" stroke-width="9" stroke-linecap="round"/>
      <!-- Front & Back legs in tandem (slight knee bend) -->
      <path d="M 194 116 L 184 152 L 182 186" fill="none" stroke="#64748B" stroke-width="11" stroke-linecap="round" opacity="0.75"/>
      <path d="M 198 116 L 208 152 L 206 186" fill="none" stroke="#0F766E" stroke-width="14" stroke-linecap="round"/>
      <!-- Tandem heel-to-toe feet inset -->
      <rect x="256" y="146" width="94" height="40" rx="10" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
      <ellipse cx="282" cy="166" rx="16" ry="7" fill="#64748B"/>
      <ellipse cx="322" cy="166" rx="16" ry="7" fill="#0F766E"/>
      <circle cx="302" cy="166" r="3" fill="#EA580C"/>
      <!-- Balance sway indicator -->
      <path d="M 176 24 L 216 24" stroke="#EA580C" stroke-width="3" stroke-linecap="round" marker-start="url(#arrowOrange)" marker-end="url(#arrowOrange)"/>
      <circle cx="208" cy="152" r="8" fill="#FFFFFF" stroke="#0F766E" stroke-width="3"/>
      `,
      "Supported Tandem Balance"
    ),
  },

  ex_ckc_split_squat_assisted: {
    alt_th: "ภาพประกอบท่ายืนก้าวเท้าย่อเข่าตื้นๆ โดยจับพนักเก้าอี้มั่นคงและให้หน้าแข้งขาหน้าตั้งตรง",
    alt_en: "Illustration of Supported Split Squat holding a chair with the front shin upright",
    svg: wrapSvg(
      `
      <!-- Floor -->
      <rect x="44" y="192" width="312" height="8" rx="4" fill="#CBD5E1"/>
      <!-- Support chair in front -->
      <rect x="266" y="132" width="46" height="10" rx="4" fill="#94A3B8"/>
      <rect x="268" y="76" width="10" height="58" rx="4" fill="#94A3B8"/>
      <line x1="274" y1="142" x2="274" y2="192" stroke="#64748B" stroke-width="7" stroke-linecap="round"/>
      <line x1="306" y1="142" x2="306" y2="192" stroke="#64748B" stroke-width="7" stroke-linecap="round"/>
      <!-- Upright person in staggered split stance -->
      <circle cx="192" cy="46" r="15" fill="#E2E8F0" stroke="#334155" stroke-width="3"/>
      <path d="M 192 64 L 190 116" stroke="#334155" stroke-width="16" stroke-linecap="round"/>
      <!-- Hand holding chair top -->
      <path d="M 198 72 L 266 78" stroke="#64748B" stroke-width="9" stroke-linecap="round"/>
      <!-- Back leg (heel raised lightly) -->
      <path d="M 188 116 L 154 154 L 136 186" fill="none" stroke="#64748B" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" opacity="0.78"/>
      <!-- Front active leg (thigh forward, shin vertical!) -->
      <path d="M 192 116 L 236 142 L 236 186" fill="none" stroke="#0F766E" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 236 186 L 254 186" stroke="#0F766E" stroke-width="9" stroke-linecap="round"/>
      <!-- Vertical shin alignment guide -->
      <line x1="236" y1="126" x2="236" y2="190" stroke="#FFFFFF" stroke-width="2" stroke-dasharray="3 3"/>
      <circle cx="236" cy="142" r="8" fill="#FFFFFF" stroke="#0F766E" stroke-width="3"/>
      <!-- Vertical descent cue -->
      <line x1="164" y1="74" x2="164" y2="114" stroke="#EA580C" stroke-width="4" stroke-linecap="round" marker-start="url(#arrowOrange)" marker-end="url(#arrowOrange)"/>
      `,
      "Supported Split Squat"
    ),
  },

  ex_hip_monster_walk: {
    alt_th: "ภาพประกอบท่าคล้องยางยืดรอบขา ย่อเข่าเล็กน้อยประมาณ 20 องศา แล้วเดินก้าวออกด้านข้าง",
    alt_en: "Illustration of Resistance Band Lateral Walk stepping sideways with slightly bent knees",
    svg: wrapSvg(
      `
      <!-- Floor -->
      <rect x="44" y="192" width="312" height="8" rx="4" fill="#CBD5E1"/>
      <!-- Front view semi-squat stance -->
      <circle cx="192" cy="40" r="15" fill="#E2E8F0" stroke="#334155" stroke-width="3"/>
      <!-- Torso / Pelvis -->
      <path d="M 174 62 L 210 62 L 216 112 L 168 112 Z" fill="#E2E8F0" stroke="#334155" stroke-width="3"/>
      <!-- Left & Right legs slightly wide & bent ~20 deg -->
      <path d="M 176 112 L 164 148 L 164 186" fill="none" stroke="#0F766E" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 208 112 L 234 148 L 240 186" fill="none" stroke="#0F766E" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- Feet pointing forward -->
      <ellipse cx="164" cy="188" rx="11" ry="5" fill="#0F766E"/>
      <ellipse cx="240" cy="188" rx="11" ry="5" fill="#0F766E"/>
      <!-- Mini resistance band around lower legs -->
      <rect x="156" y="158" width="90" height="14" rx="7" fill="#0284C7" fill-opacity="0.28" stroke="#0284C7" stroke-width="3.5"/>
      <!-- Knees alignment rings -->
      <circle cx="164" cy="148" r="7" fill="#FFFFFF" stroke="#0F766E" stroke-width="2.5"/>
      <circle cx="234" cy="148" r="7" fill="#FFFFFF" stroke="#0F766E" stroke-width="2.5"/>
      <!-- Sideways step arrows -->
      <line x1="258" y1="150" x2="314" y2="150" stroke="#EA580C" stroke-width="4" stroke-linecap="round" marker-end="url(#arrowOrange)"/>
      <line x1="138" y1="150" x2="94" y2="150" stroke="#EA580C" stroke-width="4" stroke-linecap="round" stroke-dasharray="5 4" marker-end="url(#arrowOrange)"/>
      <text x="272" y="136" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#EA580C">~20°</text>
      `,
      "Resistance Band Lateral Walk"
    ),
  },
};

function main() {
  const rawJson = JSON.parse(fs.readFileSync(EXERCISES_JSON_PATH, "utf8"));

  // Update safety gates Thai copy cleanly (no >=, no Red Flags jargon, no PT abbreviation)
  rawJson.safety_gates.red_flag.guidance_th =
    "กรุณาหยุดออกกำลังกายและพักข้อเข่าก่อน เนื่องจากวันนี้มีอาการเตือนสำคัญ (มีไข้ ปวดเข่ามากตอนกลางคืน หรือระดับความปวดตั้งแต่ 7 คะแนนขึ้นไป) แนะนำให้พบแพทย์หรือนักกายภาพบำบัดเพื่อประเมินอาการก่อนเริ่มฝึก";
  rawJson.safety_gates.red_flag.guidance_en =
    "Please stop exercising and rest your knee today because warning signs were reported (fever, severe night pain, or severe pain of 7 or higher). Please consult your doctor or physical therapist before resuming exercises.";

  rawJson.safety_gates.neuro_out_of_scope.guidance_th =
    "วันนี้พบอาการชาหรือปวดร้าวลงขา ซึ่งอาจเกี่ยวข้องกับเส้นประสาท ไม่ใช่ภาวะข้อเข่าเสื่อมเพียงอย่างเดียว กรุณางดฝึกชั่วคราวและให้นักกายภาพบำบัดตรวจประเมินเพิ่มเติมก่อนรับโปรแกรมฝึก";
  rawJson.safety_gates.neuro_out_of_scope.guidance_en =
    "Numbness or radiating pain was detected, which may involve nerves outside typical knee osteoarthritis. Please pause exercises and ask your physical therapist to reassess before continuing.";

  // Polish a couple slightly clunky slashes / English words in exercise names while preserving exact clinical meaning
  const NAME_TH_POLISH = {
    ex_hip_iso_abd: "นอนหงายดันเข่าออกด้านข้างต้านผ้าหรือยางยืด (เกร็งสะโพก)",
    ex_knee_saq: "นอนหงายรองหมอนใต้เข่า เหยียดปลายเท้าขึ้นสุด (30 ถึง 0 องศา)",
    ex_ckc_wall_mini_squat: "ยืนพิงกำแพงย่อเข่าตื้นๆ (0 ถึง 45 องศา)",
    ex_ckc_step_up_low: "ฝึกก้าวขึ้น-ลงแท่นเตี้ย (สูง 10–15 ซม.)",
  };

  for (const ex of rawJson.exercises) {
    const asset = ILLUSTRATIONS[ex.id];
    if (!asset) {
      throw new Error(`Missing illustration definition for exercise id: ${ex.id}`);
    }
    if (NAME_TH_POLISH[ex.id]) {
      ex.name_th = NAME_TH_POLISH[ex.id];
    }
    ex.image_url = toDataUri(asset.svg);
    ex.image_alt_th = asset.alt_th;
    ex.image_alt_en = asset.alt_en;
  }

  fs.writeFileSync(
    EXERCISES_JSON_PATH,
    `${JSON.stringify(rawJson, null, 2)}\n`,
    "utf8"
  );
  console.log(
    `Updated ${rawJson.exercises.length} exercises in exercises.json with inline SVG data-URI illustrations and natural Thai safety guidance.`
  );
}

main();
