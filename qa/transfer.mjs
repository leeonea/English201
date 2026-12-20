import assert from 'node:assert/strict';

export default async function transfer(page,shot){
  page.setDefaultTimeout(10000);
  const click=s=>page.locator(s).first().click();
  await page.setViewportSize({width:360,height:800});
  await page.evaluate(()=>{
    state.reviewIntensity='intense';
    state.wordsMode='round';state.wordsRoundStages=['flash'];state.wordsNewDaily=2;
    state.voiceRepeatCount='2';
    go('words',{newWords:true});
  });
  await click('[data-known=yes]');
  await click('.study-word-log');
  await click('.vocab-learning-history summary');
  await shot('experience-history');
  await click('.vocab-x');
  await page.evaluate(()=>go('exam',{year:2026,section:1}));
  await click('.ex-passage-text .ex-sentence-source');
  await click('[data-action=reading-favorite]');
  await click('[data-action=reading-highlight]');
  await click('[data-action=reading-note]');
  await page.fill('[data-reading-note]','注意 thousands of 的用法。');
  await click('[data-key="2026-21"][data-value="A"] .ex-letter');
  await click('[data-action=submit-section]');
  await page.waitForSelector("#toast.show",{state:"hidden"});
  await page.evaluate(()=>go('exam',{readingShelf:true}));
  await page.waitForSelector('.ex-reading-saved');
  await shot('experience-notes');
  await page.evaluate(()=>go('exam',{mistakes:true}));
  await click('[data-mistake-action=redo][data-key="2026-21"]');
  await click('[data-mistake-action=choose][data-index="2"]');
  await shot('experience-redo');
  await click('[data-mistake-action=submit]');
  await page.evaluate(()=>{state.answers['2026-52']='My draft for the 2026 essay';save();go('me');});
  await click('#backup-export');
  await page.waitForFunction(()=>__bridge.files.length>0);
  const text=await page.evaluate(()=>__bridge.files.at(-1).text),saved=JSON.parse(text).state;
  assert.equal(saved.mistakeRedoHistory['2026-21'][0].correct,true);
  assert.equal(Object.values(saved.readingNotes)[0].note,'注意 thousands of 的用法。');
  assert.equal(Object.values(saved.reviews).filter(x=>x.history?.length).length,1);
  const deadline=Date.now()+26000;
  while(Date.now()<deadline&&!await page.evaluate(async()=>Boolean(await autoBackup.getLatest())))await page.waitForTimeout(500);
  assert(await page.evaluate(async()=>autoBackup.valid(await autoBackup.getLatest())));
  await page.evaluate(()=>{localStorage.clear();});
  await page.reload({waitUntil:'networkidle'});
  await page.waitForSelector('#recover-missing');
  await page.evaluate(()=>go('me'));
  page.once('dialog',d=>d.accept());
  await click('#backup-restore');
  await page.evaluate(async text=>onImport(text),text);
  await page.waitForSelector('.hero');
  const restored=await page.evaluate(()=>JSON.parse(JSON.stringify(state)));
  for(const k of ['reviews','readingNotes','mistakeRedoHistory','answers','wordsRoundsBySource','reviewIntensity','voiceRepeatCount']){
    assert.deepEqual(restored[k],saved[k],k);
  }
  await page.evaluate(()=>go('words',{newWords:true}));
  await page.waitForSelector('.vocab-round-detail');
  console.log('通过 新版单词历史、精读笔记、订正、作文、偏好和未完成关卡导出恢复，主记录缺失时显示恢复入口');
}
