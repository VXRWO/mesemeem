const fs = require('fs');
const path = require('path');
const root = path.dirname(__dirname);
const walk = dir => fs.readdirSync(dir, { withFileTypes: true })
  .filter(entry => !['.git', 'node_modules'].includes(entry.name))
  .flatMap(entry => entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]);
const decode = value => value.replace(/&amp;/g, '&').replace(/&#(x[\da-f]+|\d+);/gi,
  (_, code) => String.fromCodePoint(code[0].toLowerCase() === 'x' ? parseInt(code.slice(1), 16) : Number(code)));

function audit() {
  const files = walk(root).filter(file => file.endsWith('.html'));
  const errors = [];
  let links = 0, local = 0, external = 0;
  for (const file of files) {
    const html = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    const relative = path.relative(root, file).replaceAll('\\', '/');
    if (/<\s+a\b|<ahref\b|<\/\s+a\b|<\/?а(?=[\s>])/i.test(html)) errors.push({ file: relative, error: 'Malformed anchor tag' });
    for (const tag of html.matchAll(/<a\b[^>]*>/gi)) {
      const attr = tag[0].match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      if (!attr) continue; // Named anchors are valid without href.
      const href = decode(attr[1] ?? attr[2] ?? attr[3]);
      links++;
      const fail = error => errors.push({ file: relative, href, error });
      if (!href || href === '#') { fail('Placeholder link'); continue; }
      if (/\s/.test(href)) { fail('Whitespace in URL'); continue; }
      if (/^(?:https?:)?\/\//i.test(href)) { external++; continue; }
      if (/^(?:mailto|tel|javascript|data):/i.test(href)) continue;
      local++;
      try {
        const url = new URL(href, 'http://local/' + relative);
        const target = path.resolve(root, '.' + decodeURIComponent(url.pathname));
        if (!target.startsWith(root + path.sep) || !fs.existsSync(target) || !fs.statSync(target).isFile()) {
          fail('Missing destination file'); continue;
        }
        if (url.hash) {
          const ids = [...fs.readFileSync(target, 'utf8').matchAll(/\b(?:id|name)\s*=\s*["']([^"']+)["']/gi)].map(m => decode(m[1]));
          if (!ids.includes(decodeURIComponent(url.hash.slice(1)))) fail('Missing destination anchor');
        }
      } catch (error) { fail(error.message); }
    }
  }
  return { pages: files.length, links, local, external, errors };
}
if (require.main === module) {
  const result = audit();
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.errors.length ? 1 : 0;
}
module.exports = { audit };
