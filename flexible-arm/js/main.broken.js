const STORAGE_KEY = "industrial-robot-training-progress-v2";

const SCENE = {
  baseHeight: 34,
  linkLengths: [122, 104, 72],
  floorSize: 440,
  camera: {
    position: { x: 420, y: 290, z: 520 },
    target: { x: 10, y: 90, z: 30 },
    fov: 710
  }
};

const STAGES = [
  {
    id: "stage-1",
    name: "第1关 上料启动",
    theme: "Basic Loading",
    summary: "基础搬运闭环",
    goal: "从上料位抓取毛坯，经安全点转运后放入加工位。",
    brief: "先去上料位抓取毛坯，再经过 SAFE 安全点，最后把毛坯放到 CNC 工位。",
    stageCopy: "先抓取毛坯，经过 SAFE 安全点，再放到 CNC 加工位。",
    par: 7,
    requiresSafeTransfer: true,
    flow: ["取件", "过安全点", "放入加工位", "回到待机位"],
    recipe: ["点位可调整：P1 / P2 / P3", "MOVE P1", "GRIP CLOSE", "MOVE P2", "MOVE P3", "GRIP OPEN"],
    teachRoles: [
      { key: "P1", short: "P1", label: "P1 取件点", zone: "FEEDER", kind: "pick", description: "抓取点（上料位）" },
      { key: "P2", short: "P2", label: "P2 安全点", zone: "SAFE", kind: "safe", description: "安全过渡点（安全点）" },
      { key: "P3", short: "P3", label: "P3 加工点", zone: "CNC", kind: "place", description: "放料点（加工位）" }
    ],
    tasks: [
      { title: "完成搬运", detail: "毛坯最终必须放到 CNC 工位。" },
      { title: "遵守安全流程", detail: "抓取后转运到别的工位前要先经过 SAFE。" },
      { title: "保持节拍紧凑", detail: "7 步及以内可以拿到效率星。" }
    ],
    scoreRules: [
      { title: "1 星", detail: "任务完成，工件到达 CNC 工位。" },
      { title: "2 星", detail: "总步数不超过推荐步数。" },
      { title: "3 星", detail: "无安全报警，且使用标准转运路径。" }
    ],
    points: {
      HOME: { x: -12, y: 225, z: -80, label: "待机位", zone: "home" },
      FEEDER: { x: -220, y: 48, z: 165, label: "上料位", zone: "source" },
      SAFE: { x: 0, y: 185, z: 20, label: "安全点", zone: "safe" },
      CNC: { x: 220, y: 60, z: -10, label: "加工位", zone: "target" }
    },
    commands: [
      { type: "move", value: "HOME", label: "MOVE HOME", hint: "机械臂回到待机零位。" },
      { type: "move", value: "FEEDER", label: "MOVE FEEDER", hint: "前往上料位取件。" },
      { type: "move", value: "SAFE", label: "MOVE SAFE", hint: "经过抬高手臂的安全过渡点。" },
      { type: "move", value: "CNC", label: "MOVE CNC", hint: "移动到加工位进行放料。" },
      { type: "grip", value: "CLOSE", label: "GRIP CLOSE", hint: "夹爪闭合，抓取当前位置工件。" },
      { type: "grip", value: "OPEN", label: "GRIP OPEN", hint: "夹爪打开，放下工件。" }
    ],
    parts: [
      { id: "blank-a", label: "毛坯 A", color: "#ffcf67", location: "FEEDER", target: "CNC" }
    ],
    tips: [
      "先抓取，再经过 SAFE，最后到 CNC，这是一眼就能看懂的标准流程。",
      "如果抓到工件后直接去 CNC，会触发安全报警。",
      "最后回 HOME 不是必须，但看起来更像完整节拍。"
    ],
    success(runtime) {
      return runtime.parts.every((part) => part.location === part.target && !part.carried && !part.unsafe);
    },
    perfect(runtime) {
      return runtime.parts.every((part) => part.location === part.target && part.safeTransfers > 0 && !part.unsafe);
    }
  },
  {
    id: "stage-2",
    name: "第2关 检测放行",
    theme: "Inspection Cell",
    summary: "检测后再放行",
    goal: "把待检工件放到检测台，停留 1 秒完成检测，再送到托盘位。",
    brief: "先把工件放到 INSPECT 检测台，再执行 WAIT 1.0s，检测完成后再送到 PALLET。",
    stageCopy: "取件 -> SAFE -> INSPECT -> 放件 -> WAIT -> 再搬运到 PALLET。",
    par: 10,
    requiresSafeTransfer: true,
    requiresInspection: true,
    flow: ["取件", "过安全点", "放到检测位", "等待检测", "送到托盘"],
    recipe: ["点位可调整：P1 / P2 / P3 / P4", "MOVE P1", "GRIP CLOSE", "MOVE P2", "MOVE P3", "GRIP OPEN", "WAIT 1.0s"],
    teachRoles: [
      { key: "P1", short: "P1", label: "P1 取件点", zone: "FEEDER", kind: "pick", description: "抓取点（上料位）" },
      { key: "P2", short: "P2", label: "P2 安全点", zone: "SAFE", kind: "safe", description: "安全过渡点（安全点）" },
      { key: "P3", short: "P3", label: "P3 检测点", zone: "INSPECT", kind: "inspect", description: "检测放件点（检测台）" },
      { key: "P4", short: "P4", label: "P4 托盘点", zone: "PALLET", kind: "place", description: "放行落料点（托盘位）" }
    ],
    tasks: [
      { title: "检测必须生效", detail: "WAIT 只有在工件先放到 INSPECT 后才算完成检测。" },
      { title: "检测后再放行", detail: "未检测的工件送到托盘位不算通关。" },
      { title: "继续遵守安全路径", detail: "每次跨工位转运前仍然要经过 SAFE。" }
    ],
    scoreRules: [
      { title: "1 星", detail: "工件成功到达托盘位，并且已经完成检测。" },
      { title: "2 星", detail: "程序总步数不超过 10 步。" },
      { title: "3 星", detail: "全程没有安全报警，并且检测流程顺序正确。" }
    ],
    points: {
      HOME: { x: -10, y: 225, z: -84, label: "待机位", zone: "home" },
      FEEDER: { x: -225, y: 48, z: 170, label: "上料位", zone: "source" },
      SAFE: { x: 0, y: 190, z: 18, label: "安全点", zone: "safe" },
      INSPECT: { x: 112, y: 72, z: 124, label: "检测台", zone: "inspect" },
      PALLET: { x: 210, y: 48, z: -140, label: "托盘位", zone: "target" }
    },
    commands: [
      { type: "move", value: "HOME", label: "MOVE HOME", hint: "机械臂回到待机零位。" },
      { type: "move", value: "FEEDER", label: "MOVE FEEDER", hint: "前往上料位抓取待检件。" },
      { type: "move", value: "SAFE", label: "MOVE SAFE", hint: "经过安全过渡点。" },
      { type: "move", value: "INSPECT", label: "MOVE INSPECT", hint: "把工件送到检测台。" },
      { type: "move", value: "PALLET", label: "MOVE PALLET", hint: "检测通过后送到托盘位。" },
      { type: "grip", value: "CLOSE", label: "GRIP CLOSE", hint: "夹爪闭合，抓取工件。" },
      { type: "grip", value: "OPEN", label: "GRIP OPEN", hint: "夹爪打开，释放工件。" },
      { type: "wait", value: "1.0", label: "WAIT 1.0s", hint: "用于扫码或检测停留。" }
    ],
    parts: [
      { id: "scan-part", label: "待检件", color: "#8be8ff", location: "FEEDER", target: "PALLET" }
    ],
    tips: [
      "WAIT 不是装饰动作，只有在工件已经放到 INSPECT 上时才有工艺效果。",
      "抓着工件时 WAIT，不算完成检测。",
      "这一关最容易错的是忘了检测后还要再次抓取再转运。"
    ],
    success(runtime) {
      return runtime.parts.every((part) => part.location === part.target && part.inspected && !part.carried && !part.unsafe);
    },
    perfect(runtime) {
      return runtime.parts.every((part) => part.location === part.target && part.inspected && part.safeTransfers > 1 && !part.unsafe);
    }
  },
  {
    id: "stage-3",
    name: "第3关 双料分拣",
    theme: "Sorting Mission",
    summary: "双工件分拣",
    goal: "将齿轮和阀体分别送往对应托盘，完成一次完整的双料分拣。",
    brief: "把齿轮送到 PALLET A，把阀体送到 PALLET B，每次跨工位转运前都先经过 SAFE。",
    stageCopy: "齿轮去 PALLET A，阀体去 PALLET B，每次跨工位转运前都先过 SAFE。",
    par: 12,
    requiresSafeTransfer: true,
    flow: ["抓取齿轮", "放到 A 托盘", "抓取阀体", "放到 B 托盘"],
    recipe: ["点位可调整：P1 到 P5", "MOVE P1 / P2", "GRIP CLOSE", "MOVE P3", "MOVE P4 / P5", "GRIP OPEN"],
    teachRoles: [
      { key: "P1", short: "P1", label: "P1 齿轮取件点", zone: "FEEDER_A", kind: "pick", description: "抓取点（齿轮上料位）" },
      { key: "P2", short: "P2", label: "P2 阀体取件点", zone: "FEEDER_B", kind: "pick", description: "抓取点（阀体上料位）" },
      { key: "P3", short: "P3", label: "P3 安全点", zone: "SAFE", kind: "safe", description: "安全过渡点（安全点）" },
      { key: "P4", short: "P4", label: "P4 A托盘点", zone: "PALLET_A", kind: "place", description: "落料点（A托盘）" },
      { key: "P5", short: "P5", label: "P5 B托盘点", zone: "PALLET_B", kind: "place", description: "落料点（B托盘）" }
    ],
    tasks: [
      { title: "分拣必须正确", detail: "齿轮只能去 PALLET A，阀体只能去 PALLET B。" },
      { title: "两种工件都要完成", detail: "任何一个工件未到位都不算通关。" },
      { title: "继续保持安全节拍", detail: "每次抓取后跨工位转运都要先经过 SAFE。" }
    ],
    scoreRules: [
      { title: "1 星", detail: "两种工件都到达正确托盘。" },
      { title: "2 星", detail: "总步数不超过 12 步。" },
      { title: "3 星", detail: "无安全违规，流程清晰且一次完成。" }
    ],
    points: {
      HOME: { x: -10, y: 228, z: -88, label: "待机位", zone: "home" },
      FEEDER_A: { x: -235, y: 48, z: 165, label: "齿轮上料位", zone: "source" },
      FEEDER_B: { x: -175, y: 48, z: -40, label: "阀体上料位", zone: "source" },
      SAFE: { x: 0, y: 192, z: 16, label: "安全点", zone: "safe" },
      PALLET_A: { x: 205, y: 48, z: 116, label: "A托盘", zone: "target" },
      PALLET_B: { x: 215, y: 48, z: -136, label: "B托盘", zone: "target" }
    },
    commands: [
      { type: "move", value: "HOME", label: "MOVE HOME", hint: "机械臂回到待机零位。" },
      { type: "move", value: "FEEDER_A", label: "MOVE FEEDER A", hint: "前往齿轮上料位。" },
      { type: "move", value: "FEEDER_B", label: "MOVE FEEDER B", hint: "前往阀体上料位。" },
      { type: "move", value: "SAFE", label: "MOVE SAFE", hint: "经过安全过渡点。" },
      { type: "move", value: "PALLET_A", label: "MOVE PALLET A", hint: "前往齿轮托盘。" },
      { type: "move", value: "PALLET_B", label: "MOVE PALLET B", hint: "前往阀体托盘。" },
      { type: "grip", value: "CLOSE", label: "GRIP CLOSE", hint: "夹爪闭合，抓取工件。" },
      { type: "grip", value: "OPEN", label: "GRIP OPEN", hint: "夹爪打开，释放工件。" }
    ],
    parts: [
      { id: "gear-part", label: "齿轮", color: "#ffcf67", location: "FEEDER_A", target: "PALLET_A" },
      { id: "valve-part", label: "阀体", color: "#ff9196", location: "FEEDER_B", target: "PALLET_B" }
    ],
    tips: [
      "先搬哪一个工件都可以，但目标托盘不能放错。",
      "双料分拣最容易出错的是看不清工位关系，所以这次我把目标关系写得更直白了。",
      "如果程序过长，看看能不能减少多余的 HOME 或 SAFE 往返。"
    ],
    success(runtime) {
      return runtime.parts.every((part) => part.location === part.target && !part.carried && !part.unsafe);
    },
    perfect(runtime) {
      return runtime.parts.every((part) => part.location === part.target && part.safeTransfers > 0 && !part.unsafe);
    }
  }
];

