# Robot Command Progression Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将机械臂训练从 10 关压缩为 8 关，并为后四关加入 `REPEAT / CHECK / IF / CALL` 新命令与对应运行逻辑。

**Architecture:** 先把关卡与命令执行中最容易出错的逻辑抽成纯 JavaScript 解释器模块，再让现有页面继续负责状态、动画与渲染。UI 仍保留卡片式交互，但程序区升级为支持循环块、条件块和高阶动作卡的结构化显示。

**Tech Stack:** 原生 HTML/CSS/JavaScript、Node.js 内置 `node:test`、Canvas 2D

---

### Task 1: 建立可测试的命令解释器边界

**Files:**
- Create: `C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\js\robot-logic.js`
- Create: `C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\tests\robot-logic.test.js`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\docs\superpowers\plans\2026-04-18-robot-command-progression-plan.md`

- [ ] **Step 1: 写失败测试，锁定命令展开和流程分支行为**

```js
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  expandProgram,
  evaluateCheckResult,
  buildStageCatalog
} = require("../js/robot-logic.js");

test("expandProgram 展开 REPEAT 2 块", () => {
  const expanded = expandProgram([
    { type: "repeat-start", value: 2, label: "REPEAT 2" },
    { type: "move", value: "P1", label: "MOVE P1" },
    { type: "grip", value: "CLOSE", label: "GRIP CLOSE" },
    { type: "repeat-end", label: "END REPEAT" }
  ]);

  assert.deepEqual(expanded.map((step) => step.label), [
    "MOVE P1",
    "GRIP CLOSE",
    "MOVE P1",
    "GRIP CLOSE"
  ]);
});

test("evaluateCheckResult 根据零件检测结果返回 pass/fail", () => {
  assert.equal(evaluateCheckResult({ inspectionResult: "pass" }), "pass");
  assert.equal(evaluateCheckResult({ inspectionResult: "fail" }), "fail");
});

test("buildStageCatalog 返回 8 关并包含高阶命令解锁", () => {
  const stages = buildStageCatalog();
  assert.equal(stages.length, 8);
  assert.deepEqual(stages[5].unlockedCommands, ["repeat"]);
  assert.deepEqual(stages[6].unlockedCommands, ["repeat", "check", "if"]);
  assert.deepEqual(stages[7].unlockedCommands, ["repeat", "check", "if", "call"]);
});
```

- [ ] **Step 2: 运行测试，确认现在失败**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\tests\robot-logic.test.js"`
Expected: FAIL，提示 `Cannot find module '../js/robot-logic.js'` 或缺少导出函数

- [ ] **Step 3: 写最小解释器模块骨架**

```js
function expandProgram(program) {
  const result = [];
  const stack = [];

  program.forEach((step) => {
    if (step.type === "repeat-start") {
      stack.push({ repeat: Number(step.value) || 2, body: [] });
      return;
    }

    if (step.type === "repeat-end") {
      const block = stack.pop();
      if (!block) return;
      const expanded = [];
      for (let i = 0; i < block.repeat; i += 1) {
        expanded.push(...block.body);
      }
      if (stack.length) stack[stack.length - 1].body.push(...expanded);
      else result.push(...expanded);
      return;
    }

    if (stack.length) stack[stack.length - 1].body.push(step);
    else result.push(step);
  });

  return result;
}

function evaluateCheckResult(part) {
  return part && part.inspectionResult === "fail" ? "fail" : "pass";
}

function buildStageCatalog() {
  return [
    { id: "stage-1", unlockedCommands: [] },
    { id: "stage-2", unlockedCommands: ["wait"] },
    { id: "stage-3", unlockedCommands: ["wait"] },
    { id: "stage-4", unlockedCommands: ["wait"] },
    { id: "stage-5", unlockedCommands: ["wait"] },
    { id: "stage-6", unlockedCommands: ["repeat"] },
    { id: "stage-7", unlockedCommands: ["repeat", "check", "if"] },
    { id: "stage-8", unlockedCommands: ["repeat", "check", "if", "call"] }
  ];
}

module.exports = {
  expandProgram,
  evaluateCheckResult,
  buildStageCatalog
};
```

