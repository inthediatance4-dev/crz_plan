const STORAGE_KEY = "industrial-robot-training-progress-v2";

const SCENE = {
  baseHeight: 34,
  linkLengths: [122, 104, 72],
  floorSize: 440,
  workcell: {
    width: 660,
    depth: 490,
    height: 10
  },
  camera: {
    position: { x: 420, y: 290, z: 520 },
    target: { x: 10, y: 90, z: 30 },
    fov: 710
  }
};

const LEGACY_STAGES = [
  {
    id: "stage-1",
    name: "第1关 AI红块搬运演示",
    theme: "AI控制演示岗位",
    summary: "把左侧红色方块搬到右侧托盘",
    goal: "让机械臂抓起左侧红色方块，经过安全点后放到右侧托盘。",
    brief: "请打开自然语言控制模块。这个场景专门用于演示 AI 自然语言控制：红色方块在左侧，目标托盘在右侧。",
    stageCopy: "LEFT RED BLOCK -> SAFE -> RIGHT PALLET",
    par: 7,
    requiresSafeTransfer: true,
    flow: ["红块搬运", "AI 规划", "放入托盘"],
    recipe: ["MOVE P1", "GRIP CLOSE", "MOVE P2", "MOVE P3", "GRIP OPEN"],
    teachRoles: [
      { key: "P1", short: "P1", label: "红色方块", zone: "FEEDER", kind: "pick", description: "左侧待搬运红块" },
      { key: "P2", short: "P2", label: "安全过渡点", zone: "SAFE", kind: "safe", description: "中间抬高避障点" },
      { key: "P3", short: "P3", label: "右侧托盘", zone: "PALLET", kind: "place", description: "右侧目标托盘" }
    ],
    tasks: [
      { title: "抓起红块", detail: "先到左侧方块位并夹紧。" },
      { title: "放入托盘", detail: "经过安全点后，把方块放到右侧托盘。" }
    ],
    scoreRules: [
      { title: "1星", detail: "完成任务" },
      { title: "2星", detail: "步数不超过推荐值" },
      { title: "3星", detail: "无安全报警" }
    ],
    points: {
      HOME: { x: -16, y: 225, z: -82, label: "待机位", zone: "home" },
      FEEDER: { x: -235, y: 48, z: 120, label: "左侧红色方块", zone: "source" },
      SAFE: { x: 0, y: 190, z: 18, label: "安全点", zone: "safe" },
      PALLET: { x: 230, y: 48, z: -118, label: "右侧托盘", zone: "target" }
    },
    parts: [{ id: "red-demo-cube", label: "红色方块", color: "#ef3b3b", location: "FEEDER", target: "PALLET" }],
    tips: ["AI 快捷指令会自动生成抓取、过安全点、放入托盘的程序。", "如果云端 AI 不可用，也会使用本地规划完成演示。"],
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
    theme: "质检联调工程师岗位",
    summary: "检测确认后放行",
    goal: "工件完成检测停留后，再放行到托盘位。",
    brief: "你要在节拍压力下完成检测联调，本关必须正确使用 WAIT。",
    stageCopy: "FEEDER -> SAFE -> INSPECT -> WAIT -> PALLET",
    par: 10,
    requiresSafeTransfer: true,
    requiresInspection: true,
    flow: ["定位点位", "送检", "等待", "放行"],
    recipe: ["MOVE P1", "GRIP CLOSE", "MOVE P2", "MOVE P3", "GRIP OPEN", "WAIT 1.0s", "MOVE P4"],
    teachRoles: [
      { key: "P1", short: "P1", label: "P1点", zone: "FEEDER", kind: "pick", description: "可定位点" },
      { key: "P2", short: "P2", label: "P2点", zone: "SAFE", kind: "safe", description: "可定位点" },
      { key: "P3", short: "P3", label: "P3点", zone: "INSPECT", kind: "inspect", description: "可定位点" },
      { key: "P4", short: "P4", label: "P4点", zone: "PALLET", kind: "place", description: "可定位点" }
    ],
    tasks: [
      { title: "检测生效", detail: "先放到检测位，再 WAIT。" },
      { title: "完成放行", detail: "工件最终到达托盘位。" }
    ],
    scoreRules: [
      { title: "1星", detail: "完成任务" },
      { title: "2星", detail: "步数不超过推荐值" },
      { title: "3星", detail: "无安全报警" }
    ],
    points: {
      HOME: { x: -10, y: 225, z: -84, label: "待机位", zone: "home" },
      FEEDER: { x: -225, y: 48, z: 170, label: "上料位", zone: "source" },
      SAFE: { x: 0, y: 190, z: 18, label: "安全点", zone: "safe" },
      INSPECT: { x: 112, y: 72, z: 124, label: "检测位", zone: "inspect" },
      PALLET: { x: 210, y: 48, z: -140, label: "托盘位", zone: "target" }
    },
    parts: [{ id: "scan-part", label: "待检件", color: "#8be8ff", location: "FEEDER", target: "PALLET" }],
    tips: ["WAIT 仅在检测位生效。", "先定位，再执行程序。"],
    success(runtime) {
      return runtime.parts.every((part) => part.location === part.target && part.inspected && !part.carried && !part.unsafe);
    },
    perfect(runtime) {
      return runtime.parts.every((part) => part.location === part.target && part.inspected && part.safeTransfers > 0 && !part.unsafe);
    }
  },
  {
    id: "stage-3",
    name: "第3关 双料分拣",
    theme: "分拣优化工程师岗位",
    summary: "双工件节拍分拣",
    goal: "两件工件分别送达对应托盘位并保持流程稳定。",
    brief: "你在做产线优化：路径要清晰、节拍要稳、报警要少。",
    stageCopy: "FEEDER_A/FEEDER_B -> SAFE -> PALLET_A/PALLET_B",
    par: 12,
    requiresSafeTransfer: true,
    flow: ["定位点位", "编程运行", "完成分拣"],
    recipe: ["MOVE P1/P2", "GRIP CLOSE", "MOVE P3", "MOVE P4/P5", "GRIP OPEN"],
    teachRoles: [
      { key: "P1", short: "P1", label: "P1点", zone: "FEEDER_A", kind: "pick", description: "可定位点" },
      { key: "P2", short: "P2", label: "P2点", zone: "FEEDER_B", kind: "pick", description: "可定位点" },
      { key: "P3", short: "P3", label: "P3点", zone: "SAFE", kind: "safe", description: "可定位点" },
      { key: "P4", short: "P4", label: "P4点", zone: "PALLET_A", kind: "place", description: "可定位点" },
      { key: "P5", short: "P5", label: "P5点", zone: "PALLET_B", kind: "place", description: "可定位点" }
    ],
    tasks: [
      { title: "分拣正确", detail: "两件工件都到达对应目标位。" },
      { title: "安全路径", detail: "跨工位经过 SAFE。" }
    ],
    scoreRules: [
      { title: "1星", detail: "完成任务" },
      { title: "2星", detail: "步数不超过推荐值" },
      { title: "3星", detail: "无安全报警" }
    ],
    points: {
      HOME: { x: -10, y: 228, z: -88, label: "待机位", zone: "home" },
      FEEDER_A: { x: -235, y: 48, z: 165, label: "上料位A", zone: "source" },
      FEEDER_B: { x: -175, y: 48, z: -40, label: "上料位B", zone: "source" },
      SAFE: { x: 0, y: 192, z: 16, label: "安全点", zone: "safe" },
      PALLET_A: { x: 205, y: 48, z: 116, label: "托盘A", zone: "target" },
      PALLET_B: { x: 215, y: 48, z: -136, label: "托盘B", zone: "target" }
    },
    parts: [
      { id: "gear-part", label: "齿轮", color: "#ffcf67", location: "FEEDER_A", target: "PALLET_A" },
      { id: "valve-part", label: "阀体", color: "#ff9196", location: "FEEDER_B", target: "PALLET_B" }
    ],
    tips: ["两件都要完成。", "路径清晰，步数更少。"],
    success(runtime) {
      return runtime.parts.every((part) => part.location === part.target && !part.carried && !part.unsafe);
    },
    perfect(runtime) {
      return runtime.parts.every((part) => part.location === part.target && part.safeTransfers > 0 && !part.unsafe);
    }
  },
  {
    id: "stage-4",
    name: "第4关 节拍冲刺",
    theme: "节拍优化工程师岗位",
    summary: "在更短步数内完成搬运",
    goal: "保持安全的前提下，用更少步数完成上料到加工。",
    brief: "这关强调效率，不是盲目加指令。",
    stageCopy: "FEEDER -> SAFE -> CNC",
    par: 6,
    requiresSafeTransfer: true,
    flow: ["定位点位", "压缩步数", "完成搬运"],
    recipe: ["MOVE P1", "GRIP CLOSE", "MOVE P2", "MOVE P3", "GRIP OPEN"],
    teachRoles: [
      { key: "P1", short: "P1", label: "P1点", zone: "FEEDER", kind: "pick", description: "可定位点" },
      { key: "P2", short: "P2", label: "P2点", zone: "SAFE", kind: "safe", description: "可定位点" },
      { key: "P3", short: "P3", label: "P3点", zone: "CNC", kind: "place", description: "可定位点" }
    ],
    tasks: [
      { title: "达成任务", detail: "工件最终到达加工位。" },
      { title: "效率优先", detail: "尽量控制在推荐步数内。" }
    ],
    scoreRules: [
      { title: "1星", detail: "完成任务" },
      { title: "2星", detail: "步数不超过推荐值" },
      { title: "3星", detail: "无安全报警" }
    ],
    points: {
      HOME: { x: -12, y: 225, z: -82, label: "待机位", zone: "home" },
      FEEDER: { x: -220, y: 50, z: 164, label: "上料位", zone: "source" },
      SAFE: { x: 0, y: 186, z: 20, label: "安全点", zone: "safe" },
      CNC: { x: 224, y: 62, z: -16, label: "加工位", zone: "target" }
    },
    parts: [{ id: "rush-a", label: "工件A", color: "#ffd166", location: "FEEDER", target: "CNC" }],
    tips: ["先想清楚再编程，减少无效往返。", "速度和安全要同时满足。"],
    success(runtime) {
      return runtime.parts.every((part) => part.location === part.target && !part.carried && !part.unsafe);
    },
    perfect(runtime) {
      return runtime.parts.every((part) => part.location === part.target && part.safeTransfers > 0 && !part.unsafe);
    }
  },
  {
    id: "stage-5",
    name: "第5关 返修回流",
    theme: "返修联调工程师岗位",
    summary: "先检后修再入加工",
    goal: "工件经过检测后再送入加工位。",
    brief: "要正确使用 WAIT 触发检测生效。",
    stageCopy: "FEEDER -> SAFE -> INSPECT -> WAIT -> CNC",
    par: 9,
    requiresSafeTransfer: true,
    requiresInspection: true,
    flow: ["定位点位", "送检等待", "返修放行"],
    recipe: ["MOVE P1", "GRIP CLOSE", "MOVE P2", "MOVE P3", "GRIP OPEN", "WAIT 1.0s", "MOVE P4"],
    teachRoles: [
      { key: "P1", short: "P1", label: "P1点", zone: "FEEDER", kind: "pick", description: "可定位点" },
      { key: "P2", short: "P2", label: "P2点", zone: "SAFE", kind: "safe", description: "可定位点" },
      { key: "P3", short: "P3", label: "P3点", zone: "INSPECT", kind: "inspect", description: "可定位点" },
      { key: "P4", short: "P4", label: "P4点", zone: "CNC", kind: "place", description: "可定位点" }
    ],
    tasks: [
      { title: "检测完成", detail: "必须在检测位执行停留。" },
      { title: "返修放行", detail: "最终工件回到加工位。" }
    ],
    scoreRules: [
      { title: "1星", detail: "完成任务" },
      { title: "2星", detail: "步数不超过推荐值" },
      { title: "3星", detail: "无安全报警" }
    ],
    points: {
      HOME: { x: -12, y: 226, z: -84, label: "待机位", zone: "home" },
      FEEDER: { x: -226, y: 50, z: 170, label: "上料位", zone: "source" },
      SAFE: { x: 0, y: 190, z: 20, label: "安全点", zone: "safe" },
      INSPECT: { x: 112, y: 74, z: 128, label: "检测位", zone: "inspect" },
      CNC: { x: 224, y: 62, z: -10, label: "加工位", zone: "target" }
    },
    parts: [{ id: "rework-a", label: "返修件A", color: "#8be8ff", location: "FEEDER", target: "CNC" }],
    tips: ["检测位停留是本关核心动作。", "先保证正确率，再优化步数。"],
    success(runtime) {
      return runtime.parts.every((part) => part.location === part.target && part.inspected && !part.carried && !part.unsafe);
    },
    perfect(runtime) {
      return runtime.parts.every((part) => part.location === part.target && part.inspected && part.safeTransfers > 0 && !part.unsafe);
    }
  },
  {
    id: "stage-6",
    name: "第6关 双件检测放行",
    theme: "双工位质检工程师岗位",
    summary: "两件都要检测再放行",
    goal: "两件工件分别检测完成后送到对应托盘。",
    brief: "这关开始考验并行任务规划能力。",
    stageCopy: "FEEDER_A/FEEDER_B -> SAFE -> INSPECT -> WAIT -> PALLET_A/PALLET_B",
    par: 14,
    requiresSafeTransfer: true,
    requiresInspection: true,
    flow: ["定位点位", "双件送检", "检测放行"],
    recipe: ["MOVE P1/P2", "GRIP CLOSE", "MOVE P3", "MOVE P4", "GRIP OPEN", "WAIT 1.0s", "MOVE P5/P6"],
    teachRoles: [
      { key: "P1", short: "P1", label: "P1点", zone: "FEEDER_A", kind: "pick", description: "可定位点" },
      { key: "P2", short: "P2", label: "P2点", zone: "FEEDER_B", kind: "pick", description: "可定位点" },
      { key: "P3", short: "P3", label: "P3点", zone: "SAFE", kind: "safe", description: "可定位点" },
      { key: "P4", short: "P4", label: "P4点", zone: "INSPECT", kind: "inspect", description: "可定位点" },
      { key: "P5", short: "P5", label: "P5点", zone: "PALLET_A", kind: "place", description: "可定位点" },
      { key: "P6", short: "P6", label: "P6点", zone: "PALLET_B", kind: "place", description: "可定位点" }
    ],
    tasks: [
      { title: "双件检测", detail: "两件工件都要完成检测停留。" },
      { title: "目标正确", detail: "工件分别到达对应托盘。" }
    ],
    scoreRules: [
      { title: "1星", detail: "完成任务" },
      { title: "2星", detail: "步数不超过推荐值" },
      { title: "3星", detail: "无安全报警" }
    ],
    points: {
      HOME: { x: -12, y: 226, z: -84, label: "待机位", zone: "home" },
      FEEDER_A: { x: -235, y: 50, z: 166, label: "上料位A", zone: "source" },
      FEEDER_B: { x: -176, y: 50, z: -38, label: "上料位B", zone: "source" },
      SAFE: { x: 0, y: 192, z: 18, label: "安全点", zone: "safe" },
      INSPECT: { x: 112, y: 74, z: 124, label: "检测位", zone: "inspect" },
      PALLET_A: { x: 208, y: 50, z: 118, label: "托盘A", zone: "target" },
      PALLET_B: { x: 216, y: 50, z: -138, label: "托盘B", zone: "target" }
    },
    parts: [
      { id: "inspect-a", label: "待检A", color: "#ffcf67", location: "FEEDER_A", target: "PALLET_A" },
      { id: "inspect-b", label: "待检B", color: "#8be8ff", location: "FEEDER_B", target: "PALLET_B" }
    ],
    tips: ["先规划两件工件的顺序，再开始执行。", "检测动作缺一个就无法通关。"],
    success(runtime) {
      return runtime.parts.every((part) => part.location === part.target && part.inspected && !part.carried && !part.unsafe);
    },
    perfect(runtime) {
      return runtime.parts.every((part) => part.location === part.target && part.inspected && part.safeTransfers > 0 && !part.unsafe);
    }
  },
  {
    id: "stage-7",
    name: "第7关 混线换型",
    theme: "换型调度工程师岗位",
    summary: "混线工件交叉分拣",
    goal: "两件工件交叉放到目标托盘，避免混料。",
    brief: "看清目标去向，路径规划比手速更重要。",
    stageCopy: "FEEDER_A/FEEDER_B -> SAFE -> PALLET_B/PALLET_A",
    par: 11,
    requiresSafeTransfer: true,
    flow: ["定位点位", "交叉分拣", "防止混料"],
    recipe: ["MOVE P1/P2", "GRIP CLOSE", "MOVE P3", "MOVE P4/P5", "GRIP OPEN"],
    teachRoles: [
      { key: "P1", short: "P1", label: "P1点", zone: "FEEDER_A", kind: "pick", description: "可定位点" },
      { key: "P2", short: "P2", label: "P2点", zone: "FEEDER_B", kind: "pick", description: "可定位点" },
      { key: "P3", short: "P3", label: "P3点", zone: "SAFE", kind: "safe", description: "可定位点" },
      { key: "P4", short: "P4", label: "P4点", zone: "PALLET_A", kind: "place", description: "可定位点" },
      { key: "P5", short: "P5", label: "P5点", zone: "PALLET_B", kind: "place", description: "可定位点" }
    ],
    tasks: [
      { title: "交叉正确", detail: "A、B 工件送达各自指定托盘。" },
      { title: "流程安全", detail: "跨工位遵循安全过渡。" }
    ],
    scoreRules: [
      { title: "1星", detail: "完成任务" },
      { title: "2星", detail: "步数不超过推荐值" },
      { title: "3星", detail: "无安全报警" }
    ],
    points: {
      HOME: { x: -10, y: 228, z: -86, label: "待机位", zone: "home" },
      FEEDER_A: { x: -236, y: 50, z: 164, label: "上料位A", zone: "source" },
      FEEDER_B: { x: -176, y: 50, z: -42, label: "上料位B", zone: "source" },
      SAFE: { x: 0, y: 192, z: 16, label: "安全点", zone: "safe" },
      PALLET_A: { x: 208, y: 50, z: 116, label: "托盘A", zone: "target" },
      PALLET_B: { x: 214, y: 50, z: -140, label: "托盘B", zone: "target" }
    },
    parts: [
      { id: "mix-a", label: "混线A", color: "#ff9196", location: "FEEDER_A", target: "PALLET_B" },
      { id: "mix-b", label: "混线B", color: "#9ce6ff", location: "FEEDER_B", target: "PALLET_A" }
    ],
    tips: ["先确认每件工件的真实目标。", "避免在同一点反复抓放造成步数膨胀。"],
    success(runtime) {
      return runtime.parts.every((part) => part.location === part.target && !part.carried && !part.unsafe);
    },
    perfect(runtime) {
      return runtime.parts.every((part) => part.location === part.target && part.safeTransfers > 0 && !part.unsafe);
    }
  },
  {
    id: "stage-8",
    name: "第8关 三件并行搬运",
    theme: "产线平衡工程师岗位",
    summary: "三件工件连续出料",
    goal: "三件工件都送到目标位，保持稳定节拍。",
    brief: "连续任务里，顺序规划决定效率上限。",
    stageCopy: "FEEDER/FEEDER_A/FEEDER_B -> SAFE -> CNC/PALLET_A/PALLET_B",
    par: 18,
    requiresSafeTransfer: true,
    flow: ["定位点位", "连续抓放", "稳态完成"],
    recipe: ["MOVE P1/P2/P3", "GRIP CLOSE", "MOVE P4", "MOVE P5/P6/P7", "GRIP OPEN"],
    teachRoles: [
      { key: "P1", short: "P1", label: "P1点", zone: "FEEDER", kind: "pick", description: "可定位点" },
      { key: "P2", short: "P2", label: "P2点", zone: "FEEDER_A", kind: "pick", description: "可定位点" },
      { key: "P3", short: "P3", label: "P3点", zone: "FEEDER_B", kind: "pick", description: "可定位点" },
      { key: "P4", short: "P4", label: "P4点", zone: "SAFE", kind: "safe", description: "可定位点" },
      { key: "P5", short: "P5", label: "P5点", zone: "CNC", kind: "place", description: "可定位点" },
      { key: "P6", short: "P6", label: "P6点", zone: "PALLET_A", kind: "place", description: "可定位点" },
      { key: "P7", short: "P7", label: "P7点", zone: "PALLET_B", kind: "place", description: "可定位点" }
    ],
    tasks: [
      { title: "三件完成", detail: "三件工件全部到达目标位。" },
      { title: "节拍平稳", detail: "尽量减少无效移动。" }
    ],
    scoreRules: [
      { title: "1星", detail: "完成任务" },
      { title: "2星", detail: "步数不超过推荐值" },
      { title: "3星", detail: "无安全报警" }
    ],
    points: {
      HOME: { x: -12, y: 226, z: -86, label: "待机位", zone: "home" },
      FEEDER: { x: -220, y: 50, z: 166, label: "上料位", zone: "source" },
      FEEDER_A: { x: -235, y: 50, z: 66, label: "上料位A", zone: "source" },
      FEEDER_B: { x: -178, y: 50, z: -42, label: "上料位B", zone: "source" },
      SAFE: { x: 0, y: 194, z: 18, label: "安全点", zone: "safe" },
      CNC: { x: 224, y: 62, z: -8, label: "加工位", zone: "target" },
      PALLET_A: { x: 206, y: 50, z: 118, label: "托盘A", zone: "target" },
      PALLET_B: { x: 214, y: 50, z: -138, label: "托盘B", zone: "target" }
    },
    parts: [
      { id: "triple-a", label: "工件A", color: "#ffd166", location: "FEEDER", target: "CNC" },
      { id: "triple-b", label: "工件B", color: "#ff9196", location: "FEEDER_A", target: "PALLET_A" },
      { id: "triple-c", label: "工件C", color: "#9ce6ff", location: "FEEDER_B", target: "PALLET_B" }
    ],
    tips: ["先确定哪件工件优先出料。", "连续任务更需要稳定节拍。"],
    success(runtime) {
      return runtime.parts.every((part) => part.location === part.target && !part.carried && !part.unsafe);
    },
    perfect(runtime) {
      return runtime.parts.every((part) => part.location === part.target && part.safeTransfers > 0 && !part.unsafe);
    }
  },
  {
    id: "stage-9",
    name: "第9关 夜班异常恢复",
    theme: "夜班调试工程师岗位",
    summary: "异常件检测后恢复节拍",
    goal: "异常件完成检测后转运到托盘位。",
    brief: "夜班场景更强调流程稳定与容错。",
    stageCopy: "FEEDER -> SAFE -> INSPECT -> WAIT -> PALLET",
    par: 8,
    requiresSafeTransfer: true,
    requiresInspection: true,
    flow: ["定位点位", "异常检测", "恢复放行"],
    recipe: ["MOVE P1", "GRIP CLOSE", "MOVE P2", "MOVE P3", "GRIP OPEN", "WAIT 1.0s", "MOVE P4"],
    teachRoles: [
      { key: "P1", short: "P1", label: "P1点", zone: "FEEDER", kind: "pick", description: "可定位点" },
      { key: "P2", short: "P2", label: "P2点", zone: "SAFE", kind: "safe", description: "可定位点" },
      { key: "P3", short: "P3", label: "P3点", zone: "INSPECT", kind: "inspect", description: "可定位点" },
      { key: "P4", short: "P4", label: "P4点", zone: "PALLET", kind: "place", description: "可定位点" }
    ],
    tasks: [
      { title: "异常检测", detail: "先检测再放行，流程不可跳过。" },
      { title: "恢复节拍", detail: "把异常件送到托盘位。" }
    ],
    scoreRules: [
      { title: "1星", detail: "完成任务" },
      { title: "2星", detail: "步数不超过推荐值" },
      { title: "3星", detail: "无安全报警" }
    ],
    points: {
      HOME: { x: -10, y: 226, z: -84, label: "待机位", zone: "home" },
      FEEDER: { x: -224, y: 50, z: 168, label: "上料位", zone: "source" },
      SAFE: { x: 0, y: 190, z: 18, label: "安全点", zone: "safe" },
      INSPECT: { x: 112, y: 74, z: 126, label: "检测位", zone: "inspect" },
      PALLET: { x: 210, y: 50, z: -142, label: "托盘位", zone: "target" }
    },
    parts: [{ id: "night-a", label: "异常件", color: "#ff8ea1", location: "FEEDER", target: "PALLET" }],
    tips: ["遇到异常先稳住流程，不要直接跳到终点。", "检测完成后再放行。"],
    success(runtime) {
      return runtime.parts.every((part) => part.location === part.target && part.inspected && !part.carried && !part.unsafe);
    },
    perfect(runtime) {
      return runtime.parts.every((part) => part.location === part.target && part.inspected && part.safeTransfers > 0 && !part.unsafe);
    }
  },
  {
    id: "stage-10",
    name: "第10关 连续生产终局",
    theme: "产线总调度工程师岗位",
    summary: "三件混合工艺连续完成",
    goal: "三件工件全部完成检测与转运，稳定收官。",
    brief: "最终关：正确率、安全性、效率都要达标。",
    stageCopy: "MULTI FEEDER -> SAFE -> INSPECT -> WAIT -> MULTI TARGET",
    par: 20,
    requiresSafeTransfer: true,
    requiresInspection: true,
    flow: ["定位点位", "多件送检", "连续放行", "节拍收官"],
    recipe: ["MOVE P1/P2/P3", "GRIP CLOSE", "MOVE P4", "MOVE P5", "GRIP OPEN", "WAIT 1.0s", "MOVE P6/P7/P8"],
    teachRoles: [
      { key: "P1", short: "P1", label: "P1点", zone: "FEEDER", kind: "pick", description: "可定位点" },
      { key: "P2", short: "P2", label: "P2点", zone: "FEEDER_A", kind: "pick", description: "可定位点" },
      { key: "P3", short: "P3", label: "P3点", zone: "FEEDER_B", kind: "pick", description: "可定位点" },
      { key: "P4", short: "P4", label: "P4点", zone: "SAFE", kind: "safe", description: "可定位点" },
      { key: "P5", short: "P5", label: "P5点", zone: "INSPECT", kind: "inspect", description: "可定位点" },
      { key: "P6", short: "P6", label: "P6点", zone: "CNC", kind: "place", description: "可定位点" },
      { key: "P7", short: "P7", label: "P7点", zone: "PALLET_A", kind: "place", description: "可定位点" },
      { key: "P8", short: "P8", label: "P8点", zone: "PALLET_B", kind: "place", description: "可定位点" }
    ],
    tasks: [
      { title: "全件完成", detail: "三件工件全部到达目标位。" },
      { title: "工艺生效", detail: "三件都需完成检测停留。" },
      { title: "稳定收官", detail: "全程尽量无报警、无冗余动作。" }
    ],
    scoreRules: [
      { title: "1星", detail: "完成任务" },
      { title: "2星", detail: "步数不超过推荐值" },
      { title: "3星", detail: "无安全报警" }
    ],
    points: {
      HOME: { x: -10, y: 226, z: -86, label: "待机位", zone: "home" },
      FEEDER: { x: -220, y: 50, z: 166, label: "上料位", zone: "source" },
      FEEDER_A: { x: -236, y: 50, z: 66, label: "上料位A", zone: "source" },
      FEEDER_B: { x: -176, y: 50, z: -42, label: "上料位B", zone: "source" },
      SAFE: { x: 0, y: 194, z: 18, label: "安全点", zone: "safe" },
      INSPECT: { x: 112, y: 74, z: 124, label: "检测位", zone: "inspect" },
      CNC: { x: 224, y: 62, z: -8, label: "加工位", zone: "target" },
      PALLET_A: { x: 208, y: 50, z: 118, label: "托盘A", zone: "target" },
      PALLET_B: { x: 214, y: 50, z: -138, label: "托盘B", zone: "target" }
    },
    parts: [
      { id: "final-a", label: "终局A", color: "#ffd166", location: "FEEDER", target: "CNC" },
      { id: "final-b", label: "终局B", color: "#ff9196", location: "FEEDER_A", target: "PALLET_A" },
      { id: "final-c", label: "终局C", color: "#8be8ff", location: "FEEDER_B", target: "PALLET_B" }
    ],
    tips: ["先搭好稳定主流程，再做步数优化。", "多件任务要避免来回抢路径。"],
    success(runtime) {
      return runtime.parts.every((part) => part.location === part.target && part.inspected && !part.carried && !part.unsafe);
    },
    perfect(runtime) {
      return runtime.parts.every((part) => part.location === part.target && part.inspected && part.safeTransfers > 0 && !part.unsafe);
    }
  }
];