const state = {
  currentStageIndex: 0,
  unlockedStageCount: 1,
  starsByStage: {},
  program: [],
  logEntries: [],
  activeCommandIndex: -1,
  executedCount: 0,
  running: false,
  animationToken: 0,
  teachingRoleKey: null,
  taughtPoints: {},
  robot: null,
  runtime: null,
  scene: {
    width: 0,
    height: 0,
    dpr: window.devicePixelRatio || 1
  },
  camera: {
    yaw: 0.68,
    pitch: 0.44,
    radius: 760,
    target: { x: 0, y: 72, z: 18 },
    pointerDown: false,
    dragging: false,
    moved: false,
    lastX: 0,
    lastY: 0
  }
};

const el = {};
let canvas;
let ctx;

function initElements() {
  el.stageList = document.getElementById("stage-list");
  el.teachList = document.getElementById("teach-list");
  el.tipList = document.getElementById("tip-list");
  el.statusList = document.getElementById("status-list");
  el.recipeChips = document.getElementById("recipe-chips");
  el.commandGrid = document.getElementById("command-grid");
  el.programList = document.getElementById("program-list");
  el.sceneGuide = document.getElementById("scene-guide");
  el.hudStage = document.getElementById("hud-stage");
  el.hudPoint = document.getElementById("hud-point");
  el.hudGrip = document.getElementById("hud-grip");
  el.hudProgress = document.getElementById("hud-progress");
  el.hudAlert = document.getElementById("hud-alert");
  el.runBtn = document.getElementById("run-btn");
  el.resetBtn = document.getElementById("reset-btn");
  el.undoBtn = document.getElementById("undo-btn");
  el.clearBtn = document.getElementById("clear-btn");
  el.nextStageBtn = document.getElementById("next-stage-btn");
  el.helpBtn = document.getElementById("help-btn");
  el.helpOverlay = document.getElementById("help-overlay");
  el.helpClose = document.getElementById("help-close");
  el.stageOverlay = document.getElementById("stage-overlay");
  el.stageOverlayClose = document.getElementById("stage-overlay-close");
  el.stageOverlayTheme = document.getElementById("stage-overlay-theme");
  el.stageOverlayName = document.getElementById("stage-overlay-name");
  el.stageOverlayGoal = document.getElementById("stage-overlay-goal");
  el.stageOverlayBrief = document.getElementById("stage-overlay-brief");
  el.stageOverlayTasks = document.getElementById("stage-overlay-tasks");
  el.stageOverlayRoles = document.getElementById("stage-overlay-roles");
  el.stageOverlayPoints = document.getElementById("stage-overlay-points");
  canvas = document.getElementById("robot-scene");
  ctx = canvas.getContext("2d");
}

function currentStage() {
  return STAGES[state.currentStageIndex];
}

function loadProgress() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (typeof parsed.unlockedStageCount === "number") {
      state.unlockedStageCount = clamp(parsed.unlockedStageCount, 1, STAGES.length);
    }
    if (parsed.starsByStage && typeof parsed.starsByStage === "object") {
      state.starsByStage = parsed.starsByStage;
    }
  } catch (error) {
    console.warn("progress load failed", error);
  }
}

function saveProgress() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      unlockedStageCount: state.unlockedStageCount,
      starsByStage: state.starsByStage
    }));
  } catch (error) {
    console.warn("progress save failed", error);
  }
}

function cloneParts(parts) {
  return parts.map((part) => ({
    ...part,
    inspected: false,
    unsafe: false,
    carried: false,
    safeTransfers: 0,
    pickLocation: part.location
  }));
}

function makeRobot(pointName = "HOME") {
  const stage = currentStage();
  const pose = solveRobotPose(stage.points[pointName], null);
  return {
    point: stage.points[pointName]?.label || pointName,
    currentRoleKey: null,
    pose,
    gripClosed: false,
    carryingId: null
  };
}

function resetRuntime() {
  const stage = currentStage();
  state.runtime = {
    parts: cloneParts(stage.parts),
    violations: 0,
    safeVisitedThisTransfer: false
  };
  state.robot = makeRobot("HOME");
  state.executedCount = 0;
  state.activeCommandIndex = -1;
}

function switchStage(index) {
  state.currentStageIndex = index;
  state.program = [];
  state.logEntries = [];
  state.running = false;
  state.animationToken += 1;
  state.teachingRoleKey = null;
  state.taughtPoints = {};
  resetRuntime();
  addLog(`已载入 ${currentStage().name}。`, "success");
  addLog(currentStage().goal);
  renderAll();
  openStageOverlay();
}

function starString(count) {
  return "★".repeat(count) + "☆".repeat(3 - count);
}

function addLog(message, tone = "info") {
  state.logEntries.unshift({ message, tone });
  state.logEntries = state.logEntries.slice(0, 20);
}

function updateSummary(text) {
  state.lastSummary = text;
}

function renderStageList() {
  el.stageList.innerHTML = "";
  STAGES.forEach((stage, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `stage-btn${index === state.currentStageIndex ? " active" : ""}`;
    button.disabled = index >= state.unlockedStageCount || state.running;
    button.innerHTML = `
      <strong>${stage.name}</strong>
      <span class="stage-dot" aria-hidden="true"></span>
    `;
    button.addEventListener("click", () => switchStage(index));
    el.stageList.appendChild(button);
  });
}

function renderStageMeta() {
  const stage = currentStage();
  renderWorkflowHud(stage);
  renderChipList(el.recipeChips, stage.recipe, "recipe-chip");

  const pointDescriptions = Object.keys(stage.points).map((key) => {
    const point = stage.points[key];
    return describePoint(key, point);
  });
  renderTextList(el.tipList, stage.tips);
  renderStageOverlay(stage, pointDescriptions);
  renderTeachList();
  renderSceneGuide();
}

function renderWorkflowHud(stage) {
  const flow = stage.flow || [];
  el.hudStage.textContent = flow[0] || stage.name;
  el.hudPoint.textContent = flow[1] || "定位点设定";
  el.hudGrip.textContent = flow[2] || "执行程序";
}

function renderChipList(container, items, className) {
  container.innerHTML = "";
  items.forEach((item) => {
    const div = document.createElement("div");
    div.className = className;
    div.textContent = item;
    container.appendChild(div);
  });
}

function renderInfoList(container, items, strongFirst = false) {
  container.innerHTML = "";
  items.forEach((item) => {
    const li = document.createElement("li");
    if (strongFirst) {
      li.innerHTML = `<strong>${item.title}</strong><span>${item.detail}</span>`;
    } else {
      li.textContent = item;
    }
    container.appendChild(li);
  });
}

function renderTextList(container, items) {
  container.innerHTML = "";
  items.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    container.appendChild(li);
  });
}

function renderStageOverlay(stage, pointDescriptions) {
  el.stageOverlayTheme.textContent = stage.theme;
  el.stageOverlayName.textContent = stage.name;
  el.stageOverlayGoal.textContent = stage.goal;
  el.stageOverlayBrief.textContent = stage.brief;
  renderInfoList(el.stageOverlayTasks, stage.tasks, true);
  renderInfoList(el.stageOverlayRoles, stage.teachRoles.map((role) => ({
    title: role.label,
    detail: role.description
  })), true);
  renderTextList(el.stageOverlayPoints, pointDescriptions);
}

function renderTeachList() {
  const stage = currentStage();
  el.teachList.innerHTML = "";
  stage.teachRoles.forEach((role) => {
    const taught = state.taughtPoints[role.key];
    const active = state.teachingRoleKey === role.key;
    const card = document.createElement("div");
    card.className = `teach-card${active ? " active" : ""}${taught ? " done" : ""}`;
    const coords = taught ? `${Math.round(taught.x)}, ${Math.round(taught.y)}, ${Math.round(taught.z)}` : "—";
    const zoneName = displayZoneName(taught?.zone || role.zone);
    card.innerHTML = `
      <div class="teach-head">
        <strong>${role.short}点</strong>
        <span class="teach-status">${active ? "定位中" : taught ? "已定位" : "未定位"}</span>
      </div>
      <p>当前位置：${taught ? zoneName : "未定位"}</p>
      <div class="teach-foot">
        <span class="teach-zone">${taught ? `坐标 ${coords}` : "点击后在场景中选择位置"}</span>
        <button class="teach-btn" type="button">${active ? "点击场景定位" : "定位"}</button>
      </div>
    `;
    card.querySelector(".teach-btn").addEventListener("click", () => {
      if (state.running) return;
      state.teachingRoleKey = state.teachingRoleKey === role.key ? null : role.key;
      renderTeachList();
      renderSceneGuide();
      drawScene();
    });
    el.teachList.appendChild(card);
  });
}

