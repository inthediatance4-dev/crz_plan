const fs = require('node:fs');
const path = require('node:path');

const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
const distDir = path.dirname(indexPath);
let html = fs.readFileSync(indexPath, 'utf8');
const inlineScripts = [];

function readDistAsset(assetPath) {
  const normalized = assetPath.replace(/^\.\//, '').replace(/^\//, '');
  const fullPath = path.join(distDir, normalized);
  return fs.readFileSync(fullPath, 'utf8');
}

function escapeInlineScript(source) {
  return source.replace(/<\/script/gi, '<\\/script');
}

html = html.replace(
  /<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g,
  (_match, href) => `<style>\n${readDistAsset(href)}\n</style>`
);

html = html.replace(
  /<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g,
  (_match, src) => {
    inlineScripts.push(`<script>\n${escapeInlineScript(readDistAsset(src))}\n</script>`);
    return '';
  }
);

html = html.replace(
  /<script defer[^>]*src="([^"]+)"[^>]*><\/script>/g,
  (_match, src) => {
    inlineScripts.push(`<script>\n${escapeInlineScript(readDistAsset(src))}\n</script>`);
    return '';
  }
);

if (inlineScripts.length) {
  html = html.replace('</body>', `${inlineScripts.join('\n')}\n  </body>`);
}

fs.writeFileSync(indexPath, html, 'utf8');
console.log('Inlined dist/index.html assets for file:// friendly loading.');
