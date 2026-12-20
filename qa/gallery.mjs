import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||process.env.HOME+'/.cache/ms-playwright/chromium-1237/chrome-linux64/chrome',args:['--no-sandbox']});
for(const theme of ['light','dark']){
 const page=await browser.newPage({viewport:{width:1080,height:1600}});
 await page.setContent('<style>body{margin:0;display:grid;grid-template-columns:repeat(3,1fr)}img{width:360px}</style>'+['home','exam','words','grammar','reading','me'].map(t=>'<img src="data:image/png;base64,'+readFileSync('qa/screenshots/'+theme+'-'+t+'.png','base64')+'">').join(''));
 await page.evaluate(async()=>{await Promise.all([...document.images].map(img=>img.decode()));await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))});
 await page.screenshot({path:'../specs/ui/v2.1/'+theme+'-screens.jpg',quality:90});
}
await browser.close();