function renderSceneGuide() {
  const flowText = currentStage().flow.join(" -> ");
  const role = getTeachRole(state.teachingRoleKey);
  if (!role) {
    el.sceneGuide.innerHTML = `<strong>工作流程</strong><br>${flowText}。先在左侧选择需要的 P 点，再到场景里完成定位。`;
    return;
  }
  const currentZone = state.taughtPoints[role.key]?.zone
    ? displayZoneName(state.taughtPoints[role.key].zone)
    : "未定位";
  el.sceneGuide.innerHTML = `<strong>工作流程</strong><br>${flowText}。当前正在定位 ${role.short}，位置：${currentZone}。`;
}

function openStageOverlay() {
  el.stageOverlay.style.display = "flex";
}

function closeStageOverlay() {
  el.stageOverlay.style.display = "none";
}

function describePoint(key, point) {
  if (point.zone === "home") return `${point.label}：待机零位，节拍结束后常回到这里。`;
  if (point.zone === "source") return `${point.label}：上料位，工件从这里进入节拍。`;
  if (point.zone === "safe") return `${point.label}：抬高手臂的安全过渡点。`;
  if (point.zone === "inspect") return `${point.label}：检测位，放下工件后 WAIT 才会生效。`;
  return `${point.label}：目标工位，任务要求工件最终到达这里。`;
}

function renderCommandGrid() {
  const stage = currentStage();
  el.commandGrid.innerHTML = "";
  const commands = buildCommandLibrary(stage);
  commands.forEach((command) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `command-btn ${command.type === "move" ? "move" : command.type === "wait" ? "wait" : "io"}`;
    button.disabled = !!command.disabled || state.running;
    button.innerHTML = `
      <div class="type">${command.type}</div>
      <strong>${command.label}</strong>
      <span>${command.hint}</span>
    `;
    button.addEventListener("click", () => {
      if (state.running || command.disabled) return;
      state.program.push({
        type: command.type,
        value: command.value,
        label: command.label,
        hint: command.hint
      });
      renderProgram();
      addLog(`已添加指令：${command.label}`);
    });
    el.commandGrid.appendChild(button);
  });
}

function buildCommandLibrary(stage) {
  const homeCommand = {
    type: "move",
    value: "HOME",
    label: "MOVE HOME",
    hint: "回到待机位",
    disabled: false
  };
  const moveCommands = stage.teachRoles.map((role) => ({
    type: "move",
    value: role.key,
    label: `MOVE ${role.key}`,
    hint: `移动到${role.label}（点位可在左侧调整）`,
    disabled: false
  }));
  const ioCommands = [
    { type: "grip", value: "CLOSE", label: "GRIP CLOSE", hint: "夹爪闭合，抓取工件。" },
    { type: "grip", value: "OPEN", label: "GRIP OPEN", hint: "夹爪打开，释放工件。" }
  ];
  const waitCommands = stage.requiresInspection
    ? [{ type: "wait", value: "1.0", label: "WAIT 1.0s", hint: "用于检测、扫码或工艺停留。" }]
    : [];
  return [homeCommand, ...moveCommands, ...ioCommands, ...waitCommands];
}

function renderProgram() {
  el.programList.innerHTML = "";

  if (state.program.length === 0) {
    const empty = document.createElement("div");
    empty.className = "program-empty";
    empty.textContent = "程序区还没有内容。从上面的指令库里按顺序添加动作，然后运行。";
    el.programList.appendChild(empty);
    return;
  }

  state.program.forEach((step, index) => {
    const row = document.createElement("div");
    const active = index === state.activeCommandIndex;
    const done = index < state.executedCount;
    row.className = `program-step${active ? " active" : ""}${done ? " done" : ""}`;
    row.innerHTML = `
      <span class="step-index">${index + 1}</span>
      <div class="step-copy">
        <strong>${step.label}</strong>
        <span>${step.hint}</span>
      </div>
      <button class="mini-btn" type="button" aria-label="删除">×</button>
    `;
    row.querySelector(".mini-btn").addEventListener("click", () => {
      if (state.running) return;
      state.program.splice(index, 1);
      renderProgram();
    });
    el.programList.appendChild(row);
  });
}

function renderStatus() {
  const runtime = state.runtime;
  const total = runtime.parts.length;
  const done = runtime.parts.filter((part) => part.location === part.target && !part.carried).length;
  const carrying = currentCarry();
  const statusItems = [
    `当前点位：${state.robot.point}`,
    `夹爪状态：${state.robot.gripClosed ? "闭合" : "打开"}`,
    `正在携带：${carrying ? carrying.label : "无"}`,
    `任务进度：${done} / ${total}`,
    `安全报警：${runtime.violations}`,
    `推荐步数：${currentStage().par}`
  ];

  el.statusList.innerHTML = "";
  statusItems.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    el.statusList.appendChild(li);
  });
  el.hudProgress.textContent = `${done} / ${total}`;
  el.hudAlert.textContent = String(runtime.violations);
}

function renderAll() {
  renderStageList();
  renderStageMeta();
  renderCommandGrid();
  renderProgram();
  renderStatus();
  drawScene();
}

function bindEvents() {
  el.runBtn.addEventListener("click", runProgram);
  el.resetBtn.addEventListener("click", () => {
    if (state.running) state.animationToken += 1;
    state.running = false;
    resetRuntime();
    state.logEntries = [];
    addLog(`已重置 ${currentStage().name} 场景。`, "success");
    updateSummary("场景已重置，可以重新编排程序。");
    renderAll();
  });
  el.undoBtn.addEventListener("click", () => {
    if (state.running) return;
    state.program.pop();
    renderProgram();
  });
  el.clearBtn.addEventListener("click", () => {
    if (state.running) return;
    state.program = [];
    renderProgram();
  });
  el.nextStageBtn.addEventListener("click", () => {
    if (state.running) return;
    const nextIndex = state.currentStageIndex + 1;
    if (nextIndex >= state.unlockedStageCount || nextIndex >= STAGES.length) {
      addLog("下一关还没有解锁，先把当前关卡跑通。", "warn");
      return;
    }
    switchStage(nextIndex);
  });
  el.helpBtn.addEventListener("click", () => {
    el.helpOverlay.style.display = "flex";
  });
  el.helpClose.addEventListener("click", () => {
    el.helpOverlay.style.display = "none";
  });
  el.helpOverlay.addEventListener("click", (event) => {
    if (event.target === el.helpOverlay) {
      el.helpOverlay.style.display = "none";
    }
  });
  el.stageOverlayClose.addEventListener("click", closeStageOverlay);
  el.stageOverlay.addEventListener("click", (event) => {
    if (event.target === el.stageOverlay) {
      closeStageOverlay();
    }
  });
  canvas.addEventListener("mousedown", handleCanvasPointerDown);
  canvas.addEventListener("mousemove", handleCanvasPointerMove);
  canvas.addEventListener("mouseup", handleCanvasPointerUp);
  canvas.addEventListener("click", handleCanvasClick);
  canvas.addEventListener("mouseleave", handleCanvasPointerUp);
  canvas.addEventListener("wheel", handleCanvasWheel, { passive: false });
  window.addEventListener("resize", resizeCanvas);
}

function handleCanvasPointerDown(event) {
  if (state.running) return;
  state.camera.pointerDown = true;
  state.camera.dragging = false;
  state.camera.moved = false;
  state.camera.lastX = event.clientX;
  state.camera.lastY = event.clientY;
}

function handleCanvasPointerMove(event) {
  if (!state.camera.pointerDown) return;
  const dx = event.clientX - state.camera.lastX;
  const dy = event.clientY - state.camera.lastY;
  if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
    state.camera.dragging = true;
    state.camera.moved = true;
  }
  if (state.camera.dragging) {
    state.camera.yaw -= dx * 0.008;
    state.camera.pitch = clamp(state.camera.pitch - dy * 0.006, 0.16, 1.12);
    state.camera.lastX = event.clientX;
    state.camera.lastY = event.clientY;
    drawScene();
  }
}

function handleCanvasPointerUp(event) {
  if (!state.camera.pointerDown) return;
  const wasDrag = state.camera.moved;
  state.camera.pointerDown = false;
  state.camera.dragging = false;
  state.camera.moved = wasDrag;
}

function handleCanvasClick(event) {
  if (!state.teachingRoleKey || state.running) return;
  if (state.camera.moved) {
    state.camera.moved = false;
    return;
  }
  const rect = canvas.getBoundingClientRect();
  teachRoleAtScreen(state.teachingRoleKey, event.clientX - rect.left, event.clientY - rect.top);
}

function handleCanvasWheel(event) {
  event.preventDefault();
  state.camera.radius = clamp(state.camera.radius + event.deltaY * 0.45, 420, 1100);
  drawScene();
}

function currentCarry() {
  return state.runtime.parts.find((part) => part.id === state.robot.carryingId) || null;
}

function getTeachRole(roleKey) {
  return currentStage().teachRoles.find((role) => role.key === roleKey) || null;
}

function allTeachRolesSet() {
  return currentStage().teachRoles.every((role) => !!state.taughtPoints[role.key]);
}

function currentRole() {
  return getTeachRole(state.robot.currentRoleKey);
}

function currentRoleZone(role) {
  if (!role) return null;
  return state.taughtPoints[role.key]?.zone || role.zone;
}

function getStationSpec(zoneKey) {
  const point = currentStage().points[zoneKey];
  if (!point) return null;
  if (point.zone === "source") {
    return { model: "conveyor", halfX: 42, halfZ: 30, topY: 34, teachY: point.y };
  }
  if (point.zone === "safe") {
    return { model: "safe", halfX: 52, halfZ: 52, topY: point.y, teachY: point.y };
  }
  if (point.zone === "inspect") {
    return { model: "inspect", halfX: 34, halfZ: 28, topY: 62, teachY: point.y };
  }
  if (point.zone === "home") {
    return { model: "home", halfX: 24, halfZ: 24, topY: 0, teachY: point.y };
  }
  if (zoneKey.includes("PALLET")) {
    return { model: "pallet", halfX: 36, halfZ: 28, topY: 20, teachY: point.y };
  }
  return { model: "machine", halfX: 44, halfZ: 36, topY: 84, teachY: point.y };
}

function getTeachArea(zoneKey) {
  const point = currentStage().points[zoneKey];
  const spec = getStationSpec(zoneKey);
  return {
    zone: zoneKey,
    center: point,
    minX: point.x - spec.halfX * 0.96,
    maxX: point.x + spec.halfX * 0.96,
    minZ: point.z - spec.halfZ * 0.96,
    maxZ: point.z + spec.halfZ * 0.96,
    hitPadX: Math.max(18, spec.halfX * 0.45),
    hitPadZ: Math.max(18, spec.halfZ * 0.45),
    captureY: spec.topY,
    y: point.y
  };
}

