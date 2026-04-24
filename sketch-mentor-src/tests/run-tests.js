import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildChatPayload, imageBlock, textBlock } from '../src/api/bailian.js';
import { safeParseJson } from '../src/utils/safeJson.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

function runTest(name, testFn) {
  try {
    testFn();
    console.log(`PASS ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}`);
    console.error(error);
    process.exitCode = 1;
  }
}

runTest('buildChatPayload creates system and user messages for Bailian chat completions', () => {
  const payload = buildChatPayload({
    system: '你是一位绘画老师。',
    userContent: [textBlock('点评这张作品。'), imageBlock('abc123', 'image/png')],
    maxTokens: 900,
    model: 'qwen-plus'
  });

  assert.equal(payload.model, 'qwen-plus');
  assert.equal(payload.max_tokens, 900);
  assert.deepEqual(payload.messages[0], {
    role: 'system',
    content: '你是一位绘画老师。'
  });
  assert.equal(payload.messages[1].role, 'user');
  assert.equal(payload.messages[1].content[0].type, 'text');
  assert.equal(payload.messages[1].content[1].image_url.url, 'data:image/png;base64,abc123');
});

runTest('safeParseJson extracts fenced json and merges defaults', () => {
  const fallback = {
    composition: '默认构图',
    overall: '默认总结'
  };

  const parsed = safeParseJson(
    '```json\n{"composition":"构图稳住了","overall":"整体气质已经出来"}\n```',
    fallback
  );

  assert.equal(parsed.composition, '构图稳住了');
  assert.equal(parsed.overall, '整体气质已经出来');
});

runTest('safeParseJson preserves fallback and raw text on invalid model output', () => {
  const fallback = {
    start: '先从大形开始。',
    structure: '先找主体结构。'
  };

  const parsed = safeParseJson('这次我先不按 JSON 来说了：先看整体节奏。', fallback);

  assert.equal(parsed.start, '先从大形开始。');
  assert.equal(parsed.structure, '先找主体结构。');
  assert.match(parsed._raw, /整体节奏/);
});

runTest('App uses atelier web shell structure with site nav and tabs', () => {
  const source = fs.readFileSync(path.join(projectRoot, 'src', 'App.jsx'), 'utf8');

  assert.match(source, /className="site-nav"/);
  assert.match(source, /className="tabs"/);
  assert.match(source, /setPage/);
  assert.match(source, /HomeTab/);
  assert.match(source, /开始创作/);
  assert.doesNotMatch(source, /棣栭〉|寮€濮嬪垱浣/);
});

runTest('HomeTab exists and includes hero and feature rows', () => {
  const source = fs.readFileSync(path.join(projectRoot, 'src', 'tabs', 'HomeTab.jsx'), 'utf8');

  assert.match(source, /className="hero atelier-hero"/);
  assert.match(source, /className="feat-row atelier-features"/);
  assert.match(source, /features/);
  assert.match(source, /读你的画/);
  assert.match(source, /点评模式/);
  assert.match(source, /示例反馈/);
  assert.match(source, /媒介识别/);
  assert.doesNotMatch(source, /AI 真正看懂你的作品/);
});

runTest('HomeTab removes showcase and personality secondary CTA buttons', () => {
  const source = fs.readFileSync(path.join(projectRoot, 'src', 'tabs', 'HomeTab.jsx'), 'utf8');

  assert.doesNotMatch(source, /打开 Vibe 展示页/);
  assert.doesNotMatch(source, /Vibe 展示页/);
  assert.doesNotMatch(source, /做人格测试/);
});

runTest('UploadZone includes a mobile metadata wrapper for the native-like upload prompt', () => {
  const source = fs.readFileSync(
    path.join(projectRoot, 'src', 'components', 'UploadZone.jsx'),
    'utf8'
  );

  assert.match(source, /upload-zone__meta/);
});

runTest('PrimaryAction and ResultSection shared mobile components exist', () => {
  assert.equal(
    fs.existsSync(path.join(projectRoot, 'src', 'components', 'PrimaryAction.jsx')),
    true
  );
  assert.equal(
    fs.existsSync(path.join(projectRoot, 'src', 'components', 'ResultSection.jsx')),
    true
  );
});

