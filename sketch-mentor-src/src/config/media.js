export const critiqueMediaOptions = [
  'pencil_sketch',
  'charcoal',
  'watercolor',
  'oil',
  'gouache_acrylic',
  'ink_pen',
  'chinese_ink',
  'digital_painting',
  'illustration',
  'pastel_colored_pencil',
  'collage',
  'mixed_media'
];

export const guideMediaOptions = [
  'pencil_sketch',
  'charcoal',
  'watercolor',
  'oil',
  'gouache_acrylic',
  'ink_pen',
  'chinese_ink',
  'digital_painting',
  'illustration',
  'pastel_colored_pencil',
  'collage',
  'mixed_media'
];

export const mediaConfig = {
  pencil_sketch: {
    label: '铅笔素描',
    focus: '看概括能力、线条轻重、结构转折、灰阶秩序。',
    critiqueRubric: {
      composition: '画面取舍、大形摆放与视觉重心',
      light_shadow: '黑白灰层次、明暗衔接与体积塑造',
      perspective: '透视关系、结构比例与空间感',
      line_quality: '排线组织、线条节奏与轻重变化'
    },
    guideTipTitle: '铅笔专项技法',
    guideTipPrompt: '强调起形顺序、结构线、明暗铺设与排线方向。'
  },
  charcoal: {
    label: '炭笔',
    focus: '看黑白灰对比、边缘控制、压暗能力和气氛塑造。',
    critiqueRubric: {
      composition: '黑白布局与视觉压迫感',
      light_shadow: '高反差明暗关系与空气层次',
      perspective: '形体转折与体积稳定度',
      line_quality: '擦揉、提亮与边缘虚实'
    },
    guideTipTitle: '炭笔专项技法',
    guideTipPrompt: '强调先抓大暗面，再用橡皮提光，保留边缘虚实对比。'
  },
  watercolor: {
    label: '水彩',
    focus: '看水分控制、晕染节奏、留白意识和色层透明度。',
    critiqueRubric: {
      composition: '留白经营与画面呼吸感',
      light_shadow: '透明叠色、冷暖明度与空气感',
      perspective: '色块空间与前后层次',
      line_quality: '边缘控制、晕染自然度与笔触轻盈度'
    },
    guideTipTitle: '水彩专项技法',
    guideTipPrompt: '强调湿画法与干画法切换、保留高光、控制回流与脏色。'
  },
  oil: {
    label: '油画',
    focus: '看色彩关系、空间层次、厚薄笔触和整体造型感。',
    critiqueRubric: {
      composition: '色块节奏与视觉聚焦',
      light_shadow: '综合色温、厚涂关系与空间推进',
      perspective: '体块结构与空间深度',
      line_quality: '笔触肌理、边缘控制与塑造力度'
    },
    guideTipTitle: '油画专项技法',
    guideTipPrompt: '强调大色块先行、冷暖组织、厚薄变化与最后的提亮。'
  },
  gouache_acrylic: {
    label: '水粉丙烯',
    focus: '看覆盖力、色块组织、层次推进和画面完成度。',
    critiqueRubric: {
      composition: '色面构成与主次关系',
      light_shadow: '固有色、环境色与明度设计',
      perspective: '平面与空间的平衡',
      line_quality: '边缘清晰度与笔触完整度'
    },
    guideTipTitle: '水粉丙烯专项技法',
    guideTipPrompt: '强调从大色面归纳开始，再逐步叠加高纯度重点。'
  },
  ink_pen: {
    label: '墨水钢笔',
    focus: '看线条密度、节奏、黑白构成和细节控制。',
    critiqueRubric: {
      composition: '疏密分配与黑白呼应',
      light_shadow: '用线建立明暗而非涂黑',
      perspective: '结构准确性与小形统一',
      line_quality: '线条弹性、断续变化与节奏感'
    },
    guideTipTitle: '墨水钢笔专项技法',
    guideTipPrompt: '强调先分明暗区域，再决定疏密，不要平均刻。'
  },
  chinese_ink: {
    label: '国画水墨',
    focus: '看墨色浓淡、笔法气韵、留白意境和节奏呼吸。',
    critiqueRubric: {
      composition: '留白布势与气口安排',
      light_shadow: '墨色层次与虚实呼应',
      perspective: '意象空间与走势关系',
      line_quality: '中锋侧锋、提按转折与气韵'
    },
    guideTipTitle: '水墨专项技法',
    guideTipPrompt: '强调笔墨先行、浓破淡或淡破浓的关系，以及留白意境。'
  },
  digital_painting: {
    label: '数字绘画',
    focus: '看色彩搭配、光影设计、镜头感和整体完成度。',
    critiqueRubric: {
      composition: '镜头设计、层次阅读与叙事中心',
      light_shadow: '色彩关系、光源逻辑与体积感',
      perspective: '透视稳定度与设计感',
      line_quality: '边缘处理、笔刷选择与完成度'
    },
    guideTipTitle: '数字绘画专项技法',
    guideTipPrompt: '强调缩略图构图、分层上色、光源统一和最后的焦点强化。'
  },
  illustration: {
    label: '插画',
    focus: '看造型语言、色彩叙事、角色气质和画面记忆点。',
    critiqueRubric: {
      composition: '叙事重心与视觉引导',
      light_shadow: '氛围塑造与情绪配色',
      perspective: '造型夸张下的空间稳定度',
      line_quality: '风格线条与形状设计'
    },
    guideTipTitle: '插画专项技法',
    guideTipPrompt: '强调先做形状设计和故事氛围，再补局部装饰。'
  },
  pastel_colored_pencil: {
    label: '色粉彩铅',
    focus: '看色层堆叠、颗粒质感、过渡柔和度和局部刻画。',
    critiqueRubric: {
      composition: '色块轻重与画面呼吸',
      light_shadow: '粉质层叠与过渡控制',
      perspective: '形体转折与局部深入',
      line_quality: '颗粒控制、边缘柔化与笔压变化'
    },
    guideTipTitle: '色粉彩铅专项技法',
    guideTipPrompt: '强调由浅入深叠色，保留纸纹，不要一开始压死。'
  },
  collage: {
    label: '拼贴',
    focus: '看材质关系、元素组合、节奏反差和视觉新鲜度。',
    critiqueRubric: {
      composition: '拼接逻辑与主次安排',
      light_shadow: '材质明暗与层次叠压',
      perspective: '空间暗示与元素尺度',
      line_quality: '边缘裁切、拼接节奏与细节完整度'
    },
    guideTipTitle: '拼贴专项技法',
    guideTipPrompt: '强调先建立大关系，再通过材质反差和局部重复制造节奏。'
  },
  mixed_media: {
    label: '混合媒介',
    focus: '看媒介之间是否互相成就，而不是互相打架。',
    critiqueRubric: {
      composition: '多媒介元素的统一感',
      light_shadow: '不同材质下的明暗协调',
      perspective: '空间逻辑与拼接稳定度',
      line_quality: '媒介切换的节奏与控制力'
    },
    guideTipTitle: '混合媒介专项技法',
    guideTipPrompt: '强调先决定主媒介，再让辅媒介服务重点，不要平均用力。'
  }
};

export const moods = [
  { value: '疲惫', label: '疲惫' },
  { value: '焦虑', label: '焦虑' },
  { value: '平静', label: '平静' },
  { value: '亢奋', label: '亢奋' },
  { value: '低落', label: '低落' },
  { value: '怀旧', label: '怀旧' },
  { value: '迷茫', label: '迷茫' },
  { value: '开心', label: '开心' }
];
