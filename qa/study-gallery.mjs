import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||process.env.HOME+'/.cache/ms-playwright/chromium-1237/chrome-linux64/chrome',args:['--no-sandbox']});
for(const theme of ['study','mixed','experience']){
 const page=await browser.newPage({viewport:{width:1080,height:theme==='mixed'?698:800}});
 await page.setContent('<style>body{margin:0;display:grid;grid-template-columns:repeat(3,1fr)}img{width:360px}</style>'+(theme==='experience'?['experience-history','experience-notes','experience-redo']:theme==='study'?['reading-translation','round-real','word-detail']:['mixed-context','mixed-detail','mixed-done']).map(t=>'<img src="data:image/png;base64,'+readFileSync('qa/screenshots/'+t+'.png','base64')+'">').join(''));
 await page.evaluate(async()=>{await Promise.all([...document.images].map(img=>img.decode()));await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))});
 await page.screenshot({path:'../specs/ui/v2.1/'+theme+'-screens.jpg',quality:90});
}
const translation=await browser.newPage({viewport:{width:720,height:1600}});
await translation.setContent('<style>body{margin:0}</style><img src="data:image/png;base64,'+readFileSync('qa/screenshots/translation211.png','base64')+'">');
await translation.evaluate(()=>document.images[0].decode());
await translation.screenshot({path:'../specs/ui/v2.1/translation.jpg',quality:92});
await browser.close();
