import assert from 'node:assert/strict';

export default async function rounds(page) {
  const original=await page.evaluate(()=>({state:JSON.parse(JSON.stringify(state)),netem:NETEM,dict:Object.fromEntries(['roundalpha','roundbeta','roundgamma','rounddelta','roundepsilon'].map(w=>[w,DICT[w]])),zh:window.SENTENCE_ZH}));
  try {
    const seeded=await page.evaluate(()=>{
      const words=['roundalpha','roundbeta','roundgamma','rounddelta','roundepsilon'];
      window.NETEM=words;
      words.forEach((w,i)=>DICT[w]=[`测试释义 ${i}`,`/raʊnd${i}/`,true,0]);
      const sentence1='This is the special sentence for roundalpha with a clear study example.';
      const sentence2='This is the special sentence for roundbeta with a clear study example.';
      window.SENTENCE_ZH={[sentence1]:'这是 roundalpha 的对应例句译文。'};
      const today=new Date().toLocaleDateString('sv-SE'),book={},reviews={};
      words.slice(0,2).forEach(w=>{book['word:'+w]={word:w,autoAdded:true,manualSaved:false,addedAt:Date.now(),contexts:[{sentence:w==='roundalpha'?sentence1:sentence2,source:'2026 · 阅读理解'}]};reviews['word:'+w]={dueAt:0,interval:0,ease:2.5,repetitions:0,lapses:0};});
      const round={date:today,startedAt:Date.now()-10000,sourceId:'outline',sourceKey:'batch:outline',words:words.slice(0,2),source:'batch',stages:['pick-zh','cloze','flash'],round:0,index:0,phase:'question',answers:{},active:true,committed:false};
      Object.assign(state,{book,reviews,wordsNewBatch:words.slice(0,2),wordsNewBatchDate:today,wordsNewBatchSource:'outline',wordSource:'outline',wordsMode:'round',wordsRoundStages:['pick-zh','cloze','flash'],wordsFirstRound:'meaning',wordsRound:round,wordsRoundsBySource:{'batch:outline':round},days:{}});
      save();go('words',{newWords:true});
      return {sentence1};
    });
    await page.setViewportSize({width:412,height:915});
    const rect=await page.evaluate(()=>{
      const box=s=>document.querySelector(s).getBoundingClientRect(),card=box('.vocab-front'),direct=box('.vocab-round-direct');
      return [card.x,box('.bottom-nav').top-direct.bottom,card.left+6,direct.top-6];
    });
    assert(rect[0]<=10&&rect[1]>=8&&rect[1]<36,JSON.stringify(rect));
    await page.touchscreen.tap(rect[2],rect[3]);
    assert.equal(await page.evaluate(()=>__bridge.speeches.at(-1)),'roundalpha');
    assert.equal(await page.locator('.vocab-round-question').count(),1);
    console.log('通过 卡片底部留白触摸发音、答案位置和关卡不变');
    assert.equal(await page.locator('.vocab-choices button').count(),4,'第一关应显示四个中文选项');
    await page.locator('.vocab-choices button[data-right="true"]').first().click();
    assert.equal(await page.locator('.vocab-round-feedback').innerText(),'记住了');
    assert.equal(await page.locator('.vocab-round-translation').innerText(),'这是 roundalpha 的对应例句译文。');
    await page.locator('[data-vocab-action="round-next"]').click();
    await page.locator('.vocab-choices button[data-right="false"]').first().click();
    assert.match(await page.locator('.vocab-round-feedback').innerText(),/关卡已重置/,'答错后清空已通过关卡并安排重学');
    const failed=await page.evaluate(()=>({review:state.reviews['word:roundbeta'],answers:state.wordsRound.answers['word:roundbeta']}));
    assert.equal(failed.review.card?.reps||0,0,'组内答错后暂不提交 FSRS');
    assert.equal(failed.review.lapses||0,0,'组内错误在组结束前暂不累计遗忘轮次');
    assert.deepEqual(failed.answers,[],'答错后累计通过记录清空');
    await page.locator('[data-vocab-action="round-next"]').click();
    assert.equal((await page.locator('.vocab-round-question').innerText()).includes('roundbeta'),false,'本组后续关卡跳过已重置词');
    assert.equal(await page.locator('.vocab-round-question').locator('..').innerText().then(t=>t.includes(seeded.sentence1)),true,'答对的词继续进入后续例句关');
    await page.locator('.vocab-round-self button').first().click();
    await page.locator('[data-vocab-action="round-next"]').click();
    assert.match(await page.locator('.vocab-round-question').innerText(),/第 3 关 · 裸词认识/,'答对的词继续进入最后一关');
    assert.match(await page.locator('.vocab-round-question').innerText(),/roundalpha/,'最后一关只问当前未重置的词');
    await page.locator('.vocab-round-self button').first().click();
    await page.locator('[data-vocab-action="round-next"]').click();
    const result=await page.evaluate(()=>({round:state.wordsRound,a:state.reviews['word:roundalpha'],b:state.reviews['word:roundbeta'],count:state.days[new Date().toLocaleDateString('sv-SE')]?.counts?.newWords||0}));
    assert.equal(result.round.committed,true,'整组只提交一次排期');
    assert.equal(result.a.card.reps,1);
    assert.equal(result.b.card.reps,1);
    assert.equal(result.a.lapses,0,'全关答对按通过排期');
    assert.equal(result.b.lapses,1,'组结束时将错词计为遗忘');
    assert.equal(result.b.card.reps,1,'组内多次作答仅提交一次记忆记录');
    assert.equal(result.b.dueAt-result.b.lastReviewed,10*60000,'错一次后安排十分钟复习');
    const nextDay=new Date(result.a.lastReviewed);nextDay.setDate(nextDay.getDate()+1);nextDay.setHours(0,0,0,0);
    assert.equal(result.a.dueAt,nextDay.getTime(),'全对新词安排次日当地零点复习');
    assert.equal(await page.locator('.vocab-round-next-due span').count(),2,'总结显示每个词的实际复习时间');
    await page.evaluate(()=>go('words',{newWords:true}));
    const reps=await page.evaluate(()=>[state.reviews['word:roundalpha'].card.reps,state.reviews['word:roundbeta'].card.reps]);
    assert.deepEqual(reps,[1,1],'重复进入已完成批次不会重复排期');
    assert.equal(await page.evaluate(()=>backWordPage()),true,'学习页可回到单词首页');
    assert.equal(await page.evaluate(()=>backWordPage()),false,'单词首页不再拦截返回');
    await page.evaluate(()=>{const a=state.reviews['word:roundalpha'],b=state.reviews['word:roundbeta'];a.dueAt=Date.now()+86400000;a.card.due=new Date(a.dueAt);b.dueAt=Date.now()-5000;b.lastReviewed=Date.now()-86400000;b.card.due=new Date(b.dueAt);state.wordsRoundStages=['pick-zh','cloze','flash'];save()});
    await page.evaluate(()=>go('words',{review:true}));
    assert.match(await page.locator('.vocab-round-question').innerText(),/第 1 关/,'到期错词从第一关重学');
    assert.match(await page.locator('.vocab-round-question').innerText(),/roundbeta/);
    await page.evaluate(()=>go('words',{today:true}));
    const dictation=page.locator('[data-round-stage="dictation"]');
    await dictation.scrollIntoViewIfNeeded();
    const y=await page.evaluate(()=>scrollY);
    await dictation.check();
    assert(Math.abs(await page.evaluate(()=>scrollY)-y)<5,'勾选关卡后保留页面滚动位置');
    const moveAfter=page.locator('[data-vocab-action="round-move"][data-stage="cloze"][data-step="-1"]');
    await moveAfter.scrollIntoViewIfNeeded();
    const moveY=await page.evaluate(()=>scrollY);
    await moveAfter.click();
    assert(Math.abs(await page.evaluate(()=>scrollY)-moveY)<5,'调整关卡顺序后保留页面滚动位置');
    const prefs=await page.evaluate(()=>({stages:state.wordsRoundStages,mode:state.wordsMode,manual:document.querySelector('.vocab-count b')?.textContent}));
    assert(prefs.stages.includes('dictation'),'听音拼写关可选');
    assert.equal(prefs.stages[0],'cloze','关卡顺序可调整');
    assert.equal(prefs.mode,'round','循环关卡为默认模式');
    assert.equal(prefs.manual,'0','自动新词不计入手动生词收藏数');
    console.log('通过 可配置关卡、逐关反馈、断点恢复、错词调度、FSRS 单次提交与自动词分类');
  } finally {
    await page.evaluate(snapshot=>{
      for(const k of Object.keys(state))delete state[k];
      Object.assign(state,snapshot.state);
      window.NETEM=snapshot.netem;
      for(const w of ['roundalpha','roundbeta','roundgamma','rounddelta','roundepsilon'])delete DICT[w];
      Object.assign(DICT,snapshot.dict);
      window.SENTENCE_ZH=snapshot.zh;
      save();go('home');
    },original);
  }
}
