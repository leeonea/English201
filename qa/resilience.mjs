import assert from 'node:assert/strict';

export default async function resilience(page){
  page.setDefaultTimeout(30000);
  const results=await page.evaluate(async()=>{
    const clock=Date.now;
    try{
      const start=await autoBackup.flush(state,true);
      Date.now=()=>start.time+70000;
      state.answers['2026-51']='保留这一份草稿';
      save();
      const rows=await Promise.all([autoBackup.flush(state),autoBackup.flush(state)]);
      const recent=await autoBackup.getLatest();
      Date.now=()=>start.time+140000;
      const repeat=await autoBackup.flush(state);
      Date.now=()=>start.time+1000;
      state.answers['2026-51']='手机时间校正后继续作答';
      save();
      await autoBackup.flush(state);
      return {writes:rows.filter(Boolean).length,repeat:!!repeat,draft:recent.data.answers['2026-51'],adjusted:(await autoBackup.getLatest()).data.answers['2026-51']};
    }finally{Date.now=clock;}
  });
  console.log('自动备份实测',results);
  assert.deepEqual(results,{writes:1,repeat:false,draft:'保留这一份草稿',adjusted:'手机时间校正后继续作答'});
  const invalid=await page.evaluate(()=>{
    const data=JSON.parse(localStorage.state);
    data.book['word:test']=null;
    return JSON.stringify(data);
  });
  for(const text of [invalid,'null','']){
    await page.evaluate(t=>localStorage.state=t,text);
    await page.reload({waitUntil:'networkidle'});
    await page.waitForSelector('#recover-start');
    assert.equal(await page.evaluate(()=>localStorage.state),text);
  }
  page.once('dialog',d=>d.accept());
  await page.click('#recover-start');
  await page.waitForSelector('.hero');
  assert.equal(await page.evaluate(()=>state.answers['2026-51']),'手机时间校正后继续作答');
  await page.evaluate(async()=>{
    await new Promise((resolve,reject)=>{
      const req=indexedDB.deleteDatabase('english201-progress');
      req.onsuccess=resolve;req.onerror=reject;
    });
    localStorage.state='{"book":{"word:test":';
  });
  await page.reload({waitUntil:'networkidle'});
  await page.waitForSelector('[data-progress=recover-empty]');
  page.once('dialog',d=>d.dismiss());
  await page.click('[data-progress=recover-empty]');
  assert.equal(await page.evaluate(()=>localStorage.state),'{"book":{"word:test":');
  page.once('dialog',d=>d.accept());
  await page.click('[data-progress=recover-empty]');
  await page.waitForSelector('.hero');
  await page.evaluate(()=>go('me'));
  await page.click('[data-progress=backups]');
  await page.click('[data-progress=export-damaged]');
  await page.waitForFunction(()=>__bridge.files.length>0);
  assert.equal(await page.evaluate(()=>JSON.parse(__bridge.files[0].text).raw),'{"book":{"word:test":');
  console.log('通过 无可用备份时取消重置、先归档后重建、导出原件逐字比对');
  console.log('通过 退后台并发保存、重复快照去重、系统时钟回拨、异常记录保护和恢复');
}
