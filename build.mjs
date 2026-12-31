import { build } from 'esbuild';
import fs from 'node:fs';

const read = (f) => fs.readFileSync(f, 'utf8');
const bundle = async (file) =>
  (
    await build({
      entryPoints: [file],
      bundle: true,
      platform: 'browser',
      format: 'iife',
      minify: true,
      target: 'es2021',
      write: false,
      legalComments: 'inline',
      charset: 'utf8',
    })
  ).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const [app, worker] = await Promise.all(['src/app.js', 'src/worker.js'].map(bundle));
const licenses = fs
  .readdirSync('licenses')
  .sort()
  .map((f) => f + '\n\n' + read('licenses/' + f))
  .join('\n\n———\n\n');
const parts = {
  app,
  worker,
  css: read('src/style.css'),
  hanzi: read('assets/hanzi.json'),
  welcome: read('assets/welcome.json'),
  logo: Buffer.from(read('src/logo.svg')).toString('base64'),
  licenses: licenses.replaceAll('&', '&amp;').replaceAll('<', '&lt;'),
};
const missing = new Set(Object.keys(parts));
const html = read('src/page.html').replace(/\{\{(\w+)\}\}/g, (_, k) => {
  if (!(k in parts)) throw Error('Unknown template part ' + k);
  missing.delete(k);
  return parts[k];
});
if (missing.size) throw Error('Missing template parts ' + [...missing].join(', '));
fs.writeFileSync('index.html', html);
console.log('Built index.html • ' + Math.ceil(Buffer.byteLength(html) / 1024) + ' KB');
