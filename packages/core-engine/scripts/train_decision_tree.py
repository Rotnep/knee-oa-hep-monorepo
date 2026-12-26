#!/usr/bin/env python3
"""
Pure-Python CART Multi-Label Decision Tree trainer for @knee-oa/core-engine (v4).

Trains over the cleared clinical rows of packages/core-engine/data/knee_hep_xy_train_v4.csv
across all 41 y_ex_* exercise targets and 39 clinical features (29 v3 features + 10 ROM pain,
flexion cap, equipment, body-position restriction, and acute swelling features), including
NPRS 7–8 gentle trial rows without initial-range pain or systemic red flags. Computes
missing_branch routing and writes packages/core-engine/src/decision_tree_model.json.
"""

from __future__ import annotations

import csv
import json
from pathlib import Path
from typing import Any

PACKAGE_DIR = Path(__file__).resolve().parent.parent
CSV_PATH = PACKAGE_DIR / "data" / "knee_hep_xy_train_v4.csv"
V3_CSV_PATH = PACKAGE_DIR / "data" / "knee_hep_xy_train_v3.csv"
ORIG_CSV_PATH = PACKAGE_DIR / "data" / "knee_hep_xy_train.csv"
EXERCISES_PATH = PACKAGE_DIR / "src" / "exercises.json"
OUTPUT_MODEL_PATH = PACKAGE_DIR / "src" / "decision_tree_model.json"

PAIN_AREAS = ("anterior", "medial", "lateral", "posterior", "diffuse")

FEATURES = [
    "pt_nprs",
    "pt_mmt_quad",
    "pt_mmt_hamstring",
    "pt_mmt_hip_abd",
    "pt_mmt_hip_ext",
    "pt_mmt_calf",
    "pt_arom_flex",
    "pt_prom_flex",
    "pt_muscle_tight",
    "pt_func_pain_stairs",
    "pat_feel_sharp",
    "pat_feel_dull",
    "pat_feel_tight",
    "pt_pain_area_anterior",
    "pt_pain_area_medial",
    "pt_pain_area_lateral",
    "pt_pain_area_posterior",
    "pt_pain_area_diffuse",
    "pt_deformity_varus_valgus",
    "pt_deformity_flex_contracture",
    "pt_deformity_recurvatum",
    "pt_lld_significant",
    "pt_post_op_recent",
    "pt_priority_pain_relief",
    "pt_priority_rom_mobility",
    "pt_priority_quad_strength",
    "pt_priority_hip_hamstring",
    "pt_priority_functional_ckc",
    "pt_priority_balance",
    "rom_pain_outer_range",
    "rom_pain_mid_range",
    "rom_pain_inner_range",
    "rom_pain_deep_flexion",
    "pt_pain_free_flex_limited",
    "ctx_no_band_or_step",
    "ctx_avoid_standing",
    "ctx_avoid_supine",
    "ctx_avoid_prone",
    "pat_acute_swelling",
]

