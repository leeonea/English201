(() => {
  const esc = s => window.esc ? window.esc(String(s ?? '')) : String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clean = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/^[^a-z]+|[^a-z'-]+$/g, '');
  const token = /([A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’\-][A-Za-zÀ-ÖØ-öø-ÿ]+)*)/g;
  const wordTokens = window.wordTokens = text => String(text || '').match(token) || [];
  const own = (object, key) => Object.prototype.hasOwnProperty.call(object || {}, key);
  const bookKey = word => `word:${lemmaOf(word)}`;
  const reviewKey = word => `word:${lemmaOf(word)}`;
  const lemmaOf = word => {
    const full=term(word), w=clean(word);
    if (full.includes(' ') && outlineSet().has(full)) return full;
    return own(window.FORMS,w) ? window.FORMS[w] : w;
  };
  const dictEntry = word => {
    const d = window.DICT || {}, w = term(word), lemma = lemmaOf(w), raw = own(d, lemma) ? d[lemma] : own(d, w) ? d[w] : null;
    let result;
    if (Array.isArray(raw)) result = {meaning:raw[0] || '', ipa:raw[1] || '', exam:!!raw[2], frequency:Number(raw[3]) || 0};
    else if (raw && typeof raw === 'object') result = {meaning:raw.meaning || raw.zh || raw.translation || '', ipa:raw.ipa || raw.phonetic || '', exam:!!(raw.exam ?? raw.isExam), frequency:Number(raw.frequency || raw.freq) || 0};
    else result = {meaning:'', ipa:'', exam:false, frequency:0};
    result.pos = Array.isArray(raw) ? raw[4] : raw?.pos;
    if (!raw && w.endsWith("'s")) {
      const base=w.slice(0,-2), noun=d[lemmaOf(base)];
      if (Array.isArray(noun) && noun[4]?.split(' ').some(tag=>tag==='n.'||tag==='prop.n.')) {
        result.meaning=base+' 的所有格 · '+noun[0];
        result.pos=noun[4].includes('prop.n.')?'prop.n.':'n.';
        result.exam=!!noun[2];
      }
    }
    const observed = examFrequencyMap().get(lemma);
    result.frequency = observed || 0;
    result.observed = !!observed;
    return result;
  };
  const posNames={'n.':'名词','v.':'动词','adj.':'形容词','adv.':'副词','prep.':'介词','pron.':'代词','conj.':'连词','art.':'冠词','aux.':'助动词','num.':'数词','interj.':'感叹词','det.':'限定词','prop.n.':'专有名词','modal.':'情态动词','inf.':'不定式标记','phr.':'短语','contr.':'缩约式','suf.':'后缀'};
  function posHTML(dict,compact=false){
    const tags=String(dict.pos||'').split(/\s+/).filter(tag=>own(posNames,tag));
    if(!tags.length)return '';
    const labels=tags.map(tag=>compact?posNames[tag]:`<span>${posNames[tag]} <b>${tag}</b></span>`).join(compact?'、':'');
    return `<span class="vocab-pos" aria-label="词性">${labels}</span>`;
  }
  const getState = () => {
    window.state ||= {};
    window.state.book ||= {};
    window.state.reviews ||= {};
    return window.state;
  };
  const persist = () => { if (window.save) save(); else localStorage.setItem('studyState', JSON.stringify(getState())); };
  const now = () => Date.now();
  let page = 'today', filter = 'due', mode = 'round', query = '', activeWord = '', libraryPage = 0, wordListPage=0;
  let resumeWord='', selectedWords=null;
  let yearFilter = 'all', originFilter = 'all', addedFilter = 'all';
  let revealed = false, spellChecked = false, spellInput = '', hintContext = false;
  let reviewedSession = new Set();
  let sessionResults = {again:0,hard:0,good:0,easy:0};
  const resetSession = () => {resumeWord='';selectedWords=null;reviewedSession=new Set();sessionResults={again:0,hard:0,good:0,easy:0};};
  const term = value => String(value || '').toLowerCase().replace(/[’]/g,"'").trim().replace(/\s+/g,' ');
  let outlineSource = null, outlineCache = [], outlineLookup;
  const outlineWords = () => {
    if (outlineSource !== window.NETEM) {outlineSource=window.NETEM;outlineCache=Array.isArray(window.NETEM)?[...new Set(window.NETEM.map(term).filter(Boolean))]:[];outlineLookup=null;}
    return outlineCache;
  };
  const outlineSet = () => outlineLookup ||= new Set(outlineWords());
  const isOutlineWord = word => {const set=outlineSet(),w=term(word);return set.has(w)||set.has(term(lemmaOf(w)));};

  function examFrequencyMap() {
    if (examFrequencyMap.cache && examFrequencyMap.papers===window.PAPERS && examFrequencyMap.count===window.PAPERS.length) return examFrequencyMap.cache;
    examFrequencyMap.papers=window.PAPERS;examFrequencyMap.count=window.PAPERS.length;
    const counts = new Map(), papers = Array.isArray(window.PAPERS) ? window.PAPERS : [];
    const addText = text => wordTokens(text).forEach(form => {
      const lemma = lemmaOf(form); if (lemma) counts.set(lemma, (counts.get(lemma) || 0) + 1);
    });
    papers.forEach(p => (p.sections || []).forEach(section => {
      addText(section.text);
      (section.questions || []).forEach(q => {if(section.type==="reading")addText(q.stem);(q.options || []).forEach(addText);});
      (section.options || []).forEach(addText);
    }));
    examFrequencyMap.cache = counts;
    return counts;
  }
  window.examWordCounts=examFrequencyMap;
  const extraStop=new Set('a an the and or but if as at by for from in into of on onto out over to up with without is am are was were be been being do does did have has had it its this that these those i you he she we they me him her us them my your our their who what which when where why how not no yes can could may might must shall should will would'.split(' '));
  function extraTerms(){if(extraTerms.cache&&extraTerms.papers===window.PAPERS&&extraTerms.dict===window.DICT&&extraTerms.outline===window.NETEM)return extraTerms.cache;const counts=examFrequencyMap();extraTerms.papers=window.PAPERS;extraTerms.dict=window.DICT;extraTerms.outline=window.NETEM;extraTerms.cache=[...counts.keys()].filter(word=>/^[a-z]{3,}(?:-[a-z]{2,})*$/.test(word)&&!extraStop.has(word)&&!isOutlineWord(word)&&own(window.DICT,word)).sort((a,b)=>(counts.get(b)||0)-(counts.get(a)||0)||a.localeCompare(b));return extraTerms.cache;}
  window.extraTerms=extraTerms;
  function examContextMap() {
    if (examContextMap.cache && examContextMap.papers===window.PAPERS && examContextMap.count===window.PAPERS.length) return examContextMap.cache;
    const map=new Map();
    (window.PAPERS||[]).forEach(p=>(p.sections||[]).forEach((section,sectionIndex)=>{
      if (section.type!=='reading'||!section.text) return;
      const paragraphs=String(section.text).split(/\n+/).map(x=>x.trim()).filter(Boolean);
      paragraphs.forEach((paragraph,paragraphIndex)=>{
        const sentences=window.splitEnglish?.(paragraph.trim())||window.SENTENCES?.[paragraph.trim()]||paragraph.trim().split(/(?<=[.!?])\s+(?=[A-Z“"'])/);
        sentences.forEach(sentence=>{
          if (sentence.trim().length<35) return;
          const roots=new Set(wordTokens(sentence).map(lemmaOf));
          const clean=sentence.trim(), translation=Object.prototype.hasOwnProperty.call(window.SENTENCE_ZH||{},clean)?window.SENTENCE_ZH[clean]:'';
          const context={sentence:clean,source:`${p.year} · ${section.title}`,year:p.year,section:sectionIndex,paragraph:paragraphIndex,translation};
          roots.forEach(root=>{if(!root)return;const entries=map.get(root)||[];if(entries.length<5&&!entries.some(c=>c.sentence===context.sentence))entries.push(context);map.set(root,entries);});
        });
      });
    }));
    examContextMap.count=window.PAPERS.length;examContextMap.cache=map;examContextMap.papers=window.PAPERS;return map;
  }
  const formInContext = (word, context) => wordTokens(context?.sentence).find(w=>lemmaOf(w)===word)||word;
  const contextRoute = context => {
    if (Number(context?.year)>0 && Number.isInteger(Number(context?.section))) {window.go?.('exam',{year:Number(context.year),section:Number(context.section)});return;}
    const m=String(context?.source||'').match(/(20\d{2})\s*[·|｜-]?\s*(.+)/);if(!m)return;
    const paper=(window.PAPERS||[]).find(p=>Number(p.year)===Number(m[1]));if(!paper)return;
    const title=m[2].split(/\s*[·|｜-]\s*第\s*\d+\s*题/)[0].trim(),index=paper.sections.findIndex(s=>s.title===title||title.startsWith(s.title));
    if(index>=0)window.go?.('exam',{year:Number(m[1]),section:index});
  };
  const highlighted = (sentence, word) => paperText(sentence).split(token).map((part,i)=>i%2&&lemmaOf(part)===word?`<mark class="vocab-target">${esc(part)}</mark>`:esc(part)).join('');
  const getBook = word => own(getState().book, bookKey(word)) ? getState().book[bookKey(word)] : own(getState().book, word) ? getState().book[word] : null;
  const autoBookEntry=item=>item?.autoAdded===true||item?.manualSaved!==true&&item?.contexts?.some(c=>c.origin==='daily-new');
  const manualBookEntry=item=>!!item&&!autoBookEntry(item);
  window.isAutoBookEntry=autoBookEntry;
  const getReview = word => own(getState().reviews, reviewKey(word)) ? getState().reviews[reviewKey(word)] : own(getState().reviews, word) ? getState().reviews[word] : {dueAt:0,interval:0,lapses:0};
  const clone=value=>value==null?value:JSON.parse(JSON.stringify(value));
  const masteryLabel=(r,item)=>r?.mastered||item?.masteredAt?'已掌握':!r?.card?'未学习':r.lastMistakes||r.lastGrade<=2?'待巩固':(r.card.reps||0)>=4?'熟悉':'学习中';
  const masteryAction=(word,r)=>`<button data-vocab-action="${r?.mastered?'restore-mastered':'mark-mastered'}" data-word="${esc(word)}">${r?.mastered?'恢复学习':'标记已掌握'}</button>`;
  const historyRows=r=>(r?.history||[]).slice().reverse().map(x=>`<li><span>${new Date(x.at).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})} · ${['','忘记','费力想起','记得','简单'][x.grade]||'练习'}${x.mistakes?` · 错 ${x.mistakes} 次`:''}</span><small>下次 ${x.dueAt?reviewDate(x.dueAt,true):'待安排'}</small></li>`).join('');
  let undoState=null;
  const wordActivity=day=>day?.activities?.words;
  function captureUndo(kind,word,round){
    const s=getState(),key=reviewKey(word),day=s.days?.[localDate(new Date())],activity=wordActivity(day);
    undoState={kind,word,filter,reviewKeys:(round?.words||[word]).map(reviewKey).map(k=>[k,clone(s.reviews[k]??s.reviews[k.slice(5)]??null)]),roundKey:round?.sourceKey,resumeStudy:clone(s.resumeStudy||null),
      round:round?clone(round):null,dayKey:localDate(new Date()),terms:clone(activity?.terms||[]),activityCount:Number(activity?.count)||0,
      wordCount:Number(day?.counts?.words)||0,newWordCount:Number(day?.counts?.newWords)||0,hadActivity:!!activity,sessionHad:reviewedSession.has(key.slice(5)),sessionResults:clone(sessionResults)};
  }
  function undoLearning(){
    if(!undoState)return;
    const u=undoState,s=getState();
    for(const [key,value] of u.reviewKeys){if(value)s.reviews[key]=value;else delete s.reviews[key];delete s.reviews[key.slice(5)];}
    if(u.round){mode='round';s.wordsRoundsBySource||={};s.wordsRoundsBySource[u.roundKey]=u.round;s.wordsRound=u.round;}
    const day=s.days?.[u.dayKey];if(day){const a=wordActivity(day);if(a){a.terms=u.terms;a.count=u.activityCount;}day.counts||={};day.counts.words=u.wordCount;day.counts.newWords=u.newWordCount;}
    if(!u.sessionHad)reviewedSession.delete(u.word);sessionResults=u.sessionResults;resumeWord=u.word;
    if(u.resumeStudy)s.resumeStudy=u.resumeStudy;else delete s.resumeStudy;
    page='study';filter=u.kind==='round'?u.round?.source||'due':u.filter;revealed=false;spellChecked=false;spellInput='';undoState=null;persist();renderWords();window.toast?.('已撤销上一步');
  }
  const undoButton=()=>!undoState||page!=='study'||undoState.filter!==filter||undoState.kind==='round'&&roundState()?.sourceKey!==undoState.roundKey?'':'<button class="vocab-undo" data-vocab-action="undo">撤销上一步</button>';
  const skipButton='<button class="vocab-master-skip" data-vocab-action="master-skip" aria-label="已熟记，跳过此词并暂停复习">已熟记</button>';
  function markMastered(word,value=true){
    const studying=value&&page==='study'&&document.querySelector('.vocab-page.is-studying');
    const round=studying&&mode==='round'?roundState():null;
    const current=studying&&(round?.active?currentRoundWord(round):activeReview()?.word);
    if(current===word){
      captureUndo(round?'round':'single',word,round);
      if(round){
        round.masteredCount=(Number(round.masteredCount)||0)+1;
        round.skippedSteps=(Number(round.skippedSteps)||0)+roundStages(round).length;
      }else{
        reviewedSession.add(word);
        sessionResults.mastered=(sessionResults.mastered||0)+1;
      }
      window.stopVoice?.();
      window.closeWord();
      resumeWord='';revealed=spellChecked=hintContext=false;spellInput='';
    }else undoState=null;
    const s=getState(),r=getReview(word);r.mastered=value;r.masteredAt=value?now():0;s.reviews[reviewKey(word)]=r;delete s.reviews[word];
    if(current!==word){persist();return false;}
    delete r.pendingMistakes;delete r.pendingSpell;
    if(!round?.scheduled?.[reviewKey(word)])tick(filter==='batch'?'newWords':'words',word);
    else persist();
    renderWords();window.toast?.(`${word} 已熟记，暂停复习`);
    return true;
  }
  function removeWord(word) {
    const s=getState(), lemma=lemmaOf(word);
    const item=getBook(lemma);
    if(item&&(getReview(lemma).card||s.wordsNewBatch?.includes(lemma)||Object.values(s.wordBatches||{}).some(b=>b.words?.includes(lemma)))){item.autoAdded=true;item.manualSaved=false;}
    else {delete s.book[bookKey(lemma)];delete s.book[lemma];delete s.reviews[reviewKey(lemma)];}
    persist();
  }

  window.isSavedWord = word => manualBookEntry(getBook(lemmaOf(word)));

  function addWord(word, context, persistNow=true) {
    const s = getState(), lemma = lemmaOf(word);
    if (!lemma) return;
    const entry = dictEntry(lemma), old = getBook(lemma) || {word:lemma, addedAt:now(), contexts:[]};
    if(context?.autoAdded===true&&manualBookEntry(getBook(lemma)))return null;
    old.word ||= lemma; old.addedAt ||= now(); old.contexts ||= [];
    if(context?.autoAdded===true){old.autoAdded=true;old.manualSaved=false;}else{old.autoAdded=false;old.manualSaved=true;}
    if (context) {
      const item = typeof context === 'string' ? {sentence:context, source:''} : ['sentence','source','form','year','section','paragraph','translation','origin','wordSource'].reduce((o,k)=>{if(context[k]!=null)o[k]=context[k];return o},{});
      if ((item.sentence || item.source) && !old.contexts.some(c => c.sentence === item.sentence && c.source === item.source)) old.contexts.unshift(item);
    }
    old.exam = entry.exam; old.meaning = entry.meaning || old.meaning || '';
    s.book[bookKey(lemma)] = old; delete s.book[lemma];
    if (!own(s.reviews,reviewKey(lemma))) s.reviews[reviewKey(lemma)]=own(s.reviews,lemma)?s.reviews[lemma]:{dueAt:now(),interval:0,ease:2.5,repetitions:0,lapses:0};
    delete s.reviews[lemma];
    if (persistNow) persist();
    return lemma;
  }

  function wordModal(word, context, anchor) {
    const lemma = lemmaOf(word);
    if (!lemma) return;
    const d = dictEntry(lemma), saved = manualBookEntry(getBook(lemma))?getBook(lemma):null, form = lemma !== term(word) ? term(word) : '';
    const ctx = typeof context === 'string' ? {sentence:context,source:''} : (context || {});
    const writing=/作文/.test(ctx.source||'')&&own(window.WRITING_GLOSS,term(word))?window.WRITING_GLOSS[term(word)]:'';
    const contexts = anchor ? [] : [...(ctx.sentence ? [{...ctx,source:ctx.source || ''}] : []), ...(saved?.contexts || []).filter(c => c.sentence)];
    const unique = [...new Map(contexts.map(c => [`${c.source}\n${c.sentence}`,c])).values()].slice(0,4);
    const body = document.createElement('div'); body.className = anchor ? 'vocab-inline' : 'vocab-modal'; body.id = 'vocab-modal';
    const learning=getReview(lemma),status=masteryLabel(learning,saved);
    body.innerHTML = `${anchor?'':'<div class="vocab-scrim" data-vocab-close></div>'}<section ${anchor?'role="region"':'class="vocab-sheet" role="dialog" aria-modal="true"'} aria-label="单词释义">
      <button class="vocab-x" data-vocab-close aria-label="关闭">×</button>
      <div class="vocab-wordline"><h2>${esc(form || lemma)}</h2>${d.exam ? '<span class="vocab-tag">大纲词</span>' : '<span class="vocab-tag">大纲外</span>'}</div>
      <div class="vocab-pron">${form ? `<span>原形 ${esc(lemma)} · 词形 ${esc(form)}</span><button class="vocab-audio" data-vocab-action="speak" data-word="${esc(form)}" aria-label="播放当前词形"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 6q6 6 0 12"/></svg> 词形</button>` : ''}${d.ipa ? `<span>${form?'原形音标 ':''}${esc(d.ipa)}</span>` : ''}<button class="vocab-audio" data-vocab-action="speak" data-word="${esc(lemma)}" aria-label="播放原形"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 6q6 6 0 12"/></svg> 原形</button></div>
      ${writing?`<div class="writing-gloss"><small>写作语境</small><strong>${esc(writing)}</strong></div>`:''}
      ${posHTML(d)}<p class="vocab-meaning">${esc(d.meaning || saved?.meaning || '当前离线词典未收录释义，可先收藏并结合上下文学习。')}</p>
      <p class="vocab-mastery" data-mastery="${esc(status)}">熟练度 · ${esc(status)}</p>
      <details class="vocab-learning-history"><summary>学习历史 · ${(learning.history||[]).length} 条</summary>${(learning.history||[]).length?`<ol>${historyRows(learning)}</ol>`:'<p>完成一次练习后会记录作答和下次复习时间。</p>'}</details>
      ${d.frequency ? `<div class="vocab-frequency">${d.observed ? '本地真题' : '词库统计'}出现 ${esc(d.frequency)} 次</div>` : ''}
      ${unique.map(c => `<blockquote class="vocab-context" data-context-year="${esc(c.year||'')}" data-context-section="${esc(c.section??'')}" data-context-paragraph="${esc(c.paragraph??'')}" data-context-translation="${esc(c.translation||'')}" data-context-form="${esc(c.form||form||lemma)}">${c.source ? `<small>${esc(c.source)}</small>` : ''}<span>${highlighted(c.sentence,lemma)}</span>${c.translation?`<span class="vocab-context-translation"><small>参考译文</small>${esc(c.translation)}</span>`:''}${Number(c.year)>0&&Number.isInteger(Number(c.section))&&Number(c.section)>=0?`<button class="vocab-context-link" data-vocab-action="open-context" data-year="${esc(c.year)}" data-section="${esc(c.section)}">回到这篇真题　›</button>`:''}</blockquote>`).join('')}
      ${masteryAction(lemma,learning)}<button class="btn vocab-save" data-vocab-action="${saved ? 'remove' : 'save'}" data-word="${esc(lemma)}">${saved ? '从生词本移除' : '加入生词本'}</button>
      ${saved ? '<p class="vocab-hint">已收藏，可在生词本中筛选并安排复习。</p>' : ''}
    </section>`;
    window.closeWord();
    activeWord=lemma;
    body.lookup={word,context:ctx.sentence?ctx:unique[0],anchor};
    if(anchor){
      anchor.setAttribute('aria-expanded','true');
      const mainSave=document.querySelector('[data-vocab-action=round-save]');
      const inlineSave=body.querySelector('.vocab-save');
      if(mainSave&&lemmaOf(mainSave.dataset.word)===lemma){
        if(!saved)inlineSave.remove();
      }else if(!saved){
        inlineSave.textContent='收藏 '+lemma;
      }
      const row=anchor.closest('.vocab-round-sentence,.word-extra-phrase>div,.word-extra-related,p,.word-extra-syn')||anchor;
      row.after(body);
      const bottom=document.querySelector('.vocab-round-detail-actions,.bottom-nav').getBoundingClientRect().top;
      const delta=body.getBoundingClientRect().bottom-bottom+10;
      if(delta>0)window.scrollBy(0,delta);
    }else{
      document.body.append(body);
      body.querySelector('.vocab-x')?.focus({preventScroll:true});
    }
  }
  window.showWord = wordModal;
  function updateWordList(){
    if(page!=='study'&&document.querySelector('.vocab-page'))renderWords({},true);
  }
  window.closeWord = () => { const modal = document.getElementById('vocab-modal'); if (!modal) return false; modal.lookup?.anchor?.removeAttribute('aria-expanded'); modal.remove(); activeWord = ''; return true; };


  function clickable(text, source, target) {
    return String(text).split(token).map((part,i) => i%2
      ? `<button type="button" class="word-hit${target&&lemmaOf(part)===target?' vocab-target':''}${window.isSavedWord(part)?' saved':''}" data-word="${esc(part)}" data-source="${esc(source || '')}">${esc(part)}</button>` : esc(part)).join('');
  }
  window.wordHTML = (text, source='') => String(text || '').split('\n').map(line => `<span class="word-sentence">${clickable(line, source)}</span>`).join('<br>');

  function wordContext(hit) {
    const current = hit.closest('.word-sentence');
    const siblings = current?.parentElement ? [...current.parentElement.children].filter(x => x.classList.contains('word-sentence')) : [];
    const i = siblings.indexOf(current), around = [siblings[i-1], current, siblings[i+1]].filter(Boolean).map(x => x.innerText.trim()).filter(Boolean);
    const sentence=hit.closest('.ex-sentence')?.dataset.sentence||current?.dataset.sentence||around.join(' '), source=hit.dataset.source||'', m=source.match(/(20\d{2})\s*[·|｜-]?\s*(.+)/);
    const paper=(window.PAPERS||[]).find(p=>Number(p.year)===Number(m?.[1]));
    const title=String(m?.[2]||'').split(/\s*[·|｜-]\s*第\s*\d+\s*题/)[0].trim();
    const section=paper?.sections?.findIndex(s=>s.title===title||title.startsWith(s.title))??-1, s=paper?.sections?.[section];
    const paragraph=(s?.text||'').split(/\n+/).findIndex(line=>line.includes(sentence));
    const translated=hit.closest('.ex-sentence')?.querySelector('[data-translation-state="item"] .ex-translation-text,[data-translation-state="sentence"] .ex-translation-text')?.textContent||hit.closest('.vocab-example')?.querySelector('.vocab-round-translation')?.textContent||window.SENTENCE_ZH?.[sentence]||'';
    return {sentence,source,form:hit.dataset.word,year:paper?.year,section,paragraph,translation:translated};
  }

  const bookEntries = (includeAuto=false) => Object.entries(getState().book).filter(([key]) => key.startsWith('word:') || !own(getState().book,bookKey(key))).map(([key,item]) => {const word=item?.word || (key.startsWith('word:')?key.slice(5):key);return {word,item,review:getReview(word),dict:dictEntry(word)};}).filter(x=>includeAuto||manualBookEntry(x.item));
  const masteredEntries=()=>Object.entries(getState().reviews).filter(([key,r])=>r?.mastered&&(key.startsWith('word:')||!own(getState().reviews,reviewKey(key)))).map(([key,review])=>{const word=key.replace(/^word:/,'');return {word,item:getBook(word)||{word,contexts:[]},review,dict:dictEntry(word)};});
  const contextYear = context => (String(context.source || '').match(/\b20\d{2}\b/) || [])[0] || '';
  const contextOrigin = context => String(context.source || '').replace(/^\s*20\d{2}\s*[·|｜-]?\s*/, '').trim();
  function entriesForFilter(kind,scope=page,all=bookEntries(true)) {
    const pool=scope==='book'||kind==='all'?all.filter(x=>manualBookEntry(x.item)):all;
    if(kind==='due')return pool.filter(x=>x.review.card&&reviewAt(x.review)<=now());
    if(kind==='forgot')return pool.filter(x=>x.review.lapses>0);
    if(kind==='mastered')return scope==='book'?pool.filter(x=>x.review.mastered):masteredEntries();
    if(kind==='batch'){
      const s=getState();
      if(scope==='today'&&s.wordsNewBatchDate!==localDate(new Date()))return [];
      const byWord=new Map(all.map(x=>[x.word,x]));
      return (s.wordsNewBatch||[]).map(w=>byWord.get(w)).filter(Boolean);
    }
    if(kind==='extended'){
      const extra=new Set(extraTerms());
      return pool.filter(x=>extra.has(x.word));
    }
    if(kind==='outline'||kind==='exam')return pool.filter(x=>isOutlineWord(x.word));
    return pool;
  }
  function matchesEntry(x,kind) {
    const q=query.trim().toLowerCase();
    if(!['all','mastered'].includes(kind)&&x.review.mastered)return false;
    const contexts=x.item?.contexts||[];
    if(page==='book'&&yearFilter!=='all'&&!contexts.some(c=>contextYear(c)===yearFilter))return false;
    if(page==='book'&&originFilter!=='all'&&!contexts.some(c=>contextOrigin(c)===originFilter))return false;
    if(page==='book'&&addedFilter!=='all'){
      const addedAt=dateMs(x.item?.addedAt),age=now()-addedAt,maxAge=Number(addedFilter)*86400000;
      if(!addedAt||addedFilter==='today'&&localDate(new Date(addedAt))!==localDate(new Date())||addedFilter!=='today'&&(age<0||age>maxAge))return false;
    }
    return !q||`${x.word} ${x.item?.meaning||x.dict.meaning||''} ${contexts.map(c=>c.sentence).join(' ')}`.toLowerCase().includes(q);
  }
  function filteredEntries(entries,kind,sort=true) {
    const result=entries.filter(x=>matchesEntry(x,kind));
    return sort?result.sort((a,b)=>Number(!!autoBookEntry(a.item))-Number(!!autoBookEntry(b.item))||(kind==='due'?Number(b.review.lastMistakes>1)-Number(a.review.lastMistakes>1):0)||reviewAt(a.review)-reviewAt(b.review)):result;
  }
  function selectedBook(all=bookEntries(true)){
    if(page==='study'&&selectedWords){
      const byWord=new Map(all.map(x=>[x.word,x]));
      return selectedWords.map(w=>byWord.get(w)).filter(Boolean);
    }
    return filteredEntries(entriesForFilter(filter,page,all),filter);
  }
  const dailyFilterLabels={due:'待复习',all:'全部生词',forgot:'易忘词',outline:'大纲词',mastered:'已掌握',batch:'今日新词'};
  const bookFilterLabels={all:'全部',due:'待复习',forgot:'易忘词',outline:'大纲词',extended:'真题拓展',mastered:'已掌握'};
  function filterButtons(labels,all){
    return Object.entries(labels).map(([id,label])=>{
      const count=filteredEntries(entriesForFilter(id,page,all),id,false).length;
      return `<button class="${filter===id?'selected':''}" aria-pressed="${filter===id}" data-vocab-action="filter" data-filter="${id}">${label} <i>${count}</i></button>`;
    }).join('');
  }
  const dailyEmptyReasons={due:'目前没有到期的词。上方可查看下次复习时间。',all:'阅读时点选单词，加入生词本后会显示在这里。',
    forgot:'答错过的词会显示在这里。',outline:'学习或收藏的大纲词会显示在这里。',extended:'你还没有收藏真题拓展词。',
    mastered:'背词时点「已熟记」，或在单词详情中标记已掌握。',batch:'点击上方「学习今日新词」开始一组。'};
  function libraryEntries() {
    const d = window.DICT || {}, q = query.trim().toLowerCase();
    if (!['outline','exam','extended'].includes(filter) && (!libraryEntries.cache || libraryEntries.dict !== d || libraryEntries.count!==window.PAPERS.length)) {
      libraryEntries.dict=d;libraryEntries.count=window.PAPERS.length;
      libraryEntries.cache=Object.keys(d).filter(w => /^[a-z][a-z' -]*$/i.test(w)).map(word => ({word,dict:dictEntry(word)})).sort((a,b) => b.dict.frequency-a.dict.frequency || a.word.localeCompare(b.word));
    }
    const filtered=filter==='mastered'?masteredEntries():filter==='outline' || filter==='exam' ? outlineWords().map(word=>({word,dict:dictEntry(word),review:getReview(word)})) : filter==='extended' ? extraTerms().map(word=>({word,dict:dictEntry(word),review:getReview(word)})) : libraryEntries.cache;
    if(filtered!==libraryEntries.cache)filtered.sort((a,b)=>b.dict.frequency-a.dict.frequency||a.word.localeCompare(b.word));
    return filtered.filter(x => !q || x.word.toLowerCase().includes(q) || String(x.dict.meaning).toLowerCase().includes(q));
  }
  const reviewLabel=r=>r?.mastered?'暂停复习':!r?.card?'尚未学习':!reviewTime(r)?(reviewAt(r)<=now()?'已到期':reviewDate(reviewAt(r))):(spellFirst(r)?'补拼写 · ':'')+timeDue(reviewAt(r));
  const timeDue = stamp => Number(stamp)<=now()?'已到期':(scheduleLabel(stamp)==='明天'?'明天':scheduleLabel(stamp)+'后')+' · '+new Date(Number(stamp)).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
  const scheduleLabel = stamp => {if(stamp-now()<59000)return Math.max(1,Math.ceil((stamp-now())/1000))+' 秒';const minutes=Math.max(1,Math.ceil((stamp-now())/60000));return minutes<60?`${minutes} 分钟`:minutes<1440?`${Math.ceil(minutes/60)} 小时`:minutes<2880?'明天':`${Math.ceil(minutes/1440)} 天`;};

  const localDate = date => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  const dateMs = value => typeof value === 'number' ? value : Date.parse(value) || 0;
  const ROUND_STAGES={ 'pick-zh':'英选中','pick-en':'中选英',listen:'听音辨义',cloze:'语境判断',flash:'裸词认识',meaning:'释义回忆',spell:'看义拼写',dictation:'听音拼写' };
  const DEFAULT_ROUND_STAGES=['pick-zh','cloze','flash'];
  function configuredStages(){const allowed=Object.keys(ROUND_STAGES),saved=getState().wordsRoundStages;const valid=Array.isArray(saved)?[...new Set(saved.filter(x=>allowed.includes(x)))]:[];return valid.length?valid:DEFAULT_ROUND_STAGES.slice();}
  function refreshStages(){
    persist();
    document.querySelector('.vocab-round-settings').outerHTML=renderRoundSettings();
  }
  function renderRoundSettings(){
    const stages=configuredStages(),first=getState().wordsFirstRound||'meaning';
    return `<section class="vocab-round-settings"><div class="vocab-round-settings-head"><div><b>循环关卡</b><small>各词穿插练习，顺序调整对下一组生效</small></div><label>首关提示<select data-vocab-select="first-round"><option value="meaning" ${first==='meaning'?'selected':''}>单词与词义</option><option value="sentence" ${first==='sentence'?'selected':''}>真题例句</option></select></label></div><label class="vocab-round-style">学习模式<select data-vocab-select="study-mode">${[['round','循环关卡'],['flash','看词忆义'],['meaning','看义忆词'],['pick-zh','英选中'],['pick-en','中选英'],['listen','听音辨义'],['cloze','语境填空'],['spell','普通拼写'],['dictation','听音拼写']].map(([id,label])=>`<option value="${id}" ${mode===id?'selected':''}>${label}</option>`).join('')}</select></label><div class="vocab-round-stage-list">${[...stages,...Object.keys(ROUND_STAGES).filter(id=>!stages.includes(id))].map(id=>[id,ROUND_STAGES[id]]).map(([id,label])=>{const checked=stages.includes(id),index=stages.indexOf(id);return `<div class="vocab-round-stage ${checked?'is-enabled':''}"><label><input type="checkbox" data-round-stage="${id}" ${checked?'checked':''} ${checked&&stages.length===1?'disabled':''}><span>${checked?(index+1)+'. ':''}${label}</span></label><div><button data-vocab-action="round-move" data-stage="${id}" data-step="-1" aria-label="${label} 上移" ${!checked||index===0?'disabled':''}>↑</button><button data-vocab-action="round-move" data-stage="${id}" data-step="1" aria-label="${label} 下移" ${!checked||index===stages.length-1?'disabled':''}>↓</button></div></div>`;}).join('')}</div></section>`;
  }
  function startNewWords(next=false) {
    undoState=null;
    yearFilter=originFilter=addedFilter="all";
    const s=getState(), today=localDate(new Date());
    const sourceId=s.wordSource==='extra'?'extra':'outline';
    const archived=s.wordBatches?.[sourceId];
    const pending=s.wordsRoundsBySource?.['batch:'+sourceId];
    if(!next&&mode==='round'&&pending?.active&&pending.words.some(w=>getBook(w))){
      s.wordsNewBatch=pending.words;s.wordsNewBatchSource=sourceId;
      pending.date=s.wordsNewBatchDate=today;persist();
    }
    if(archived?.date===today&&s.wordsNewBatchSource!==sourceId){
      s.wordsNewBatch=archived.words;s.wordsNewBatchDate=archived.date;s.wordsNewBatchSource=sourceId;

    }
    if (!next && s.wordsNewBatchDate === today && s.wordsNewBatchSource===sourceId && Array.isArray(s.wordsNewBatch) && s.wordsNewBatch.length) {
      page='study';filter='batch';query='';revealed=false;spellChecked=false;spellInput='';hintContext=false;resetSession();
      const existing=roundState('batch');if(mode==='round'&&(!existing||existing.date!==today||existing.source!=='batch'))startRounds(s.wordsNewBatch,'batch');
      if (!selectedBook().length && window.toast) toast('今天这批新词已学完');
      renderWords(); return;
    }
    const count=Math.max(1,Math.min(200,Math.trunc(Number(s.wordsNewDaily))||10));
    query='';
    const candidates=window.dailyWordList(count);
    if (!candidates.length) {page='today';filter='due';renderWords();toast('这本词书已无未学词，可切换词书或复习');return;}
    const batch=[];
    candidates.forEach(word => {const lemma=lemmaOf(word);if(getBook(lemma)){batch.push(lemma);return;}const context=examContextMap().get(lemma)?.[0];const key=addWord(lemma,{...(context||{source:sourceId==='extra'?'考研真题拓展词库 · 每日新词':'考研大纲词库 · 每日新词'}),origin:'daily-new',wordSource:sourceId,autoAdded:true},false);if(key)batch.push(key);});
    s.wordsNewBatch=batch;s.wordsNewBatchDate=today;s.wordsNewBatchSource=sourceId;s.wordBatches||={};s.wordBatches[sourceId]={date:today,words:batch};persist();
    if(mode==='round')startRounds(batch,'batch');
    page='study';filter='batch';query='';revealed=false;spellChecked=false;spellInput='';hintContext=false;resetSession();
    renderWords();
  }
  window.refreshDailyWords=()=>{
    const s=getState(),source=s.wordsNewBatchSource||s.wordSource||'outline';
    if(s.wordsNewBatchDate===localDate(new Date())&&s.wordsNewBatch?.length){s.wordBatches||={};s.wordBatches[source]={date:s.wordsNewBatchDate,words:s.wordsNewBatch};}

    s.wordsNewBatch=[];s.wordsNewBatchDate='';s.wordsNewBatchSource='';persist();
    page='study';filter='batch';startNewWords();
  };
  function renderLibrary() {
    const all=libraryEntries(), size=30, pages=Math.max(1,Math.ceil(all.length/size));
    libraryPage=Math.min(libraryPage,pages-1);
    const visible=all.slice(libraryPage*size,(libraryPage+1)*size);
    const outline=outlineWords(), phrases=outline.filter(w=>w.includes(' ')).length;
    return `<div class="vocab-library-summary"><span>${all.length.toLocaleString()} 项 · ${filter==='mastered'?'手动标记已掌握的词':filter==='extended'?'真题中出现的大纲外词汇':filter==='all'?'全部离线词条':'大纲 '+(outline.length-phrases)+' 词，另有 '+phrases+' 个短语'} · ${filter==='mastered'?'可随时恢复学习':'按真题频次排序'}</span><button data-vocab-action="use-library">${filter==='all'?'返回学习计划':filter==='mastered'?'返回完整词典':'学习这本词书'}</button></div>${renderList(visible,true)}<div class="vocab-pagination"><button data-vocab-action="library-page" data-step="-1" ${libraryPage===0?'disabled':''}>‹ 上一页</button><span>${libraryPage+1} / ${pages}</span><button data-vocab-action="library-page" data-step="1" ${libraryPage>=pages-1?'disabled':''}>下一页 ›</button></div>`;
  }
  function renderBookFilters(entries) {
    const years=[...new Set(entries.flatMap(x => (x.item.contexts || []).map(contextYear).filter(Boolean)))].sort().reverse();
    const origins=[...new Set(entries.flatMap(x => (x.item.contexts || []).map(contextOrigin).filter(Boolean)))].sort();
    return `<div class="vocab-book-filters"><label>真题年份<select data-vocab-select="year">${[['all','全部年份'],...years.map(y=>[y,y])].map(([v,t])=>`<option value="${esc(v)}" ${yearFilter===v?'selected':''}>${esc(t)}</option>`).join('')}</select></label><label>文章来源<select data-vocab-select="origin">${[['all','全部来源'],...origins.map(x=>[x,x])].map(([v,t])=>`<option value="${esc(v)}" ${originFilter===v?'selected':''}>${esc(t)}</option>`).join('')}</select></label><label>加入时间<select data-vocab-select="added">${[['all','全部时间'],['today','今天'],['7','近 7 天'],['30','近 30 天']].map(([v,t])=>`<option value="${esc(v)}" ${addedFilter===v?'selected':''}>${esc(t)}</option>`).join('')}</select></label></div>`;
  }

  function renderList(entries, library=false, emptyNote='') {
    if (!entries.length) return `<div class="vocab-empty${library?'':' vocab-filter-empty'}"><span>⌕</span><b>${query ? '没有找到匹配的单词' : library && !query ? '搜索词汇开始学习' : library ? '没有匹配词条' : '这里暂时没有单词'}</b><small>${esc(emptyNote || (query ? '请尝试英文单词或中文释义。' : library ? '可搜索英文单词或中文释义' : '查词后点击“加入生词本”，单词会保留原句语境'))}</small></div>`;
    return `<div class="vocab-list">${entries.map(({word,item,review=getReview(word),dict}) => `<article class="vocab-row">
      <button class="vocab-row-main" data-vocab-action="lookup" data-word="${esc(word)}"><span class="vocab-row-title">${esc(word)} ${autoBookEntry(item)?'<i class="vocab-tag vocab-tag-auto">自动学习</i>':''} ${isOutlineWord(word)?'<i class="vocab-tag">大纲</i>':dict.frequency?'<i class="vocab-tag vocab-tag-paper">真题</i>':''}</span><span class="vocab-row-meaning">${posHTML(dict,true)}${esc(dict.meaning || item?.meaning || '释义待补充')}</span><span class="vocab-row-meta">${[dict.ipa,dict.frequency&&`真题 ${dict.frequency} 次`,item?.addedAt&&reviewLabel(review),item?.addedAt&&`加入 ${new Date(dateMs(item.addedAt)).toLocaleDateString('zh-CN')}`].filter(Boolean).map(esc).join(' · ')}</span></button>
      <span class="vocab-mastery" data-mastery="${esc(masteryLabel(review,item))}">${esc(masteryLabel(review,item))}</span>
      ${review.mastered?`<button class="vocab-restore-mastered" data-vocab-action="restore-mastered" data-word="${esc(word)}">恢复学习</button>`:!window.isSavedWord(word) ? `<button class="vocab-add-icon" data-vocab-action="save" data-word="${esc(word)}" aria-label="加入生词本">＋</button>` : `<button class="vocab-remove" data-vocab-action="remove" data-word="${esc(word)}" aria-label="移出生词本">×</button>`}
      ${(item?.contexts || []).filter(c => c.sentence).slice(0,1).map(c => `<div class="vocab-row-context">${c.source ? `<small>${esc(c.source)}</small>` : ''}${highlighted(c.sentence,word)}${Number(c.year)>0&&Number.isInteger(Number(c.section))&&Number(c.section)>=0?`<button data-vocab-action="open-context" data-year="${esc(c.year)}" data-section="${esc(c.section)}">打开真题　›</button>`:''}</div>`).join('')}
    </article>`).join('')}</div>`;
  }
  function renderWordList(entries,emptyNote=''){
    const size=30,pages=Math.max(1,Math.ceil(entries.length/size));
    wordListPage=Math.min(wordListPage,pages-1);
    const visible=entries.slice(wordListPage*size,(wordListPage+1)*size);
    return `${renderList(visible,false,emptyNote)}${pages>1?`<div class="vocab-pagination"><button data-vocab-action="word-list-page" data-step="-1" ${wordListPage===0?'disabled':''}>‹ 上一页</button><span>${wordListPage+1} / ${pages} · 共 ${entries.length} 词</span><button data-vocab-action="word-list-page" data-step="1" ${wordListPage>=pages-1?'disabled':''}>下一页 ›</button></div>`:''}`;
  }
  function choices(word,reverse) {
    const meaning=w=>dictEntry(w).meaning;
    if(!meaning(word)) return '';
    const pool=outlineWords();
    const options=[word], seen=new Set([meaning(word)]);
    for(let i=0;i<60&&options.length<4;i++){
      const other=pool[Math.floor(Math.random()*pool.length)], text=meaning(other);
      if(!text||seen.has(text)||text.length>48) continue;
      seen.add(text);
      options.push(other);
    }
    const correct=Math.floor(Math.random()*options.length);
    [options[0],options[correct]]=[options[correct],options[0]];
    return '<div class="vocab-choices">'+options.map((v,i)=>`<button data-vocab-action="pick" data-right="${v===word}"><b>${'ABCD'[i]}</b>${esc(reverse?v:meaning(v))}</button>`).join('')+'</div>';
  }
  const roundKey=source=>source==='batch'?`batch:${getState().wordsNewBatchSource||getState().wordSource||'outline'}`:source;
  const roundState=(source=filter)=>{const s=getState(),round=s.wordsRoundsBySource?.[roundKey(source)]||(s.wordsRound?.sourceKey===roundKey(source)?s.wordsRound:null);if(round)s.wordsRound=round;return round;};
  const isSpell=stage=>stage==='spell'||stage==='dictation';
  const roundStages=round=>round?.spellOnly?.[reviewKey(currentRoundWord(round))]?['spell']:Array.isArray(round?.stages)&&round.stages.length?round.stages:['pick-zh','cloze','flash'];

  const currentRoundWord=round=>round?.words?.[round.index];
  const learnable=word=>!!getBook(word)&&!getReview(word).mastered;
  function startRounds(words,source='batch',dueSelection=false) {
    const s=getState();
    const key=roundKey(source),existing=s.wordsRoundsBySource?.[key];
    if(existing?.active&&(source!=='all'||existing.review===dueSelection&&existing.words.length===words.length&&existing.words.every((w,i)=>w===words[i]))){s.wordsRound=existing;return;}
    undoState=null;
    const review=source==='due'||dueSelection;
    const stages=review?['flash','pick-zh','meaning']:configuredStages();
    const list=[...new Set(words)].filter(learnable);if(!list.length)return;
    s.wordsRoundsBySource||={};s.wordsRound=s.wordsRoundsBySource[key]={date:localDate(new Date()),startedAt:now(),sourceId:source==='batch'?(s.wordsNewBatchSource||s.wordSource||'outline'):source,sourceKey:key,words:list,source,review,seed:Math.floor(Math.random()*100000),stages:[...stages],queue:list.slice(1),retry:{},round:0,index:0,phase:'question',answers:{},active:true,committed:false};
    if(review){
      const spell=list.filter(w=>spellFirst(getReview(w)));
      for(const w of spell)(s.wordsRound.spellOnly||={})[reviewKey(w)]=true;
    }
    persist();
  }
  function example(context,word,open=false,mask=false){
    const line=paperText(context.sentence).trim(),source=context.source||'真题例句';
    const zh=window.SENTENCE_ZH?.[line]||window.SUPPLEMENT?.[line]||context.translation||'';
    const display=mask?line.replace(token,w=>lemmaOf(w)===word?'＿＿＿':w):line;
    return `<div class="vocab-example"><div class="vocab-round-sentence"><span class="word-sentence" data-sentence="${esc(line)}">${clickable(display,source,word)}</span></div>
      <div class="example-tools"><button data-vocab-action="speak" data-example-audio data-word="${esc(line)}">▶ 朗读例句</button>${zh?`<button data-vocab-action="example-zh" aria-expanded="${open}">${open?'收起译文':'查看译文'}</button>`:''}</div>
      ${zh?`<div class="vocab-round-translation" ${open?'':'hidden'}>${esc(zh)}</div>`:''}<small>${esc(source)}</small></div>`;
  }
  function studyContext(current,round){
    const saved=current.item.contexts?.find(c=>c.sentence&&c.sentence.trim().split(/\s+/).length>=4);
    const examples=examContextMap().get(current.word)||[];
    const real=examples[((round?.seed||0)+(round?.round||0))%examples.length];
    if(saved&&!autoBookEntry(current.item)&&(saved.translation||window.SENTENCE_ZH?.[saved.sentence]))return saved;
    return real||saved;
  }
  function spellPrompt(word,meaning,listen,round){
    const checked=!round&&spellChecked, right=term(spellInput)===term(word);
    const result=right?'拼写正确':spellInput.trim()?'拼写有误':'已查看答案';
    return `<div class="spell-panel">
      ${listen?'':`<div class="vocab-prompt-meaning">${esc(meaning)}</div>`}
      <button class="spell-replay" data-vocab-action="speak" data-word="${esc(word)}">♪　播放单词</button>
      ${checked?`<p class="vocab-spell-result ${right?'is-right':'is-wrong'}">${result}</p>${!right&&spellInput.trim()?`<del>${esc(spellInput)}</del>`:''}<strong>${esc(word)}</strong>`:`
      <input class="vocab-spell-input" id="${round?'vocab-round-spell':'vocab-spell'}" aria-label="输入英文拼写" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="输入英文单词" value="${round?'':esc(spellInput)}">
      <button class="btn" data-vocab-action="${round?'round-spell':'check-spell'}">检查拼写</button>
      ${round?'':'<button class="spell-skip" data-vocab-action="skip-spell">直接看答案</button>'}`}
    </div>`;
  }
  function roundPrompt(word,d,context,round) {
    const stage=roundStages(round)[round.round],first=getState().wordsFirstRound||'meaning';
    const ipa='';
    const label={flash:'裸词认识',meaning:'看义忆词', 'pick-zh':'四选一 · 词选义','pick-en':'四选一 · 义选词',listen:'听音辨义',cloze:'真题语境',spell:'看义拼写',dictation:'听音拼写'}[stage]||stage;
    if(round.review&&stage!=='pick-zh'&&!isSpell(stage)){
      const front=stage==='flash'?`<h2 class="vocab-card-word">${esc(word)}</h2><div class="vocab-round-pron"><button class="vocab-audio" data-vocab-action="round-speak" aria-label="播放单词">♪</button></div>`:`<div class="vocab-prompt-meaning">${esc(d.meaning||'')}</div>`;
      return `<p class="vocab-round-kicker">第 ${round.round+1} 关 · ${stage==='flash'?'看英文想词义':'看中文回忆英文'}</p>${front}<div class="vocab-round-self"><button data-vocab-action="round-answer" data-known="yes">认识</button><button data-vocab-action="round-answer" data-known="hard">费力想起</button><button data-vocab-action="round-answer" data-known="no">不认识</button></div>`;
    }
    if(stage==='pick-zh'){
      if(!round.review&&round.round===0&&first==='sentence'&&context?.sentence){return `<p class="vocab-round-kicker">第 ${round.round+1} 关 · 结合例句选词义</p><h2 class="vocab-card-word">${esc(word)}</h2><div class="vocab-round-pron">${esc(ipa)} <button class="vocab-audio" data-vocab-action="round-speak" data-word="${esc(word)}" aria-label="播放单词">♪</button></div>${example(context,word)}${choices(word,false)}`;}
      return `<p class="vocab-round-kicker">第 ${round.round+1} 关 · ${label}</p><h2 class="vocab-card-word">${esc(word)}</h2><div class="vocab-round-pron">${esc(ipa)} <button class="vocab-audio" data-vocab-action="round-speak" data-word="${esc(word)}" aria-label="播放单词">♪</button></div>${choices(word,false)}`;
    }
    if(stage==='pick-en')return `<p class="vocab-round-kicker">第 ${round.round+1} 关 · ${label}</p><div class="vocab-prompt-meaning">${esc(d.meaning||'词典暂无释义')}</div>${choices(word,true)}`;
    if(stage==='listen')return `<p class="vocab-round-kicker">第 ${round.round+1} 关 · ${label}</p><button class="vocab-round-listen" data-vocab-action="speak" data-word="${esc(word)}">♪　播放单词</button>${choices(word,false)}`;
    if(stage==='cloze'){
      const sentence=context?.sentence?example(context,word):`<b class="vocab-round-fallback-word">${esc(word)}</b>`;
      return `<p class="vocab-round-kicker">第 ${round.round+1} 关 · ${label}</p>${sentence}<p class="vocab-round-prompt">${context?.sentence?'在这句话里，这个词是什么意思？':'暂无真题例句，你认识这个词吗？'}</p>${roundSelf()}`;
    }
    if(stage==='flash')return `<p class="vocab-round-kicker">第 ${round.round+1} 关 · ${label}</p><h2 class="vocab-card-word">${esc(word)}</h2><div class="vocab-round-pron">${esc(ipa)} <button class="vocab-audio" data-vocab-action="round-speak" data-word="${esc(word)}" aria-label="播放单词">♪</button></div><p class="vocab-round-prompt">不看提示，你认识这个词吗？</p>${roundSelf()}`;
    if(stage==='meaning')return `<p class="vocab-round-kicker">第 ${round.round+1} 关 · ${label}</p><div class="vocab-prompt-meaning">${esc(d.meaning||'词典暂无释义')}</div><p class="vocab-round-prompt">你能想起对应的英文吗？</p>${roundSelf()}`;
    return `<p class="vocab-round-kicker">第 ${round.round+1} 关 · ${label}</p>${spellPrompt(word,d.meaning||'词典暂无释义',stage==='dictation',true)}`;
  }
  function roundSelf(){return '<div class="vocab-round-self"><button data-vocab-action="round-answer" data-known="yes">认识</button><button data-vocab-action="round-answer" data-known="no">不认识</button></div>';}
  function roundDetails(current,context,answer,round){
    const {word,item,dict}=current, extras=window.wordExtras?.(word,(round.seed||0)+round.round,example)||'';
    const saved=manualBookEntry(getBook(word));
    const next=getReview(word);
    const feedback=isSpell(roundStages(round)[round.round])&&!answer?'拼写待补练 · 保留词义进度':round.review?(round.lastAnswer==='hard'?'模糊':answer?'认识':'未记住')+(round.scheduled?.[reviewKey(word)]?'':' · 稍后再练'):answer?'记住了':'关卡已重置 · 本组结束后安排巩固';
    return `<div class="vocab-round-detail"><p class="vocab-round-feedback ${answer?'is-known':'is-unknown'}">${feedback}${round.scheduled?.[reviewKey(word)]?`${next.lastMistakes&&!round.spellOnly?.[reviewKey(word)]?' · 本轮错 '+next.lastMistakes+' 次':''} · 下次复习 ${esc(reviewLabel(next))}`:''}</p>${round.typed&&!answer?`<div class="spell-correction">你的拼写 <del>${esc(round.typed)}</del></div>`:''}<div class="vocab-round-detail-word"><h2>${esc(word)}</h2><button class="vocab-audio" data-vocab-action="speak" data-word="${esc(word)}" aria-label="播放单词">♪</button><small>${esc(dict.ipa||'')}</small></div>${posHTML(dict)}<p class="vocab-round-meaning">${esc(dict.meaning||item?.meaning||'词典暂无释义')}</p><div class="vocab-detail-tools"><button class="study-word-log" data-vocab-action="lookup" data-word="${esc(word)}">${esc(masteryLabel(next,item))} · 学习历史　›</button>${skipButton}</div>${context?.sentence?example(context,word,true):''}${extras}<div class="vocab-round-detail-actions"><button data-vocab-action="round-save" data-word="${esc(word)}">${saved?'已加入生词本':'加入生词本'}</button><button class="btn" data-vocab-action="round-next">下一词</button></div></div>`;
  }
  function renderRoundsReview(round){
    const word=currentRoundWord(round),item=word&&getBook(word),current=item?{word,item,dict:dictEntry(word)}:null;
    if(round.phase==='complete'||!round.active){
      const failed=w=>round.review?round.grades?.[reviewKey(w)]<3:round.spelling?.[reviewKey(w)]||round.answers[reviewKey(w)]?.length!==roundStages(round).length;
      const count=round.words.filter(failed).length,mastered=Number(round.masteredCount)||0;
      const rows=[...round.words].sort((a,b)=>Number(failed(b))-Number(failed(a))).map(w=>`<span><b>${esc(w)}</b><em class="${failed(w)?'retry':''}">${failed(w)?'待重练':round.retry?.[reviewKey(w)]?'重练通过':'已通过'}</em><small>${esc(reviewLabel(getReview(w)))}</small></span>`).join('');
      return `<section class="vocab-round-card vocab-round-done"><h2>本组学习完成</h2>${undoButton()}
        <p>共 ${round.words.length+mastered} 词${mastered?`　·　已熟记 ${mastered}`:''}${rows?`　·　通过 ${round.words.length-count}　·　待重练 ${count}`:''}</p>
        ${rows?`<h3>下次复习</h3><div class="vocab-round-next-due">${rows}</div>`:''}
        ${mastered?'<p>已熟记的词暂停复习，可在「已掌握」中恢复学习。</p>':''}
        <div class="vocab-round-detail-actions"><button data-vocab-action="round-exit">返回单词</button>${round.source==='batch'?'<button class="btn" data-vocab-action="next-batch">开始下一组</button>':reviewSchedule().due.length?'<button class="btn" data-vocab-action="start-review">继续复习</button>':'<button class="btn" data-vocab-action="start-new">学习今日新词</button>'}</div></section>`;
    }
    if(!current||getReview(word).mastered){
      // 退出练习期间可能移除了生词，保留队列中其他词的关数。
      round.words=round.words.filter(learnable);
      round.queue=(round.queue||round.words.filter(w=>!round.scheduled?.[reviewKey(w)])).filter(learnable);
      advanceRound(round);
      persist();return renderRoundsReview(round);
    }
    const context=studyContext(current,round);
    const steps=w=>round.spellOnly?.[reviewKey(w)]?1:round.stages.length;
    const mastered=Number(round.masteredCount)||0,skippedSteps=Number(round.skippedSteps)||0;
    const stages=roundStages(round),progress=round.words.reduce((n,w)=>n+(round.review&&round.scheduled?.[reviewKey(w)]?steps(w):round.answers[reviewKey(w)]?.length||0),skippedSteps),total=round.words.reduce((n,w)=>n+steps(w),skippedSteps),stage=stages[round.round],direct=stage==='spell'||stage==='dictation'?'round-spell-skip':'round-direct';
    const speakTarget=round.phase==='detail'?'':`data-vocab-action="round-speak" data-word="${esc(word)}"`;
    return `<section class="vocab-round-card ${round.phase==='question'?'vocab-front':''}" ${speakTarget}><div class="vocab-round-top"><button data-vocab-action="round-exit">‹ 退出本组</button><span>第 ${round.round+1}/${stages.length} 关 · ${round.words.length+mastered} 词</span>${undoButton()}</div><div class="vocab-progress-track"><i style="width:${Math.min(100,progress/Math.max(1,total)*100)}%"></i></div>${round.phase==='detail'?roundDetails(current,context,!!round.lastAnswer,round):`<div class="vocab-round-question">${roundPrompt(word,current.dict,context,round)}</div><div class="vocab-front-actions">${skipButton}<button class="vocab-round-direct" data-vocab-action="${direct}">直接看答案</button></div>`}</section>`;
  }
  function activeReview(all) {const entries=selectedBook(all).filter(x=>!x.review.mastered&&!reviewedSession.has(x.word));const resumed=entries.find(x=>x.word===resumeWord);return resumed||entries[0]||null;}
  function renderReview(startDue=false,all) {
    if(mode==='round'){
      const source=filter;
      let round=roundState(source);
      if(round?.active)return renderRoundsReview(round);
      if(round?.phase==='complete'&&round.source===source&&(round.date===localDate(new Date())||undoState?.roundKey===round.sourceKey)&&(source!=='due'||!startDue||!selectedBook(all).length))return renderRoundsReview(round);
      const words=filter==='batch'?(getState().wordsNewBatch||[]).filter(w=>!getReview(w).mastered):selectedBook(all).filter(x=>!x.review.mastered).map(x=>x.word);
      if(words.length){startRounds(words,source);round=roundState();return renderRoundsReview(round);}
      if(round?.source===source&&round.phase==='complete'&&round.date===localDate(new Date()))return renderRoundsReview(round);
    }
    const entries = selectedBook(all).filter(x=>!x.review.mastered&&!reviewedSession.has(x.word)), current = activeReview(all);
    if (!current) {
      const done = filter === 'batch', any = reviewedSession.size>0 || bookEntries().length > 0;
      return `<section class="vocab-review-empty"><div class="vocab-complete-mark">${done ? '✓' : '✦'}</div><h2>${done ? '这一组今天学完了' : any ? '今日复习已完成' : '从考研大纲词汇开始'}</h2><p>${done ? `本轮完成 ${reviewedSession.size} 个词。${sessionResults.mastered?`已熟记 ${sessionResults.mastered} 个。`:''}忘记 ${sessionResults.again} 个，模糊 ${sessionResults.hard} 个，记得 ${sessionResults.good} 个，简单 ${sessionResults.easy} 个。暂未到期的词会在后续复习中出现。` : any ? '可以开始今天的新词，也可以按年份和来源挑选生词。' : '从大纲词汇和真题高频词开始，每天学一小批，复习会自动安排。'}</p>${undoButton()}<button class="btn" data-vocab-action="${done || any ? 'to-book' : 'start-new'}">${done || any ? '查看生词本' : '开始系统背词'}</button>${done || any ? '<button class="vocab-secondary-action" data-vocab-action="next-batch">开始下一组</button>' : ''}</section>`;
    }
    const review=current.review, word=current.word, d=current.dict, context=studyContext(current), form=context?formInContext(word,context):word;
    const spelling=mode==='spell'||mode==='dictation';
    const batch=filter==='batch',batchTotal=(getState().wordsNewBatch||[]).length,shown=revealed||(spelling&&spellChecked),meaning=d.meaning||current.item.meaning||'词典暂无释义';
    const contextLine=context?.sentence||'', cloze=word.includes(' ')?contextLine.split(word).join('＿＿＿'):contextLine.replace(token,(x)=>lemmaOf(x)===word?'＿＿＿':x);
    const route=context?.year&&context.section>=0?`<button class="vocab-context-link" data-vocab-action="open-context" data-year="${esc(context.year)}" data-section="${esc(context.section)}">回到真题　›</button>`:'';
    const prompt=mode==='meaning'||mode==='pick-en'?`<div class="vocab-prompt-label">回忆这个中文意思对应的英文</div><div class="vocab-prompt-meaning">${esc(meaning)}</div>`:mode==='cloze'?`<div class="vocab-prompt-label">读句子，想想空格里的单词</div><blockquote class="vocab-cloze">${cloze.includes('＿＿＿')?example(context,word,false,true):esc('暂无可用例句，请根据释义回忆：'+meaning)}</blockquote>`:spelling?`<div class="vocab-prompt-label">${mode==='dictation'?'听读音拼出英文':'根据释义拼出英文'}</div>${spellPrompt(word,meaning,mode==='dictation',false)}`:`<h2 class="vocab-card-word">${esc(mode==='listen'?'听音辨义':word)}</h2><div class="vocab-card-pron">${mode==='listen'?'':esc(d.ipa||'')} <button class="vocab-audio" data-vocab-action="speak" data-word="${esc(word)}" aria-label="播放单词"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 6q6 6 0 12"/></svg></button></div>${mode==='listen'?'<p class="vocab-prompt-label">听读音，回忆单词和意思</p>':''}`;
    const cue=!shown&&hintContext&&contextLine?`<div class="vocab-hint-context"><small>${esc(context.source||'真题例句')}</small>${example(context,word,false,true)}${route}</div>`:'';
    const answer=shown?`<div class="vocab-answer"><div class="vocab-answer-word">${esc(word)} ${form!==word?`<button class="vocab-context-link" data-vocab-action="speak" data-word="${esc(form)}">文中读作 ${esc(form)} ▶</button>`:''} ${isOutlineWord(word)?'<span class="vocab-tag">考研大纲词</span>':''}</div>${posHTML(d)}<p>${esc(meaning)}</p>${d.observed?`<small>真题词频 ${esc(d.frequency)} 次</small>`:''}${contextLine?`<blockquote>${example(context,word,true)}${route}</blockquote>`:'<p class="vocab-no-context">暂无这个词的真题例句。</p>'}</div>`:'';
    const schedule=grade=>{const r=nextReview(review,grade);return reviewTime(r)?scheduleLabel(reviewAt(r)):reviewDate(reviewAt(r));};
    return `<section class="vocab-review-card" data-vocab-action="speak" data-word="${esc(word)}"><div class="vocab-card-top"><button class="vocab-exit" data-vocab-action="to-book">‹ 生词本</button><span>${batch?`今日新词 · ${batchTotal-entries.length+1} / ${batchTotal}`:filter==='due'?'今日复习':'自定义复习'} · 剩余 ${entries.length} 词</span><label class="vocab-mode-select"><span>训练方式</span><select data-vocab-select="mode">${[['flash','看词忆义'],['meaning','看义忆词'],['pick-zh','英选中'],['pick-en','中选英'],['listen','听音辨义'],['cloze','语境填空'],['spell','普通拼写'],['dictation','听音拼写']].map(([m,l])=>`<option value="${m}" ${mode===m?'selected':''}>${l}</option>`).join('')}</select></label><button class="vocab-mode" data-vocab-action="mode" data-mode="${spelling?'flash':'spell'}">${spelling?'返回看词':'快速拼写'}</button>${undoButton()}</div><div class="vocab-progress-track"><i style="width:${batch&&batchTotal?Math.min(100,reviewedSession.size/batchTotal*100):Math.min(100,reviewedSession.size/Math.max(1,reviewedSession.size+entries.length)*100)}%"></i></div><div class="vocab-card-question ${shown?'is-revealed':''}">${prompt}</div>${!shown&&mode.startsWith('pick-')?choices(word,mode==='pick-en'):''}${cue}${skipButton}${!shown&&!spelling?`<div class="vocab-recall-actions">${contextLine&&mode!=='cloze'?'<button data-vocab-action="hint">真题提示</button>':''}${mode!=='listen'?'<button class="btn" data-vocab-action="reveal">查看释义</button>':'<button class="btn" data-vocab-action="reveal">我想好了，查看答案</button>'}</div>`:''}${answer}${shown?`<div class="vocab-rating"><button data-vocab-action="rate" data-rating="again"><b>忘记</b><small>${schedule(1)}</small></button><button data-vocab-action="rate" data-rating="hard"><b>模糊</b><small>${schedule(2)}</small></button><button data-vocab-action="rate" data-rating="good"><b>记得</b><small>${schedule(3)}</small></button><button data-vocab-action="rate" data-rating="easy"><b>简单</b><small>${schedule(4)}</small></button></div>`:''}</section>`;
  }
  function activeDue(){
    const r=getState().wordsRoundsBySource?.due;
    return !!r?.active;
  }
  window.refreshReviews=()=>{
    const panel=document.querySelector('.review-plan');
    if(!panel||panel.dataset.day===localDate(new Date())&&!(Number(panel.dataset.nextReview)>0&&Number(panel.dataset.nextReview)<=now()))return;
    const open=panel.querySelector('details').open,input=document.activeElement;
    const pos=input?.matches('[data-vocab-search]')?input.selectionStart:null;
    renderWords({},true);
    document.querySelector('.review-plan details').open=open;
    if(pos!==null){
      const search=document.querySelector('[data-vocab-search]');
      search.focus({preventScroll:true});search.setSelectionRange(pos,pos);
    }
  };
  function renderWords(arg={},preserveScroll=false) {
    const restoreY=preserveScroll?window.scrollY:null;
    if(page!=='study'||Object.keys(arg||{}).length)mode=getState().wordsMode||'round';
    if(arg?.today||arg?.newWords||arg?.review||arg?.resume)window.Android?.warmVoice?.();
    if(arg?.resume){
      const resume=arg.resume,s=getState();
      resetSession();undoState=null;page='study';query='';yearFilter=originFilter=addedFilter='all';
      filter=['batch','due'].includes(resume.source)?resume.source:'all';
      resumeWord=term(resume.word);mode=resume.mode||mode;
      if(filter==='all'&&Array.isArray(resume.words))selectedWords=resume.words;
      revealed=spellChecked=hintContext=false;spellInput='';
      if(filter==='batch'){
        const source=resume.sourceId||s.wordsNewBatchSource||s.wordSource||'outline';
        const round=s.wordsRoundsBySource?.['batch:'+source],batch=s.wordBatches?.[source];
        s.wordsNewBatchSource=source;
        s.wordsNewBatch=mode==='round'&&round?.active?round.words:batch?.words||s.wordsNewBatch||[];
        s.wordsNewBatchDate=localDate(new Date());
      }
    }
    if(arg?.today||arg?.newWords||arg?.review||arg?.book||arg?.library){
      undoState=null;yearFilter=originFilter=addedFilter='all';query='';wordListPage=0;revealed=false;spellChecked=false;spellInput='';hintContext=false;resetSession();
      page=arg.book?'book':arg.library?'library':arg.review?'study':'today';filter=arg.book?'all':arg.library?'outline':'due';
      if(arg.newWords)return startNewWords();
    }
    if(page==='study'&&filter==='due'&&mode!=='round'){
      const dueRound=getState().wordsRoundsBySource?.due;
      if(dueRound?.active||dueRound?.spellOnly&&dueRound.phase==='complete'&&!arg.review||reviewSchedule().due.some(x=>spellFirst(x.r)))mode='round';
    }
    const allBookEntries=page==='study'&&mode==='round'&&roundState()?.active?[]:bookEntries(true),total=page==='study'?savedWordCount():allBookEntries.filter(x=>manualBookEntry(x.item)).length,plan=page!=='study'?reviewSchedule():null,due=plan?.due.length||0;
    const dictTotal=Object.keys(window.DICT || {}).length;
    const outline=outlineWords(), phrases=outline.filter(w=>w.includes(' ')).length,outlineCount=outline.length-phrases,extendedCount=extraTerms().length;
    const wordSource=page==='library'?(filter==='extended'?'extra':filter==='all'?'dictionary':'outline'):getState().wordSource==='extra'?'extra':'outline',sourceCount=wordSource==='extra'?extraTerms().length:wordSource==='dictionary'?dictTotal:outlineCount,sourceLabel=wordSource==='extra'?'真题拓展':wordSource==='dictionary'?'完整离线词典':'考研大纲';
    const planPanel=page==='today'?window.wordPlanPanel():'';
    const entries=page==='today'||page==='book'?selectedBook(allBookEntries):[];
    const canReview=entries.some(x=>!x.review.mastered);
    const reviewButton=canReview?`<button class="btn" data-vocab-action="all-review">${page==='today'&&filter==='due'&&!query.trim()&&activeDue()?'继续复习':'复习筛选出的单词'}</button>`:'';
    const narrow=query||page==='book'&&[yearFilter,originFilter,addedFilter].some(v=>v!=='all');
    const note=narrow?'没有匹配的词，请调整搜索或筛选条件。':page==='book'&&filter==='due'?'收藏的生词中暂无到期的词。':dailyEmptyReasons[filter];
    const search=`<label class="vocab-search"><span>⌕</span><input data-vocab-search aria-label="搜索单词或释义" placeholder="搜索英文单词或中文释义" value="${esc(query)}"></label>`;
    const todayPanel=page==='today'&&`${planPanel}${renderRoundSettings()}<div class="vocab-toolbar"><strong>已学单词列表</strong><div class="vocab-filter">${filterButtons(dailyFilterLabels,allBookEntries)}</div>${search}</div>
      <section class="vocab-daily-results"><header class="vocab-results-heading"><strong>${dailyFilterLabels[filter]}</strong><span class="vocab-results-count">${entries.length} 个词${query?' · 搜索结果':''}</span></header>${reviewButton}${renderWordList(entries,note)}</section>`;
    const bookPanel=page==='book'&&`<div class="vocab-toolbar">${search}<div class="vocab-filter">${filterButtons(bookFilterLabels,allBookEntries)}</div></div>${renderBookFilters(allBookEntries.filter(x=>manualBookEntry(x.item)))}${reviewButton}${renderWordList(entries,note)}`;
    const libraryPanel=page==='library'&&`<div class="vocab-toolbar"><div class="vocab-filter"><button class="${filter==='outline'?'selected':''}" data-vocab-action="library-filter" data-filter="outline">大纲 ${outlineCount.toLocaleString()}</button><button class="${filter==='extended'?'selected':''}" data-vocab-action="library-filter" data-filter="extended">真题拓展 ${extendedCount.toLocaleString()}</button><button class="${filter==='all'?'selected':''}" data-vocab-action="library-filter" data-filter="all">完整词典</button><button class="${filter==='mastered'?'selected':''}" data-vocab-action="library-filter" data-filter="mastered">已掌握</button></div><label class="vocab-search"><span>⌕</span><input data-vocab-search placeholder="搜索英文单词或中文释义" value="${esc(query)}"></label></div>${renderLibrary()}`;
    const round=page==='today'?getState().wordsRoundsBySource?.all:null;
    const resume=mode==='round'&&round?.active;
    const homeReview=page==='today'?reviewPanel(plan,activeDue())+(resume?`<section class="vocab-resume"><b>学习进度已保存</b><small>${round.words.length} 个词 · 第 ${round.round+1} / ${roundStages(round).length} 关</small><button class="btn" data-vocab-action="resume-round">继续学习</button></section>`:''):'';
    const focused=page==='study'&&(mode==='round'||!!activeReview(allBookEntries));
    const html=`<div class="vocab-page ${focused?'is-studying':''}">
      <header class="vocab-heading"><div><span class="vocab-eyebrow">WORD STUDIO · 离线词汇</span><h1>单词</h1><p>真题语境 · 间隔复习</p></div><div class="vocab-count"><b>${total}</b><small>我的生词</small></div></header>
      <div class="vocab-tabs" role="tablist"><button class="${page==='today'||page==='study'?'active':''}" data-vocab-action="tab" data-page="today">今日学习 <i data-due-count>${due}</i></button><button class="${page==='book'?'active':''}" data-vocab-action="tab" data-page="book">我的生词</button><button class="${page==='library'?'active':''}" data-vocab-action="tab" data-page="library">词汇库 <i>${sourceCount.toLocaleString()}</i></button></div>
      ${page==='today' ? homeReview+todayPanel : page==='study' ? renderReview(arg.review,allBookEntries) : page==='book' ? bookPanel : libraryPanel}
      <div class="vocab-footnote">${sourceLabel} ${sourceCount.toLocaleString()} 词${wordSource==='outline'?`，另有 ${phrases} 个短语`:''} · ${dictTotal.toLocaleString()} 个离线词典条目</div></div>`;
    view(html);
    if(page==='today')document.querySelector('.review-plan').dataset.day=localDate(new Date());
    if(restoreY!==null)window.scrollTo(0,restoreY);
    if(page==='study'){
      const round=mode==='round'?roundState():null;
      const word=mode==='round'?(round?.active?currentRoundWord(round):null):activeReview()?.word;
      const source=['batch','due'].includes(filter)?filter:'all';
      if(word)window.rememberStudy?.('words',{source,sourceId:source==='batch'?getState().wordsNewBatchSource:source,mode,word,...(selectedWords&&mode!=='round'?{words:selectedWords.filter(w=>!reviewedSession.has(w))}:{})});
      else window.finishStudy?.('words',source);
    }
    document.body.classList.toggle('word-front',!!document.querySelector('.vocab-front'));
    document.body.classList.toggle('word-dock',!!document.querySelector('.vocab-round-detail-actions'));
    if(focused&&!revealed&&!spellChecked&&(mode==='listen'||mode==='dictation'||(getState().autoPronounce==='yes'&&['flash','spell','pick-zh'].includes(mode)))){autoSpeak(activeReview()?.word);}
    const studyRound=page==='study'?roundState():null,stage=roundStages(studyRound)[studyRound?.round];
    if(page==='study'&&mode==='round'&&studyRound?.active&&studyRound.phase==='question'){
      const word=currentRoundWord(studyRound);
      if((studyRound.review&&stage==='flash')||stage==='listen'||stage==='dictation'||(getState().autoPronounce==='yes'&&['flash','pick-zh','cloze','spell'].includes(stage)))autoSpeak(word);
    }
  }
  window.renderWords = renderWords;
  window.backWordPage=()=>{if(document.getElementById('vocab-modal')||page==='today')return false;page='today';if(!own(dailyFilterLabels,filter))filter='due';query='';renderWords();return true;};

  const retention=()=>({light:.86,standard:.9,intense:.94}[getState().reviewIntensity]||.9);
  const scheduler=()=>FSRS.fsrs({enable_fuzz:false,request_retention:retention()});
  const longTerm=()=>FSRS.fsrs({enable_fuzz:false,enable_short_term:false,request_retention:retention()});
  const retryDelay=errors=>(errors>1?5:10)*60000;
  function nextReview(prior,grade,mistakes=0,spelling=0){
    const t=now(),lastMistakes=mistakes+(prior.pendingMistakes||0);
    const spellMistakes=spelling+(prior.pendingSpell||0);
    if(lastMistakes)grade=1;
    const card=(grade>=3?longTerm():scheduler()).next(prior.card||FSRS.createEmptyCard(new Date(t)),new Date(t),grade).card;
    const recentMistakes=Math.min(4,Math.max(0,(prior.recentMistakes||0)+lastMistakes-(grade>=3?1:0)));
    let interval=card.scheduled_days,dueAt=card.due.getTime();
    if(grade===1){
      interval=0;dueAt=t+retryDelay(recentMistakes);
    }else if(!prior.card||grade===2||prior.lastGrade===1||meaningAt(prior)>t&&prior.interval===1){
      const tomorrow=new Date(t);
      tomorrow.setDate(tomorrow.getDate()+1);
      interval=1;dueAt=tomorrow.setHours(0,0,0,0);
    }
    return {card,lastGrade:grade,lastReviewed:t,repetitions:card.reps,interval,dueAt,
      lastMistakes,recentMistakes,pendingMistakes:0,pendingSpell:0,
      spellMistakes:spellMistakes||prior.spellMistakes||0,spellDueAt:spellMistakes?t+retryDelay(spellMistakes):prior.spellDueAt,
      lapses:(prior.lapses||0)+(grade===1?1:0),fuzzy:(prior.fuzzy||0)+(grade===2?1:0)};
  }
  function recordMistake(field='pendingMistakes'){
    const word=activeReview().word,r=getReview(word);
    if(!undoState||undoState.word!==word)captureUndo('single',word);
    r[field]=(r[field]||0)+1;
    getState().reviews[reviewKey(word)]=r;persist();
  }
  function recordHistory(r,grade,source,mistakes=0,spelling=0){
    r.history=(r.history||[]).slice(-19);
    r.history.push({at:r.lastReviewed,grade,dueAt:reviewAt(r),interval:r.interval,source,mistakes:Math.min(99,mistakes),spelling:Math.min(99,spelling)});
  }
  function scheduleRoundWord(round,word){
    const key=reviewKey(word);
    if(round.scheduled?.[key])return;
    const s=getState(),prior=getReview(word),answers=round.answers[key]||[];
    const spelling=round.spelling?.[key]||0;
    const grade=round.grades?.[key]||(round.mistakes?.[key]||answers.some((a,i)=>!a&&!isSpell(round.stages[i]))?1:3);
    if(!(prior.lastReviewed>round.startedAt)){
      if(round.spellOnly?.[key]){
        prior.lastReviewed=now();prior.lastGrade=spelling?1:3;
        prior.spellMistakes=spelling?(prior.spellMistakes||0)+spelling:0;
        prior.spellDueAt=spelling?now()+retryDelay(prior.spellMistakes):0;
      }else Object.assign(prior,nextReview(prior,grade,round.mistakes?.[key]||0,spelling));
      recordHistory(prior,round.spellOnly?.[key]?(spelling?1:3):grade,round.spellOnly?.[key]?'spell':round.source,round.mistakes?.[key]||0,spelling);
      s.reviews[key]=prior;delete s.reviews[word];
      if(window.tick)window.tick(round.source==='batch'?'newWords':'words',word);
    }
    round.scheduled||={};round.scheduled[key]=true;persist();
  }
  function commitRounds(round){
    if(round.committed)return;
    round.words=round.words.filter(learnable);
    round.words.forEach(word=>scheduleRoundWord(round,word));
    round.committed=true;round.active=false;round.phase='complete';window.finishStudy?.('words',round.source);persist();
  }
  function acceptRoundAnswer(known,fuzzy=false){
    const round=roundState(),word=currentRoundWord(round);if(!round?.active||round.phase!=='question'||!word)return;
    captureUndo('round',word,round);
    window.noteStudiedWord(word);round.answers[reviewKey(word)]||=[];round.answers[reviewKey(word)][round.round]=!!known;round.lastAnswer=!!known;
    const k=reviewKey(word),stages=roundStages(round),spelling=isSpell(stages[round.round]);
    if(!known&&!fuzzy){
      const errors=spelling?(round.spelling||={}):(round.mistakes||={});
      errors[k]=(errors[k]||0)+1;
    }
    if(round.spellOnly?.[k]){
      round.grades||={};round.grades[k]=known?3:1;
      scheduleRoundWord(round,word);
    }else if(round.review){
      round.grades||={};round.grades[k]=Math.min(round.grades[k]||3,known?3:fuzzy?2:1);
      if(fuzzy)round.lastAnswer='hard';
      if((round.round===0&&known)||round.round===2)scheduleRoundWord(round,word);
    }else{
      if(!known&&!spelling)round.answers[k]=[];
      if(round.round===stages.length-1&&known&&!round.mistakes?.[k]&&!round.spelling?.[k])scheduleRoundWord(round,word);
    }
    window.answerHaptic?.();round.phase='detail';persist();renderWords();
  }
  function nextRoundWord(){
    const round=roundState();if(!round?.active||round.phase!=='detail')return;
    const word=currentRoundWord(round),key=reviewKey(word);
    // 旧版断点按每个词已通过的关数接续。
    round.queue??=round.words.filter(w=>w!==word&&!round.scheduled?.[reviewKey(w)]);
    round.retry||={};
    const queue=round.queue,passed=round.answers[key]?.length||0;
    if(passed>0&&passed<roundStages(round).length&&!(round.review&&round.scheduled?.[key])){
      queue.splice(Math.min(queue.length,passed===1?2:4),0,word);
    }else if(!passed&&!round.retry[key]&&round.words.length>=3){
      round.retry[key]=true;queue.splice(Math.min(queue.length,2),0,word);
    }
    advanceRound(round);
    persist();renderWords();
  }
  function advanceRound(round){
    if(!round.queue.length)return commitRounds(round);
    const next=round.queue.shift();
    round.phase='question';delete round.typed;round.lastAnswer=null;spellInput='';
    round.index=round.words.indexOf(next);
    round.round=round.answers[reviewKey(next)]?.length||0;
  }
  function rate(word, rating) {
    if(!undoState||undoState.word!==word)captureUndo('single',word);
    resumeWord='';reviewedSession.add(lemmaOf(word));
    const s=getState(),key=reviewKey(word),r=getReview(word);
    const isNew=!r.card && s.wordsNewBatch?.includes(word);
    const grade=r.pendingMistakes?1:({again:1,hard:2,good:3,easy:4}[rating]);
    if(grade===1)rating='again';
    sessionResults[rating]=(sessionResults[rating]||0)+1;
    Object.assign(r,nextReview(r,grade,grade===1&&!r.pendingMistakes?1:0));recordHistory(r,grade,filter,r.lastMistakes||0,r.spellMistakes||0);
    s.reviews[key]=r;delete s.reviews[word]; persist(); if (window.tick) tick(isNew?'newWords':'words',word); revealed=false;spellChecked=false;spellInput=''; renderWords();
    window.answerHaptic?.();
  }

  document.addEventListener('click', e => {
    const hit=e.target.closest?.('.word-hit');
    if (hit) {
      e.preventDefault();
      if(hit.closest('.ex-mock-page'))return;
      wordModal(hit.dataset.word,wordContext(hit),hit.closest('.vocab-round-detail,.vocab-answer')?hit:null);
      if(getState().autoPronounce==='yes')autoSpeak(hit.dataset.word);
      return;
    }
    if(e.target.closest('.vocab-example,.vocab-inline,input,select,label,summary,details')&&!e.target.closest('button'))return;
    const close=e.target.closest?.('[data-vocab-close]'); if (close) {window.closeWord();return;}
    const modalAction=e.target.closest?.('#vocab-modal [data-vocab-action]');
    if (modalAction) {
      const word=modalAction.dataset.word || activeWord, action=modalAction.dataset.vocabAction;
      if(action==='undo'){undoLearning();return;}
      if(action==='mark-mastered'||action==='restore-mastered'){const lookup=modalAction.closest('#vocab-modal').lookup;if(markMastered(word,action==='mark-mastered'))return;updateWordList();wordModal(lookup.word,lookup.context,lookup.anchor);return;}
      if (action==='save'||action==='remove') {
        const lookup=modalAction.closest('#vocab-modal').lookup;
        if(action==='save')addWord(word,lookup.context);else removeWord(word);
        updateWordList();wordModal(lookup.word,lookup.context,lookup.anchor);
        const saveButton=document.querySelector('[data-vocab-action=round-save]');
        if(saveButton&&lemmaOf(saveButton.dataset.word)===word)saveButton.textContent=window.isSavedWord(word)?'已加入生词本':'加入生词本';
        window.toast?.(action==='save'?'已加入生词本':'已从生词本移除');
      }
      if (action==='speak') speakWord(word);
      if (action==='open-context') {window.closeWord();contextRoute({year:modalAction.dataset.year,section:modalAction.dataset.section});}
      return;
    }
    const b=e.target.closest?.('[data-vocab-action]'); if (!b) return;
    const action=b.dataset.vocabAction, word=lemmaOf(b.dataset.word);
    if(action==='master-skip'){
      const current=mode==='round'?currentRoundWord(roundState()):activeReview()?.word;
      if(current)markMastered(current);
      return;
    }
    if(action!=='speak'&&action!=='round-speak') window.stopVoice?.();
    if(action==='undo'){undoLearning();return;}
    if(action==='restore-mastered'){markMastered(word,false);renderWords({},true);return;}
    if (action==='tab') {undoState=null;page=b.dataset.page;yearFilter=originFilter=addedFilter='all';filter=page==='today'?'due':page==='library'?'outline':'all';query='';libraryPage=wordListPage=0;revealed=false;spellChecked=false;spellInput='';hintContext=false;resetSession();renderWords();}
    else if (action==='filter') {undoState=null;filter=b.dataset.filter;wordListPage=0;revealed=false;spellChecked=false;spellInput='';hintContext=false;resetSession();renderWords({},true);}
    else if (action==='lookup') wordModal(b.dataset.word);
    else if (action==='save') {addWord(word);renderWords({},true);if(window.toast)toast('已加入生词本');}
    else if (action==='remove') {removeWord(word);renderWords({},true);if(window.toast)toast('已移出生词本');}
    else if (action==='all-review') {
      if(page==='today'&&filter==='due'&&!query.trim())return renderWords({review:true});
      const due=filter==='due',words=selectedBook().filter(x=>!x.review.mastered).map(x=>x.word);
      if(!words.length)return;
      undoState=null;resetSession();selectedWords=words;filter='all';page='study';query='';
      revealed=spellChecked=hintContext=false;spellInput='';
      if(due&&words.some(w=>spellFirst(getReview(w))))mode='round';
      if(mode==='round')startRounds(words,'all',due);
      renderWords();
    }
    else if (action==='start-review') {undoState=null;renderWords({review:true});}
    else if (action==='resume-round') {page='study';filter='all';query='';renderWords();}
    else if (action==='to-book') {undoState=null;page='book';filter='all';yearFilter=originFilter=addedFilter='all';query='';revealed=false;spellChecked=false;spellInput='';resetSession();renderWords();}
    else if (action==='to-library') {page='library';filter='exam';query='';revealed=false;spellChecked=false;spellInput='';renderWords();document.querySelector('[data-vocab-search]')?.focus();}
    else if (action==='start-new'||action==='next-batch') startNewWords(action==='next-batch');
    else if(action==='use-library'){
      if(filter==='mastered'){filter='all';renderWords();return;}
      if(filter==='all'){page='today';filter='due';renderWords();return;}
      const id=filter==='extended'?'extra':'outline';
      if(id===(getState().wordSource||'outline'))return startNewWords();
      getState().wordSource=id;window.refreshDailyWords();
    }
    else if (action==='library-filter') {filter=b.dataset.filter;libraryPage=0;renderWords({},true);}
    else if (action==='library-page'||action==='word-list-page') {
      if(action==='library-page')libraryPage+=Number(b.dataset.step);
      else wordListPage+=Number(b.dataset.step);
      renderWords({},true);
      document.querySelector('.vocab-list')?.scrollIntoView({block:'start'});
    }
    else if (action==='mode') {undoState=null;mode=b.dataset.mode;getState().wordsMode=mode;persist();revealed=false;spellChecked=false;spellInput='';hintContext=false;renderWords();}
    else if(action==='example-zh'){
      const zh=b.closest('.vocab-example').querySelector('.vocab-round-translation');
      zh.hidden=!zh.hidden;b.setAttribute('aria-expanded',String(!zh.hidden));b.textContent=zh.hidden?'查看译文':'收起译文';
    }
    else if (action==='round-move') {const stages=configuredStages(),i=stages.indexOf(b.dataset.stage),j=i+Number(b.dataset.step);if(i>=0&&j>=0&&j<stages.length){[stages[i],stages[j]]=[stages[j],stages[i]];getState().wordsRoundStages=stages;refreshStages();}}
    else if (action==='round-exit') {undoState=null;page='today';if(!own(dailyFilterLabels,filter))filter='due';query='';renderWords();}
    else if (action==='round-answer') acceptRoundAnswer(b.dataset.known==='yes',b.dataset.known==='hard');
    else if (action==='round-speak') {const round=roundState(),current=currentRoundWord(round);if(current){
      const line=document.querySelector('.vocab-round-pron');
      if(line&&!line.querySelector('span')){const ipa=document.createElement('span');ipa.textContent=dictEntry(current).ipa;line.prepend(ipa);}
      speakWord(current);
    }}
    else if (action==='round-direct'||action==='round-spell-skip') acceptRoundAnswer(false);
    else if (action==='round-next') nextRoundWord();
    else if(action==='round-save'){
      const round=roundState(),current=currentRoundWord(round);
      if(!current||window.isSavedWord(current))return;
      const lookup=document.querySelector('.vocab-inline')?.lookup;
      const sameWord=lookup&&lemmaOf(lookup.word)===lemmaOf(current);
      addWord(current,(sameWord&&lookup.context)||studyContext({word:current,item:getBook(current)},round));
      b.textContent='已加入生词本';
      if(sameWord)wordModal(lookup.word,lookup.context,lookup.anchor);
      toast('已加入生词本');
    }
    else if (action==='round-spell'||action==='check-spell'||action==='skip-spell'){
      const round=action==='round-spell',input=document.getElementById(round?'vocab-round-spell':'vocab-spell');
      const typed=action==='skip-spell'?'':input.value.trim();
      if(!typed&&action!=='skip-spell'){input.focus();toast('请先输入单词，或点直接看答案');return;}
      if(round){
        const r=roundState();r.typed=typed;acceptRoundAnswer(term(typed)===term(currentRoundWord(r)));
      }else{if(term(typed)!==term(activeReview().word))recordMistake('pendingSpell');spellInput=typed;spellChecked=true;renderWords();}
    }
    else if (action==='hint') {hintContext=!hintContext;renderWords();}
    else if(action==='pick'){
      const correct=b.dataset.right==='true';
      if(mode==='round')acceptRoundAnswer(correct);
      else{if(!correct)recordMistake();revealed=true;renderWords();toast(correct?'选对了':'再看一遍释义，稍后复习');}
    }
    else if (action==='reveal') {revealed=true;renderWords();}
    else if (action==='speak') speakWord(b.dataset.word || word);
    else if (action==='open-context') contextRoute({year:b.dataset.year,section:b.dataset.section});
    else if (action==='rate') {const current=activeReview();if(current)rate(current.word,b.dataset.rating);}
  });
  document.addEventListener('keydown',e=>{
    if(e.key!=='Enter'||e.isComposing||e.repeat||!e.target.matches('.vocab-spell-input'))return;
    e.preventDefault();e.target.closest('.spell-panel').querySelector('.btn').click();
  });
  document.addEventListener('input', e => {
    if (e.target.matches?.('[data-vocab-search]')) {query=e.target.value;if(e.isComposing)return;refreshSearch(e.target.selectionStart);}
    if (e.target.id==='vocab-spell') spellInput=e.target.value;
  });
  function refreshSearch(position) {libraryPage=wordListPage=0;renderWords({},true);const input=document.querySelector('[data-vocab-search]');input?.focus({preventScroll:true});input?.setSelectionRange(position,position);}
  document.addEventListener('compositionend', e => {if(e.target.matches?.('[data-vocab-search]')){query=e.target.value;refreshSearch(e.target.selectionStart);}});
  document.addEventListener('change', e => {
    if (e.target.matches?.('[data-vocab-select="daily"]')) {const n=Math.max(1,Math.min(200,Math.trunc(Number(e.target.value))||1));e.target.value=n;getState().wordsNewDaily=n;persist();}
    if (e.target.matches?.('[data-vocab-select="review-intensity"]')) {getState().reviewIntensity=['light','standard','intense'].includes(e.target.value)?e.target.value:'standard';persist();}
    if (e.target.matches?.('[data-vocab-select="mode"],[data-vocab-select="study-mode"]')) {
      undoState=null;mode=e.target.value;getState().wordsMode=mode;persist();
      revealed=spellChecked=hintContext=false;spellInput='';renderWords({},page==='today');
    }
    if (e.target.matches?.('[data-vocab-select="first-round"]')) {getState().wordsFirstRound=e.target.value;persist();}
    if (e.target.matches?.('[data-round-stage]')) {const stages=configuredStages(),id=e.target.dataset.roundStage;if(e.target.checked){if(!stages.includes(id))stages.push(id);}else{if(stages.length<=1){e.target.checked=true;return;}getState().wordsRoundStages=stages.filter(x=>x!==id);refreshStages();return;}getState().wordsRoundStages=stages;refreshStages();}
    if (e.target.matches?.('[data-vocab-select="year"]')) {yearFilter=e.target.value;wordListPage=0;renderWords({},true);}
    if (e.target.matches?.('[data-vocab-select="origin"]')) {originFilter=e.target.value;wordListPage=0;renderWords({},true);}
    if (e.target.matches?.('[data-vocab-select="added"]')) {addedFilter=e.target.value;wordListPage=0;renderWords({},true);}
  });
  function speakWord(text) {if(!text)return;if(window.say)window.say(text);else window.Android?.speak?.(text);}
  function autoSpeak(text) {if(!text)return;if(window.sayAuto)window.sayAuto(text);else speakWord(text);}
  document.addEventListener('keydown', e => {if(e.key==='Escape' && document.getElementById('vocab-modal')) window.closeWord();});
})();
