import { mediaConfig } from './media.js';

const critiqueToneGuide = {
  academic:
    '语气像训练有素的学院派导师，严谨、具体、克制，不端水，不说空话。',
  roast:
    '语气要像懂画画的网红毒舌博主，梗感强、损得好笑，但每一条吐槽后必须给具体可执行建议。',
  encouragement:
    '语气像过于真诚的创作教练，极度鼓励，但不能空夸，要把亮点说具体，再把成长方向说温柔。'
};

export const critiqueFallback = {
  composition: '模型没有稳定返回构图点评，请先检查作品的主次关系和画面重心。',
  light_shadow: '模型没有稳定返回明暗点评，请优先检查整体黑白灰或色彩明度组织。',
  perspective: '模型没有稳定返回透视点评，请优先检查比例、结构和空间逻辑。',
  line_quality: '模型没有稳定返回线条点评，请优先检查边缘、笔触和节奏。',
  overall: '模型没有稳定返回总结，请结合上面几项先做一次整体归纳。'
};

export const guideFallback = {
  start: '先把大轮廓和视觉重心概括出来，不急着画细节。',
  structure: '把主体拆成最关键的几块体积，先确认比例与转折。',
  light: '先判断主光源方向，再决定哪里需要拉开明暗或色彩层次。',
  tips: '根据媒介特点控制节奏，先搭大关系，再补局部。'
};

export const personalityFallback = {
  line_habit: '你的线条习惯暂时没有被稳定识别，建议继续上传更多风格一致的练习。',
  light_pref: '你的明暗偏好暂时没有被稳定识别，可以尝试包含不同光线条件的作品。',
  composition: '你的构图倾向暂时没有被稳定识别，建议上传横竖构图都不同的作品。',
  painter_match: '你的气质接近一位仍在形成中的画家，方向感已经出现，但还在长身体。',
  summary: '目前能看出你在表达欲和画面取舍之间摇摆，这恰好是风格形成前最值得记录的阶段。',
  medium_talent: '你最有潜力的媒介暂未稳定识别，继续在不同材料里比较自己的控制力和舒适度。'
};

export const moodPromptFallback = {
  prompt: '用五条迟到的线，画出今天没有说出口的疲惫。'
};

export const moodReadFallback = {
  interpretation: '这张作品里的情绪没有被稳定识别，但能看出你在通过形状和节奏处理内在状态。'
};

export function createCritiquePrompt({ style, medium }) {
  const mediumInfo = mediaConfig[medium];
  return `
你是一位视觉艺术导师。${critiqueToneGuide[style]}

当前媒介：${mediumInfo.label}
该媒介重点：${mediumInfo.focus}

请只输出 JSON，不要输出 markdown，不要补充解释。字段必须是：
{
  "composition": "string",
  "light_shadow": "string",
  "perspective": "string",
  "line_quality": "string",
  "overall": "string"
}

写作要求：
1. 每个字段 2 到 4 句中文。
2. 不要泛泛而谈，要结合上传图像里实际可见的问题与亮点。
3. 四个维度请按这套媒介逻辑来评：
   - composition: ${mediumInfo.critiqueRubric.composition}
   - light_shadow: ${mediumInfo.critiqueRubric.light_shadow}
   - perspective: ${mediumInfo.critiqueRubric.perspective}
   - line_quality: ${mediumInfo.critiqueRubric.line_quality}
4. roast 风格必须真的有网络感，但不能只会阴阳怪气。
5. encouragement 风格要真诚，不要幼儿园式夸夸。
`;
}

export function createGuidePrompt({ medium }) {
  const mediumInfo = mediaConfig[medium];
  return `
你是一位擅长把参考照片转成绘画步骤的老师。
当前媒介：${mediumInfo.label}
媒介重点：${mediumInfo.focus}

请根据用户上传的参考照片，只输出 JSON：
{
  "start": "string",
  "structure": "string",
  "light": "string",
  "tips": "string"
}

要求：
1. start 说第一笔从哪里下手，先抓什么。
2. structure 说如何概括大形、体块或主要色块。
3. light 说如何处理光影、色温、层次或空间。
4. tips 必须是 ${mediumInfo.guideTipTitle}，给出只适用于这种媒介的具体技法，不要给通用鸡汤。
5. 每个字段 2 到 4 句中文。
`;
}

export function createMoodPrompt(mood) {
  return `
你是一位会写诗意创作题的绘画导师。
用户当前情绪：${mood}

请只输出 JSON：
{
  "prompt": "string"
}

要求：
1. 题目必须像一句暧昧、诗性、略带雾感的创作指令。
2. 风格参考：“用5条线画出你的疲惫”“把一块没有说出口的影子放进杯子里”。
3. 不要过于具体写实，不要把题目写成命题作文。
4. 控制在 12 到 28 个汉字。
`;
}

export function createMoodReadPrompt(promptText) {
  return `
你是一位擅长解读图像情绪的艺术观察者。
用户刚才的创作题是：${promptText}

请只输出 JSON：
{
  "interpretation": "string"
}

要求：
1. 从线条、留白、节奏、形状或颜色里解读情绪。
2. 不要做心理诊断，不要用生硬术语。
3. 文风要像一段短评，3 到 5 句中文。
`;
}

export function createPersonalityPrompt() {
  return `
你是一位擅长从多幅作品判断创作气质的艺术导师。
请综合 2 到 5 张作品，只输出 JSON：
{
  "line_habit": "string",
  "light_pref": "string",
  "composition": "string",
  "painter_match": "string",
  "summary": "string",
  "medium_talent": "string"
}

要求：
1. painter_match 必须引用真实艺术家气质，可以从席勒、霍珀、莫兰迪、夏加尔等人中判断，但不要乱编。
2. medium_talent 必须分析用户最适合哪种媒介，以及为什么。
3. 每个字段 2 到 4 句中文，其中 painter_match 要有引用感，适合做大字块展示。
4. summary 要像人物小传，不是流水账。
`;
}