FEATURE_METADATA: dict[str, dict[str, str]] = {
    "pt_nprs": {
        "label_en": "Daily Pain Intensity (NPRS)",
        "label_th": "ระดับความปวดรายวัน",
        "unit": "/10",
    },
    "pt_mmt_quad": {
        "label_en": "Quadriceps Strength (Quad MMT)",
        "label_th": "กำลังกล้ามเนื้อต้นขาด้านหน้า",
        "unit": "/5",
    },
    "pt_mmt_hamstring": {
        "label_en": "Hamstrings Strength (MMT)",
        "label_th": "กำลังกล้ามเนื้อต้นขาด้านหลัง",
        "unit": "/5",
    },
    "pt_mmt_hip_abd": {
        "label_en": "Hip Abductors Strength (MMT)",
        "label_th": "กำลังกล้ามเนื้อกางสะโพก",
        "unit": "/5",
    },
    "pt_mmt_hip_ext": {
        "label_en": "Hip Extensors Strength (MMT)",
        "label_th": "กำลังกล้ามเนื้อเหยียดสะโพก",
        "unit": "/5",
    },
    "pt_mmt_calf": {
        "label_en": "Calf & Ankle Strength (MMT)",
        "label_th": "กำลังกล้ามเนื้อน่องและข้อเท้า",
        "unit": "/5",
    },
    "pt_arom_flex": {
        "label_en": "Active Knee Flexion (AROM)",
        "label_th": "มุมงอเข่าทำเอง",
        "unit": "°",
    },
    "pt_prom_flex": {
        "label_en": "Passive Knee Flexion (PROM)",
        "label_th": "มุมงอเข่าผู้ตรวจช่วย",
        "unit": "°",
    },
    "pt_muscle_tight": {
        "label_en": "Periarticular Muscle Tightness",
        "label_th": "ความตึงตัวของกล้ามเนื้อรอบเข่า",
        "unit": "",
    },
    "pt_func_pain_stairs": {
        "label_en": "Pain During Stairs",
        "label_th": "ความปวดขณะขึ้น-ลงบันได",
        "unit": "",
    },
    "pat_feel_sharp": {
        "label_en": "Sharp Catching Pain",
        "label_th": "อาการปวดแปล๊บๆ",
        "unit": "",
    },
    "pat_feel_dull": {
        "label_en": "Dull Aching Pain",
        "label_th": "อาการปวดตื้อๆ",
        "unit": "",
    },
    "pat_feel_tight": {
        "label_en": "Knee Stiffness / Tightness",
        "label_th": "ความรู้สึกตึงข้อเข่า",
        "unit": "",
    },
    "pt_pain_area_anterior": {
        "label_en": "Anterior Knee Pain",
        "label_th": "อาการปวดบริเวณด้านหน้าเข่า",
        "unit": "",
    },
    "pt_pain_area_medial": {
        "label_en": "Medial Knee Pain",
        "label_th": "อาการปวดบริเวณด้านในเข่า",
        "unit": "",
    },
    "pt_pain_area_lateral": {
        "label_en": "Lateral Knee Pain",
        "label_th": "อาการปวดบริเวณด้านนอกเข่า",
        "unit": "",
    },
    "pt_pain_area_posterior": {
        "label_en": "Posterior Knee Pain",
        "label_th": "อาการปวดบริเวณด้านหลังเข่า",
        "unit": "",
    },
    "pt_pain_area_diffuse": {
        "label_en": "Diffuse Whole-Knee Pain",
        "label_th": "อาการปวดทั่วทั้งเข่า",
        "unit": "",
    },
    "pt_deformity_varus_valgus": {
        "label_en": "Varus / Valgus Alignment Deformity",
        "label_th": "ภาวะแนวข้อเข่าโก่งหรือฉิ่งผิดรูป",
        "unit": "",
    },
    "pt_deformity_flex_contracture": {
        "label_en": "Knee Flexion Contracture",
        "label_th": "ภาวะข้อเข่ายึดงอเหยียดไม่สุด",
        "unit": "",
    },
    "pt_deformity_recurvatum": {
        "label_en": "Genu Recurvatum (Hyperextension)",
        "label_th": "ภาวะเข่าแอ่นมากเกินไป",
        "unit": "",
    },
    "pt_lld_significant": {
        "label_en": "Significant Leg Length Discrepancy",
        "label_th": "ภาวะความยาวขาไม่เท่ากันชัดเจน",
        "unit": "",
    },
    "pt_post_op_recent": {
        "label_en": "Recent Post-Surgical Recovery Phase",
        "label_th": "อยู่ระหว่างฟื้นฟูหลังผ่าตัดเข่า",
        "unit": "",
    },
    "pt_priority_pain_relief": {
        "label_en": "Priority: Pain Relief & Calming Joint",
        "label_th": "เป้าหมายหลัก: ลดปวดและพักข้อ",
        "unit": "",
    },
    "pt_priority_rom_mobility": {
        "label_en": "Priority: Joint Mobility & Flexibility",
        "label_th": "เป้าหมายหลัก: เพิ่มมุมงอ-เหยียดเข่า",
        "unit": "",
    },
    "pt_priority_quad_strength": {
        "label_en": "Priority: Quadriceps Strengthening",
        "label_th": "เป้าหมายหลัก: เสริมกำลังต้นขาด้านหน้า",
        "unit": "",
    },
    "pt_priority_hip_hamstring": {
        "label_en": "Priority: Hip & Hamstring Support",
        "label_th": "เป้าหมายหลัก: เสริมกำลังสะโพกและหลังขา",
        "unit": "",
    },
    "pt_priority_functional_ckc": {
        "label_en": "Priority: Functional Weight-Bearing",
        "label_th": "เป้าหมายหลัก: ฝึกใช้งานจริงและลุกนั่ง",
        "unit": "",
    },
    "pt_priority_balance": {
        "label_en": "Priority: Balance & Calf Control",
        "label_th": "เป้าหมายหลัก: ฝึกการทรงตัวและน่อง",
        "unit": "",
    },
    "rom_pain_outer_range": {
        "label_en": "Pain at Initial / Outer Range",
        "label_th": "ปวดช่วงเริ่มขยับหรือช่วงองศาแรก",
        "unit": "",
    },
    "rom_pain_mid_range": {
        "label_en": "Pain in Mid-Range Arc",
        "label_th": "ปวดขณะงอหรือเหยียดช่วงกลาง",
        "unit": "",
    },
    "rom_pain_inner_range": {
        "label_en": "Pain in Inner / Near-Straight Range",
        "label_th": "ปวดช่วงเหยียดเข่าใกล้ตรงสุด",
        "unit": "",
    },
    "rom_pain_deep_flexion": {
        "label_en": "Pain in Deep Knee Flexion",
        "label_th": "ปวดขณะงอเข่าลึก",
        "unit": "",
    },
    "pt_pain_free_flex_limited": {
        "label_en": "Clinician Limited Pain-Free Flexion",
        "label_th": "มีการจำกัดมุมงอเข่าเพื่อไม่ให้ปวด",
        "unit": "",
    },
    "ctx_no_band_or_step": {
        "label_en": "Home Bodyweight / No Band or Step",
        "label_th": "ไม่มีอุปกรณ์ยางยืดหรือแท่นก้าว",
        "unit": "",
    },
    "ctx_avoid_standing": {
        "label_en": "Standing Position Restricted",
        "label_th": "หลีกเลี่ยงท่ายืนฝึก",
        "unit": "",
    },
    "ctx_avoid_supine": {
        "label_en": "Supine Lying Restricted",
        "label_th": "หลีกเลี่ยงท่านอนหงาย",
        "unit": "",
    },
    "ctx_avoid_prone": {
        "label_en": "Prone Lying Restricted",
        "label_th": "หลีกเลี่ยงท่านอนคว่ำ",
        "unit": "",
    },
    "pat_acute_swelling": {
        "label_en": "Acute Knee Swelling / Warmth",
        "label_th": "มีอาการเข่าบวม แดง หรืออุ่นร้อน",
        "unit": "",
    },
}

