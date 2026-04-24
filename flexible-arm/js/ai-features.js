(function () {
  const API_ENDPOINT = "/api/ai/chat";
  const SPEED_MAP = {
    "1": 0.55,
    "2": 0.75,
    "3": 1,
    "4": 1.25,
    "5": 1.5
  };
  const SPEED_LABELS = {
    "1": "\u6162\u901f",
    "2": "\u7a0d\u6162",
    "3": "\u6807\u51c6",
    "4": "\u8f83\u5feb",
    "5": "\u5feb\u901f"
  };

  const state = {
    lastTokens: [],
    panelPosition: null,
    dragging: null
  };
  const HOME_WORDS = ["\u56de\u5230", "\u8fd4\u56de", "\u521d\u59cb\u4f4d\u7f6e", "\u521d\u59cb\u70b9", "\u5f85\u673a\u4f4d", "\u56de\u96f6", "home"];
  const COMPLETE_WORDS = ["\u5b8c\u6210\u672c\u5173", "\u5b8c\u6210\u5f53\u524d\u5173", "\u901a\u5173", "\u6700\u4f18\u8def\u5f84", "\u89c4\u5212\u8def\u5f84", "\u5b8c\u6210\u4efb\u52a1", "\u6807\u51c6\u7b54\u6848"];
  const INSPECTION_WORDS = ["\u68c0\u6d4b", "\u68c0\u67e5", "check", "inspect", "\u9001\u68c0", "\u8d28\u68c0"];
  const PICK_PLACE_WORDS = ["\u642c\u8fd0", "\u7801\u579b", "\u6293\u53d6\u5e76\u653e\u7f6e", "pick and place", "pick", "place"];
  const NEGATION_WORDS = ["\u4e0d\u8981", "\u522b", "\u4e0d\u9700\u8981", "\u4e0d\u60f3", "\u7981\u6b62"];

  function byId(id) {
    return document.getElementById(id);
  }

  function getSceneContext() {
    if (window.robotAPI && typeof window.robotAPI.getSceneContext === "function") {
      return window.robotAPI.getSceneContext();
    }
    return {
      stageId: "",
      stageName: "",
      points: {},
      taughtRoles: [],
      parts: [],
      requiresInspection: false,
      requiresSafeTransfer: true,
      unlockedCommands: [],
      robotPoint: "HOME"
    };
  }

  function roleForZone(context, zone) {
    return (context.taughtRoles || []).find((role) => role.zone === zone)?.key || null;
  }

  function containsAny(text, words) {
    const normalized = String(text || "").toLowerCase();
    return words.some((word) => normalized.includes(String(word).toLowerCase()));
  }

  function getRoleBuckets(context) {
    const buckets = { pick: [], safe: [], inspect: [], place: [] };
    (context.taughtRoles || []).forEach((role) => {
      const zone = String(role.zone || "").toUpperCase();
      if (zone.includes("FEEDER") || zone === "SOURCE") buckets.pick.push(role.key);
      else if (zone.includes("SAFE")) buckets.safe.push(role.key);
      else if (zone.includes("INSPECT")) buckets.inspect.push(role.key);
      else if (zone.includes("PALLET") || zone.includes("TARGET") || zone.includes("CNC") || zone.includes("BIN")) buckets.place.push(role.key);
    });
    return buckets;
  }

  function buildCompletionPlan(context) {
    const buckets = getRoleBuckets(context);
    const safe = buckets.safe[0];
    const inspect = roleForZone(context, "INSPECT");
    const tokens = [];
    const parts = Array.isArray(context.parts) ? context.parts : [];
    parts.forEach((part) => {
      const pick = roleForZone(context, part.location);
      const place = roleForZone(context, part.target);
      if (!pick || !place) return;
      tokens.push(`MOVE ${pick}`, "GRIP CLOSE");
      if (safe && safe !== pick && safe !== place && context.requiresSafeTransfer !== false) {
        tokens.push(`MOVE ${safe}`);
      }
      if (context.requiresInspection && inspect && inspect !== pick && inspect !== place) {
        tokens.push(`MOVE ${inspect}`, "GRIP OPEN", "CHECK", "GRIP CLOSE");
        if (safe && safe !== place && context.requiresSafeTransfer !== false) {
          tokens.push(`MOVE ${safe}`);
        }
      }
      tokens.push(`MOVE ${place}`, "GRIP OPEN");
    });
    if (tokens.length) tokens.push("MOVE HOME");
    return tokens;
  }

  function uniqueTokens(tokens) {
    return tokens.filter(Boolean);
  }

  function normalizeToken(token) {
    const value = String(token || "").trim().toUpperCase();
    if (!value) return null;
    if (value === "GRIP CLOSE") return "GRIP CLOSE";
    if (value === "GRIP OPEN") return "GRIP OPEN";
    if (value === "CHECK") return "CHECK";
    if (value === "IF PASS") return "IF PASS";
    if (value === "IF FAIL") return "IF FAIL";
    if (value === "END IF") return "END IF";
    if (value === "REPEAT 2") return "REPEAT 2";
    if (value === "END REPEAT") return "END REPEAT";
    if (value === "CALL PICK") return "CALL PICK";
    if (value === "CALL PLACE") return "CALL PLACE";
    if (value === "MOVE HOME") return "MOVE HOME";
    if (value === "WAIT 1.0S" || value === "WAIT 1.0S ") return "WAIT 1.0s";
    if (/^WAIT\s+\d+(\.\d+)?S$/i.test(value)) return "WAIT 1.0s";
    if (/^MOVE\s+P\d+$/i.test(value)) return value.replace(/\s+/, " ");
    return null;
  }

  function normalizeAIResult(result, context) {
    const fallback = result?.allowStageFallback === false ? [] : buildCompletionPlan(context);
    const tokens = (Array.isArray(result?.tokens) ? result.tokens : [])
      .map(normalizeToken)
      .filter(Boolean);
    const fallbackTokens = (Array.isArray(result?.fallbackTokens) ? result.fallbackTokens : [])
      .map(normalizeToken)
      .filter(Boolean);
    const normalized = tokens.length ? tokens : fallbackTokens.length ? fallbackTokens : fallback;
    return {
      intent: result?.intent || "local-fallback",
      tokens: uniqueTokens(normalized.length ? normalized : ["MOVE HOME", "GRIP OPEN"]),
      source: result?.source || "local"
    };
  }

  function extractOrderedTokens(command) {
    const text = String(command || "");
    const matches = [];
    const patterns = [
      { regex: /grip\s*close|close\s*grip|\u5939\u7d27|\u5939\u4f4f|\u6293\u5939|\u6293\u53d6|\u95ed\u5408|\u5408\u4e0a\u5939\u722a|\u5173\u95ed\u5939\u722a/giu, token: "GRIP CLOSE" },
      { regex: /grip\s*open|open\s*grip|\u677e\u5f00|\u5f20\u5f00|\u6253\u5f00\u5939\u722a|\u91ca\u653e|\u653e\u4e0b/giu, token: "GRIP OPEN" },
      { regex: /\u68c0\u6d4b|\u68c0\u67e5|check/giu, token: "CHECK" },
      {
        regex: /P\d+|HOME|\u5f85\u673a\u4f4d|\u521d\u59cb\u4f4d\u7f6e|\u521d\u59cb\u70b9|\u539f\u70b9|\u56de\u96f6\u70b9/giu,
        token: (value) => {
          const raw = String(value || "");
          const upper = raw.toUpperCase();
          return upper === "HOME" || /\u5f85\u673a\u4f4d|\u521d\u59cb\u4f4d\u7f6e|\u521d\u59cb\u70b9|\u539f\u70b9|\u56de\u96f6\u70b9/u.test(raw)
            ? "MOVE HOME"
            : `MOVE ${upper}`;
        }
      }
    ];

    patterns.forEach(({ regex, token }) => {
      for (const match of text.matchAll(regex)) {
        matches.push({
          index: match.index ?? 0,
          token: typeof token === "function" ? token(match[0]) : token
        });
      }
    });

    return matches
      .sort((a, b) => a.index - b.index)
      .map((item) => item.token)
      .filter(Boolean);
  }

  function localPlanFromCommand(command, context) {
    const text = String(command || "").trim();
    const lower = text.toLowerCase();
    const deniesAutoPlan = containsAny(text, NEGATION_WORDS);
    const buckets = getRoleBuckets(context);
    const pick = buckets.pick[0];
    const safe = buckets.safe[0];
    const place = buckets.place[0];

    if (!text) return { intent: "empty", tokens: ["MOVE HOME"], source: "local", deterministic: true };

    const directTokens = extractOrderedTokens(text).map(normalizeToken).filter(Boolean);
    if (directTokens.length) {
      return { intent: "direct-sequence", tokens: directTokens, source: "local", deterministic: true };
    }

    if (containsAny(lower, HOME_WORDS)) {
      return { intent: "home", tokens: ["MOVE HOME", "GRIP OPEN"], source: "local", deterministic: true };
    }

    const completionTokens = buildCompletionPlan(context);
    if (!deniesAutoPlan && containsAny(text, COMPLETE_WORDS) && completionTokens.length) {
      return { intent: "complete-current-stage", tokens: completionTokens, source: "local", deterministic: true };
    }
    if (containsAny(lower, INSPECTION_WORDS) && pick && place) {
      const inspect = roleForZone(context, "INSPECT");
      const tokens = [`MOVE ${pick}`, "GRIP CLOSE"];
      if (safe && context.requiresSafeTransfer !== false) tokens.push(`MOVE ${safe}`);
      if (inspect) tokens.push(`MOVE ${inspect}`, "GRIP OPEN", "CHECK", "GRIP CLOSE");
      if (safe && context.requiresSafeTransfer !== false) tokens.push(`MOVE ${safe}`);
      tokens.push(`MOVE ${place}`, "GRIP OPEN", "MOVE HOME");
      return { intent: "inspection-flow", tokens: uniqueTokens(tokens), source: "local", deterministic: true };
    }
    if (!deniesAutoPlan && containsAny(lower, PICK_PLACE_WORDS) && completionTokens.length) {
      return { intent: "pick-place", tokens: completionTokens, source: "local", deterministic: true };
    }

    const fallbackTokens = [];
    if (pick) fallbackTokens.push(`MOVE ${pick}`);
    if (safe) fallbackTokens.push(`MOVE ${safe}`);
    if (place) fallbackTokens.push(`MOVE ${place}`);
    fallbackTokens.push("MOVE HOME", "GRIP OPEN");
    return {
      intent: "unparsed",
      tokens: [],
      fallbackTokens: uniqueTokens(fallbackTokens),
      allowStageFallback: false,
      source: "local",
      deterministic: false
    };
  }

  function getFallbackAction(command, context = getSceneContext()) {
    return localPlanFromCommand(command, context);
  }

  function extractJson(text) {
    const raw = String(text || "").trim();
    if (!raw) throw new Error("empty ai result");
    const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = fenced ? fenced[1].trim() : raw;
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start < 0 || end <= start) throw new Error("invalid ai json");
    return JSON.parse(candidate.slice(start, end + 1));
  }

  async function requestRemotePlan(command, context, localPlan) {
    const system = [
      "You are an industrial robot planner.",
      "Return JSON only.",
      "Fields required: intent, tokens.",
      "Allowed token values:",
      "\"MOVE HOME\", \"MOVE P1\", \"MOVE P2\", \"MOVE P3\", \"MOVE P4\", \"MOVE P5\", \"MOVE P6\", \"MOVE P7\", \"MOVE P8\",",
      "\"GRIP CLOSE\", \"GRIP OPEN\", \"WAIT 1.0s\", \"CHECK\", \"IF PASS\", \"IF FAIL\", \"END IF\", \"REPEAT 2\", \"END REPEAT\", \"CALL PICK\", \"CALL PLACE\""
    ].join("\n");

    const payload = {
      max_tokens: 600,
      messages: [
        { role: "system", content: system },
        {
          role: "user",
          content: JSON.stringify({
            prompt: command,
            stage: {
              id: context.stageId,
              name: context.stageName,
              taughtRoles: context.taughtRoles,
              points: context.points,
              unlockedCommands: context.unlockedCommands
            },
            local_plan_hint: localPlan.tokens
          })
        }
      ]
    };

    const response = await fetch(API_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!response.ok) throw new Error(`ai api ${response.status}`);
    const data = await response.json();
    const text = data?.text || data?.output || data?.content || "";
    return extractJson(text);
  }

  window.callRobotAI = async function callRobotAI(promptText, context = getSceneContext()) {
    const localPlan = getFallbackAction(promptText, context);
    if (localPlan.deterministic || localPlan.intent === "unparsed") {
      return normalizeAIResult(localPlan, context);
    }
    try {
      const remote = await requestRemotePlan(promptText, context, localPlan);
      return normalizeAIResult({ ...remote, source: "remote" }, context);
    } catch (error) {
      return normalizeAIResult(localPlan, context);
    }
  };

  window.getFallbackAction = getFallbackAction;
  window.normalizeAIResult = normalizeAIResult;

  function appendLog(message, tone = "") {
    const log = byId("nl-log");
    if (!log) return;
    if (log.children.length === 1 && /\u7b49\u5f85\u6307\u4ee4/.test(log.textContent || "")) {
      log.innerHTML = "";
    }
    const line = document.createElement("div");
    line.className = `nl-log-line ${tone}`.trim();
    line.textContent = message;
    log.appendChild(line);
    log.scrollTop = log.scrollHeight;
  }

  function updateSpeedLabel() {
    const speed = byId("nl-speed");
    const speedVal = byId("nl-speed-val");
    if (!speed || !speedVal) return;
    speedVal.textContent = SPEED_LABELS[speed.value] || "\u6807\u51c6";
  }

  function formatIntentLabel(intent) {
    const labels = {
      "direct-sequence": "\u6309\u8f93\u5165\u987a\u5e8f\u6267\u884c",
      home: "\u56de\u5230 HOME \u5f85\u673a\u4f4d",
      "complete-current-stage": "\u8bc6\u522b\u4e3a\u6574\u5173\u5b8c\u6210",
      "inspection-flow": "\u8bc6\u522b\u4e3a\u68c0\u6d4b\u5206\u6d41\u6d41\u7a0b",
      "pick-place": "\u8bc6\u522b\u4e3a\u6293\u53d6/\u653e\u7f6e\u6d41\u7a0b",
      unparsed: "\u672a\u80fd\u53ef\u9760\u89e3\u6790"
    };
    return labels[intent] || "\u672c\u5730\u89c4\u5212";
  }

  function renderPreview(command = "", context = getSceneContext()) {
    const intentNode = byId("nl-preview-intent");
    const statusNode = byId("nl-preview-status");
    const tokensNode = byId("nl-preview-tokens");
    if (!intentNode || !statusNode || !tokensNode) return;

    const text = String(command || "").trim();
    if (!text) {
      intentNode.textContent = "\u6682\u65e0\u89e3\u6790\u7ed3\u679c";
      statusNode.textContent = "\u8f93\u5165\u6307\u4ee4\u540e\u4f1a\u5728\u8fd9\u91cc\u663e\u793a";
      tokensNode.innerHTML = '<span class="preview-empty">\u7b49\u5f85\u8f93\u5165</span>';
      return;
    }

    const localPlan = getFallbackAction(text, context);
    const normalized = normalizeAIResult(localPlan, context);
    const previewTokens = normalized.tokens || [];

    intentNode.textContent = formatIntentLabel(localPlan.intent);
    statusNode.textContent =
      localPlan.intent === "unparsed"
        ? "\u672a\u901a\u8fc7\u89e3\u6790\u6821\u9a8c\uff0c\u5f53\u524d\u53ea\u5c55\u793a\u4fdd\u5b88\u5140\u5e95"
        : "\u9884\u89c8\u4e0e\u5b9e\u9645\u6267\u884c\u4fdd\u6301\u4e00\u81f4";

    tokensNode.innerHTML = "";
    if (!previewTokens.length) {
      tokensNode.innerHTML = '<span class="preview-empty">\u672a\u751f\u6210\u52a8\u4f5c</span>';
      return;
    }

    previewTokens.forEach((token) => {
      const chip = document.createElement("span");
      chip.className = "preview-chip";
      chip.textContent = token;
      tokensNode.appendChild(chip);
    });
  }

  function renderJointState() {
    const root = byId("nl-joints");
    if (!root) return;
    const jointsArr = window.robotState?.joints || [];
    const jointNames = ["BaseYaw", "Shoulder", "Elbow", "Wrist", "J5", "J6"];
    root.innerHTML = "";
    jointsArr.forEach((value, index) => {
      const row = document.createElement("div");
      row.className = "joint-row";
      row.innerHTML = `<span>${jointNames[index] || `J${index + 1}`}</span><span>${Math.round(value)}&deg;</span>`;
      root.appendChild(row);
    });
  }

  function placePanel(left, top) {
    const panel = document.querySelector("#ai-overlay .ai-panel");
    if (!panel) return;
    const maxLeft = Math.max(16, window.innerWidth - panel.offsetWidth - 16);
    const maxTop = Math.max(16, window.innerHeight - panel.offsetHeight - 16);
    const x = Math.min(Math.max(16, left), maxLeft);
    const y = Math.min(Math.max(16, top), maxTop);
    panel.style.position = "fixed";
    panel.style.left = `${x}px`;
    panel.style.top = `${y}px`;
    panel.style.margin = "0";
    state.panelPosition = { left: x, top: y };
  }

  function shouldAutoOpenAIPanel(stageId) {
    return false;
  }

  function openAIPanel() {
    const overlay = byId("ai-overlay");
    const panel = document.querySelector("#ai-overlay .ai-panel");
    if (!overlay) return;
    if (panel && !state.panelPosition) {
      placePanel(window.innerWidth - panel.offsetWidth - 28, 96);
    }
    overlay.classList.add("is-open");
    document.body.classList.add("ai-drawer-open");
  }

  function closeAIPanel() {
    const overlay = byId("ai-overlay");
    if (!overlay) return;
    overlay.classList.remove("is-open");
    document.body.classList.remove("ai-drawer-open");
  }

  function isInteractiveTarget(target) {
    return !!target?.closest?.("button, input, textarea, select, label, a, [data-cmd]");
  }

  async function runFromText(text) {
    const command = String(text || "").trim();
    if (!command) return;

    const context = getSceneContext();
    const localPlan = getFallbackAction(command, context);
    renderPreview(command, context);
    appendLog(`\u610f\u56fe\uff1a${command}`, "user");
    if (localPlan.intent === "unparsed") {
      appendLog("\u672a\u80fd\u53ef\u9760\u89e3\u6790\u8fd9\u53e5\u6307\u4ee4\uff0c\u5df2\u963b\u6b62\u6267\u884c\u3002", "err");
      return;
    }

    const result = await window.callRobotAI(command, context);
    state.lastTokens = result.tokens || [];
    if (!state.lastTokens.length) {
      appendLog("\u672a\u751f\u6210\u53ef\u6267\u884c\u6307\u4ee4\u3002", "err");
      return;
    }
    appendLog(`\u6267\u884c\u6307\u4ee4\uff1a${state.lastTokens.join(" -> ")}`, "step");

    if (window.robotAPI && typeof window.robotAPI.runTokenProgram === "function") {
      const speed = byId("nl-speed");
      const speedRate = SPEED_MAP[speed?.value || "3"] || 1;
      try {
        await window.robotAPI.runTokenProgram(state.lastTokens, { speedRate });
        appendLog("\u6267\u884c\u5b8c\u6210", "done");
      } catch (error) {
        appendLog(`\u6267\u884c\u5931\u8d25\uff1a${error?.message || error}`, "err");
      }
    }
  }

  function bindEvents() {
    const input = byId("nl-input");
    const runBtn = byId("nl-run-btn");
    const speed = byId("nl-speed");
    const panelHeader = document.querySelector("#ai-overlay .ai-panel-header");
    const panel = document.querySelector("#ai-overlay .ai-panel");

    runBtn?.addEventListener("click", () => runFromText(input?.value || ""));
    input?.addEventListener("input", () => renderPreview(input.value || ""));
    input?.addEventListener("keydown", (event) => {
      if (event.key === "Enter") runFromText(input.value || "");
    });

    document.querySelectorAll(".nl-preset-btn").forEach((button) => {
      button.addEventListener("click", () => {
        const cmd = button.getAttribute("data-cmd") || button.textContent || "";
        if (input) input.value = cmd;
        renderPreview(cmd);
        runFromText(cmd);
      });
    });

    speed?.addEventListener("input", updateSpeedLabel);
    updateSpeedLabel();

    panelHeader?.addEventListener("pointerdown", (event) => {
      if (isInteractiveTarget(event.target)) return;
      if (!panel) return;
      const rect = panel.getBoundingClientRect();
      state.dragging = {
        pointerId: event.pointerId,
        dx: event.clientX - rect.left,
        dy: event.clientY - rect.top
      };
      panel.classList.add("dragging");
      panelHeader.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    });

    window.addEventListener("pointermove", (event) => {
      if (!state.dragging || event.pointerId !== state.dragging.pointerId) return;
      placePanel(event.clientX - state.dragging.dx, event.clientY - state.dragging.dy);
    });
    window.addEventListener("pointerup", (event) => {
      if (!state.dragging || event.pointerId !== state.dragging.pointerId) return;
      state.dragging = null;
      panel?.classList.remove("dragging");
    });
    window.addEventListener("pointercancel", (event) => {
      if (!state.dragging || event.pointerId !== state.dragging.pointerId) return;
      state.dragging = null;
      panel?.classList.remove("dragging");
    });

    const openBtn = byId("ai-mode-btn");
    const closeBtn = byId("ai-overlay-close");
    const overlay = byId("ai-overlay");
    openBtn?.addEventListener("click", () => {
      openAIPanel();
    });
    closeBtn?.addEventListener("pointerdown", (event) => {
      event.stopPropagation();
    });
    closeBtn?.addEventListener("click", () => {
      closeAIPanel();
    });
    overlay?.addEventListener("click", (event) => {
      if (event.target === overlay) closeAIPanel();
    });
    window.addEventListener("robot-stage-change", () => closeAIPanel());
    window.addEventListener("resize", () => {
      if (state.panelPosition) placePanel(state.panelPosition.left, state.panelPosition.top);
    });
    renderPreview(input?.value || "");
  }

  function tick() {
    renderJointState();
    requestAnimationFrame(tick);
  }

  bindEvents();
  tick();
})();
