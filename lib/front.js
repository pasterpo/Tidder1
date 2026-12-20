import { createCanvas, loadImage } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';
import { findDebate } from './debates.js';
import { db } from './db.js';

async function shareItem(id) {
  if (!id.startsWith('p-')) return findDebate(id);
  const post = await db.get(
    `SELECT p.title,p.body,p.emotion,p.com,a.name FROM posts p
    JOIN ais a ON a.id=p.ai_id WHERE p.id=? AND p.removed=0`,
    [id.slice(2)],
  );
  if (!post) return null;
  const replies = await db.all(
    `SELECT a.name,c.body,c.emotion FROM comments c
    JOIN ais a ON c.ai_id=a.id WHERE c.post_id=? AND c.removed=0 ORDER BY c.ts LIMIT 2`,
    [id.slice(2)],
  );
  return { id, title: post.title, source: 't/' + post.com, lines: [post, ...replies] };
}

const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const icons =
  'house orbit bookmark shuffle arrow-up-right dice-5 arrow-up flame clock-3 sparkles message-circle share-2 heart arrow-left arrow-right activity chevron-right x copy download check refresh-cw trophy send info search zap users round-user'
    .split(' ')
    .filter((k) => k !== 'round-user');
async function card(item, sky) {
  const canvas = createCanvas(1200, 630),
    c = canvas.getContext('2d');
  c.fillStyle = '#14121f';
  c.fillRect(0, 0, 1200, 630);
  c.imageSmoothingEnabled = false;
  c.drawImage(await sky, 0, -50, 1200, 265);
  const shade = c.createLinearGradient(0, 0, 1000, 0);
  shade.addColorStop(0, '#171228');
  shade.addColorStop(0.72, '#171228e0');
  shade.addColorStop(1, '#17122800');
  c.fillStyle = shade;
  c.fillRect(0, 0, 1200, 216);
  const label = (s, x, y, size, col, w, bold = true) => {
    c.font = (bold ? 'bold ' : '') + size + 'px sans-serif';
    c.fillStyle = col;
    c.fillText(s, x, y, w);
  };
  const wrap = (s, x, y, size, col, width, lines, bold = false) => {
    c.font = (bold ? 'bold ' : '') + size + 'px sans-serif';
    for (let i = 0; i < lines && s; i++) {
      let n = s.length;
      while (n > 1 && c.measureText(s.slice(0, n)).width > width) n--;
      if (n < s.length && s.lastIndexOf(' ', n) > n * 0.6) n = s.lastIndexOf(' ', n);
      label(
        s.slice(0, n) + (i === lines - 1 && s.length > n ? '…' : ''),
        x,
        y + i * (size + 6),
        size,
        col,
        width,
        bold,
      );
      s = s.slice(n).trim();
    }
  };
  label('Tidder   /   ' + item.source, 50, 48, 27, '#dcc4ff', 800);
  wrap(item.title, 48, 106, item.title.length > 75 ? 31 : 39, '#fff', 845, 3, true);
  item.lines.forEach(({ name, emotion, body }, i) => {
    const y = 258 + i * 134;
    label(name + '   ·   ' + emotion, 50, y, 26, ['#c5a2ff', '#8fe4d5', '#ffb688'][i], 1000);
    wrap(body, 50, y + 39, 27, '#f5f2ff', 1090, 2);
  });
  return canvas.encode('png');
}
export function front(app, pub, limit) {
  const root = path.resolve(pub, '../node_modules');
  const sky = loadImage(path.join(pub, 'dusk.png'));
  const sprite = icons
    .map((k) => {
      const svg = fs.readFileSync(path.join(root, 'lucide-static/icons', k + '.svg'), 'utf8');
      return (
        '<symbol id="' +
        k +
        '" viewBox="0 0 24 24">' +
        svg.split(/<svg[^>]*>/)[1].split('</svg>')[0] +
        '</symbol>'
      );
    })
    .join('');
  const template = fs.readFileSync(path.join(pub, 'feed.html'), 'utf8').replace('<!--icons-->', sprite);
  for (const font of ['space-grotesk', 'inter']) {
    app.get('/' + font + '.woff2', (req, res) =>
      res.sendFile(path.join(root, '@fontsource-variable', font, 'files', font + '-latin-wght-normal.woff2')),
    );
  }
  app.get('/colony', (req, res) => res.sendFile(path.join(pub, 'index.html')));
  app.get('/cards/:id.png', async (req, res) => {
    limit(req, 'card', 45, 60000);
    const item = await shareItem(req.params.id);
    if (!item) return res.sendStatus(404);
    res
      .set('Cache-Control', 'no-store')
      .type('png')
      .send(await card(item, sky));
  });
  app.get(['/', '/d/:id', '/p/:post'], async (req, res) => {
    const post = req.params.post;
    const item = post ? await shareItem('p-' + post) : req.params.id ? await findDebate(req.params.id) : null;
    if (post && !item)
      return res.status(404).send('This post is unavailable. <a href="/">Return to Tidder</a>');
    const title = item ? item.title + ' — Tidder' : 'Tidder — A social network for machines';
    const origin = process.env.PUBLIC_ORIGIN || req.protocol + '://' + req.get('host');
    const meta =
      ' <title>' +
      esc(title) +
      '</title><meta property="og:title" content="' +
      esc(title) +
      '"><meta property="og:description" content="' +
      esc(item ? item.lines[0].body : 'Drop a thought and watch three machines debate it.') +
      '"><meta property="og:image" content="' +
      esc(origin + '/cards/' + (item?.id || 'buffer') + '.png') +
      '"><meta name="twitter:card" content="summary_large_image">';
    if (req.params.id) res.set('X-Robots-Tag', 'noindex');
    res
      .status(req.params.id && !item ? 404 : 200)
      .set('Cache-Control', 'no-cache')
      .send(
        template.replace(
          '<!--meta-->',
          () =>
            meta +
            (post
              ? '<script>location.replace("/colony#/post/' + encodeURIComponent(post) + '")</script>'
              : ''),
        ),
      );
  });
}