function findTeachHit(screenX, screenY) {
  let best = null;
  let nearest = null;
  Object.keys(currentStage().points).forEach((zoneKey) => {
    const area = getTeachArea(zoneKey);
    const hit = intersectScreenWithPlane(screenX, screenY, area.captureY);
    if (!hit) return;
    const expandedMinX = area.minX - area.hitPadX;
    const expandedMaxX = area.maxX + area.hitPadX;
    const expandedMinZ = area.minZ - area.hitPadZ;
    const expandedMaxZ = area.maxZ + area.hitPadZ;
    const inExpandedBounds =
      hit.x >= expandedMinX &&
      hit.x <= expandedMaxX &&
      hit.z >= expandedMinZ &&
      hit.z <= expandedMaxZ;

    const clampedHit = clampTeachHitToArea(hit, area);
    const overshootX = Math.max(area.minX - hit.x, 0, hit.x - area.maxX);
    const overshootZ = Math.max(area.minZ - hit.z, 0, hit.z - area.maxZ);

    if (inExpandedBounds) {
      const score = overshootX + overshootZ + hit.t * 0.01;
      if (!best || score < best.score) {
        best = { area, hit: clampedHit, score };
      }
      return;
    }

    const screenBounds = getTeachScreenBounds(area);
    if (!screenBounds) return;
    const distance = distanceToScreenRect(screenX, screenY, screenBounds);
    if (distance > 68) return;
    if (!nearest || distance < nearest.distance) {
      nearest = { area, hit: clampedHit, distance };
    }
  });
  return best || nearest;
}

function clampTeachHitToArea(hit, area) {
  return {
    ...hit,
    x: clamp(hit.x, area.minX, area.maxX),
    z: clamp(hit.z, area.minZ, area.maxZ)
  };
}

function getTeachScreenBounds(area) {
  const corners = [
    projectPoint({ x: area.minX, y: area.captureY, z: area.minZ }),
    projectPoint({ x: area.maxX, y: area.captureY, z: area.minZ }),
    projectPoint({ x: area.maxX, y: area.captureY, z: area.maxZ }),
    projectPoint({ x: area.minX, y: area.captureY, z: area.maxZ })
  ];
  if (corners.some((corner) => !corner.visible)) return null;
  const xs = corners.map((corner) => corner.x);
  const ys = corners.map((corner) => corner.y);
  const pad = 18;
  return {
    minX: Math.min(...xs) - pad,
    maxX: Math.max(...xs) + pad,
    minY: Math.min(...ys) - pad,
    maxY: Math.max(...ys) + pad
  };
}

function distanceToScreenRect(x, y, rect) {
  const dx = x < rect.minX ? rect.minX - x : x > rect.maxX ? x - rect.maxX : 0;
  const dy = y < rect.minY ? rect.minY - y : y > rect.maxY ? y - rect.maxY : 0;
  return Math.hypot(dx, dy);
}

function teachRoleAtScreen(roleKey, screenX, screenY) {
  const role = getTeachRole(roleKey);
  if (!role) return false;
  const teachHit = findTeachHit(screenX, screenY);
  if (!teachHit) {
    addLog(`${role.label} 需要点在某个设备表面上。`, "warn");
    return false;
  }
  const { area, hit } = teachHit;
  const point = currentStage().points[area.zone];
  state.taughtPoints[role.key] = {
    x: hit.x,
    y: point.y,
    z: hit.z,
    zone: area.zone,
    label: role.label
  };
  state.teachingRoleKey = null;
  addLog(`${role.label} 点位已更新到${displayZoneName(area.zone)}。`, "success");
  renderTeachList();
  renderCommandGrid();
  renderSceneGuide();
  drawScene();
  return true;
}

function partAtCurrentPoint() {
  const role = currentRole();
  if (!role) return null;
  const zone = currentRoleZone(role);
  return state.runtime.parts.find((part) => part.location === zone && !part.carried);
}

function runProgram() {
  if (state.running) return;
  if (state.program.length === 0) {
    addLog("程序区为空，先添加几条指令。", "warn");
    return;
  }
  executeProgram().catch((error) => {
    console.error(error);
    state.running = false;
    addLog("执行中断，请检查程序后重试。", "warn");
    renderStatus();
  });
}

async function executeProgram() {
  state.running = true;
  state.animationToken += 1;
  resetRuntime();
  updateSummary("程序执行中，正在三维工作站内模拟机械臂节拍。");
  addLog("开始执行程序。");
  renderProgram();
  renderStatus();
  drawScene();

  for (let i = 0; i < state.program.length; i += 1) {
    state.activeCommandIndex = i;
    state.executedCount = i;
    renderProgram();
    renderStatus();
    await executeStep(state.program[i]);
  }

  state.executedCount = state.program.length;
  state.activeCommandIndex = -1;
  state.running = false;
  renderProgram();
  renderStatus();
  finalizeRun();
}

async function executeStep(step) {
  if (step.type === "move") {
    addLog(`执行 ${step.label}`);
    await animateMove(step.value);
    return;
  }
  if (step.type === "grip") {
    addLog(`执行 ${step.label}`);
    await executeGrip(step.value);
    return;
  }
  if (step.type === "wait") {
    addLog(`执行 ${step.label}`);
    await executeWait();
  }
}

async function animateMove(pointName) {
  let point = null;
  let role = null;
  if (pointName === "HOME") {
    point = currentStage().points.HOME;
  } else {
    role = getTeachRole(pointName);
    point = state.taughtPoints[pointName];
  }
  if (!point) {
    if (role) {
      const fallback = currentStage().points[role.zone];
      if (fallback) {
        point = fallback;
      }
    }
  }
  if (!point) {
    addLog(`点位 ${pointName} 暂不可用。`, "warn");
    return;
  }
  const fromPose = { ...state.robot.pose };
  const toPose = solveRobotPose(point, state.robot.pose);
  const token = state.animationToken;
  const start = performance.now();
  const duration = 920;

  await new Promise((resolve) => {
    function tick(now) {
      if (token !== state.animationToken) {
        resolve();
        return;
      }
      const t = clamp((now - start) / duration, 0, 1);
      const eased = easeInOut(t);
      state.robot.pose = {
        baseYaw: lerpAngle(fromPose.baseYaw, toPose.baseYaw, eased),
        shoulder: lerpAngle(fromPose.shoulder, toPose.shoulder, eased),
        elbow: lerpAngle(fromPose.elbow, toPose.elbow, eased),
        wrist: lerpAngle(fromPose.wrist, toPose.wrist, eased)
      };
      drawScene();
      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        resolve();
      }
    }
    requestAnimationFrame(tick);
  });

  state.robot.pose = toPose;
  state.robot.point = role ? role.label : currentStage().points[pointName]?.label || pointName;
  state.robot.currentRoleKey = role ? role.key : null;
  const carrying = currentCarry();
  if (carrying) {
    carrying.carried = true;
  }
  if (carrying && currentRoleZone(role) === "SAFE") {
    carrying.safeTransfers += 1;
    state.runtime.safeVisitedThisTransfer = true;
  }
  renderStatus();
  drawScene();
}

async function executeGrip(mode) {
  if (mode === "CLOSE") {
    state.robot.gripClosed = true;
    const carrying = currentCarry();
    if (carrying) {
      addLog("夹爪已经抓着工件，不需要重复闭合。", "warn");
      renderStatus();
      drawScene();
      await sleep(260);
      return;
    }

    const part = partAtCurrentPoint();
    if (!part) {
      addLog(`当前位置 ${state.robot.point} 没有可抓取工件。`, "warn");
      renderStatus();
      drawScene();
      await sleep(260);
      return;
    }

    part.carried = true;
    part.pickLocation = part.location;
    state.robot.carryingId = part.id;
    state.runtime.safeVisitedThisTransfer = false;
    addLog(`已抓取 ${part.label}。`, "success");
  } else {
    state.robot.gripClosed = false;
    const carrying = currentCarry();
    if (!carrying) {
      addLog("夹爪已经打开，但当前没有携带工件。", "warn");
      renderStatus();
      drawScene();
      await sleep(260);
      return;
    }

    const role = currentRole();
    if (!role) {
      state.robot.gripClosed = true;
      addLog("当前位置不是有效点位，不能直接放下工件。", "warn");
      renderStatus();
      drawScene();
      await sleep(260);
      return;
    }
    const roleZone = currentRoleZone(role);
    if (roleZone === "SAFE") {
      state.robot.gripClosed = true;
      addLog("安全点只用于过渡，不作为最终放料点。", "warn");
      renderStatus();
      drawScene();
      await sleep(260);
      return;
    }

    if (
      currentStage().requiresSafeTransfer &&
      roleZone !== carrying.pickLocation &&
      !state.runtime.safeVisitedThisTransfer
    ) {
      carrying.unsafe = true;
      state.runtime.violations += 1;
      addLog(`${carrying.label} 没有经过 SAFE 就完成跨工位转运。`, "warn");
    }

    carrying.location = roleZone;
    carrying.carried = false;
    state.robot.carryingId = null;
    addLog(`已在 ${state.robot.point} 放下 ${carrying.label}。`, "success");
  }

  renderStatus();
  drawScene();
  await sleep(300);
}

async function executeWait() {
  const carrying = currentCarry();
  if (carrying) {
    addLog("抓着工件时 WAIT 不会完成检测，请先把工件放到工位上。", "warn");
    await sleep(780);
    return;
  }

  const part = partAtCurrentPoint();
  const role = currentRole();
  if (role && currentRoleZone(role) === "INSPECT" && part) {
    part.inspected = true;
    addLog(`${part.label} 已完成检测。`, "success");
  } else {
    addLog(`在 ${state.robot.point} 执行停留，没有触发额外工艺效果。`);
  }
  drawScene();
  await sleep(780);
}

function finalizeRun() {
  const stage = currentStage();
  const success = stage.success(state.runtime);
  const perfect = stage.perfect(state.runtime);

  if (!success) {
    updateSummary("程序执行完毕，但任务没有达成。优先检查安全点、检测停留和目标工位是否正确。");
    addLog("任务未完成，请根据日志调整程序。", "warn");
    return;
  }

  const stars = calculateStars(success, perfect);
  state.starsByStage[stage.id] = Math.max(state.starsByStage[stage.id] || 0, stars);
  if (state.currentStageIndex + 1 < STAGES.length) {
    state.unlockedStageCount = Math.max(state.unlockedStageCount, state.currentStageIndex + 2);
  }
  saveProgress();
  renderStageList();
  renderStageMeta();
  renderStatus();
  updateSummary(`通关成功，获得 ${starString(stars)}。现在可以继续优化程序，或者直接挑战下一关。`);
  addLog(`通关成功，获得 ${starString(stars)}。`, "success");
}

function calculateStars(success, perfect) {
  if (!success) return 0;
  let stars = 1;
  if (state.program.length <= currentStage().par) stars += 1;
  if (perfect && state.runtime.violations === 0) stars += 1;
  return Math.min(stars, 3);
}

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  state.scene.width = rect.width;
  state.scene.height = rect.height;
  state.scene.dpr = dpr;
  canvas.width = Math.floor(rect.width * dpr);
  canvas.height = Math.floor(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawScene();
}

