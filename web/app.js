(() => {
  'use strict';

  const todayKey = () => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  const plainObject = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const baseState = () => ({
    answers: {}, wrong: {}, lastExam: null, book: {}, reviews: {}, lessons: {},
    days: {}
  });
  let state = baseState();
  let activeTab = 'home';
  let currentArg = null;
  let history = [];
  let toastTimer;
  let importMode = '';
  let recoveryOnly = false;
  const packagedPapers = (window.PAPERS || []).slice();
  const packagedNotes = Object.assign({}, plainObject(window.NOTES) ? window.NOTES : {});
  const packagedMeta = Object.assign({}, plainObject(window.PAPER_META) ? window.PAPER_META : {});

  const safeObject = (x, depth = 0) => {
    if (depth > 24) throw new Error('数据层级过深');
    if (Array.isArray(x)) return x.map(v => safeObject(v, depth + 1));
    if (!plainObject(x)) return x;
    const out = {};
    for (const [k, v] of Object.entries(x)) {
      if (['__proto__', 'prototype', 'constructor'].includes(k)) throw new Error('数据字段不安全');
      out[k] = safeObject(v, depth + 1);
    }
    return out;
  };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const writeState = () => {
    let text=JSON.stringify(state);
    if(text.length>1800000){
      const data=fflate.zlibSync(fflate.strToU8(text),{level:1});
      text='z:'+btoa(fflate.strFromU8(data,true));
    }
    localStorage.setItem('state',text);
    window.autoBackup.schedule(state);
  };
  const readState = () => {
    const text=localStorage.getItem('state')??localStorage.getItem('studyState');
    if(text===null)return null;
    const parsed=JSON.parse(text.startsWith('z:')?fflate.strFromU8(fflate.unzlibSync(fflate.strToU8(atob(text.slice(2)),true))):text);
    if(!plainObject(parsed)||!Object.keys(parsed).length)throw Error('学习记录为空');
    return parsed;
  };
  const save = () => { if(recoveryOnly)return; try { writeState(); } catch (_) { toast('学习记录保存失败，请先导出备份'); } };
  const getToday = () => {
    const key = todayKey();
    state.days ||= {};
    return state.days[key] ||= { tasks: {}, counts: { exam: 0, words: 0, grammar: 0 } };
  };
  const tick = (type,detail) => {
    window.studyActivity(type,detail);
    const day = getToday();
    day.counts ||= { exam: 0, words: 0, grammar: 0 };
    day.counts[type] = (day.counts[type] || 0) + 1;
    save();
  };
  const toast = message => {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  };
  const copyText = async value => {
    const text = String(value ?? '');
    try {
      if (window.Android?.copy) window.Android.copy(text);
      else if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else {
        const area = document.createElement('textarea');
        area.value = text;
        document.body.append(area);
        area.select();
        document.execCommand('copy');
        area.remove();
      }
      toast('已复制');
    } catch (_) { toast('复制失败，请重试'); }
  };
  const view = html => {
    const main = document.getElementById('main');
    main.innerHTML = html;
    window.studySurface();
    window.scrollTo(0, 0);
  };

  const dbOpen = () => new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error('当前设备不支持本地题库'));
    const request = window.indexedDB.open('yanjiu-english', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('years', { keyPath: 'year' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('题库打开失败'));
  });
  const dbAll = async () => {
    const db = await dbOpen();
    return new Promise((resolve, reject) => {
      const req = db.transaction('years', 'readonly').objectStore('years').getAll();
      req.onsuccess = () => { db.close(); resolve(req.result || []); };
      req.onerror = () => { db.close(); reject(req.error); };
    });
  };
  const dbReplace = async years => {
    const db = await dbOpen();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('years', 'readwrite');
      const store = tx.objectStore('years');
      store.clear();
      years.forEach(item => store.put(item));
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error || new Error('题库恢复失败')); };
      tx.onabort = () => { db.close(); reject(tx.error || new Error('题库恢复失败')); };
    });
  };
  const dbAdd = async item => {
    const db = await dbOpen();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('years', 'readwrite');
      const req = tx.objectStore('years').add(item);
      req.onsuccess = () => {};
      req.onerror = () => { db.close(); reject(req.error); };
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onabort = () => { db.close(); reject(tx.error || new Error('导入失败')); };
    });
  };
  const papers = () => window.PAPERS || [];
  const notes = () => window.NOTES || {};
  const showImported = years => {
    const p = papers();
    const bundledYears = new Set(packagedPapers.map(row => Number(row.year)));
    for (const item of years) {
      const exists = p.some(row => Number(row.year) === Number(item.year));
      if (!exists) p.push({ year: item.year, sections: item.sections });
      if (!bundledYears.has(Number(item.year))) {
        if (plainObject(item.notes) && plainObject(window.NOTES)) Object.assign(window.NOTES, item.notes);
        window.PAPER_META ||= {};
        window.PAPER_META[item.year] = { source: item.source || '题包未注明', license: item.license || '待核对' };
      }
    }
  };
  const rebuildPapers = years => {
    window.PAPERS = packagedPapers.slice();
    window.NOTES = Object.assign({}, packagedNotes);
    window.PAPER_META = Object.assign({}, packagedMeta);
    showImported(years);
  };
  const loadYears = async () => {
    try { showImported(await dbAll()); }
    catch (_) { toast('本机题库读取失败'); }
  };

  const routeNames = { home: '首页', exam: '真题', words: '单词', grammar: '语法', me: '我的' };
  const setActive = tab => {
    activeTab = tab;
    document.querySelectorAll('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.tab === tab));

    document.querySelector('.topbar-note').textContent = tab === 'home' ? '英语一 · 201' : routeNames[tab] || '';
  };
  const render = async (tab, arg) => {
    capturePosition();
    window.stopVoice?.();
    if(activeTab==='exam')window.leaveExam?.();
    document.body.dataset.page=tab;
    activeTab = tab;
    currentArg = arg ?? null;
    setActive(tab);
    if (tab === 'home') renderHome();
    else if (tab === 'me') renderMe();
    else if (tab === 'exam') {
      if(arg?.mistakes)window.renderMistakes();
      else if (typeof window.renderExam === 'function') await window.renderExam(arg);
      else view('<div class="page-heading"><span class="kicker">真题练习</span><h1>历年真题</h1></div><div class="card"><p class="empty-note">题库正在准备中。你可以在「我的」中导入年度题库。</p><button class="btn secondary" onclick="go(\'me\')">导入真题</button></div>');
    } else if (tab === 'words') {
      if (typeof window.renderWords === 'function') await window.renderWords(arg);
      else view('<div class="page-heading"><span class="kicker">VOCABULARY</span><h1>单词</h1></div><div class="card"><p class="empty-note">词库正在准备中。</p></div>');
    } else if (tab === 'grammar') {
      if (typeof window.renderGrammar === 'function') await window.renderGrammar(arg);
      else view('<div class="page-heading"><span class="kicker">GRAMMAR</span><h1>基础语法</h1></div><div class="card"><p class="empty-note">语法课程正在准备中。</p></div>');
    }
    if(tab!==activeTab||currentArg!==(arg??null))return;
    studySurface();
    if(tab==='exam'&&arg?.section!=null&&document.querySelector('.ex-section-page')&&!document.querySelector('.ex-mock-page')){
      rememberStudy('exam',{year:Number(arg.year),section:Number(arg.section)});
    }
    if(Number.isFinite(arg?.resumeY))window.scrollTo(0,arg.resumeY);
    window.studyRoute(tab,arg);
    if(tab==='exam'&&arg?.question){
      const el=[...document.querySelectorAll('.ex-q-number')].find(n=>n.textContent.trim()===String(arg.question));
      el?.closest('.ex-question')?.scrollIntoView({block:'start'});
    }
  };
  const go = (tab, arg) => {
    if(recoveryOnly)return;
    if(tab==='home'||tab==='me') history=[];
    if (!routeNames[tab]) return;
    const sameMock = tab==='exam' && activeTab===tab && arg?.mock && currentArg?.mock && arg.year===currentArg.year;
    if (!sameMock && (activeTab !== tab || JSON.stringify(currentArg) !== JSON.stringify(arg ?? null))) {
      if (tab === activeTab && activeTab !== 'home' && activeTab !== 'me') history.push({tab:activeTab,arg:currentArg,y:window.scrollY});
      else if (tab !== 'home' && tab !== 'me' && activeTab !== 'home' && activeTab !== 'me') history.push({tab:activeTab,arg:currentArg,y:window.scrollY});
      else if (tab === 'exam' && state.lastExam) history = [];
    }
    render(tab, arg);
  };
  const backApp = () => {
    if(recoveryOnly)return false;
    if(document.querySelector('.backup-list')){returnFromBackups();return true;}
    if(document.querySelector('.paper-picker,.study-history')){go(activeTab);return true;}

    if (typeof window.closeWord === 'function' && window.closeWord()) return true;
    if(document.body.classList.contains('immersive')){document.getElementById('focus-mode').click();return true;}
    if(activeTab==='exam'&&window.backMistake())return true;
    if(activeTab==="words" &&window.backWordPage?.())return true;
    if (history.length) {
      const previous = history.pop();
      render(previous.tab, previous.arg).then(()=>window.scrollTo(0,previous.y||0));
      return true;
    }
    if (activeTab !== 'home') {
      history = [];
      render('home');
      return true;
    }
    return false;
  };

  const renderHome = () => {
    document.body.dataset.day=todayKey();
    const day=state.days[todayKey()]||{},a=day.activities||{},plan=reviewSchedule(),due=plan.due.length;
    document.body.dataset.nextReview=plan.future[0]?.at||0;
    const seconds=n=>Math.max(0,Math.floor(Number(n)||0));
    const exam=Object.values(a.exam?.sections||{}).reduce((total,x)=>total+seconds(x.seconds),0);
    const modules=[
      ['words','单词',seconds(a.words?.seconds),(state.wordSource==='extra'?'真题拓展':'考研大纲')+' · 今日学过 '+(a.words?.terms?.length||0)+' 词'+(!due&&plan.future.length?' · '+reviewDate(plan.future[0].at,reviewTime(plan.future[0].r))+'复习':'')],
      ['exam','真题精读',exam,readingLabel()],
      ['grammar','基础语法',seconds(a.grammar?.seconds),'今日浏览 '+(a.grammar?.lessons?.length||0)+' 课 · 共 20 课']
    ];
    const total=seconds(day.studySeconds);
    const duration=n=>n<60?(n?n+' 秒':'0 分钟'):Math.floor(n/60)+' 分钟'+(n%60?' '+n%60+' 秒':'');
    const date=new Date().toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'});
    const rows=modules.map(([id,name,n,sub])=>{
      const icon=document.querySelector('.nav-item[data-tab="'+id+'"] svg').outerHTML;
      const action=id==='exam'?'<button id="pick-paper" aria-label="选择精读年份题型和题号">选题</button>':id==='words'&&due?'<button id="due-words">复习 '+due+'</button>':'';
      return `<div class="module-row ${id} ${due?'has-due':''}"><button data-module="${id}"><span class="module-title">${icon}${name}</span><strong>${duration(n)}</strong><small>${sub}</small></button>${action}</div>`;
    }).join('');
    const resume=resumeInfo();
    const stats=[[savedWordCount(),'我的生词','book'],[mistakeCount(),'待订正','mistakes'],[Object.keys(state.readingNotes||{}).length,'精读夹','notes']];
    view(`<section class="hero"><span class="home-date">${date}</span><h1>今日已学</h1><div class="hero-number">${Math.floor(total/60)}<small>分</small> ${total%60}<small>秒</small></div></section>
      ${resume?`<button id="resume-study" class="continue"><span><b>继续学习</b><small>${esc(resume.title)}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></button>`:''}
      <div class="section-row"><h2>今日学习</h2><button data-history-open>学习日历　›</button></div>
      <section class="card module-list">${rows}</section>
      <div class="section-row"><h2>我的积累</h2><button id="open-papers">浏览真题　›</button></div>
      <section class="card stat-grid">${stats.map(([n,title,id])=>`<button class="stat" data-collection="${id}"><b>${n}</b><span>${title}</span></button>`).join('')}</section>`);
    document.querySelector('[data-collection=book]').onclick=()=>go('words',{book:true});
    document.querySelector('[data-collection=mistakes]').onclick=()=>go('exam',{mistakes:true});
    document.querySelector('[data-collection=notes]').onclick=()=>go('exam',{readingShelf:true});
    document.querySelectorAll('[data-module]').forEach(el=>el.onclick=()=>{
      const tab=el.dataset.module;
      go(tab,tab==='exam'?readingTarget():tab==='words'?{today:true}:undefined);
    });
    document.getElementById('pick-paper').onclick=chooseReading;
    document.getElementById('open-papers').onclick=()=>go('exam');
    const review=document.getElementById('due-words');
    if(review)review.onclick=()=>go('words',{review:true});
    if(resume)document.getElementById('resume-study').onclick=()=>go(resume.tab,resume.arg);
  };

  const renderMe = () => {
    const items = papers().map(p => Number(p.year)).filter(Boolean).sort((a, b) => b - a);
    const paperSummary = items.length ? items.slice().reverse().join('、') : '尚未导入';
    const scores=examScores(),graded=scores.reduce((n,row)=>n+row[1],0),correct=scores.reduce((n,row)=>n+row[2],0);
    const due=reviewSchedule().due.length;
    const learned=Object.values(state.reviews).filter(r=>r.card?.reps>0).length;
    const sourceRows = items.filter(year=>year>2026).map(year => {
      const meta = window.PAPER_META?.[year] || {source:'懒笔记整卷与配套解析',license:'个人学习'};
      return '<div class="source-row"><strong>' + esc(year) + ' 年</strong><span>来源：' + esc(meta.source || '题包未注明') + '</span><span>许可：' + esc(meta.license || '待核对') + '</span></div>';
    }).join('');
    const days=Object.entries(state.days).filter(([,d])=>Object.values(d?.tasks||{}).some(Boolean)||Object.values(d?.counts||{}).some(Number)||d?.studySeconds>0).map(([k])=>k);
    const setting=(key,title,options)=>`<label>${title}<select data-pref="${key}">${options.map(([value,text])=>`<option value="${value}">${text}</option>`).join('')}</select></label>`;
    const toggle=[['no','关闭'],['yes','开启']];
    view(`<div class="profile"><h1>我的学习</h1><p>累计学习 <b>${days.length}</b> 天</p></div>
      <div class="settings-stack">
      <section class="card"><div class="stat-grid"><div class="stat"><b>${learned}</b><span>已背单词</span></div><div class="stat"><b>${graded}</b><span>已核对题目</span></div><div class="stat"><b>${Object.keys(state.lessons).length}</b><span>已学语法</span></div></div>
      <p class="release-list">到期 ${due} 词 · 答对 ${correct} 题${graded?' · 正确率 '+Math.round(100*correct/graded)+'%':''}</p>
      </section>${trends(scores)}${historyPanel()}
      <h2>学习偏好</h2>
      <section class="card preferences"><label>外观<select data-pref="theme"><option value="auto">跟随系统</option><option value="light">浅色</option><option value="dark">深色</option></select></label>
      <label>看词时自动发音<select data-pref="autoPronounce"><option value="auto">关闭</option><option value="yes">开启</option></select></label>
      ${setting('voiceRepeatCount','自动发音次数',[[1,'1 次'],[2,'2 次'],[3,'3 次']])}
      ${setting('voiceRepeatInterval','重复间隔',[[250,'0.25 秒'],[500,'0.5 秒'],[1000,'1 秒']])}
      <label>朗读速度<select data-pref="voiceRate">${[0.5,0.75,0.9,1,1.1,1.25,1.5].map(n=>'<option value="'+n+'">'+n+' 倍</option>').join('')}</select></label>
      ${setting('keepScreenOn','学习时屏幕常亮',toggle)}
      ${setting('answerHaptics','答题触感',toggle)}
      <div class="setting-row"><div><p id="voice-info"></p></div><button class="btn secondary" id="try-voice">试听</button></div></section>
      <h2>数据管理</h2>` +
      '<section class="card progress-card"><strong>学习进度</strong><p>学习时自动备份，保留最近 5 份。重置前另外保存进度。</p><div class="attempt-tools"><button data-progress="backups">管理备份</button><button data-progress="reset-all">重置全部进度</button></div></section>' +
      '<section class="card setting-row"><div><strong>备份学习数据</strong><p>包含答题记录、作文草稿、生词、复习进度、每日设置和已导入真题。</p></div><button class="btn secondary" id="backup-export">导出备份</button></section>' +
      '<section class="card setting-row"><div><strong>恢复学习备份</strong><p>从此前导出的备份恢复。恢复后会替换本机学习记录及已导入真题。</p></div><button class="btn secondary" id="backup-restore">选择备份</button></section>' +
      '<section class="card setting-row"><div><strong>导入新年份真题</strong><p>选择年度 JSON 资料包。新增题目会保留本机记录，不会替换已有年份。</p></div><button class="btn" id="year-import">一键导入</button></section>' +
      '<section class="card"><div class="setting-row"><div><strong>题库年份</strong><p>' + esc(paperSummary) + '</p></div><span class="muted">' + items.length + ' 年</span></div><p class="disclaimer">未来年度可使用同一格式 JSON 题包导入。题目和解析来源请核对使用授权。</p></section>' +
      '<section class="card"><strong>资料来源与许可</strong><p class="release-list">2010—2026 年试题及配套解析来自懒笔记，答案与 Anki Pipeline 交叉核对。语法分析由 spaCy en_core_web_sm 预先生成，供阅读时参考。</p>' + (sourceRows) + '<p class="release-list">离线美音使用 sherpa-onnx 与 Piper LJSpeech。考纲词表 5,530 行，合并 May/may、March/march 后共 5,522 个单词和 6 个短语。</p><p class="release-list">参考项目：懒笔记 · english-exam.lazynote.cn；Anki Pipeline · chnragdoll.github.io/anki-pipeline；得意英语 · english.deyideyi.com；NETEMVocabulary（CC BY-NC-SA 4.0）、ECDICT、ts-fsrs（MIT）。</p></section>' +
      '<section class="card"><strong>研读英语 · 2.1.3</strong><p class="empty-note">面向英语基础提升的离线学习工具。所有学习记录仅保存在当前设备。翻译与作文可复制到你选择的网页版 AI。</p></section>' +
      '<p class="disclaimer">第三方试题及解析仅供个人学习。移交设备前请先备份学习记录。</p></div>');
    bindPreferences();
    document.getElementById('backup-export').onclick = exportBackup;
    document.getElementById('backup-restore').onclick = () => pickFile('backup');
    document.getElementById('year-import').onclick = () => pickFile('year');
  };

  const validText = (value, max = 250000, optional = false) =>
    (optional && (value === undefined || value === null)) || (typeof value === 'string' && value.length <= max);
  const validatePaper = data => {
    if (!plainObject(data) || !Number.isInteger(Number(data.year)) || Number(data.year) < 2010 || Number(data.year) > 2099) throw new Error('题包需要包含有效年份');
    if (!Array.isArray(data.sections) || data.sections.length < 1 || data.sections.length > 24) throw new Error('题包文章结构不完整');
    const types = new Set(['cloze', 'reading', 'new', 'translation', 'writing']);
    const ids = new Set();
    const sections = data.sections.map((s, si) => {
      if (!plainObject(s) || !validText(s.title, 120) || !s.title.trim() || !validText(s.type, 20) || !types.has(s.type) || !validText(s.text, 300000)) throw new Error('第' + (si + 1) + '篇资料格式有误');
      if (s.image != null && (!validText(s.image, 5_600_000) || !/^(img\/[\w./-]+|data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]{1,5592408})$/.test(s.image) || s.image.includes('..'))) throw new Error('题目图片路径不安全或文件过大');
      if (!Array.isArray(s.questions) || s.questions.length < 1 || s.questions.length > 30) throw new Error('题目数量格式有误');
      if (s.questions) s.questions.forEach(q => {
        const id = String(q?.id ?? '').trim();
        if (!plainObject(q) || !id || !validText(id, 40) || !validText(q.stem, 6000) || !q.stem.trim() || ids.has(id)) throw new Error('题号不得为空或重复，题目内容不得为空');
        ids.add(id);
        if (q.answer != null && !validText(String(q.answer), 100)) throw new Error('答案格式有误');
        if (q.options !== undefined && (!Array.isArray(q.options) || q.options.length === 1 || q.options.length > 12 || q.options.some(x => !validText(x, 3000) || !x.trim()))) throw new Error('选项格式有误');
        if (['cloze','reading','new'].includes(s.type)&&q.answer==null) throw new Error('客观题缺少答案');
        if (q.answer != null) {
          const options = q.options?.length ? q.options : s.options;
          if (!Array.isArray(options) || options.length < 2) throw new Error('有答案的客观题必须包含选项');
          const answers = Array.isArray(q.answer) ? q.answer : [q.answer];
          if (answers.length !== 1) throw new Error('答案数量格式有误');
          for (const answer of answers) {
            let answerIndex = -1;
            if (typeof answer === 'number' && Number.isInteger(answer)) answerIndex = answer;
            else if (/^[A-L]$/i.test(String(answer).trim())) answerIndex = String(answer).trim().toUpperCase().charCodeAt(0) - 65;
            else if (/^\d+$/.test(String(answer).trim())) answerIndex = Number(answer);
            else answerIndex = options.findIndex(option => String(option).trim() === String(answer).trim());
            if (answerIndex < 0 || answerIndex >= options.length) throw new Error('题目答案超出选项范围');
          }
        }
      });
      if (s.options !== undefined && (!Array.isArray(s.options) || s.options.length < 2 || s.options.length > 30 || s.options.some(x => !validText(x, 3000) || !x.trim()))) throw new Error('共用选项格式有误');
      return safeObject(s);
    });
    const result = { year: Number(data.year), sections };
    if (data.source !== undefined) { if (!validText(data.source, 500)) throw new Error('来源信息格式有误'); result.source = data.source; }
    if (data.license !== undefined) { if (!validText(data.license, 500)) throw new Error('许可信息格式有误'); result.license = data.license; }
    if (data.notes !== undefined) {
      if (!plainObject(data.notes)) throw new Error('解析格式有误');
      const clean = {};
      for (const [key, note] of Object.entries(data.notes)) {
        if (!key.startsWith(String(data.year) + '-') || !/^[\w.-]{1,40}$/.test(key.slice(String(data.year).length + 1)) || !plainObject(note)) throw new Error('解析题号格式有误');
        for (const value of Object.values(note)) if (!validText(value, 100000)) throw new Error('解析内容格式有误');
        clean[key] = safeObject(note);
      }
      result.notes = clean;
    }
    return result;
  };
  const checkStudyData = data => {
    for(const key of ['answers','book','reviews','days','mistakeRedoHistory','readingNotes','readingOptions','wrong','attempts','lessons','wordsRoundsBySource']){
      if(data[key]!==undefined&&!plainObject(data[key]))throw Error('学习记录格式错误');
    }
    const mock=data.examSession;
    if(mock!=null&&(!plainObject(mock)||!Number.isInteger(mock.year)||!Number.isFinite(mock.startedAt)||!plainObject(mock.answers)||
       ['pausedAt','pausedMs','section','y','left'].some(k=>mock[k]!=null&&(!Number.isFinite(mock[k])||mock[k]<0))||
       Object.keys(mock.answers).some(k=>!k.startsWith(mock.year+'-'))))throw Error('模考记录损坏');
    for(const r of Object.values(data.reviews||{})){
      if(!plainObject(r)||r.card&&(!plainObject(r.card)||!Number.isFinite(Number(r.dueAt)))||
         r.history&&(!Array.isArray(r.history)||r.history.some(x=>!plainObject(x)||!Number.isFinite(x.at))))throw Error('词汇复习记录损坏');
    }
    for(const list of Object.values(data.mistakeRedoHistory||{})){
      if(!Array.isArray(list)||list.some(x=>!plainObject(x)||!Number.isFinite(x.time)||typeof x.correct!=='boolean'))throw Error('订正记录损坏');
    }
    for(const x of Object.values(data.readingNotes||{})){
      if(!plainObject(x)||typeof x.sentence!=='string'||x.note!=null&&typeof x.note!=='string')throw Error('精读记录损坏');
    }
    for(const item of Object.values(data.book||{})){
      if(!plainObject(item)||typeof item.word!=='string'||(item.contexts!==undefined&&(!Array.isArray(item.contexts)||item.contexts.some(c=>!plainObject(c)))))throw Error('生词记录损坏');
    }
    if(data.attempts!==undefined&&(!plainObject(data.attempts)||Object.values(data.attempts).some(list=>!Array.isArray(list)||list.some(a=>!plainObject(a)||typeof a.answer!=='string'||!Number.isFinite(a.time)))))throw new Error('作答历史损坏');
    for(const d of Object.values(data.days||{})){
      if(!plainObject(d)||!plainObject(d.tasks||{})||!plainObject(d.counts||{}))throw new Error('每日记录损坏');
      const a=d.activities;
      if(a&&(!plainObject(a)||!Array.isArray(a.words?.terms||[])||!Array.isArray(a.grammar?.lessons||[])||Object.values(a.exam?.sections||{}).some(x=>!plainObject(x))))throw new Error('学习明细损坏');
    }
    if(data.wordsRoundsBySource){
      for(const round of Object.values(data.wordsRoundsBySource)){
        if(!plainObject(round)||!Array.isArray(round.words)||round.words.some(w=>typeof w!=='string')||!Array.isArray(round.stages)||!plainObject(round.answers))throw new Error('背词进度损坏');
        if(round.queue!==undefined&&(!Array.isArray(round.queue)||new Set(round.queue).size!==round.queue.length||round.queue.some(w=>!round.words.includes(w))))throw new Error('背词顺序损坏');
      }
    }
  };
  window.checkStudyData=checkStudyData;
  const validateBackup = data => {
    if (!plainObject(data) || data.format !== 'yanjiu-english-backup' || data.version !== 1 || !plainObject(data.state) || !Array.isArray(data.years)) throw new Error('这不是有效的研读英语备份');
    if (data.years.length > 100) throw new Error('备份中的年份数量异常');
    const stateCopy = safeObject(data.state);
    checkStudyData(stateCopy);
    if (!plainObject(stateCopy.answers) || !plainObject(stateCopy.book) || !plainObject(stateCopy.reviews)) throw new Error('缺少学习记录，已保留本机数据');
    for (const entry of Object.values(stateCopy.book)) {
      if (!Array.isArray(entry.contexts)) throw new Error('生词记录无效');
    }
    for (const key of ['answers', 'wrong', 'book', 'reviews', 'lessons', 'tasks', 'days']) {
      if (stateCopy[key] !== undefined && !plainObject(stateCopy[key])) throw new Error('备份中的学习记录格式有误');
    }
    const years = data.years.map(item => validatePaper(item));
    const seen = new Set();
    for (const item of years) {
      if (packagedPapers.some(p=>Number(p.year)===item.year)) throw new Error('备份题包与内置年份重复');
      if (seen.has(item.year)) throw new Error('备份中存在重复年份');
      seen.add(item.year);
    }
    return { state: stateCopy, years };
  };
  const parseImport = text => {
    if (typeof text !== 'string' || text.length > 20 * 1024 * 1024) throw new Error('文件大于 20 MB 或格式无效');
    const data = JSON.parse(text);
    if (importMode === 'backup') return { kind: 'backup', value: validateBackup(data) };
    return { kind: 'year', value: validatePaper(data) };
  };
  const handleImport = async text => {
    try {
      const result = parseImport(text);
      if (result.kind === 'year') {
        const item = result.value;
        const bundled = papers().some(p => Number(p.year) === item.year);
        const stored = (await dbAll()).some(p => Number(p.year) === item.year);
        if (bundled || stored) throw new Error(item.year + ' 年已存在，原有题目和记录已保留');
        await dbAdd(item);
        showImported([item]);
        toast(item.year + ' 年真题导入完成');
        renderMe();
      } else {
        if (!window.confirm('恢复会替换本机全部学习记录和已导入真题，包括答题、草稿、生词、复习进度及每日设置。请先导出当前备份。继续恢复吗？')) return;
        const oldYears = await dbAll();
        const oldState = JSON.parse(JSON.stringify(state));
        try {
          await dbReplace(result.value.years);
          for (const key of Object.keys(state)) delete state[key];
          Object.assign(state, result.value.state);
          for (const [key, value] of Object.entries(baseState())) if (state[key] === undefined) state[key] = value;
          writeState();
          rebuildPapers(result.value.years);
          applyPreferences();
          toast('学习备份已恢复');
          if(document.getElementById('recover-file'))location.reload();else go('home');
        } catch (err) {
          let rollbackError = null;
          try { await dbReplace(oldYears); } catch (failure) { rollbackError = failure; }
          for (const key of Object.keys(state)) delete state[key];
          Object.assign(state, oldState);
          save();
          rebuildPapers(oldYears);
          if (rollbackError) throw new Error('恢复失败，且本机题库回滚未完成，请立即导入此前备份');
          throw new Error('恢复失败，原有学习数据已保留：' + (err?.message || '未知错误'));
        }
      }
    } catch (err) {
      toast(err?.message || '文件无法导入');
    } finally { importMode = ''; }
  };
  const pickFile = mode => {
    importMode = mode;
    if (window.Android?.pick) window.Android.pick();
    else document.getElementById('fallback-file').click();
  };
  const exportText = (name, text) => {
    if (window.Android?.save) window.Android.save(name, text);
    else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: 'application/json;charset=utf-8' }));
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }
  };
  const exportBackup = async () => {
    try {
      const years = await dbAll();
      const backup = { format: 'yanjiu-english-backup', version: 1, exportedAt: new Date().toISOString(), state: safeObject(state), years: safeObject(years) };
      const text = JSON.stringify(backup);
      if (text.length > 20 * 1024 * 1024) throw new Error('备份大于 20 MB，请分批导出题库后重试');
      exportText('研读英语备份-' + todayKey() + '.json', text);
      toast('备份已生成');
    } catch (err) { toast(err?.message || '备份失败'); }
  };

  window.state = state;
  window.persistProgress = writeState;
  window.exportDamaged = row => exportText('研读英语异常记录-'+row.id+'.json',JSON.stringify({time:row.time,raw:row.raw}));
  window.writeProgress = next => {
    checkStudyData(next);
    const old = {...state};
    for(const k of Object.keys(state)) delete state[k];
    Object.assign(state,next);
    try {writeState();} catch(error){for(const k of Object.keys(state))delete state[k];Object.assign(state,old);throw error;}
  };
  window.emptyProgress = () => {
    const next=baseState();
    for(const k of ['theme','voiceRate','voiceRepeatCount','voiceRepeatInterval','answerHaptics','keepScreenOn','focusMode','reviewIntensity','readingOptions','wordSource','wordsNewDaily','wordsRoundStages','wordsMode','wordsFirstRound','autoPronounce'])if(k in state)next[k]=state[k];
    return next;
  };
  window.save = save;
  window.esc = esc;
  window.toast = toast;
  window.copyText = copyText;
  window.view = view;
  window.go = go;
  window.backApp = backApp;
  window.tick = tick;
  window.onImport = handleImport;
  window.importPaper = handleImport;
  window.getPaperYears = () => papers().map(p => Number(p.year)).filter(Boolean).sort((a, b) => b - a);
  window.importedYearRecords = dbAll;
  window.validatePaperPackage = validatePaper;

  document.addEventListener('DOMContentLoaded', async () => {
    document.getElementById('fallback-file').addEventListener('change', async e => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) { importMode = ''; return; }
      try { await handleImport(await file.text()); } catch (_) { toast('读取文件失败'); }
    });

    try {
      const saved = readState();
      if(saved)checkStudyData(saved);
      if (plainObject(saved)) state = Object.assign(baseState(), safeObject(saved));
    } catch (_) {
      recoveryOnly=true;
      document.querySelector('.bottom-nav').hidden=true;
      document.querySelector('.brand').removeAttribute('href');
      const backup=await autoBackup.getLatest(true).catch(()=>null);
      view(`<section class="card"><h1>学习记录无法读取</h1><p>已暂停写入，原始记录仍在本机。</p>${backup?`<p>最近可用的本机备份 · ${esc(new Date(backup.time).toLocaleString())}</p><button class="btn" id="recover-start">恢复本机备份</button>`:'<p>未找到可恢复的本机备份。可以导入已有备份，或保留原始记录后重新开始。</p><button class="btn" data-progress="recover-empty">保留原件并重新开始</button>'}<button class="btn secondary" id="recover-file">导入备份文件</button></section>`);
      if(backup)document.getElementById('recover-start').onclick=()=>{
        if(!confirm('使用这份本机备份替换无法读取的进度？'))return;
        try{writeProgress(safeObject(backup.data));location.reload();}catch{toast('恢复失败，请检查存储空间');}
      };
      document.getElementById('recover-file').onclick=()=>pickFile('backup');
      return;
    }
    window.state = state;
    state.answers ||= {}; state.wrong ||= {}; state.book ||= {}; state.reviews ||= {}; state.lessons ||= {};
    state.days ||= {};
    document.querySelectorAll('.nav-item').forEach(el => el.addEventListener('click', () => {
      history = [];
      render(el.dataset.tab,el.dataset.tab==='words'?{today:true}:undefined);
    }));

    const refreshDay=()=>{
      if(document.hidden)return;
      const at=Number(document.body.dataset.nextReview);
      if(activeTab==='home'&&document.querySelector('.hero')&&(document.body.dataset.day!==todayKey()||at&&at<=Date.now()))renderHome();
      if(activeTab==='words')window.refreshReviews();
    };
    document.addEventListener('visibilitychange',refreshDay);
    setInterval(refreshDay,5000);
    applyPreferences();
    const nav=document.querySelector('.bottom-nav');
    const syncNav=()=>document.body.style.setProperty('--dock-bottom',nav.offsetHeight+'px');
    syncNav();
    if(window.ResizeObserver)new ResizeObserver(syncNav).observe(nav);
    else window.addEventListener('resize',syncNav);
    await loadYears();
    let anchor;
    try{
      anchor=sessionStorage.getItem('backupAnchor');
      sessionStorage.removeItem('backupAnchor');
    }catch{}
    if(anchor!=null&&Number.isFinite(Number(anchor))){
      returnFromBackups(Number(anchor));
      toast('学习进度已恢复');
      return;
    }
    render('home');
    if(!localStorage.getItem('state')&&!localStorage.getItem('studyState')){
      const available=await autoBackup.getLatest(true).catch(()=>null);
      if(available&&activeTab==='home'&&!localStorage.getItem('state')&&document.querySelector('.hero')){
        document.querySelector('.hero').insertAdjacentHTML('afterend','<button class="btn secondary" id="recover-missing">发现本机备份 · 查看恢复点</button>');
        document.getElementById('recover-missing').onclick=()=>{go('me');document.querySelector('[data-progress=backups]').click();};
      }
    }
  });
})();
