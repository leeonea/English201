import assert from 'node:assert/strict';

export default async function layout21(page,shot){
  const open=async(tab,arg)=>page.evaluate(([t,a])=>go(t,a),[tab,arg]);
  const fits=async name=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' 横向溢出');
  const measure=()=>page.evaluate(()=>{
    const header=document.querySelector('.topbar'),bar=document.querySelector('.ex-jump');
    const target=bar.lastElementChild.getAttribute('aria-current')==='true'?'.ex-questions':'.ex-passage';
    const rect=bar.getBoundingClientRect();
    return {gap:rect.top-header.getBoundingClientRect().bottom,left:rect.left,right:innerWidth-rect.right,
      inset:document.querySelector(target).getBoundingClientRect().top-rect.bottom,target};
  });
  const backups=page.locator('[data-progress=backups]');
  for(const width of [360,320,412]){
    await page.setViewportSize({width,height:width===360?800:700});
    await page.evaluate(w=>{state.theme=w===320?'dark':'light';applyPreferences();go('home');},width);
    await fits('首页');
    assert(await page.locator('.module-title svg').evaluateAll(icons=>icons.length===3&&icons.every(el=>el.clientWidth-2*parseFloat(getComputedStyle(el).paddingLeft)>=28)));
    if(width===360)await shot('new21-home');
    await open('exam',{year:2026});
    await fits('年份');
    assert((await page.locator('.ex-mock-icon svg').boundingBox()).width>=28);
    if(width===360)await shot('new21-year');
    await open('exam',{year:2026,section:1});
    for(const focus of [false,true]){
      if(focus)await page.click('#focus-mode');
      for(const action of ['to-questions','to-text']){
        await page.click('[data-action='+action+']');
        const pos=await measure();
        assert.equal(pos.target,action==='to-text'?'.ex-passage':'.ex-questions',JSON.stringify(pos));
        assert(Math.abs(pos.gap)<1&&Math.abs(pos.left)<1&&Math.abs(pos.right)<1&&pos.inset>=0&&pos.inset<24,JSON.stringify(pos));
        await fits('阅读');
      }
      if(focus)await page.click('#focus-mode');
    }
    await page.evaluate(()=>document.querySelectorAll('.ex-question')[2].scrollIntoView());
    await page.waitForSelector('[data-action=to-questions][aria-current=true]');
    await page.evaluate(()=>document.querySelector('.ex-passage-text').scrollIntoView());
    await page.waitForSelector('[data-action=to-text][aria-current=true]');
    for(const tab of ['words','grammar','me']){
      await open(tab,tab==='words'?{today:true}:undefined);
      await fits(tab);
    }
    for(const system of [false,true]){
      await backups.evaluate(b=>b.scrollIntoView({block:'center'}));
      const before=(await backups.boundingBox()).y;
      assert(await page.evaluate(()=>scrollY>100));
      await backups.click();
      await page.waitForSelector('.backup-list');
      if(system)assert(await page.evaluate(()=>backApp()));
      else await page.click('[data-progress=close]');
      assert(Math.abs((await backups.boundingBox()).y-before)<2,'备份返回时丢失原位置');
    }
  }
  await page.setViewportSize({width:412,height:915});
  console.log('通过 320、360、412 像素布局、图标尺寸、常规及专注顶栏、双向跳转、手动滚动和两种备份返回');
}