- [ ] **Step 4: 运行测试，确认转绿**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\tests\robot-logic.test.js"`
Expected: PASS，3 tests passed

- [ ] **Step 5: Commit**

```bash
git add flexible-arm/js/robot-logic.js flexible-arm/tests/robot-logic.test.js docs/superpowers/plans/2026-04-18-robot-command-progression-plan.md
git commit -m "test: add robot logic harness"
```

### Task 2: 重构 8 关关卡数据并加入解锁信息

**Files:**
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\js\main.js`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\js\robot-logic.js`
- Test: `C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\tests\robot-logic.test.js`

- [ ] **Step 1: 写失败测试，锁定 8 关结构与阶段分类**

```js
test("buildStageCatalog 关卡结构为 2 入门 2 进阶 4 高阶", () => {
  const stages = buildStageCatalog();
  assert.deepEqual(stages.map((stage) => stage.tier), [
    "intro",
    "intro",
    "advanced",
    "advanced",
    "expert",
    "expert",
    "expert",
    "expert"
  ]);
});
```

- [ ] **Step 2: 运行单测，确认失败**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\tests\robot-logic.test.js"`
Expected: FAIL，`tier` 未定义

- [ ] **Step 3: 在 `robot-logic.js` 定义完整 8 关目录，在 `main.js` 改为复用它**

```js
const STAGE_CATALOG = [
  { id: "stage-1", tier: "intro", unlockedCommands: [], ... },
  { id: "stage-2", tier: "intro", unlockedCommands: ["wait"], ... },
  { id: "stage-3", tier: "advanced", unlockedCommands: ["wait"], ... },
  { id: "stage-4", tier: "advanced", unlockedCommands: ["wait"], ... },
  { id: "stage-5", tier: "expert", unlockedCommands: ["wait"], ... },
  { id: "stage-6", tier: "expert", unlockedCommands: ["repeat"], ... },
  { id: "stage-7", tier: "expert", unlockedCommands: ["repeat", "check", "if"], ... },
  { id: "stage-8", tier: "expert", unlockedCommands: ["repeat", "check", "if", "call"], ... }
];

function buildStageCatalog() {
  return STAGE_CATALOG.map((stage) => structuredClone(stage));
}
```

- [ ] **Step 4: 运行单测确认通过，再运行脚本语法检查**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\tests\robot-logic.test.js"`
Expected: PASS

Run: `node --check "C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\js\main.js"`
Expected: exit 0

- [ ] **Step 5: Commit**

```bash
git add flexible-arm/js/main.js flexible-arm/js/robot-logic.js flexible-arm/tests/robot-logic.test.js
git commit -m "feat: restructure robot stages"
```

### Task 3: 扩展指令库模型与程序区块渲染

**Files:**
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\index.html`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\js\main.js`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\js\robot-logic.js`
- Test: `C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\tests\robot-logic.test.js`

- [ ] **Step 1: 写失败测试，锁定新命令库解锁规则**

```js
test("listAvailableCommands 在 stage-7 提供 CHECK 和 IF 指令", () => {
  const commands = listAvailableCommands(buildStageCatalog()[6], ["P1", "P2", "P3"]);
  assert.ok(commands.some((command) => command.type === "check"));
  assert.ok(commands.some((command) => command.type === "if-pass"));
  assert.ok(commands.some((command) => command.type === "if-fail"));
});
```

- [ ] **Step 2: 运行测试，确认失败**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\tests\robot-logic.test.js"`
Expected: FAIL，`listAvailableCommands` 未定义

- [ ] **Step 3: 在逻辑模块里实现命令库生成，在页面里渲染块结构**