runTest('styles include native-like shared action and result section markers', () => {
  const source = fs.readFileSync(path.join(projectRoot, 'src', 'styles.css'), 'utf8');

  assert.match(source, /\.upload-zone__meta\s*\{/);
  assert.match(source, /\.primary-action\s*\{/);
  assert.match(source, /\.result-section\s*\{/);
});

runTest('Critique and Guide screens use ResultSection and PrimaryAction', () => {
  const critiqueSource = fs.readFileSync(path.join(projectRoot, 'src', 'tabs', 'CritiqueTab.jsx'), 'utf8');
  const guideSource = fs.readFileSync(path.join(projectRoot, 'src', 'tabs', 'GuideTab.jsx'), 'utf8');

  assert.match(critiqueSource, /PrimaryAction/);
  assert.match(critiqueSource, /ResultSection/);
  assert.match(guideSource, /PrimaryAction/);
  assert.match(guideSource, /ResultSection/);
});

runTest('Critique and Guide screens read like step-by-step mobile flows', () => {
  const critiqueSource = fs.readFileSync(path.join(projectRoot, 'src', 'tabs', 'CritiqueTab.jsx'), 'utf8');
  const guideSource = fs.readFileSync(path.join(projectRoot, 'src', 'tabs', 'GuideTab.jsx'), 'utf8');

  assert.match(critiqueSource, /step-badge/);
  assert.match(critiqueSource, /result-summary/);
  assert.match(guideSource, /step-badge/);
  assert.match(guideSource, /result-summary/);
});

runTest('Mood and Personality screens use shared mobile action and section components', () => {
  const moodSource = fs.readFileSync(path.join(projectRoot, 'src', 'tabs', 'MoodTab.jsx'), 'utf8');
  const personalitySource = fs.readFileSync(
    path.join(projectRoot, 'src', 'tabs', 'PersonalityTab.jsx'),
    'utf8'
  );

  assert.match(moodSource, /PrimaryAction/);
  assert.match(moodSource, /ResultSection/);
  assert.match(personalitySource, /PrimaryAction/);
  assert.match(personalitySource, /ResultSection/);
});

runTest('Mood and Personality screens are structured as segmented mobile flows', () => {
  const moodSource = fs.readFileSync(path.join(projectRoot, 'src', 'tabs', 'MoodTab.jsx'), 'utf8');
  const personalitySource = fs.readFileSync(
    path.join(projectRoot, 'src', 'tabs', 'PersonalityTab.jsx'),
    'utf8'
  );

  assert.match(moodSource, /mobile-flow/);
  assert.match(moodSource, /step-badge/);
  assert.match(moodSource, /result-summary/);
  assert.match(personalitySource, /mobile-flow/);
  assert.match(personalitySource, /step-badge/);
  assert.match(personalitySource, /result-summary/);
});

runTest('MoodTab integrates an inline drawing pad flow', () => {
  const source = fs.readFileSync(path.join(projectRoot, 'src', 'tabs', 'MoodTab.jsx'), 'utf8');
  const drawingPadSource = fs.readFileSync(
    path.join(projectRoot, 'src', 'components', 'DrawingPad.jsx'),
    'utf8'
  );

  assert.match(source, /DrawingPad/);
  assert.match(source, /handleUseDrawing/);
  assert.match(source, /currentArtwork/);
  assert.match(drawingPadSource, /使用当前画板/);
});

runTest('Personality results expose mobile-friendly painter match and medium talent blocks', () => {
  const source = fs.readFileSync(path.join(projectRoot, 'src', 'tabs', 'PersonalityTab.jsx'), 'utf8');

  assert.match(source, /painter_match/);
  assert.match(source, /medium_talent/);
  assert.match(source, /personality-spotlight/);
  assert.match(source, /personality-medium/);
});

runTest('styles include atelier web shell markers', () => {
  const source = fs.readFileSync(path.join(projectRoot, 'src', 'styles.css'), 'utf8');

  assert.match(source, /\.site-nav\s*\{/);
  assert.match(source, /\.tabs\s*\{/);
  assert.match(source, /\.hero\s*\{/);
  assert.match(source, /\.feat-row\s*\{/);
  assert.match(source, /\.foot-bar\s*\{/);
});

runTest('styles include drawing pad markers', () => {
  const source = fs.readFileSync(path.join(projectRoot, 'src', 'styles.css'), 'utf8');

  assert.match(source, /\.drawing-pad\s*\{/);
  assert.match(source, /\.drawing-pad__toolbar\s*\{/);
  assert.match(source, /\.drawing-pad__canvas\s*\{/);
});

if (process.exitCode) {
  process.exit(process.exitCode);
}