const STAGES = assignStandardPrograms(
  buildPlayableStages(LEGACY_STAGES, window.RobotTrainingLogic?.buildStageCatalog?.() || [])
);

function buildPlayableStages(legacyStages, stageCatalog) {
  const legacyById = Object.fromEntries(legacyStages.map((stage) => [stage.id, stage]));
  const catalogById = Object.fromEntries(stageCatalog.map((stage) => [stage.id, stage]));

  return [
    mergeStage(legacyById["stage-1"], catalogById["stage-1"]),
    mergeStage(legacyById["stage-2"], catalogById["stage-2"]),
    mergeStage(legacyById["stage-3"], catalogById["stage-3"]),
    mergeStage(legacyById["stage-7"], catalogById["stage-4"]),
    mergeStage(legacyById["stage-8"], catalogById["stage-5"]),
    createRepeatStage(legacyById["stage-1"], catalogById["stage-6"]),
    createInspectBranchStage(legacyById["stage-6"], catalogById["stage-7"]),
    createUltimateStage(legacyById["stage-10"], catalogById["stage-8"])
  ];
}

function mergeStage(baseStage, meta) {
  const stage = cloneStageTemplate(baseStage);
  if (!meta) return stage;
  return {
    ...stage,
    id: meta.id,
    name: meta.name,
    theme: meta.theme,
    summary: meta.summary,
    goal: meta.goal,
    brief: meta.brief,
    par: meta.par,
    tier: meta.tier,
    unlockedCommands: [...(meta.unlockedCommands || [])],
    tasks: cloneList(meta.tasks),
    requiresInspection: !!meta.requiresInspection,
    requiresSafeTransfer: meta.requiresSafeTransfer !== false
  };
}

