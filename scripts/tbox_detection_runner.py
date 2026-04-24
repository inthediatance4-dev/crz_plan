import importlib.util
import json
import os
import re
import sys
from datetime import datetime


def load_detector(script_path):
    spec = importlib.util.spec_from_file_location("tbox_detection_source", script_path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load detection script: {script_path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def confidence_rank(label):
    text = str(label or "")
    if "高" in text or "气囊" in text:
        return 3
    if "中" in text:
        return 2
    if "低" in text:
        return 1
    return 0


def safe_number(value, default=0):
    try:
        if value is None:
            return default
        return float(value)
    except Exception:
        return default


def artifact_stem(value, fallback="analysis"):
    stem = os.path.splitext(os.path.basename(str(value)))[0]
    stem = re.sub(r"[^A-Za-z0-9._-]+", "-", stem).strip("-._")
    stem = re.sub(r"-{2,}", "-", stem)
    return stem or fallback


def artifact_base(input_path, vehicle_model=""):
    if vehicle_model and str(vehicle_model).strip():
        project_name = re.sub(r"[\\/]+", "-", str(vehicle_model).strip())
        return artifact_stem(project_name, fallback="vehicle-project")
    return artifact_stem(input_path)


def display_source_name(input_path, vehicle_model=""):
    project = str(vehicle_model or "").strip()
    if project:
        return project
    return os.path.basename(str(input_path)) or "uploaded-log"


def load_model_payload(path):
    if not path:
        return None
    try:
        with open(path, encoding="utf-8") as handle:
            return json.load(handle)
    except (FileNotFoundError, json.JSONDecodeError, OSError, TypeError, ValueError):
        return None


def merge_alpha_models(model_payloads, vehicle_model=""):
    usable = [payload for payload in model_payloads if payload]
    if not usable:
        return None

    weighted_alpha = 0.0
    total_precision = 0.0
    total_anchors = 0
    source_files = []
    merged_models = []

    for index, payload in enumerate(usable, 1):
        anchors = int(safe_number(payload.get("n_anchors"), 0))
        alpha = min(0.60, max(0.02, safe_number(payload.get("alpha"), 0.13)))
        p_value = min(10.0, max(0.005, safe_number(payload.get("P"), 1.0)))
        precision = 1.0 / p_value
        weighted_alpha += alpha * precision
        total_precision += precision
        total_anchors += anchors
        source_files.extend(payload.get("source_files") or [])
        merged_models.append({
            "index": index,
            "alpha": alpha,
            "P": p_value,
            "precision": precision,
            "n_anchors": anchors,
            "vehicle_model": payload.get("vehicle_model") or payload.get("vehicleModel") or ""
        })

    if total_precision <= 0:
        return None

    return {
        "alpha": round(weighted_alpha / total_precision, 6),
        "P": round(1.0 / total_precision, 8),
        "n_anchors": total_anchors,
        "last_updated": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "source_files": source_files[-80:],
        "vehicle_model": vehicle_model,
        "merged_models": merged_models
    }

def build_model_payload(model, vehicle_model="", source_files=None, merged_models=None):
    existing_sources = list(getattr(model, "source_files", []) or [])
    for source in source_files or []:
        if source not in existing_sources:
            existing_sources.append(source)
    return {
        "alpha": round(float(getattr(model, "alpha", 0.13)), 6),
        "P": round(float(getattr(model, "P", 1.0)), 8),
        "n_anchors": int(getattr(model, "n_anchors", 0)),
        "last_updated": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "source_files": existing_sources[-80:],
        "vehicle_model": vehicle_model,
        "merged_models": merged_models or []
    }


def model_from_payload(detector, payload):
    model = detector.AlphaModel.default()
    if not payload:
        return model
    model.alpha = min(0.60, max(0.02, safe_number(payload.get("alpha"), model.alpha)))
    model.P = min(10.0, max(0.005, safe_number(payload.get("P"), model.P)))
    model.n_anchors = int(safe_number(payload.get("n_anchors"), model.n_anchors))
    model.last_updated = payload.get("last_updated")
    model.source_files = list(payload.get("source_files") or [])
    return model


def save_payload(payload, path):
    with open(path, "w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False, indent=2)


def plot_alpha_convergence_ascii(detector, trip_diagnostics, out_path):
    plt = detector.plt
    alpha_init = float(getattr(detector, "ALPHA_INIT", 0.13))
    alpha_min = float(getattr(detector, "ALPHA_MIN", 0.02))
    alpha_max = float(getattr(detector, "ALPHA_MAX", 0.60))

    fig, axes = plt.subplots(1, 2, figsize=(14, 5))
    fig.suptitle("Adaptive Alpha Convergence Analysis", fontsize=13, fontweight="bold")

    colors = ["#2980B9", "#E74C3C", "#27AE60", "#8E44AD", "#E67E22", "#16A085"]
    ax0, ax1 = axes

    for index, diag in enumerate(trip_diagnostics or []):
        history = diag.get("alpha_history") or []
        if not history:
            continue
        ax0.plot(
            [point[0] for point in history],
            [point[1] for point in history],
            marker="o",
            markersize=4,
            linewidth=1.5,
            color=colors[index % len(colors)],
            label=f"Trip {index + 1} [{str(diag.get('source', ''))[:20]}]",
        )

    ax0.axhline(alpha_init, color="gray", linewidth=1.5, linestyle="--", label=f"alpha0={alpha_init}")
    ax0.axhline(alpha_min, color="#BDC3C7", linewidth=1, linestyle=":")
    ax0.axhline(alpha_max, color="#BDC3C7", linewidth=1, linestyle=":", label="Physical bounds")
    ax0.set_xlabel("Data Point Index", fontsize=10)
    ax0.set_ylabel("Alpha Value (m/s per bar*s)", fontsize=10)
    ax0.set_title("Alpha Online Update History\n(Each point = anchor event)", fontsize=11)
    ax0.legend(fontsize=8)
    ax0.grid(True, alpha=0.3)
    ax0.set_ylim(0, alpha_max * 1.15)

    finals = [diag.get("alpha_final") for diag in (trip_diagnostics or []) if diag.get("alpha_final") is not None]
    anchors = [diag.get("n_anchors", 0) for diag in (trip_diagnostics or []) if diag.get("alpha_final") is not None]
    if finals:
        scatter = ax1.scatter(anchors, finals, s=80, c=range(len(finals)), cmap="viridis", zorder=5)
        for index, (anchor_count, final_alpha) in enumerate(zip(anchors, finals)):
            ax1.annotate(
                f"T{index + 1}",
                (anchor_count, final_alpha),
                fontsize=8,
                ha="left",
                xytext=(3, 3),
                textcoords="offset points",
            )
        plt.colorbar(scatter, ax=ax1, label="Trip index")
    else:
        ax1.text(
            0.5,
            0.5,
            "No trip diagnostics available",
            ha="center",
            va="center",
            transform=ax1.transAxes,
            color="#7F8C8D",
            fontsize=11,
        )

    ax1.axhline(alpha_init, color="gray", linestyle="--", label=f"alpha0={alpha_init}")
    ax1.set_xlabel("Number of Anchor Events", fontsize=10)
    ax1.set_ylabel("Final Alpha Value", fontsize=10)
    ax1.set_title("Alpha Convergence vs. Anchor Count", fontsize=11)
    ax1.legend(fontsize=9)
    ax1.grid(True, alpha=0.3)

    plt.tight_layout()
    plt.savefig(out_path, dpi=160, bbox_inches="tight")
    plt.close()


def main():
    if len(sys.argv) < 4:
        raise SystemExit(
            "Usage: tbox_detection_runner.py <new_detection.py> <input-file> <output-dir> "
            "[history-model] [vehicle-model] [merge-enabled] [merge-model-paths-json]"
        )

    script_path = os.path.abspath(sys.argv[1])
    input_path = os.path.abspath(sys.argv[2])
    output_dir = os.path.abspath(sys.argv[3])
    history_model_path = os.path.abspath(sys.argv[4]) if len(sys.argv) > 4 and sys.argv[4] else ""
    vehicle_model = sys.argv[5] if len(sys.argv) > 5 else ""
    merge_enabled = len(sys.argv) > 6 and sys.argv[6] == "1"
    merge_model_paths = json.loads(sys.argv[7]) if len(sys.argv) > 7 and sys.argv[7] else []
    os.makedirs(output_dir, exist_ok=True)

    detector = load_detector(script_path)
    history_payload = load_model_payload(history_model_path) if history_model_path else None
    merge_payloads = [load_model_payload(model_path) for model_path in merge_model_paths if model_path]
    merged_payload = None

    if merge_enabled and merge_payloads:
        merged_payload = merge_alpha_models(
            ([history_payload] if history_payload else []) + merge_payloads,
            vehicle_model=vehicle_model
        )

    model = model_from_payload(detector, merged_payload or history_payload)

    source_name = display_source_name(input_path, vehicle_model)
    df = detector.load_all([input_path])
    if "source" in df.columns:
        df["source"] = source_name
    imr_ts, trip_diags = detector.detect_imr_anomalies_full(df, model=model)
    motion_ts = detector.detect_motion_anomalies(df)
    candidates = detector.fuse_with_filter(df, imr_ts, motion_ts)
    results = detector.validate_candidates(df, candidates)

    stem = artifact_base(input_path, vehicle_model)
    diagnostics_name = f"{stem}_imr_diagnostics.png"
    alpha_name = f"{stem}_alpha_convergence.png"
    report_name = f"{stem}_collision_event_report.xlsx"
    updated_model_name = f"{stem}_updated_alpha_model.json"
    merged_model_name = f"{stem}_merged_vehicle_alpha_model.json"

    detector.plot_imr_diagnostics(trip_diags, results, os.path.join(output_dir, diagnostics_name))
    plot_alpha_convergence_ascii(detector, trip_diags, os.path.join(output_dir, alpha_name))
    detector.export_event_excel(results, trip_diags, os.path.join(output_dir, report_name))

    if sum(int(diag.get("n_anchors", 0)) for diag in trip_diags) > 0:
        model.update_from_run(trip_diags)

    updated_payload = build_model_payload(
        model,
        vehicle_model=vehicle_model,
        source_files=[source_name],
        merged_models=(merged_payload or {}).get("merged_models", [])
    )
    save_payload(updated_payload, os.path.join(output_dir, updated_model_name))
    if merged_payload:
        save_payload(merged_payload, os.path.join(output_dir, merged_model_name))

    events = []
    for item in results:
        events.append({
            "confidence": str(item.get("confidence", "")),
            "score": int(item.get("score", 0) if item.get("score") is not None else 0),
            "speedDrop": safe_number(item.get("speed_drop")),
            "vMin": safe_number(item.get("v_min")),
            "vMax": safe_number(item.get("v_max")),
            "axMin": safe_number(item.get("ax_min")),
            "absHit": bool(item.get("abs_hit")),
            "source": str(item.get("source", "")),
            "start": str(item.get("t_start", "")),
            "end": str(item.get("t_end", ""))
        })

    highest = max(events, key=lambda event: confidence_rank(event["confidence"]), default=None)
    reports = [
        {"label": "碰撞事件报告", "file": report_name, "kind": "report", "format": "excel"},
        {"label": "IMR 诊断图", "file": diagnostics_name, "kind": "image", "format": "png"},
        {"label": "Alpha 收敛图", "file": alpha_name, "kind": "image", "format": "png"},
        {"label": "本次更新模型", "file": updated_model_name, "kind": "model", "format": "json"}
    ]
    if merged_payload:
        reports.append({"label": "同车型合并模型", "file": merged_model_name, "kind": "model", "format": "json"})

    payload = {
        "success": True,
        "eventCount": len(events),
        "highestConfidence": highest["confidence"] if highest else "未发现碰撞候选事件",
        "rowCount": int(len(df)),
        "tripCount": int(len(trip_diags)),
        "imrAnomalyCount": int(len(imr_ts)),
        "motionAnomalyCount": int(len(motion_ts)),
        "vehicleModel": vehicle_model,
        "artifactBase": stem,
        "displaySource": source_name,
        "usedHistoryModel": bool(history_payload),
        "mergedVehicleModels": bool(merged_payload),
        "events": events,
        "reports": reports
    }

    with open(os.path.join(output_dir, "result.json"), "w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False, indent=2)


if __name__ == "__main__":
    main()
