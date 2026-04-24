import importlib.util
import os
import tempfile
from pathlib import Path

import numpy as np
import pandas as pd


SCRIPT_PATH = Path(
    os.environ.get(
        "TBOX_DETECTION_SCRIPT",
        "C:/Users/86189/Desktop/\u5de5\u4f5c1/\u539f\u59cb\u6570\u636e/new_detection.py",
    )
)


def load_detector():
    spec = importlib.util.spec_from_file_location("new_detection_under_test", SCRIPT_PATH)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_load_b_treats_missing_excel_serial_time_as_nat():
    detector = load_detector()
    df = pd.DataFrame(
        {
            "time": [45000, np.nan],
            "time.1": ["00:00:01", "00:00:02"],
            "车速(km/h)": [30, 28],
            "纵向加速度（g）": [-0.1, -0.2],
            "主缸压力（bar）": [1.2, 1.4],
        }
    )

    out = detector._load_B(df)

    assert pd.notna(out.loc[0, detector.C_TIME])
    assert pd.isna(out.loc[1, detector.C_TIME])


def test_load_generic_resets_output_index_after_high_frequency_resample():
    detector = load_detector()
    times = pd.date_range("2024-01-01 00:00:00", periods=10, freq="100ms")
    df = pd.DataFrame(
        {
            "timestamp": times,
            "DI_vehicleSpeed": range(10),
            "RCM_longitudinalAccel": [0.1] * 10,
            "ESP_brakeMasterCylPress": [0.0] * 10,
            "SCCM_steeringAngle": [0.0] * 10,
            "ESP_absBrakeEvent2": [0] * 10,
        }
    )

    out = detector._load_generic(df, "hf.xlsx")

    assert len(out) == 1
    assert out[detector.C_TIME].notna().all()
    assert out[detector.C_SPEED].notna().all()


def test_validate_candidates_uses_longest_continuous_stop_segment():
    detector = load_detector()
    times = pd.date_range("2024-01-01 00:00:00", periods=11, freq="1s")
    speeds = [40, 30, 20, 0, 5, 0, 6, 0, 7, 0, 8]
    df = pd.DataFrame(
        {
            detector.C_TIME: times,
            detector.C_SPEED: speeds,
            detector.C_AX: [-0.1] * len(times),
            detector.C_ABS: [0] * len(times),
            detector.C_AIRBAG: [0] * len(times),
        }
    )
    candidate = {
        "t_start": times[0],
        "t_end": times[-1],
        "v_max": max(speeds),
        "v_min": min(speeds),
        "speed_drop": max(speeds) - min(speeds),
        "steer_range": 0,
        "direction_ok": True,
        "source": "a.xlsx",
    }

    result = detector.validate_candidates(df, [candidate], post_window=10)[0]

    assert result["stop_sec"] == 1
    assert result["score"] == 0


def test_fuse_anomalies_does_not_cluster_across_source_files():
    detector = load_detector()
    times = pd.to_datetime(
        [
            "2024-01-01 00:00:00.000",
            "2024-01-01 00:00:01.000",
            "2024-01-01 00:00:01.500",
            "2024-01-01 00:00:02.000",
        ]
    )
    df = pd.DataFrame(
        {
            detector.C_TIME: times,
            detector.C_SPEED: [40, 0, 35, 0],
            detector.C_STEER: [0, 0, 0, 0],
            "source": ["a.xlsx", "a.xlsx", "b.xlsx", "b.xlsx"],
        }
    )

    candidates = detector.fuse_anomalies(df, {times[1]}, {times[3]}, cluster_gap=2, window_ext=1, speed_drop=20)

    assert len(candidates) == 2
    assert {candidate["source"] for candidate in candidates} == {"a.xlsx", "b.xlsx"}


def test_plot_alpha_convergence_handles_empty_trip_diagnostics():
    detector = load_detector()
    with tempfile.TemporaryDirectory() as tmp:
        out_path = Path(tmp) / "alpha.png"
        detector.plot_alpha_convergence([], out_path)
        assert out_path.exists()


def test_alpha_model_update_from_run_reads_trip_terminal_state_without_rerunning_rls():
    detector = load_detector()
    model = detector.AlphaModel.default()
    model.alpha = 0.13
    model.P = 1.0
    model.n_anchors = 5
    trip_diags = [
        {"n_anchors": 2, "alpha_final": 0.21, "P_final": 0.31},
        {"n_anchors": 3, "alpha_final": 0.27, "P_final": 0.17},
    ]

    new_anchors = model.update_from_run(trip_diags)

    assert new_anchors == 5
    assert model.n_anchors == 10
    assert model.alpha == 0.27
    assert model.P == 0.17


def test_load_c_includes_brake_pedal_signal_in_active_mask():
    detector = load_detector()
    df = pd.DataFrame(
        {
            "车机采样时间": pd.date_range("2024-01-01", periods=3, freq="1s"),
            "车速(km/h)": [20, 19, 18],
            "纵向加速度(g)": [-0.1, -0.1, -0.1],
            "制动压力(bar)": [0.0, 0.0, 0.0],
            "制动踏板（0=未踩；1=踩下）": [0, 1, 0],
        }
    )

    out = detector._load_C(df)

    assert out[detector.C_ACTIVE].tolist() == [False, True, False]


if __name__ == "__main__":
    test_alpha_model_update_from_run_reads_trip_terminal_state_without_rerunning_rls()
    test_load_c_includes_brake_pedal_signal_in_active_mask()
    test_load_b_treats_missing_excel_serial_time_as_nat()
    test_load_generic_resets_output_index_after_high_frequency_resample()
    test_validate_candidates_uses_longest_continuous_stop_segment()
    test_fuse_anomalies_does_not_cluster_across_source_files()
    test_plot_alpha_convergence_handles_empty_trip_diagnostics()
    print("PASS new_detection regressions")
