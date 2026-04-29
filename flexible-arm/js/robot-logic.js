(function (global) {
  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  const STAGE_CATALOG = [
    {
      id: "stage-1",
      tier: "intro",
      name: "第1关 AI红块搬运演示",
      theme: "AI控制演示岗位",
      summary: "把左侧红色方块搬到右侧托盘",
      goal: "让机械臂抓起左侧红色方块，经过安全点后放到右侧托盘。",
      brief: "请打开自然语言控制模块。这个场景专门用于演示 AI 自然语言控制：红色方块在左侧，目标托盘在右侧。",
      par: 7,
      unlockedCommands: [],
      requiresSafeTransfer: true,
      tasks: [
        { title: "抓起红块", detail: "先到左侧方块位并夹紧。" },
        { title: "放入托盘", detail: "经过安全点后，把方块放到右侧托盘。" }
      ]
    },
    {
      id: "stage-2",
      tier: "intro",
      name: "第2关 检测放行",
      theme: "质检联调工程师岗位",
      summary: "检测确认后放行",
      goal: "工件完成检测停留后，再放行到托盘位。",
      brief: "你要学会检测停留和放行顺序。",
      par: 10,
      unlockedCommands: ["wait"],
      requiresSafeTransfer: true,
      requiresInspection: true,
      tasks: [
        { title: "检测生效", detail: "先放到检测位，再 WAIT。" },
        { title: "完成放行", detail: "工件最终到达托盘位。" }
      ]
    },
    {
      id: "stage-3",
      tier: "advanced",
      name: "第3关 双料分拣",
      theme: "分拣优化工程师岗位",
      summary: "双工件节拍分拣",
      goal: "两件工件分别送达对应托盘位并保持流程稳定。",
      brief: "这关开始考验顺序规划和工件对应关系。",
      par: 12,
      unlockedCommands: ["wait"],
      requiresSafeTransfer: true,
      tasks: [
        { title: "分拣正确", detail: "两件工件都到达对应目标位。" },
        { title: "安全路径", detail: "跨工位转运经过 SAFE。" }
      ]
    },
    {
      id: "stage-4",
      tier: "advanced",
      name: "第4关 混线换型",
      theme: "换型调度工程师岗位",
      summary: "混线工件交叉分拣",
      goal: "两件工件交叉放到目标托盘，避免混料。",
      brief: "真正开始需要看清去向，而不是机械重复动作。",
      par: 11,
      unlockedCommands: ["wait"],
      requiresSafeTransfer: true,
      tasks: [
        { title: "交叉正确", detail: "A、B 工件送达各自指定托盘。" },
        { title: "流程安全", detail: "跨工位遵循安全过渡。" }
      ]
    },
    {
      id: "stage-5",
      tier: "expert",
      name: "第5关 三件连续出料",
      theme: "产线平衡工程师岗位",
      summary: "三件工件连续出料",
      goal: "三件工件都送到目标位，开始感受到流程会变长。",
      brief: "这一关先把程序长度压力拉起来，为循环命令做铺垫。",
      par: 18,
      unlockedCommands: ["wait"],
      requiresSafeTransfer: true,
      tasks: [
        { title: "三件完成", detail: "三件工件全部到达目标位。" },
        { title: "节拍平稳", detail: "尽量减少无效移动。" }
      ]
    },
    {
      id: "stage-6",
      tier: "expert",
      name: "第6关 双件节拍循环",
      theme: "节拍优化工程师岗位",
      summary: "重复流程压缩",
      goal: "用 REPEAT 组织双件同构流程，避免把动作硬写两遍。",
      brief: "会写循环的人，会比只会堆命令的人更高效。",
      par: 12,
      unlockedCommands: ["repeat"],
      requiresSafeTransfer: true,
      tasks: [
        { title: "双件完成", detail: "两件工件都要完成同类转运。" },
        { title: "结构化程序", detail: "尽量使用 REPEAT 压缩流程。" }
      ]
    },
    {
      id: "stage-7",
      tier: "expert",
      name: "第7关 检测分流",
      theme: "检测分流工程师岗位",
      summary: "按检测结果分流",
      goal: "检测通过的工件放行，检测失败的工件转去返修位。",
      brief: "这关开始考验真正的分支思维。",
      par: 14,
      unlockedCommands: ["repeat", "check", "if"],
      requiresSafeTransfer: true,
      requiresInspection: true,
      tasks: [
        { title: "触发检测", detail: "在检测位放下工件后执行 CHECK。" },
        { title: "分流正确", detail: "检测结果不同，后续去向也不同。" }
      ]
    },
    {
      id: "stage-8",
      tier: "expert",
      name: "第8关 夜班恢复总控",
      theme: "夜班调试工程师岗位",
      summary: "整线恢复与结构化编程",
      goal: "在连续任务中用复用、循环和检测分流恢复整线节拍。",
      brief: "最后一关不再只是完成任务，而是看你会不会写真正有结构的程序。",
      par: 16,
      unlockedCommands: ["repeat", "check", "if", "call"],
      requiresSafeTransfer: true,
      requiresInspection: true,
      tasks: [
        { title: "合格件放行", detail: "检测通过的工件送入目标工位。" },
        { title: "异常件回流", detail: "检测失败的工件送到返修托盘。" },
        { title: "结构化编程", detail: "尽量使用 CALL、REPEAT 和 IF 压缩程序。" }
      ]
    }
  ];

  function buildStageCatalog() {
    return clone(STAGE_CATALOG);
  }

  function evaluateCheckResult(part) {
    return part && part.inspectionResult === "fail" ? "fail" : "pass";
  }

  function listAvailableCommands(stage, pointKeys) {
    const commands = [
      { type: "move", value: "HOME", label: "MOVE HOME", hint: "回到 HOME 待机位" },
      ...pointKeys.map((key) => ({
        type: "move",
        value: key,
        label: `MOVE ${key}`,
        hint: `移动到 ${key} 点`
      })),
      { type: "grip", value: "CLOSE", label: "GRIP CLOSE", hint: "夹爪闭合" },
      { type: "grip", value: "OPEN", label: "GRIP OPEN", hint: "夹爪打开" }
    ];

    if ((stage.unlockedCommands || []).includes("wait")) {
      commands.push({ type: "wait", value: "1.0", label: "WAIT 1.0s", hint: "等待 1 秒" });
    }
    if ((stage.unlockedCommands || []).includes("repeat")) {
      commands.push({ type: "repeat-start", value: 2, label: "REPEAT 2", hint: "重复执行块 2 次" });
      commands.push({ type: "repeat-end", label: "END REPEAT", hint: "结束重复块" });
    }
    if ((stage.unlockedCommands || []).includes("check")) {
      commands.push({ type: "check", label: "CHECK", hint: "触发检测动作" });
    }
    if ((stage.unlockedCommands || []).includes("if")) {
      commands.push({ type: "if-pass", label: "IF PASS", hint: "合格时执行" });
      commands.push({ type: "if-fail", label: "IF FAIL", hint: "不合格时执行" });
      commands.push({ type: "if-end", label: "END IF", hint: "结束条件块" });
    }
    if ((stage.unlockedCommands || []).includes("call")) {
      commands.push({ type: "call", value: "PICK", label: "CALL PICK", hint: "调用抓取子程序" });
      commands.push({ type: "call", value: "PLACE", label: "CALL PLACE", hint: "调用放置子程序" });
    }

    return commands;
  }

  function expandProgram(program, context = {}) {
    const expanded = expandFrames(program, context);
    return expandRepeats(expanded);
  }

  function expandFrames(program, context) {
    const root = { kind: "root", active: true, body: [] };
    const stack = [root];

    function append(step) {
      const current = stack[stack.length - 1];
      if (current.active) current.body.push(step);
    }

    program.forEach((step) => {
      if (step.type === "repeat-start") {
        append(step);
        return;
      }
      if (step.type === "repeat-end") {
        append(step);
        return;
      }
      if (step.type === "if-pass" || step.type === "if-fail") {
        stack.push({
          kind: "if",
          active: context.lastCheckResult === (step.type === "if-pass" ? "pass" : "fail"),
          body: []
        });
        return;
      }
      if (step.type === "if-end") {
        const frame = stack.pop();
        if (!frame || frame.kind !== "if") return;
        if (frame.active) frame.body.forEach(append);
        return;
      }
      if (step.type === "call") {
        expandCall(step, context).forEach(append);
        return;
      }
      append(step);
    });

    while (stack.length > 1) {
      const frame = stack.pop();
      if (frame && frame.active) frame.body.forEach(append);
    }

    return root.body;
  }

  function expandRepeats(program) {
    const result = [];
    const stack = [];

    function write(step) {
      if (stack.length) stack[stack.length - 1].body.push(step);
      else result.push(step);
    }

    program.forEach((step) => {
      if (step.type === "repeat-start") {
        stack.push({ repeat: Number(step.value) || 2, body: [] });
        return;
      }
      if (step.type === "repeat-end") {
        const block = stack.pop();
        if (!block) return;
        for (let i = 0; i < block.repeat; i += 1) {
          block.body.forEach(write);
        }
        return;
      }
      write(step);
    });

    while (stack.length) {
      const block = stack.pop();
      block.body.forEach((step) => result.push(step));
    }

    return result;
  }

  function expandCall(step, context) {
    if (step.value === "PICK") {
      return [
        { type: "move", value: context.activePickPoint, label: `MOVE ${context.activePickPoint}` },
        { type: "grip", value: "CLOSE", label: "GRIP CLOSE" }
      ].filter((item) => item.value || item.type === "grip");
    }
    if (step.value === "PLACE") {
      return [
        { type: "move", value: context.activePlacePoint, label: `MOVE ${context.activePlacePoint}` },
        { type: "grip", value: "OPEN", label: "GRIP OPEN" }
      ].filter((item) => item.value || item.type === "grip");
    }
    return [];
  }

  const api = {
    buildStageCatalog,
    evaluateCheckResult,
    expandProgram,
    listAvailableCommands
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  global.RobotTrainingLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
