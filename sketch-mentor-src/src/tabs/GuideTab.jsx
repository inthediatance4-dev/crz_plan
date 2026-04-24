import { useMemo, useState } from 'react';
import PrimaryAction from '../components/PrimaryAction.jsx';
import { ResultCards } from '../components/ResultCards.jsx';
import ResultSection from '../components/ResultSection.jsx';

const profiles = [
  {
    id: 'structure_architect',
    name: '结构建筑师',
    summary: '你擅长把复杂对象拆成清晰结构，创作决策稳定，成稿可靠度高。',
    mediumStyle: '你最像克制的素描：结构先行，节奏稳，越看越见功底。',
    coreDrive: '核心驱动力：把“看见”转化为可复现的造型逻辑。',
    workflow: '流程特征：先大形后细节，先比例后质感，几乎不会盲目堆笔触。',
    strength: '优势区间：比例准确、体块清楚、画面不容易散架。',
    blindSpot: '潜在盲点：容易在正确性里过度保守，情绪张力可能偏弱。',
    audienceFeel: '观者感受：专业、稳当、可信，第一眼就觉得“基本功过硬”。',
    artistHint: '气质参考：霍珀式的秩序感与空间控制力。',
    growthPlan: '成长路线：每 3 次严谨写生，插入 1 次夸张变形练习，给作品加“个人语气”。'
  },
  {
    id: 'light_director',
    name: '光影导演',
    summary: '你对明暗组织非常敏感，懂得通过光影决定画面的戏剧节奏。',
    mediumStyle: '你最像戏剧光影的油画：对比明确，焦点干净利落。',
    coreDrive: '核心驱动力：用光影讲故事，而不仅是把对象画完整。',
    workflow: '流程特征：先找主光与受光区，再安排次要层级。',
    strength: '优势区间：视觉重心清晰，画面“读图速度”快。',
    blindSpot: '潜在盲点：局部细节可能为了对比而牺牲真实层次。',
    audienceFeel: '观者感受：有舞台感，视线会被你精准牵引。',
    artistHint: '气质参考：卡拉瓦乔式的戏剧化光影叙事。',
    growthPlan: '成长路线：做“低对比版”和“高对比版”双轨练习，建立可控范围。'
  },
  {
    id: 'emotion_poet',
    name: '情绪诗人',
    summary: '你创作时更关注情绪浓度，画面通常具备很强的心理温度。',
    mediumStyle: '你最像湿润流动的水彩：情绪先到，边界柔软，余韵很长。',
    coreDrive: '核心驱动力：让观者先“被打动”，再“看懂对象”。',
    workflow: '流程特征：情绪定调很快，常通过色温和边缘处理传达心境。',
    strength: '优势区间：氛围感与共情力强，作品容易被记住。',
    blindSpot: '潜在盲点：结构和透视若跟不上，可能影响说服力。',
    audienceFeel: '观者感受：有情绪包裹感，像在读一段视觉诗。',
    artistHint: '气质参考：夏加尔式的抒情与梦感。',
    growthPlan: '成长路线：每张情绪稿前加 3 分钟结构草图，提升“动人+准确”双线能力。'
  },
  {
    id: 'narrative_editor',
    name: '叙事编排者',
    summary: '你擅长组织前后关系和信息节奏，作品常带镜头感与故事线。',
    mediumStyle: '你最像电影分镜式插画：画面会讲故事，层次分明。',
    coreDrive: '核心驱动力：让画面具有“可阅读性”和“剧情推进感”。',
    workflow: '流程特征：先定视角与叙事节点，再布局视觉线索。',
    strength: '优势区间：构图逻辑强，主题表达清楚。',
    blindSpot: '潜在盲点：故事过重时，单幅视觉冲击可能被稀释。',
    audienceFeel: '观者感受：像看到一个暂停的电影片段，想继续往下看。',
    artistHint: '气质参考：霍普场景叙事的克制张力。',
    growthPlan: '成长路线：保持叙事优势的同时，做“无剧情纯形式”训练强化视觉爆点。'
  },
  {
    id: 'line_hunter',
    name: '线条猎手',
    summary: '你对线条方向、轻重和速度异常敏感，线性表达是你的主武器。',
    mediumStyle: '你最像锋利的钢笔速写：线条有攻击性，也有判断力。',
    coreDrive: '核心驱动力：用线条直接定义对象性格和能量。',
    workflow: '流程特征：通过线的密度和节奏组织空间，而非先铺色。',
    strength: '优势区间：动势明确、个性鲜明、识别度高。',
    blindSpot: '潜在盲点：体积感与色彩层级可能被线性风格压过。',
    audienceFeel: '观者感受：有力度、有态度，像听到清脆的节拍。',
    artistHint: '气质参考：席勒式的紧张线性表达。',
    growthPlan: '成长路线：在线稿后增加“3 阶明暗块面”训练，补足体积说服力。'
  },
  {
    id: 'color_alchemist',
    name: '色彩炼金师',
    summary: '你对色彩关系有天然直觉，敢于用色相与纯度制造戏剧张力。',
    mediumStyle: '你最像色彩张扬的油画：颜色敢冲，气氛建立很快。',
    coreDrive: '核心驱动力：让颜色本身成为叙事主体。',
    workflow: '流程特征：先定主色性格，再搭配辅助色控制节奏。',
    strength: '优势区间：画面吸引力强，第一眼记忆点突出。',
    blindSpot: '潜在盲点：高饱和使用过量时，容易造成视觉疲劳。',
    audienceFeel: '观者感受：热烈、鲜活、有强烈存在感。',
    artistHint: '气质参考：马蒂斯式的色块勇气。',
    growthPlan: '成长路线：做“高彩版/低彩版”双版本对照，建立色彩克制能力。'
  },
  {
    id: 'material_explorer',
    name: '材质实验家',
    summary: '你喜欢尝试不同媒介与肌理，过程驱动强，惊喜产出高。',
    mediumStyle: '你最像混合媒介拼贴：边尝试边生成语言，手感驱动创意。',
    coreDrive: '核心驱动力：通过材料碰撞发现新视觉语法。',
    workflow: '流程特征：先动手试，再回头抽象方法。',
    strength: '优势区间：创新率高，容易形成个人技法标识。',
    blindSpot: '潜在盲点：若缺少筛选规则，结果会偏散。',
    audienceFeel: '观者感受：新鲜、有探索欲、永远不无聊。',
    artistHint: '气质参考：当代混合媒介的实验精神。',
    growthPlan: '成长路线：每次实验只设 1 个变量，逐步沉淀可复制的个人技法库。'
  },
  {
    id: 'negative_space_curator',
    name: '留白策展人',
    summary: '你明白“哪里不画”同样重要，画面呼吸感与意境控制出色。',
    mediumStyle: '你最像克制的水墨：少即是多，留白就是叙事。',
    coreDrive: '核心驱动力：用空白制造想象空间和观看停顿。',
    workflow: '流程特征：先决定删减，再决定表现。',
    strength: '优势区间：画面干净、耐看、回味长。',
    blindSpot: '潜在盲点：删减过头时，信息不足会让观者读不进去。',
    audienceFeel: '观者感受：安静、有呼吸、带一点哲学感。',
    artistHint: '气质参考：莫兰迪式的安静克制。',
    growthPlan: '成长路线：对每张极简构图做“信息可读性检查”，避免过度抽离。'
  },
  {
    id: 'rhythm_surfer',
    name: '节奏冲浪者',
    summary: '你擅长用笔触节奏推动画面，速度感和现场能量非常突出。',
    mediumStyle: '你最像放笔很快的丙烯：节奏感强，现场能量足。',
    coreDrive: '核心驱动力：把“运动中的感觉”固定在静态画面里。',
    workflow: '流程特征：先抓节奏，再补结构和重点。',
    strength: '优势区间：动态、张力、感染力很强。',
    blindSpot: '潜在盲点：收尾阶段若不控速，容易显得粗糙。',
    audienceFeel: '观者感受：有冲劲，像被画面往前推着走。',
    artistHint: '气质参考：表现主义的速度与冲击。',
    growthPlan: '成长路线：保留快写优势，同时增加“慢修 20%”流程提升完成度。'
  },
  {
    id: 'observation_archivist',
    name: '观察档案员',
    summary: '你会认真记录对象细节，观察稳定，信息提取能力强。',
    mediumStyle: '你最像学院派素描：观察可靠，信息量扎实。',
    coreDrive: '核心驱动力：尽可能准确地捕捉真实对象特征。',
    workflow: '流程特征：反复对照对象，不轻易主观篡改。',
    strength: '优势区间：细节可信，写实支撑力强。',
    blindSpot: '潜在盲点：若过度依赖观察，风格表达会被压低。',
    audienceFeel: '观者感受：严谨、真实、可验证。',
    artistHint: '气质参考：学院派写生的严谨观察。',
    growthPlan: '成长路线：每周加入“主观改写练习”，训练从记录到表达的跃迁。'
  },
  {
    id: 'dream_collagist',
    name: '梦境拼贴师',
    summary: '你善于跨元素拼接和隐喻联想，作品有强烈个人世界观。',
    mediumStyle: '你最像超现实拼贴插画：意象跳跃，却有内在逻辑。',
    coreDrive: '核心驱动力：把分散灵感重组为新的视觉叙事。',
    workflow: '流程特征：先联想后整合，常在草稿中突变方向。',
    strength: '优势区间：概念新、记忆点强、风格辨识度高。',
    blindSpot: '潜在盲点：若缺乏结构约束，概念会大于画面质量。',
    audienceFeel: '观者感受：有神秘感，越看越能发现暗线。',
    artistHint: '气质参考：超现实语境里的诗性拼接。',
    growthPlan: '成长路线：每个概念稿固定加入“结构检查层”，让奇思更落地。'
  },
  {
    id: 'calm_craftsman',
    name: '冷静工匠',
    summary: '你耐心、稳定，重视完成度和可控性，成品质量上限高。',
    mediumStyle: '你最像层层罩染的古典油画：耐心堆叠，完成度极高。',
    coreDrive: '核心驱动力：把作品打磨到“可长期观看”的状态。',
    workflow: '流程特征：分层推进，阶段目标明确，不急躁。',
    strength: '优势区间：细节密度高，成片效果稳。',
    blindSpot: '潜在盲点：创作周期偏长，灵感速度可能跟不上。',
    audienceFeel: '观者感受：精致、可靠、有工艺感。',
    artistHint: '气质参考：传统工坊式的精密执行力。',
    growthPlan: '成长路线：设置“时间上限版”训练，平衡完成度与产出效率。'
  },
  {
    id: 'wild_expressor',
    name: '野生表达者',
    summary: '你不怕冒险，敢放大冲突与个性，作品有很强“我就是我”的冲劲。',
    mediumStyle: '你最像高饱和喷张的表现性油画：有火力，有态度。',
    coreDrive: '核心驱动力：让作品成为自我宣言，而不是安全答案。',
    workflow: '流程特征：决策快、试错快、情绪驱动明显。',
    strength: '优势区间：爆发力强，风格形成速度快。',
    blindSpot: '潜在盲点：波动较大，稳定性和复现性需要补强。',
    audienceFeel: '观者感受：直接、热烈、带一点危险感。',
    artistHint: '气质参考：席勒与巴斯奎特式的直给表达。',
    growthPlan: '成长路线：给每张高能作品补一轮“结构校准”，提高可持续输出能力。'
  },
  {
    id: 'balance_strategist',
    name: '平衡统筹者',
    summary: '你能在结构与情绪之间找到平衡，是典型的长期成长型选手。',
    mediumStyle: '你最像控制精准的水粉：块面清楚，情绪也不缺席。',
    coreDrive: '核心驱动力：在“准确”与“表达”之间持续优化。',
    workflow: '流程特征：前期规划 + 中期调整 + 后期收束，链路完整。',
    strength: '优势区间：适应力强，面对不同题材都有解法。',
    blindSpot: '潜在盲点：过于平均时，个人锋芒可能不够尖。',
    audienceFeel: '观者感受：成熟、均衡、完成度稳定。',
    artistHint: '气质参考：古典秩序与现代感并行的综合能力。',
    growthPlan: '成长路线：保留均衡优势，同时每月打造 1 张“极端风格实验稿”。'
  },
  {
    id: 'atmosphere_scenographer',
    name: '气氛造景师',
    summary: '你擅长构建环境气氛，让观者先进入“场”再看到“物”。',
    mediumStyle: '你最像氛围优先的数字绘画：空间与光色先抓人。',
    coreDrive: '核心驱动力：让画面形成沉浸式场域体验。',
    workflow: '流程特征：先搭环境光和空间层，再放主体信息。',
    strength: '优势区间：场景感染力强，整体感优秀。',
    blindSpot: '潜在盲点：主体识别度有时会被氛围吞没。',
    audienceFeel: '观者感受：沉浸、电影感、可进入。',
    artistHint: '气质参考：电影美术式的场景叙事能力。',
    growthPlan: '成长路线：每张氛围图增加“主体清晰度检查”，强化叙事效率。'
  }
];