BINARY_FEATURES = {
    "pt_muscle_tight",
    "pt_func_pain_stairs",
    "pat_feel_sharp",
    "pat_feel_dull",
    "pat_feel_tight",
    "pt_pain_area_anterior",
    "pt_pain_area_medial",
    "pt_pain_area_lateral",
    "pt_pain_area_posterior",
    "pt_pain_area_diffuse",
    "pt_deformity_varus_valgus",
    "pt_deformity_flex_contracture",
    "pt_deformity_recurvatum",
    "pt_lld_significant",
    "pt_post_op_recent",
    "pt_priority_pain_relief",
    "pt_priority_rom_mobility",
    "pt_priority_quad_strength",
    "pt_priority_hip_hamstring",
    "pt_priority_functional_ckc",
    "pt_priority_balance",
    "rom_pain_outer_range",
    "rom_pain_mid_range",
    "rom_pain_inner_range",
    "rom_pain_deep_flexion",
    "pt_pain_free_flex_limited",
    "ctx_no_band_or_step",
    "ctx_avoid_standing",
    "ctx_avoid_supine",
    "ctx_avoid_prone",
    "pat_acute_swelling",
}


def get_missing_branch(feature: str) -> str:
    """
    Missing-aware safe routing when a clinician leaves an exam item blank:
    - pt_nprs: 'right' (if pain somehow missing, lean conservative/gentler)
    - pt_mmt_quad, pt_arom_flex, pt_prom_flex: 'left' (safe lower-capacity knee protection)
    - Secondary MMTs (hamstring/hip_abd/hip_ext/calf): 'right' (neutral, no unverified focal weakness diversion)
    - All binary abnormalities & priority flags: 'left' (0 = not reported / not selected)
    """
    if feature == "pt_nprs":
        return "right"
    if feature in ("pt_mmt_quad", "pt_arom_flex", "pt_prom_flex"):
        return "left"
    if feature in ("pt_mmt_hamstring", "pt_mmt_hip_abd", "pt_mmt_hip_ext", "pt_mmt_calf"):
        return "right"
    return "left"


def load_exercises() -> tuple[list[dict[str, Any]], dict[str, dict[str, Any]]]:
    with EXERCISES_PATH.open("r", encoding="utf-8") as f:
        payload = json.load(f)
    exercises = payload["exercises"]
    return exercises, {ex["id"]: ex for ex in exercises}


