(() => {
  const source=()=>state.wordSource==='extra'?'extra':'outline';
  const terms=()=>source()==='extra'?window.extraTerms():NETEM.filter(w=>!w.includes(' '));
  const reviewFor=w=>state.reviews['word:'+w]||state.reviews[w];
  const mastered=w=>!!reviewFor(w)?.mastered;
  const learned=w=>mastered(w)||!!(reviewFor(w)?.card?.reps);
  const saved=()=>Object.entries(state.book).filter(([k,b])=>b&&!window.isAutoBookEntry(b)&&(k.startsWith('word:')||!state.book['word:'+k])).map(([,b])=>b);
  window.savedWordCount=()=>saved().length;
  window.dailyWordList=limit=>{
    const counts=window.examWordCounts();
    const pending=saved().filter(b=>!mastered(b.word)&&!learned(b.word)&&b.meaning).sort((a,b)=>a.addedAt-b.addedAt).map(b=>b.word);
    const unfinished=Object.values(state.book).filter(b=>window.isAutoBookEntry(b)&&!learned(b.word)&&b.contexts?.some(c=>c.origin==='daily-new'&&(c.wordSource||'outline')===source())).map(b=>b.word);
    const fresh=terms().filter(w=>!state.book['word:'+w]&&!state.book[w]&&!learned(w));
    fresh.sort((a,b)=>(counts.get(b)||0)-(counts.get(a)||0));
    const pool=fresh.slice(0,Math.max(limit*4,80));
    for(let i=pool.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [pool[i],pool[j]]=[pool[j],pool[i]];
    }
    return [...new Set([...pending,...unfinished,...pool])].slice(0,limit);
  };
  window.meaningAt=r=>{
    const at=Number(r?.dueAt||0);
    return (r?.interval??r?.card?.scheduled_days)>0?new Date(at).setHours(0,0,0,0):at;
  };
  window.reviewAt=r=>Math.min(meaningAt(r),r?.spellDueAt||Infinity);
  window.spellFirst=r=>!!r?.spellDueAt&&r.spellDueAt<=meaningAt(r);
  window.reviewTime=r=>spellFirst(r)||!(r.interval??r.card.scheduled_days);
  window.reviewSchedule=()=>{
    const due=[],future=[],now=Date.now();
    for(const [key,r] of Object.entries(state.reviews)){
      if(!r?.card||r.mastered)continue;
      const word=key.replace(/^word:/,''),item=state.book['word:'+word]||state.book[word];
      if(!item||key===word&&state.reviews['word:'+word])continue;
      const at=reviewAt(r);
      if(Number.isFinite(at))(at<=now?due:future).push({word,at,r});
    }
    const order=(a,b)=>a.at-b.at||a.word.localeCompare(b.word);
    return {due:due.sort(order),future:future.sort(order)};
  };
  window.reviewDate=(at,withTime=false)=>{
    const date=new Date(at),today=new Date(),tomorrow=new Date();
    tomorrow.setDate(today.getDate()+1);
    const day=date.toDateString()===today.toDateString()?'今天':date.toDateString()===tomorrow.toDateString()?'明天':
      (date.getFullYear()===today.getFullYear()?'':date.getFullYear()+' 年 ')+(date.getMonth()+1)+' 月 '+date.getDate()+' 日';
    return day+(withTime?' '+String(date.getHours()).padStart(2,'0')+':'+String(date.getMinutes()).padStart(2,'0')+':'+String(date.getSeconds()).padStart(2,'0'):'');
  };
  window.reviewPanel=({due,future},resume)=>{
    const first=future[0],next=first?reviewDate(first.at,reviewTime(first.r)):'';
    const end=new Date();end.setHours(0,0,0,0);end.setDate(end.getDate()+8);
    const soon=future.filter(x=>x.at<end).length;
    const label=first?'下次复习 · '+next:due.length?'完成本次复习后更新安排':'新词全部过关后仍会安排复习';
    return `<section class="card review-plan" data-next-review="${first?.at||0}">
      <div class="review-title"><strong>复习安排</strong><span>已排期 ${due.length+future.length} 词</span></div>
      <div class="review-numbers"><div><b>${due.length}</b>现在待复习</div><div><b>${soon}</b>未来 7 天</div><div><b>${future.length-soon}</b>更晚</div></div>
      <p>${label}</p>
      ${due.length||resume?`<button class="btn" data-vocab-action="start-review">${resume?'继续复习':'开始复习'}</button>`:''}
      <details><summary>查看每个词的复习时间</summary>
        <p>新词全对，次日再测。答错一次，完成本组后 10 分钟巩固，多次答错提前到 5 分钟。拼写单独补练。错过时间，下次打开仍可继续。</p>
        <div class="review-list"></div>
      </details></section>`;
  };
  document.addEventListener('toggle',e=>{
    if(!e.target.matches('.review-plan details')||!e.target.open)return;
    const list=e.target.querySelector('.review-list'),{due,future}=reviewSchedule();
    const entries=due.concat(future);
    list.textContent=entries.length?'':'完成第一个词后，这里会显示复习时间。';
    let offset=0;
    const more=document.createElement('button');
    more.textContent='查看更多';
    const append=()=>{
      more.remove();
      list.insertAdjacentHTML('beforeend',entries.slice(offset,offset+30).map(({word,at,r},i)=>{
        const when=reviewDate(at,reviewTime(r));
        const result=['','忘记','模糊','记得','简单'][r.lastGrade]||'已学';
        return `<button data-vocab-action="lookup" data-word="${esc(word)}"><strong>${esc(word)}</strong><small>${spellFirst(r)?'补拼写':r.lastMistakes>1?'重点重学 · 错 '+Number(r.lastMistakes)+' 次':r.lastMistakes?'词义巩固':result} · 第 ${r.card.reps||1} 次记录</small><span>${offset+i<due.length?'已到期 · ':''}${when}</span></button>`;
      }).join(''));
      offset+=30;
      if(offset<entries.length)list.append(more);
    };
    more.onclick=append;append();
  },true);
  window.wordPlanPanel=()=>{
    const list=terms(),extra=source()==='extra', count=list.filter(learned).length;
    const pending=saved().filter(b=>!mastered(b.word)&&!learned(b.word)&&b.meaning).length;
    return `<section class="book-plan card"><div><label>当前词书<select id="word-source" aria-label="选择词书"><option value="outline">考研大纲</option><option value="extra" ${extra?'selected':''}>真题拓展</option></select></label><label>每日新词<input type="number" min="1" max="200" inputmode="numeric" data-vocab-select="daily" aria-label="每日新词数量" value="${Number(state.wordsNewDaily)||10}"></label><label>复习强度<select data-vocab-select="review-intensity" aria-label="复习强度"><option value="light" ${state.reviewIntensity==='light'?'selected':''}>轻量</option><option value="standard" ${!state.reviewIntensity||state.reviewIntensity==='standard'?'selected':''}>标准</option><option value="intense" ${state.reviewIntensity==='intense'?'selected':''}>强化</option></select></label></div>
    <p>${extra?'历年真题中的大纲外词汇':'大纲单词 · 另有 6 个短语可查'}<br>已学 ${count} / ${list.length} 词 · 生词本优先 ${pending} 词</p>
    <button class="btn" data-vocab-action="start-new">学习今日新词</button></section>`;
  };
  document.addEventListener('change',e=>{
    if(e.target.id!=='word-source')return;
    state.wordSource=e.target.value==='extra'?'extra':'outline';
    save();window.refreshDailyWords();
  });
})();