function drawScene() {
  if (!ctx || !state.scene.width || !state.scene.height) return;
  const w = state.scene.width;
  const h = state.scene.height;
  const joints = robotJoints(state.robot.pose);

  ctx.clearRect(0, 0, w, h);
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#081421");
  bg.addColorStop(1, "#03070d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  drawAmbientGlow(w, h);
  drawFloorGrid();
  drawPerimeter();
  drawStations();
  drawTeachVolumes();
  drawParts();
  drawRobotBody(joints);
  drawCarriedPart(joints);
  drawRobotEndEffector(joints);
  drawTaughtMarkers();
  drawStationLabels();
}

function drawAmbientGlow(w, h) {
  const glowA = ctx.createRadialGradient(w * 0.25, h * 0.2, 0, w * 0.25, h * 0.2, w * 0.4);
  glowA.addColorStop(0, "rgba(87, 217, 255, 0.16)");
  glowA.addColorStop(1, "rgba(87, 217, 255, 0)");
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, w, h);

  const glowB = ctx.createRadialGradient(w * 0.8, h * 0.25, 0, w * 0.8, h * 0.25, w * 0.35);
  glowB.addColorStop(0, "rgba(255, 207, 103, 0.08)");
  glowB.addColorStop(1, "rgba(255, 207, 103, 0)");
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, w, h);
}

function drawFloorGrid() {
  const step = 40;
  for (let x = -SCENE.floorSize; x <= SCENE.floorSize; x += step) {
    drawLine3D({ x, y: 0, z: -SCENE.floorSize }, { x, y: 0, z: SCENE.floorSize }, "rgba(87, 217, 255, 0.08)", 1);
  }
  for (let z = -SCENE.floorSize; z <= SCENE.floorSize; z += step) {
    drawLine3D({ x: -SCENE.floorSize, y: 0, z }, { x: SCENE.floorSize, y: 0, z }, "rgba(87, 217, 255, 0.08)", 1);
  }

  drawLine3D({ x: -SCENE.floorSize, y: 0, z: 0 }, { x: SCENE.floorSize, y: 0, z: 0 }, "rgba(255,255,255,0.08)", 1.2);
  drawLine3D({ x: 0, y: 0, z: -SCENE.floorSize }, { x: 0, y: 0, z: SCENE.floorSize }, "rgba(255,255,255,0.08)", 1.2);
  drawFloorDecals();
}

function drawFloorDecals() {
  drawGroundShadow({ x: 0, y: 0, z: 0 }, 96, 84, "rgba(87, 217, 255, 0.14)");
  drawFloorRing({ x: 0, y: 0, z: 0 }, 122, "#57d9ff");
  drawFloorLane({ x: -150, y: 0, z: 122 }, 220, 22, "#ffcf67");
  drawFloorLane({ x: 146, y: 0, z: -78 }, 230, 22, "#68e7b4");
}

function drawPerimeter() {
  const corners = [
    { x: -320, y: 0, z: -230 },
    { x: 320, y: 0, z: -230 },
    { x: 320, y: 0, z: 235 },
    { x: -320, y: 0, z: 235 }
  ];

  for (let i = 0; i < corners.length; i += 1) {
    const a = corners[i];
    const b = corners[(i + 1) % corners.length];
    drawLine3D(a, b, "rgba(255,255,255,0.08)", 1.3);
  }

  for (let i = 0; i < corners.length; i += 1) {
    const p = corners[i];
    drawBox({ x: p.x, y: 36, z: p.z }, { x: 8, y: 72, z: 8 }, "#1c2e42");
    drawBox({ x: p.x, y: 74, z: p.z }, { x: 12, y: 6, z: 12 }, i % 2 === 0 ? "#57d9ff" : "#ffcf67");
  }

  drawFencePanel({ x: 0, y: 46, z: -230 }, { x: 616, y: 76, z: 4 });
  drawFencePanel({ x: 320, y: 46, z: 2 }, { x: 4, y: 76, z: 454 });
  drawFencePanel({ x: -320, y: 46, z: 2 }, { x: 4, y: 76, z: 454 });
  drawFencePanel({ x: 0, y: 18, z: 235 }, { x: 220, y: 14, z: 8 });
}

function drawStations() {
  const stage = currentStage();
  Object.entries(stage.points).forEach(([key, point]) => {
    if (point.zone === "source") {
      drawConveyor(point, key);
    } else if (point.zone === "target") {
      if (key.includes("PALLET")) {
        drawPallet(point, key);
      } else {
        drawMachine(point, key);
      }
    } else if (point.zone === "inspect") {
      drawInspectionDesk(point);
    } else if (point.zone === "safe") {
      drawSafeBeacon(point);
    } else {
      drawHomeBeacon(point);
    }
  });
}

function drawTeachVolumes() {
  const role = getTeachRole(state.teachingRoleKey);
  if (!role) return;
  const selectedZone = currentRoleZone(role);
  Object.keys(currentStage().points).forEach((zoneKey) => {
    const point = currentStage().points[zoneKey];
    const spec = getStationSpec(zoneKey);
    const active = zoneKey === selectedZone;
    const color = active ? "#57d9ff" : "rgba(255,255,255,0.28)";
    drawWireBox(
      { x: point.x, y: spec.teachY + 10, z: point.z },
      { x: spec.halfX * 1.56, y: 20, z: spec.halfZ * 1.56 },
      color
    );
  });
}

function drawTaughtMarkers() {
  const drawn = [];
  currentStage().teachRoles.forEach((role) => {
    const point = state.taughtPoints[role.key];
    if (!point) return;
    const color = role.kind === "safe" ? "#57d9ff" : role.kind === "inspect" ? "#ffcf67" : "#68e7b4";
    const markerHeight = taughtMarkerHeight(point);
    const anchor = projectPoint({ x: point.x, y: markerHeight, z: point.z });
    if (!anchor.visible) return;
    const side = anchor.x < state.scene.width * 0.5 ? 1 : -1;
    let offsetY = -6;
    drawn.forEach((item) => {
      const closeX = Math.abs((item.x + item.side * 120) - (anchor.x + side * 120)) < 136;
      const closeY = Math.abs((item.y + item.offsetY) - (anchor.y + offsetY)) < 28;
      if (closeX && closeY) {
        offsetY += 28;
      }
    });
    drawn.push({ x: anchor.x, y: anchor.y, side, offsetY });
    drawTeachMarker(point, role.short, color, side, offsetY, markerHeight);
  });
}

function drawConveyor(point) {
  drawGroundShadow(point, 64, 42, "rgba(0,0,0,0.26)");
  drawBox({ x: point.x, y: 12, z: point.z }, { x: 112, y: 10, z: 84 }, "#172632");
  drawBox({ x: point.x, y: 18, z: point.z }, { x: 90, y: 36, z: 70 }, "#243f58");
  drawBox({ x: point.x, y: 38, z: point.z }, { x: 98, y: 6, z: 76 }, "#557998");
  drawBox({ x: point.x, y: 44, z: point.z }, { x: 94, y: 2, z: 72 }, "#1a242f");
  for (let offset = -28; offset <= 28; offset += 14) {
    drawBox({ x: point.x + offset, y: 41, z: point.z }, { x: 8, y: 4, z: 64 }, "#8ea7be");
  }
  drawBox({ x: point.x - 46, y: 28, z: point.z - 24 }, { x: 10, y: 18, z: 10 }, "#182734");
  drawBox({ x: point.x + 46, y: 28, z: point.z + 24 }, { x: 10, y: 18, z: 10 }, "#182734");
  drawBox({ x: point.x - 44, y: 46, z: point.z - 30 }, { x: 12, y: 8, z: 8 }, "#ffcf67");
  drawBox({ x: point.x - 44, y: 56, z: point.z - 30 }, { x: 12, y: 8, z: 8 }, "#68e7b4");
  drawBox({ x: point.x + 52, y: 24, z: point.z - 22 }, { x: 12, y: 20, z: 20 }, "#314b63");
  drawBox({ x: point.x + 52, y: 32, z: point.z - 22 }, { x: 8, y: 6, z: 8 }, "#8be8ff");
  drawBox({ x: point.x - 58, y: 18, z: point.z }, { x: 10, y: 12, z: 38 }, "#243645");
  drawMarkerDisc(point, "#57d9ff", 34);
}

function drawMachine(point) {
  drawGroundShadow(point, 74, 58, "rgba(0,0,0,0.28)");
  drawBox({ x: point.x, y: 14, z: point.z }, { x: 126, y: 12, z: 106 }, "#172733");
  drawBox({ x: point.x, y: 42, z: point.z }, { x: 116, y: 84, z: 96 }, "#22384e");
  drawBox({ x: point.x - 12, y: 48, z: point.z + 32 }, { x: 62, y: 46, z: 10 }, "#84b7e5");
  drawBox({ x: point.x + 26, y: 50, z: point.z - 30 }, { x: 20, y: 50, z: 16 }, "#304d69");
  drawBox({ x: point.x + 44, y: 58, z: point.z - 18 }, { x: 18, y: 56, z: 24 }, "#314f6d");
  drawBox({ x: point.x + 10, y: 18, z: point.z + 40 }, { x: 36, y: 12, z: 18 }, "#1a242f");
  drawBox({ x: point.x + 10, y: 28, z: point.z + 40 }, { x: 20, y: 6, z: 8 }, "#57d9ff");
  drawBox({ x: point.x - 40, y: 52, z: point.z - 10 }, { x: 16, y: 44, z: 28 }, "#425f78");
  drawBox({ x: point.x - 40, y: 56, z: point.z + 6 }, { x: 12, y: 18, z: 3 }, "#a9dcff");
  drawBox({ x: point.x + 42, y: 82, z: point.z - 18 }, { x: 10, y: 12, z: 10 }, "#66e4b5");
  drawBox({ x: point.x + 42, y: 97, z: point.z - 18 }, { x: 10, y: 10, z: 10 }, "#ffcf67");
  drawBox({ x: point.x + 42, y: 109, z: point.z - 18 }, { x: 10, y: 10, z: 10 }, "#ff7d87");
  drawBox({ x: point.x - 54, y: 62, z: point.z - 32 }, { x: 8, y: 70, z: 8 }, "#233949");
  drawBox({ x: point.x - 54, y: 102, z: point.z - 32 }, { x: 18, y: 12, z: 18 }, "#57d9ff");
  drawMarkerDisc(point, "#68e7b4", 32);
}

