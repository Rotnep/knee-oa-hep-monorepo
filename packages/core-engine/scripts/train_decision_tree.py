#!/usr/bin/env python3
"""
Pure-Python CART Multi-Label Decision Tree trainer for @knee-oa/core-engine.

Trains over the cleared clinical rows of packages/core-engine/data/knee_hep_xy_train.csv
(pat_fever == 0 and pat_night_pain == 0 and pt_nprs < 7 and pat_feel_numb == 0 and pat_feel_radiating == 0)
using mean binary Gini impurity across all 14 y_ex_* exercise targets, and writes
packages/core-engine/src/decision_tree_model.json.
"""

from __future__ import annotations

import csv
import json
from pathlib import Path
from typing import Any

PACKAGE_DIR = Path(__file__).resolve().parent.parent
CSV_PATH = PACKAGE_DIR / "data" / "knee_hep_xy_train.csv"
EXERCISES_PATH = PACKAGE_DIR / "src" / "exercises.json"
OUTPUT_MODEL_PATH = PACKAGE_DIR / "src" / "decision_tree_model.json"

PAIN_AREAS = ("anterior", "medial", "lateral", "posterior", "diffuse")

FEATURES = [
    "pt_nprs",
    "pt_mmt_quad",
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
]

FEATURE_METADATA: dict[str, dict[str, str]] = {
    "pt_nprs": {
        "label_en": "Daily Pain Intensity (NPRS 0-10)",
        "label_th": "ระดับความปวดวันนี้ (NPRS 0-10)",
        "unit": "/10",
    },
    "pt_mmt_quad": {
        "label_en": "Quadriceps MMT Strength (0-5)",
        "label_th": "กำลังกล้ามเนื้อต้นขาด้านหน้า (MMT 0-5)",
        "unit": "/5",
    },
    "pt_arom_flex": {
        "label_en": "Active Knee Flexion AROM (deg)",
        "label_th": "องศางอเข่าด้วยตัวเอง (AROM)",
        "unit": "°",
    },
    "pt_prom_flex": {
        "label_en": "Passive Knee Flexion PROM (deg)",
        "label_th": "องศางอเข่าแบบผู้ตรวจช่วยขยับ (PROM)",
        "unit": "°",
    },
    "pt_muscle_tight": {
        "label_en": "Surrounding Muscle Tightness (0/1)",
        "label_th": "ความตึงตัวของกล้ามเนื้อรอบเข่า (0/1)",
        "unit": "",
    },
    "pt_func_pain_stairs": {
        "label_en": "Functional Pain During Stairs (0/1)",
        "label_th": "ความปวดขณะขึ้น-ลงบันได (0/1)",
        "unit": "",
    },
    "pat_feel_sharp": {
        "label_en": "Sharp Pain Quality (0/1)",
        "label_th": "อาการปวดแปล๊บๆ (0/1)",
        "unit": "",
    },
    "pat_feel_dull": {
        "label_en": "Dull / Aching Pain Quality (0/1)",
        "label_th": "อาการปวดตื้อๆ (0/1)",
        "unit": "",
    },
    "pat_feel_tight": {
        "label_en": "Tightness Symptom Quality (0/1)",
        "label_th": "ความรู้สึกตึงข้อเข่า (0/1)",
        "unit": "",
    },
    "pt_pain_area_anterior": {
        "label_en": "Anterior Knee Pain Area (0/1)",
        "label_th": "อาการปวดบริเวณด้านหน้าเข่า (0/1)",
        "unit": "",
    },
    "pt_pain_area_medial": {
        "label_en": "Medial Knee Pain Area (0/1)",
        "label_th": "อาการปวดบริเวณด้านในเข่า (0/1)",
        "unit": "",
    },
    "pt_pain_area_lateral": {
        "label_en": "Lateral Knee Pain Area (0/1)",
        "label_th": "อาการปวดบริเวณด้านนอกเข่า (0/1)",
        "unit": "",
    },
    "pt_pain_area_posterior": {
        "label_en": "Posterior Knee Pain Area (0/1)",
        "label_th": "อาการปวดบริเวณด้านหลังเข่า (0/1)",
        "unit": "",
    },
    "pt_pain_area_diffuse": {
        "label_en": "Diffuse Knee Pain Area (0/1)",
        "label_th": "อาการปวดทั่วทั้งเข่า (0/1)",
        "unit": "",
    },
}


def load_exercises() -> tuple[list[dict[str, Any]], dict[str, dict[str, Any]]]:
    with EXERCISES_PATH.open("r", encoding="utf-8") as f:
        payload = json.load(f)
    exercises = payload["exercises"]
    return exercises, {ex["id"]: ex for ex in exercises}


