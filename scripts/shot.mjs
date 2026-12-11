// Uso: node scripts/shot.mjs <saida.png> [appId[:paramsJSON] ...] [--theme=light] [--size=1440x900] [--wait=1500] [--eval="js"]
// Abre o LucasOS no servidor de dev (http://127.0.0.1:5173), pula boot/bloqueio,
// abre os apps pedidos, tira um print e lista erros do console.
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const out = args.shift() || 'shot.png';
const opt = (k, d) => (args.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d;
const apps = args.filter((a) => !a.startsWith('--'));
const [W, H] = opt('size', '1440x900').split('x').map(Number);
const url = opt('url', 'http://127.0.0.1:5173/');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

await page.addInitScript((theme) => {
  sessionStorage.setItem('lucasos:booted', '1');
  localStorage.setItem('lucasos:settings', JSON.stringify({ wallpaper: 'aurora', theme, accent: '#0a84ff' }));
}, opt('theme', 'dark'));
await page.goto(url);
await page.waitForTimeout(600);
await page.keyboard.press('a'); // desbloqueia
await page.waitForFunction(() => !!window.__lucasos, null, { timeout: 8000 });
await page.waitForTimeout(1200);
for (const spec of apps) {
  const [id, json] = spec.split(/:(.*)/s);
  await page.evaluate(([id, p]) => window.__lucasos.openApp(id, p ? JSON.parse(p) : undefined), [id, json]);
  await page.waitForTimeout(500);
}
const ev = opt('eval', '');
if (ev) await page.evaluate(ev);
await page.waitForTimeout(Number(opt('wait', '1500')));
await page.screenshot({ path: out });
console.log(JSON.stringify({ screenshot: out, errors }, null, 2));
await browser.close();
