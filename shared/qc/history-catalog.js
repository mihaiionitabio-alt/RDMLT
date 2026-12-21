/* SPDX-License-Identifier: GPL-3.0-only. Published MISSY chart labels at the revision in NOTICE.txt. */
const historyCatalog=[
  {
    "id": "heat_rate",
    "code": "B-H1",
    "group": "hardware",
    "title": "Peak heating rate (2-s window)",
    "unit": "°C/s",
    "type": "trend"
  },
  {
    "id": "cool_rate",
    "code": "B-H2",
    "group": "hardware",
    "title": "Peak cooling rate (2-s window)",
    "unit": "°C/s",
    "type": "trend"
  },
  {
    "id": "overshoot",
    "code": "B-H3",
    "group": "hardware",
    "title": "Overshoot at the denaturation step",
    "unit": "°C",
    "type": "cusum"
  },
  {
    "id": "settling",
    "code": "B-H3b",
    "group": "hardware",
    "title": "Settling time at the denaturation step",
    "unit": "s",
    "type": "i"
  },
  {
    "id": "transition",
    "code": "B-H3c",
    "group": "hardware",
    "title": "Transition time A → B °C",
    "unit": "s",
    "type": "i"
  },
  {
    "id": "hold_temp",
    "code": "B-H4",
    "group": "hardware",
    "title": "Temperature at the moment of reading",
    "unit": "°C from setpoint",
    "type": "xbars"
  },
  {
    "id": "zone_spread",
    "code": "B-H5",
    "group": "hardware",
    "title": "Block zone uniformity (95th percentile)",
    "unit": "°C",
    "type": "ewma"
  },
  {
    "id": "heatsink_max",
    "code": "B-H6",
    "group": "hardware",
    "title": "Heat-sink maximum",
    "unit": "°C",
    "type": "i"
  },
  {
    "id": "cover_temp",
    "code": "B-H6b",
    "group": "hardware",
    "title": "Heated cover temperature",
    "unit": "°C",
    "type": "i"
  },
  {
    "id": "lamp_ref",
    "code": "B-H8",
    "group": "hardware",
    "title": "Lamp reference channel (stability)",
    "unit": "reference counts",
    "type": "i"
  },
  {
    "id": "lamp_drift",
    "code": "B-H9",
    "group": "hardware",
    "title": "Lamp drift within a run",
    "unit": "% change in the run",
    "type": "i"
  },
  {
    "id": "led_current",
    "code": "B-H10",
    "group": "hardware",
    "title": "LED drive current",
    "unit": "current (as logged)",
    "type": "trend"
  },
  {
    "id": "led_junction",
    "code": "B-H10b",
    "group": "hardware",
    "title": "LED junction temperature (maximum)",
    "unit": "°C",
    "type": "i"
  },
  {
    "id": "exposure",
    "code": "B-H11",
    "group": "hardware",
    "title": "Automatic integration time / exposure",
    "unit": "ms",
    "type": "i"
  },
  {
    "id": "saturation",
    "code": "B-H12",
    "group": "hardware",
    "title": "Saturated well images",
    "unit": "share of well images",
    "type": "p"
  },
  {
    "id": "calib_uniformity",
    "code": "B-H13",
    "group": "hardware",
    "title": "Uniformity calibration: edge-to-centre ratio",
    "unit": "edge / centre",
    "type": "i"
  },
  {
    "id": "calib_background",
    "code": "B-H13b",
    "group": "hardware",
    "title": "Background calibration: mean offset",
    "unit": "counts",
    "type": "i"
  },
  {
    "id": "calib_roi",
    "code": "B-H13c",
    "group": "hardware",
    "title": "Well-position (ROI) calibration: spot diameter",
    "unit": "pixels",
    "type": "i"
  },
  {
    "id": "wheel_ms",
    "code": "B-H14",
    "group": "hardware",
    "title": "Filter-wheel move time",
    "unit": "ms",
    "type": "i"
  },
  {
    "id": "wheel_slow",
    "code": "B-H14b",
    "group": "hardware",
    "title": "Filter-wheel moves slower than 500 ms",
    "unit": "share of moves",
    "type": "p"
  },
  {
    "id": "encoder",
    "code": "B-H15",
    "group": "hardware",
    "title": "Filter-wheel position offset",
    "unit": "encoder counts",
    "type": "i"
  },
  {
    "id": "cam_overhead",
    "code": "B-H16",
    "group": "hardware",
    "title": "Camera readout time beyond the exposure",
    "unit": "ms",
    "type": "xbars"
  },
  {
    "id": "chan_switch",
    "code": "B-H17",
    "group": "hardware",
    "title": "Channel switch time",
    "unit": "ms",
    "type": "i"
  },
  {
    "id": "cover_down",
    "code": "B-H18",
    "group": "hardware",
    "title": "Heated cover lowering time",
    "unit": "s",
    "type": "trend"
  },
  {
    "id": "cover_up",
    "code": "B-H18b",
    "group": "hardware",
    "title": "Heated cover raising time",
    "unit": "s",
    "type": "i"
  },
  {
    "id": "bg_median",
    "code": "A-H3",
    "group": "hardware",
    "title": "Background fluorescence per channel",
    "unit": "fluorescence",
    "type": "i"
  },
  {
    "id": "plateau_median",
    "code": "A-H3b",
    "group": "hardware",
    "title": "End-point fluorescence per channel",
    "unit": "fluorescence",
    "type": "i"
  },
  {
    "id": "run_minutes",
    "code": "A-H4",
    "group": "hardware",
    "title": "Run duration",
    "unit": "minutes",
    "type": "i"
  },
  {
    "id": "temperature_log_minutes",
    "code": "A-H4a",
    "group": "hardware",
    "title": "Temperature-log duration",
    "unit": "minutes",
    "type": "i"
  },
  {
    "id": "run_log_gap_seconds",
    "code": "A-H4b",
    "group": "hardware",
    "title": "Total run minus temperature-log duration",
    "unit": "seconds",
    "type": "i"
  },
  {
    "id": "cmd_rt",
    "code": "B-S1",
    "group": "software",
    "title": "Reply time to the PC software",
    "unit": "ms (95th pct)",
    "type": "i"
  },
  {
    "id": "tick_late",
    "code": "B-S2",
    "group": "software",
    "title": "Once-per-second timer lateness",
    "unit": "ms (95th pct)",
    "type": "i"
  },
  {
    "id": "catch_up",
    "code": "B-S2b",
    "group": "software",
    "title": "Scheduler falling behind",
    "unit": "events per run hour",
    "type": "u"
  },
  {
    "id": "img_proc",
    "code": "B-S3",
    "group": "software",
    "title": "Image → processing delay",
    "unit": "ms (95th pct)",
    "type": "i"
  },
  {
    "id": "roi_ms",
    "code": "B-S4",
    "group": "software",
    "title": "Image analysis time",
    "unit": "ms",
    "type": "i"
  },
  {
    "id": "runtime_err",
    "code": "B-S5",
    "group": "software",
    "title": "Run-time prediction error",
    "unit": "%",
    "type": "i"
  },
  {
    "id": "handoff_min",
    "code": "B-S6",
    "group": "software",
    "title": "Data hand-off time",
    "unit": "minutes",
    "type": "i"
  },
  {
    "id": "log_errors",
    "code": "B-S8",
    "group": "software",
    "title": "Command errors in the instrument log",
    "unit": "errors",
    "type": "c"
  },
  {
    "id": "cycle_sd",
    "code": "B-S9",
    "group": "software",
    "title": "Cycle-timing regularity",
    "unit": "ms",
    "type": "i"
  },
  {
    "id": "templog_late",
    "code": "B-S10",
    "group": "software",
    "title": "Temperature-log intervals over 500 ms",
    "unit": "share of intervals",
    "type": "p"
  },
  {
    "id": "invalid_acq",
    "code": "B-S11",
    "group": "software",
    "title": "Invalid fluorescence readings",
    "unit": "share of readings",
    "type": "p"
  },
  {
    "id": "ct_mismatch",
    "code": "B-S12",
    "group": "software",
    "title": "Stored Ct not reproducible (> 0.2)",
    "unit": "share of wells",
    "type": "p"
  },
  {
    "id": "edit_delay",
    "code": "A-S4",
    "group": "software",
    "title": "Run end → last change",
    "unit": "log10 hours",
    "type": "i"
  },
  {
    "id": "findings",
    "code": "A-S6",
    "group": "software",
    "title": "Forensic findings per run",
    "unit": "findings",
    "type": "c"
  },
  {
    "id": "pc_cq",
    "code": "A-M1",
    "group": "method",
    "title": "Positive control Cq (Levey-Jennings)",
    "unit": "Cq",
    "type": "i"
  },
  {
    "id": "pc_amplitude",
    "code": "B-M1",
    "group": "method",
    "title": "Probe signal strength (positive control)",
    "unit": "fluorescence",
    "type": "ewma"
  },
  {
    "id": "rox_level",
    "code": "B-M2",
    "group": "method",
    "title": "Passive reference (ROX) level",
    "unit": "passive reference",
    "type": "i"
  },
  {
    "id": "efficiency",
    "code": "B-M3",
    "group": "method",
    "title": "PCR efficiency from the standards",
    "unit": "% efficiency",
    "type": "trend"
  },
  {
    "id": "ntc_rate",
    "code": "B-M5",
    "group": "method",
    "title": "Negative controls by process stage",
    "unit": "share of NTC wells",
    "type": "p"
  },
  {
    "id": "ic_shift",
    "code": "B-M6",
    "group": "method",
    "title": "IC shift from fixed reference",
    "unit": "cycles",
    "type": "ewma"
  },
  {
    "id": "low_conf",
    "code": "B-M9",
    "group": "method",
    "title": "Low Cq confidence",
    "unit": "share of wells",
    "type": "p"
  },
  {
    "id": "late_rate",
    "code": "B-M10",
    "group": "method",
    "title": "Late signal / stochastic-zone results",
    "unit": "share of results",
    "type": "p"
  },
  {
    "id": "rep_sd",
    "code": "B-O1",
    "group": "operator",
    "title": "Replicate precision (pooled SD, Cq < 30)",
    "unit": "Cq SD",
    "type": "i"
  },
  {
    "id": "rox_cv",
    "code": "B-O2",
    "group": "operator",
    "title": "Dispensed-volume spread (ROX CV)",
    "unit": "% CV",
    "type": "i"
  },
  {
    "id": "rowcol",
    "code": "B-O3",
    "group": "operator",
    "title": "Row / column pattern",
    "unit": "Cq",
    "type": "i"
  },
  {
    "id": "ntc_op",
    "code": "B-O5",
    "group": "operator",
    "title": "Contamination rate by operator (funnel)",
    "unit": "share of NTC wells",
    "type": "funnel"
  },
  {
    "id": "action_op",
    "code": "B-O6",
    "group": "operator",
    "title": "Repeat / inconclusive / invalid rate by operator (funnel)",
    "unit": "share of results",
    "type": "funnel"
  },
  {
    "id": "manual_rate",
    "code": "B-O7",
    "group": "operator",
    "title": "Manual interventions",
    "unit": "share of settings",
    "type": "p"
  },
  {
    "id": "call_disagree",
    "code": "B-O9",
    "group": "operator",
    "title": "Stored calls that disagree with the SOP",
    "unit": "share of wells",
    "type": "p"
  },
  {
    "id": "copied",
    "code": "B-O11",
    "group": "operator",
    "title": "Copied-data events",
    "unit": "events",
    "type": "c"
  }
];
