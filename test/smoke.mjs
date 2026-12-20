// Röktest: öppnar planeraren och 3D-läget och misslyckas om sidan kastar fel.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
mkdirSync('shots', { recursive: true });
const srv = spawn('python3', ['-m', 'http.server', '8123', '-d', 'public'], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 1500));
const B = 'http://localhost:8123';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
async function page(name, url, setup, wait = 8000) {
  const ctx = await browser.newContext({ viewport: { width: 400, height: 800 } });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => errors.push(`${name}: ${e.message}`));
  if (setup) await pg.addInitScript(setup);
  await pg.goto(B + url);
  await pg.waitForTimeout(wait);
  await pg.screenshot({ path: `shots/${name}.png` });
  return { pg, ctx };
}
const route = JSON.stringify({ id: 1, name: 'Test', pts: [[59.020,16.880],[59.030,16.905],[59.040,16.930],[59.048,16.960]], park: null, nights: [] });
const init = `localStorage.setItem('paddla.cur', ${JSON.stringify(route)}); localStorage.setItem('paddla.cfg', JSON.stringify({speed:5.5,cur:0,hours:5,start:9,date:'2027-07-12',craft:'sup'}));`;
// Planeraren
{ const { pg, ctx } = await page('planerare', '/index.html#demo');
  const km = await pg.textContent('#sum'); if (!/km/.test(km || '')) errors.push('planerare: ingen sträcka i panelen');
  await pg.click('#tExp'); await pg.waitForTimeout(3000); await pg.screenshot({ path: 'shots/lan.png' });
  await ctx.close(); }
// 3D
{ const { pg, ctx } = await page('3d', '/spel.html', init, 25000);
  const ok = await pg.evaluate(() => !!document.querySelector('canvas'));
  if (!ok) errors.push('3d: ingen canvas');
  await pg.click('#bLand', { timeout: 60000 }).catch(e => errors.push('3d: kunde inte slå läger: ' + e.message.split('\n')[0]));
  await pg.waitForTimeout(6000); await pg.screenshot({ path: 'shots/lager.png' });
  await ctx.close(); }
await browser.close(); srv.kill();
if (errors.length) { console.error('FEL:\n' + errors.join('\n')); process.exit(1); }
console.log('Allt ok');