def load_cleared_rows(
    exercise_ids: list[str],
    csv_path: Path = CSV_PATH,
) -> tuple[int, list[dict[str, Any]]]:
    with csv_path.open("r", encoding="utf-8-sig", newline="") as f:
        raw_rows = list(csv.DictReader(f))

    cleared_samples: list[dict[str, Any]] = []
    for row in raw_rows:
        is_red_flag = (
            int(row["pat_fever"]) == 1
            or int(row["pat_night_pain"]) == 1
            or float(row["pt_nprs"]) >= 9
        )
        is_neuro = (
            int(row["pat_feel_numb"]) == 1
            or int(row["pat_feel_radiating"]) == 1
        )
        targets = tuple(
            int(row[f"y_{ex_id}"]) if f"y_{ex_id}" in row else 0
            for ex_id in exercise_ids
        )
        if is_red_flag or is_neuro or sum(targets) == 0:
            continue

        area = row["pt_pain_area"].strip().lower()
        features: dict[str, float] = {
            "pt_nprs": float(row["pt_nprs"]),
            "pt_mmt_quad": float(row["pt_mmt_quad"]),
            "pt_mmt_hamstring": float(row["pt_mmt_hamstring"]),
            "pt_mmt_hip_abd": float(row["pt_mmt_hip_abd"]),
            "pt_mmt_hip_ext": float(row["pt_mmt_hip_ext"]),
            "pt_mmt_calf": float(row["pt_mmt_calf"]),
            "pt_arom_flex": float(row["pt_arom_flex"]),
            "pt_prom_flex": float(row["pt_prom_flex"]),
            "pt_muscle_tight": float(row["pt_muscle_tight"]),
            "pt_func_pain_stairs": float(row["pt_func_pain_stairs"]),
            "pat_feel_sharp": float(row["pat_feel_sharp"]),
            "pat_feel_dull": float(row["pat_feel_dull"]),
            "pat_feel_tight": float(row["pat_feel_tight"]),
            "pt_deformity_varus_valgus": float(row["pt_deformity_varus_valgus"]),
            "pt_deformity_flex_contracture": float(row["pt_deformity_flex_contracture"]),
            "pt_deformity_recurvatum": float(row["pt_deformity_recurvatum"]),
            "pt_lld_significant": float(row["pt_lld_significant"]),
            "pt_post_op_recent": float(row["pt_post_op_recent"]),
            "pt_priority_pain_relief": float(row["pt_priority_pain_relief"]),
            "pt_priority_rom_mobility": float(row["pt_priority_rom_mobility"]),
            "pt_priority_quad_strength": float(row["pt_priority_quad_strength"]),
            "pt_priority_hip_hamstring": float(row["pt_priority_hip_hamstring"]),
            "pt_priority_functional_ckc": float(row["pt_priority_functional_ckc"]),
            "pt_priority_balance": float(row["pt_priority_balance"]),
            "rom_pain_outer_range": float(row.get("rom_pain_outer_range", 0)),
            "rom_pain_mid_range": float(row.get("rom_pain_mid_range", 0)),
            "rom_pain_inner_range": float(row.get("rom_pain_inner_range", 0)),
            "rom_pain_deep_flexion": float(row.get("rom_pain_deep_flexion", 0)),
            "pt_pain_free_flex_limited": float(row.get("pt_pain_free_flex_limited", 0)),
            "ctx_no_band_or_step": float(row.get("ctx_no_band_or_step", 0)),
            "ctx_avoid_standing": float(row.get("ctx_avoid_standing", 0)),
            "ctx_avoid_supine": float(row.get("ctx_avoid_supine", 0)),
            "ctx_avoid_prone": float(row.get("ctx_avoid_prone", 0)),
            "pat_acute_swelling": float(row.get("pat_acute_swelling", 0)),
        }
        for candidate_area in PAIN_AREAS:
            features[f"pt_pain_area_{candidate_area}"] = (
                1.0 if area == candidate_area else 0.0
            )

        cleared_samples.append(
            {
                "patient_id": int(row["patient_id"]),
                "pain_area": area,
                "features": features,
                "targets": targets,
            }
        )

    return len(raw_rows), cleared_samples


def multilabel_gini(samples: list[dict[str, Any]], num_targets: int) -> float:
    n = len(samples)
    if n == 0:
        return 0.0
    total = 0.0
    for j in range(num_targets):
        p1 = sum(sample["targets"][j] for sample in samples) / n
        total += 2.0 * p1 * (1.0 - p1)
    return total / num_targets