function drawInspectionDesk(point) {
  drawGroundShadow(point, 52, 40, "rgba(0,0,0,0.24)");
  drawBox({ x: point.x, y: 12, z: point.z }, { x: 90, y: 10, z: 78 }, "#172733");
  drawBox({ x: point.x, y: 20, z: point.z }, { x: 76, y: 40, z: 66 }, "#294658");
  drawBox({ x: point.x, y: 46, z: point.z }, { x: 86, y: 6, z: 76 }, "#6f90aa");
  drawBox({ x: point.x + 16, y: 76, z: point.z - 10 }, { x: 22, y: 34, z: 6 }, "#8be8ff");
  drawBox({ x: point.x - 20, y: 72, z: point.z + 14 }, { x: 8, y: 46, z: 8 }, "#456883");
  drawBox({ x: point.x - 20, y: 94, z: point.z + 14 }, { x: 28, y: 4, z: 24 }, "#caf3ff");
  drawBox({ x: point.x + 30, y: 34, z: point.z + 26 }, { x: 14, y: 18, z: 14 }, "#30495f");
  drawBox({ x: point.x + 30, y: 44, z: point.z + 26 }, { x: 8, y: 8, z: 8 }, "#ffcf67");
  drawBox({ x: point.x - 30, y: 32, z: point.z - 22 }, { x: 12, y: 24, z: 12 }, "#213445");
  drawBox({ x: point.x - 30, y: 44, z: point.z - 22 }, { x: 18, y: 3, z: 26 }, "#a6f1ff");
  drawMarkerDisc(point, "#ffcf67", 30);
}

function drawPallet(point, key) {
  drawGroundShadow(point, 52, 40, "rgba(0,0,0,0.18)");
  drawBox({ x: point.x, y: 10, z: point.z }, { x: 88, y: 20, z: 68 }, "#6a4624");
  for (let i = -24; i <= 24; i += 16) {
    drawBox({ x: point.x + i, y: 18, z: point.z }, { x: 10, y: 4, z: 72 }, "#8b5a2d");
  }
  drawBox({ x: point.x - 32, y: 18, z: point.z - 20 }, { x: 6, y: 16, z: 6 }, "#563316");
  drawBox({ x: point.x + 32, y: 18, z: point.z + 20 }, { x: 6, y: 16, z: 6 }, "#563316");
  drawBox({ x: point.x, y: 23, z: point.z }, { x: 94, y: 2, z: 74 }, key.endsWith("A") ? "#68e7b4" : "#ff8f95");
  drawMarkerDisc(point, key.endsWith("A") ? "#68e7b4" : "#ff8f95", 28);
}

function drawSafeBeacon(point) {
  drawGroundShadow(point, 34, 34, "rgba(0,0,0,0.18)");
  drawMarkerDisc(point, "#57d9ff", 34);
  drawBox({ x: point.x, y: 12, z: point.z }, { x: 42, y: 24, z: 42 }, "#21384d");
  drawBox({ x: point.x, y: 68, z: point.z }, { x: 18, y: 112, z: 18 }, "#2f5975");
  drawBox({ x: point.x, y: 104, z: point.z }, { x: 36, y: 8, z: 36 }, "#1f3446");
  drawBox({ x: point.x, y: 128, z: point.z }, { x: 28, y: 18, z: 28 }, "#57d9ff");
}

function drawHomeBeacon(point) {
  drawGroundShadow(point, 30, 30, "rgba(0,0,0,0.16)");
  drawMarkerDisc(point, "#9bb6d0", 26);
  drawBox({ x: point.x, y: 8, z: point.z }, { x: 52, y: 16, z: 52 }, "#223649");
  drawBox({ x: point.x, y: 42, z: point.z }, { x: 30, y: 84, z: 30 }, "#2a4258");
  drawBox({ x: point.x, y: 82, z: point.z }, { x: 18, y: 10, z: 18 }, "#8ca7c1");
}