def load_cleared_rows(
    exercise_ids: list[str],
) -> tuple[int, list[dict[str, Any]]]:
    with CSV_PATH.open("r", encoding="utf-8-sig", newline="") as f:
        raw_rows = list(csv.DictReader(f))

    cleared_samples: list[dict[str, Any]] = []
    for row in raw_rows:
        is_red_flag = (
            int(row["pat_fever"]) == 1
            or int(row["pat_night_pain"]) == 1
            or float(row["pt_nprs"]) >= 7
        )
        is_neuro = (
            int(row["pat_feel_numb"]) == 1
            or int(row["pat_feel_radiating"]) == 1
        )
        if is_red_flag or is_neuro:
            continue

        area = row["pt_pain_area"].strip().lower()
        features: dict[str, float] = {
            "pt_nprs": float(row["pt_nprs"]),
            "pt_mmt_quad": float(row["pt_mmt_quad"]),
            "pt_arom_flex": float(row["pt_arom_flex"]),
            "pt_prom_flex": float(row["pt_prom_flex"]),
            "pt_muscle_tight": float(row["pt_muscle_tight"]),
            "pt_func_pain_stairs": float(row["pt_func_pain_stairs"]),
            "pat_feel_sharp": float(row["pat_feel_sharp"]),
            "pat_feel_dull": float(row["pat_feel_dull"]),
            "pat_feel_tight": float(row["pat_feel_tight"]),
        }
        for candidate_area in PAIN_AREAS:
            features[f"pt_pain_area_{candidate_area}"] = (
                1.0 if area == candidate_area else 0.0
            )

        targets = tuple(int(row[f"y_{ex_id}"]) for ex_id in exercise_ids)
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
    feature: str, threshold: float, left_n: int, right_n: int
) -> tuple[str, str, str, str]:
    meta = FEATURE_METADATA[feature]
    thr_str = format_threshold(threshold)
    unit = meta["unit"]

    if feature.startswith("pt_pain_area_") or feature.startswith("pat_feel_") or feature in (
        "pt_muscle_tight",
        "pt_func_pain_stairs",
    ):
        left_en = (
            f"{meta['label_en']} is absent (<= {thr_str}); route to left branch "
            f"({left_n} training case{'s' if left_n != 1 else ''})."
        )
        left_th = (
            f"ไม่พบ {meta['label_th']} (<= {thr_str}) จึงเข้าสู่แขนงซ้าย"
        )
        right_en = (
            f"{meta['label_en']} is present (> {thr_str}); route to right branch "
            f"({right_n} training case{'s' if right_n != 1 else ''})."
        )
        right_th = (
            f"พบ {meta['label_th']} (> {thr_str}) จึงเข้าสู่แขนงขวา"
        )
        return left_en, left_th, right_en, right_th

    left_en = (
        f"{meta['label_en']} <= {thr_str}{unit}; route to left branch "
        f"({left_n} training case{'s' if left_n != 1 else ''})."
    )
    left_th = (
        f"{meta['label_th']} <= {thr_str}{unit} จึงเข้าสู่แขนงซ้าย"
    )
    right_en = (
        f"{meta['label_en']} > {thr_str}{unit}; route to right branch "
        f"({right_n} training case{'s' if right_n != 1 else ''})."
    )
    right_th = (
        f"{meta['label_th']} > {thr_str}{unit} จึงเข้าสู่แขนงขวา"
    )
    return left_en, left_th, right_en, right_th


def build_ordered_fallbacks(
    primary_ids: list[str],
    samples: list[dict[str, Any]],
    exercises_by_id: dict[str, dict[str, Any]],
) -> list[str]:
    """
    Build clinically ordered lower-tier fallback IDs so max_allowed_tier regression
    always fills 2-3 safe exercises strictly below or at the clinician ceiling.
    """
    primary_set = set(primary_ids)
    has_anterior_pain = any(
        s["features"]["pt_pain_area_anterior"] > 0.5 for s in samples
    )

    tier3_pool = (
        [
            "ex_ckc_wall_mini_squat",
            "ex_ckc_sit_to_stand",
            "ex_balance_tandem_stand",
        ]
        if has_anterior_pain
        else [
            "ex_ckc_wall_mini_squat",
            "ex_ckc_sit_to_stand",
            "ex_ckc_step_up_low",
            "ex_balance_tandem_stand",
        ]
    )
    tier2_pool = (
        [
            "ex_hip_glute_bridge",
            "ex_hip_clamshell",
            "ex_knee_slr",
        ]
        if has_anterior_pain
        else [
            "ex_hip_glute_bridge",
            "ex_hip_clamshell",
            "ex_knee_slr",
            "ex_knee_saq",
        ]
    )
    tier1_pool = [
        "ex_knee_iso_quad",
        "ex_hip_iso_abd",
        "ex_knee_seated_dangle",
        "ex_knee_heel_slide",
    ]

    max_primary_tier = max(
        (exercises_by_id[eid]["tier"] for eid in primary_ids), default=1
    )

    ordered: list[str] = []
    candidate_pools: list[list[str]] = []
    if max_primary_tier >= 4:
        candidate_pools.extend([tier3_pool, tier2_pool, tier1_pool])
    elif max_primary_tier == 3:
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
    samples: list[dict[str, Any]],
    exercises_by_id: dict[str, dict[str, Any]],
) -> tuple[str, str]:
    tiers = sorted({exercises_by_id[eid]["tier"] for eid in primary_ids})
    tier_text_en = (
        f"Tier {tiers[0]}" if len(tiers) == 1 else f"Tier {tiers[0]}-{tiers[-1]}"
    )
    tier_text_th = (
        f"ระดับ {tiers[0]}" if len(tiers) == 1 else f"ระดับ {tiers[0]}-{tiers[-1]}"
    )
    names_en = ", ".join(exercises_by_id[eid]["name_en"] for eid in primary_ids)
    names_th = ", ".join(exercises_by_id[eid]["name_th"] for eid in primary_ids)
    pids = ", ".join(str(s["patient_id"]) for s in samples)

    summary_en = f"CART pure leaf (CSV patient_id [{pids}], {tier_text_en}): {names_en}."
    summary_th = f"ผลลัพธ์จากต้นไม้ตัดสินใจ ({tier_text_th}): {names_th}"
    return summary_en, summary_th