def format_threshold(value: float) -> str:
    if abs(value - round(value)) < 1e-9:
        return str(int(round(value)))
    return f"{value:g}"


def build_split_rationales(
    feature: str, threshold: float
) -> tuple[str, str, str, str]:
    meta = FEATURE_METADATA[feature]
    thr_str = format_threshold(threshold)
    unit = meta["unit"]

    if feature in BINARY_FEATURES:
        left_en = f"No {meta['label_en']} noted."
        left_th = f"ไม่พบ{meta['label_th']}"
        right_en = f"{meta['label_en']} is present."
        right_th = f"ตรวจพบ{meta['label_th']}"
        return left_en, left_th, right_en, right_th

    left_en = f"{meta['label_en']} is at or below {thr_str}{unit}."
    left_th = f"{meta['label_th']} อยู่ในเกณฑ์ไม่เกิน {thr_str}{unit}"
    right_en = f"{meta['label_en']} exceeds {thr_str}{unit}."
    right_th = f"{meta['label_th']} มากกว่าเกณฑ์ {thr_str}{unit}"
    return left_en, left_th, right_en, right_th


def build_ordered_fallbacks(
    primary_ids: list[str],
    samples: list[dict[str, Any]],
    exercises_by_id: dict[str, dict[str, Any]],
) -> list[str]:
    primary_set = set(primary_ids)
    has_anterior_pain = any(
        s["features"]["pt_pain_area_anterior"] > 0.5 for s in samples
    )

    tier3_pool = (
        [
            "ex_ckc_wall_mini_squat",
            "ex_ckc_high_chair_sit_to_stand",
            "ex_ckc_sit_to_stand",
            "ex_knee_terminal_ext_wall_press",
            "ex_balance_tandem_stand",
            "ex_balance_single_leg_stand",
            "ex_hip_marching_bridge",
        ]
        if has_anterior_pain
        else [
            "ex_ckc_wall_mini_squat",
            "ex_ckc_high_chair_sit_to_stand",
            "ex_ckc_sit_to_stand",
            "ex_knee_terminal_ext_wall_press",
            "ex_ckc_step_up_low",
            "ex_knee_terminal_ext_band",
            "ex_balance_tandem_stand",
            "ex_balance_single_leg_stand",
            "ex_hip_marching_bridge",
            "ex_hip_side_step_bodyweight",
        ]
    )
    tier2_pool = (
        [
            "ex_hip_glute_bridge",
            "ex_hip_clamshell",
            "ex_hip_sidelying_abd",
            "ex_hip_sidelying_add",
            "ex_hip_standing_abd",
            "ex_knee_slr",
            "ex_knee_standing_hamstring_curl",
            "ex_ankle_calf_raise",
            "ex_ckc_wall_iso_sit",
        ]
        if has_anterior_pain
        else [
            "ex_hip_glute_bridge",
            "ex_hip_clamshell",
            "ex_hip_sidelying_abd",
            "ex_hip_sidelying_add",
            "ex_hip_standing_abd",
            "ex_knee_slr",
            "ex_knee_saq",
            "ex_knee_laq_mid_range",
            "ex_knee_standing_hamstring_curl",
            "ex_ankle_calf_raise",
            "ex_ckc_wall_iso_sit",
        ]
    )
    tier1_pool = [
        "ex_ankle_pumps",
        "ex_knee_iso_quad",
        "ex_hip_glute_squeeze",
        "ex_knee_iso_hamstring",
        "ex_hip_iso_abd",
        "ex_hip_iso_add_squeeze",
        "ex_hip_supine_abd_slide",
        "ex_hip_sidelying_abd_bent",
        "ex_hip_sidelying_iso_add",
        "ex_knee_iso_quad_bent45",
        "ex_knee_seated_dangle",
        "ex_knee_seated_heel_slide",
        "ex_knee_heel_slide",
        "ex_stretch_hamstring_calf",
    ]

    max_primary_tier = max(
        (exercises_by_id[eid]["tier"] for eid in primary_ids), default=1
    )

    ordered: list[str] = []
    candidate_pools: list[list[str]] = []
    if max_primary_tier >= 3:
        candidate_pools.extend([tier3_pool, tier2_pool, tier1_pool])
    elif max_primary_tier == 2:
        candidate_pools.extend([tier2_pool, tier1_pool])
    else:
        candidate_pools.append(tier1_pool)

    for pool in candidate_pools:
        for ex_id in pool:
            if ex_id not in primary_set and ex_id not in ordered:
                ordered.append(ex_id)
    return ordered


