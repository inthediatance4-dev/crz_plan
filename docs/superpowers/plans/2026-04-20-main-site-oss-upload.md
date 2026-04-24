# Main Site OSS Upload Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate the existing modules into the main site and add a minimal OSS-backed single-file upload flow.

**Architecture:** Keep the current single Node server and static site structure, expand the homepage navigation and project sections, and add one server-side upload endpoint that forwards files to OSS without storing them long term on disk.

**Tech Stack:** Node.js built-in HTTP server, static HTML/CSS/JS, Alibaba Cloud OSS SDK, local `.env` configuration, Node-based tests.

---

### Task 1: Define the upload contract with failing tests

**Files:**
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\tests\server-security.test.js`

- [ ] **Step 1: Write failing tests for upload success and guardrails**
- [ ] **Step 2: Run the server test file and verify the new cases fail for the expected reason**
- [ ] **Step 3: Keep the existing server behavior tests intact while adding upload coverage**

### Task 2: Implement OSS-backed upload handling

**Files:**
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\server.js`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\.env.example`

- [ ] **Step 1: Add environment loading for OSS configuration**
- [ ] **Step 2: Add multipart parsing, validation, and response helpers**
- [ ] **Step 3: Add `POST /api/upload` and wire it into the request handler**
- [ ] **Step 4: Re-run the focused tests until they pass**

### Task 3: Surface the integrated modules and upload entry on the homepage

**Files:**
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\index.html`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\cover.html`

- [ ] **Step 1: Expand homepage navigation and module list to include all public modules**
- [ ] **Step 2: Add a minimal upload panel to the homepage**
- [ ] **Step 3: Fix the cover-page copy and ensure it links cleanly into the main site**
- [ ] **Step 4: Verify the static entry points still render**

### Task 4: Verify the integrated site locally

**Files:**
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\package.json` (only if a helper script is useful)

- [ ] **Step 1: Run the automated test suite**
- [ ] **Step 2: Start the local server and sanity-check the main routes**
- [ ] **Step 3: Document the server `.env` values and deployment steps for the user**
