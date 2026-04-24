# Homepage Glass Capsule Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将首页重做为更高级、半透明、简洁的深色玻璃风入口页，并用更有人味的品牌名称替代“机械仿真实验室”。

**Architecture:** 继续使用单文件 `index.html` 实现，不引入额外框架。通过重组首页结构、重写 CSS 视觉系统、重写文案层级与模块入口布局，做出更像高端工业训练平台门面的首页。

**Tech Stack:** HTML, CSS, 少量原生锚点交互

---

### Task 1: 更新首页信息架构与品牌文案

**Files:**
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\index.html`

- [ ] **Step 1: 重写首页标题、说明与入口文案**

将原有“机械仿真实验室”入口型文案，改成更有人味、偏工业训练品牌的表达，突出主入口是工业机械臂训练，其余是辅助实验模块。

- [ ] **Step 2: 为首页选定新名称**

采用更适合该项目气质的名称，例如“工位训练舱”或相近表达，避免学校实验室语气。

### Task 2: 重构首页布局与玻璃质感视觉系统

**Files:**
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\index.html`

- [ ] **Step 1: 重写 Hero 结构**

将现有普通顶栏改为大标题 Hero，加入主按钮、次按钮和右侧信息面板。

- [ ] **Step 2: 重写卡片区结构**

保留三个模块入口，但让机械臂入口成为主视觉卡片，其他入口做成辅助悬浮卡。

- [ ] **Step 3: 重写 CSS 变量和视觉层**

建立新的深色玻璃配色、发光层、边框、阴影、半透明面板、按钮和标签样式。

### Task 3: 验证桌面端与窄屏展示

**Files:**
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\index.html`

- [ ] **Step 1: 添加响应式规则**

确保 Hero、信息面板和卡片区在较窄宽度下正确堆叠，不溢出、不横向滚动。

- [ ] **Step 2: 静态检查 HTML**

检查结构闭合、文案显示、链接保留和 UTF-8 正常显示。
