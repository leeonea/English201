import assert from 'node:assert/strict';
export default async function mistakes(page){
  const original=await page.evaluate(()=>JSON.parse(JSON.stringify(state)));
  try{
    const ids=await page.evaluate(()=>{
      const candidates=[];
      for(const paper of PAPERS)for(const [si,section] of paper.sections.entries())for(const q of section.questions){
        const options=q.options?.length?q.options:section.options;
        if(q.disputed||q.answer==null||!options||options.length<2)continue;
        const right=/^[A-H]$/i.test(String(q.answer))?String(q.answer).toUpperCase().charCodeAt(0)-65:Number(q.answer);
        if(right<0||right>=options.length)continue;
        candidates.push({key:paper.year+'-'+q.id,year:paper.year,id:q.id,si,right,wrong:String.fromCharCode(65+(right+1)%options.length),type:section.type,count:options.length});
      }
      return [candidates.find(x=>x.year===2010&&x.type==='cloze'),candidates.find(x=>x.year>2010&&x.type==='reading'),candidates.find(x=>x.year>2010&&x.type==='new')].filter(Boolean);
    });
    assert.equal(ids.length,3);
    await page.evaluate(ids=>{
      state.attempts||={};state.answers||={};state.checked||={};state.wrong||={};
      const disputed=PAPERS.find(p=>p.year===2023)?.sections.flatMap(s=>s.questions).find(q=>q.id===33&&q.disputed);if(disputed)state.wrong['2023-33']=true;
      ids.forEach((x,i)=>{
        const list=[];
        for(let n=0;n<(i===1?2:1);n++)list.push({time:1000+n*1000,answer:x.wrong,checked:true,wrong:true,label:'练习'});
        if(i===2)list.push({time:5000,answer:String.fromCharCode(65+x.right),checked:true,wrong:false,label:'练习'});
        state.attempts[x.key]=list;state.answers[x.key]=i===2?String.fromCharCode(65+x.right):x.wrong;state.checked[x.key]=true;state.wrong[x.key]=i!==2;
      });
      save();renderMistakes();
    },ids);
    assert.equal(await page.locator('.mistake-row').count(),2,'默认显示待订正题');
    assert.equal(await page.evaluate(()=>mistakeCount()),2);
    assert.equal(await page.evaluate(()=>mistakeTotal()),3,'题库争议题不计入错题本');
    await page.selectOption('[data-mistake-filter=errors]','2');
    assert.equal(await page.locator('.mistake-row').count(),1,'按错误次数筛选');
    await page.selectOption('[data-mistake-filter=errors]','all');
    await page.selectOption('[data-mistake-filter=status]','done');
    assert.equal(await page.locator('.mistake-row').count(),1,'已订正根据较新的正确作答判断');
    await page.selectOption('[data-mistake-filter=status]','all');
    await page.selectOption('[data-mistake-filter=year]',String(ids[0].year));
    assert.equal(await page.locator('.mistake-row').count(),ids.filter(x=>x.year===ids[0].year).length,'按年份筛选');
    await page.selectOption('[data-mistake-filter=year]','all');
    await page.selectOption('[data-mistake-filter=type]',ids[0].type);
    assert.equal(await page.locator('.mistake-row').count(),ids.filter(x=>x.type===ids[0].type).length,'按题型筛选');
    await page.selectOption('[data-mistake-filter=type]','all');
    const k=ids[0].key,originalAnswer=await page.evaluate(k=>[state.answers[k],state.wrong[k]],k);
    await page.click('[data-mistake-action=redo][data-key="'+k+'"]');
    const wrongIndex=(ids[0].right+1)%ids[0].count;
    await page.locator('[data-mistake-action=choose][data-index="'+wrongIndex+'"]').click();
    await page.click('[data-mistake-action=submit]');
    assert.match(await page.locator('.mistake-result').innerText(),/回答错误/);
    assert.deepEqual(await page.evaluate(k=>[state.answers[k],state.wrong[k]],k),originalAnswer,'错题重做不更改原题作答与判分');
    await page.click('[data-mistake-action=list]');
    await page.click('[data-mistake-action=redo][data-key="'+k+'"]');
    await page.click('[data-mistake-action=choose][data-index="'+ids[0].right+'"]');
    await page.click('[data-mistake-action=submit]');
    assert.match(await page.locator('.mistake-result').innerText(),/回答正确/);
    assert.equal(await page.locator('.mistake-history li').count(),2,'重做结果页显示保留的历史作答');
    assert.equal(await page.evaluate(k=>state.mistakeRedoHistory[k].length,k),2);
    assert.equal(await page.evaluate(()=>mistakeCount()),1,'新一次正确作答后计为已订正');
    assert.deepEqual(await page.evaluate(k=>[state.answers[k],state.wrong[k]],k),originalAnswer,'订正记录与原卷分开保存');
    await page.click('[data-mistake-action=original][data-key="'+k+'"]');
    await page.waitForSelector('.ex-section-page');
    assert.equal(await page.locator('.ex-question[data-key="'+k+'"]').count(),1,'可返回对应真题原题');
    console.log('通过 错题年份、题型、状态及错次筛选；独立重做、判分、解析、订正历史和原卷隔离');
  }finally{
    await page.evaluate(data=>{for(const k of Object.keys(state))delete state[k];Object.assign(state,data);save();go('home');},original);
  }
}
