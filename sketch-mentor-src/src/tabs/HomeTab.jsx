import { useMemo, useState } from 'react';

const modes = [
  {
    id: 'studio',
    name: '工作室细读',
    label: '稳、准、具体',
    summary: '先看结构与画面秩序，再给出下一步修改建议。',
    verdict: '画面最好的地方，是左下方那块安静的暗部。它把视线压住了，也让亮部有了可信的重量。',
    advice: '下一步不要急着加细节，先把背景边缘再收一次，让主体和空气分开。',
    accent: 'coral'
  },
  {
    id: 'sharp',
    name: '锋利点评',
    label: '诚实但不伤人',
    summary: '少一点客套，多一点判断。指出真正拖住作品的地方。',
    verdict: '这张画不是不完整，而是太平均。每个区域都想说话，结果主角反而退后了。',
    advice: '删掉一处你舍不得删的亮色，让画面有一次明确的沉默。',
    accent: 'rose'
  },
  {
    id: 'poetic',
    name: '诗性陪画',
    label: '保留直觉',
    summary: '从气质、节奏和隐含情绪出发，陪你把方向说清楚。',
    verdict: '它像一间刚熄灯的房间，光还在墙上停了一会儿。你的颜色已经有了记忆感。',
    advice: '保留这种迟疑，把最亮的地方放慢，不要让它太快解释自己。',
    accent: 'violet'
  }
];

const features = [
  {
    id: 'critique',
    num: 'I',
    title: '作品细读',
    desc: '上传一张画，得到关于构图、明暗、边缘、节奏与完成度的具体反馈。',
    tone: 'coral'
  },
  {
    id: 'mood',
    num: 'II',
    title: '今日创作题',
    desc: '给你一个可以开画的题目，不是口号，而是一种能进入画面的情境。',
    tone: 'sun'
  },
  {
    id: 'guide',
    num: 'III',
    title: '创作人格',
    desc: '看见你习惯如何组织画面、处理情绪，以及在哪些媒介里更容易发光。',
    tone: 'meadow'
  },
  {
    id: 'personality',
    num: 'IV',
    title: '多作倾向分析',
    desc: '用多张作品观察你的长期偏好：线条、色彩、题材、速度与判断方式。',
    tone: 'violet'
  }
];

const mediumTags = ['素描', '水彩', '油画', '速写', '丙烯', '插画', '数字绘画', '水墨', '拼贴'];

export default function HomeTab({ onOpenPage }) {
  const [modeId, setModeId] = useState('studio');
  const [medium, setMedium] = useState('水彩');
  const [prepared, setPrepared] = useState(false);

  const selectedMode = useMemo(() => modes.find((item) => item.id === modeId) ?? modes[0], [modeId]);

  function handlePrimaryClick() {
    setPrepared(true);
    onOpenPage?.('critique');
  }

  return (
    <div className="home-page atelier-home">
      <section className="hero atelier-hero">
        <div className="hero-left atelier-hero__copy">
          <div className="kicker atelier-kicker">
            <div className="kicker-dots">
              <span className="kd coral" />
              <span className="kd sun" />
              <span className="kd meadow" />
              <span className="kd violet" />
            </div>
            <span className="kicker-text">给认真画画的人看的 AI</span>
          </div>

          <h1 className="hero-h1 atelier-hero__title">
            读你的画，
            <br />
            说<span>真话</span>。
          </h1>

          <p className="hero-sub atelier-hero__sub">
            Atelier AI 不替你画，也不随便夸你。它看构图、光、边缘和气质，然后把作品下一步该往哪里走，说得更清楚。
          </p>

          <div className="hero-btns atelier-hero__actions">
            <button className="btn-main atelier-primary" type="button" onClick={handlePrimaryClick}>
              先传一张试试
            </button>
            <button className="atelier-secondary" type="button" onClick={() => setModeId('sharp')}>
              看看它会怎么说
            </button>
          </div>

          <p className="atelier-helper">
            {prepared ? '已为你切到作品细读页。' : '不需要整理作品集，一张半成品也可以开始。'}
          </p>
        </div>

        <div className="hero-right atelier-preview" aria-label="作品细读预览">
          <div className="preview-artboard">
            <div className="preview-artwork">
              <span className="art-sun" />
              <span className="art-shadow" />
              <span className="art-line one" />
              <span className="art-line two" />
              <span className="art-label label-a">视线重心</span>
              <span className="art-label label-b">边缘过硬</span>
            </div>
            <div className="preview-meta">
              <span>当前媒介</span>
              <strong>{medium}</strong>
            </div>
          </div>

          <article className={`preview-note ${selectedMode.accent}`}>
            <div className="preview-note__head">
              <span>{selectedMode.name}</span>
              <strong>{selectedMode.label}</strong>
            </div>
            <p>{selectedMode.verdict}</p>
            <div className="preview-next">
              <span>下一步</span>
              <p>{selectedMode.advice}</p>
            </div>
          </article>
        </div>
      </section>

      <section className="critique-switch" aria-label="点评模式选择">
        <div className="section-intro">
          <span>点评模式</span>
          <h2>你可以选择被怎样地指出问题。</h2>
        </div>
        <div className="mode-grid">
          {modes.map((mode) => (
            <button
              key={mode.id}
              type="button"
              className={`mode-card ${mode.accent}${mode.id === modeId ? ' on' : ''}`}
              onClick={() => setModeId(mode.id)}
            >
              <span>{mode.name}</span>
              <strong>{mode.label}</strong>
              <p>{mode.summary}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="feat-row atelier-features" aria-label="核心功能">
        {features.map((feature) => (
          <article
            key={feature.id}
            className={`feat atelier-feature ${feature.tone}`}
            onClick={() => onOpenPage?.(feature.id)}
          >
            <p className="feat-num">{feature.num}</p>
            <div className="feat-brush" />
            <h3 className="feat-title">{feature.title}</h3>
            <p className="feat-desc">{feature.desc}</p>
          </article>
        ))}
      </section>

      <section className="critique-example" aria-label="示例点评">
        <div className="example-copy">
          <span>示例反馈</span>
          <h2>不是打分，是把作品里真正发生的事说出来。</h2>
          <p>
            它会保留你的直觉，同时指出哪里还没有立住。好的反馈不替你决定风格，只帮你看清眼前这张画。
          </p>
        </div>
        <div className="example-card">
          <p className="quote-mark">“</p>
          <p>
            这张画的气氛已经有了，但右侧的亮面太急，像提前泄露了答案。把它压回半个明度，画面会更安静，也更有后劲。
          </p>
          <div className="example-points">
            <span>保留：左下暗部的重量</span>
            <span>调整：右侧亮面</span>
            <span>下一笔：先收边缘</span>
          </div>
        </div>
      </section>

      <section className="medium-panel" aria-label="媒介与类别">
        <div className="section-intro">
          <span>媒介识别</span>
          <h2>不同媒介，用不同的眼光看。</h2>
        </div>
        <div className="medium-tags">
          {mediumTags.map((item) => (
            <button
              key={item}
              type="button"
              className={item === medium ? 'on' : ''}
              onClick={() => setMedium(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </section>

      <footer className="foot-bar atelier-footer">
        <p className="foot-txt">Atelier AI 读画、陪画、也提醒你别急着把一切画满。</p>
        <button className="footer-cta" type="button" onClick={() => onOpenPage?.('critique')}>
          开始细读
        </button>
      </footer>
    </div>
  );
}