function createRepeatStage(baseStage, meta) {
  const stage = mergeStage(baseStage, meta);
  stage.stageCopy = "FEEDER -> SAFE -> PALLET (x2)";
  stage.flow = ["定位点位", "循环搬运", "完成双件节拍"];
  stage.recipe = ["REPEAT 2", "MOVE P1", "GRIP CLOSE", "MOVE P2", "MOVE P3", "GRIP OPEN", "END REPEAT"];
  stage.parts = [
    { id: "repeat-a", label: "节拍件A", color: "#ffd166", location: "FEEDER", target: "PALLET" },
    { id: "repeat-b", label: "节拍件B", color: "#ff9e6e", location: "FEEDER", target: "PALLET" }
  ];
  stage.tips = ["这关开始，硬写两遍就会显得很笨重。", "REPEAT 能把重复动作压成结构。"];
  return stage;
}

function createInspectBranchStage(baseStage, meta) {
  const stage = mergeStage(baseStage, meta);
  stage.stageCopy = "FEEDER_A/FEEDER_B -> SAFE -> INSPECT -> CHECK -> PASS/REWORK";
  stage.flow = ["定位点位", "送检", "条件分流"];
  stage.recipe = [
    "MOVE P1/P2",
    "GRIP CLOSE",
    "MOVE P3",
    "MOVE P4",
    "GRIP OPEN",
    "CHECK",
    "IF PASS / IF FAIL"
  ];
  stage.points = {
    HOME: { x: -12, y: 226, z: -84, label: "待机位", zone: "home" },
    FEEDER_A: { x: -236, y: 50, z: 164, label: "上料位A", zone: "source" },
    FEEDER_B: { x: -176, y: 50, z: -40, label: "上料位B", zone: "source" },
    SAFE: { x: 0, y: 192, z: 18, label: "安全点", zone: "safe" },
    INSPECT: { x: 112, y: 74, z: 124, label: "检测位", zone: "inspect" },
    PASS_BIN: { x: 212, y: 56, z: 116, label: "放行位", zone: "target" },
    REWORK_BIN: { x: 212, y: 56, z: -138, label: "返修位", zone: "target" }
  };
  stage.teachRoles = [
    { key: "P1", short: "P1", label: "P1点", zone: "FEEDER_A", kind: "pick", description: "可定位点" },
    { key: "P2", short: "P2", label: "P2点", zone: "FEEDER_B", kind: "pick", description: "可定位点" },
    { key: "P3", short: "P3", label: "P3点", zone: "SAFE", kind: "safe", description: "可定位点" },
    { key: "P4", short: "P4", label: "P4点", zone: "INSPECT", kind: "inspect", description: "可定位点" },
    { key: "P5", short: "P5", label: "P5点", zone: "PASS_BIN", kind: "place", description: "可定位点" },
    { key: "P6", short: "P6", label: "P6点", zone: "REWORK_BIN", kind: "place", description: "可定位点" }
  ];
  stage.parts = [
    { id: "branch-pass", label: "检测件A", color: "#8be8ff", location: "FEEDER_A", target: "PASS_BIN", inspectionResult: "pass" },
    { id: "branch-fail", label: "检测件B", color: "#ff9196", location: "FEEDER_B", target: "REWORK_BIN", inspectionResult: "fail" }
  ];
  stage.tips = ["CHECK 不等于 WAIT，检测要明确触发。", "通过和失败的工件不能走同一路。"];
  stage.success = function success(runtime) {
    return runtime.parts.every((part) => part.location === part.target && part.inspected && !part.carried && !part.unsafe);
  };
  stage.perfect = function perfect(runtime) {
    return runtime.parts.every(
      (part) => part.location === part.target && part.inspected && part.safeTransfers > 0 && !part.unsafe
    );
  };
  return stage;
}

function createUltimateStage(baseStage, meta) {
  const stage = mergeStage(baseStage, meta);
  stage.id = "stage-8";
  stage.name = "第8关 终局总控";
  stage.theme = "总控排障工程师岗位";
  stage.summary = "三件连续分流与收尾复位";
  stage.goal = "连续处理三件工件：两件放行、一件回流，最后整体复位到待机位。";
  stage.brief = "这一关必须把循环、分支和手动收尾拼在一起，单纯堆命令会很容易写乱。";
  stage.stageCopy = "FEEDER -> SAFE -> INSPECT -> CHECK -> PASS/REWORK -> HOME";
  stage.par = 22;
  stage.flow = ["定位点位", "连续抓取", "检测分流", "最终复位"];
  stage.points = {
    HOME: { x: -10, y: 226, z: -86, label: "待机位", zone: "home" },
    FEEDER: { x: -220, y: 50, z: 166, label: "上料位", zone: "source" },
    SAFE: { x: 0, y: 194, z: 18, label: "安全点", zone: "safe" },
    INSPECT: { x: 112, y: 74, z: 124, label: "检测位", zone: "inspect" },
    PASS_BIN: { x: 224, y: 62, z: -8, label: "放行位", zone: "target" },
    REWORK_BIN: { x: 208, y: 50, z: 122, label: "返修位", zone: "target" }
  };
  stage.teachRoles = [
    { key: "P1", short: "P1", label: "P1点", zone: "FEEDER", kind: "pick", description: "可定位点" },
    { key: "P2", short: "P2", label: "P2点", zone: "SAFE", kind: "safe", description: "可定位点" },
    { key: "P3", short: "P3", label: "P3点", zone: "INSPECT", kind: "inspect", description: "可定位点" },
    { key: "P4", short: "P4", label: "P4点", zone: "PASS_BIN", kind: "place", description: "可定位点" },
    { key: "P5", short: "P5", label: "P5点", zone: "REWORK_BIN", kind: "place", description: "可定位点" }
  ];
  stage.callPickRoleKey = "P1";
  stage.callPlaceRoleKey = "P4";
  stage.recipe = [
    "REPEAT 2",
    "CALL PICK",
    "MOVE P2",
    "MOVE P3",
    "GRIP OPEN",
    "CHECK",
    "IF PASS / IF FAIL",
    "END REPEAT",
    "CALL PICK",
    "MOVE P2",
    "MOVE P3",
    "GRIP OPEN",
    "CHECK",
    "IF PASS / IF FAIL",
    "MOVE HOME"
  ];
  stage.parts = [
    { id: "ultimate-pass-a", label: "总控件A", color: "#ffd166", location: "FEEDER", target: "PASS_BIN", inspectionResult: "pass" },
    { id: "ultimate-fail-b", label: "总控件B", color: "#ff9196", location: "FEEDER", target: "REWORK_BIN", inspectionResult: "fail" },
    { id: "ultimate-pass-c", label: "总控件C", color: "#8be8ff", location: "FEEDER", target: "PASS_BIN", inspectionResult: "pass" }
  ];
  stage.tasks = [
    { title: "连续处理三件", detail: "三件工件都要完成检测并走对去向。" },
    { title: "分支不能写错", detail: "两件放行、一件回流，任何一件走错都算失败。" },
    { title: "收尾复位", detail: "所有流程结束后，机械臂必须回到待机位。" }
  ];
  stage.tips = ["建议先用 REPEAT 解决前两件，再手动收尾最后一件。", "最后的 HOME 不是装饰动作，是通关条件之一。"];
  stage.success = function success(runtime) {
    return runtime.parts.every((part) => part.location === part.target && part.inspected && !part.carried && !part.unsafe)
      && state.robot.point === currentStage().points.HOME.label;
  };
  stage.perfect = function perfect(runtime) {
    return runtime.parts.every(
      (part) => part.location === part.target && part.inspected && part.safeTransfers > 0 && !part.unsafe
    ) && state.robot.point === currentStage().points.HOME.label;
  };
  return stage;
}

function cloneStageTemplate(stage) {
  return {
    ...stage,
    teachRoles: cloneList(stage.teachRoles),
    tasks: cloneList(stage.tasks),
    scoreRules: cloneList(stage.scoreRules),
    parts: cloneList(stage.parts),
    tips: [...(stage.tips || [])],
    flow: [...(stage.flow || [])],
    recipe: [...(stage.recipe || [])],
    points: cloneRecord(stage.points)
  };
}

function cloneList(list = []) {
  return list.map((item) => ({ ...item }));
}

function cloneRecord(record = {}) {
  return Object.fromEntries(Object.entries(record).map(([key, value]) => [key, { ...value }]));
}

function assignStandardPrograms(stages) {
  return stages.map((stage) => ({
    ...stage,
    standardProgram: buildStandardProgram(stage)
  }));
}

function buildStandardProgram(stage) {
  const solutions = {
    "stage-1": ["MOVE P1", "GRIP CLOSE", "MOVE P2", "MOVE P3", "GRIP OPEN"],
    "stage-2": [
      "MOVE P1",
      "GRIP CLOSE",
      "MOVE P2",
      "MOVE P3",
      "GRIP OPEN",
      "WAIT 1.0s",
      "MOVE P3",
      "GRIP CLOSE",
      "MOVE P2",
      "MOVE P4",
      "GRIP OPEN"
    ],
    "stage-3": ["MOVE P1", "GRIP CLOSE", "MOVE P3", "MOVE P4", "GRIP OPEN", "MOVE P2", "GRIP CLOSE", "MOVE P3", "MOVE P5", "GRIP OPEN"],
    "stage-4": ["MOVE P1", "GRIP CLOSE", "MOVE P3", "MOVE P5", "GRIP OPEN", "MOVE P2", "GRIP CLOSE", "MOVE P3", "MOVE P4", "GRIP OPEN"],
    "stage-5": [
      "MOVE P1",
      "GRIP CLOSE",
      "MOVE P4",
      "MOVE P5",
      "GRIP OPEN",
      "MOVE P2",
      "GRIP CLOSE",
      "MOVE P4",
      "MOVE P6",
      "GRIP OPEN",
      "MOVE P3",
      "GRIP CLOSE",
      "MOVE P4",
      "MOVE P7",
      "GRIP OPEN"
    ],
    "stage-6": ["REPEAT 2", "MOVE P1", "GRIP CLOSE", "MOVE P2", "MOVE P3", "GRIP OPEN", "END REPEAT"],
    "stage-7": [
      "MOVE P1",
      "GRIP CLOSE",
      "MOVE P3",
      "MOVE P4",
      "GRIP OPEN",
      "CHECK",
      "IF PASS",
      "GRIP CLOSE",
      "MOVE P3",
      "MOVE P5",
      "GRIP OPEN",
      "END IF",
      "MOVE P2",
      "GRIP CLOSE",
      "MOVE P3",
      "MOVE P4",
      "GRIP OPEN",
      "CHECK",
      "IF FAIL",
      "GRIP CLOSE",
      "MOVE P3",
      "MOVE P6",
      "GRIP OPEN",
      "END IF"
    ],
    "stage-8": [
      "REPEAT 2",
      "CALL PICK",
      "MOVE P2",
      "MOVE P3",
      "GRIP OPEN",
      "CHECK",
      "IF PASS",
      "GRIP CLOSE",
      "MOVE P2",
      "MOVE P4",
      "GRIP OPEN",
      "END IF",
      "IF FAIL",
      "GRIP CLOSE",
      "MOVE P2",
      "MOVE P5",
      "GRIP OPEN",
      "END IF",
      "END REPEAT",
      "CALL PICK",
      "MOVE P2",
      "MOVE P3",
      "GRIP OPEN",
      "CHECK",
      "IF PASS",
      "GRIP CLOSE",
      "MOVE P2",
      "MOVE P4",
      "GRIP OPEN",
      "END IF",
      "MOVE HOME"
    ]
  };
  return (solutions[stage.id] || []).map(parseProgramToken).filter(Boolean);
}

function parseProgramToken(token) {
  const value = String(token || "").trim();
  if (value.startsWith("MOVE ")) return createProgramStep("move", value.slice(5), value, hintForProgramStep("move", value.slice(5)));
  if (value === "GRIP CLOSE") return createProgramStep("grip", "CLOSE", value, "夹紧工件");
  if (value === "GRIP OPEN") return createProgramStep("grip", "OPEN", value, "释放工件");
  if (value === "WAIT 1.0s") return createProgramStep("wait", "1.0", value, "等待 1 秒");
  if (value === "REPEAT 2") return createProgramStep("repeat-start", 2, value, "重复执行块 2 次");
  if (value === "END REPEAT") return createProgramStep("repeat-end", "", value, "结束重复块");
  if (value === "CHECK") return createProgramStep("check", "", value, "触发检测动作");
  if (value === "IF PASS") return createProgramStep("if-pass", "", value, "合格时执行");
  if (value === "IF FAIL") return createProgramStep("if-fail", "", value, "不合格时执行");
  if (value === "END IF") return createProgramStep("if-end", "", value, "结束条件块");
  if (value === "CALL PICK") return createProgramStep("call", "PICK", value, "调用抓取子程序");
  if (value === "CALL PLACE") return createProgramStep("call", "PLACE", value, "调用放置子程序");
  console.warn(`[parseProgramToken] unknown token: "${token}" ignored.`);
  return null;
}

function createProgramStep(type, value, label, hint) {
  return { type, value, label, hint };
}

function hintForProgramStep(type, value) {
  if (type === "move" && value === "HOME") return "回到 HOME 待机位";
  if (type === "move") return `移动到 ${value} 点`;
  return "";
}

const state = {
  currentStageIndex: 0,
  unlockedStageCount: STAGES.length,
  starsByStage: {},
  program: [],
  logEntries: [],
  activeCommandIndex: -1,
  executedCount: 0,
  running: false,
  stagePhase: "pending",
  toastTimer: null,
  sceneGuideHighlightTimer: null,
  animationToken: 0,
  motionSpeedRate: 1,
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
    pitch: 0.41,
    radius: 735,
    target: { x: 0, y: 76, z: 22 },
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
  el.hudPhase = document.getElementById("hud-phase");
  el.hudPhasePill = document.getElementById("hud-phase-pill");
  el.hudPoint = document.getElementById("hud-point");
  el.hudGrip = document.getElementById("hud-grip");
  el.hudProgress = document.getElementById("hud-progress");
  el.hudAlert = document.getElementById("hud-alert");
  el.runBtn = document.getElementById("run-btn");
  el.resetBtn = document.getElementById("reset-btn");
  el.undoBtn = document.getElementById("undo-btn");
  el.clearBtn = document.getElementById("clear-btn");
  el.nextStageBtn = document.getElementById("next-stage-btn");
  el.taskTipsBtn = document.getElementById("task-tips-btn");
  el.taskTipsOverlay = document.getElementById("task-tips-overlay");
  el.taskTipsClose = document.getElementById("task-tips-close");
  el.solutionBtn = document.getElementById("solution-btn");
  el.helpBtn = document.getElementById("help-btn");
  el.helpOverlay = document.getElementById("help-overlay");
  el.helpClose = document.getElementById("help-close");
  el.stageOverlay = document.getElementById("stage-overlay");
  el.stageOverlayClose = document.getElementById("stage-overlay-close");
  el.stageOverlayDetail = document.getElementById("stage-overlay-detail");
  el.stageOverlayTheme = document.getElementById("stage-overlay-theme");
  el.stageOverlayName = document.getElementById("stage-overlay-name");
  el.stageOverlayGoal = document.getElementById("stage-overlay-goal");
  el.stageOverlayBrief = document.getElementById("stage-overlay-brief");
  el.stageOverlayTasks = document.getElementById("stage-overlay-tasks");
  el.stageOverlayRoles = document.getElementById("stage-overlay-roles");
  el.stageOverlayOperations = document.getElementById("stage-overlay-operations");
  el.stageToast = document.getElementById("stage-toast");
  el.rightResizable = document.getElementById("right-resizable");
  el.rightSplitter = document.getElementById("right-splitter");
  canvas = document.getElementById("robot-scene");
  ctx = canvas.getContext("2d");
}

