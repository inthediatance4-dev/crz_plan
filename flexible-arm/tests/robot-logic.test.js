const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const {
  buildStageCatalog,
  evaluateCheckResult,
  expandProgram,
  listAvailableCommands
} = require("../js/robot-logic.js");

test("expandProgram 展开 REPEAT 2 块", () => {
  const expanded = expandProgram([
    { type: "repeat-start", value: 2, label: "REPEAT 2" },
    { type: "move", value: "P1", label: "MOVE P1" },
    { type: "grip", value: "CLOSE", label: "GRIP CLOSE" },
    { type: "repeat-end", label: "END REPEAT" }
  ]);

  assert.deepEqual(
    expanded.map((step) => step.label),
    ["MOVE P1", "GRIP CLOSE", "MOVE P1", "GRIP CLOSE"]
  );
});

test("evaluateCheckResult 根据零件检测结果返回 pass 或 fail", () => {
  assert.equal(evaluateCheckResult({ inspectionResult: "pass" }), "pass");
  assert.equal(evaluateCheckResult({ inspectionResult: "fail" }), "fail");
});

test("buildStageCatalog 返回 8 关并包含高阶命令解锁", () => {
  const stages = buildStageCatalog();
  assert.equal(stages.length, 8);
  assert.deepEqual(
    stages.map((stage) => stage.tier),
    ["intro", "intro", "advanced", "advanced", "expert", "expert", "expert", "expert"]
  );
  assert.deepEqual(stages[5].unlockedCommands, ["repeat"]);
  assert.deepEqual(stages[6].unlockedCommands, ["repeat", "check", "if"]);
  assert.deepEqual(stages[7].unlockedCommands, ["repeat", "check", "if", "call"]);
});

test("listAvailableCommands 在 stage-7 提供 CHECK 和 IF 指令", () => {
  const commands = listAvailableCommands(buildStageCatalog()[6], ["P1", "P2", "P3"]);
  assert.ok(commands.some((command) => command.type === "check"));
  assert.ok(commands.some((command) => command.type === "if-pass"));
  assert.ok(commands.some((command) => command.type === "if-fail"));
});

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

  assert.deepEqual(
    expanded.map((step) => step.label),
    ["MOVE P1", "GRIP CLOSE", "MOVE P4", "GRIP OPEN"]
  );
});

test("stage-8 任务要求包含检测失败回流和复用", () => {
  const stage = buildStageCatalog()[7];
  assert.equal(stage.id, "stage-8");
  assert.ok(stage.tasks.some((task) => task.detail.includes("检测失败")));
  assert.ok(stage.goal.includes("复用"));
});

test("buildPlayableStages 的前五关使用正确底座", () => {
  const mainJs = fs.readFileSync(path.join(__dirname, "../js/main.js"), "utf8");
  assert.ok(mainJs.includes('mergeStage(legacyById["stage-3"], catalogById["stage-3"])'));
  assert.ok(mainJs.includes('mergeStage(legacyById["stage-7"], catalogById["stage-4"])'));
  assert.ok(mainJs.includes('mergeStage(legacyById["stage-8"], catalogById["stage-5"])'));
  assert.ok(mainJs.includes('createRepeatStage(legacyById["stage-1"], catalogById["stage-6"])'));
});

test("标准答案表不会重复定义 stage-7，且保留三件连续出料解法", () => {
  const mainJs = fs.readFileSync(path.join(__dirname, "../js/main.js"), "utf8");
  const stage7Definitions = [...mainJs.matchAll(/"stage-7": \[/g)];
  assert.equal(stage7Definitions.length, 1);
  assert.ok(mainJs.includes('"stage-5": ['));
  assert.ok(mainJs.includes('"MOVE P7"'));
});


test("stage-3 standard answer sends each feeder to its matching pallet", () => {
  const mainJs = fs.readFileSync(path.join(__dirname, "../js/main.js"), "utf8");
  assert.match(
    mainJs,
    /"stage-3": \["MOVE P1", "GRIP CLOSE", "MOVE P3", "MOVE P4", "GRIP OPEN", "MOVE P2", "GRIP CLOSE", "MOVE P3", "MOVE P5", "GRIP OPEN"\]/
  );
});

test("stage-8 standard answer closes repeat before the third workpiece and final home", () => {
  const mainJs = fs.readFileSync(path.join(__dirname, "../js/main.js"), "utf8");
  assert.match(
    mainJs,
    /"stage-8": \[[\s\S]*"IF FAIL",[\s\S]*"END IF",[\s\S]*"END REPEAT",[\s\S]*"CALL PICK",[\s\S]*"MOVE HOME"[\s\S]*\]/
  );
});

test("program parsing ignores unknown tokens instead of turning them into MOVE HOME", () => {
  const mainJs = fs.readFileSync(path.join(__dirname, "../js/main.js"), "utf8");
  assert.match(mainJs, /console\.warn\(`\[parseProgramToken\] unknown token:/);
  assert.match(mainJs, /return null;/);
  assert.match(mainJs, /\.map\(parseProgramToken\)\s*\.filter\(Boolean\)/);
  assert.doesNotMatch(mainJs, /return createProgramStep\("move", "HOME", "MOVE HOME",/);
});

test("token program speed option is stored and used by MOVE animation", () => {
  const mainJs = fs.readFileSync(path.join(__dirname, "../js/main.js"), "utf8");
  assert.match(mainJs, /motionSpeedRate:\s*1/);
  assert.match(mainJs, /state\.motionSpeedRate = Math\.max\(0\.25, Number\(options\.speedRate\) \|\| 1\);/);
  assert.match(mainJs, /const duration = 920 \/ Math\.max\(0\.25, state\.motionSpeedRate \|\| 1\);/);
});