function drawMarkerDisc(point, color, radius) {
  const center = projectPoint({ x: point.x, y: 1, z: point.z });
  if (!center.visible) return;
  const r = radius * center.scale * 0.12;
  ctx.beginPath();
  ctx.ellipse(center.x, center.y, r, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fillStyle = withAlpha(color, 0.18);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = withAlpha(color, 0.75);
  ctx.stroke();
}

function drawGroundShadow(point, radiusX, radiusZ, color) {
  const center = projectPoint({ x: point.x, y: 1, z: point.z });
  if (!center.visible) return;
  const rx = Math.max(10, radiusX * center.scale * 0.12);
  const ry = Math.max(4, radiusZ * center.scale * 0.05);
  ctx.beginPath();
  ctx.ellipse(center.x, center.y + 6, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawFloorRing(point, radius, color) {
  const center = projectPoint({ x: point.x, y: 1, z: point.z });
  if (!center.visible) return;
  const rx = Math.max(16, radius * center.scale * 0.12);
  const ry = Math.max(7, radius * center.scale * 0.048);
  ctx.beginPath();
  ctx.ellipse(center.x, center.y + 3, rx, ry, 0, 0, Math.PI * 2);
  ctx.strokeStyle = withAlpha(color, 0.38);
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawFloorLane(point, width, depth, color) {
  const frontLeft = projectPoint({ x: point.x - width / 2, y: 1, z: point.z - depth / 2 });
  const frontRight = projectPoint({ x: point.x + width / 2, y: 1, z: point.z - depth / 2 });
  const backRight = projectPoint({ x: point.x + width / 2, y: 1, z: point.z + depth / 2 });
  const backLeft = projectPoint({ x: point.x - width / 2, y: 1, z: point.z + depth / 2 });
  if ([frontLeft, frontRight, backRight, backLeft].some((item) => !item.visible)) return;
  ctx.beginPath();
  ctx.moveTo(frontLeft.x, frontLeft.y);
  ctx.lineTo(frontRight.x, frontRight.y);
  ctx.lineTo(backRight.x, backRight.y);
  ctx.lineTo(backLeft.x, backLeft.y);
  ctx.closePath();
  ctx.strokeStyle = withAlpha(color, 0.28);
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function taughtMarkerHeight(point) {
  const zoneHeights = {
    HOME: 36,
    FEEDER: 34,
    FEEDER_A: 34,
    FEEDER_B: 34,
    SAFE: 54,
    CNC: 44,
    INSPECT: 48,
    PALLET: 30,
    PALLET_A: 30,
    PALLET_B: 30
  };
  return Math.min(point.y + 10, zoneHeights[point.zone] || 40);
}

function drawTeachMarker(point, label, color, side = 1, offsetY = 0, markerHeight = taughtMarkerHeight(point)) {
  drawLine3D({ x: point.x, y: 2, z: point.z }, { x: point.x, y: markerHeight, z: point.z }, withAlpha(color, 0.62), 1.6);
  drawMarkerDisc(point, color, 24);
  const screen = projectPoint({ x: point.x, y: markerHeight, z: point.z });
  if (!screen.visible) return;
  const zoneName = displayZoneName(point.zone);
  const combinedLabel = `${label} ${zoneName}`;
  const labelWidth = Math.max(74, combinedLabel.length * 12 + 18);
  const labelX = screen.x + side * (labelWidth / 2 + 64);
  const labelY = screen.y + offsetY;
  const joinX = labelX + (side >= 0 ? -labelWidth / 2 + 10 : labelWidth / 2 - 10);
  const joinY = labelY;
  const elbowX = screen.x + side * 24;

  ctx.strokeStyle = withAlpha(color, 0.82);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(screen.x, screen.y);
  ctx.lineTo(elbowX, screen.y);
  ctx.lineTo(joinX, joinY);
  ctx.stroke();

  ctx.fillStyle = "rgba(6, 14, 24, 0.84)";
  roundRect(labelX - labelWidth / 2, labelY - 14, labelWidth, 22, 10);
  ctx.fill();
  ctx.strokeStyle = withAlpha(color, 0.7);
  ctx.stroke();
  ctx.fillStyle = "#eef6ff";
  ctx.font = '11px "Trebuchet MS", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText(combinedLabel, labelX, labelY + 1);
}

function drawWireBox(center, size, color) {
  const hx = size.x / 2;
  const hy = size.y / 2;
  const hz = size.z / 2;
  const vertices = [
    { x: center.x - hx, y: center.y - hy, z: center.z - hz },
    { x: center.x + hx, y: center.y - hy, z: center.z - hz },
    { x: center.x + hx, y: center.y - hy, z: center.z + hz },
    { x: center.x - hx, y: center.y - hy, z: center.z + hz },
    { x: center.x - hx, y: center.y + hy, z: center.z - hz },
    { x: center.x + hx, y: center.y + hy, z: center.z - hz },
    { x: center.x + hx, y: center.y + hy, z: center.z + hz },
    { x: center.x - hx, y: center.y + hy, z: center.z + hz }
  ];
  const edges = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7]
  ];
  edges.forEach(([a, b]) => drawLine3D(vertices[a], vertices[b], withAlpha(color, 0.62), 1.4));
}

function drawFencePanel(center, size) {
  drawBox(center, size, "#183045");
  drawBox({ x: center.x, y: center.y, z: center.z }, { x: Math.max(size.x - 6, 2), y: Math.max(size.y - 10, 8), z: Math.max(size.z - 2, 2) }, "#2a4a61");
}

function drawParts() {
  state.runtime.parts.forEach((part) => {
    if (part.carried) return;
    const point = currentStage().points[part.location];
    if (!point) return;
    drawWorkpiece(part, point);
  });
}

function drawWorkpiece(part, point) {
  const dims = getWorkpieceDimensions(part);
  const accent = part.inspected ? "#68e7b4" : "#f2f7ff";
  if (part.id.includes("gear")) {
    drawBox({ x: point.x, y: point.y + dims.y / 2, z: point.z }, dims, part.color, accent);
    drawBox({ x: point.x, y: point.y + dims.y / 2, z: point.z }, { x: 12, y: 20, z: 12 }, "#31485f", accent);
    drawBox({ x: point.x + 12, y: point.y + dims.y / 2, z: point.z }, { x: 4, y: 18, z: 20 }, part.color, accent);
    drawBox({ x: point.x - 12, y: point.y + dims.y / 2, z: point.z }, { x: 4, y: 18, z: 20 }, part.color, accent);
    drawBox({ x: point.x, y: point.y + dims.y / 2, z: point.z + 12 }, { x: 20, y: 18, z: 4 }, part.color, accent);
    drawBox({ x: point.x, y: point.y + dims.y / 2, z: point.z - 12 }, { x: 20, y: 18, z: 4 }, part.color, accent);
    return;
  }
  if (part.id.includes("valve")) {
    drawBox({ x: point.x, y: point.y + dims.y / 2, z: point.z }, dims, part.color, accent);
    drawBox({ x: point.x - 12, y: point.y + dims.y / 2, z: point.z }, { x: 8, y: 16, z: 26 }, "#60748a", accent);
    drawBox({ x: point.x + 12, y: point.y + dims.y / 2, z: point.z }, { x: 8, y: 16, z: 26 }, "#60748a", accent);
    drawBox({ x: point.x, y: point.y + dims.y + 2, z: point.z }, { x: 10, y: 8, z: 10 }, "#e6efff", accent);
    return;
  }
  drawBox({ x: point.x, y: point.y + dims.y / 2, z: point.z }, dims, part.color, accent);
  drawBox({ x: point.x, y: point.y + dims.y, z: point.z }, { x: 12, y: 4, z: 12 }, "#f8fbff", accent);
}

function getWorkpieceDimensions(part) {
  if (part.id.includes("gear")) return { x: 28, y: 18, z: 28 };
  if (part.id.includes("valve")) return { x: 30, y: 24, z: 18 };
  return { x: 24, y: 24, z: 24 };
}

function carriedWorkpiecePoint(joints, part) {
  const axis = normalize3(sub3(joints.tool, joints.wrist));
  const dims = getWorkpieceDimensions(part);
  const forward = 16;
  return {
    x: joints.tool.x + axis.x * forward,
    y: joints.tool.y + Math.max(4, dims.y * 0.22),
    z: joints.tool.z + axis.z * forward
  };
}

function drawCarriedPart(joints) {
  const part = currentCarry();
  if (!part) return;
  drawWorkpiece(part, carriedWorkpiecePoint(joints, part));
}

function drawRobotBody(joints = robotJoints(state.robot.pose)) {
  drawRobotBase();
  drawRobotLink(joints.baseTop, joints.elbow, "#5fdfff", "#1f95c8");
  drawRobotLink(joints.elbow, joints.wrist, "#ffd56e", "#c2862d");
  drawRobotLink(joints.wrist, joints.tool, "#ffab7b", "#d86a4a");
  drawRobotShells(joints);

  drawRobotJoint(joints.baseTop, 16, "#5fdfff");
  drawRobotJoint(joints.elbow, 13, "#cff7ff");
  drawRobotJoint(joints.wrist, 12, "#ffe7ad");
}

function drawRobotEndEffector(joints = robotJoints(state.robot.pose)) {
  drawRobotJoint(joints.tool, 9, "#ffc4a1");
  drawGripper(joints.wrist, joints.tool, state.robot.gripClosed);
}

function drawRobotBase() {
  drawGroundShadow({ x: 0, y: 0, z: 0 }, 74, 70, "rgba(0,0,0,0.34)");
  drawFloorRing({ x: 0, y: 0, z: 0 }, 74, "#57d9ff");
  drawBox({ x: 0, y: 8, z: 0 }, { x: 108, y: 12, z: 108 }, "#14222f");
  drawBox({ x: 0, y: 16, z: 0 }, { x: 82, y: 32, z: 82 }, "#294760");
  drawBox({ x: 0, y: 36, z: 0 }, { x: 54, y: 14, z: 54 }, "#4b87b2");
  drawBox({ x: 0, y: 52, z: 0 }, { x: 22, y: 20, z: 22 }, "#9bcfff");
  drawBox({ x: 0, y: 74, z: 0 }, { x: 34, y: 50, z: 34 }, "#3c6e92");
  drawBox({ x: 0, y: 100, z: 0 }, { x: 18, y: 8, z: 18 }, "#dff4ff");
}

function drawRobotLink(a, b, colorA, colorB, width = 12) {
  const pa = projectPoint(a);
  const pb = projectPoint(b);
  if (!pa.visible || !pb.visible) return;
  const gradient = ctx.createLinearGradient(pa.x, pa.y, pb.x, pb.y);
  gradient.addColorStop(0, colorA);
  gradient.addColorStop(1, colorB);
  ctx.strokeStyle = "rgba(0,0,0,0.26)";
  ctx.lineCap = "round";
  ctx.lineWidth = width + 6;
  ctx.beginPath();
  ctx.moveTo(pa.x, pa.y + 3);
  ctx.lineTo(pb.x, pb.y + 3);
  ctx.stroke();

  ctx.strokeStyle = gradient;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(pa.x, pa.y);
  ctx.lineTo(pb.x, pb.y);
  ctx.stroke();

  ctx.strokeStyle = "rgba(255,255,255,0.24)";
  ctx.lineWidth = Math.max(2, width * 0.22);
  ctx.beginPath();
  ctx.moveTo(pa.x - 2, pa.y - 2);
  ctx.lineTo(pb.x - 2, pb.y - 2);
  ctx.stroke();
}

function drawRobotShells(joints) {
  drawRobotCover(joints.baseTop, { x: 34, y: 18, z: 30 }, "#6ab6eb");
  drawRobotCover(joints.elbow, { x: 22, y: 18, z: 22 }, "#ffe08f");
  drawRobotCover(joints.wrist, { x: 18, y: 16, z: 18 }, "#ffbf97");
  drawRobotCable(joints.baseTop, joints.elbow, "rgba(17, 31, 43, 0.82)");
  drawRobotCable(joints.elbow, joints.wrist, "rgba(36, 29, 21, 0.78)");
}

function drawRobotCover(center, size, color) {
  drawBox({ x: center.x, y: center.y, z: center.z }, size, color, "rgba(255,255,255,0.14)");
}

function drawRobotCable(a, b, color) {
  const pa = projectPoint(a);
  const pb = projectPoint(b);
  if (!pa.visible || !pb.visible) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(pa.x, pa.y);
  ctx.quadraticCurveTo((pa.x + pb.x) * 0.5, Math.max(pa.y, pb.y) + 18, pb.x, pb.y);
  ctx.stroke();
}

function drawRobotJoint(point, radius, color) {
  const p = projectPoint(point);
  if (!p.visible) return;
  const r = radius * p.scale * 0.18;
  const grad = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, 0, p.x, p.y, r * 1.3);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.2, color);
  grad.addColorStop(1, "#122535");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.stroke();
}

function drawGripper(wrist, tool, closed) {
  const wristScreen = projectPoint(wrist);
  const toolScreen = projectPoint(tool);
  if (!wristScreen.visible || !toolScreen.visible) return;

  let axis = normalize2(toolScreen.x - wristScreen.x, toolScreen.y - wristScreen.y);
  if (Math.abs(axis.x) < 0.001 && Math.abs(axis.y) < 0.001) {
    axis = { x: 0, y: -1 };
  }
  const angle = Math.atan2(axis.y, axis.x);
  const scale = toolScreen.scale;
  const bodyLength = Math.max(20, scale * 4.1);
  const bodyWidth = Math.max(16, scale * 2.7);
  const adapterLength = Math.max(8, scale * 1.5);
  const railLength = Math.max(14, scale * 2.2);
  const fingerLength = Math.max(18, scale * 3.1);
  const fingerThickness = Math.max(6, scale * 1.05);
  const gap = closed ? Math.max(8, scale * 0.95) : Math.max(20, scale * 2.4);
  const bodyCenterX = toolScreen.x + axis.x * 3;
  const bodyCenterY = toolScreen.y + axis.y * 3;
  const bodyBackX = bodyCenterX - axis.x * (bodyLength * 0.5 + adapterLength * 0.2);
  const bodyBackY = bodyCenterY - axis.y * (bodyLength * 0.5 + adapterLength * 0.2);

  ctx.strokeStyle = "rgba(0,0,0,0.28)";
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(7, scale * 1.35);
  ctx.beginPath();
  ctx.moveTo(wristScreen.x, wristScreen.y);
  ctx.lineTo(bodyBackX, bodyBackY);
  ctx.stroke();

  ctx.strokeStyle = "#ced9e4";
  ctx.lineWidth = Math.max(4, scale * 0.8);
  ctx.beginPath();
  ctx.moveTo(wristScreen.x, wristScreen.y);
  ctx.lineTo(bodyBackX, bodyBackY);
  ctx.stroke();

  ctx.save();
  ctx.translate(bodyCenterX, bodyCenterY);
  ctx.rotate(angle);

  ctx.fillStyle = "rgba(8, 16, 28, 0.96)";
  roundRect(-bodyLength * 0.56, -bodyWidth * 0.52, bodyLength, bodyWidth, 7);
  ctx.fill();
  ctx.strokeStyle = "rgba(177, 226, 255, 0.42)";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  const noseLength = Math.max(9, scale * 1.55);
  ctx.fillStyle = "#d89d33";
  roundRect(bodyLength * 0.08, -bodyWidth * 0.46, noseLength, bodyWidth * 0.92, 4);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 241, 209, 0.4)";
  ctx.stroke();

  const pistonSize = Math.max(4, scale * 0.9);
  ctx.fillStyle = "#9ae9ff";
  roundRect(-pistonSize / 2, -pistonSize / 2, pistonSize, pistonSize, 3);
  ctx.fill();

  const railX = bodyLength * 0.18;
  const railEndX = railX + railLength;
  const railOffset = gap * 0.5;
  ctx.strokeStyle = "#d6e4ef";
  ctx.lineWidth = Math.max(2.4, scale * 0.42);
  [-1, 1].forEach((side) => {
    ctx.beginPath();
    ctx.moveTo(railX, side * railOffset);
    ctx.lineTo(railEndX, side * railOffset);
    ctx.stroke();
  });

  drawGripperJaw(railEndX, railOffset, fingerLength, fingerThickness, -1, closed, scale);
  drawGripperJaw(railEndX, railOffset, fingerLength, fingerThickness, 1, closed, scale);

  ctx.restore();
}

function drawGripperJaw(baseX, railOffset, fingerLength, fingerThickness, side, closed, scale) {
  const centerY = side * railOffset;
  const carriageLength = Math.max(9, scale * 1.55);
  const carriageThickness = Math.max(8, scale * 1.15);
  const toeInset = closed ? Math.max(1.5, scale * 0.25) : Math.max(5, scale * 0.75);
  const x0 = baseX - carriageLength;
  const x1 = baseX + carriageLength * 0.22;
  const x2 = x1 + fingerLength;
  const outerY = centerY + side * carriageThickness * 0.58;
  const innerY = centerY - side * carriageThickness * 0.58;
  const toeY = innerY - side * toeInset;

  ctx.beginPath();
  ctx.moveTo(x0, outerY);
  ctx.lineTo(x1, outerY);
  ctx.lineTo(x2, outerY);
  ctx.lineTo(x2, toeY);
  ctx.lineTo(x2 - fingerThickness * 0.7, toeY);
  ctx.lineTo(x2 - fingerThickness * 0.7, innerY);
  ctx.lineTo(x0, innerY);
  ctx.closePath();
  ctx.fillStyle = "#edf5ff";
  ctx.strokeStyle = "rgba(0,0,0,0.28)";
  ctx.lineWidth = 1.1;
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#8fe2ff";
  roundRect(x0 + 1.4, centerY - side * carriageThickness * 0.34, carriageLength * 0.56, carriageThickness * 0.68, 2);
  ctx.fill();
}

function drawStationLabels() {
  // 工位名称已经合并到 P 点标签里，单独工位标签不再重复绘制。
}

