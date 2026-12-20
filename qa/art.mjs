import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||process.env.HOME+'/.cache/ms-playwright/chromium-1237/chrome-linux64/chrome',args:['--no-sandbox']});
const page=await browser.newPage();
for(const [name,width,out] of [['day',1320,'web/art/day.webp'],['night',1320,'web/art/night.webp'],['quill-night',288,'web/art/quill-night.webp'],['../icon-options-28-36',128,'web/art/icon.png'],['../icon-options-28-36',360,'android/src/main/res/drawable/peak.png']]){
 await page.goto(new URL('../../specs/ui/source/'+name+'.png',import.meta.url).href);
 const b64=await page.evaluate(async({width,out})=>{
  const img=document.querySelector('img');await img.decode();
  const c=document.createElement('canvas');c.width=width;c.height=Math.round(width*img.naturalHeight/img.naturalWidth);
  const g=c.getContext('2d');g.imageSmoothingQuality='high';if(out.endsWith('.png')){
    g.scale(width/360,width/360);
    g.fillStyle='#7ac645';g.fillRect(0,0,360,360);
    g.beginPath();g.roundRect(0,0,360,360,80);g.clip();
    g.drawImage(img,838,847,387,352,0,0,360,360);
  }else g.drawImage(img,0,0,width,c.height);
  return c.toDataURL(out.endsWith('png')?'image/png':'image/webp',.9).split(',')[1]
 },{width,out});
 await writeFile(out,Buffer.from(b64,'base64'));
}
await browser.close();
