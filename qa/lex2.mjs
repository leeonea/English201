import assert from 'node:assert/strict';

export default async function lex2(page){
  page.setDefaultTimeout(8000);
  const click=selector=>page.locator(selector).first().click();
  await page.evaluate(()=>{
    window.NETEM.push('lexalpha','lexbeta','lexgamma');DICT.lexgamma=['测试词丙','/ɡæmə/'];
    DICT.lexalpha=['测试词甲','/ˈleks/'];DICT.lexbeta=['测试词乙','/ˈbeta/'];
    state.wordsMode='round';state.wordsRoundStages=['flash'];
    window.answerHaptic=()=>{window.__haptics=(window.__haptics||0)+1;};
  });
  await page.evaluate(()=>showWord('education'));
  assert.equal(await page.locator('#vocab-modal [data-mastery]').innerText(),'熟练度 · 未学习');
  await click('#vocab-modal [data-vocab-action=mark-mastered]');
  assert.equal(await page.evaluate(()=>state.reviews['word:education'].mastered),true);
  assert(!await page.evaluate(()=>dailyWordList(200).includes('education')));
  await page.evaluate(()=>{closeWord();go('words',{library:true});});
  await click('[data-vocab-action=library-filter][data-filter=mastered]');
  assert.equal(await page.locator('.vocab-row[data-word=education]').count(),0);
  assert.equal(await page.locator('.vocab-row').filter({hasText:'education'}).count(),1);
  await click('.vocab-row [data-vocab-action=restore-mastered]');
  assert.equal(await page.evaluate(()=>state.reviews['word:education'].mastered),false);
  console.log('通过 手动掌握状态、排除每日新词、单独列表恢复');

  const schedule=[];
  for(const strength of ['light','standard','intense']){
    await page.evaluate(()=>go('words',{today:true}));
    await page.selectOption('[data-vocab-select=review-intensity]',strength);
    assert.equal(await page.evaluate(()=>state.reviewIntensity),strength);
    await page.evaluate(()=>{
      const t=new Date(Date.now()-7*86400000),card=FSRS.createEmptyCard(t);
      const prior=FSRS.fsrs({enable_fuzz:false,enable_short_term:false}).next(card,t,3).card;
      state.book['word:education']={word:'education',manualSaved:true,addedAt:+t,contexts:[]};
      state.reviews['word:education']={card:prior,interval:7,dueAt:Date.now()-100,lastGrade:3};
      state.wordsMode='flash';go('words',{review:true});
    });
    await click('[data-vocab-action=reveal]');
    await click('[data-rating=good]');
    schedule.push(await page.evaluate(()=>state.reviews['word:education'].interval));
  }
  assert(schedule[0]>schedule[1]&&schedule[1]>schedule[2],JSON.stringify(schedule));
  await page.evaluate(()=>{delete state.book['word:education'];delete state.reviews['word:education'];});
  console.log('通过 同一张记忆卡通过真实评分界面切换三档复习强度，间隔天数',schedule);

  await page.evaluate(()=>{
    state.book['word:lexalpha']={word:'lexalpha',manualSaved:true,addedAt:Date.now(),contexts:[]};
    state.book['word:lexbeta']={word:'lexbeta',manualSaved:true,addedAt:Date.now(),contexts:[]};
    state.reviews['word:lexalpha']={dueAt:0,interval:0,lapses:0};
    state.reviews['word:lexbeta']={dueAt:0,interval:0,lapses:0};
    state.book['word:lexgamma']={word:'lexgamma',manualSaved:true,addedAt:Date.now(),contexts:[]};
    state.reviews['word:lexgamma']={dueAt:0,interval:0,lapses:0};
    state.wordsRoundStages=['flash'];state.wordsMode='round';go('words',{book:true});
  });
  await click('[data-vocab-action=all-review]');
  const first=await page.locator('.vocab-round-question h2').innerText();
  assert.equal(first,'lexalpha');
  await click('[data-known=no]');await click('[data-vocab-action=round-next]');
  assert.equal(await page.evaluate(()=>state.reviews['word:lexalpha'].card),undefined,'组内误答暂不写入FSRS');
  assert.equal(await page.locator('.vocab-undo').count(),1);
  await click('[data-vocab-action=undo]');
  assert.deepEqual(await page.evaluate(()=>[state.wordsRound.active,state.wordsRound.words[state.wordsRound.index],state.reviews['word:lexalpha'].card]),[true,'lexalpha',undefined]);
  await click('[data-known=no]');await click('[data-vocab-action=round-next]');
  const second=await page.locator('.vocab-round-question h2').innerText();
  assert.equal(second,'lexbeta');
  await click('[data-known=yes]');await click('[data-vocab-action=round-next]');
  assert.equal(await page.locator('.vocab-round-question h2').innerText(),'lexgamma');
  await click('[data-known=yes]');await click('[data-vocab-action=round-next]');
  assert.equal(await page.locator('.vocab-round-question h2').innerText(),'lexalpha');
  await click('[data-known=yes]');await click('[data-vocab-action=round-next]');
  assert(await page.locator('.vocab-round-done .vocab-undo').isVisible());
  const before=await page.evaluate(()=>({a:state.reviews['word:lexalpha'].card?.reps,b:state.reviews['word:lexbeta'].card?.reps,again:state.reviews['word:lexalpha'].lapses,history:state.reviews['word:lexalpha'].history?.length}));
  assert.deepEqual(before,{a:1,b:1,again:1,history:1});
  await page.evaluate(()=>showWord('lexalpha'));
  assert.equal(await page.locator('#vocab-modal .vocab-mastery').innerText(),'熟练度 · 待巩固');
  await page.click('#vocab-modal .vocab-learning-history summary');
  assert.equal(await page.locator('#vocab-modal .vocab-learning-history li').count(),1);
  await page.evaluate(()=>closeWord());
  await click('.vocab-round-done [data-vocab-action=undo]');
  assert.deepEqual(await page.evaluate(()=>[state.wordsRound.active,state.wordsRound.words[state.wordsRound.index],state.reviews['word:lexalpha'].card?.reps,state.reviews['word:lexbeta'].card?.reps]),[true,'lexalpha',undefined,1]);
  assert((await page.evaluate(()=>window.__haptics))>=5, String(await page.evaluate(()=>window.__haptics)));
  console.log('通过 小组错词重练、误答撤销和结算后回滚，其他词记录保持');

  await page.evaluate(()=>{
    state.wordsMode='flash';state.wordsRoundStages=['flash'];state.wordsNewDaily=1;
    go('words',{book:true});
  });
  await page.locator('.vocab-row-main[data-word=lexalpha]').click();
  assert(await page.locator('#vocab-modal .vocab-mastery').isVisible());
  await page.locator('#vocab-modal .vocab-learning-history summary').click();
  assert.equal(await page.locator('#vocab-modal .vocab-learning-history li').count(),0);
  console.log('通过 每词熟练度和学习历史入口渲染');
}