def build_leaf_summaries(
    primary_ids: list[str],
    exercises_by_id: dict[str, dict[str, Any]],
) -> tuple[str, str]:
    tiers = sorted({exercises_by_id[eid]["tier"] for eid in primary_ids})
    tier_text_en = (
        f"Tier {tiers[0]}" if len(tiers) == 1 else f"Tier {tiers[0]}–{tiers[-1]}"
    )
    tier_text_th = (
        f"ระดับ {tiers[0]}" if len(tiers) == 1 else f"ระดับ {tiers[0]}–{tiers[-1]}"
    )
    names_en = ", ".join(exercises_by_id[eid]["name_en"] for eid in primary_ids)
    names_th = ", ".join(exercises_by_id[eid]["name_th"] for eid in primary_ids)

    summary_en = f"Recommended ({tier_text_en}): {names_en}."
    summary_th = f"ท่าที่แนะนำ ({tier_text_th}): {names_th}"
    return summary_en, summary_th


def train_tree() -> dict[str, Any]:
    exercises, exercises_by_id = load_exercises()
    exercise_ids = [ex["id"] for ex in exercises]
    total_rows, cleared_samples = load_cleared_rows(exercise_ids)
    num_targets = len(exercise_ids)

    nodes: dict[str, dict[str, Any]] = {}
    counters = {"split": 0, "leaf": 0}

    def make_leaf(samples: list[dict[str, Any]], parent_gini: float) -> str:
        leaf_id = f"leaf_{counters['leaf']}"
        counters["leaf"] += 1
        primary_ids = [
            exercise_ids[j]
            for j in range(num_targets)
            if sum(s["targets"][j] for s in samples) * 2 >= len(samples)
        ]
        fallback_ids = build_ordered_fallbacks(primary_ids, samples, exercises_by_id)
        summary_en, summary_th = build_leaf_summaries(primary_ids, exercises_by_id)
        nodes[leaf_id] = {
            "node_id": leaf_id,
            "type": "leaf",
            "sample_count": len(samples),
            "sample_patient_ids": [s["patient_id"] for s in samples],
            "gini_impurity": round(parent_gini, 6),
            "clinical_summary_en": summary_en,
            "clinical_summary_th": summary_th,
            "primary_exercise_ids": primary_ids,
            "fallback_exercise_ids": fallback_ids,
        }
        return leaf_id

    def build_node(samples: list[dict[str, Any]]) -> str:
        unique_targets = {s["targets"] for s in samples}
        parent_gini = multilabel_gini(samples, num_targets)

        if len(unique_targets) <= 1 or len(samples) <= 1:
            return make_leaf(samples, parent_gini)

        best_candidate: tuple[
            float, int, float, str, list[dict[str, Any]], list[dict[str, Any]]
        ] | None = None
        n = len(samples)

        for feat_idx, feature in enumerate(FEATURES):
            values = sorted({s["features"][feature] for s in samples})
            for i in range(len(values) - 1):
                threshold = (values[i] + values[i + 1]) / 2.0
                left_samples = [
                    s for s in samples if s["features"][feature] <= threshold
                ]
                right_samples = [
                    s for s in samples if s["features"][feature] > threshold
                ]
                if not left_samples or not right_samples:
                    continue
                weighted_gini = (
                    (len(left_samples) / n) * multilabel_gini(left_samples, num_targets)
                    + (len(right_samples) / n)
                    * multilabel_gini(right_samples, num_targets)
                )
                gain = parent_gini - weighted_gini

                if best_candidate is None:
                    best_candidate = (
                        gain,
                        feat_idx,
                        threshold,
                        feature,
                        left_samples,
                        right_samples,
                    )
                else:
                    best_gain, best_feat_idx, best_thr, *_ = best_candidate
                    if gain > best_gain + 1e-12 or (
                        abs(gain - best_gain) <= 1e-12
                        and (feat_idx, threshold) < (best_feat_idx, best_thr)
                    ):
                        best_candidate = (
                            gain,
                            feat_idx,
                            threshold,
                            feature,
                            left_samples,
                            right_samples,
                        )

        if best_candidate is None or best_candidate[0] <= 1e-12:
            return make_leaf(samples, parent_gini)

        gain, _, threshold, feature, left_samples, right_samples = best_candidate
        node_id = f"node_{counters['split']}"
        counters["split"] += 1

        left_id = build_node(left_samples)
        right_id = build_node(right_samples)
        left_en, left_th, right_en, right_th = build_split_rationales(
            feature, threshold
        )
        meta = FEATURE_METADATA[feature]

        nodes[node_id] = {
            "node_id": node_id,
            "type": "split",
            "feature": feature,
            "feature_label_en": meta["label_en"],
            "feature_label_th": meta["label_th"],
            "operator": "<=",
            "threshold": round(threshold, 6),
            "left": left_id,
            "right": right_id,
            "missing_branch": get_missing_branch(feature),
            "sample_count": n,
            "gini_impurity": round(parent_gini, 6),
            "impurity_gain": round(gain, 6),
            "rationale_left_en": left_en,
            "rationale_left_th": left_th,
            "rationale_right_en": right_en,
            "rationale_right_th": right_th,
        }
        return node_id

    root_node_id = build_node(cleared_samples)

    ordered_nodes: dict[str, dict[str, Any]] = {}
    queue = [root_node_id]
    while queue:
        nid = queue.pop(0)
        node = nodes[nid]
        ordered_nodes[nid] = node
        if node["type"] == "split":
            queue.append(node["left"])
            queue.append(node["right"])

    return {
        "model_id": "knee_oa_cart_multilabel_clinical_v4",
        "condition": "Knee Osteoarthritis (Knee OA)",
        "version": "4.0.0",
        "trained_from": "packages/core-engine/data/knee_hep_xy_train_v4.csv (preserving v3 and knee_hep_xy_train.csv)",
        "algorithm": "Missing-Aware CART Multi-Label Decision Tree (mean binary Gini impurity across 41 y_ex_* targets)",
        "total_dataset_rows": total_rows,
        "cleared_training_samples": len(cleared_samples),
        "description_en": (
            f"Missing-aware CART Multi-Label Decision Tree trained on {total_rows} clinical profiles "
            "across all 41 Isolated & Compound exercises and 39 features including multi-muscle MMT, "
            "deformities, LLD, post-op status, priorities, ROM pain ranges, flexion cap, home equipment, "
            "position limits, acute swelling, and NPRS 7–8 gentle trial profiles."
        ),
        "description_th": (
            f"ต้นไม้ตัดสินใจแบบ CART Multi-Label รุ่นที่ 4 เทรนจาก {total_rows} กรณีตัวอย่าง "
            "ครอบคลุมครบ 41 ท่าออกกำลังกาย และ 39 ปัจจัยทางคลินิก ทั้งกล้ามเนื้อ 5 กลุ่ม ความผิดรูป ความยาวขา "
            "หลังผ่าตัด เป้าหมายการรักษา ช่วงมุมข้อที่เจ็บ อุปกรณ์ในบ้าน ข้อจำกัดท่าทาง อาการเข่าบวม "
            "และแนวทางคัดท่าเบาสำหรับผู้ป่วยปวดระดับ 7–8 ที่ไม่เจ็บช่วงองศาแรก"
        ),
        "features": FEATURES,
        "root_node_id": root_node_id,
        "nodes": ordered_nodes,
    }