const profileMap = Object.fromEntries(profiles.map((item) => [item.id, item]));

const questions = [
  {
    id: 'q1',
    title: '你开画前最先做哪件事？',
    options: [
      { label: '先找比例和大形', boosts: ['structure_architect', 'observation_archivist', 'calm_craftsman'] },
      { label: '先定光感和主氛围', boosts: ['light_director', 'atmosphere_scenographer', 'emotion_poet'] },
      { label: '直接落笔试感觉', boosts: ['wild_expressor', 'rhythm_surfer', 'material_explorer'] }
    ]
  },
  {
    id: 'q2',
    title: '你最享受哪种创作瞬间？',
    options: [
      { label: '结构终于立住那一刻', boosts: ['structure_architect', 'balance_strategist', 'observation_archivist'] },
      { label: '情绪突然到位那一刻', boosts: ['emotion_poet', 'wild_expressor', 'dream_collagist'] },
      { label: '意外效果出现那一刻', boosts: ['material_explorer', 'rhythm_surfer', 'dream_collagist'] }
    ]
  },
  {
    id: 'q3',
    title: '面对失败稿，你通常会？',
    options: [
      { label: '拆解问题再重来', boosts: ['calm_craftsman', 'structure_architect', 'balance_strategist'] },
      { label: '大胆改方向继续冲', boosts: ['wild_expressor', 'rhythm_surfer', 'material_explorer'] },
      { label: '保留它，当灵感草稿', boosts: ['dream_collagist', 'emotion_poet', 'narrative_editor'] }
    ]
  },
  {
    id: 'q4',
    title: '你希望观者先看到什么？',
    options: [
      { label: '画面的秩序与完成度', boosts: ['calm_craftsman', 'structure_architect', 'observation_archivist'] },
      { label: '情绪和气场', boosts: ['emotion_poet', 'atmosphere_scenographer', 'wild_expressor'] },
      { label: '故事和隐喻', boosts: ['narrative_editor', 'dream_collagist', 'negative_space_curator'] }
    ]
  },
  {
    id: 'q5',
    title: '你最容易卡住在哪？',
    options: [
      { label: '构图阶段犹豫太久', boosts: ['balance_strategist', 'narrative_editor', 'negative_space_curator'] },
      { label: '细节做太多收不住', boosts: ['observation_archivist', 'calm_craftsman', 'light_director'] },
      { label: '点子太多难以收束', boosts: ['dream_collagist', 'material_explorer', 'wild_expressor'] }
    ]
  },
  {
    id: 'q6',
    title: '你更偏爱的视觉语言是？',
    options: [
      { label: '线条与转折', boosts: ['line_hunter', 'structure_architect', 'wild_expressor'] },
      { label: '色彩与灰阶', boosts: ['color_alchemist', 'light_director', 'atmosphere_scenographer'] },
      { label: '留白与关系', boosts: ['negative_space_curator', 'balance_strategist', 'narrative_editor'] }
    ]
  },
  {
    id: 'q7',
    title: '周末你更想去哪里“充电”？',
    options: [
      { label: '博物馆或老建筑，慢慢看细节', boosts: ['observation_archivist', 'structure_architect', 'calm_craftsman'] },
      { label: '热闹街区或演出现场，感受气氛', boosts: ['wild_expressor', 'rhythm_surfer', 'emotion_poet'] },
      { label: '咖啡馆角落或河边，发呆联想', boosts: ['dream_collagist', 'negative_space_curator', 'atmosphere_scenographer'] }
    ]
  },
  {
    id: 'q8',
    title: '你做决定时更像哪种人？',
    options: [
      { label: '列好方案再选，稳妥优先', boosts: ['balance_strategist', 'calm_craftsman', 'structure_architect'] },
      { label: '先试一轮，小步快跑迭代', boosts: ['material_explorer', 'rhythm_surfer', 'line_hunter'] },
      { label: '靠直觉拍板，先把感觉抓住', boosts: ['emotion_poet', 'wild_expressor', 'dream_collagist'] }
    ]
  },
  {
    id: 'q9',
    title: '你常听的音乐更接近哪类？',
    options: [
      { label: '古典/氛围，层层推进', boosts: ['light_director', 'atmosphere_scenographer', 'negative_space_curator'] },
      { label: '摇滚/电子，节奏强烈', boosts: ['rhythm_surfer', 'wild_expressor', 'color_alchemist'] },
      { label: '民谣/爵士，松弛但有故事', boosts: ['narrative_editor', 'emotion_poet', 'balance_strategist'] }
    ]
  },
  {
    id: 'q10',
    title: '整理桌面时你会怎么做？',
    options: [
      { label: '按类别归档，清清楚楚', boosts: ['structure_architect', 'observation_archivist', 'calm_craftsman'] },
      { label: '保留“创作痕迹”，顺手就好', boosts: ['material_explorer', 'wild_expressor', 'dream_collagist'] },
      { label: '留出视觉留白，空间要呼吸', boosts: ['negative_space_curator', 'light_director', 'atmosphere_scenographer'] }
    ]
  }
];

