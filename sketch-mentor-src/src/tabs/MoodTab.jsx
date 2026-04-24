import { useState } from 'react';
import { askBailian, imageBlock, textBlock } from '../api/bailian.js';
import DrawingPad from '../components/DrawingPad.jsx';
import LoadingDots from '../components/LoadingDots.jsx';
import OptionPills from '../components/OptionPills.jsx';
import PrimaryAction from '../components/PrimaryAction.jsx';
import { ResultCards } from '../components/ResultCards.jsx';
import ResultSection from '../components/ResultSection.jsx';
import UploadZone from '../components/UploadZone.jsx';
import { moods } from '../config/media.js';
import {
  createMoodPrompt,
  createMoodReadPrompt,
  moodPromptFallback,
  moodReadFallback
} from '../config/prompts.js';
import { prepareImageAsset } from '../utils/imageHelpers.js';
import { safeParseJson } from '../utils/safeJson.js';

const moodOptions = moods.map((item) => ({ value: item.value, label: item.label }));

export default function MoodTab() {
  const [mood, setMood] = useState(moods[0]?.value || '平静');
  const [promptText, setPromptText] = useState('');
  const [currentArtwork, setCurrentArtwork] = useState(null);
  const [artworkSource, setArtworkSource] = useState('');
  const [interpretation, setInterpretation] = useState('');
  const [loadingPrompt, setLoadingPrompt] = useState(false);
  const [loadingRead, setLoadingRead] = useState(false);
  const [error, setError] = useState('');

  async function replaceArtwork(file, sourceLabel) {
    setError('');
    setInterpretation('');
    setCurrentArtwork(file ? await prepareImageAsset(file) : null);
    setArtworkSource(file ? sourceLabel : '');
  }

  async function handleGeneratePrompt() {
    setLoadingPrompt(true);
    setError('');
    try {
      const raw = await askBailian({
        system: createMoodPrompt(mood),
        userContent: [textBlock(`请为“${mood}”生成一句诗意素描题。`)]
      });
      const parsed = safeParseJson(raw, moodPromptFallback);
      setPromptText(parsed.prompt);
      setInterpretation('');
      setCurrentArtwork(null);
      setArtworkSource('');
    } catch (promptError) {
      setError(promptError.message);
    } finally {
      setLoadingPrompt(false);
    }
  }

  async function handleSelect(file) {
    await replaceArtwork(file, '上传作品');
  }

  async function handleUseDrawing(file) {
    await replaceArtwork(file, '画板草图');
  }

  async function handleRead() {
    if (!currentArtwork || !promptText) {
      return;
    }

    setLoadingRead(true);
    setError('');
    try {
      const raw = await askBailian({
        system: createMoodReadPrompt(promptText),
        userContent: [
          textBlock(`请结合题目“${promptText}”解读这幅完成作品的情绪。`),
          imageBlock(currentArtwork.base64, currentArtwork.mimeType)
        ]
      });
      const parsed = safeParseJson(raw, moodReadFallback);
      setInterpretation(parsed.interpretation);
    } catch (readError) {
      setError(readError.message);
    } finally {
      setLoadingRead(false);
    }
  }

  return (
    <div className="tab-stack mobile-flow">
      <ResultSection
        title="先选今天想画出来的情绪"
        description="把你此刻最接近的状态交给 AI，它会先替你把情绪翻成一道适合马上开画的题。"
      >
        <div className="step-badge">Step 1</div>
        <div className="flow-cluster">
          <section className="flow-subsection">
            <div className="flow-subsection__header">
              <p className="flow-subsection__label">情绪入口</p>
              <p className="flow-subsection__hint">
                先定情绪，再进入出题和作品解读。每次切换情绪都会重置上一题的画面。
              </p>
            </div>
            <OptionPills options={moodOptions} value={mood} onChange={setMood} columns={4} />
          </section>
        </div>
        <PrimaryAction disabled={loadingPrompt} onClick={handleGeneratePrompt}>
          生成今天的题目
        </PrimaryAction>
      </ResultSection>

      {loadingPrompt ? <LoadingDots label="AI 正在替你把情绪翻译成题目..." /> : null}

      {promptText ? (
        <ResultSection
          title="先看题，再去画"
          description="把这句题目当作一张随手写下来的卡片，不急着分析，先把第一反应画出来。"
        >
          <div className="step-badge">Step 2</div>
          <div className="result-summary">
            <span>当前情绪：{mood}</span>
            <span>建议先凭直觉完成第一版，再回来解读。</span>
          </div>
          <article className="mood-prompt-card">
            <p className="mood-prompt-card__label">Today&apos;s Prompt</p>
            <p className="prompt-block">{promptText}</p>
          </article>
        </ResultSection>
      ) : null}

      {promptText ? (
        <ResultSection
          title="直接画，或者上传作品"
          description="你可以在页面里快速起稿，也可以上传现成作品。两种方式都会进入同一套解读。"
        >
          <div className="step-badge">Step 3</div>
          <div className="result-summary">
            <span>画板和上传会共用同一个解读入口。</span>
            <span>{artworkSource ? `当前素材：${artworkSource}` : '先画一张，或上传一张完成稿。'}</span>
          </div>
          <DrawingPad onUseDrawing={handleUseDrawing} />
          <UploadZone
            label="上传完成作品"
            hint="如果你已经在别处画好了，也可以直接上传这一张。"
            onSelect={handleSelect}
            preview={currentArtwork?.previewUrl}
          />
          <PrimaryAction disabled={!currentArtwork || loadingRead} onClick={handleRead}>
            解读这次情绪
          </PrimaryAction>
        </ResultSection>
      ) : null}

      {loadingRead ? <LoadingDots label="AI 正在看你把情绪放进了哪里..." /> : null}
      {error ? <p className="feedback error">{error}</p> : null}

      {interpretation ? (
        <ResultSection
          title="这次情绪是怎么落在画里的"
          description="先读完整体回看，再决定要不要重画一版，比较同一题目在不同状态下的落点。"
        >
          <div className="step-badge">Step 4</div>
          <div className="result-summary">
            <span>建议先整段读完，再回头看你的笔触和留白。</span>
            <span>如果想继续练，可以保留同一题目再画第二张比较。</span>
          </div>
          <ResultCards items={[{ label: 'Interpretation', value: interpretation }]} />
        </ResultSection>
      ) : null}
    </div>
  );
}