def verify_model(model: dict[str, Any]) -> None:
    with EXERCISES_PATH.open("r", encoding="utf-8") as f:
        ex_ids = [ex["id"] for ex in json.load(f)["exercises"]]

    def predict(fv: dict[str, float | None]) -> list[str]:
        cur = model["root_node_id"]
        while True:
            node = model["nodes"][cur]
            if node["type"] == "leaf":
                return list(node["primary_exercise_ids"])
            val = fv.get(node["feature"])
            if val is None:
                go_left = node.get("missing_branch", "left") == "left"
            else:
                go_left = val <= node["threshold"]
            cur = node["left"] if go_left else node["right"]

    # 1. Verify all cleared v4 rows match 100%
    _, cleared_v4 = load_cleared_rows(ex_ids, CSV_PATH)
    for sample in cleared_v4:
        pred = sorted(predict(sample["features"]))
        expected = sorted(
            ex_ids[j] for j in range(len(ex_ids)) if sample["targets"][j] == 1
        )
        assert pred == expected, (
            f"v4 mismatch patient_id={sample['patient_id']}: pred={pred} expected={expected}"
        )

    # 2. Verify all 36 cleared rows of v3 CSV with v4 fields set to 0
    _, cleared_v3 = load_cleared_rows(ex_ids, V3_CSV_PATH)
    for sample in cleared_v3:
        pred = sorted(predict(sample["features"]))
        expected = sorted(
            ex_ids[j] for j in range(len(ex_ids)) if sample["targets"][j] == 1
        )
        assert pred == expected, (
            f"v3 mismatch patient_id={sample['patient_id']}: pred={pred} expected={expected}"
        )

    # 3. Verify all 17 cleared rows of ORIGINAL knee_hep_xy_train.csv when new fields are None (blank!)
    with ORIG_CSV_PATH.open("r", encoding="utf-8-sig", newline="") as f:
        orig_rows = list(csv.DictReader(f))
    for row in orig_rows:
        if (
            int(row["pat_fever"]) == 1
            or int(row["pat_night_pain"]) == 1
            or float(row["pt_nprs"]) >= 7
            or int(row["pat_feel_numb"]) == 1
            or int(row["pat_feel_radiating"]) == 1
        ):
            continue
        area = row["pt_pain_area"].strip().lower()
        fv: dict[str, float | None] = {
            "pt_nprs": float(row["pt_nprs"]),
            "pt_mmt_quad": float(row["pt_mmt_quad"]),
            "pt_mmt_hamstring": None,
            "pt_mmt_hip_abd": None,
            "pt_mmt_hip_ext": None,
            "pt_mmt_calf": None,
            "pt_arom_flex": float(row["pt_arom_flex"]),
            "pt_prom_flex": float(row["pt_prom_flex"]),
            "pt_muscle_tight": float(row["pt_muscle_tight"]),
            "pt_func_pain_stairs": float(row["pt_func_pain_stairs"]),
            "pat_feel_sharp": float(row["pat_feel_sharp"]),
            "pat_feel_dull": float(row["pat_feel_dull"]),
            "pat_feel_tight": float(row["pat_feel_tight"]),
            "pt_deformity_varus_valgus": 0.0,
            "pt_deformity_flex_contracture": 0.0,
            "pt_deformity_recurvatum": 0.0,
            "pt_lld_significant": 0.0,
            "pt_post_op_recent": 0.0,
            "pt_priority_pain_relief": 0.0,
            "pt_priority_rom_mobility": 0.0,
            "pt_priority_quad_strength": 0.0,
            "pt_priority_hip_hamstring": 0.0,
            "pt_priority_functional_ckc": 0.0,
            "pt_priority_balance": 0.0,
            "rom_pain_outer_range": 0.0,
            "rom_pain_mid_range": 0.0,
            "rom_pain_inner_range": 0.0,
            "rom_pain_deep_flexion": 0.0,
            "pt_pain_free_flex_limited": 0.0,
            "ctx_no_band_or_step": 0.0,
            "ctx_avoid_standing": 0.0,
            "ctx_avoid_supine": 0.0,
            "ctx_avoid_prone": 0.0,
            "pat_acute_swelling": 0.0,
        }
        for candidate_area in PAIN_AREAS:
            fv[f"pt_pain_area_{candidate_area}"] = 1.0 if area == candidate_area else 0.0
        pred = sorted(predict(fv))
        expected = sorted(
            ex_id for ex_id in ex_ids[:14] if int(row[f"y_{ex_id}"]) == 1
        )
        assert pred == expected, (
            f"Original CSV mismatch patient_id={row['patient_id']}: pred={pred} expected={expected}"
        )

    # 4. Verify all 41 exercises are covered across leaves
    covered = set()
    for node in model["nodes"].values():
        if node["type"] == "leaf":
            covered.update(node["primary_exercise_ids"])
    assert len(covered) == 41, f"Only covered {len(covered)}/41: {set(ex_ids) - covered}"


def main() -> None:
    model = train_tree()
    verify_model(model)
    OUTPUT_MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT_MODEL_PATH.open("w", encoding="utf-8") as f:
        json.dump(model, f, ensure_ascii=False, indent=2)
        f.write("\n")

    splits = sum(1 for n in model["nodes"].values() if n["type"] == "split")
    leaves = sum(1 for n in model["nodes"].values() if n["type"] == "leaf")
    print(
        f"Trained & verified CART v4 tree ({model['model_id']}) from {CSV_PATH.name}: "
        f"{model['cleared_training_samples']} cleared samples -> "
        f"{splits} split nodes, {leaves} pure leaves (41/41 exercises covered, 100% v3 + original CSV match) -> {OUTPUT_MODEL_PATH}"
    )


if __name__ == "__main__":
    main()
