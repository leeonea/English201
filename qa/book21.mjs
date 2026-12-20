import assert from 'node:assert/strict';

export default async function book21(page){
  page.setDefaultTimeout(8000);
  const click=selector=>page.locator(selector).first().click();
  await page.evaluate(()=>go('words',{today:true}));
  for(const id of ['all','forgot','mastered','outline','batch','due']){
    await click('[data-vocab-action=filter][data-filter='+id+']');
    assert.equal(await page.locator('.vocab-results-count').innerText(),'0 个词');
    assert(await page.locator('.vocab-filter-empty small').isVisible());
  }
  const words=await page.evaluate(()=>{
    const outline=NETEM.filter(w=>!w.includes(' ')&&Object.prototype.hasOwnProperty.call(DICT,w));
    const manual=outline.slice(0,25),auto=outline[40],mastered=outline[70],now=Date.now();
    const item=(word,autoAdded=false)=>({word,addedAt:now,manualSaved:!autoAdded,autoAdded,contexts:[],meaning:DICT[word]?.[0]||''});
    const dueCard=at=>({card:{scheduled_days:1,reps:1,due:new Date(at).toISOString()},interval:1,dueAt:at,lapses:0});
    state.book={};state.reviews={};
    manual.forEach(word=>state.book['word:'+word]=item(word));
    state.book['word:'+auto]=item(auto,true);
    state.book['word:'+manual[2]].contexts=[{source:'2021 · 阅读'}];
    state.reviews['word:'+manual[0]]=dueCard(now-60000);
    state.reviews['word:'+manual[2]]={...dueCard(now+86400000),lapses:2};
    state.reviews['word:'+auto]=dueCard(now-30000);
    state.reviews['word:'+mastered]={mastered:true,masteredAt:now,dueAt:0,lapses:0};
    state.wordsNewBatch=[manual[0],auto];state.wordsNewBatchDate=new Date(now-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);state.wordsNewBatchSource='outline';save();
    return {manual,auto,mastered,due:manual[0],forgot:manual[2]};
  });
  await page.evaluate(()=>go('words',{today:true}));
  assert.equal(await page.locator('.vocab-daily-results').count(),1);
  await click('[data-vocab-action=filter][data-filter=due]');
  assert.match(await page.locator('.vocab-results-count').innerText(),/2 个词/);
  const dueWords=await page.locator('.vocab-row-main').evaluateAll(rows=>rows.map(x=>x.dataset.word));
  assert(dueWords.includes(words.due)&&dueWords.includes(words.auto),'全局待复习应包含系统词和手动生词');

  await click('[data-vocab-action=filter][data-filter=all]');
  assert.match(await page.locator('.vocab-results-count').innerText(),/25 个词/);
  let visible=await page.locator('.vocab-row-main').evaluateAll(rows=>rows.map(x=>x.dataset.word));
  assert(visible.includes(words.due)&&!visible.includes(words.auto),'全部生词只展示手动收藏');

  await click('[data-vocab-action=filter][data-filter=forgot]');
  assert.match(await page.locator('.vocab-results-count').innerText(),/1 个词/);
  assert.equal(await page.locator('.vocab-row-main').first().getAttribute('data-word'),words.forgot);
  await click('[data-vocab-action=filter][data-filter=mastered]');
  assert.equal(await page.locator('.vocab-row-main').first().getAttribute('data-word'),words.mastered);

  await click('[data-vocab-action=filter][data-filter=batch]');
  assert.match(await page.locator('.vocab-results-count').innerText(),/2 个词/);
  visible=await page.locator('.vocab-row-main').evaluateAll(rows=>rows.map(x=>x.dataset.word));
  assert(visible.includes(words.due)&&visible.includes(words.auto),'今日新词批次应显示已经练过但仍在本组中的词');

  await click('[data-vocab-action=filter][data-filter=all]');
  const manualVisible=await page.locator('.vocab-row-main').evaluateAll(rows=>rows.map(x=>x.dataset.word));
  assert.equal(await page.evaluate(()=>Number(document.querySelector('.vocab-count b').textContent)),25,'已收藏数应与全部生词数一致');
  await page.evaluate(()=>{state.wordsMode='round';state.wordsRoundStages=['flash'];save();});
  await click('[data-vocab-action=all-review]');
  const roundWords=await page.evaluate(()=>state.wordsRoundsBySource.all.words);
  assert.equal(roundWords.length,25,'批量复习必须只使用当前筛选结果');
  assert(manualVisible.every(word=>roundWords.includes(word))&&!roundWords.includes(words.auto),'当前筛选复习不可切回全局背诵列表');

  await page.evaluate(()=>go('words',{book:true}));
  await click('[data-vocab-action=filter][data-filter=due]');
  visible=await page.locator('.vocab-row-main').evaluateAll(rows=>rows.map(x=>x.dataset.word));
  assert(visible.includes(words.due)&&!visible.includes(words.auto),'我的生词页待复习只取手动收藏');
  await click('[data-vocab-action=filter][data-filter=forgot]');
  assert.equal(await page.locator('.vocab-row-main').first().getAttribute('data-word'),words.forgot,'我的生词页易忘词只取手动收藏');
  await click('[data-vocab-action=filter][data-filter=outline]');
  visible=await page.locator('.vocab-row-main').evaluateAll(rows=>rows.map(x=>x.dataset.word));
  assert(visible.every(word=>manualVisible.includes(word)),'我的生词页大纲词只取手动收藏');

  await click('[data-vocab-action=filter][data-filter=mastered]');
  assert.equal(await page.locator('.vocab-row-main').count(),0,'独立标记的词不应混入手动生词');
  await click('[data-vocab-action=filter][data-filter=all]');
  await page.selectOption('[data-vocab-select=year]','2021');
  assert.equal(await page.locator('.vocab-row-main').count(),1);
  await click('[data-vocab-action=all-review]');
  assert.deepEqual(await page.evaluate(()=>state.wordsRound.words),[words.forgot],'重新选择的词不应被旧练习覆盖');
  await page.reload({waitUntil:'networkidle'});
  await click('#resume-study');
  assert.equal(await page.locator('.vocab-round-question h2').innerText(),words.forgot);
  await page.evaluate(()=>go('words',{book:true}));
  await page.selectOption('[data-vocab-select=year]','2021');
  await click('[data-vocab-action=tab][data-page=today]');
  assert.equal(await page.locator('.vocab-row-main').count(),2,'生词本的年份不应影响今日复习');
  await click('[data-vocab-action=filter][data-filter=all]');
  await page.evaluate(()=>window.scrollTo(0,Math.min(500,document.documentElement.scrollHeight-innerHeight)));
  const before=await page.evaluate(()=>scrollY);
  assert(before>0,'测试数据需要形成可滚动列表');
  await page.locator('[data-vocab-action=filter][data-filter=outline]').evaluate(el=>el.click());
  await page.waitForTimeout(40);
  const after=await page.evaluate(()=>scrollY);
  assert(Math.abs(after-before)<=2,`筛选后滚动位置变化：${before} -> ${after}`);

  await page.locator('[data-vocab-search]').evaluate(el=>{el.focus({preventScroll:true});el.value='a';el.setSelectionRange(1,1);el.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.waitForTimeout(40);
  assert.equal(await page.locator('[data-vocab-search]').inputValue(),'a');
  assert(await page.evaluate(()=>document.activeElement.matches('[data-vocab-search]')),'搜索重绘后应保留输入焦点');
  assert(await page.evaluate(()=>scrollY>0),'搜索重绘后应保留页面位置');

  await page.evaluate(([due,auto])=>{
    const future=Date.now()+86400000;
    state.reviews['word:'+due].dueAt=future;
    state.reviews['word:'+auto].dueAt=future;
    save();
  },[words.due,words.auto]);
  await page.locator('[data-vocab-search]').fill('');
  await click('[data-vocab-action=filter][data-filter=due]');
  assert.match(await page.locator('.vocab-filter-empty small').innerText(),/目前没有到期的词/);

  await click('[data-vocab-action=filter][data-filter=all]');
  await click('.vocab-row-main[data-word='+words.due+']');
  await click('#vocab-modal .vocab-save');await click('.vocab-x');
  assert.equal(await page.locator('.vocab-results-count').innerText(),'24 个词');
  assert(await page.evaluate(w=>!!state.reviews['word:'+w].card,words.due),'移出收藏应保留学习排期');
  await click('[data-vocab-action=filter][data-filter=batch]');
  await click('.vocab-row-main[data-word='+words.due+']');
  await click('#vocab-modal .vocab-save');await click('.vocab-x');
  assert.equal(await page.locator('[data-filter=all] i').innerText(),'25','重新收藏应当立即更新计数');
  await page.evaluate(()=>{
    const words=Object.keys(DICT).filter(w=>/^[a-z][a-z'-]*$/i.test(w)).slice(0,5000);
    state.book=Object.fromEntries(words.map(word=>['word:'+word,{word,manualSaved:true,addedAt:Date.now(),contexts:[],meaning:DICT[word]?.[0]||''}]));
    state.reviews={};save();go('words',{book:true});
  });
  await page.waitForSelector('.vocab-page');
  assert.equal(await page.locator('.vocab-row-main').count(),30,'大词表只渲染一页，避免一次生成全部行');
  assert.match(await page.locator('.vocab-pagination').innerText(),/1 \/ 167 · 共 5000 词/);
  console.log('通过 全局待复习、手动生词、分类计数、空列表说明与位置保留');
}
