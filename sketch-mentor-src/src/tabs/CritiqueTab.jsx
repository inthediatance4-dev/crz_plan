import { useState } from 'react';
import { askBailian, imageBlock, textBlock } from '../api/bailian.js';
import LoadingDots from '../components/LoadingDots.jsx';
import OptionPills from '../components/OptionPills.jsx';
import PrimaryAction from '../components/PrimaryAction.jsx';
import { ResultCards } from '../components/ResultCards.jsx';
import ResultSection from '../components/ResultSection.jsx';
import UploadZone from '../components/UploadZone.jsx';
import { mediaConfig, critiqueMediaOptions } from '../config/media.js';
import { createCritiquePrompt, critiqueFallback } from '../config/prompts.js';
import { prepareImageAsset } from '../utils/imageHelpers.js';
import { safeParseJson } from '../utils/safeJson.js';

const styleOptions = [
  { value: 'academic', label: '学院派' },
  { value: 'roast', label: '毒舌' },
  { value: 'encouragement', label: '无限鼓励' }
];

const mediaOptions = critiqueMediaOptions.map((value) => ({
  value,
  label: mediaConfig[value].label
}));

export default function CritiqueTab() {
  const [style, setStyle] = useState('academic');
  const [medium, setMedium] = useState('pencil_sketch');
  const [asset, setAsset] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSelect(file) {
    setError('');
    setResult(null);
    setAsset(file ? await prepareImageAsset(file) : null);
  }

  async function handleSubmit() {
    if (!asset) {
      return;
    }

    setLoading(true);
    setError('');
    try {
      const raw = await askBailian({
        system: createCritiquePrompt({ style, medium }),
        userContent: [
          textBlock(`请点评这张${mediaConfig[medium].label}作品，严格按 JSON 返回。`),
          imageBlock(asset.base64, asset.mimeType)
        ]
      });
      setResult(safeParseJson(raw, critiqueFallback));
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoading(false);
    }
  }

  const critiqueItems = result
    ? [
        { label: 'Composition', value: result.composition },
        { label: 'Light & Shadow', value: result.light_shadow },
        { label: 'Perspective', value: result.perspective },
        { label: 'Line Quality', value: result.line_quality },
        { label: 'Overall', value: result.overall }
      ]
    : [];

  return (
    <div className="tab-stack mobile-flow">
      <ResultSection
        title="先定点评口吻"
        description="先告诉 AI 你想听到什么语气，再锁定这次是按什么媒介标准来挑问题。"
      >
        <div className="step-badge">Step 1</div>
        <div className="flow-cluster">
          <section className="flow-subsection">
            <p className="flow-subsection__label">点评风格</p>
            <OptionPills options={styleOptions} value={style} onChange={setStyle} columns={3} />
          </section>
          <section className="flow-subsection">
            <div className="flow-subsection__header">
              <p className="flow-subsection__label">媒介选择</p>
              <p className="flow-subsection__hint">{mediaConfig[medium].focus}</p>
            </div>
            <OptionPills options={mediaOptions} value={medium} onChange={setMedium} columns={4} />
          </section>
        </div>
      </ResultSection>

      <ResultSection
        title="上传作品并开始"
        description="只传一张作品就够了，模型会按你上面选好的口吻和媒介来给出结构化点评。"
      >
        <div className="step-badge">Step 2</div>
        <div className="result-summary">
          <span>当前语气：{styleOptions.find((option) => option.value === style)?.label}</span>
          <span>当前媒介：{mediaConfig[medium].label}</span>
        </div>
        <UploadZone
          label="上传素描或绘画作品"
          hint="虚线框会在悬停时收紧成实体边，像老师把红笔压在纸上。"
          onSelect={handleSelect}
          preview={asset?.previewUrl}
        />
        <PrimaryAction disabled={!asset || loading} onClick={handleSubmit}>
          开始点评
        </PrimaryAction>
      </ResultSection>

      {loading ? <LoadingDots label="AI 正在看你的画，不会只说一句挺好的。" /> : null}
      {error ? <p className="feedback error">{error}</p> : null}

      {result ? (
        <ResultSection
          title="按步骤消化反馈"
          description="先从结构问题看起，再回头处理明暗、透视和线条，最后读总体建议。"
        >
          <div className="step-badge">Step 3</div>
          <div className="result-summary">
            <span>先看前三项硬问题</span>
            <span>最后再读 Overall</span>
          </div>
          <ResultCards items={critiqueItems} />
        </ResultSection>
      ) : null}
    </div>
  );
}