function calcResult(answers) {
  const scores = Object.fromEntries(profiles.map((item) => [item.id, 0]));
  for (const answer of Object.values(answers)) {
    if (!answer?.boosts) continue;
    for (const id of answer.boosts) {
      if (id in scores) scores[id] += 2;
    }
  }

  const ranking = Object.entries(scores)
    .sort((a, b) => b[1] - a[1])
    .map(([id, score]) => ({ ...profileMap[id], score }));

  const top = ranking[0];
  const topScore = Math.max(top?.score ?? 1, 1);
  const top3 = ranking.slice(0, 3).map((item) => ({
    label: item.name,
    value: `匹配度 ${Math.round((item.score / topScore) * 100)}%`
  }));

  return { top, top3 };
}

function buildDeepItems(profile) {
  if (!profile) return [];
  return [
    { label: '核心驱动力', value: profile.coreDrive },
    { label: '创作流程特征', value: profile.workflow },
    { label: '优势区间', value: profile.strength },
    { label: '潜在盲点', value: profile.blindSpot },
    { label: '媒介气质表达', value: profile.mediumStyle },
    { label: '观者感受', value: profile.audienceFeel }
  ];
}

export default function GuideTab() {
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  const currentQuestion = questions[current];
  const total = questions.length;
  const doneCount = Object.keys(answers).length;
  const progress = Math.round((doneCount / total) * 100);
  const result = useMemo(() => (submitted ? calcResult(answers) : null), [submitted, answers]);
  const deepItems = useMemo(() => buildDeepItems(result?.top), [result]);

  function pickOption(option) {
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: option }));
  }

  function goNext() {
    if (!answers[currentQuestion.id]) return;
    if (current === total - 1) {
      setSubmitted(true);
      return;
    }
    setCurrent((value) => value + 1);
  }

  function goPrev() {
    setCurrent((value) => Math.max(0, value - 1));
  }

  function restart() {
    setAnswers({});
    setCurrent(0);
    setSubmitted(false);
  }

  return (
    <div className="tab-stack mobile-flow">
      <ResultSection title="人格肖像" description="根据 10 个问题匹配 15 种绘画人格，约 2 分钟完成。">
        <div className="step-badge">Step 1</div>
        <div className="quiz-progress-wrap">
          <div className="quiz-progress-row">
            <span>进度 {doneCount}/{total}</span>
            <span>{progress}%</span>
          </div>
          <div className="quiz-progress-track">
            <div className="quiz-progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </ResultSection>

      {!submitted ? (
        <ResultSection title={`第 ${current + 1} 题`} description="请选择最接近你平时创作习惯的一项。">
          <div className="step-badge">Step 2</div>
          <div className="quiz-question">{currentQuestion.title}</div>
          <div className="quiz-options">
            {currentQuestion.options.map((option) => {
              const active = answers[currentQuestion.id]?.label === option.label;
              return (
                <button
                  type="button"
                  key={option.label}
                  className={`quiz-option${active ? ' is-active' : ''}`}
                  onClick={() => pickOption(option)}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
          <div className="quiz-actions">
            <button className="quiz-ghost" type="button" onClick={goPrev} disabled={current === 0}>
              上一题
            </button>
            <PrimaryAction disabled={!answers[currentQuestion.id]} onClick={goNext}>
              {current === total - 1 ? '查看人格肖像' : '下一题'}
            </PrimaryAction>
          </div>
        </ResultSection>
      ) : null}

      {submitted && result?.top ? (
        <>
          <ResultSection title={`你的画像：${result.top.name}`} description="主匹配人格">
            <div className="step-badge">Step 3</div>
            <div className="quiz-badge">{result.top.name}</div>
            <div className="result-summary">
              <span>{result.top.summary}</span>
              <span>{result.top.mediumStyle}</span>
              <span>{result.top.artistHint}</span>
            </div>
          </ResultSection>

          <ResultSection title="深度画像报告" description="更细的个性结构与创作行为切片。">
            <ResultCards items={deepItems} />
          </ResultSection>

          <ResultSection title="成长路线建议" description="把人格优势转成长期可执行训练。">
            <div className="result-summary">
              <span>{result.top.growthPlan}</span>
            </div>
            <div className="result-summary">
              <span>训练处方：{result.top.practice ?? '每周做 1 次反向风格训练，打破单一舒适区。'}</span>
            </div>
          </ResultSection>

          <ResultSection title="相近人格" description="你还同时具备这些倾向。">
            <ResultCards items={result.top3} />
          </ResultSection>

          <ResultSection title="继续探索" description="想看结果是否稳定，可以隔一周再测一次。">
            <PrimaryAction onClick={restart}>重新测试</PrimaryAction>
          </ResultSection>
        </>
      ) : null}
    </div>
  );
}
