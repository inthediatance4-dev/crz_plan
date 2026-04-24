import importlib.util
import inspect
import math
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
RUNNER_PATH = ROOT / "scripts" / "tbox_detection_runner.py"


def load_runner():
    spec = importlib.util.spec_from_file_location("tbox_detection_runner", RUNNER_PATH)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_artifact_stem_keeps_ascii_and_removes_extension():
    runner = load_runner()

    assert runner.artifact_stem(r"C:\logs\SUV A 01.xlsx") == "SUV-A-01"
    assert runner.artifact_stem("数据文件.xlsx") == "analysis"


def test_merge_alpha_models_uses_precision_weighted_alpha():
    runner = load_runner()

    merged = runner.merge_alpha_models(
        [
            {"alpha": 0.10, "P": 0.5, "n_anchors": 10, "source_files": ["a.xlsx"]},
            {"alpha": 0.30, "P": 0.25, "n_anchors": 30, "source_files": ["b.xlsx"]},
        ],
        vehicle_model="SUV-A",
    )

    assert math.isclose(merged["alpha"], (0.10 * 2 + 0.30 * 4) / 6, abs_tol=1e-6)
    assert math.isclose(merged["P"], 1 / 6, abs_tol=1e-6)
    assert merged["n_anchors"] == 40
    assert merged["vehicle_model"] == "SUV-A"
    assert merged["source_files"] == ["a.xlsx", "b.xlsx"]
    assert len(merged["merged_models"]) == 2


def test_vehicle_model_drives_artifact_names_and_display_source():
    runner = load_runner()

    assert runner.artifact_base("raw.xlsx", "SUV-A / TBOX-2026") == "SUV-A-TBOX-2026"
    assert runner.display_source_name("raw.xlsx", "SUV-A / TBOX-2026") == "SUV-A / TBOX-2026"
    assert runner.artifact_base("raw file.xlsx", "") == "raw-file"
    assert runner.display_source_name("raw file.xlsx", "") == "raw file.xlsx"


def test_build_model_payload_preserves_detector_state():
    runner = load_runner()

    class Model:
        alpha = 0.22
        P = 0.15
        n_anchors = 7
        source_files = ["old.xlsx"]

    payload = runner.build_model_payload(Model(), vehicle_model="SUV-B", source_files=["new.xlsx"])

    assert payload["alpha"] == 0.22
    assert payload["P"] == 0.15
    assert payload["n_anchors"] == 7
    assert payload["vehicle_model"] == "SUV-B"
    assert payload["source_files"] == ["old.xlsx", "new.xlsx"]


def test_load_model_payload_returns_none_for_missing_or_invalid_json():
    runner = load_runner()

    assert runner.load_model_payload(str(ROOT / "missing-model.json")) is None


def test_model_from_payload_clamps_alpha_and_p():
    runner = load_runner()

    class Detector:
        class AlphaModel:
            @classmethod
            def default(cls):
                model = cls()
                model.alpha = 0.13
                model.P = 1.0
                model.n_anchors = 0
                model.last_updated = None
                model.source_files = []
                return model

    model = runner.model_from_payload(Detector, {"alpha": 9, "P": 0, "n_anchors": 4})

    assert model.alpha == 0.60
    assert model.P == 0.005
    assert model.n_anchors == 4


def test_alpha_convergence_plot_uses_ascii_labels():
    runner = load_runner()
    source = inspect.getsource(runner.plot_alpha_convergence_ascii)

    assert "Alpha Convergence vs. Anchor Count" in source
    assert "Final Alpha Value" in source
    assert "? Convergence" not in source
    assert "Final ? Value" not in source


if __name__ == "__main__":
    test_artifact_stem_keeps_ascii_and_removes_extension()
    test_merge_alpha_models_uses_precision_weighted_alpha()
    test_vehicle_model_drives_artifact_names_and_display_source()
    test_load_model_payload_returns_none_for_missing_or_invalid_json()
    test_model_from_payload_clamps_alpha_and_p()
    test_alpha_convergence_plot_uses_ascii_labels()
    test_build_model_payload_preserves_detector_state()
    print("PASS tbox runner model helpers")
