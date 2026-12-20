(function () {
  'use strict';

  const esc = s => window.esc(String(s ?? ''));
  const state = () => window.state || {};
  const save = () => window.save && window.save();
  const papers = () => Array.isArray(window.PAPERS) ? window.PAPERS : [];
  const notes = () => window.NOTES || {};
  const key = (year, id) => year + '-' + id;
  const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
  const clockIcon=icon('M21 13a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM9 1.5h6M12 2v2m6 2 2-2M12 8v5l3 2');
  let timerHandle = null;
  let activeRoute = {};
  let speechToken = 0;
  let speechIndex = 0;
  let speechRows = [];
  let speechMode = '';
  let resumeMode = 'all';
  let speechDelay = null;
  let loopRow = null;
  let loopParagraph = false;
  let shadowMode = false;
  let readingPrefs = {font:16,line:1.95};
  let readingSaveTimer = null;
  try { readingPrefs={...readingPrefs,...JSON.parse(localStorage.getItem('examReadingPrefs')||'{}')}; } catch (_) {}
  const readingOptions=()=>state().readingOptions||(state().readingOptions={focusText:false,bilingual:false});
  const readingNotes=()=>state().readingNotes||(state().readingNotes={});
  const readingRecord=id=>readingNotes()[id]||{};
  const savedReading=()=>Object.values(readingNotes()).filter(x=>x&&(x.favorite||x.highlight||x.note));
  const wrongRoute=arg=>!!(arg?.wrong||arg?.mistakes);
  function navigate(arg) { if (window.go) window.go('exam', arg); else renderExam(arg); }

  function getPaper(year) {
    return papers().find(p => Number(p.year) === Number(year));
  }
  function getSections(year) {
    const p = getPaper(year);
    return p && Array.isArray(p.sections) ? p.sections : [];
  }
  function sectionName(section) {
    return section.title || ({reading:'阅读理解',cloze:'完形填空',new:'新题型',translation:'英译汉',writing:'写作'}[section.type] || '真题');
  }
  function listPage(arg) {
    const all = papers().slice().sort((a,b) => Number(b.year)-Number(a.year));
    const wrongOnly = wrongRoute(arg);
    const wrongCount = window.mistakeCount?.() ?? Object.values(state().wrong || {}).filter(Boolean).length;
    const list = wrongOnly ? all.map(p => ({...p, sections:p.sections.map((s,si) => ({
      ...s, questions:(s.questions || []).filter(q => state().wrong[key(p.year,q.id)])
    })).filter(s => s.questions.length)})).filter(p=>p.sections.length) : all;
    let html = '<div class="ex-page"><header class="ex-head"><div><span class="ex-kicker">ENGLISH · 201</span><h1>'+(wrongOnly?'错题复习':'真题练习')+'</h1><p>英语一 · 按年份或题型练习</p></div></header>';
    html += '<div class="ex-tools"><button class="ex-filter '+(!wrongOnly?'active':'')+'" data-action="years">全部真题 <b>'+all.length+'</b></button><button class="ex-filter '+(wrongOnly?'active':'')+'" data-action="wrong">错题本 <b>'+wrongCount+'</b></button><button class="ex-filter" data-action="reading-shelf">精读夹 <b>'+savedReading().length+'</b></button></div>';
    if (!wrongOnly) {
      html+='<div class="ex-types">'+Object.entries({cloze:'完形',reading:'阅读',new:'新题型',translation:'英译汉',small:'小作文',large:'大作文'}).map(([id,label])=>'<button data-action="type" data-type="'+id+'" class="ex-filter '+(arg?.type===id?'active':'')+'">'+label+'</button>').join('')+'</div>';
      if(arg?.type){
        html+=all.map(p=>p.sections.map((sec,i)=>(sec.type==='writing'?(Number(sec.questions[0]?.id)===51?'small':'large'):sec.type)===arg.type?'<button class="ex-section" data-question-id="'+esc(sec.questions[0]?.id)+'" data-action="open-section" data-year="'+esc(p.year)+'" data-section="'+i+'">'+esc(p.year)+' 年　'+esc(sec.title)+'　›</button>':'').join('')).join('');
        return window.view(html+'</div>');
      }
    }
    if (!all.length) html += '<section class="card ex-empty"><span class="ex-empty-icon">阅</span><h2>真题正在整理</h2><p>题库导入后，2010—2026 年各年份和题型会显示在这里。</p><button class="btn" data-action="open-me">前往我的页面导入题库</button></section>';
    if (wrongOnly && !list.length) html += '<section class="card ex-empty"><span class="ex-empty-icon">✓</span><h2>错题本暂时为空</h2><p>提交答案后，做错的题目会自动收录。</p></section>';
    html += list.map(p => {
      const qs = p.sections.reduce((n,s)=>n+(s.questions||[]).length,0);
      const answered = p.sections.reduce((n,s)=>n+(s.questions||[]).filter(q=>state().answers && state().answers[key(p.year,q.id)] != null && state().answers[key(p.year,q.id)] !== '').length,0);
      return '<article class="card ex-year"><button class="ex-year-main" data-action="open-year" data-year="'+esc(p.year)+'" data-wrong="'+(wrongOnly?'1':'0')+'"><span class="ex-year-cover"><i>'+esc(p.year)+'</i><small>ENGLISH<br>ONE</small></span><span class="ex-year-info"><strong>'+esc(p.year)+' 年考研英语一</strong><small>'+p.sections.length+' 个部分 · '+qs+' 道题</small><span class="ex-progress"><i><b style="width:'+ (qs?Math.min(100,answered/qs*100):0)+'%"></b></i><small>'+answered+'/'+qs+' 已完成</small></span></span><span class="ex-chevron">›</span></button></article>';
    }).join('');
    html += '</div>';
    window.view(html);
  }
  function yearPage(year, wrongOnly) {
    const paper = getPaper(year);
    if (!paper) return listPage({});
    const sections = paper.sections || [];
    const session=state().examSession;
    const ongoing=session?.year==year&&!session.finished;
    const sectionCards = sections.map((s,i)=>{
      const qs=s.questions||[];
      const done=qs.filter(q=>state().answers && state().answers[key(year,q.id)]!=null && state().answers[key(year,q.id)]!=='').length;
      const wrong=qs.filter(q=>state().wrong && state().wrong[key(year,q.id)]).length;
      if(wrongRoute(activeRoute) && !wrong)return '';
      return '<button class="ex-section" data-action="open-section" data-year="'+esc(year)+'" data-section="'+i+'" data-wrong="'+(wrongRoute(activeRoute)?'1':'0')+'"><span class="ex-section-type">'+esc(({reading:'阅读',cloze:'完形',new:'新题型',translation:'翻译',writing:'写作'}[s.type]||'练习'))+'</span><span class="ex-section-body"><strong>'+esc(sectionName(s))+'</strong><small>'+qs.length+' 道题　·　完成 '+done+'/'+qs.length+(wrong?'　·　错题 '+wrong:'')+'</small></span><span class="ex-chevron">›</span></button>';
    }).join('');
    window.view('<div class="ex-page"><button class="ex-back" data-action="list" data-wrong="'+(wrongRoute(activeRoute)?'1':'0')+'">‹ '+(wrongRoute(activeRoute)?'错题复习':'真题年份')+'</button><header class="ex-head ex-year-heading"><div><span class="ex-kicker">'+esc(year)+' · ENGLISH ONE</span><h1>'+esc(year)+' 年真题</h1><p>选择题型练习，或完成整套模拟。</p></div></header>'+(wrongRoute(activeRoute)?'':'<button class="ex-mock-banner" data-action="mock-intro" data-year="'+esc(year)+'"><span class="ex-mock-icon">'+clockIcon+'</span><span><strong>整套限时模拟</strong><small>'+(ongoing?(session.pausedAt?'已暂停':'进行中')+' · 剩余 '+formatClock(remainingSeconds(session)*1000):'180 分钟 · 全卷模拟')+'</small></span><b>'+(ongoing?'继续':'开始')+' ›</b></button>')+'<div class="ex-section-list">'+sectionCards+'</div></div>');
  }
  function readingShelf() {
    const entries=savedReading().sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
    const content=entries.length?entries.map(x=>'<article class="ex-reading-saved card"><div><small>'+esc(x.year)+' 年 · '+esc(sectionName(getSections(x.year)[Number(x.section)]||{}))+'</small><p>'+esc(paperText(x.sentence))+'</p>'+(x.note?'<blockquote>'+esc(x.note)+'</blockquote>':'')+'<span>'+[x.favorite?'已收藏':'',x.highlight?'重点':''].filter(Boolean).join(' · ')+'</span></div><button data-action="open-reading" data-reading-id="'+esc(x.id)+'" data-year="'+esc(x.year)+'" data-section="'+esc(x.section)+'">查看原文</button></article>').join(''):'<section class="card ex-empty"><span class="ex-empty-icon">阅</span><h2>精读夹暂时为空</h2><p>在真题原文中展开句子，可收藏、标记重点或记笔记。</p></section>';
    window.view('<div class="ex-page"><button class="ex-back" data-action="list">‹ 真题</button><header class="ex-head"><div><span class="ex-kicker">READING NOTES</span><h1>精读夹</h1><p>收藏句子、重点和个人笔记</p></div></header>'+content+'</div>');
  }
  function mockIntro(year) {
    const p=getPaper(year); if(!p)return listPage({});
    const num=(p.sections||[]).reduce((n,s)=>n+(s.questions||[]).length,0);
    window.view('<div class="ex-page"><button class="ex-back" data-action="open-year" data-year="'+esc(year)+'">‹ '+esc(year)+' 年真题</button><section class="card ex-intro"><span class="ex-kicker">FULL PAPER · '+esc(year)+'</span><h1>整套限时模拟</h1><p>按照考试节奏独立完成整套试题。中途有事请先点「暂停」。直接离开会继续计时。</p><div class="ex-intro-stats"><span><strong>'+p.sections.length+'</strong><small>个部分</small></span><span><strong>'+num+'</strong><small>道试题</small></span><span><strong>180</strong><small>分钟</small></span></div><div class="ex-hint">作答会自动保存。提交后可查看答案、解析与错题记录。</div><button class="btn ex-start" data-action="start-mock" data-year="'+esc(year)+'">开始模拟 <span>→</span></button></section></div>');
  }
  function remainingSeconds(session,now=Date.now()){
    const elapsed=(session.pausedAt||now)-session.startedAt-(session.pausedMs||0);
    return Math.max(0,10800-Math.floor(Math.max(0,elapsed)/1000));
  }
  function mockPage(year, index) {
    const sections=getSections(year);
    if(!sections.length)return listPage({});
    const session=state().examSession || {};
    const max=Math.max(0,sections.length-1), i=Math.max(0,Math.min(Number(index)||0,max));
    const sec=sections[i];
    const remaining=remainingSeconds(session);
    if(!remaining&&!session.pausedAt)return submitMock(year);
    if(session.section!==i)session.y=0;
    activeRoute.section=session.section=i;
    save();
    const time=formatClock(remaining*1000);
    if(session.pausedAt){
      const count=Object.values(session.answers).filter(a=>String(a).trim()).length;
      return window.view('<div class="ex-page ex-mock-paused"><button class="ex-back" data-action="open-year" data-year="'+esc(year)+'">‹ '+esc(year)+' 年真题</button><section class="card ex-intro"><span class="ex-kicker">'+esc(year)+' 年 · '+esc(sectionName(sec))+'</span><h1>模考已暂停</h1><p>已作答 '+count+' 题，答案和草稿已保存。</p><div class="ex-hint">剩余时间 <strong>'+time+'</strong></div><button class="btn ex-start" data-action="resume-mock" data-year="'+esc(year)+'">继续模拟</button></section></div>');
    }
    const items=sections.map((s,j)=>'<button class="ex-mock-step '+(i===j?'current':'')+'" data-action="mock-section" data-year="'+esc(year)+'" data-section="'+j+'"><span>'+String(j+1).padStart(2,'0')+'</span><small>'+esc(sectionName(s))+'</small></button>').join('');
    const content=sectionContent(year,sec,i,{mock:true,remaining});
    window.view('<div class="ex-page ex-mock-page"><div class="ex-mock-top"><button class="ex-back" data-action="open-year" data-year="'+esc(year)+'">‹ '+esc(year)+' 年</button><span class="ex-countdown">'+clockIcon+'<span data-countdown="'+remaining+'">'+time+'</span></span></div><div class="ex-mock-steps">'+items+'</div>'+content+'<div class="ex-mock-nav"><button class="btn secondary" data-action="mock-section" data-year="'+esc(year)+'" data-section="'+Math.max(0,i-1)+'" '+(i===0?'disabled':'')+'>上一部分</button>'+(i<max?'<button class="btn" data-action="mock-section" data-year="'+esc(year)+'" data-section="'+(i+1)+'">下一部分 →</button>':'<button class="btn" data-action="submit-mock" data-year="'+esc(year)+'">提交整套试卷</button>')+'</div></div>');
    const strip=document.querySelector('.ex-mock-steps');
    strip.scrollLeft=session.left||0;
    const bounds=strip.getBoundingClientRect(),current=strip.querySelector('.current').getBoundingClientRect();
    strip.scrollLeft+=Math.min(0,current.left-bounds.left)+Math.max(0,current.right-bounds.right);
    window.scrollTo(0,session.y||0);
    startCountdown();
  }
  function startCountdown() {
    clearInterval(timerHandle);
    timerHandle=setInterval(()=>{
      const el=document.querySelector('[data-countdown]');
      if(!el){clearInterval(timerHandle);return;}
      const now=remainingSeconds(state().examSession);
      el.dataset.countdown=now;
      el.textContent=formatClock(now*1000);
      if(!now){clearInterval(timerHandle); submitMock(state().examSession.year);}
    },1000);
  }
  function formatClock(ms) {
    const sec=Math.floor(Math.max(0,ms)/1000);
    return String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
  }
  function startPageClock() {
    clearInterval(timerHandle);
    const update=()=>document.querySelectorAll('[data-section-clock]').forEach(el=>{
      const t=(state().sectionTimer||{})[el.dataset.sectionClock];
      if(t&&t.startedAt)el.textContent=formatClock((t.elapsed||0)+Date.now()-t.startedAt);
    });
    update(); timerHandle=setInterval(update,1000);
  }
  function sectionContent(year, section, index, opts={}) {
    const allQuestions=section.questions||[], checkedMap=state().checked||{};
    const qs=opts.wrong ? allQuestions.filter(q=>state().wrong&&state().wrong[key(year,q.id)]) : allQuestions;
    const isChecked=!opts.mock && !opts.wrong && qs.some(q=>checkedMap[key(year,q.id)]);
    const source=year+' · '+sectionName(section);
    const text=section.text||section.passage||'';
    const passageTranslation=!opts.mock?notes()[key(year,allQuestions[0]?.id)]?.passage||(section.type==='writing'?window.writingTask(year,allQuestions[0]?.id):''):'';
    const options=readingOptions();
    const textHTML=text ? '<article class="ex-passage card"><div class="ex-passage-head"><span>PASSAGE</span><strong>'+esc(sectionName(section))+'</strong>'+(opts.mock?'':'<button data-action="reading-shelf">精读夹 '+savedReading().length+'</button>')+'<button '+(!passageTranslation?'hidden':'')+' aria-expanded="false" data-action="toggle-translation" data-year="'+esc(year)+'" data-section="'+index+'">查看整篇译文</button></div><div class="ex-passage-note" id="ex-passage-note">'+(passageTranslation ? '<p>'+esc(passageTranslation).replace(/\n/g,'<br>')+'</p>' : '')+'</div><div class="ex-reading-tools" '+(section.type==='writing'||opts.mock?'hidden':'')+'><button data-action="play-passage">▶ 逐句朗读</button><button data-action="pause-passage" disabled>Ⅱ 暂停</button><button data-action="shadow-toggle" aria-pressed="false">跟读停顿 关闭</button><span class="ex-reading-scale"><button data-action="font-down" aria-label="减小字号">A−</button><button data-action="font-up" aria-label="增大字号">A＋</button><button data-action="line-down" aria-label="减小行距">↕−</button><button data-action="line-up" aria-label="增大行距">↕＋</button></span><details class="ex-reading-options"><summary>精读设置</summary><div><button data-action="focus-text" aria-pressed="'+!!options.focusText+'">'+(options.focusText?'显示题目':'只看原文')+'</button><button data-action="bilingual" aria-pressed="'+!!options.bilingual+'">'+(options.bilingual?'隐藏译文':'双语对照')+'</button></div></details></div><div class="ex-passage-text" style="--read-font:'+readingPrefs.font+'px;--read-line:'+readingPrefs.line+'">'+passageHTML(text,source,passageTranslation,section.type,year,index)+'</div></article>' : '';
    const optionBank=section.type==='new'&&section.options&&section.options.length
      ? '<section class="ex-option-bank card"><div class="ex-bank-heading"><div><span class="ex-kicker">PARAGRAPH BANK</span><h2>候选段落</h2></div><small>'+section.options.length+' 个选项 · 每项只展示一次</small></div>'+section.options.map((option,i)=>'<article class="ex-bank-option"><span class="ex-bank-letter">'+String.fromCharCode(65+i)+'</span><div>'+studyTextHTML(String(option).replace(/^[A-Z][.、)）]\s*/i,''),source+' · 选项 '+String.fromCharCode(65+i),'','段落选项')+'</div></article>').join('')+'</section>'
      : '';
    const image=section.image ? '<div class="ex-image card"><img src="'+esc(section.image)+'" alt="'+esc(section.title||'写作题图片')+'"></div>' : '';
    const qHTML=qs.map((q,qi)=>questionHTML(year,section,q,qi,index,isChecked,!!opts.wrong)).join('');
    const submit=!opts.mock&&qs.length ? '<button class="btn ex-submit" data-action="submit-section" data-year="'+esc(year)+'" data-section="'+index+'">'+(qs.some(q=>q.answer)?'核对答案':'查看参考内容')+' <span>→</span></button>' : '';
    const timer=state().sectionTimer && state().sectionTimer[key(year,index)];
    const elapsed=timer ? (timer.elapsed||0)+(timer.startedAt?Date.now()-timer.startedAt:0) : 0;
    const clock=!opts.mock ? '<button class="ex-practice-timer" data-action="toggle-timer" data-year="'+esc(year)+'" data-section="'+index+'">'+clockIcon+'<span data-section-clock="'+esc(key(year,index))+'">'+(timer ? formatClock(elapsed):'开始计时')+'</span></button>' : '';
    return '<section class="ex-section-page"><div class="ex-section-title"><div><span class="ex-kicker">'+esc(year)+' · '+esc(section.type||'PRACTICE').toUpperCase()+'</span><h1>'+esc(sectionName(section))+'</h1><p>'+(opts.mock?'模拟中 · 作答自动保存':section.type==='writing'?'点题目查词，草稿自动保存':section.type==='translation'?'点句子查词，译文自动保存':section.type==='new'?'点句子查词，选择对应段落':'点句子看译文，点字母作答')+'</p></div><div class="ex-section-meta">'+clock+'<span>'+qs.length+' 题</span></div></div><nav class="ex-jump" aria-label="试题导航"><button data-action="to-text" aria-current="true">'+icon('M2.5 4.5Q7 3 12 6v14Q7 17 2.5 18.5ZM21.5 4.5Q17 3 12 6v14q5-3 9.5-1.5Z')+'原文</button>'+(opts.mock?'<button data-action="pause-mock" data-year="'+esc(year)+'">'+icon('M9 5v14M15 5v14')+'暂停</button>':'')+'<button data-action="to-questions" aria-current="false">'+icon('M13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8M9 15l1-4 9-9 3 3-9 9-4 1ZM17 4l3 3')+'答题</button></nav>'+textHTML+optionBank+image+'<div class="ex-questions">'+qHTML+'</div>'+submit+'</section>';
  }
  function sentenceParts(text) {
    const source=String(text||'');
    if(Object.prototype.hasOwnProperty.call(window.SUPPLEMENT||{},source.trim()))return [source];
    const sentences=typeof window.splitEnglish==='function'?window.splitEnglish(source):[source];
    if(!Array.isArray(sentences))return [source];
    const parts=[];let cursor=0;
    for(const sentence of sentences){
      if(!sentence)continue;
      const index=source.indexOf(sentence,cursor);
      if(index<cursor)return [source];
      if(index>cursor)parts.push(source.slice(cursor,index));
      parts.push(sentence);cursor=index+sentence.length;
    }
    if(cursor<source.length)parts.push(source.slice(cursor));
    return parts.join('')===source?parts:[source];
  }
  function readingParts(text){
    const rows=[];
    for(const textPart of sentenceParts(text)){
      const previous=rows[rows.length-1];
      if(!textPart.trim()&&previous){previous.text+=textPart;continue;}
      const part=textPart.trim();
      // 旧笔记按切分位置编号，合并姓名缩写后仍保留原位置。
      if(previous&&(/\b(?:[A-Z]|Mr|Mrs|Dr|Ms|St|tumblr)\.\s*$/.test(previous.text)||/\d\.$/.test(previous.text)&&/^\d/.test(part)||/^— /.test(part)&&/— .+\?\s*$/.test(previous.text))){
        previous.text+=textPart;
        previous.count++;
        continue;
      }
      let value=textPart;
      if(previous&&/^["”’]⟧$/.test(part)){
        previous.text+=textPart;
        previous.count++;
        continue;
      }
      if(previous&&part.startsWith('⟧')){
        previous.text+='⟧';
        value=value.replace('⟧','');
      }
      rows.push({text:value,count:part?1:0});
    }
    return rows.flatMap(({text,count})=>{
      const end=text.indexOf('.⟧ ');
      if(end<0)return [{text,count}];
      return [{text:text.slice(0,end+3),count:1},{text:text.slice(end+3),count:count-1}];
    });
  }
  function tokensHTML(sentence,source) {
    const words=window.wordTokens(sentence);
    return '<span class="word-sentence" data-sentence="'+esc(sentence)+'">'+words.map(word=>'<button type="button" class="word-hit" data-word="'+esc(word)+'" data-source="'+esc(source)+'">'+esc(word)+'</button>').join(' ')+'</span>';
  }
  function studySentence(text,source,{translation='',label='句子译文',readingId=''}={}) {
    const sentence=String(text||'').trim();
    if(!sentence)return '';
    if(!/[A-Za-z]/.test(sentence))return esc(sentence);
    const pairs=window.PAPER_ZH?.[key(activeRoute.year,activeRoute.section)];
    const exactTranslation=(readingId||label==='段落选项'?pairs?.[sentence]:'')||
      (label==='写作要求'?window.WRITING_ZH?.[sentence]:'')||window.SENTENCE_ZH?.[sentence]||window.SUPPLEMENT?.[sentence];
    const matched=typeof exactTranslation==='string'&&exactTranslation;
    const result=matched?{text:matched,state:'sentence'}:translation?{text:translation,label,state:'item'}:{text:'此处没有逐句译文，可逐词查阅释义和发音。',state:'missing'};
    const reading=esc(sentence).replace(/⟦\s*(\(\d+\))\s*([^⟧]+)⟧/g,'<b class="ex-segment-number">$1</b> <u class="ex-segment">$2</u>');
    const saved=readingId?readingRecord(readingId):{};
    const tools='<div class="ex-action-tools"><button class="ex-analyze" data-action="analyze-sentence" data-sentence="'+esc(sentence)+'" data-source="'+esc(source)+'">句法线索</button><button class="ex-analyze" data-action="listen" data-sentence="'+esc(sentence)+'">朗读</button><button class="ex-analyze ex-loop-button" data-action="loop-sentence" data-sentence="'+esc(sentence)+'" aria-pressed="false">循环</button>'+(readingId?'<button class="ex-analyze" data-action="reading-favorite" data-reading-id="'+esc(readingId)+'" aria-pressed="'+!!saved.favorite+'">'+(saved.favorite?'已收藏':'收藏')+'</button><button class="ex-analyze" data-action="reading-highlight" data-reading-id="'+esc(readingId)+'" aria-pressed="'+!!saved.highlight+'">'+(saved.highlight?'取消重点':'标重点')+'</button><button class="ex-analyze" data-action="reading-note" data-reading-id="'+esc(readingId)+'">'+(saved.note?'编辑笔记':'记笔记')+'</button>':'')+'</div>'+(readingId?'<label class="ex-reading-note" '+(saved.note?'':'hidden')+'><span>个人笔记</span><textarea data-reading-note="'+esc(readingId)+'" maxlength="1000" placeholder="记下这句话的理解或疑问">'+esc(saved.note||'')+'</textarea></label>':'');
    const detail='<div class="ex-actions"><details class="ex-translate" data-translation-state="'+result.state+'"><summary class="ex-visually-hidden">句子译文与逐词释义</summary><div class="ex-translation-body">'+(result.label==='写作要求' ? '<small class="ex-translation-note">'+esc(result.label)+'</small>':'')+'<div class="ex-translation-text">'+esc(result.text).replace(/\n/g,'<br>')+'</div>'+'<div class="ex-word-list"><span class="ex-word-label">词汇拆分</span>'+tokensHTML(sentence,source)+'</div>'+tools+'</div></details></div>';
    return '<div class="ex-sentence '+(saved.favorite?'is-favorite ':'')+(saved.highlight?'is-highlighted':'')+'" data-sentence-row data-reading-id="'+esc(readingId)+'" data-sentence="'+esc(sentence)+'"><span class="ex-sentence-source" role="button" tabindex="0" data-action="toggle-study" aria-expanded="false">'+reading+'</span>'+detail+'</div>';
  }
  function studyTextHTML(text,source,translation='',label='题目译文') {
    const parts=label==='段落选项'?readingParts(text).map(p=>p.text):sentenceParts(text);
    const count=parts.filter(p=>p.trim()).length;
    const pieces=String(translation||'').match(/[^。！？!?]+[。！？!?]+[”’"]*/g)||[];
    const split=pieces.length===count&&pieces.join('').replace(/\s/g,'')===String(translation).replace(/\s/g,'');
    let index=0;
    const body=translation&&count>1&&!split?studySentence(text,source,{translation,label}):parts.map(part=>
      part.trim()?studySentence(part,source,{translation:split?pieces[index++]:translation,label}):esc(part)
    ).join('');
    return '<div class="ex-study-component" data-translation-available="'+(translation?'true':'false')+'">'+body+'</div>';
  }
  function passageHTML(text,source,translation='',type='',year='',sectionIndex=0) {
    const paragraphs=String(text).split(/\n+/).filter(x=>x.trim());
    let sentenceId=0;
    return paragraphs.map((line,i)=>{
      const parts=type==='new'||type==='translation'?readingParts(line):sentenceParts(line).map(text=>({text,count:text.trim()?1:0}));
      const body=parts.map(({text,count})=>{
        const ids=Array.from({length:count},()=>year+'-'+sectionIndex+'-'+sentenceId++);
        if(!text.trim())return esc(text);
        const id=ids.find(k=>k===activeRoute.readingId)||ids.find(k=>readingNotes()[k])||ids[0]||year+'-'+sectionIndex+'-'+(sentenceId-1)+'-b';
        const row=studySentence(text,source,{translation:type==='writing'?translation:'',label:type==='writing'?'写作要求':'句子译文',readingId:id});
        return row+(text.match(/\s+$/)?.[0]||'');
      }).join('');
      return '<div class="ex-paper-paragraph" data-paragraph-id="'+esc(year+'-'+sectionIndex+'-'+i)+'" data-paragraph-source="'+esc(line)+'"><div class="ex-paragraph-tools"><button class="ex-paragraph-loop" data-action="loop-paragraph" aria-pressed="false">循环本段</button></div>'+body+'</div>';
    }).join('');
  }
  function questionTranslations(text,options) {
    const result={stem:'',options:{}};let current='stem';
    String(text||'').split(/\n/).forEach(line=>{
      const match=line.match(/^\s*([A-H])\s*[).、）]\s*(.*)$/);
      if(match){current=match[1];result.options[current]=match[2]||'';}
      else if(line.trim()){if(current==='stem')result.stem+=(result.stem?' ':'')+line.trim();else result.options[current]+=' '+line.trim();}
    });
    return result;
  }
  function questionHTML(year, section, q, qi, sectionIndex, checked, fresh) {
    const id=q.id ?? qi+1, k=key(year,id), ans=activeRoute.mock?state().examSession.answers?.[k]:fresh?'':state().answers?.[k];
    const note=notes()[k]||{};
    const opts=q.options && q.options.length ? q.options : section.options;
    checked=!!(checked && state().checked && state().checked[k]);
    const stem=q.stem||q.prompt||q.text||'';
    const translations=questionTranslations(note.translation);
    let body='';
    if(section.type==='new' && section.options && section.options.length) {
      body='<label class="ex-answer-label" for="ex-choice-'+esc(k)+'">选择对应段落</label><select class="ex-new-select" id="ex-choice-'+esc(k)+'" data-choice="'+esc(k)+'" aria-label="第 '+esc(id)+' 题对应的候选段落"><option value="">请选择</option>'+section.options.map((_,i)=>'<option value="'+String.fromCharCode(65+i)+'" '+(String(ans)===String.fromCharCode(65+i)?'selected':'')+'>'+String.fromCharCode(65+i)+' 段落</option>').join('')+'</select>';
    } else if(opts && opts.length) {
      body='<div class="ex-options"><div class="ex-option-hint">点句子看译文和词汇；点字母选择答案</div>'+opts.map((o,i)=>{
        const letter=String.fromCharCode(65+i), selected=String(ans)===letter || String(ans)===String(i) || String(ans)===String(o);
        const correct=checked && !q.disputed && answerIndex(q.answer,opts)===i;
        const optionText=String(o).replace(/^[A-Z][.、)）]\s*/i,'');
        const optionSource=year+' · '+sectionName(section)+' · 第 '+id+' 题，选项 '+letter;
        const term=optionText.trim().toLowerCase();
        const meaning=section.type==='cloze'?(window.DICT[window.FORMS[term]||term]||window.DICT[term])?.[0]:'';
        const optionHTML=studyTextHTML(optionText,optionSource,translations.options[letter]||meaning||'','选项译文');
        const result=checked&&correct?'<b class="ex-result-mark">✓</b>':checked&&!q.disputed&&selected?'<b class="ex-result-mark">×</b>':'';
        return '<article class="ex-option '+(selected?'selected':'')+' '+(checked&&!q.disputed&&selected?(correct?'correct':'incorrect'):'')+'"><div class="ex-option-content"><div class="ex-option-text">'+optionHTML+'</div></div><button type="button" class="ex-option-pick" data-action="choose" data-key="'+esc(k)+'" data-value="'+letter+'" aria-pressed="'+selected+'"><span class="ex-letter">'+letter+'</span><span class="ex-pick-label">'+(selected?'已选择':'选择此项')+'</span>'+result+'</button></article>';
      }).join('')+'</div>';
    } else {
      body='<label class="ex-answer-label">我的作答</label><textarea class="ex-writing" data-answer="'+esc(k)+'" placeholder="'+(section.type==='writing'?'在这里写下你的作文，内容会自动保存…':'写下你的译文，内容会自动保存…')+'">'+esc(ans||'')+'</textarea><div class="ex-writing-tools"><span>已保存到本机</span><button data-action="copy-prompt" data-year="'+esc(year)+'" data-section="'+sectionIndex+'" data-id="'+esc(id)+'">复制 AI 批改内容</button></div>';
    }
    let explanation='';
    if(!activeRoute.mock) {
      const correct=answerIndex(q.answer,opts);
      const selected=answerIndex(ans,opts);
      const reference=note.reference?'<p><b>'+(section.type==='writing'?'参考范文':'参考译文')+'</b><br>'+esc(note.reference).replace(/\n/g,'<br>')+'</p>':'';
      const label=q.disputed?'争议题 · A、B 均有来源，不计错':correct<0?'参考内容':checked&&selected===correct?'回答正确':'参考答案 '+esc(q.answer);
      explanation='<div class="ex-explanation '+(checked&&correct>=0&&selected===correct?'good':'')+'"><div class="ex-explain-label">'+label+'</div>'+reference+
        (note.explain?'<details><summary>查看详细解析</summary><p>'+esc(note.explain).replace(/\n/g,'<br>')+'</p></details>':'')+'</div>';
    }
    if(!activeRoute.mock){
      const tools='<div class="attempt-tools">'+'<button data-action="show-note" '+(checked?'hidden':'')+'>查看解析</button>'+(!opts?.length?'<button data-progress="save-one">保存本次作答</button>':'')+'<button data-progress="attempts">作答记录</button><button data-progress="reset-one">重置本题</button></div>';
      explanation=tools+'<div class="attempt-list" hidden></div>'+(checked?explanation:'')+'<template>'+explanation.replace('回答正确','参考答案 '+esc(q.answer||''))+'</template>';
    }
    return '<article data-key="'+esc(k)+'" class="ex-question card" data-question-id="'+esc(id)+'"><div class="ex-question-head"><span class="ex-q-number">'+esc(id)+'</span><span class="ex-q-type">'+esc(sectionName(section))+'</span>'+(state().wrong&&state().wrong[k]?'<span class="ex-wrong-tag">错题</span>':'')+'</div>'+(stem?'<div class="ex-stem">'+studyTextHTML(stem,year+' · '+sectionName(section)+' · 第 '+id+' 题',section.type==='translation'?note.reference:translations.stem,'题干译文')+'</div>':'') +body+(note.translation&&!activeRoute.mock&&!stem&&!opts?.length?'<details class="ex-translate"><summary>参考翻译</summary>'+esc(note.translation).replace(/\n/g,'<br>')+'</details>':'')+explanation+'</article>';
  }
  function answerIndex(answer, opts) {
    if(answer==null||!opts)return -1;
    if(Array.isArray(answer))answer=answer[0];
    const a=String(answer).trim();
    if(/^[A-Z]$/i.test(a)){const i=a.toUpperCase().charCodeAt(0)-65;return i<opts.length?i:-1;}
    if(/^\d+$/.test(a)&&Number(a)>=0&&Number(a)<opts.length)return Number(a);
    return opts.findIndex(o=>String(o).trim()===a);
  }
  function answerLabel(answer, opts) {
    const i=answerIndex(answer,opts);
    return i>=0 ? String.fromCharCode(65+i)+(opts&&opts[i]?'　'+String(opts[i]).replace(/^[A-Z][.、)）]\s*/i,''):'') : String(answer);
  }
  function stopReading() {
    speechToken++;
    clearTimeout(speechDelay);
    speechDelay=null;
    window.stopVoice?.();
    if (!window.stopVoice) window.Android?.stopSpeech?.();
    document.querySelectorAll('.ex-sentence.playing').forEach(row=>row.classList.remove('playing'));
    document.querySelectorAll('[data-action="pause-passage"],[data-action="resume-passage"]').forEach(button=>{button.disabled=true;button.dataset.action='pause-passage';button.textContent='Ⅱ 暂停';});
    document.querySelectorAll('.ex-loop-button').forEach(button=>{button.setAttribute('aria-pressed','false');button.textContent='循环';});
    document.querySelectorAll('.ex-paragraph-loop').forEach(button=>{button.setAttribute('aria-pressed','false');button.textContent='循环本段';});
    loopRow?.classList.remove('is-looping');loopParagraph=false;loopRow=null;
    speechMode='';
  }
  function pauseReading() {
    if(speechMode!=='all')return;
    speechToken++;
    clearTimeout(speechDelay);speechDelay=null;
    window.stopVoice?.();
    if(!window.stopVoice)window.Android?.stopSpeech?.();
    resumeMode='all';speechMode='paused';
    const button=document.querySelector('[data-action="pause-passage"]');
    if(button){button.dataset.action='resume-passage';button.textContent='▶ 继续';button.disabled=false;}
  }
  function speak(text, done) {
    if (typeof window.say==='function') window.say(text,done);
    else {
      window.Android?.speak?.(text);
      if(done)setTimeout(done,Math.max(900,String(text).length*55));
    }
  }
  function playAt(index, token=speechToken) {
    if (token!==speechToken || !speechRows.length || index>=speechRows.length) { if(token===speechToken)stopReading(); return; }
    speechIndex=index;
    const row=speechRows[index];
    document.querySelectorAll('.ex-sentence.playing').forEach(el=>el.classList.remove('playing'));
    row.classList.add('playing');
    if(speechMode==='all'&&index>0)row.scrollIntoView({block:'center'});
    if (speechMode==='all') document.querySelector('[data-action="pause-passage"]')?.removeAttribute('disabled');
    if (speechMode==='loop') {
      speak(row.dataset.sentence,ok=>{if(token!==speechToken)return;if(ok===false){stopReading();return;}if(speechMode==='loop')playAt(loopParagraph?(index+1)%speechRows.length:index,token);});
      return;
    }
    speak(row.dataset.sentence,ok=>{
      if(token!==speechToken)return;
      if(ok===false){stopReading();return;}
      if(speechMode==='single'){row.classList.remove('playing');speechMode='';return;}
      if(shadowMode){speechDelay=setTimeout(()=>playAt(index+1,token),2500);return;}
      playAt(index+1,token);
    });
  }
  function startReading(mode, row, rows) {
    stopReading();
    speechToken++;
    speechMode=mode;
    speechRows=rows||Array.from(document.querySelectorAll('.ex-passage-text [data-sentence-row]'));
    if(row&&!rows)speechRows=[row];
    if(!speechRows.length)return;
    speechIndex=0;
    if(mode==='loop'){loopRow=row;loopParagraph=!!rows;const loopButton=row?.querySelector(loopParagraph?'.ex-paragraph-loop':'.ex-loop-button');row?.classList.toggle('is-looping',loopParagraph);if(loopButton){loopButton.setAttribute('aria-pressed','true');loopButton.textContent=loopParagraph?'停止本段':'停止循环';}}
    const pause=document.querySelector('[data-action="pause-passage"]');
    if(pause&&mode==='all')pause.disabled=false;
    playAt(0,speechToken);
  }
  function adjustReading(action) {
    if(action==='font-up')readingPrefs.font=Math.min(24,readingPrefs.font+1);
    if(action==='font-down')readingPrefs.font=Math.max(13,readingPrefs.font-1);
    if(action==='line-up')readingPrefs.line=Math.min(2.6,+(readingPrefs.line+.15).toFixed(2));
    if(action==='line-down')readingPrefs.line=Math.max(1.45,+(readingPrefs.line-.15).toFixed(2));
    localStorage.setItem('examReadingPrefs',JSON.stringify(readingPrefs));
    document.querySelectorAll('.ex-passage-text').forEach(el=>{el.style.setProperty('--read-font',readingPrefs.font+'px');el.style.setProperty('--read-line',readingPrefs.line);});
  }
  function updateJump(){
    const bar=document.querySelector('.ex-jump');
    if(!bar)return;
    const questions=document.querySelector('.ex-questions');
    const active=questions.offsetHeight>0&&(questions.getBoundingClientRect().top<=bar.getBoundingClientRect().bottom+20||scrollY+innerHeight>=document.documentElement.scrollHeight-2);
    if(bar.lastElementChild.getAttribute('aria-current')===String(active))return;
    bar.firstElementChild.setAttribute('aria-current',String(!active));
    bar.lastElementChild.setAttribute('aria-current',String(active));
  }
  window.addEventListener('scroll',updateJump,{passive:true});
  function showTextOnly(page,on){
    page.classList.toggle('is-text-only',on);
    const button=page.querySelector('[data-action=focus-text]');
    if(button){button.setAttribute('aria-pressed',String(on));button.textContent=on?'显示题目':'只看原文';}
  }
  function applyReadingOptions(){

    const page=document.querySelector('.ex-section-page');if(!page)return;
    const options=readingOptions(),section=getSections(activeRoute.year)[Number(activeRoute.section)],readable=!!page.querySelector('.ex-passage')&&section?.type!=='writing';
    showTextOnly(page,!!options.focusText&&readable&&!activeRoute.question);
    page.classList.toggle('is-bilingual',!!options.bilingual&&readable);
    page.querySelectorAll('.ex-passage-text .ex-sentence,.ex-option-bank .ex-sentence').forEach(row=>{
      const source=row.querySelector('.ex-sentence-source'),detail=row.querySelector('details.ex-translate');
      if(!source||!detail)return;
      detail.open=!!options.bilingual&&readable&&detail.dataset.translationState==='sentence';source.setAttribute('aria-expanded','false');
      row.classList.remove('is-expanded');
    });
  }
  function openReading(id){
    const record=readingRecord(id);if(!record.year&&record.year!==0)return;
    navigate({year:Number(record.year),section:Number(record.section),readingId:id});
  }
  function renderExam(arg) {
    arg=arg||{};
    activeRoute=arg;
    if(arg.readingShelf){clearInterval(timerHandle);readingShelf();return;}

    if(arg.year!=null && arg.mock) {
      const session=state().examSession||{};
      return session.year==arg.year&&session.startedAt&&!session.finished ? mockPage(arg.year,session.pausedAt?session.section:arg.section??session.section??0) : mockIntro(arg.year);
    }
    if(arg.year!=null && arg.section!=null) {
      const section=getSections(arg.year)[Number(arg.section)];
      if(!section)return yearPage(arg.year);
      state().lastExam={year:arg.year,section:Number(arg.section)};save();
      window.view('<div class="ex-page"><button class="ex-back" data-action="open-year" data-year="'+esc(arg.year)+'" data-wrong="'+(wrongRoute(arg)?'1':'0')+'">‹ '+esc(arg.year)+' 年真题</button>'+sectionContent(arg.year,section,Number(arg.section),{wrong:wrongRoute(arg)})+'</div>');
      applyReadingOptions();
      if(arg.readingId)setTimeout(()=>{
        const row=Array.from(document.querySelectorAll('.ex-passage-text [data-reading-id]')).find(x=>x.dataset.readingId===String(arg.readingId));
        if(row){row.classList.add('is-focus-target','is-expanded');row.querySelector('details.ex-translate')?.setAttribute('open','');row.querySelector('.ex-sentence-source')?.setAttribute('aria-expanded','true');row.scrollIntoView({block:'center'});}
      },0);
      startPageClock(); return;
    }
    if(arg.year!=null)return yearPage(arg.year);
    listPage(arg);
  }
  window.openReadingShelf=()=>navigate({readingShelf:true});
  function archiveAnswer(k,label,force=false){
    const s=state(),answer=String(s.answers[k]??'');
    if(!answer.trim())return false;
    s.attempts||={};
    const list=s.attempts[k]||=[],checked=!!s.checked?.[k],wrong=s.wrong[k];
    const last=list[list.length-1];
    if(force||last?.answer!==answer||last.checked!==checked||last.wrong!==wrong)
      list.push({time:Date.now(),answer,checked,wrong,label});
    return true;
  }
  function drawAttempts(card){
    const list=state().attempts?.[card.dataset.key]||[],box=card.querySelector('.attempt-list');
    box.hidden=false;
    box.innerHTML=list.map((r,i)=>`<div class="attempt-row" data-attempt><small>${esc(new Date(r.time).toLocaleString())} · ${esc(r.label)}${r.checked&&typeof r.wrong==='boolean'?(r.wrong?' · 答错':' · 答对'):''}</small><p>${esc(r.answer)}</p><div class="attempt-tools" data-index="${i}"><button data-progress="restore-one">恢复本次</button><button data-progress="delete-one">删除记录</button></div></div>`).reverse().join('')||'<p>暂时没有保存的作答。</p>';
  }
  function progress(button,card){
    const action=button.dataset.progress,k=card.dataset.key,s=state();
    if(action==='attempts'){
      const box=card.querySelector('.attempt-list');
      if(box.hidden)drawAttempts(card);else box.hidden=true;
      return;
    }
    const index=Number(button.parentElement.dataset.index),record=s.attempts?.[k]?.[index];
    const old=JSON.stringify(s);
    if(action==='save-one'){
      if(!archiveAnswer(k,'手动保存',true))return toast('请先填写作答');
    }else if(action==='delete-one'){
      if(!record||!confirm('永久删除这次作答记录？'))return;
      s.attempts[k].splice(index,1);
    }else{
      if(!confirm(record?'恢复这次作答？当前作答将自动保存。':'重置本题？当前作答将自动保存到作答记录。'))return;
      archiveAnswer(k,record?'恢复前':'重置前');
      delete s.answers[k];delete s.wrong[k];if(s.checked)delete s.checked[k];
      if(record){
        s.answers[k]=record.answer;
        if(record.checked)(s.checked||={})[k]=true;
        if(typeof record.wrong==='boolean')s.wrong[k]=record.wrong;
      }
    }
    try{window.persistProgress();}catch{
      for(const name of Object.keys(s))delete s[name];
      Object.assign(s,JSON.parse(old));return toast('保存失败，已保留原进度');
    }
    if(action==='delete-one'||action==='save-one'){drawAttempts(card);if(action==='save-one')toast('本次作答已保存');return;}
    const y=scrollY;renderCurrent();window.scrollTo(0,y);
    toast(record?'已恢复作答':'本题进度已重置');
  }
  function setAnswer(k, value) {
    const s=state(); if(activeRoute.mock){(s.examSession.answers||={})[k]=value;}else{if(s.checked?.[k])archiveAnswer(k,'上次作答');s.answers[k]=value; if(s.checked) delete s.checked[k];}save();
  }
  function submit(year, sectionIndex) {
    const sec=getSections(year)[sectionIndex]; if(!sec)return;
    const s=state(); s.wrong=s.wrong||{}; s.checked=s.checked||{};
    let correctCount=0, incorrectCount=0, unanswered=0, objective=0;
    (sec.questions||[]).forEach(q=>{
      const opts=q.options&&q.options.length?q.options:sec.options;
      const k=key(year,q.id), answer=s.answers&&s.answers[k];
      if(!String(answer??'').trim()){if(opts?.length&&!q.disputed){unanswered++;incorrectCount++;objective++;}return;}
      const first=!s.checked[k];
      if(opts&&opts.length&&q.answer!=null){
        if(q.disputed){s.checked[k]=true;delete s.wrong[k];archiveAnswer(k,'练习',first);return;}
        objective++;
        const expected=answerIndex(q.answer,opts),selected=answerIndex(answer,opts),ok=expected>=0&&selected===expected;
        s.checked[k]=true;s.wrong[k]=!ok;
        if(answer==null||answer===''){unanswered++;incorrectCount++;}
        else if(ok)correctCount++;
        else incorrectCount++;
      } else s.checked[k]=true;
      archiveAnswer(k,'练习',first);
    });
    save();
    const answeredIds=(sec.questions||[]).filter(q=>s.answers?.[key(year,q.id)]!=null&&s.answers[key(year,q.id)]!=='').map(q=>q.id);
    if(answeredIds.length)window.tick&&window.tick('exam',{year:Number(year),section:sectionIndex,ids:answeredIds});
    if(objective)window.toast('答对 '+correctCount+' 道，答错 '+(incorrectCount-unanswered)+' 道，未答 '+unanswered+' 道');
    navigate({year,section:sectionIndex});
    if(!answeredIds.length)document.querySelector('[data-action="show-note"]')?.click();
    document.querySelector('.ex-explanation')?.closest('article')?.scrollIntoView({block:'start'});
  }
  function submitMock(year) {
    const session=state().examSession;
    if(!session||session.finished||session.pausedAt||session.year!=year)return;
    clearInterval(timerHandle);
    for(const [k,answer] of Object.entries(session.answers)){
      if(!String(answer).trim())continue;
      archiveAnswer(k,'模考前');
      state().answers[k]=answer;
    }
    getSections(year).forEach((_,i)=>submitSilently(year,i));
    getSections(year).forEach((sec,i)=>{
      const ids=(sec.questions||[]).filter(q=>session.answers[key(year,q.id)]!=null&&session.answers[key(year,q.id)]!=='').map(q=>q.id);
      if(ids.length)window.tick&&window.tick('exam',{year:Number(year),section:i,ids});
    });
    for(const [k,answer] of Object.entries(session.answers))if(String(answer).trim())archiveAnswer(k,'模考',true);
    const s=state();if(s.examSession)s.examSession.finished=true; save();
    let total=0,correct=0,answered=0;
    getSections(year).forEach(sec=>(sec.questions||[]).forEach(q=>{
      const opts=q.options&&q.options.length?q.options:sec.options, a=session.answers[key(year,q.id)];
      if(q.disputed||!opts||!opts.length||q.answer==null)return;
      total++;
      if(a==null||a==='')return;
      answered++;
      if(answerIndex(q.answer,opts)>=0&&answerIndex(a,opts)===answerIndex(q.answer,opts))correct++;
    }));
    window.toast('整套试卷已提交，答对 '+correct+' 道，答错 '+(answered-correct)+' 道，未答 '+(total-answered)+' 道');
    navigate({year});
  }
  function submitSilently(year,i) {
    const sec=getSections(year)[i],s=state();if(!sec)return;
    s.wrong=s.wrong||{};s.checked=s.checked||{};
    (sec.questions||[]).forEach(q=>{
      const opts=q.options&&q.options.length?q.options:sec.options,k=key(year,q.id),a=s.examSession.answers[k];
      if(!a)return;
      if(q.disputed){s.checked[k]=true;delete s.wrong[k];return;}
      if(opts&&opts.length&&q.answer!=null){const expected=answerIndex(q.answer,opts);s.checked[k]=true;s.wrong[k]=!!a&&answerIndex(a,opts)!==expected;}
      else if(a!=null&&a!=='')s.checked[k]=true;
    });
  }
  function copyPrompt(year, sectionIndex, id) {
    const sec=getSections(year)[sectionIndex],q=sec&&sec.questions.find(x=>String(x.id)===String(id));
    if(!q)return;
    const answer=(activeRoute.mock?state().examSession.answers:state().answers||{})[key(year,id)]||'（尚未作答）';
    const source=(window.NOTES||{})[key(year,id)]||{};
    const isWriting=sec.type==='writing';
    const prompt=[
      isWriting?'请按考研英语一作文评分要求批改我的作文。':'请按考研英语一翻译评分要求批改我的译文。',
      '我英语基础较弱，请使用中文逐步讲解。',
      '【年份与题号】'+year+' 年，第 '+id+' 题',
      '【题目要求】'+(q.stem||q.prompt||q.text||sec.title||''),
      '【英文原文】'+paperText(q.source||sec.text),
      '【我的作答】'+answer,
      sec.image?'这道题还有配图，若未附上图片请先提醒我上传。':'',
      source.reference?'【参考译文或范文】'+source.reference:''
    ].filter(Boolean).join('\n\n');
    if(window.copyText)window.copyText(prompt);
    else if(window.Android&&window.Android.copy)window.Android.copy(prompt);
    else {const t=document.createElement('textarea');t.value=prompt;document.body.appendChild(t);t.select();document.execCommand('copy');t.remove();}
    window.toast('批改内容已复制，可以粘贴到网页版 AI');
  }
  function openImport() {
    if(window.Android&&window.Android.pick)window.Android.pick();
    else window.toast('请在“我的”页面导入年度题库 JSON 文件');
  }

  function updateReading(id,patch,row,immediate=true){
    const old=readingRecord(id),record=Object.assign({id,year:Number(activeRoute.year),section:Number(activeRoute.section),sentence:row.dataset.sentence,favorite:false,highlight:false,note:''},old,patch,{updatedAt:Date.now()});
    if(!record.favorite&&!record.highlight&&!record.note)delete readingNotes()[id];else readingNotes()[id]=record;
    if(immediate)save();else{clearTimeout(readingSaveTimer);readingSaveTimer=setTimeout(()=>{readingSaveTimer=null;save();},300);}
    row.classList.toggle('is-favorite',!!record.favorite);row.classList.toggle('is-highlighted',!!record.highlight);
    const favorite=row.querySelector('[data-action="reading-favorite"]'),highlight=row.querySelector('[data-action="reading-highlight"]');
    if(favorite){favorite.setAttribute('aria-pressed',String(!!record.favorite));favorite.textContent=record.favorite?'已收藏':'收藏';}
    if(highlight){highlight.setAttribute('aria-pressed',String(!!record.highlight));highlight.textContent=record.highlight?'取消重点':'标重点';}
    document.querySelectorAll('[data-action="reading-shelf"]').forEach(button=>button.textContent=(button.closest('.ex-passage-head')?'精读夹 ':'精读夹 ')+savedReading().length);
  }
  function readingInput(e){
    const input=e.target.closest('[data-reading-note]');if(!input)return;
    const row=input.closest('.ex-sentence');if(row)updateReading(input.dataset.readingNote,{note:input.value},row,false);
  }
  function flushReadingSave(){if(readingSaveTimer){clearTimeout(readingSaveTimer);readingSaveTimer=null;save();}}
  function readingChange(e){if(e.target.matches?.('[data-reading-note]'))flushReadingSave();}
  function click(e) {
    if(e.target.closest('[data-tab]')){if(speechMode)stopReading();return;}
    if(e.target.closest('.word-hit'))return;
    const button=e.target.closest('[data-progress]'),card=e.target.closest('.ex-question');
    if(button&&card&&!activeRoute.mock)return progress(button,card);
    const el=e.target.closest('[data-action]');if(!el)return;
    if(el.dataset.action==='show-note'&&card&&!activeRoute.mock){
      let box=card.querySelector('.ex-explanation');
      if(!box){card.append(card.querySelector('template').content.cloneNode(true));box=card.querySelector('.ex-explanation');}
      else box.hidden=!box.hidden;
      const detail=box.querySelector('details');if(detail)detail.open=true;
      el.textContent=box.hidden?'查看解析':'收起解析';
      if(!box.hidden)box.scrollIntoView({block:'nearest'});
      return;
    }
    const a=el.dataset.action, year=Number(el.dataset.year),si=Number(el.dataset.section);
    const wrong=el.dataset.wrong==='1'||wrongRoute(activeRoute);
    if(['type','years','wrong','list','open-year','open-section','mock-intro','start-mock','mock-section','open-me','submit-section','submit-mock'].includes(a)&&speechMode)stopReading();
    if(a==='to-text'||a==='to-questions'){
      const page=el.closest('.ex-section-page');
      if(a==='to-questions'&&page)showTextOnly(page,false);
      document.querySelector(a==='to-text'?'.ex-passage':'.ex-questions')?.scrollIntoView({block:'start'});
      updateJump();return;
    }
    if(e.target.closest('.ex-translate summary'))return;
    if(a==='toggle-study'){
      if(activeRoute.mock)return;
      const row=el.closest('.ex-sentence');
      const detail=row?.querySelector('details.ex-translate');
      if(!detail)return;
      const expanded=row.classList.toggle('is-expanded');
      detail.open=expanded||detail.dataset.translationState==='sentence'&&!!row.closest('.is-bilingual :is(.ex-passage-text,.ex-option-bank)');
      el.setAttribute('aria-expanded',String(expanded));
      return;
    }
    if(a==='reading-shelf'){navigate({readingShelf:true});return;}
    if(a==='open-reading'){openReading(el.dataset.readingId);return;}
    if(a==='reading-favorite'||a==='reading-highlight'){
      const id=el.dataset.readingId,row=Array.from(document.querySelectorAll('.ex-passage-text [data-reading-id]')).find(x=>x.dataset.readingId===id);
      if(row){const field=a==='reading-favorite'?'favorite':'highlight',record=readingRecord(id);updateReading(id,{[field]:!record[field]},row);}
      return;
    }
    if(a==='reading-note'){
      const label=el.closest('.ex-sentence')?.querySelector('.ex-reading-note'),area=label?.querySelector('textarea');
      if(label){label.hidden=!label.hidden;if(!label.hidden)area?.focus();}
      return;
    }
    if(a==='focus-text'||a==='bilingual'){
      const options=readingOptions(),page=el.closest('.ex-section-page');
      if(a==='focus-text'){
        options.focusText=!page.classList.contains('is-text-only');
        showTextOnly(page,options.focusText);
      }else{
        const textOnly=page.classList.contains('is-text-only');
        options.bilingual=!options.bilingual;
        applyReadingOptions();
        showTextOnly(page,textOnly);
        el.setAttribute('aria-pressed',String(options.bilingual));
        el.textContent=options.bilingual?'隐藏译文':'双语对照';
      }
      save();return;
    }
    if(a==='listen')startReading('single',el.closest('[data-sentence-row]'));
    if(a==='loop-paragraph'){
      const paragraph=el.closest('.ex-paper-paragraph');
      if(speechMode==='loop'&&loopRow===paragraph)stopReading();
      else startReading('loop',paragraph,Array.from(paragraph?.querySelectorAll('[data-sentence-row]')||[]));
      return;
    }
    if(a==='loop-sentence'){
      const row=el.closest('[data-sentence-row]');
      if(speechMode==='loop'&&loopRow===row){stopReading();}
      else startReading('loop',row);
    }
    if(a==='play-passage')startReading('all');
    if(a==='pause-passage')pauseReading();
    if(a==='resume-passage'){speechMode=resumeMode;speechToken++;document.querySelector('[data-action="resume-passage"]')?.setAttribute('data-action','pause-passage');document.querySelector('[data-action="pause-passage"]')?.removeAttribute('disabled');document.querySelector('[data-action="pause-passage"]')?.replaceChildren(document.createTextNode('Ⅱ 暂停'));playAt(speechIndex,speechToken);}
    if(a==='shadow-toggle'){shadowMode=!shadowMode;el.setAttribute('aria-pressed',String(shadowMode));el.textContent='跟读停顿 '+(shadowMode?'开启':'关闭');}
    if(['font-up','font-down','line-up','line-down'].includes(a))adjustReading(a);
    if(a==='type')navigate({type:el.dataset.type});
    if(a==='years')navigate({});
    if(a==='wrong')navigate({mistakes:true});
    if(a==='list')navigate(el.dataset.wrong==='1'?{mistakes:true}:{});
    if(a==='open-year')navigate({year,wrong});
    if(a==='open-section')navigate({year,section:si,wrong});
    if(a==='mock-intro')navigate({year,mock:true});
    if(a==='start-mock'){
      const old=state().examSession;
      if(old&&!old.finished&&!confirm(old.year+' 年模拟尚未交卷。开始新模拟会清除该次模拟的答案和草稿，继续吗？'))return;
      state().examSession={year,startedAt:Date.now(),finished:false,answers:{},section:0,pausedMs:0,pausedAt:0};
      navigate({year,mock:true,section:0});
    }
    if(a==='pause-mock'||a==='resume-mock'){
      const session=state().examSession,now=Date.now();
      if(!session||session.finished||session.year!==year)return;
      if(a==='pause-mock'){
        if(!remainingSeconds(session,now))return submitMock(year);
        session.pausedAt=now;
      }else{
        session.pausedMs=(session.pausedMs||0)+Math.max(0,now-session.pausedAt);
        session.pausedAt=0;
      }
      navigate({year,mock:true,section:session.section});
    }
    if(a==='mock-section'&&si!==activeRoute.section)navigate({year,mock:true,section:si});
    if(a==='analyze-sentence' && window.go)window.go('grammar',{sentence:paperText(el.dataset.sentence),source:el.dataset.source});
    if(a==='open-me' && window.go)window.go('me');
    if(a==='submit-section')submit(year,si);
    if(a==='submit-mock')submitMock(year);
    if(a==='import')openImport();
    if(a==='choose'){
      el.closest('.ex-question').querySelectorAll('.ex-result-mark').forEach(m=>m.remove());
      el.closest('.ex-question').querySelectorAll('.ex-option').forEach(m=>m.classList.remove('correct','incorrect'));
      setAnswer(el.dataset.key,el.dataset.value);window.answerHaptic?.();
      clearExplanation(el);
      document.querySelectorAll('.ex-option-pick[data-key]').forEach(option=>{if(option.dataset.key===el.dataset.key){const selected=option.dataset.value===el.dataset.value;option.closest('.ex-option')?.classList.toggle('selected',selected);option.setAttribute('aria-pressed',String(selected));const label=option.querySelector('.ex-pick-label');if(label)label.textContent=selected?'已选择':'选择此项';}});
    }
    if(a==='toggle-translation'){
      const box=el.closest('.ex-passage').querySelector('.ex-passage-note');
      const open=box.classList.toggle('open');
      el.textContent=open?'收起整篇译文':'查看整篇译文';
      el.setAttribute('aria-expanded',String(open));
    }
    if(a==='copy-prompt')copyPrompt(year,si,el.dataset.id);
    if(a==='toggle-timer'){
      const s=state();s.sectionTimer=s.sectionTimer||{};const k=key(year,si),t=s.sectionTimer[k]||{elapsed:0,startedAt:0};
      if(t.startedAt){t.elapsed+=Date.now()-t.startedAt;t.startedAt=0;window.toast('计时已暂停');}
      else{t.startedAt=Date.now();window.toast('计时开始');}
      s.sectionTimer[k]=t;save();renderExam({year,section:si});
    }
  }
  function renderCurrent() {
    const main=document.getElementById('main');
    const title=main&&main.querySelector('.ex-section-page h1');
    if(!title)return;
    renderExam(activeRoute);
  }
  function clearExplanation(el){
    const card=el.closest('.ex-question');
    card?.querySelector('.ex-explanation')?.remove();
    const btn=card?.querySelector('[data-action="show-note"]');
    if(btn){btn.hidden=false;btn.textContent='查看解析';}
  }
  function input(e) {
    const el=e.target.closest('[data-answer]');if(!el)return;
    setAnswer(el.dataset.answer,el.value);clearExplanation(el);
  }
  function change(e) {
    const el=e.target.closest('[data-choice]');if(!el)return;
    setAnswer(el.dataset.choice,el.value);
    clearExplanation(el);
  }
  document.addEventListener('click',click);
  document.addEventListener('keydown',e=>{const source=e.target.closest('.ex-sentence-source[role="button"]');if(source&&(e.key==='Enter'||e.key===' ')){e.preventDefault();source.click();}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(speechMode)stopReading();flushReadingSave();}});
  document.addEventListener('input',input);
  document.addEventListener('input',readingInput);
  document.addEventListener('change',change);
  document.addEventListener('change',readingChange);
  window.addEventListener('pagehide',flushReadingSave);
  window.leaveExam=()=>{clearInterval(timerHandle);if(speechMode)stopReading();flushReadingSave();};
  window.renderExam=renderExam;
})();