function currentStage() {
  return STAGES[state.currentStageIndex];
}

function loadProgress() {
  state.unlockedStageCount = STAGES.length;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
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
    safeVisitedThisTransfer: false,
    lastCheckResult: null,
    lastCheckedPartId: null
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
  state.stagePhase = "pending";
  state.animationToken += 1;
  state.teachingRoleKey = null;
  state.taughtPoints = {};
  resetRuntime();
  addLog(`已载入 ${currentStage().name}`, "success");
  addLog(currentStage().goal);
  renderAll();
  maybeOpenStageOverlay();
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

function setStagePhase(phase) {
  state.stagePhase = phase;
  renderPhaseStatus();
}

function renderPhaseStatus() {
  if (!el.hudPhase || !el.hudPhasePill) return;
  const labels = {
    pending: "待开始",
    active: "进行中",
    executing: "执行中",
    completed: "已完成",
    warning: "安全警告"
  };
  const phase = state.stagePhase || "active";
  el.hudPhase.textContent = labels[phase] || labels.active;
  el.hudPhasePill.dataset.phase = phase;
}

function showStageToast(message) {
  if (!el.stageToast) return;
  window.clearTimeout(state.toastTimer);
  el.stageToast.textContent = message;
  el.stageToast.classList.add("show");
  state.toastTimer = window.setTimeout(() => {
    el.stageToast.classList.remove("show");
  }, 3600);
}

function highlightSceneGuide() {
  if (!el.sceneGuide) return;
  window.clearTimeout(state.sceneGuideHighlightTimer);
  el.sceneGuide.classList.remove("is-highlighted");
  void el.sceneGuide.offsetWidth;
  el.sceneGuide.classList.add("is-highlighted");
  state.sceneGuideHighlightTimer = window.setTimeout(() => {
    el.sceneGuide.classList.remove("is-highlighted");
  }, 3000);
}

function renderStageList() {
  el.stageList.innerHTML = "";
  STAGES.forEach((stage, index) => {
    const isCurrent = index === state.currentStageIndex;
    const displayName = stage.name.replace(/^第\d+关\s*/, "");
    const stateClass = isCurrent ? "current" : "open";
    const button = document.createElement("button");
    button.type = "button";
    button.className = `stage-btn ${stateClass}${isCurrent ? " active" : ""}`;
    button.disabled = state.running;
    const descText = stage.summary;
    button.innerHTML = `
      <div class="stage-head">
        <div class="stage-name">${displayName}</div>
        ${isCurrent ? '<span class="stage-state">当前关卡</span>' : ""}
      </div>
      <div class="stage-desc">${descText}</div>
    `;
    button.addEventListener("click", () => switchStage(index));
    el.stageList.appendChild(button);
  });
}

function renderStageMeta() {
  const stage = currentStage();
  renderWorkflowHud(stage);

  const pointDescriptions = Object.keys(stage.points).map((key) => {
    const point = stage.points[key];
    return describePoint(key, point);
  });
  renderTextList(el.tipList, buildPlayerHints(stage));
  renderStageOverlay(stage, pointDescriptions);
  renderTeachList();
  renderSceneGuide();
}

function renderWorkflowHud(stage) {
  const flow = stage.flow || [];
  el.hudStage.textContent = stage.name;
  el.hudPoint.textContent = flow[1] || "定位点位";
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
  if (!container) return;
  container.innerHTML = "";
  items.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    container.appendChild(li);
  });
}

function buildPlayerHints(stage) {
  const hints = [...(stage.tips || [])];

  if (stage.requiresSafeTransfer) {
    hints.unshift("跨工位转运时，优先预留安全过渡空间。");
  }

  if (stage.requiresInspection) {
    hints.push("检测关卡需要在正确工位完成停留，别只顾着搬运。");
  }

  if (stage.parts.length > 1) {
    hints.push("多件任务先想清楚每件工件的去向，再开始编排程序。");
  }

  hints.push(`本关推荐步数控制在 ${stage.par} 步附近。`);
  return hints;
}

function renderStageOverlay(stage, pointDescriptions) {
  el.stageOverlayTheme.textContent = stage.theme;
  el.stageOverlayName.textContent = stage.name;
  el.stageOverlayGoal.textContent = stage.goal;
  el.stageOverlayBrief.textContent = stage.brief;
  const tasks = stage.id === "stage-1"
    ? [
        { title: "抓起红块", detail: "从左侧目标位夹紧红色方块。" },
        { title: "经过安全点", detail: "转运路径先抬升到中间安全点。" },
        { title: "放入右侧托盘", detail: "到达托盘后打开夹爪完成放置。" }
      ]
    : stage.tasks;
  const operations = [
    { title: "手动编排", detail: "在右侧添加 MOVE / GRIP / WAIT 等动作指令。" },
    { title: "自然语言控制", detail: "打开自然语言控制中心，用自然语言生成并执行动作。" }
  ];
  renderInfoList(el.stageOverlayTasks, tasks, true);
  renderInfoList(el.stageOverlayRoles, stage.teachRoles.map((role) => ({
    title: role.label,
    detail: role.description
  })), true);
  renderInfoList(el.stageOverlayOperations, operations, true);
}

