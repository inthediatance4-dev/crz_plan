# TBOX User Model Report Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a TBOX detection workflow where users upload optional history models, optionally merge same-vehicle history models, and export enlarged report artifacts plus updated model files.

**Architecture:** The browser submits one multipart request containing the detection file plus optional model files and vehicle metadata. The Node server parses multipart fields/files and invokes the Python runner. The Python runner loads/merges models, runs existing detection functions, writes file-stem-based artifacts, and returns report metadata for a redesigned report section.

**Tech Stack:** Static HTML/CSS/vanilla JavaScript, Node.js HTTP server, Python runner, existing `new_detection.py` detector module, built-in Node tests.

---

## File Structure

- Modify `server.js`: multipart parser returns named file fields and text fields; TBOX endpoint passes all fields to detector.
- Modify `scripts/tbox_detection_runner.py`: parse additional args, load uploaded model JSON, merge same-vehicle model JSON files, export updated and merged model JSON files with input-file-based names.
- Modify `tbox-collision/index.html`: separate prerequisite/status/report sections; add model upload controls; render large clickable images and download buttons.
- Modify `tests/server-security.test.js`: assert TBOX options and model uploads are passed through.
- Create `tests/tbox-page-content.test.js`: assert page structure and report affordances exist.
- Create `tests/tbox-runner-models.test.py`: unit-test model merge and artifact naming helpers.

## Tasks

### Task 1: Server Multipart Metadata

**Files:**
- Modify: `server.js`
- Modify: `tests/server-security.test.js`

- [ ] Write failing test in `tests/server-security.test.js` that posts detection file, history model file, same-vehicle model file, `vehicleModel`, and `mergeVehicleModels=on`, then asserts the injected `detectTboxFile(file, options)` receives those values.
- [ ] Run `node tests/server-security.test.js` and verify the new test fails because only a single file is parsed today.
- [ ] Implement `parseMultipartForm` while keeping `parseMultipartFile` compatible for existing upload tests.
- [ ] Update `handleTboxDetection` to validate the detection file and pass `{ fields, files }` as the second detector argument.
- [ ] Run `node tests/server-security.test.js` and verify it passes.

### Task 2: Python Model Inputs And Outputs

**Files:**
- Modify: `scripts/tbox_detection_runner.py`
- Create: `tests/tbox-runner-models.test.py`

- [ ] Write failing Python tests for `artifact_stem`, `merge_alpha_models`, and `build_model_payload`.
- [ ] Run `python tests/tbox-runner-models.test.py` and verify it fails because helpers do not exist.
- [ ] Add helper functions to `scripts/tbox_detection_runner.py` without changing the detector algorithm.
- [ ] Extend runner args to accept optional history model path, vehicle model, merge model paths, and merge enabled flag.
- [ ] Export updated model JSON every run and merged model JSON when same-vehicle merge is enabled.
- [ ] Run `python tests/tbox-runner-models.test.py` and verify it passes.

### Task 3: Server Runner Invocation

**Files:**
- Modify: `server.js`
- Modify: `tests/server-security.test.js`

- [ ] Add failing test that stubs `runProcess` or injected detector path behavior enough to assert uploaded model files are written into the job directory and report URLs include JSON model artifacts.
- [ ] Implement writing optional model uploads to the job directory.
- [ ] Pass runner arguments in a stable order: script, input, output, history model, vehicle model, merge enabled, merge model list JSON.
- [ ] Map returned report files to `/tbox-results/<jobId>/<file>` URLs.
- [ ] Run `node tests/server-security.test.js` and verify it passes.

### Task 4: Frontend Prerequisites And Report Area

**Files:**
- Modify: `tbox-collision/index.html`
- Create: `tests/tbox-page-content.test.js`
- Modify: `package.json`

- [ ] Write failing test that checks `index.html` contains `检测前置条件`, history model input, same-vehicle merge input, `报告产物`, clickable image links, and `download` report links.
- [ ] Run `node tests/tbox-page-content.test.js` and verify it fails.
- [ ] Update HTML form controls and JavaScript `FormData` handling for detection data, history model, same-vehicle models, vehicle model, and merge flag.
- [ ] Move result rendering into the report section.
- [ ] Enlarge diagnostic image cards and wrap images in `<a target="_blank">`.
- [ ] Add `download` attributes to report links.
- [ ] Add test script to `package.json`.
- [ ] Run `node tests/tbox-page-content.test.js` and `npm test`.

### Task 5: Final Verification

**Files:**
- All modified files

- [ ] Run `node tests/server-security.test.js`.
- [ ] Run `python tests/tbox-runner-models.test.py`.
- [ ] Run `npm test`.
- [ ] Summarize changed files and any manual verification that was not run.