```js
function listAvailableCommands(stage, pointKeys) {
  const commands = [
    { type: "move", value: "HOME", label: "MOVE HOME", hint: "回待机位" },
    ...pointKeys.map((key) => ({
      type: "move",
      value: key,
      label: `MOVE ${key}`,
      hint: `移动到 ${key} 点`
    })),
    { type: "grip", value: "CLOSE", label: "GRIP CLOSE", hint: "夹紧工件" },
    { type: "grip", value: "OPEN", label: "GRIP OPEN", hint: "释放工件" }
  ];

  if (stage.unlockedCommands.includes("wait")) {
    commands.push({ type: "wait", value: "1.0", label: "WAIT 1.0s", hint: "检测停留" });
  }
  if (stage.unlockedCommands.includes("repeat")) {
    commands.push({ type: "repeat-start", value: 2, label: "REPEAT 2", hint: "重复一次流程" });
    commands.push({ type: "repeat-end", label: "END REPEAT", hint: "结束重复块" });
  }
  if (stage.unlockedCommands.includes("check")) {
    commands.push({ type: "check", label: "CHECK", hint: "触发检测" });
  }
  if (stage.unlockedCommands.includes("if")) {
    commands.push({ type: "if-pass", label: "IF PASS", hint: "合格则执行" });
    commands.push({ type: "if-fail", label: "IF FAIL", hint: "不合格则执行" });
    commands.push({ type: "if-end", label: "END IF", hint: "结束条件块" });
  }
  if (stage.unlockedCommands.includes("call")) {
    commands.push({ type: "call", value: "PICK", label: "CALL PICK", hint: "调用抓取流程" });
    commands.push({ type: "call", value: "PLACE", label: "CALL PLACE", hint: "调用放置流程" });
  }

  return commands;
}
```

- [ ] **Step 4: 在 `renderProgram()` 中根据块类型计算缩进和视觉标签**

```js
const depth = getProgramDepth(state.program, index);
row.style.setProperty("--program-depth", depth);
row.classList.toggle("block-start", step.type === "repeat-start" || step.type === "if-pass" || step.type === "if-fail");
row.classList.toggle("block-end", step.type === "repeat-end" || step.type === "if-end");
```

- [ ] **Step 5: 验证测试和语法**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\tests\robot-logic.test.js"`
Expected: PASS

Run: `node --check "C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\js\main.js"`
Expected: exit 0

- [ ] **Step 6: Commit**

```bash
git add flexible-arm/index.html flexible-arm/js/main.js flexible-arm/js/robot-logic.js flexible-arm/tests/robot-logic.test.js
git commit -m "feat: add advanced command cards"
```

### Task 4: 实现 REPEAT / CHECK / IF / CALL 运行时

**Files:**
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\js\main.js`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\js\robot-logic.js`
- Test: `C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\tests\robot-logic.test.js`

- [ ] **Step 1: 写失败测试，锁定 IF 分支和 CALL 展开**

```js
test("expandProgram 只保留 IF PASS 命中的分支", () => {
  const expanded = expandProgram(
    [
      { type: "if-pass", label: "IF PASS" },
      { type: "move", value: "P7", label: "MOVE P7" },
      { type: "if-end", label: "END IF" },
      { type: "if-fail", label: "IF FAIL" },
      { type: "move", value: "P8", label: "MOVE P8" },
      { type: "if-end", label: "END IF" }
    ],
    { lastCheckResult: "pass" }
  );

  assert.deepEqual(expanded.map((step) => step.label), ["MOVE P7"]);
});

test("expandProgram 展开 CALL PICK 和 CALL PLACE", () => {
  const expanded = expandProgram(
    [
      { type: "call", value: "PICK", label: "CALL PICK" },
      { type: "call", value: "PLACE", label: "CALL PLACE" }
    ],
    { activePickPoint: "P1", activePlacePoint: "P4" }
  );

  assert.deepEqual(expanded.map((step) => step.label), [
    "MOVE P1",
    "GRIP CLOSE",
    "MOVE P4",
    "GRIP OPEN"
  ]);
});
```

- [ ] **Step 2: 运行测试，确认失败**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\tests\robot-logic.test.js"`
Expected: FAIL，分支和子程序未实现

- [ ] **Step 3: 在 `robot-logic.js` 扩展 `expandProgram(program, context)`**

