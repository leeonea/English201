(() => {
  const focusButton=document.getElementById('focus-mode');
  let learning=false,scrollTimer;
  const focus=()=>{
    const on=learning&&state.focusMode==='yes';
    document.body.classList.toggle('immersive',on);
    focusButton.hidden=!learning;
    focusButton.setAttribute('aria-pressed',String(on));
    focusButton.querySelector('span').textContent=on?'退出专注':'专注';
    document.body.style.setProperty('--dock-bottom',document.querySelector('.bottom-nav').offsetHeight+'px');
  };
  focusButton.onclick=()=>{
    state.focusMode=state.focusMode==='yes'?'no':'yes';
    focus();save();
  };
  window.studySurface=()=>{
    const main=document.getElementById('main');
    const active=!!main.querySelector('.ex-section-page,.ex-mock-page,.grammar-card,.vocab-round-question,.vocab-round-detail,.vocab-review-card,.mistake-choice');
    if(active!==learning){
      learning=active;focus();studyEnvironment(active);
    }
  };
  window.rememberStudy=(tab,fields)=>{
    const last=state.resumeStudy;
    const key=tab==='exam'?fields.year+'-'+fields.section:tab==='grammar'?fields.lesson:fields.source+'-'+fields.sourceId+'-'+fields.mode+'-'+fields.word;
    if(last?.tab===tab&&last.key===key)return;
    state.resumeStudy={tab,key,...fields};
    save();
  };
  window.finishStudy=(tab,source)=>{
    if(state.resumeStudy?.tab===tab&&state.resumeStudy.source===source){delete state.resumeStudy;save();}
  };
  window.capturePosition=()=>{
    clearTimeout(scrollTimer);
    const strip=document.querySelector('.ex-mock-steps');
    if(strip){
      const session=state.examSession;
      if(session&&!session.finished){
        session.y=Math.max(0,Math.round(scrollY));
        session.left=Math.max(0,strip.scrollLeft);
        save();
      }
      return;
    }
    const last=state.resumeStudy;
    if(!last||last.tab!==document.body.dataset.page||last.tab==='words')return;
    if(!document.querySelector(last.tab==='exam'?'.ex-section-page':'.grammar-card:not(.grammar-sentence-card)'))return;
    const y=Math.max(0,Math.round(scrollY));
    if(last.y!==y){last.y=y;save();}
  };
  window.addEventListener('scroll',()=>{
    if(state.resumeStudy?.tab!==document.body.dataset.page||state.resumeStudy.tab==='words')return;
    clearTimeout(scrollTimer);scrollTimer=setTimeout(capturePosition,550);
  },{passive:true});
  window.addEventListener('pagehide',capturePosition);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)capturePosition();});
  window.resumeInfo=()=>{
    const last=state.resumeStudy;
    if(last?.tab==='words')return {title:(last.source==='batch'?'学习新词':'复习单词')+' · '+last.word,tab:'words',arg:{resume:last}};
    if(last?.tab==='grammar')return {title:'语法 · '+last.title,tab:'grammar',arg:{resumeY:last.y}};
    const exam=last?.tab==='exam'?last:state.lastExam;
    const part=PAPERS.find(p=>p.year===exam?.year)?.sections[exam?.section];
    if(part)return {title:exam.year+' · '+part.title,tab:'exam',arg:{year:exam.year,section:exam.section,resumeY:exam.y}};
  };
  window.examScores=()=>{
    const scores={cloze:['完形填空',0,0],reading:['阅读理解',0,0],new:['新题型',0,0]};
    for(const paper of PAPERS)for(const s of paper.sections){
      const score=scores[s.type];if(!Array.isArray(score))continue;
      for(const q of s.questions){
        const k=paper.year+'-'+q.id;
        if(q.disputed||!state.checked?.[k]||!state.answers[k]||typeof state.wrong[k]!=='boolean')continue;
        score[1]++;if(!state.wrong[k])score[2]++;
      }
    }
    return Object.values(scores);
  };
  window.trends=scores=>{
    const week=[];
    for(let i=6;i>=0;i--){
      const d=new Date();d.setDate(d.getDate()-i);
      const day=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
      week.push({day,label:i?'日一二三四五六'[d.getDay()]:'今',sec:Math.max(0,Number(state.days[day]?.studySeconds)||0)});
    }
    const total=week.reduce((n,x)=>n+x.sec,0),peak=Math.max(60,...week.map(x=>x.sec));
    const duration=n=>n<60?n+' 秒':Math.floor(n/60)+' 分钟';
    const columns=week.map(({day,sec,label})=>`<div aria-label="${day}，${duration(sec)}"><small>${sec>=60?Math.floor(sec/60):sec?'&lt;1':'–'}</small><i style="height:${sec?Math.max(5,Math.round(58*sec/peak)):2}px"></i><span>${label}</span></div>`).join('');
    const rows=scores.map(([name,n,right])=>`<p><span>${name}</span><small>${n?right+' / '+n+' 题':'暂无作答'}</small><strong>${n?Math.round(100*right/n)+'%':'—'}</strong></p>`).join('');
    return `<section class="card trends"><div class="trend-title"><strong>近七天</strong><span>共 ${duration(total)}</span></div><div class="week-chart" aria-label="每日学习分钟数">${columns}</div><details><summary>按题型查看正确率</summary>${rows}<small>按原卷已核对的客观题统计，排除争议题。</small></details></section>`;
  };
})();
