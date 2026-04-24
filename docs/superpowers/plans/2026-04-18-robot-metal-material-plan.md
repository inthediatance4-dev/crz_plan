# Robot Metal Material Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在不改变 Canvas 交互架构的前提下，把机械臂主体升级为更接近真实六轴工业设备的香槟银灰磨砂金属质感。

**Architecture:** 保持现有 `flexible-arm/js/main.js` 的场景与交互逻辑不变，只重构机械臂主体相关的绘制函数。通过重新定义连杆层次、关节壳体、基座分层、末端法兰和夹爪结构来提高实物感。

**Tech Stack:** HTML, Canvas 2D, 原生 JavaScript

---

### Task 1: 升级机械臂主体材质

**Files:**
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\js\main.js`

- [ ] 调整 `drawRobotBase`、`drawRobotLink`、`drawRobotShells` 的颜色和层次
- [ ] 把连杆从单纯彩色光带改成带厚度感的金属壳体表达
- [ ] 增加边缘高光和深灰结构层

### Task 2: 升级关节与末端执行器

**Files:**
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\js\main.js`

- [ ] 重写 `drawRobotJoint`，让关节更像金属驱动壳体
- [ ] 强化 `drawGripper` 和 `drawGripperJaw` 的法兰、滑轨、夹爪结构
- [ ] 保持夹爪开合动画和当前抓取逻辑不变

### Task 3: 验证脚本可运行

**Files:**
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\js\main.js`

- [ ] 检查没有残留报错
- [ ] 运行 `node --check` 验证语法