```js
function expandProgram(program, context = {}) {
  const frameStack = [{ kind: "root", active: true, body: [] }];

  function push(step) {
    const frame = frameStack[frameStack.length - 1];
    if (frame.active) frame.body.push(step);
  }

  program.forEach((step) => {
    if (step.type === "call") {
      const expansion = step.value === "PICK"
        ? [
            { type: "move", value: context.activePickPoint, label: `MOVE ${context.activePickPoint}` },
            { type: "grip", value: "CLOSE", label: "GRIP CLOSE" }
          ]
        : [
            { type: "move", value: context.activePlacePoint, label: `MOVE ${context.activePlacePoint}` },
            { type: "grip", value: "OPEN", label: "GRIP OPEN" }
          ];
      expansion.forEach(push);
      return;
    }

    if (step.type === "if-pass" || step.type === "if-fail") {
      frameStack.push({
        kind: "if",
        active: context.lastCheckResult === (step.type === "if-pass" ? "pass" : "fail"),
        body: []
      });
      return;
    }

    if (step.type === "if-end") {
      const frame = frameStack.pop();
      if (frame && frame.active) frame.body.forEach(push);
      return;
    }

    push(step);
  });

  return expandRepeats(frameStack[0].body);
}
```

- [ ] **Step 4: 在 `main.js` 执行入口中先展开程序，再逐步执行**

```js
const executionPlan = expandProgram(state.program, {
  lastCheckResult: state.runtime.lastCheckResult,
  activePickPoint: resolvePickPointKey(),
  activePlacePoint: resolvePlacePointKey()
});

for (let i = 0; i < executionPlan.length; i += 1) {
  await executeStep(executionPlan[i]);
}
```

- [ ] **Step 5: 为 `CHECK` 增加运行时状态**

```js
if (step.type === "check") {
  const result = executeCheck();
  state.runtime.lastCheckResult = result;
  return;
}
```

- [ ] **Step 6: 运行测试与脚本检查**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\tests\robot-logic.test.js"`
Expected: PASS

Run: `node --check "C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\js\main.js"`
Expected: exit 0

- [ ] **Step 7: Commit**

```bash
git add flexible-arm/js/main.js flexible-arm/js/robot-logic.js flexible-arm/tests/robot-logic.test.js
git commit -m "feat: implement robot advanced program runtime"
```

### Task 5: 重做第 5-8 关任务与判定，完成整体验证

**Files:**
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\js\main.js`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\js\robot-logic.js`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\index.html`
- Test: `C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\tests\robot-logic.test.js`

- [ ] **Step 1: 写失败测试，锁定高阶段任务数据**

```js
test("stage-8 任务需要 call repeat if 组合", () => {
  const stage = buildStageCatalog()[7];
  assert.equal(stage.id, "stage-8");
  assert.ok(stage.tasks.some((task) => task.detail.includes("检测失败")));
  assert.ok(stage.goal.includes("复用"));
});
```

- [ ] **Step 2: 运行测试，确认失败**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\tests\robot-logic.test.js"`
Expected: FAIL，最终关任务描述不匹配

- [ ] **Step 3: 更新第 5-8 关数据、当前任务描述和指令解释**

```js
{
  id: "stage-8",
  name: "第8关 夜班恢复总控",
  goal: "在连续任务中用复用、循环和检测分流恢复整线节拍。",
  tasks: [
    { title: "合格件放行", detail: "检测通过的工件送入目标工位。" },
    { title: "异常件回流", detail: "检测失败的工件送到返修托盘。" },
    { title: "结构化编程", detail: "尽量使用 CALL、REPEAT 和 IF 压缩程序。" }
  ]
}
```

- [ ] **Step 4: 跑全量可执行验证**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\tests\robot-logic.test.js"`
Expected: PASS

Run: `node --check "C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\js\main.js"`
Expected: exit 0

Run: `node --check "C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\js\robot-logic.js"`
Expected: exit 0

- [ ] **Step 5: Commit**

```bash
git add flexible-arm/index.html flexible-arm/js/main.js flexible-arm/js/robot-logic.js flexible-arm/tests/robot-logic.test.js
git commit -m "feat: upgrade robot stage progression"
```

## Self-Review

- 规格覆盖检查：
  - 8 关结构：Task 2
  - 新命令：Task 3 / Task 4
  - 后四关高阶化：Task 5
  - 程序区结构升级：Task 3
- 占位符检查：无 `TODO`、`TBD`
- 类型一致性检查：
  - `repeat-start` / `repeat-end`
  - `if-pass` / `if-fail` / `if-end`
  - `call`
  - `lastCheckResult`

Plan complete and saved to `docs/superpowers/plans/2026-04-18-robot-command-progression-plan.md`. Execution will continue inline in this session.
