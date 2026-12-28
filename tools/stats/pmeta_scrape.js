// ดึงหน้า metagame ของ Palify (palify.org/meta): ความนิยม/วินเรต/แนวโน้ม, ตารางแพ้ทาง, archetype board, การ์ดที่เล่นบ่อย → pmeta_new.json
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ proxy: { server: process.env.HTTPS_PROXY } });
  const p = await b.newPage({ viewport: { width: 1600, height: 1200 } });
  const go = async u => { await p.goto('https://palify.org' + u, { waitUntil: 'domcontentloaded', timeout: 60000 }); await p.waitForTimeout(3000); };
  const field = () => p.evaluate(() => [...document.querySelectorAll('#field a[href*="/meta/archetypes/"], main a[href*="/meta/archetypes/"]')].filter((a, i, A) => A.indexOf(a) === i && a.querySelector('.font-semibold')).map(a => {
    const t = (a.textContent || '').replace(/\s+/g, ' '), pop = a.querySelector('[title*="% of"]'), nm = a.querySelector('.font-semibold');
    const after = pop ? [...a.children].slice([...a.children].findIndex(c => c.contains(pop)) + 1).map(c => (c.textContent || '').trim()) : [];
    const wr = (after.join(' ').match(/([\d.]+)%/) || [])[1];
    return { slug: a.getAttribute('href').split('/').pop().split('?')[0], name: nm.textContent.trim(), sub: ((nm.parentElement.nextElementSibling || {}).textContent || '').trim(),
      pop: pop ? parseFloat(pop.getAttribute('title')) : null, wr: wr ? +wr : null, trend: (t.match(/rising|cooling|steady/) || [''])[0], top: /top-ladder pick/i.test(t) ? 1 : 0,
      codes: [...a.querySelectorAll('img')].map(i => (i.getAttribute('src').match(/cards\/([A-Z0-9]+-\d{3})/) || [])[1]).filter(Boolean) };
  }).filter((r, i, A) => r.pop != null && A.findIndex(x => x.slug === r.slug) === i));
  const out = { field: {}, mx: {}, board: [], cards: [] };
  for (const [k, u] of [['14d', '/meta'], ['7d', '/meta?w=7d'], ['30d', '/meta?w=30d'], ['ev', '/meta?lens=events']]) {
    try { await go(u); out.field[k] = await field(); } catch (e) { console.log('fail', u, e.message.slice(0, 80)); }
    if (k !== '14d') continue;
    const t = await p.locator('main').innerText();
    out.games = +((t.match(/GAMES COUNTED\s+([\d,]+)/i) || [])[1] || '0').replace(/,/g, ''); out.season = (t.match(/Season \d+[^\n]*/) || [''])[0];
    out.turns = (t.match(/AVERAGE LENGTH\s+([\d.]+)/i) || [])[1] || ''; out.first = (t.match(/GOING FIRST WINS\s+(\d+)%/i) || [])[1] || '';
    out.board = await p.evaluate(() => { const T = document.querySelector('main table'); return T ? [...T.rows].slice(1).map(r => [...r.cells].map(c => (c.innerText || '').replace(/\s+/g, ' ').trim())) : []; });
    out.cards = [...t.matchAll(/#(\d+)\n+([^\n]+)\n+([\d,]+)\n+plays\n+(\d+)% of decks\n+in ([\d,]+) games/g)].map(m => ({ name: m[2], plays: +m[3].replace(/,/g, ''), pct: +m[4], games: +m[5].replace(/,/g, '') }));
    const cc = await p.evaluate(() => [...document.querySelectorAll('main a[href*="/card/"]')].map(a => [(a.getAttribute('href').match(/card\/([a-z]+\d+-\d{3})/) || [])[1], a.innerText || '']));
    out.cards.forEach(c => { const h = cc.find(x => x[0] && x[1].indexOf(c.name) >= 0 && x[1].indexOf(c.plays.toLocaleString('en-US')) >= 0); c.code = h ? h[0].toUpperCase() : ''; });
  }
  await go('/meta/matchups');
  const read = async () => { const t = await p.locator('main').innerText(); return [...t.matchAll(/\n([^\n%]+?)(\(mirror\))?\n+(\d+)%\n+(\d+)g(?=\n)/g)].map(m => [m[1].trim(), +m[3], +m[4]]); };
  const names = out.board.map(r => r[0].replace(/ \d+g$/, ''));
  for (const n of names) {
    try { const el = p.locator('main').locator('button, a, label').filter({ hasText: new RegExp('^\\s*' + n + '\\s*$') }).first();
      await el.click({ timeout: 8000 }); await p.waitForFunction(x => document.querySelector('main').innerText.indexOf(x + ' against the field') >= 0, n, { timeout: 8000 }); out.mx[n] = await read();
    } catch (e) { console.log('mx fail', n, e.message.slice(0, 90)); }
  }
  fs.writeFileSync('pmeta_new.json', JSON.stringify(out));
  console.log('pmeta games', out.games, 'field', Object.keys(out.field).map(k => k + ':' + out.field[k].length).join(' '), 'mx', Object.keys(out.mx).length, 'board', out.board.length, 'cards', out.cards.length);
  await b.close();
})().catch(e => { console.log('ERR', e.message.slice(0, 200)); process.exit(1); });