def train_tree() -> dict[str, Any]:
    exercises, exercises_by_id = load_exercises()
    exercise_ids = [ex["id"] for ex in exercises]
    total_rows, cleared_samples = load_cleared_rows(exercise_ids)
    num_targets = len(exercise_ids)

    nodes: dict[str, dict[str, Any]] = {}
    counters = {"split": 0, "leaf": 0}

    def build_node(samples: list[dict[str, Any]]) -> str:
        unique_targets = {s["targets"] for s in samples}
        parent_gini = multilabel_gini(samples, num_targets)

        if len(unique_targets) <= 1 or len(samples) <= 1:
            leaf_id = f"leaf_{counters['leaf']}"
            counters["leaf"] += 1
            # Mean target >= 0.5 (exact 1.0 on pure leaves)
            primary_ids = [
                exercise_ids[j]
                for j in range(num_targets)
                if sum(s["targets"][j] for s in samples) * 2 >= len(samples)
            ]
            fallback_ids = build_ordered_fallbacks(
                primary_ids, samples, exercises_by_id
            )
            summary_en, summary_th = build_leaf_summaries(
                primary_ids, samples, exercises_by_id
            )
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
            leaf_id = f"leaf_{counters['leaf']}"
            counters["leaf"] += 1
            primary_ids = [
                exercise_ids[j]
                for j in range(num_targets)
                if sum(s["targets"][j] for s in samples) * 2 >= len(samples)
            ]
            fallback_ids = build_ordered_fallbacks(
                primary_ids, samples, exercises_by_id
            )
            summary_en, summary_th = build_leaf_summaries(
                primary_ids, samples, exercises_by_id
            )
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

        gain, _, threshold, feature, left_samples, right_samples = best_candidate
        node_id = f"node_{counters['split']}"
        counters["split"] += 1

        left_id = build_node(left_samples)
        right_id = build_node(right_samples)
        left_en, left_th, right_en, right_th = build_split_rationales(
            feature, threshold, len(left_samples), len(right_samples)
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

    # Order nodes cleanly from root to leaves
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
        "model_id": "knee_oa_cart_multilabel_knee_hep_xy_train_v2",
        "condition": "Knee Osteoarthritis (Knee OA)",
        "version": "2.0.0",
        "trained_from": "packages/core-engine/data/knee_hep_xy_train.csv",
        "algorithm": "CART Multi-Label Decision Tree (mean binary Gini impurity across 14 y_ex_* targets)",
        "total_dataset_rows": total_rows,
        "cleared_training_samples": len(cleared_samples),
        "description_en": (
            "CART Multi-Label Decision Tree trained on the 17 Stage-1-cleared rows of "
            "knee_hep_xy_train.csv across all 14 OARSI/JOSPT Knee OA exercises."
        ),
        "description_th": (
            "ต้นไม้ตัดสินใจแบบ CART Multi-Label ที่เทรนจากชุดข้อมูล knee_hep_xy_train.csv "
            "(17 รายที่ผ่านการคัดกรอง Stage 1) ครอบคลุมท่าออกกำลังกายทั้ง 14 ท่า"
        ),
        "features": FEATURES,
        "root_node_id": root_node_id,
        "nodes": ordered_nodes,
    }


def main() -> None:
    model = train_tree()
    OUTPUT_MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT_MODEL_PATH.open("w", encoding="utf-8") as f:
        json.dump(model, f, ensure_ascii=False, indent=2)
        f.write("\n")

    splits = sum(1 for n in model["nodes"].values() if n["type"] == "split")
    leaves = sum(1 for n in model["nodes"].values() if n["type"] == "leaf")
    print(
        f"Trained CART tree ({model['model_id']}) from {CSV_PATH.name}: "
        f"{model['cleared_training_samples']} cleared samples -> "
        f"{splits} split nodes, {leaves} pure leaves -> {OUTPUT_MODEL_PATH}"
    )


if __name__ == "__main__":
    main()
