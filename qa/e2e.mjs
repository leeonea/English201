import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { chromium } from 'playwright';

await import('./bundle.mjs');
const root = path.resolve(fileURLToPath(new URL('../web/', import.meta.url)));
const port = Number(process.env.PORT || 4178);
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp' };
const server = createServer(async (req, res) => {
  try {
    const name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = path.resolve(root, '.' + (name === '/' ? '/index.html' : name));
    if (!file.startsWith(root + path.sep) && file !== path.join(root, 'index.html')) throw new Error('Invalid path');
    if (!(await stat(file)).isFile()) throw new Error('Not a file');
    res.writeHead(200, {'content-type': mime[path.extname(file)] || 'application/octet-stream', 'cache-control':'no-store'});
    res.end(await readFile(file));
  } catch {
    res.writeHead(404); res.end('Not found');
  }
});
await new Promise(resolve => server.listen(port, '127.0.0.1', resolve));

const errors = [];
const browser = await chromium.launch({ headless:true, executablePath: process.env.CHROMIUM || path.join(homedir(), '.cache/ms-playwright/chromium-1237/chrome-linux64/chrome'), args:['--no-sandbox'] });
const context = await browser.newContext({ viewport:{width:412,height:915}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
await context.addInitScript(() => {
  window.__bridge = { copies:[], files:[], speeches:[] };
  window.Android = {
    copy: text => window.__bridge.copies.push(String(text)),
    save: (name,text) => window.__bridge.files.push({name:String(name),text:String(text)}),
    pick: () => {},
    speak: text => window.__bridge.speeches.push(String(text))
  };
});
const page = await context.newPage();
page.setDefaultNavigationTimeout(30000);
page.on('pageerror', err => errors.push('pageerror: ' + err.stack));
page.on('console', msg => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
const cancelledImages = new Set();
page.on('requestfailed', req => {
  const reason=req.failure()?.errorText;
  if(req.resourceType()==='image'&&reason==='net::ERR_ABORTED'&&req.url().startsWith('http://127.0.0.1:'+port+'/'))cancelledImages.add(req.url());
  else errors.push('requestfailed: '+req.url()+' '+reason);
});
page.on('request', req => { if (!req.url().startsWith('http://127.0.0.1:')) errors.push('external request: ' + req.url()); });

const checks = [];
async function check(name, fn) {
  try { await fn(); checks.push({name,ok:true}); console.log('PASS', name); }
  catch (e) { checks.push({name,ok:false,error:e.message}); console.error('FAIL', name, e.message); }
}
async function clickLabel(label) {
  const el = page.getByRole('button', {name:new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'), 'i')}).first();
  await el.waitFor({state:'visible', timeout:5000});
  await el.click();
}

try {
  await page.route('**/*', route => route.request().url().startsWith(`http://127.0.0.1:${port}/`) ? route.continue() : route.abort());
  const response = await page.goto(`http://127.0.0.1:${port}/`, {waitUntil:'networkidle'});
  console.log('HTTP', response?.status(), 'URL', page.url(), 'body', (await page.locator('body').innerText().catch(() => '')).slice(0,400));
  await page.waitForSelector('.hero', {timeout:5000}).catch(async e => { console.error('HTML:', (await page.content()).slice(0,600)); console.error('Errors:', errors); throw e; });
  const shot = name => page.screenshot({path:new URL(`./screenshots/${name}.png`, import.meta.url).pathname, fullPage:false});
  await shot('home');
  console.log('Loaded', await page.title());
  if (process.argv.includes('--screenshots')) {
    await page.locator('.nav-item[data-tab="exam"]').click();
    await page.waitForSelector('.ex-page');
    await shot('exam-list');
    await page.locator('.ex-year-main[data-year="2026"]').click();
    await page.waitForSelector('.ex-section-list');
    await shot('exam-year');
    await page.locator('[data-action="open-section"][data-year="2026"]').filter({hasText:'阅读'}).first().click();
    await page.waitForSelector('.ex-section-page');
    await shot('exam-practice');
    await page.locator('.nav-item[data-tab="words"]').click();
    await page.waitForSelector('.vocab-page');
    await shot('words');
    await page.locator('.nav-item[data-tab="grammar"]').click();
    await page.waitForSelector('.grammar-app');
    await shot('grammar');
    await page.locator('.nav-item[data-tab="me"]').click();
    await page.waitForSelector('#backup-export');
    await shot('me');
  }
  for(const name of ["daily","storage","history","selection","rounds","reading","revision","coverage","recovery","mixed","course","wordcheck","relearn","studio","mistakes","reader2","lex2","continue","prefs2","autosave","resilience","calendar21","book21","continuity","reader21","layout21","vocabulary212","mock213","keyboard213","background","transfer"]) if(process.argv.includes("--"+name)){
    await page.evaluate(()=>{go('home');localStorage.clear()});await page.reload({waitUntil:"networkidle"});
    await (await import("./"+name+".mjs")).default(page,shot);console.log("通过",name);
    await page.evaluate(()=>{go('home');localStorage.clear()});await page.reload({waitUntil:"networkidle"});
  }
  if(process.argv.includes("--content")) await (await import("./content.mjs")).default(page,shot);
  if(process.argv.includes("--themes")) await (await import("./themes.mjs")).default(page,shot);
  if(process.argv.includes("--flows")) await (await import("./flows.mjs")).default(page,shot);
  await page.waitForLoadState('networkidle');
  for(const url of cancelledImages){
    await page.evaluate(async src=>{const img=new Image();img.src=src;await img.decode()},url);
    console.log('通过 切页取消加载后重新解码',new URL(url).pathname);
  }
  const record = {checks, errors};
  await (await import('node:fs/promises')).writeFile(new URL('./test.log', import.meta.url), JSON.stringify(record,null,2)+'\n');
  if (errors.length) throw new Error(errors.join('\n'));
} catch(error) {
  console.error('失败时的页面',await page.locator('body').innerText({timeout:1500}).then(t=>t.slice(0,350)).catch(()=>''),errors);
  throw error;
} finally {
  await browser.close();
  server.close();
}
