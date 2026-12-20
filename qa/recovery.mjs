import assert from 'node:assert/strict';
export default async function recovery(page){
  await page.evaluate(()=>{
    state.answers['2026-51']='draft';
    save();
    go('exam',{year:2026,section:7});
    window.confirm=()=>true;
    window.persistProgress=()=>{throw Error('模拟存储空间不足')};
  });
  await page.click('[data-progress="reset-one"]');
  assert(await page.evaluate(()=>state.answers['2026-51']==='draft'&&JSON.parse(localStorage.state).answers['2026-51']==='draft'));
  await page.evaluate(()=>{
    go('me');
    IDBObjectStore.prototype.add=function(){throw Error('模拟快照写入失败')};
  });
  await page.click('[data-progress="reset-all"]');
  await page.waitForFunction(()=>document.querySelector('#toast').textContent.includes('操作失败'));
  assert(await page.evaluate(()=>state.answers['2026-51']==='draft'&&JSON.parse(localStorage.state).answers['2026-51']==='draft'));
  console.log('通过 存储失败后保留当前进度');
}
