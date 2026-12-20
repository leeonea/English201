import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import mock213 from './mock213.mjs';
import keyboard213 from './keyboard213.mjs';
import reader from './reader21.mjs';
import coverage from './coverage.mjs';
import vocabulary212 from './vocabulary212.mjs';
import continuity from './continuity.mjs';
const unpack=mkdtempSync(path.join(tmpdir(),'en213-apk-'));
const root=path.join(unpack,'assets','web');
execFileSync('unzip',['-q','result/English201.apk','assets/web/*','-d',unpack]);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||process.env.HOME+'/.cache/ms-playwright/chromium-1237/chrome-linux64/chrome',args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 const origin='https://appassets.androidplatform.net/assets/web/';
 await page.route('**/*',async route=>{
   const url=route.request().url();assert(url.startsWith(origin));
   const name=url.slice(origin.length);
   await route.fulfill({path:path.join(root,name)});
 });
 await page.addInitScript(()=>{window.spoken=[];window.__bridge={speeches:window.spoken};window.Android={speakWithId:(s,id)=>spoken.push(s)};});
 await page.goto(origin+'index.html',{waitUntil:'networkidle'});await page.waitForSelector('.hero');
 await page.evaluate(()=>go('me'));
 assert.match(await page.innerText('body'),/研读英语 · 2\.1\.3/);
 const anchor=page.locator('[data-progress=backups]');
 await anchor.evaluate(e=>e.scrollIntoView({block:'center'}));
 const top=(await anchor.boundingBox()).y;await anchor.click();await page.waitForSelector('.backup-list');
 await page.evaluate(()=>backApp());
 assert(Math.abs((await anchor.boundingBox()).y-top)<2);
 console.log('通过 正式包我的页面版本和管理备份返回位置');
 const expected=JSON.parse(readFileSync('web/pairs.js','utf8').replace(/^[^=]*=/,'').trim().replace(/;$/,''));
 const spoken=await page.evaluate(()=>{
   const records={};
   for(const p of PAPERS){
     go('exam',{year:p.year,section:6});
     records[p.year]=[...document.querySelectorAll('.ex-passage-text u.ex-segment')].map(u=>{
       const row=u.closest('.ex-sentence');u.click();row.querySelector('[data-action=listen]').click();
       return window.spoken.at(-1);
     });
   }
   return records;
 });
 assert.equal(Object.keys(spoken).length,17);
 for(const [year,lines] of Object.entries(spoken)){
   assert.equal(lines.length,5);
   assert.deepEqual(lines,Object.keys(expected[year+'-6']).filter(en=>en.includes('⟦')).map(en=>en.replace(/⟦\s*\(\d+\)\s*|⟧/g,'').replace(/\s+/g,' ').trim()));
 }
 console.log('通过 正式包 85 个待译句的画线内容和内置语音调用参数逐项匹配');
 for(const test of [coverage,reader,continuity,vocabulary212,mock213,keyboard213]){
   await page.evaluate(()=>{go('home');localStorage.clear()});
   await page.reload({waitUntil:'networkidle'});
   await test(page,async()=>{});
 }
 await page.evaluate(()=>{go('home');localStorage.clear()});
 await page.reload({waitUntil:'networkidle'});
 const displays=await page.evaluate(()=>{
   go('words',{library:true});
   const results=[];
   for (const filter of ['outline','extended']){
     const missing=[], words=new Set();
     let pages=0;
     document.querySelector('[data-vocab-action=library-filter][data-filter='+filter+']').click();
     do{
       pages++;
       for(const row of document.querySelectorAll('.vocab-row-main')){
         const label=row.querySelector('.vocab-pos');
         const word=row.dataset.word;
         if(!label?.textContent?.trim()||label.getClientRects().length===0)missing.push(word);
         words.add(word);
       }
       const next=document.querySelector('[data-vocab-action=library-page][data-step="1"]');
       if(next.disabled)break;
       next.click();
     }while(pages<200);
     results.push({filter,words:words.size,pages,missing});
   }
   return results;
 });
 console.log('正式包逐页核对词性显示',JSON.stringify(displays));
 assert.deepEqual(displays,[{filter:'outline',words:5528,pages:185,missing:[]},{filter:'extended',words:2667,pages:89,missing:[]}]);
 assert.deepEqual(errors,[]);
 console.log('通过 正式包页面未产生未捕获的脚本错误');
}finally{await browser.close();rmSync(unpack,{recursive:true,force:true})}
