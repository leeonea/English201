import assert from 'node:assert/strict';

export default async function reading(page,shot) {
  page.setDefaultTimeout(10000);
  const go=(tab,arg)=>page.evaluate(async([t,a])=>await window.go(t,a),[tab,arg]);
  await go('exam',{year:2026,section:1});
  await page.waitForSelector('.ex-section-page');

  const shape=await page.evaluate(()=>({
    sentenceCount:document.querySelectorAll('.ex-passage-text [data-sentence-row]').length,
    autoMarks:document.querySelectorAll('.ex-passage-text .grammar-auto,.ex-passage-text [data-syntax],.ex-passage-text .syntax-part').length,
    tokenTargets:document.querySelectorAll('.ex-passage-text .ex-sentence-source .word-hit').length
  }));
  assert(shape.sentenceCount>0,'阅读原文未按句呈现');
  assert.equal(shape.autoMarks,0,'阅读原文仍出现自动语法标注');
  assert.equal(shape.tokenTargets,0,'原文在展开学习面板前仍有逐词标记');

  const matched=await page.evaluate(()=>{
    const rows=[...document.querySelectorAll('.ex-passage-text .ex-sentence')];
    const row=rows.find(x=>window.SENTENCE_ZH?.[x.dataset.sentence]);
    if(!row)return null;
    row.querySelector('.ex-sentence-source').click();
    return {
      source:row.dataset.sentence,
      expected:window.SENTENCE_ZH[row.dataset.sentence],
      actual:row.querySelector('.ex-translation-text')?.textContent||'',
      wordCount:row.querySelectorAll('.ex-word-list .word-hit').length,
      opened:row.querySelector('details.ex-translate')?.open,
      expanded:row.querySelector('.ex-sentence-source')?.getAttribute('aria-expanded'),
      actionsDisplay:getComputedStyle(row.querySelector('.ex-actions')).display
    };
  });
  assert(matched,'当前阅读页没有对应的逐句译文样本');
  assert.equal(matched.actual,matched.expected,'句译没有与原句精确对应');
  assert(matched.opened&&matched.wordCount>0&&matched.expanded==='true'&&matched.actionsDisplay==='block','点句后未展开译文和逐词拆分');
  const savedBefore=await page.evaluate(()=>structuredClone(state.book||{}));
  const firstWord=page.locator('.ex-passage-text .ex-sentence:has(.ex-translate[open]) .ex-word-list .word-hit').first();
  await firstWord.click();
  assert(await page.locator('#vocab-modal').isVisible(),'逐词点击未打开释义');
  assert(await page.locator('#vocab-modal .vocab-audio').count()>0,'单词释义未提供读音入口');
  await page.locator('#vocab-modal .vocab-save').click();
  const savedContext=await page.evaluate(sentence=>Object.values(state.book).flatMap(x=>x.contexts||[]).find(c=>c.sentence===sentence),matched.source);
  assert(savedContext&&savedContext.year===2026&&savedContext.source.includes('2026'),'生词本没有保留阅读原句和年份来源');
  assert(savedContext.translation,'生词本没有保留对应段落译文');
  await page.locator('#vocab-modal .vocab-x').click();
  await page.evaluate(saved=>{state.book=saved;save();},savedBefore);

  const questionKey='2026-21';
  const previous=await page.evaluate(k=>{const v=state.answers[k];delete state.answers[k];save();return v},questionKey);
  const option=page.locator('.ex-question[data-question-id="21"] .ex-option').first();
  await option.locator('.ex-sentence-source').first().click();
  assert(await option.locator('.ex-translate').getAttribute('open')!==null,'选项译文未展开');
  assert(await option.locator('.ex-word-list .word-hit').count()>0,'选项缺逐词查询入口');
  await page.evaluate(()=>state.autoPronounce='yes');
  await option.locator('.ex-word-list .word-hit').first().click();
  await page.evaluate(()=>state.autoPronounce='auto');
  assert(await page.locator('#vocab-modal').isVisible(),'选项词汇没有打开释义');
  assert.equal(await page.evaluate(()=>__bridge.speeches.at(-1)),await option.locator('.word-hit').first().getAttribute('data-word'));
  await page.locator('#vocab-modal [data-vocab-action=speak]').first().click();
  assert.equal(await page.evaluate(()=>__bridge.speeches.at(-1)),await page.locator('#vocab-modal [data-vocab-action=speak]').first().getAttribute('data-word'));
  assert.equal(await page.evaluate(k=>state.answers[k],questionKey),undefined,'查词误触发了答题');
  await page.locator('#vocab-modal .vocab-x').click();
  await option.locator('.ex-option-pick').click();
  assert.equal(await page.evaluate(k=>state.answers[k],questionKey),'A','点译文或点词干扰了独立答题');
  await page.evaluate(([k,v])=>{if(v==null)delete state.answers[k];else state.answers[k]=v;save();},[questionKey,previous]);

  const indexes=await page.evaluate(()=>PAPERS.flatMap(p=>p.sections.map((s,i)=>s.type==='reading'?[p.year,i]:null).filter(Boolean)));
  let questions=0,missing=0,sentences=0,missingSentenceTranslations=0,splitMismatches=0;
  for(const [year,section] of indexes){
    await go('exam',{year,section});
    const report=await page.evaluate(()=>({
      questions:[...document.querySelectorAll('.ex-question')].map(q=>{
        const note=NOTES[`${state.lastExam?.year}-${q.dataset.questionId}`]||{};
        const parse=text=>{const out={stem:'',options:{}};let current='stem';String(text||'').split(/\n/).forEach(line=>{const m=line.match(/^\s*([A-H])\s*[).、）]\s*(.*)$/);if(m){current=m[1];out.options[current]=m[2]||'';}else if(line.trim()){if(current==='stem')out.stem+=(out.stem?' ':'')+line.trim();else out.options[current]+=' '+line.trim();}});return out;};
        const expected=parse(note.translation),norm=s=>String(s||'').replace(/\s+/g,' ').trim();
        const component=(el,source)=>{if(!el)return {available:false,same:false};const sentence=el.querySelector('.ex-sentence-source')?.textContent.trim()||'';const actual=el.querySelector('.ex-translation-text')?.textContent||'';return {available:el.dataset.translationAvailable==='true',same:norm(actual)===norm(window.SENTENCE_ZH?.[sentence]||source)};};
        const stem=component(q.querySelector('.ex-stem .ex-study-component'),expected.stem);
        const options=[...q.querySelectorAll('.ex-option-text .ex-study-component')].map((el,i)=>component(el,expected.options[String.fromCharCode(65+i)]));
        return {stem,options};
      }),
      paragraphs:[...document.querySelectorAll('.ex-paper-paragraph')].map(p=>({
        expected:splitEnglish(p.dataset.paragraphSource||''),
        actual:[...p.querySelectorAll(':scope > .ex-sentence')].map(s=>s.dataset.sentence),
        missing:[...p.querySelectorAll(':scope > .ex-sentence')].filter(s=>!window.SENTENCE_ZH?.[s.dataset.sentence]).length
      }))
    }));
    questions+=report.questions.length;
    missing+=report.questions.filter(q=>!q.stem.available||!q.stem.same||q.options.length!==4||q.options.some(x=>!x.available||!x.same)).length;
    for(const p of report.paragraphs){sentences+=p.actual.length;missingSentenceTranslations+=p.missing;splitMismatches+=p.expected.length!==p.actual.length||p.expected.some((s,i)=>s!==p.actual[i])?1:0;}
  }
  assert.equal(questions,340,'核对的阅读题数量不完整');
  assert.equal(missing,0,'阅读题干或选项缺少来源译文');
  assert.equal(sentences,1344,'阅读原文逐句拆分数量不符');
  assert.equal(missingSentenceTranslations,0,'阅读原文存在缺失句译的句子');
  assert.equal(splitMismatches,0,'阅读原文句子拆分与原始文本不一致');

  await go('exam',{year:2026,section:1});
  const before=await page.locator('.ex-passage-text').getAttribute('style');
  await page.locator('[data-action="font-up"]').click();
  assert.notEqual(await page.locator('.ex-passage-text').getAttribute('style'),before,'字号调整未生效');

  const previousSession=await page.evaluate(()=>structuredClone(state.examSession||null));
  await go('exam',{year:2026,mock:true});
  await page.locator('[data-action="start-mock"]').click();
  await go('exam',{year:2026,mock:true,section:1});
  const mockSentence=page.locator('.ex-passage-text .ex-sentence').first();
  await mockSentence.locator('.ex-sentence-source').click();
  assert(await mockSentence.locator('.ex-translate').isHidden(),'限时模考显示了句子译文');
  assert.equal(await mockSentence.locator('.ex-translate').getAttribute('open'),null,'模考期间句译状态被展开');
  await page.locator('.ex-question[data-question-id="21"] .ex-option-pick').first().click();
  assert.equal(await page.locator('.ex-question .ex-option.correct,.ex-question .ex-option.incorrect').count(),0,'模考尚未交卷就显示判分');
  await page.evaluate(previous=>{if(previous)state.examSession=previous;else delete state.examSession;save();},previousSession);
  await go('exam',{year:2026,section:1});
  await page.locator('.ex-passage-text .ex-sentence-source').first().click();
  if(shot)await shot('reading-translation');
  console.log('通过 阅读原文 1344 句精确切分和译文、逐词查询、340 题题干及选项译文覆盖、分离判分和字号控制');
}
