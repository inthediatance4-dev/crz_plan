import { useState } from 'react';
import { askBailian, imageBlock, textBlock } from '../api/bailian.js';
import LoadingDots from '../components/LoadingDots.jsx';
import PrimaryAction from '../components/PrimaryAction.jsx';
import { ResultCards } from '../components/ResultCards.jsx';
import ResultSection from '../components/ResultSection.jsx';
import UploadZone from '../components/UploadZone.jsx';
import { createPersonalityPrompt, personalityFallback } from '../config/prompts.js';
import { prepareImageAssets } from '../utils/imageHelpers.js';
import { safeParseJson } from '../utils/safeJson.js';

export default function PersonalityTab() {
  const [assets, setAssets] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSelect(files) {
    setError('');
    setResult(null);
    setAssets(files?.length ? await prepareImageAssets(files) : []);
  }

  async function handleSubmit() {
    if (assets.length < 2) {
      setError('请至少上传 2 张作品，AI 才能判断你的稳定倾向。');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const raw = await askBailian({
        system: createPersonalityPrompt(),
        userContent: [
          textBlock('请综合这些作品，分析我的线条习惯、明暗偏好、构图倾向、艺术家气质匹配和媒介天赋。'),
          ...assets.map((asset) => imageBlock(asset.base64, asset.mimeType))
        ],
        maxTokens: 1600
      });
      setResult(safeParseJson(raw, personalityFallback));
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoading(false);
    }
  }

  const personalityItems = result
    ? [
        { label: 'Line Habit', value: result.line_habit },
        { label: 'Light Preference', value: result.light_pref },
        { label: 'Composition', value: result.composition },
        { label: 'Summary', value: result.summary }
      ]
    : [];

  return (
    <div className="tab-stack mobile-flow">
      <ResultSection
        title="先交一组作品给 AI 认你"
        description="上传 2 到 5 张作品，最好来自不同时间或不同媒介，这样它更容易抓住稳定重复的习惯。"
      >
        <div className="step-badge">Step 1</div>
        <div className="result-summary">
          <span>建议混合近期和早一点的作品。</span>
          <span>至少 2 张才能看出你反复出现的偏好。</span>
        </div>
        <UploadZone
          label="上传 2 到 5 张作品"
          hint="缩略图会直接显示在下面，先确认这一组真的能代表你。"
          multiple
          onSelect={handleSelect}
          previews={assets.map((asset) => ({
            id: asset.id,
            src: asset.previewUrl,
            name: asset.name
          }))}
        />
        <PrimaryAction disabled={assets.length < 2 || loading} onClick={handleSubmit}>
          开始人格分析
        </PrimaryAction>
      </ResultSection>

      {loading ? <LoadingDots label="AI 正在从你重复出现的习惯里认人..." /> : null}
      {error ? <p className="feedback error">{error}</p> : null}

      {result ? (
        <ResultSection
          title="先看最像你的艺术家气质"
          description="把最像“封面摘要”的部分放在最前面，方便你在手机上先抓到结论，再往下读细节。"
        >
          <div className="step-badge">Step 2</div>
          <div className="result-summary">
            <span>先读 Artist Match，再看适合你的媒介方向。</span>
            <span>这两块是最适合手机首屏阅读的人格结论。</span>
          </div>
          <article className="personality-spotlight">
            <p className="personality-spotlight__label">Painter Match</p>
            <p className="personality-spotlight__text">{result.painter_match}</p>
          </article>
          <article className="personality-medium">
            <p className="personality-medium__label">Medium Talent</p>
            <p className="personality-medium__text">{result.medium_talent}</p>
          </article>
        </ResultSection>
      ) : null}

      {result ? (
        <ResultSection
          title="再读你的稳定创作习惯"
          description="把线条、明暗、构图和整体总结拆成更短的阅读单元，适合在手机上逐卡往下翻。"
        >
          <div className="step-badge">Step 3</div>
          <div className="result-summary">
            <span>如果你只想记住一件事，先看 Summary。</span>
            <span>其余三张卡片更适合拿来对照自己作品里的重复倾向。</span>
          </div>
          <ResultCards items={personalityItems} />
        </ResultSection>
      ) : null}
    </div>
  );
}
