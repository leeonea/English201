import assert from 'node:assert/strict';

export default async function vocabulary212(page,shot){
  page.setDefaultTimeout(30000);
  const click=sel=>page.locator(sel).first().click();
  const skip=()=>click('[data-vocab-action=master-skip]');
  const undo=()=>click('[data-vocab-action=undo]');
  const reset=async()=>{
    await page.evaluate(()=>{go('home');localStorage.clear()});
    await page.reload({waitUntil:'networkidle'});
  };
  await page.setViewportSize({width:360,height:800});
  await page.evaluate(()=>{state.theme='dark';applyPreferences();go('grammar')});
  for(const theme of ['dark','light']){
    const image=await page.locator('.grammar-head').evaluate(el=>getComputedStyle(el).backgroundImage);
    assert(image.includes(theme==='dark'?'quill-night.webp':'quill.webp'),image);
    if(theme==='dark'){await page.waitForTimeout(250);await shot('new212-grammar');}
    await page.evaluate(()=>{state.theme='light';applyPreferences()});
  }
  const books=await page.evaluate(()=>{
    const extra=extraTerms(), words=[...NETEM,...extra];
    return [NETEM.length,extra.length,words.filter(word=>!DICT[word]?.[4]),wordTokens('cafés, clichés.'),extra.includes('caf')];
  });
  assert.deepEqual(books,[5528,2667,[],['cafés','clichés'],false]);
  assert.deepEqual(await page.evaluate(()=>[...examWordCounts().keys()].filter(w=>Object.hasOwn(DICT,w)&&!DICT[w][4])),[]);
  for(const [form,tag,meaning] of [["wasn’t","缩约式","was not"],["GPS","名词","全球定位系统"],["author’s","名词","所有格"]]){
    await page.evaluate(w=>showWord(w),form);
    assert((await page.innerText('#vocab-modal .vocab-pos')).includes(tag));
    assert((await page.innerText('#vocab-modal .vocab-meaning')).includes(meaning));
    await click('.vocab-x');
  }
  console.log('通过 大纲和真题拓展词性覆盖',books[0],books[1]);
  await page.evaluate(()=>showWord('cafés'));
  assert.match(await page.innerText('#vocab-modal .vocab-meaning'),/咖啡馆/);
  await click('.vocab-x');
  await page.evaluate(()=>go('exam',{year:2026,section:1}));
  for(const [word,tag] of [['the','冠词 art.'],['of','介词 prep.']]){
    const hit=page.locator('.ex-passage-text .word-hit[data-word='+word+']').first();
    await hit.locator('xpath=ancestor::div[@data-sentence-row]').locator('.ex-sentence-source').click();
    await hit.click();
    assert((await page.innerText('#vocab-modal .vocab-pos')).includes(tag));
    await click('#vocab-modal [aria-label=播放原形]');
    assert.equal(await page.evaluate(()=>__bridge.speeches.at(-1)),word);
    if(word==='of')await shot('new212-pos');
    await click('.vocab-x');
    await hit.locator('xpath=ancestor::div[@data-sentence-row]').locator('.ex-sentence-source').click();
  }
  await page.evaluate(()=>showWord('studies'));
  assert.match(await page.innerText('#vocab-modal .vocab-pos'),/动词/);
  assert.match(await page.innerText('#vocab-modal .vocab-pos'),/名词/);
  await click('.vocab-x');
  await page.evaluate(()=>go('words',{today:true}));
  assert.equal(await page.innerText('.vocab-toolbar>strong'),'已学单词列表');
  await click('[data-vocab-action=tab][data-page=library]');
  assert.equal(await page.innerText('.vocab-row-main[data-word=of] .vocab-pos'),'介词');
  await page.evaluate(()=>{document.querySelector('.vocab-search').scrollIntoView({block:'start'});scrollBy(0,-70)});
  await shot('new212-library');
  await click('[data-vocab-action=library-filter][data-filter=extended]');
  assert(await page.locator('.vocab-row .vocab-pos').count()>15);
  console.log('通过 深浅色语法插图、阅读 the 和 of 点击查词及朗读、词形与多词性、大纲与拓展列表');
  await page.evaluate(()=>{
    for(const w of ['education','study','record']){
      showWord(w);document.querySelector('.vocab-save').click();closeWord();
    }
    state.wordsNewDaily=3;state.wordsMode='round';go('words',{newWords:true});
  });
  const current=()=>page.evaluate(()=>state.wordsRound.words[state.wordsRound.index]);
  assert.equal(await current(),'education');
  await page.waitForFunction(()=>{const el=document.getElementById('toast');return !el.classList.contains('show')&&getComputedStyle(el).opacity==='0'});
  await shot('new212-card');
  await skip();
  assert.equal(await current(),'study');
  assert.deepEqual(await page.evaluate(()=>[state.reviews['word:education'].mastered,!!state.reviews['word:education'].card,isSavedWord('education'),dailyWordList(200).includes('education')]),[true,false,true,false]);
  await undo();assert.equal(await current(),'education');
  assert(!await page.evaluate(()=>state.reviews['word:education'].mastered));
  await click('[data-right=true]');
  assert.match(await page.innerText('.vocab-round-detail>.vocab-pos'),/名词/);
  await skip();
  assert.equal(await current(),'study');
  await page.reload({waitUntil:'networkidle'});await click('#resume-study');
  assert.equal(await current(),'study');
  await click('[data-right=true]');await click('[data-vocab-action=round-next]');
  assert.equal(await current(),'record');
  await skip();
  assert.equal(await current(),'study');
  assert.equal(await page.evaluate(()=>state.wordsRound.round),1);
  await click('[data-known=yes]');await click('[data-vocab-action=round-next]');
  await click('[data-known=yes]');await click('[data-vocab-action=round-next]');
  assert.match(await page.innerText('.vocab-round-done'),/已熟记 2/);
  assert.deepEqual(await page.evaluate(()=>['education','study','record'].map(w=>state.reviews['word:'+w]?.history?.length||0)),[0,1,0]);
  await click('[data-vocab-action=next-batch]');
  assert(!await page.evaluate(()=>state.wordsRound.words.some(w=>['education','study','record'].includes(w))));
  for(let i=0;i<3;i++)await skip();
  assert.match(await page.innerText('.vocab-round-done'),/已熟记 3/);
  assert.equal(await page.locator('.vocab-round-next-due').count(),0);
  await undo();assert(await page.locator('.vocab-round-question').isVisible());
  await skip();
  await click('[data-vocab-action=round-exit]');
  await click('[data-vocab-action=filter][data-filter=mastered]');
  assert.equal(await page.locator('.vocab-row-main').count(),5);
  await click('[data-vocab-action=restore-mastered][data-word=education]');
  assert.equal(await page.evaluate(()=>dailyWordList(1)[0]),'education');
  console.log('通过 三关中途和详情一键熟记、撤销、重启续学、整组跳过、下一组与恢复学习');
  const prior=await page.evaluate(()=>{
    const r=state.reviews['word:study'];r.interval=0;r.dueAt=Date.now()-60000;
    go('words',{review:true});return JSON.stringify(r.card);
  });
  await skip();
  assert.deepEqual(await page.evaluate(()=>[reviewSchedule().due.length,JSON.stringify(state.reviews['word:study'].card)]),[0,prior]);
  await undo();assert.equal(await current(),'study');
  await skip();
  await page.evaluate(()=>go('words',{library:true}));
  await click('[data-vocab-action=library-filter][data-filter=mastered]');
  await click('[data-vocab-action=restore-mastered][data-word=study]');
  assert.deepEqual(await page.evaluate(()=>reviewSchedule().due.map(x=>x.word)),['study']);
  await reset();
  await page.setViewportSize({width:320,height:620});
  await page.evaluate(()=>{state.wordsMode='flash';state.wordsNewDaily=2;go('words',{newWords:true})});
  const first=await page.getAttribute('.vocab-review-card','data-word');
  for(const mode of ['flash','spell','dictation','pick-en','pick-zh','meaning','listen','cloze']){
    await page.selectOption('[data-vocab-select=mode]',mode);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),mode);
    await skip();
    assert.notEqual(await page.getAttribute('.vocab-review-card','data-word'),first,mode);
    await undo();
    assert.equal(await page.getAttribute('.vocab-review-card','data-word'),first,mode);
  }
  await click('[data-vocab-action=reveal]');
  assert(await page.locator('.vocab-answer>.vocab-pos').isVisible());
  await skip();await skip();
  assert.match(await page.innerText('.vocab-review-empty'),/已熟记 2/);
  await undo();assert(await page.locator('.vocab-review-card').isVisible());
  await page.setViewportSize({width:412,height:915});
  console.log('通过 到期词熟记后保留原复习卡、恢复原排期、八种单项训练及最后一词撤销');
}
