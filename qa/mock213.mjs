import assert from 'node:assert/strict';

export default async function mock213(page) {

  const evaluate = fn => page.evaluate(fn);
  await evaluate(() => go('exam', {year:2026,mock:true}));
  await page.locator('[data-action="start-mock"]').click();

  const target = await evaluate(() => {
    const paper=PAPERS.find(x=>x.year===2026);
    const section=paper.sections.findIndex(x=>x.title==='小作文');
    return {section,id:paper.sections[section].questions[0].id};
  });
  const before=await evaluate(()=>{
    const strip=document.querySelector('.ex-mock-steps');
    strip.scrollLeft=strip.scrollWidth;
    return strip.scrollLeft;
  });
  await page.locator(`.ex-mock-step[data-section="${target.section}"]`).click();
  assert.match(await page.locator('.ex-section-page h1').innerText(),/小作文/,'进入小作文部分');
  assert.equal(await page.locator('.ex-mock-step.current').getAttribute('data-section'),String(target.section),'切换部分后当前关卡保持选中');
  assert(before>0);
  assert.equal(await page.locator('.ex-mock-steps').evaluate(el=>el.scrollLeft),before);

  await page.locator(`[data-answer="2026-${target.id}"]`).fill('暂存的小作文草稿');
  await page.locator('[data-action="pause-mock"]').click();
  assert(await page.locator('.ex-mock-paused').isVisible(),'暂停后显示已暂停页面');
  const paused = await evaluate(() => {
    const s=state.examSession;
    return {section:s.section,pausedAt:s.pausedAt,answer:s.answers['2026-51'],left:s.left,
      remaining:Math.max(0,10800-Math.floor((s.pausedAt-s.startedAt-(s.pausedMs||0))/1000))};
  });
  assert(paused.pausedAt>0,'暂停时间已写入学习记录');
  assert.equal(paused.section,target.section,'暂停后保留当前部分');
  assert.equal(paused.answer,'暂存的小作文草稿','暂停前的作文草稿已保存');
  const pausedText=await page.locator('.ex-mock-paused .ex-hint strong').innerText();
  await page.waitForTimeout(1100);
  const stillPaused=await evaluate(()=>{const s=state.examSession;return Math.max(0,10800-Math.floor((s.pausedAt-s.startedAt-(s.pausedMs||0))/1000));});
  assert.equal(stillPaused,paused.remaining,'暂停期间倒计时停止');
  assert.equal(await page.locator('.ex-mock-paused .ex-hint strong').innerText(),pausedText,'暂停页面剩余时间保持不变');

  await page.reload({waitUntil:'networkidle',timeout:30000});
  await evaluate(()=>go('exam',{year:2026}));
  await page.click('[data-action=mock-intro]');
  assert(await page.locator('.ex-mock-paused').isVisible(),'刷新后模考仍保持暂停');
  assert.equal(await evaluate(()=>state.examSession.answers['2026-51']),'暂存的小作文草稿','刷新后作文草稿保留');
  await page.locator('[data-action="resume-mock"]').click();
  assert(await page.locator('.ex-section-page h1').innerText().then(x=>x.includes('小作文')),'继续后回到暂停前的部分');
  assert.equal(await evaluate(()=>state.examSession.pausedAt),0,'继续后清除暂停状态');
  assert(await evaluate(()=>state.examSession.pausedMs>=1000));
  assert.equal(await page.inputValue('textarea.ex-writing'),'暂存的小作文草稿');
  assert.equal(await evaluate(()=>document.querySelector('.ex-mock-steps').scrollLeft),paused.left);
  assert(Math.abs(await evaluate(()=>scrollY-state.examSession.y))<=1);
  await page.click('[data-action=pause-mock]');
  await evaluate(()=>go('exam',{year:2025,mock:true}));
  page.once('dialog',d=>d.dismiss());
  await page.click('[data-action=start-mock]');
  assert.equal(await evaluate(()=>state.examSession.year),2026);
  await evaluate(()=>go('exam',{year:2026,mock:true}));
  await page.click('[data-action=resume-mock]');
  await evaluate(()=>{state.examSession.startedAt-=10801000;document.querySelector('[data-action=pause-mock]').click()});
  assert(await evaluate(()=>state.examSession.finished));
  assert.equal(await evaluate(()=>state.answers['2026-51']),'暂存的小作文草稿');
  console.log('通过 模考切换小作文、暂停、重载、继续、取消换卷和到期交卷');
}
