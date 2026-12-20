(() => {
  'use strict';
  const typeName={cloze:'完形填空',reading:'阅读理解',new:'新题型',translation:'英译汉',writing:'作文'};
  const esc=x=>window.esc(String(x??'')),key=(y,id)=>y+'-'+id;
  let filters={year:'all',type:'all',status:'open',errors:'all'},active=null;
  const options=(q,s)=>q.options?.length?q.options:s.options||[];
  const answerIndex=(answer,opts)=>{
    const value=String(Array.isArray(answer)?answer[0]:answer??'').trim();
    if(/^[A-L]$/i.test(value))return value.toUpperCase().charCodeAt(0)-65;
    if(/^\d+$/.test(value))return Number(value);
    return opts.findIndex(x=>String(x).trim()===value);
  };
  const rows=()=>{
    const s=window.state||{},out=[];
    for(const p of window.PAPERS||[])for(const [si,sec] of (p.sections||[]).entries())for(const q of sec.questions||[]){
      const k=key(p.year,q.id),opts=options(q,sec);
      if(q.disputed||q.answer==null||opts.length<2||answerIndex(q.answer,opts)<0||answerIndex(q.answer,opts)>=opts.length)continue;
      const history=(s.attempts?.[k]||[]).filter(a=>a.checked&&typeof a.wrong==='boolean');
      const wrongAttempts=history.filter(a=>a.wrong);
      const currentWrong=!!(s.checked?.[k]&&s.wrong?.[k]);
      if(currentWrong&&!wrongAttempts.some(a=>a.answer===String(s.answers?.[k]??'')))wrongAttempts.push({answer:s.answers?.[k],time:0,wrong:true});
      const redo=s.mistakeRedoHistory?.[k]||[];
      const originalEvents=history.map(a=>({time:Number(a.time)||0,correct:!a.wrong}));
      if(s.checked?.[k]&&typeof s.wrong?.[k]==='boolean'&&!history.some(a=>a.answer===String(s.answers?.[k]??'')&&a.wrong===s.wrong[k]))originalEvents.push({time:0,correct:!s.wrong[k]});
      const latestOriginal=originalEvents.sort((a,b)=>b.time-a.time)[0];
      const latestRedo=(redo.filter(a=>typeof a.correct==='boolean').sort((a,b)=>Number(b.time)-Number(a.time))[0]);
      const latest=latestRedo&&Number(latestRedo.time)>=(latestOriginal?.time||0)?{time:Number(latestRedo.time),correct:latestRedo.correct}:latestOriginal;
      if(!wrongAttempts.length)continue;
      const errors=wrongAttempts.length+redo.filter(a=>a.correct===false).length;
      const corrected=!!latest?.correct;
      out.push({key:k,year:Number(p.year),id:q.id,section:sec,index:si,q,opts,errors,corrected,note:window.NOTES?.[k]||{}});
    }
    return out.sort((a,b)=>b.year-a.year||a.id-b.id);
  };
  const filtered=()=>rows().filter(x=>(filters.year==='all'||String(x.year)===filters.year)&&(filters.type==='all'||x.section.type===filters.type)&&(filters.status==='all'||(filters.status==='done'?x.corrected:!x.corrected))&&(filters.errors==='all'||(filters.errors==='3+'?x.errors>=3:x.errors===Number(filters.errors))));
  const filtersHTML=items=>'<div class="mistake-filters"><label>年份<select data-mistake-filter="year"><option value="all">全部年份</option>'+[...new Set(items.map(x=>x.year))].map(y=>`<option value="${y}" ${filters.year===String(y)?'selected':''}>${y} 年</option>`).join('')+'</select></label><label>题型<select data-mistake-filter="type"><option value="all">全部题型</option>'+Object.entries(typeName).filter(([t])=>items.some(x=>x.section.type===t)).map(([t,n])=>`<option value="${t}" ${filters.type===t?'selected':''}>${n}</option>`).join('')+'</select></label><label>状态<select data-mistake-filter="status"><option value="open" '+(filters.status==='open'?'selected':'')+'>待订正</option><option value="done" '+(filters.status==='done'?'selected':'')+'>已订正</option><option value="all" '+(filters.status==='all'?'selected':'')+'>全部</option></select></label><label>错误次数<select data-mistake-filter="errors"><option value="all">全部次数</option><option value="1" '+(filters.errors==='1'?'selected':'')+'>1 次</option><option value="2" '+(filters.errors==='2'?'selected':'')+'>2 次</option><option value="3+" '+(filters.errors==='3+'?'selected':'')+'>3 次及以上</option></select></label></div>';
  const listView=()=>{
    const all=rows(),items=filtered();
    return '<div class="mistakes-page"><header class="mistakes-head"><button type="button" data-mistake-action="back">‹ 真题</button><div><span class="ex-kicker">REVIEW · ENGLISH ONE</span><h1>错题复习</h1><p>'+all.filter(x=>!x.corrected).length+' 道待订正 · '+all.filter(x=>x.corrected).length+' 道已订正</p></div></header>'+filtersHTML(all)+(items.length?'<div class="mistakes-list">'+items.map(x=>'<article class="card mistake-row"><div><span class="mistake-meta">'+x.year+' · '+esc(typeName[x.section.type]||x.section.title)+' · 第 '+esc(x.id)+' 题</span><strong>'+esc(String(x.q.stem||x.q.prompt||x.q.text||x.section.title).slice(0,150))+'</strong><small>错误 '+x.errors+' 次 · '+(x.corrected?'已订正':'待订正')+'</small></div><div><button class="btn secondary" data-mistake-action="redo" data-key="'+esc(x.key)+'">重新作答</button><button data-mistake-action="original" data-key="'+esc(x.key)+'">查看原题</button></div></article>').join('')+'</div>':'<section class="card mistake-empty"><h2>'+ (all.length?'没有符合条件的题目':'错题本暂时为空')+'</h2><p>'+ (all.length?'调整筛选条件后再试。':'客观题提交错误答案后会自动出现在这里。2023 年第 33 题等争议题不计入错题。')+'</p></section>')+'</div>';
  };
  const redoView=item=>{
    const answer=active.answer,selected=answerIndex(answer,item.opts),result=active.result,history=window.state.mistakeRedoHistory?.[item.key]||[];
    const opts=item.opts.map((o,i)=>'<button type="button" class="mistake-choice '+(selected===i?'selected':'')+'" data-mistake-action="choose" data-index="'+i+'" '+(result?'disabled':'')+'><b>'+String.fromCharCode(65+i)+'</b><span>'+esc(o)+'</span></button>').join('');
    const text=item.section.text||item.section.passage;
    const passage=text?'<details class="mistake-text"><summary>查看本篇原文</summary><div>'+wordHTML(text,item.year+' · '+item.section.title)+'</div></details>':'';
    const note=item.note.explain||'暂无详细解析。';
    return '<div class="mistakes-page"><header class="mistakes-head"><button type="button" data-mistake-action="list">‹ 错题本</button><div><span class="ex-kicker">'+item.year+' · '+esc(typeName[item.section.type]||item.section.title)+'</span><h1>第 '+esc(item.id)+' 题</h1><p>独立重做记录不会覆盖原题作答</p></div></header><article class="card mistake-redo">'+passage+'<h2>'+esc(item.q.stem||item.q.prompt||item.q.text||'')+'</h2><div class="mistake-choices">'+opts+'</div>'+(result?'<section class="mistake-result '+(result.ok?'is-correct':'is-wrong')+'"><b>'+(result.ok?'回答正确':'回答错误')+' · 正确答案 '+esc(item.q.answer)+'</b><details open><summary>查看解析</summary><div>'+esc(note).replace(/\n/g,'<br>')+'</div></details></section>': '<button class="btn" data-mistake-action="submit" '+(answer==null?'disabled':'')+'>提交答案</button>')+(history.length?'<section class="mistake-history"><strong>独立重做记录</strong><ol>'+history.slice().reverse().map(a=>'<li><time>'+esc(new Date(a.time).toLocaleString())+'</time> · '+esc(a.answer)+' · '+(a.correct?'答对':'答错')+'</li>').join('')+'</ol></section>':'')+'<footer><button data-mistake-action="original" data-key="'+esc(item.key)+'">返回真题原题</button>'+(result?'<button data-mistake-action="list">完成</button>':'')+'</footer></article></div>';
  };
  window.mistakeCount=()=>rows().filter(x=>!x.corrected).length;
  window.backMistake=()=>{if(!active||!document.querySelector('.mistake-redo'))return false;active=null;view(listView());return true;};
  window.mistakeTotal=()=>rows().length;
  window.renderMistakes=()=>{active=null;filters={year:'all',type:'all',status:'open',errors:'all'};window.view(listView());};
  document.addEventListener('change',e=>{
    const el=e.target.closest('[data-mistake-filter]');if(!el)return;
    filters[el.dataset.mistakeFilter]=el.value;window.view(listView());
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-mistake-action]');if(!b)return;
    const action=b.dataset.mistakeAction;
    if(action==='back'||action==='list'){active=null;if(action==='back')window.go?.('exam');else window.view(listView());return;}
    if(action==='original'){
      const [year,id]=b.dataset.key.split('-'),item=rows().find(x=>x.key===b.dataset.key);
      if(item)window.go?.('exam',{year:Number(year),section:item.index,question:id});return;
    }
    if(action==='redo'){const item=rows().find(x=>x.key===b.dataset.key);if(item){active={key:item.key,answer:null,result:null};window.view(redoView(item));}return;}
    if(!active)return;
    const item=rows().find(x=>x.key===active.key);if(!item)return window.renderMistakes();
    if(action==='choose'){
      active.answer=String.fromCharCode(65+Number(b.dataset.index));
      document.querySelectorAll('.mistake-choice').forEach(el=>{el.classList.toggle('selected',el===b);el.setAttribute('aria-pressed',String(el===b));});
      document.querySelector('[data-mistake-action=submit]').disabled=false;
      window.answerHaptic();return;
    }
    if(action==='submit'){
      if(active.answer==null||active.result)return;
      const right=answerIndex(item.q.answer,item.opts)===answerIndex(active.answer,item.opts),s=window.state;
      s.mistakeRedoHistory||={};const history=s.mistakeRedoHistory[item.key]||[];
      history.push({time:Date.now(),answer:active.answer,correct:right});if(history.length>20)history.splice(0,history.length-20);
      s.mistakeRedoHistory[item.key]=history;active.result={ok:right};window.save?.();window.view(redoView(item));document.querySelector('.mistake-result')?.scrollIntoView({block:'center'});return;
    }
  });
})();