function renderTeachList() {
  const stage = currentStage();
  el.teachList.innerHTML = "";
  stage.teachRoles.forEach((role) => {
    const taught = state.taughtPoints[role.key];
    const active = state.teachingRoleKey === role.key;
    const card = document.createElement("div");
    card.className = `teach-card${active ? " active" : ""}${taught ? " done" : ""}`;
    const coords = taught ? `${Math.round(taught.x)}, ${Math.round(taught.y)}, ${Math.round(taught.z)}` : "-";
    const zoneName = displayZoneName(taught?.zone || role.zone);
    const statusText = active ? "定位中" : taught ? "已定位" : "未定位";
    const positionText = taught ? zoneName : "未定位";
    const footText = taught ? `坐标 ${coords}` : "点击定位后在场景中选择位置";
    const btnText = active ? "点击场景定位" : "定位";
    card.innerHTML = `
      <div class="teach-head">
        <div class="teach-title">${role.short}点</div>
        <span class="teach-status">${statusText}</span>
      </div>
      <p>当前位置：${positionText}</p>
      <div class="teach-foot">
        <span class="teach-zone">${footText}</span>
        <button class="teach-btn" type="button">${btnText}</button>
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
  const stage = currentStage();
  const details = (stage.tasks || [])
    .map((task) => task.detail)
    .filter(Boolean)
    .join("；");
  const brief = stage.brief || "";
  const goal = stage.goal || "";
  const body = [brief, goal, details]
    .filter(Boolean)
    .join(" ")
    .replace(/[。；]+/g, "；")
    .replace(/；\s*/g, "；")
    .replace(/^；+|；+$/g, "")
    .replace(/；/g, "； ")
    .trim()
    .replace(/\s+([，。！？])/g, "$1");
  el.sceneGuide.innerHTML = `<strong>当前关卡任务</strong><br>${body}`;
}

function openStageOverlay() {
  setStagePhase("pending");
  document.body.classList.add("stage-onboarding");
  el.stageOverlay.classList.remove("is-leaving");
  el.stageOverlay.style.display = "flex";
  window.dispatchEvent(new CustomEvent("robot-stage-change", {
    detail: {
      stageId: currentStage().id,
      stageName: currentStage().name
    }
  }));
}

function shouldAutoOpenStageOverlay() {
  return false;
}

function maybeOpenStageOverlay() {
  if (shouldAutoOpenStageOverlay()) {
    openStageOverlay();
    return;
  }
  document.body.classList.remove("stage-onboarding");
  el.stageOverlay.classList.remove("is-leaving");
  el.stageOverlay.style.display = "none";
  setStagePhase("active");
  updateSummary("关卡进行中。可手动添加动作指令，也可打开自然语言控制中心输入自然语言命令。");
  highlightSceneGuide();
}

function closeStageOverlay() {
  el.stageOverlay.classList.add("is-leaving");
  window.setTimeout(() => {
    el.stageOverlay.style.display = "none";
    el.stageOverlay.classList.remove("is-leaving");
  }, 180);
}

function startStageFromOverlay() {
  const stage = currentStage();
  closeStageOverlay();
  document.body.classList.remove("stage-onboarding");
  setStagePhase("active");
  updateSummary("关卡进行中。可手动添加动作指令，也可打开自然语言控制中心输入自然语言命令。");
  highlightSceneGuide();
  if (stage.id === "stage-1") {
    showStageToast("你可以手动添加动作指令，也可以打开自然语言控制中心输入“把左侧红块搬到右侧托盘”。");
  }
  addLog("任务已开始，可手动编排或调用自然语言控制中心。", "info");
}

function describePoint(key, point) {
  if (point.zone === "home") return `${point.label}：待机零位。`;
  if (point.zone === "source") return `${point.label}：上料区域。`;
  if (point.zone === "safe") return `${point.label}：安全过渡点。`;
  if (point.zone === "inspect") return `${point.label}：检测区域。`;
  return `${point.label}：目标区域。`;
}

function renderCommandGrid() {
  const stage = currentStage();
  el.commandGrid.innerHTML = "";
  const commands = buildCommandLibrary(stage);
  commands.forEach((command) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `command-btn ${commandTone(command.type)}`;
    button.disabled = !!command.disabled || state.running;
    button.innerHTML = `
      <div class="type">${command.type}</div>
      <div class="cmd-label">${command.label}</div>
      <div class="cmd-hint">${command.hint}</div>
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
  if (window.RobotTrainingLogic?.listAvailableCommands) {
    return window.RobotTrainingLogic.listAvailableCommands(
      stage,
      stage.teachRoles.map((role) => role.key)
    ).map((command) => ({ ...command, disabled: false }));
  }
  return [];
}

function renderProgram() {
  el.programList.innerHTML = "";

  if (state.program.length === 0) {
    const empty = document.createElement("div");
    empty.className = "program-empty";
    empty.textContent = "程序区为空，先从上方添加指令。";
    el.programList.appendChild(empty);
    return;
  }

  let depth = 0;
  state.program.forEach((step, index) => {
    if (isProgramBlockEnd(step)) {
      depth = Math.max(0, depth - 1);
    }
    const row = document.createElement("div");
    const active = index === state.activeCommandIndex;
    const done = index < state.executedCount;
    row.className = `program-step${active ? " active" : ""}${done ? " done" : ""}${
      isProgramBlockStart(step) ? " block-start" : ""
    }${isProgramBlockEnd(step) ? " block-end" : ""}`;
    row.style.setProperty("--program-depth", depth);

    row.innerHTML = `
      <span class="step-index">${index + 1}</span>
      <div class="step-text">${step.label}</div>
      <button class="mini-btn" type="button" aria-label="删除">删除</button>
    `;

    row.querySelector(".mini-btn").addEventListener("click", () => {
      if (state.running) return;
      state.program.splice(index, 1);
      renderProgram();
    });

    el.programList.appendChild(row);
    if (isProgramBlockStart(step)) {
      depth += 1;
    }
  });
}

function commandTone(type) {
  if (type === "move") return "move";
  if (type === "wait" || type === "check") return "wait";
  if (type === "repeat-start" || type === "repeat-end" || type === "if-pass" || type === "if-fail" || type === "if-end") {
    return "logic";
  }
  if (type === "call") return "call";
  return "io";
}

function isProgramBlockStart(step) {
  return step.type === "repeat-start" || step.type === "if-pass" || step.type === "if-fail";
}

function isProgramBlockEnd(step) {
  return step.type === "repeat-end" || step.type === "if-end";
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
  if ((state.stagePhase === "active" || state.stagePhase === "executing") && runtime.violations > 0 && !state.running) {
    state.stagePhase = "warning";
  }
  renderPhaseStatus();
  if (el.solutionBtn) el.solutionBtn.disabled = state.running;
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
    addLog(`已重置 ${currentStage().name} 场景`, "success");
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
    if (nextIndex >= STAGES.length) {
      addLog("已经是最后一关，可从左侧自由选择任意关卡。", "info");
      return;
    }
    switchStage(nextIndex);
  });
  el.taskTipsBtn.addEventListener("click", () => {
    el.taskTipsOverlay.style.display = "flex";
  });
  el.taskTipsClose.addEventListener("click", () => {
    el.taskTipsOverlay.style.display = "none";
  });
  el.taskTipsOverlay.addEventListener("click", (event) => {
    if (event.target === el.taskTipsOverlay) {
      el.taskTipsOverlay.style.display = "none";
    }
  });
  el.solutionBtn.addEventListener("click", () => {
    if (state.running) return;
    loadStandardAnswer();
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
  el.stageOverlayClose.addEventListener("click", startStageFromOverlay);
  el.stageOverlayDetail?.addEventListener("click", () => {
    el.taskTipsOverlay.style.display = "flex";
  });
  el.stageOverlay.addEventListener("click", (event) => {
    if (event.target === el.stageOverlay) {
      startStageFromOverlay();
    }
  });
  canvas.addEventListener("mousedown", handleCanvasPointerDown);
  canvas.addEventListener("mousemove", handleCanvasPointerMove);
  canvas.addEventListener("mouseup", handleCanvasPointerUp);
  canvas.addEventListener("click", handleCanvasClick);
  canvas.addEventListener("mouseleave", handleCanvasPointerUp);
  canvas.addEventListener("wheel", handleCanvasWheel, { passive: false });
  window.addEventListener("resize", resizeCanvas);
  bindRightSplitter();
}

function loadStandardAnswer() {
  const stage = currentStage();
  state.taughtPoints = buildStandardTaughtPoints(stage);
  state.program = (stage.standardProgram || []).map((step) => ({ ...step }));
  renderTeachList();
  renderCommandGrid();
  renderProgram();
  renderSceneGuide();
  drawScene();
  addLog(`已载入 ${stage.name} 的标准定位和标准答案，可直接运行或边改边学。`, "success");
}

function buildStandardTaughtPoints(stage) {
  const taughtPoints = {};
  (stage.teachRoles || []).forEach((role) => {
    const point = stage.points[role.zone];
    if (!point) return;
    taughtPoints[role.key] = {
      x: point.x,
      y: point.y,
      z: point.z,
      zone: role.zone,
      label: role.label
    };
  });
  return taughtPoints;
}

function bindRightSplitter() {
  if (!el.rightResizable || !el.rightSplitter) return;

  const onPointerMove = (event) => {
    if (window.matchMedia("(max-width: 960px)").matches) return;
    const rect = el.rightResizable.getBoundingClientRect();
    const minTop = 180;
    const minBottom = 180;
    const splitterHeight = 12;
    const rawTop = event.clientY - rect.top;
    const maxTop = rect.height - minBottom - splitterHeight;
    const topSize = clamp(rawTop, minTop, maxTop);
    el.rightResizable.style.setProperty("--top-pane-size", `${topSize}px`);
  };

  const onPointerUp = () => {
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    document.body.style.userSelect = "";
  };

  el.rightSplitter.addEventListener("pointerdown", (event) => {
    if (window.matchMedia("(max-width: 960px)").matches) return;
    event.preventDefault();
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  });
}

function handleCanvasPointerDown(event) {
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

function isLocatableZone(zoneKey) {
  const point = currentStage().points[zoneKey];
  return !!point && point.zone !== "home";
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
  if (!isLocatableZone(zoneKey)) return null;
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
    if (!area) return;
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
    addLog(`${role.label} 需要点在设备表面上。`, "warn");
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
  addLog(`${role.label} 已更新到 ${displayZoneName(area.zone)}。`, "success");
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
    addLog("程序区为空，请先添加指令。", "warn");
    return;
  }

  executeProgram().catch((error) => {
    console.error(error);
    state.running = false;
    setStagePhase(state.runtime?.violations > 0 ? "warning" : "active");
    addLog("执行中断，请检查程序后重试。", "warn");
    renderStatus();
  });
}

async function executeProgram() {
  state.running = true;
  setStagePhase("executing");
  state.animationToken += 1;
  resetRuntime();
  updateSummary("程序执行中，正在三维工作站内模拟机械臂节拍。");
  addLog("开始执行程序。");
  renderProgram();
  renderStatus();
  drawScene();

  await executeProgramBlock(state.program);

  state.executedCount = state.program.length;
  state.activeCommandIndex = -1;
  state.running = false;
  if (state.stagePhase === "executing") setStagePhase("active");
  renderProgram();
  renderStatus();
  finalizeRun();
}

async function executeProgramBlock(program, startIndex = 0, endIndex = program.length) {
  let index = startIndex;
  while (index < endIndex) {
    const step = program[index];
    state.activeCommandIndex = index;
    state.executedCount = Math.max(state.executedCount, index);
    renderProgram();
    renderStatus();

    if (step.type === "repeat-start") {
      const end = findMatchingBlockEnd(program, index, "repeat-start", "repeat-end");
      const repeatCount = Number(step.value) || 2;
      for (let i = 0; i < repeatCount; i += 1) {
        await executeProgramBlock(program, index + 1, end);
      }
      index = end + 1;
      continue;
    }

    if (step.type === "if-pass" || step.type === "if-fail") {
      const end = findMatchingBlockEnd(program, index, step.type, "if-end");
      const wants = step.type === "if-pass" ? "pass" : "fail";
      if (state.runtime.lastCheckResult === wants) {
        await executeProgramBlock(program, index + 1, end);
      }
      index = end + 1;
      continue;
    }

    if (step.type === "repeat-end" || step.type === "if-end") {
      index += 1;
      continue;
    }

    if (step.type === "call") {
      await executeCall(step.value);
      index += 1;
      continue;
    }

    await executeStep(step);
    index += 1;
  }
}

function findMatchingBlockEnd(program, startIndex, startType, endType) {
  let depth = 0;
  for (let i = startIndex; i < program.length; i += 1) {
    const step = program[i];
    if (step.type === startType) depth += 1;
    if (step.type === endType) {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return program.length;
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
    return;
  }
  if (step.type === "check") {
    addLog(`执行 ${step.label}`);
    await executeCheck();
  }
}

async function executeCall(name) {
  const stage = currentStage();
  const expansion = [];
  if (name === "PICK" && stage.callPickRoleKey) {
    expansion.push({ type: "move", value: stage.callPickRoleKey, label: `MOVE ${stage.callPickRoleKey}` });
    expansion.push({ type: "grip", value: "CLOSE", label: "GRIP CLOSE" });
  }
  if (name === "PLACE" && stage.callPlaceRoleKey) {
    expansion.push({ type: "move", value: stage.callPlaceRoleKey, label: `MOVE ${stage.callPlaceRoleKey}` });
    expansion.push({ type: "grip", value: "OPEN", label: "GRIP OPEN" });
  }
  for (const step of expansion) {
    await executeStep(step);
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

  if (!point && role) {
    const fallback = currentStage().points[role.zone];
    if (fallback) point = fallback;
  }

  if (!point) {
    addLog(`点位 ${pointName} 暂不可用。`, "warn");
    return;
  }

  const fromPose = { ...state.robot.pose };
  const toPose = solveRobotPose(point, state.robot.pose);
  const token = state.animationToken;
  const start = performance.now();
  const duration = 920 / Math.max(0.25, state.motionSpeedRate || 1);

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
  if (carrying) carrying.carried = true;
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
      addLog("夹爪已抓住工件，不需要重复闭合。", "warn");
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
      addLog("夹爪已打开，但当前没有携带工件。", "warn");
      renderStatus();
      drawScene();
      await sleep(260);
      return;
    }

    const role = currentRole();
    if (!role) {
      state.robot.gripClosed = true;
      addLog("当前位置不是有效点位，不能放下工件。", "warn");
      renderStatus();
      drawScene();
      await sleep(260);
      return;
    }

    const roleZone = currentRoleZone(role);
    if (roleZone === "SAFE") {
      state.robot.gripClosed = true;
      addLog("安全点仅用于过渡，不作为最终放置点。", "warn");
      renderStatus();
      drawScene();
      await sleep(260);
      return;
    }

    if (currentStage().requiresSafeTransfer && roleZone !== carrying.pickLocation && !state.runtime.safeVisitedThisTransfer) {
      carrying.unsafe = true;
      state.runtime.violations += 1;
      addLog(`${carrying.label} 未经过 SAFE 完成了跨工位转运。`, "warn");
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
    addLog("抓着工件时 WAIT 不会完成检测，请先放下工件。", "warn");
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

async function executeCheck() {
  const carrying = currentCarry();
  if (carrying) {
    addLog("抓着工件时不能检测，请先放下工件。", "warn");
    await sleep(780);
    return;
  }

  const part = partAtCurrentPoint();
  const role = currentRole();
  if (!role || currentRoleZone(role) !== "INSPECT" || !part) {
    addLog(`在 ${state.robot.point} 不能触发有效检测。`, "warn");
    await sleep(780);
    return;
  }

  part.inspected = true;
  state.runtime.lastCheckedPartId = part.id;
  state.runtime.lastCheckResult = window.RobotTrainingLogic?.evaluateCheckResult
    ? window.RobotTrainingLogic.evaluateCheckResult(part)
    : part.inspectionResult === "fail"
      ? "fail"
      : "pass";
  addLog(`${part.label} 检测结果：${state.runtime.lastCheckResult === "pass" ? "通过" : "失败"}。`, "success");
  renderStatus();
  drawScene();
  await sleep(780);
}

function finalizeRun() {
  const stage = currentStage();
  const success = stage.success(state.runtime);
  const perfect = stage.perfect(state.runtime);

  if (!success) {
    setStagePhase(state.runtime.violations > 0 ? "warning" : "active");
    updateSummary("程序执行完毕，但任务未达成。请优先检查安全点、检测停留和目标工位。");
    addLog("任务未完成，请根据提示调整程序。", "warn");
    return;
  }

  const stars = calculateStars(success, perfect);
  state.starsByStage[stage.id] = Math.max(state.starsByStage[stage.id] || 0, stars);

  state.unlockedStageCount = STAGES.length;

  saveProgress();
  renderStageList();
  renderStageMeta();
  setStagePhase("completed");
  renderStatus();
  updateSummary(`通关成功，获得 ${starString(stars)}。`);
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
  drawWorkcellPlatform();
  drawFunctionalZonePlates();
  drawPerimeter();
  drawStations();
  drawTaskRoute(joints);
  drawTeachVolumes();
  drawParts();
  drawRobotBody(joints);
  drawCarriedPart(joints);
  drawRobotEndEffector(joints);
  drawForegroundStationOccluders(joints);
  drawStationLabels();
  drawTaughtMarkers();
}

function drawTaskRoute(joints) {
  const stage = currentStage();
  if (stage.id !== "stage-1") return;
  const feeder = stage.points.FEEDER;
  const safe = stage.points.SAFE;
  const pallet = stage.points.PALLET;
  if (!feeder || !safe || !pallet) return;

  const phase = getRoutePhase();
  const tool = joints?.tool || { x: -42, y: 140, z: 44 };
  const pick = { x: feeder.x, y: feeder.y + 38, z: feeder.z };
  const safeNode = { x: safe.x, y: safe.y + 34, z: safe.z };
  const place = { x: pallet.x, y: pallet.y + 40, z: pallet.z };

  drawRouteSegment(tool, pick, phase === 0 ? "#d8b867" : "#5fbfd4", phase === 0, "1");
  drawRouteSegment(pick, safeNode, "#5fbfd4", phase === 1, "2");
  drawRouteSegment(safeNode, place, phase === 2 ? "#6fd7ae" : "#5fbfd4", phase === 2, "3");
  drawRouteNode(pick, "抓取", "#ffcf67", phase === 0);
  drawRouteNode(safeNode, "过渡", "#57d9ff", phase === 1);
  drawRouteNode(place, "放置", "#68e7b4", phase === 2 || phase === 3);
  drawSceneStatusChip(phase);
}

function getRoutePhase() {
  if (state.running && state.activeCommandIndex >= 0) {
    const step = state.program[state.activeCommandIndex];
    const value = String(step?.value || "");
    if (value === "P1") return 0;
    if (value === "P2") return 1;
    if (value === "P3") return 2;
  }
  const carrying = currentCarry();
  if (carrying) {
    if (state.robot?.point === "安全点") return 2;
    return 1;
  }
  const part = state.runtime?.parts?.find((item) => item.id === "red-demo-cube");
  if (part?.location === "PALLET") return 3;
  return 0;
}

function routePulse() {
  return 0.5 + Math.sin(performance.now() / 520) * 0.5;
}

function drawWorkcellPlatform() {
  const { width, depth, height } = SCENE.workcell;
  drawGroundShadow({ x: 0, y: 0, z: 0 }, 245, 185, "rgba(0,0,0,0.34)");
  drawBox({ x: 0, y: height * 0.5, z: 5 }, { x: width, y: height, z: depth }, "#091a29", "rgba(86,216,255,0.16)");
  drawBox({ x: 0, y: height + 2, z: 5 }, { x: width - 18, y: 2, z: depth - 18 }, "#10283a", "rgba(103,243,186,0.12)");

  const topY = height + 4;
  drawRectOutline3D(
    { x: 0, y: topY, z: 5 },
    width - 20,
    depth - 20,
    "rgba(86,216,255,0.24)",
    1.35
  );
  drawRectOutline3D(
    { x: 0, y: topY + 1, z: 5 },
    width - 72,
    depth - 72,
    "rgba(255,255,255,0.065)",
    1
  );
  drawPlatformSeams(topY);
  drawRobotWorkEnvelope(topY + 1);
}

function drawPlatformSeams(y) {
  [-110, 110].forEach((x) => {
    drawLine3D({ x, y, z: -202 }, { x, y, z: 214 }, "rgba(130,199,255,0.06)", 0.9);
  });
  [-90, 90].forEach((z) => {
    drawLine3D({ x: -298, y, z }, { x: 298, y, z }, "rgba(130,199,255,0.045)", 0.9);
  });
}

function drawRobotWorkEnvelope(y) {
  drawFloorRing({ x: 0, y, z: 0 }, 104, "#57d9ff");
  drawFloorRing({ x: 0, y, z: 0 }, 154, "#57d9ff");
  drawLine3D({ x: -72, y, z: -146 }, { x: 72, y, z: -146 }, "rgba(255,255,255,0.055)", 0.8);
  drawLine3D({ x: -72, y, z: 146 }, { x: 72, y, z: 146 }, "rgba(255,255,255,0.055)", 0.8);
}

function drawFunctionalZonePlates() {
  const stage = currentStage();
  const points = stage.points || {};
  const source = Object.values(points).find((point) => point.zone === "source");
  const target = Object.values(points).find((point) => point.zone === "target");
  const safe = Object.values(points).find((point) => point.zone === "safe");
  if (source) drawZonePlate(source, 154, 128, "#ffcf67");
  drawZonePlate({ x: 0, y: 0, z: 0 }, 170, 150, "#57d9ff", 0.58);
  if (target) drawZonePlate(target, 158, 132, "#68e7b4");
  if (safe) drawZonePlate({ ...safe, y: 0 }, 104, 92, "#57d9ff", 0.64);
}

function drawZonePlate(point, width, depth, color, alpha = 0.72) {
  const y = SCENE.workcell.height + 6;
  drawFloorPanel({ x: point.x, y, z: point.z }, width, depth, withAlpha(color, 0.026 * alpha), withAlpha(color, 0.18 * alpha));
  drawRectOutline3D({ x: point.x, y: y + 1, z: point.z }, width, depth, withAlpha(color, 0.24 * alpha), 0.95);
}

function drawFloorPanel(center, width, depth, fill, stroke) {
  const pts = [
    projectPoint({ x: center.x - width / 2, y: center.y, z: center.z - depth / 2 }),
    projectPoint({ x: center.x + width / 2, y: center.y, z: center.z - depth / 2 }),
    projectPoint({ x: center.x + width / 2, y: center.y, z: center.z + depth / 2 }),
    projectPoint({ x: center.x - width / 2, y: center.y, z: center.z + depth / 2 })
  ];
  if (pts.some((point) => !point.visible)) return;
  ctx.beginPath();
  pts.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawRectOutline3D(center, width, depth, color, lineWidth = 1) {
  const y = center.y;
  const corners = [
    { x: center.x - width / 2, y, z: center.z - depth / 2 },
    { x: center.x + width / 2, y, z: center.z - depth / 2 },
    { x: center.x + width / 2, y, z: center.z + depth / 2 },
    { x: center.x - width / 2, y, z: center.z + depth / 2 }
  ];
  for (let i = 0; i < corners.length; i += 1) {
    drawLine3D(corners[i], corners[(i + 1) % corners.length], color, lineWidth);
  }
}

function drawRouteSegment(a, b, color, active, label) {
  const pa = projectPoint(a);
  const pb = projectPoint(b);
  if (!pa.visible || !pb.visible) return;
  const pulse = active ? routePulse() : 0;

  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = withAlpha(color, active ? 0.13 + pulse * 0.07 : 0.045);
  ctx.lineWidth = active ? 7 : 4.5;
  ctx.beginPath();
  ctx.moveTo(pa.x, pa.y);
  ctx.lineTo(pb.x, pb.y);
  ctx.stroke();

  ctx.strokeStyle = withAlpha(color, active ? 0.58 : 0.2);
  ctx.lineWidth = active ? 2.2 : 1.25;
  ctx.setLineDash(active ? [] : [8, 8]);
  ctx.beginPath();
  ctx.moveTo(pa.x, pa.y);
  ctx.lineTo(pb.x, pb.y);
  ctx.stroke();
  ctx.setLineDash([]);
  drawRouteArrow(pa, pb, color, active);
  drawRouteIndex(pa, pb, label, color, active);
  ctx.restore();
}

function drawRouteArrow(pa, pb, color, active) {
  const dx = pb.x - pa.x;
  const dy = pb.y - pa.y;
  const len = Math.hypot(dx, dy);
  if (len < 12) return;
  const ux = dx / len;
  const uy = dy / len;
  const mx = pa.x + dx * 0.64;
  const my = pa.y + dy * 0.64;
  const size = active ? 7.5 : 5.5;
  ctx.fillStyle = withAlpha(color, active ? 0.66 : 0.28);
  ctx.beginPath();
  ctx.moveTo(mx + ux * size, my + uy * size);
  ctx.lineTo(mx - ux * size * 0.65 - uy * size * 0.46, my - uy * size * 0.65 + ux * size * 0.46);
  ctx.lineTo(mx - ux * size * 0.65 + uy * size * 0.46, my - uy * size * 0.65 - ux * size * 0.46);
  ctx.closePath();
  ctx.fill();
}

function drawRouteIndex(pa, pb, label, color, active) {
  const x = pa.x + (pb.x - pa.x) * 0.36;
  const y = pa.y + (pb.y - pa.y) * 0.36;
  ctx.fillStyle = "rgba(3, 12, 22, 0.58)";
  ctx.beginPath();
  ctx.arc(x, y, active ? 7.5 : 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = withAlpha(color, active ? 0.5 : 0.22);
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.fillStyle = "rgba(234,248,255,0.78)";
  ctx.font = '8px "Consolas", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x, y + 0.5);
}

function drawRouteNode(point, label, color, active) {
  const p = projectPoint(point);
  if (!p.visible) return;
  const pulse = active ? routePulse() : 0;
  const r = active ? 12 + pulse * 2.5 : 8.5;
  ctx.save();
  ctx.strokeStyle = withAlpha(color, active ? 0.58 : 0.25);
  ctx.lineWidth = active ? 1.6 : 1;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, r, r * 0.46, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = withAlpha(color, active ? 0.13 : 0.055);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(p.x, p.y, active ? 2.8 : 2.1, 0, Math.PI * 2);
  ctx.fillStyle = withAlpha(color, active ? 0.72 : 0.42);
  ctx.fill();
  if (label) {
    ctx.fillStyle = "rgba(4, 12, 22, 0.62)";
    roundRect(p.x - 22, p.y - 30, 44, 16, 8);
    ctx.fill();
    ctx.strokeStyle = withAlpha(color, active ? 0.42 : 0.2);
    ctx.stroke();
    ctx.fillStyle = "rgba(223,248,255,0.78)";
    ctx.font = '9px "Microsoft YaHei UI", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, p.x, p.y - 21);
  }
  ctx.restore();
}

function drawSceneStatusChip(phase) {
  const labels = ["当前步骤：前往抓取点", "当前步骤：经安全点转运", "当前步骤：放入托盘", "任务路径：已完成"];
  const text = labels[phase] || labels[0];
  const x = state.scene.width - 176;
  const y = 22;
  ctx.save();
  ctx.fillStyle = "rgba(4, 15, 28, 0.72)";
  roundRect(x, y, 154, 26, 13);
  ctx.fill();
  ctx.strokeStyle = "rgba(103,243,186,0.28)";
  ctx.stroke();
  ctx.fillStyle = "rgba(223,248,255,0.86)";
  ctx.font = '12px "Microsoft YaHei UI", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + 77, y + 13);
  ctx.restore();
}

function drawAmbientGlow(w, h) {
  const glowA = ctx.createRadialGradient(w * 0.25, h * 0.2, 0, w * 0.25, h * 0.2, w * 0.4);
  glowA.addColorStop(0, "rgba(87, 217, 255, 0.12)");
  glowA.addColorStop(1, "rgba(87, 217, 255, 0)");
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, w, h);

  const glowB = ctx.createRadialGradient(w * 0.8, h * 0.25, 0, w * 0.8, h * 0.25, w * 0.35);
  glowB.addColorStop(0, "rgba(255, 207, 103, 0.055)");
  glowB.addColorStop(1, "rgba(255, 207, 103, 0)");
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, w, h);
}

function drawFloorGrid() {
  const step = 40;
  for (let x = -SCENE.floorSize; x <= SCENE.floorSize; x += step) {
    drawLine3D({ x, y: 0, z: -SCENE.floorSize }, { x, y: 0, z: SCENE.floorSize }, "rgba(87, 217, 255, 0.045)", 0.8);
  }
  for (let z = -SCENE.floorSize; z <= SCENE.floorSize; z += step) {
    drawLine3D({ x: -SCENE.floorSize, y: 0, z }, { x: SCENE.floorSize, y: 0, z }, "rgba(87, 217, 255, 0.045)", 0.8);
  }

  drawLine3D({ x: -SCENE.floorSize, y: 0, z: 0 }, { x: SCENE.floorSize, y: 0, z: 0 }, "rgba(255,255,255,0.045)", 1);
  drawLine3D({ x: 0, y: 0, z: -SCENE.floorSize }, { x: 0, y: 0, z: SCENE.floorSize }, "rgba(255,255,255,0.045)", 1);
  drawFloorDecals();
}

function drawFloorDecals() {
  drawGroundShadow({ x: 0, y: 0, z: 0 }, 96, 84, "rgba(87, 217, 255, 0.08)");
  drawFloorRing({ x: 0, y: 0, z: 0 }, 122, "#57d9ff");
  drawFloorLane({ x: -150, y: 0, z: 122 }, 220, 22, "#d8b867");
  drawFloorLane({ x: 146, y: 0, z: -78 }, 230, 22, "#6fd7ae");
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
    drawLine3D(a, b, "rgba(130,199,255,0.075)", 1);
  }

  for (let i = 0; i < corners.length; i += 1) {
    const p = corners[i];
    drawBox({ x: p.x, y: 36, z: p.z }, { x: 8, y: 72, z: 8 }, "#4f6170", "rgba(174,210,232,0.12)");
    drawBox({ x: p.x, y: 74, z: p.z }, { x: 12, y: 6, z: 12 }, "#7a8c9b", "rgba(174,210,232,0.16)");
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
    } else if (point.zone !== "home") {
      drawHomeBeacon(point);
    }
  });
}

function drawForegroundStationOccluders(joints) {
  const stage = currentStage();
  Object.entries(stage.points).forEach(([key, point]) => {
    if (point.zone === "home") return;
    if (!isStationInFrontOfRobot(point, joints)) return;
    drawStationOccluder(key, point);
    redrawPartsAtZone(key);
  });
}

function isStationInFrontOfRobot(point, joints) {
  const spec = foregroundStationSpec(point);
  const stationDepth = cameraDepth({ x: point.x, y: point.y + spec.depthY, z: point.z });
  const robotDepth = Math.min(
    cameraDepth(joints.baseTop),
    cameraDepth(joints.elbow),
    cameraDepth(joints.wrist),
    cameraDepth(joints.tool)
  );
  return stationDepth < robotDepth + spec.bias;
}

function foregroundStationSpec(point) {
  if (point.zone === "source") return { depthY: 42, bias: 22 };
  if (point.zone === "inspect") return { depthY: 46, bias: 24 };
  if (point.zone === "target") return { depthY: 42, bias: 22 };
  if (point.zone === "safe") return { depthY: 82, bias: 12 };
  return { depthY: 42, bias: 14 };
}

function drawStationOccluder(key, point) {
  if (point.zone === "source") {
    drawConveyorOccluder(point);
  } else if (point.zone === "target") {
    if (key.includes("PALLET")) drawPalletOccluder(point, key);
    else drawMachineOccluder(point);
  } else if (point.zone === "inspect") {
    drawInspectionDeskOccluder(point);
  } else if (point.zone === "safe") {
    drawSafeBeaconOccluder(point);
  } else {
    drawHomeBeaconOccluder(point);
  }
}

function redrawPartsAtZone(zoneKey) {
  state.runtime.parts.forEach((part) => {
    if (part.carried || part.location !== zoneKey) return;
    const point = currentStage().points[part.location];
    if (!point) return;
    drawWorkpiece(part, point);
  });
}

function drawTeachVolumes() {
  const role = getTeachRole(state.teachingRoleKey);
  if (!role) return;
  const selectedZone = currentRoleZone(role);
  Object.keys(currentStage().points).forEach((zoneKey) => {
    if (!isLocatableZone(zoneKey)) return;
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
  drawGroundShadow(point, 70, 46, "rgba(0,0,0,0.3)");
  drawBox({ x: point.x, y: 10, z: point.z }, { x: 124, y: 12, z: 92 }, "#101c27", "rgba(130,199,255,0.12)");
  drawBox({ x: point.x, y: 20, z: point.z }, { x: 104, y: 34, z: 76 }, "#1f3446", "rgba(130,199,255,0.12)");
  drawBox({ x: point.x, y: 39, z: point.z }, { x: 110, y: 7, z: 82 }, "#39596e", "rgba(190,222,240,0.16)");
  drawBox({ x: point.x, y: 45, z: point.z }, { x: 104, y: 2, z: 76 }, "#121c25", "rgba(255,255,255,0.08)");
  for (let offset = -34; offset <= 34; offset += 13.5) {
    drawBox({ x: point.x + offset, y: 42, z: point.z }, { x: 7, y: 4, z: 68 }, "#71899d", "rgba(222,241,255,0.12)");
  }
  drawBox({ x: point.x - 52, y: 29, z: point.z - 28 }, { x: 12, y: 24, z: 12 }, "#13222f");
  drawBox({ x: point.x + 52, y: 29, z: point.z + 28 }, { x: 12, y: 24, z: 12 }, "#13222f");
  drawBox({ x: point.x - 50, y: 50, z: point.z - 34 }, { x: 13, y: 7, z: 8 }, "#d3ad5f");
  drawBox({ x: point.x - 50, y: 59, z: point.z - 34 }, { x: 13, y: 7, z: 8 }, "#62caa6");
  drawBox({ x: point.x + 58, y: 25, z: point.z - 24 }, { x: 14, y: 22, z: 22 }, "#263e52");
  drawBox({ x: point.x + 58, y: 34, z: point.z - 24 }, { x: 8, y: 5, z: 8 }, "#78d7ef");
  drawBox({ x: point.x - 65, y: 20, z: point.z }, { x: 12, y: 15, z: 44 }, "#1c2f3d");
  drawBox({ x: point.x, y: 48, z: point.z - 43 }, { x: 112, y: 6, z: 5 }, "#7f97a8", "rgba(223,242,255,0.12)");
  drawBox({ x: point.x, y: 48, z: point.z + 43 }, { x: 112, y: 6, z: 5 }, "#7f97a8", "rgba(223,242,255,0.12)");
  drawMarkerDisc(point, "#57d9ff", 34);
}

function drawConveyorOccluder(point) {
  drawBox({ x: point.x, y: 20, z: point.z }, { x: 104, y: 34, z: 76 }, "#1f3446", "rgba(130,199,255,0.12)");
  drawBox({ x: point.x, y: 39, z: point.z }, { x: 110, y: 7, z: 82 }, "#39596e", "rgba(190,222,240,0.16)");
  drawBox({ x: point.x, y: 45, z: point.z }, { x: 104, y: 2, z: 76 }, "#121c25", "rgba(255,255,255,0.08)");
  for (let offset = -34; offset <= 34; offset += 13.5) {
    drawBox({ x: point.x + offset, y: 42, z: point.z }, { x: 7, y: 4, z: 68 }, "#71899d", "rgba(222,241,255,0.12)");
  }
  drawBox({ x: point.x - 50, y: 50, z: point.z - 34 }, { x: 13, y: 7, z: 8 }, "#d3ad5f");
  drawBox({ x: point.x - 50, y: 59, z: point.z - 34 }, { x: 13, y: 7, z: 8 }, "#62caa6");
  drawBox({ x: point.x + 58, y: 25, z: point.z - 24 }, { x: 14, y: 22, z: 22 }, "#263e52");
  drawBox({ x: point.x + 58, y: 34, z: point.z - 24 }, { x: 8, y: 5, z: 8 }, "#78d7ef");
  drawBox({ x: point.x, y: 48, z: point.z - 43 }, { x: 112, y: 6, z: 5 }, "#7f97a8", "rgba(223,242,255,0.12)");
  drawBox({ x: point.x, y: 48, z: point.z + 43 }, { x: 112, y: 6, z: 5 }, "#7f97a8", "rgba(223,242,255,0.12)");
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

function drawMachineOccluder(point) {
  drawBox({ x: point.x, y: 42, z: point.z }, { x: 116, y: 84, z: 96 }, "#22384e");
  drawBox({ x: point.x - 12, y: 48, z: point.z + 32 }, { x: 62, y: 46, z: 10 }, "#84b7e5");
  drawBox({ x: point.x + 26, y: 50, z: point.z - 30 }, { x: 20, y: 50, z: 16 }, "#304d69");
  drawBox({ x: point.x + 44, y: 58, z: point.z - 18 }, { x: 18, y: 56, z: 24 }, "#314f6d");
  drawBox({ x: point.x - 40, y: 52, z: point.z - 10 }, { x: 16, y: 44, z: 28 }, "#425f78");
  drawBox({ x: point.x - 40, y: 56, z: point.z + 6 }, { x: 12, y: 18, z: 3 }, "#a9dcff");
  drawBox({ x: point.x + 42, y: 82, z: point.z - 18 }, { x: 10, y: 12, z: 10 }, "#66e4b5");
  drawBox({ x: point.x + 42, y: 97, z: point.z - 18 }, { x: 10, y: 10, z: 10 }, "#ffcf67");
  drawBox({ x: point.x + 42, y: 109, z: point.z - 18 }, { x: 10, y: 10, z: 10 }, "#ff7d87");
  drawBox({ x: point.x - 54, y: 62, z: point.z - 32 }, { x: 8, y: 70, z: 8 }, "#233949");
  drawBox({ x: point.x - 54, y: 102, z: point.z - 32 }, { x: 18, y: 12, z: 18 }, "#57d9ff");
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

function drawInspectionDeskOccluder(point) {
  drawBox({ x: point.x, y: 20, z: point.z }, { x: 76, y: 40, z: 66 }, "#294658");
  drawBox({ x: point.x, y: 46, z: point.z }, { x: 86, y: 6, z: 76 }, "#6f90aa", "rgba(210,236,255,0.2)");
  drawBox({ x: point.x + 16, y: 76, z: point.z - 10 }, { x: 22, y: 34, z: 6 }, "#8be8ff", "rgba(210,250,255,0.22)");
  drawBox({ x: point.x - 20, y: 72, z: point.z + 14 }, { x: 8, y: 46, z: 8 }, "#456883");
  drawBox({ x: point.x - 20, y: 94, z: point.z + 14 }, { x: 28, y: 4, z: 24 }, "#caf3ff", "rgba(210,250,255,0.2)");
  drawBox({ x: point.x + 30, y: 34, z: point.z + 26 }, { x: 14, y: 18, z: 14 }, "#30495f");
  drawBox({ x: point.x + 30, y: 44, z: point.z + 26 }, { x: 8, y: 8, z: 8 }, "#ffcf67");
  drawBox({ x: point.x - 30, y: 32, z: point.z - 22 }, { x: 12, y: 24, z: 12 }, "#213445");
  drawBox({ x: point.x - 30, y: 44, z: point.z - 22 }, { x: 18, y: 3, z: 26 }, "#a6f1ff", "rgba(210,250,255,0.18)");
}

function drawPallet(point, key) {
  const accent = key.endsWith("A") ? "#68e7b4" : "#68e7b4";
  drawGroundShadow(point, 66, 50, "rgba(0,0,0,0.26)");
  drawBox({ x: point.x, y: 8, z: point.z }, { x: 120, y: 14, z: 92 }, "#142333", "rgba(104,231,180,0.14)");
  drawBox({ x: point.x, y: 18, z: point.z }, { x: 104, y: 12, z: 78 }, "#1e3344", "rgba(104,231,180,0.18)");
  drawRectOutline3D({ x: point.x, y: 27, z: point.z }, 92, 68, withAlpha(accent, 0.34), 1.1);
  drawBox({ x: point.x, y: 28, z: point.z }, { x: 88, y: 20, z: 68 }, "#5f4227", "rgba(255,235,203,0.12)");
  for (let i = -24; i <= 24; i += 16) {
    drawBox({ x: point.x + i, y: 36, z: point.z }, { x: 9, y: 4, z: 70 }, "#80562f", "rgba(255,235,203,0.1)");
  }
  drawBox({ x: point.x - 32, y: 35, z: point.z - 20 }, { x: 6, y: 16, z: 6 }, "#4c2d17");
  drawBox({ x: point.x + 32, y: 35, z: point.z + 20 }, { x: 6, y: 16, z: 6 }, "#4c2d17");
  drawBox({ x: point.x, y: 41, z: point.z - 30 }, { x: 88, y: 2, z: 4 }, accent, withAlpha(accent, 0.4));
  drawBox({ x: point.x, y: 41, z: point.z + 30 }, { x: 88, y: 2, z: 4 }, accent, withAlpha(accent, 0.4));
  drawBox({ x: point.x - 42, y: 41, z: point.z }, { x: 4, y: 2, z: 62 }, accent, withAlpha(accent, 0.4));
  drawBox({ x: point.x + 42, y: 41, z: point.z }, { x: 4, y: 2, z: 62 }, accent, withAlpha(accent, 0.4));
  drawMarkerDisc(point, accent, 24);
}

function drawPalletOccluder(point, key) {
  const accent = key.endsWith("A") ? "#68e7b4" : "#68e7b4";
  drawBox({ x: point.x, y: 18, z: point.z }, { x: 104, y: 12, z: 78 }, "#1e3344", "rgba(104,231,180,0.18)");
  drawRectOutline3D({ x: point.x, y: 27, z: point.z }, 92, 68, withAlpha(accent, 0.34), 1.1);
  drawBox({ x: point.x, y: 28, z: point.z }, { x: 88, y: 20, z: 68 }, "#5f4227", "rgba(255,235,203,0.12)");
  for (let i = -24; i <= 24; i += 16) {
    drawBox({ x: point.x + i, y: 36, z: point.z }, { x: 9, y: 4, z: 70 }, "#80562f", "rgba(255,235,203,0.1)");
  }
  drawBox({ x: point.x - 32, y: 35, z: point.z - 20 }, { x: 6, y: 16, z: 6 }, "#4c2d17");
  drawBox({ x: point.x + 32, y: 35, z: point.z + 20 }, { x: 6, y: 16, z: 6 }, "#4c2d17");
  drawBox({ x: point.x, y: 41, z: point.z - 30 }, { x: 88, y: 2, z: 4 }, accent, withAlpha(accent, 0.4));
  drawBox({ x: point.x, y: 41, z: point.z + 30 }, { x: 88, y: 2, z: 4 }, accent, withAlpha(accent, 0.4));
  drawBox({ x: point.x - 42, y: 41, z: point.z }, { x: 4, y: 2, z: 62 }, accent, withAlpha(accent, 0.4));
  drawBox({ x: point.x + 42, y: 41, z: point.z }, { x: 4, y: 2, z: 62 }, accent, withAlpha(accent, 0.4));
}

function drawSafeBeacon(point) {
  drawGroundShadow(point, 34, 34, "rgba(0,0,0,0.18)");
  drawMarkerDisc(point, "#57d9ff", 34);
  drawBox({ x: point.x, y: 12, z: point.z }, { x: 42, y: 22, z: 42 }, "#1b3041", "rgba(87,217,255,0.16)");
  drawBox({ x: point.x, y: 68, z: point.z }, { x: 16, y: 108, z: 16 }, "#294e66", "rgba(87,217,255,0.12)");
  drawBox({ x: point.x, y: 104, z: point.z }, { x: 34, y: 7, z: 34 }, "#1a2c3a", "rgba(87,217,255,0.12)");
  drawBox({ x: point.x, y: 128, z: point.z }, { x: 24, y: 14, z: 24 }, "#4cb9d4", "rgba(180,240,255,0.32)");
}

function drawSafeBeaconOccluder(point) {
  drawBox({ x: point.x, y: 68, z: point.z }, { x: 16, y: 108, z: 16 }, "#294e66", "rgba(87,217,255,0.12)");
  drawBox({ x: point.x, y: 104, z: point.z }, { x: 34, y: 7, z: 34 }, "#1a2c3a", "rgba(87,217,255,0.12)");
  drawBox({ x: point.x, y: 128, z: point.z }, { x: 24, y: 14, z: 24 }, "#4cb9d4", "rgba(180,240,255,0.32)");
}

function drawHomeBeacon(point) {
  drawGroundShadow(point, 30, 30, "rgba(0,0,0,0.16)");
  drawMarkerDisc(point, "#9bb6d0", 26);
  drawBox({ x: point.x, y: 8, z: point.z }, { x: 52, y: 16, z: 52 }, "#223649");
  drawBox({ x: point.x, y: 42, z: point.z }, { x: 30, y: 84, z: 30 }, "#2a4258");
  drawBox({ x: point.x, y: 82, z: point.z }, { x: 18, y: 10, z: 18 }, "#8ca7c1");
}

function drawHomeBeaconOccluder(point) {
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
  drawBox(center, size, "#13283a", "rgba(130,199,255,0.08)");
  drawBox(
    { x: center.x, y: center.y, z: center.z },
    { x: Math.max(size.x - 8, 2), y: Math.max(size.y - 12, 8), z: Math.max(size.z - 2, 2) },
    "#203a4c",
    "rgba(130,199,255,0.07)"
  );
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
  const gripReach = Math.max(6, Math.min(12, Math.max(dims.x, dims.z) * 0.2));
  const liftOffset = Math.max(6, dims.y * 0.34);
  return {
    x: joints.tool.x + axis.x * gripReach,
    y: joints.tool.y - liftOffset,
    z: joints.tool.z + axis.z * gripReach
  };
}

function drawCarriedPart(joints) {
  const part = currentCarry();
  if (!part) return;
  drawWorkpiece(part, carriedWorkpiecePoint(joints, part));
}

const ROBOT_METAL = {
  shellLight: "#b5ad9f",
  shellMid: "#8f887c",
  shellDark: "#625d56",
  shellShadow: "#3e4245",
  graphite: "#1f252b",
  graphiteSoft: "#454d55",
  highlight: "rgba(245, 239, 228, 0.42)",
  specular: "rgba(255, 249, 240, 0.3)",
  specularSoft: "rgba(255, 244, 226, 0.14)",
  rim: "rgba(230, 219, 202, 0.28)",
  seam: "rgba(34, 38, 42, 0.35)",
  bolt: "#bbb2a6"
};

function drawRobotBody(joints = robotJoints(state.robot.pose)) {
  drawRobotBase();
  drawRobotLink(joints.baseTop, joints.elbow, ROBOT_METAL.shellLight, ROBOT_METAL.shellDark, 12);
  drawRobotLink(joints.elbow, joints.wrist, ROBOT_METAL.shellLight, ROBOT_METAL.shellDark, 11);
  drawRobotLink(joints.wrist, joints.tool, ROBOT_METAL.shellMid, ROBOT_METAL.shellShadow, 10);
  drawRobotShells(joints);

  drawRobotJoint(joints.baseTop, 18, ROBOT_METAL.shellLight);
  drawRobotJoint(joints.elbow, 15, ROBOT_METAL.shellLight);
  drawRobotJoint(joints.wrist, 12.5, ROBOT_METAL.shellMid);
}

function drawRobotEndEffector(joints = robotJoints(state.robot.pose)) {
  drawRobotJoint(joints.tool, 10, ROBOT_METAL.shellMid);
  drawGripper(joints.wrist, joints.tool, state.robot.gripClosed);
}

function drawRobotBase() {
  drawGroundShadow({ x: 0, y: 0, z: 0 }, 82, 76, "rgba(0,0,0,0.38)");
  drawFloorRing({ x: 0, y: 0, z: 0 }, 70, "#57d9ff");
  drawBox({ x: 0, y: 7, z: 0 }, { x: 124, y: 14, z: 124 }, ROBOT_METAL.graphite, "rgba(230,219,202,0.14)");
  drawBox({ x: 0, y: 18, z: 0 }, { x: 94, y: 30, z: 94 }, ROBOT_METAL.shellShadow, ROBOT_METAL.rim);
  drawBox({ x: 0, y: 36, z: 0 }, { x: 70, y: 12, z: 70 }, ROBOT_METAL.shellDark, ROBOT_METAL.rim);
  [-42, 42].forEach((x) => {
    [-42, 42].forEach((z) => {
      drawBox({ x, y: 19, z }, { x: 10, y: 6, z: 10 }, ROBOT_METAL.bolt, "rgba(255,255,255,0.1)");
    });
  });
  drawBox({ x: 0, y: 50, z: 0 }, { x: 30, y: 18, z: 30 }, ROBOT_METAL.shellLight, ROBOT_METAL.highlight);
  drawBox({ x: 0, y: 75, z: 0 }, { x: 42, y: 48, z: 42 }, ROBOT_METAL.shellMid, ROBOT_METAL.rim);
  drawBox({ x: 0, y: 101, z: 0 }, { x: 24, y: 8, z: 24 }, ROBOT_METAL.bolt, ROBOT_METAL.highlight);
}

function drawRobotLink(a, b, colorA, colorB, width = 12) {
  const pa = projectPoint(a);
  const pb = projectPoint(b);
  if (!pa.visible || !pb.visible) return;
  const gradient = ctx.createLinearGradient(pa.x, pa.y, pb.x, pb.y);
  gradient.addColorStop(0, colorA);
  gradient.addColorStop(1, colorB);
  ctx.strokeStyle = "rgba(22, 24, 28, 0.26)";
  ctx.lineCap = "round";
  ctx.lineWidth = width + 7;
  ctx.beginPath();
  ctx.moveTo(pa.x, pa.y + 4);
  ctx.lineTo(pb.x, pb.y + 4);
  ctx.stroke();

  ctx.strokeStyle = gradient;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(pa.x, pa.y);
  ctx.lineTo(pb.x, pb.y);
  ctx.stroke();

  ctx.strokeStyle = ROBOT_METAL.specularSoft;
  ctx.lineWidth = Math.max(0.9, width * 0.18);
  ctx.beginPath();
  ctx.moveTo(pa.x - 2.4, pa.y - 2.8);
  ctx.lineTo(pb.x - 2.4, pb.y - 2.8);
  ctx.stroke();

  ctx.strokeStyle = ROBOT_METAL.rim;
  ctx.lineWidth = Math.max(1.1, width * 0.12);
  ctx.beginPath();
  ctx.moveTo(pa.x - 0.9, pa.y - 1.1);
  ctx.lineTo(pb.x - 0.9, pb.y - 1.1);
  ctx.stroke();

  ctx.strokeStyle = ROBOT_METAL.specular;
  ctx.lineWidth = Math.max(0.7, width * 0.07);
  ctx.beginPath();
  ctx.moveTo(pa.x - 3.2, pa.y - 3.6);
  ctx.lineTo(pb.x - 3.2, pb.y - 3.6);
  ctx.stroke();

  ctx.strokeStyle = "rgba(63, 58, 52, 0.28)";
  ctx.lineWidth = Math.max(1, width * 0.1);
  ctx.beginPath();
  ctx.moveTo(pa.x + 2.1, pa.y + 1.9);
  ctx.lineTo(pb.x + 2.1, pb.y + 1.9);
  ctx.stroke();

  ctx.strokeStyle = ROBOT_METAL.seam;
  ctx.lineWidth = Math.max(1, width * 0.11);
  ctx.beginPath();
  ctx.moveTo(pa.x + 2.6, pa.y + 2.8);
  ctx.lineTo(pb.x + 2.6, pb.y + 2.8);
  ctx.stroke();
}

function drawRobotShells(joints) {
  drawRobotCover(joints.baseTop, { x: 36, y: 18, z: 30 }, ROBOT_METAL.shellLight);
  drawRobotCover(joints.elbow, { x: 24, y: 18, z: 24 }, ROBOT_METAL.shellMid);
  drawRobotCover(joints.wrist, { x: 20, y: 16, z: 18 }, ROBOT_METAL.shellLight);
  drawRobotSegmentFairing(joints.baseTop, joints.elbow, 0.24, {
    side: 10,
    up: 7,
    forward: -5,
    size: { x: 30, y: 18, z: 24 },
    color: ROBOT_METAL.shellLight
  });
  drawRobotSegmentFairing(joints.baseTop, joints.elbow, 0.36, {
    side: -7,
    up: 2,
    forward: 2,
    size: { x: 16, y: 22, z: 14 },
    color: ROBOT_METAL.shellDark
  });
  drawRobotSegmentFairing(joints.elbow, joints.wrist, 0.34, {
    side: 7,
    up: 5,
    forward: -2,
    size: { x: 22, y: 16, z: 18 },
    color: ROBOT_METAL.shellMid
  });
  drawRobotSegmentFairing(joints.elbow, joints.wrist, 0.5, {
    side: -5,
    up: 1,
    forward: 3,
    size: { x: 12, y: 18, z: 12 },
    color: ROBOT_METAL.shellDark
  });
  drawRobotSegmentFairing(joints.wrist, joints.tool, 0.3, {
    side: 4,
    up: 3,
    forward: 0,
    size: { x: 12, y: 12, z: 12 },
    color: ROBOT_METAL.shellLight
  });
  drawRobotCable(joints.baseTop, joints.elbow, "rgba(44, 48, 54, 0.52)");
  drawRobotCable(joints.elbow, joints.wrist, "rgba(44, 48, 54, 0.48)");
}

function drawRobotCover(center, size, color) {
  drawBox({ x: center.x, y: center.y, z: center.z }, size, color, ROBOT_METAL.highlight);
  drawBox(
    { x: center.x - 1, y: center.y + size.y * 0.12, z: center.z - 1 },
    { x: Math.max(8, size.x - 8), y: Math.max(6, size.y - 8), z: Math.max(8, size.z - 8) },
    shade(color, -0.08),
    "rgba(60,56,50,0.08)"
  );
  drawBox(
    { x: center.x - size.x * 0.12, y: center.y + size.y * 0.18, z: center.z + size.z * 0.08 },
    { x: Math.max(6, size.x * 0.48), y: Math.max(3, size.y * 0.14), z: Math.max(4, size.z * 0.32) },
    "rgba(255,255,255,0.04)",
    ROBOT_METAL.specularSoft
  );
  drawBox(
    { x: center.x + size.x * 0.08, y: center.y - size.y * 0.12, z: center.z - size.z * 0.18 },
    { x: Math.max(5, size.x * 0.18), y: Math.max(4, size.y * 0.74), z: Math.max(5, size.z * 0.22) },
    "rgba(0,0,0,0.01)",
    ROBOT_METAL.seam
  );
}

function drawRobotSegmentFairing(start, end, t, config) {
  const center = offsetPointOnSegment(start, end, t, config.side || 0, config.up || 0, config.forward || 0);
  drawRobotCover(center, config.size, config.color);
  if (config.capSize) {
    drawBox(
      offsetPointOnSegment(start, end, t, (config.side || 0) * 0.4, (config.up || 0) + 1.2, (config.forward || 0) + 0.6),
      config.capSize,
      shade(config.color, 0.03),
      ROBOT_METAL.specularSoft
    );
  }
}

function offsetPointOnSegment(start, end, t, sideOffset = 0, upOffset = 0, forwardOffset = 0) {
  const axis = normalize3(sub3(end, start));
  let side = cross3(axis, { x: 0, y: 1, z: 0 });
  if (Math.hypot(side.x, side.y, side.z) < 0.001) {
    side = cross3(axis, { x: 1, y: 0, z: 0 });
  }
  side = normalize3(side);
  const up = normalize3(cross3(side, axis));
  return {
    x:
      lerp(start.x, end.x, t) +
      side.x * sideOffset +
      up.x * upOffset +
      axis.x * forwardOffset,
    y:
      lerp(start.y, end.y, t) +
      side.y * sideOffset +
      up.y * upOffset +
      axis.y * forwardOffset,
    z:
      lerp(start.z, end.z, t) +
      side.z * sideOffset +
      up.z * upOffset +
      axis.z * forwardOffset
  };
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
  const grad = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, 0, p.x, p.y, r * 1.35);
  grad.addColorStop(0, ROBOT_METAL.specular);
  grad.addColorStop(0.3, color);
  grad.addColorStop(1, ROBOT_METAL.shellShadow);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = ROBOT_METAL.rim;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 0.9, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(25,28,31,0.32)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 0.64, 0, Math.PI * 2);
  ctx.fillStyle = shade(color, -0.08);
  ctx.fill();
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = "rgba(74, 69, 62, 0.18)";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(p.x - r * 0.14, p.y - r * 0.18, r * 0.72, Math.PI * 1.06, Math.PI * 1.68);
  ctx.strokeStyle = ROBOT_METAL.specularSoft;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = ROBOT_METAL.bolt;
  ctx.stroke();
  ctx.fill();

  ctx.strokeStyle = "rgba(245,239,228,0.2)";
  ctx.lineWidth = 0.8;
  [-0.55, 0.55].forEach((offset) => {
    ctx.beginPath();
    ctx.moveTo(p.x - r * 0.42, p.y + r * offset);
    ctx.lineTo(p.x + r * 0.42, p.y + r * offset);
    ctx.stroke();
  });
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
  const bodyLength = Math.max(22, scale * 4.25);
  const bodyWidth = Math.max(16, scale * 2.55);
  const adapterLength = Math.max(8, scale * 1.5);
  const railLength = Math.max(14, scale * 2.2);
  const fingerLength = Math.max(19, scale * 3.18);
  const fingerThickness = Math.max(6, scale * 1.0);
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

  ctx.strokeStyle = "rgba(218, 210, 196, 0.76)";
  ctx.lineWidth = Math.max(4, scale * 0.76);
  ctx.beginPath();
  ctx.moveTo(wristScreen.x, wristScreen.y);
  ctx.lineTo(bodyBackX, bodyBackY);
  ctx.stroke();

  ctx.save();
  ctx.translate(bodyCenterX, bodyCenterY);
  ctx.rotate(angle);

  ctx.fillStyle = ROBOT_METAL.graphite;
  roundRect(-bodyLength * 0.56, -bodyWidth * 0.52, bodyLength, bodyWidth, 7);
  ctx.fill();
  ctx.strokeStyle = ROBOT_METAL.rim;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = ROBOT_METAL.specularSoft;
  roundRect(-bodyLength * 0.48, -bodyWidth * 0.41, bodyLength * 0.72, Math.max(3.2, bodyWidth * 0.12), 3);
  ctx.fill();

  ctx.fillStyle = shade(ROBOT_METAL.shellLight, 0.02);
  roundRect(-bodyLength * 0.46, -bodyWidth * 0.4, bodyLength * 0.62, bodyWidth * 0.78, 5);
  ctx.fill();
  ctx.strokeStyle = "rgba(88,82,74,0.18)";
  ctx.lineWidth = 0.9;
  ctx.stroke();

  const noseLength = Math.max(9, scale * 1.55);
  ctx.fillStyle = ROBOT_METAL.shellMid;
  roundRect(bodyLength * 0.08, -bodyWidth * 0.46, noseLength, bodyWidth * 0.92, 4);
  ctx.fill();
  ctx.strokeStyle = ROBOT_METAL.rim;
  ctx.stroke();

  ctx.fillStyle = ROBOT_METAL.specular;
  roundRect(bodyLength * 0.18, -bodyWidth * 0.34, Math.max(3, noseLength * 0.24), bodyWidth * 0.62, 2.4);
  ctx.fill();

  const pistonSize = Math.max(4, scale * 0.9);
  ctx.fillStyle = ROBOT_METAL.bolt;
  roundRect(-pistonSize / 2, -pistonSize / 2, pistonSize, pistonSize, 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(-bodyLength * 0.18, 0, Math.max(3, scale * 0.45), 0, Math.PI * 2);
  ctx.fillStyle = ROBOT_METAL.shellDark;
  ctx.fill();

  const railX = bodyLength * 0.18;
  const railEndX = railX + railLength;
  const railOffset = gap * 0.5;
  ctx.strokeStyle = "rgba(236, 228, 214, 0.9)";
  ctx.lineWidth = Math.max(2.2, scale * 0.38);
  [-1, 1].forEach((side) => {
    ctx.beginPath();
    ctx.moveTo(railX, side * railOffset);
    ctx.lineTo(railEndX, side * railOffset);
    ctx.stroke();
  });

  ctx.beginPath();
  ctx.arc(bodyLength * 0.18, 0, Math.max(5, scale * 0.7), 0, Math.PI * 2);
  ctx.fillStyle = ROBOT_METAL.shellLight;
  ctx.fill();
  ctx.strokeStyle = "rgba(76,72,66,0.15)";
  ctx.lineWidth = 0.8;
  ctx.stroke();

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

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0, outerY);
  ctx.lineTo(x1, outerY);
  ctx.lineTo(x2, outerY);
  ctx.lineTo(x2, toeY);
  ctx.lineTo(x2 - fingerThickness * 0.7, toeY);
  ctx.lineTo(x2 - fingerThickness * 0.7, innerY);
  ctx.lineTo(x0, innerY);
  ctx.closePath();
  ctx.fillStyle = ROBOT_METAL.graphite;
  ctx.strokeStyle = "rgba(18,18,18,0.34)";
  ctx.lineWidth = 1.1;
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + 1, outerY + side * 0.6);
  ctx.lineTo(x1 - 1, outerY + side * 0.6);
  ctx.lineTo(x2 - fingerThickness * 0.42, toeY + side * 0.34);
  ctx.lineTo(x2 - fingerThickness * 0.42, toeY + side * 1.8);
  ctx.lineTo(x1 - 1, innerY + side * 0.32);
  ctx.lineTo(x0 + 1, innerY + side * 0.32);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = ROBOT_METAL.specularSoft;
  roundRect(x0 + carriageLength * 0.16, centerY - side * carriageThickness * 0.5, fingerLength * 0.54, Math.max(2.6, carriageThickness * 0.16), 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = ROBOT_METAL.shellMid;
  roundRect(x0 + 1.4, centerY - side * carriageThickness * 0.34, carriageLength * 0.56, carriageThickness * 0.68, 2.4);
  ctx.fill();
  ctx.strokeStyle = ROBOT_METAL.rim;
  ctx.lineWidth = 0.8;
  ctx.stroke();

  ctx.fillStyle = closed ? ROBOT_METAL.bolt : shade(ROBOT_METAL.graphiteSoft, 0.06);
  roundRect(x2 - fingerThickness * 0.88, centerY - side * carriageThickness * 0.26, fingerThickness * 0.5, carriageThickness * 0.52, 1.8);
  ctx.fill();
  ctx.restore();
}

function drawStationLabels() {
  const stage = currentStage();
  const labels = [];
  const hiddenZones = new Set(
    Object.values(state.taughtPoints)
      .map((point) => point.zone)
      .filter(Boolean)
  );
  Object.entries(stage.points).forEach(([key, point]) => {
    if (point.zone === "home") return;
    if (hiddenZones.has(key)) return;
    const name = displayZoneName(key);
    const screen = projectPoint({ x: point.x, y: Math.max(14, point.y + 12), z: point.z });
    if (!screen.visible) return;
    labels.push({
      key,
      x: screen.x,
      y: screen.y,
      zone: point.zone,
      name
    });
  });

  labels.sort((a, b) => a.y - b.y);
  const placed = [];
  labels.forEach((item) => {
    const side = item.x < state.scene.width * 0.5 ? 1 : -1;
    let y = item.y - 34;
    placed.forEach((prev) => {
      const closeX = Math.abs(prev.anchorX - item.x) < 120;
      const closeY = Math.abs(prev.y - y) < 24;
      if (closeX && closeY) y += 22;
    });
    placed.push({ anchorX: item.x, y });
    drawStationBadge(item.x, y, item.name, zoneColor(item.zone), side);
  });
}

function drawStationBadge(anchorX, centerY, text, color, side = 1) {
  const paddingX = 10;
  const width = Math.max(58, text.length * 12 + paddingX * 2);
  const height = 22;
  const offsetX = side * (width * 0.5 + 26);
  const boxX = anchorX + offsetX - width * 0.5;
  const boxY = centerY - height * 0.5;
  const joinX = side > 0 ? boxX + 8 : boxX + width - 8;

  ctx.strokeStyle = withAlpha(color, 0.36);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(anchorX, centerY + 2);
  ctx.lineTo(joinX, centerY + 2);
  ctx.stroke();

  ctx.fillStyle = "rgba(4, 10, 20, 0.52)";
  roundRect(boxX, boxY, width, height, 9);
  ctx.fill();
  ctx.strokeStyle = withAlpha(color, 0.28);
  ctx.stroke();

  ctx.fillStyle = "rgba(217,239,255,0.78)";
  ctx.font = '10px "Microsoft YaHei UI", "PingFang SC", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, boxX + width * 0.5, centerY + 1);
}

function displayZoneName(zoneKey) {
  const names = {
    HOME: "待机位",
    FEEDER: "上料位",
    FEEDER_A: "上料位A",
    FEEDER_B: "上料位B",
    SAFE: "安全点",
    CNC: "加工位",
    INSPECT: "检测位",
    PALLET: "托盘位",
    PALLET_A: "托盘A",
    PALLET_B: "托盘B"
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
  const portrait = state.scene.height > state.scene.width;
  const verticalAnchor = portrait ? 0.58 : 0.5;
  return {
    x: state.scene.width / 2 + x * scale,
    y: state.scene.height * verticalAnchor - y * scale,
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
  const portrait = state.scene.height > state.scene.width;
  const verticalAnchor = portrait ? 0.58 : 0.5;
  const nx = (screenX - state.scene.width / 2) / SCENE.camera.fov;
  const ny = (state.scene.height * verticalAnchor - screenY) / SCENE.camera.fov;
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

function poseToJointDegrees(pose) {
  const safePose = pose || state.robot?.pose || { baseYaw: 0, shoulder: -Math.PI / 4, elbow: Math.PI / 6, wrist: 0 };
  return [
    safePose.baseYaw,
    safePose.shoulder,
    safePose.elbow,
    safePose.wrist,
    0,
    0
  ].map((angle) => Math.round((angle * 180 / Math.PI) * 10) / 10);
}

function jointDegreesToPose(joints) {
  const values = Array.isArray(joints) ? joints : [];
  return {
    baseYaw: ((Number(values[0]) || 0) * Math.PI) / 180,
    shoulder: ((Number(values[1]) || -45) * Math.PI) / 180,
    elbow: ((Number(values[2]) || 30) * Math.PI) / 180,
    wrist: ((Number(values[3]) || 0) * Math.PI) / 180
  };
}

async function animateRobotJoints(joints, speed = 0.5) {
  if (!state.robot) return;
  const fromPose = { ...state.robot.pose };
  const toPose = jointDegreesToPose(joints);
  const token = state.animationToken;
  const start = performance.now();
  const duration = Math.max(220, Math.min(1200, 820 / Math.max(0.2, Number(speed) || 0.5)));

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
      state.robot.point = "AI 路径";
      drawScene();
      if (t < 1) requestAnimationFrame(tick);
      else resolve();
    }
    requestAnimationFrame(tick);
  });

  state.robot.pose = toPose;
  state.robot.point = "AI 路径";
  renderStatus();
  drawScene();
}

function exposeRobotAIHooks() {
  window.robotState = {
    get joints() {
      return poseToJointDegrees(state.robot?.pose);
    }
  };

  window.robotAPI = {
    moveTo(joints, speed, callback) {
      animateRobotJoints(joints, speed)
        .then(() => {
          if (typeof callback === "function") callback();
        })
        .catch(() => {
          if (typeof callback === "function") callback();
        });
    },
    setGrip(open) {
      if (!state.robot) return;
      state.robot.gripClosed = !open;
      renderStatus();
      drawScene();
    },
    getSceneContext() {
      const stage = currentStage();
      const points = {};
      Object.keys(stage.points || {}).forEach((key) => {
        const point = stage.points[key];
        points[key] = {
          label: point.label,
          zone: point.zone,
          x: point.x,
          y: point.y,
          z: point.z
        };
      });
      return {
        stageId: stage.id,
        stageName: stage.name,
        points,
        taughtRoles: (stage.teachRoles || []).map((role) => ({
          key: role.key,
          zone: role.zone,
          label: role.label
        })),
        parts: (stage.parts || []).map((part) => ({
          id: part.id,
          label: part.label,
          location: part.location,
          target: part.target
        })),
        requiresInspection: !!stage.requiresInspection,
        requiresSafeTransfer: stage.requiresSafeTransfer !== false,
        unlockedCommands: [...(stage.unlockedCommands || [])],
        robotPoint: state.robot?.point || stage.points.HOME?.label || "HOME"
      };
    },
    ensureTaughtPoints() {
      const stage = currentStage();
      if (allTeachRolesSet()) return;
      state.taughtPoints = buildStandardTaughtPoints(stage);
      renderTeachList();
      renderCommandGrid();
      renderSceneGuide();
      drawScene();
    },
    async runTokenProgram(tokens, options = {}) {
      if (state.running) {
        throw new Error("机械臂正在运行中，请稍后再试。");
      }
      const values = Array.isArray(tokens) ? tokens : [];
      if (!values.length) {
        throw new Error("没有可执行的指令。");
      }

      if (options.ensureTeach !== false) {
        this.ensureTaughtPoints();
      }

      state.program = values
        .map((value) => String(value || "").trim())
        .filter(Boolean)
        .map(parseProgramToken)
        .filter(Boolean);
      state.motionSpeedRate = Math.max(0.25, Number(options.speedRate) || 1);
      renderProgram();
      try {
        await executeProgram();
      } finally {
        state.motionSpeedRate = 1;
      }
    },
    stop() {
      if (!state.running) return;
      state.animationToken += 1;
      state.running = false;
      state.activeCommandIndex = -1;
      addLog("AI 执行已停止。", "warn");
      renderProgram();
      renderStatus();
      drawScene();
    }
  };
}

function init() {
  initElements();
  loadProgress();
  resetRuntime();
  exposeRobotAIHooks();
  addLog(`已载入 ${currentStage().name}`, "success");
  addLog(currentStage().goal);
  updateSummary("先在左侧完成 P 点定位，再在右侧用 MOVE / GRIP / WAIT 组装程序并运行。");
  bindEvents();
  renderAll();
  resizeCanvas();
  maybeOpenStageOverlay();
}

init();