function displayZoneName(zoneKey) {
  const names = {
    HOME: "待机位",
    FEEDER: "上料位",
    FEEDER_A: "齿轮上料位",
    FEEDER_B: "阀体上料位",
    SAFE: "安全点",
    CNC: "加工位",
    INSPECT: "检测台",
    PALLET: "托盘位",
    PALLET_A: "A托盘",
    PALLET_B: "B托盘"
  };
  return names[zoneKey] || zoneKey;
}

function drawBox(center, size, color, edgeColor = null) {
  const faces = boxFaces(center, size);
  faces.sort((a, b) => b.depth - a.depth);
  faces.forEach((face) => {
    const projected = face.points.map(projectPoint);
    if (projected.some((point) => !point.visible)) return;
    ctx.beginPath();
    projected.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.closePath();
    ctx.fillStyle = shade(color, face.shade);
    ctx.fill();
    ctx.strokeStyle = edgeColor || "rgba(255,255,255,0.05)";
    ctx.lineWidth = 1;
    ctx.stroke();
  });
}

function boxFaces(center, size) {
  const hx = size.x / 2;
  const hy = size.y / 2;
  const hz = size.z / 2;
  const v = [
    { x: center.x - hx, y: center.y - hy, z: center.z - hz },
    { x: center.x + hx, y: center.y - hy, z: center.z - hz },
    { x: center.x + hx, y: center.y - hy, z: center.z + hz },
    { x: center.x - hx, y: center.y - hy, z: center.z + hz },
    { x: center.x - hx, y: center.y + hy, z: center.z - hz },
    { x: center.x + hx, y: center.y + hy, z: center.z - hz },
    { x: center.x + hx, y: center.y + hy, z: center.z + hz },
    { x: center.x - hx, y: center.y + hy, z: center.z + hz }
  ];

  return [
    { points: [v[0], v[1], v[5], v[4]], shade: -0.14, depth: avgDepth([v[0], v[1], v[5], v[4]]) },
    { points: [v[1], v[2], v[6], v[5]], shade: -0.08, depth: avgDepth([v[1], v[2], v[6], v[5]]) },
    { points: [v[2], v[3], v[7], v[6]], shade: -0.18, depth: avgDepth([v[2], v[3], v[7], v[6]]) },
    { points: [v[3], v[0], v[4], v[7]], shade: -0.1, depth: avgDepth([v[3], v[0], v[4], v[7]]) },
    { points: [v[4], v[5], v[6], v[7]], shade: 0.12, depth: avgDepth([v[4], v[5], v[6], v[7]]) }
  ];
}

function avgDepth(points) {
  return points.reduce((sum, point) => sum + cameraDepth(point), 0) / points.length;
}

function drawLine3D(a, b, color, width) {
  const pa = projectPoint(a);
  const pb = projectPoint(b);
  if (!pa.visible || !pb.visible) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(pa.x, pa.y);
  ctx.lineTo(pb.x, pb.y);
  ctx.stroke();
}

function roundRect(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
}

function cameraBasis() {
  const target = state.camera.target;
  const eye = {
    x: target.x + state.camera.radius * Math.cos(state.camera.pitch) * Math.sin(state.camera.yaw),
    y: target.y + state.camera.radius * Math.sin(state.camera.pitch),
    z: target.z + state.camera.radius * Math.cos(state.camera.pitch) * Math.cos(state.camera.yaw)
  };
  const forward = normalize3(sub3(target, eye));
  const worldUp = { x: 0, y: 1, z: 0 };
  const right = normalize3(cross3(forward, worldUp));
  const up = cross3(right, forward);
  return { eye, forward, right, up };
}

function projectPoint(point) {
  const basis = cameraBasis();
  const relative = sub3(point, basis.eye);
  const x = dot3(relative, basis.right);
  const y = dot3(relative, basis.up);
  const z = dot3(relative, basis.forward);
  if (z <= 1) {
    return { x: 0, y: 0, scale: 0, visible: false };
  }
  const scale = SCENE.camera.fov / z;
  return {
    x: state.scene.width / 2 + x * scale,
    y: state.scene.height * 0.58 - y * scale,
    scale,
    visible: true,
    depth: z
  };
}

function cameraDepth(point) {
  const basis = cameraBasis();
  return dot3(sub3(point, basis.eye), basis.forward);
}

function screenRay(screenX, screenY) {
  const basis = cameraBasis();
  const nx = (screenX - state.scene.width / 2) / SCENE.camera.fov;
  const ny = (state.scene.height * 0.58 - screenY) / SCENE.camera.fov;
  const dir = normalize3({
    x: basis.forward.x + basis.right.x * nx + basis.up.x * ny,
    y: basis.forward.y + basis.right.y * nx + basis.up.y * ny,
    z: basis.forward.z + basis.right.z * nx + basis.up.z * ny
  });
  return { origin: basis.eye, dir };
}

function intersectScreenWithPlane(screenX, screenY, planeY) {
  const ray = screenRay(screenX, screenY);
  if (Math.abs(ray.dir.y) < 1e-5) return null;
  const t = (planeY - ray.origin.y) / ray.dir.y;
  if (t <= 0) return null;
  return {
    x: ray.origin.x + ray.dir.x * t,
    y: planeY,
    z: ray.origin.z + ray.dir.z * t,
    t
  };
}

function robotJoints(pose) {
  const yaw = pose.baseYaw;
  const elbow = polarToWorld(SCENE.linkLengths[0], pose.shoulder, yaw);
  const forearmAngle = pose.shoulder + pose.elbow;
  const wrist = polarToWorld(SCENE.linkLengths[1], forearmAngle, yaw, elbow);
  const toolAngle = pose.shoulder + pose.elbow + pose.wrist;
  const tool = polarToWorld(SCENE.linkLengths[2], toolAngle, yaw, wrist);

  return {
    baseTop: { x: 0, y: SCENE.baseHeight + 28, z: 0 },
    elbow,
    wrist,
    tool,
    toolDirection: {
      x: Math.sin(yaw),
      y: Math.sin(toolAngle),
      z: Math.cos(yaw)
    }
  };
}

function polarToWorld(length, angle, yaw, origin = { x: 0, y: SCENE.baseHeight + 28, z: 0 }) {
  const radial = Math.cos(angle) * length;
  const vertical = Math.sin(angle) * length;
  return {
    x: origin.x + Math.sin(yaw) * radial,
    y: origin.y + vertical,
    z: origin.z + Math.cos(yaw) * radial
  };
}

function endEffectorPosition(pose) {
  return robotJoints(pose).tool;
}

function solveRobotPose(target, previousPose) {
  const prev = previousPose || state.robot?.pose || {
    baseYaw: -0.1,
    shoulder: 0.8,
    elbow: -1.1,
    wrist: 0.5
  };

  const baseOriginY = SCENE.baseHeight + 28;
  const horizontal = Math.max(Math.hypot(target.x, target.z), 26);
  const height = target.y - baseOriginY;
  const toolPitch = target.zone === "safe" || target.zone === "home" ? 0.15 : -0.3;

  const wristHorizontal = horizontal - Math.cos(toolPitch) * SCENE.linkLengths[2];
  const wristHeight = height - Math.sin(toolPitch) * SCENE.linkLengths[2];
  const reach = clamp(Math.hypot(wristHorizontal, wristHeight), 24, SCENE.linkLengths[0] + SCENE.linkLengths[1] - 6);
  const scale = reach / Math.max(Math.hypot(wristHorizontal, wristHeight), 1);
  const scaledH = wristHorizontal * scale;
  const scaledV = wristHeight * scale;

  const cosElbow = clamp(
    (scaledH * scaledH + scaledV * scaledV - SCENE.linkLengths[0] ** 2 - SCENE.linkLengths[1] ** 2) /
      (2 * SCENE.linkLengths[0] * SCENE.linkLengths[1]),
    -1,
    1
  );
  const elbowCandidates = [Math.acos(cosElbow), -Math.acos(cosElbow)];

  let bestPose = null;
  elbowCandidates.forEach((elbowAngle) => {
    const shoulderAngle =
      Math.atan2(scaledV, scaledH) -
      Math.atan2(
        SCENE.linkLengths[1] * Math.sin(elbowAngle),
        SCENE.linkLengths[0] + SCENE.linkLengths[1] * Math.cos(elbowAngle)
      );
    const wristAngle = toolPitch - shoulderAngle - elbowAngle;
    const candidate = {
      baseYaw: Math.atan2(target.x, target.z),
      shoulder: shoulderAngle,
      elbow: elbowAngle,
      wrist: wristAngle
    };
    const score =
      angleDelta(candidate.baseYaw, prev.baseYaw) +
      angleDelta(candidate.shoulder, prev.shoulder) +
      angleDelta(candidate.elbow, prev.elbow) +
      angleDelta(candidate.wrist, prev.wrist);
    if (!bestPose || score < bestPose.score) {
      bestPose = { score, pose: candidate };
    }
  });

  return bestPose.pose;
}

function normalize2(x, y) {
  const length = Math.hypot(x, y) || 1;
  return { x: x / length, y: y / length };
}

function normalize3(vector) {
  const length = Math.hypot(vector.x, vector.y, vector.z) || 1;
  return {
    x: vector.x / length,
    y: vector.y / length,
    z: vector.z / length
  };
}

function sub3(a, b) {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function cross3(a, b) {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x
  };
}

function dot3(a, b) {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function shade(color, amount) {
  const value = color.replace("#", "");
  const size = value.length === 3 ? 1 : 2;
  const parts = [];
  for (let i = 0; i < value.length; i += size) {
    const chunk = value.slice(i, i + size);
    const channel = parseInt(size === 1 ? chunk + chunk : chunk, 16);
    const adjusted = clamp(Math.round(channel + amount * 255), 0, 255);
    parts.push(adjusted.toString(16).padStart(2, "0"));
  }
  return `#${parts.join("")}`;
}

function withAlpha(color, alpha) {
  const value = color.replace("#", "");
  const size = value.length === 3 ? 1 : 2;
  const parts = [];
  for (let i = 0; i < value.length; i += size) {
    const chunk = value.slice(i, i + size);
    parts.push(parseInt(size === 1 ? chunk + chunk : chunk, 16));
  }
  return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${alpha})`;
}

function zoneColor(zone) {
  if (zone === "safe") return "#57d9ff";
  if (zone === "target") return "#68e7b4";
  if (zone === "inspect") return "#ffcf67";
  if (zone === "source") return "#ff9e6e";
  return "#dcecff";
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpAngle(a, b, t) {
  const delta = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + delta * t;
}

function angleDelta(a, b) {
  return Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function sleep(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function init() {
  initElements();
  loadProgress();
  resetRuntime();
  addLog(`已载入 ${currentStage().name}。`, "success");
  addLog(currentStage().goal);
  updateSummary("先在左侧给 P 点定位，再在右侧用 MOVE/GRIP/WAIT 组装节拍并运行。");
  bindEvents();
  renderAll();
  resizeCanvas();
  openStageOverlay();
}

init();
