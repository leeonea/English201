import assert from 'node:assert/strict';

export default async function revision(page, shot) {
  page.setDefaultTimeout(10000);
  const initial = await page.evaluate(() => ({
    state: localStorage.getItem('state'),
    studyState: localStorage.getItem('studyState'),
    settings: Object.fromEntries(Object.keys(localStorage).filter(k => k !== 'state' && k !== 'studyState').map(k => [k, localStorage.getItem(k)])),
    years: window.importedYearRecords ? null : []
  }));
  if (initial.years === null) initial.years = await page.evaluate(() => window.importedYearRecords());

  const go = async (tab, arg) => {
    await page.evaluate(([t, a]) => window.go(t, a), [tab, arg]);
    await page.waitForTimeout(80);
  };
  const confirmClick = async locator => {
    page.once('dialog', dialog => dialog.accept());
    await locator.click();
  };
  const progress = action => page.locator(`[data-progress="${action}"]`);

  try {
    for (const tab of ['exam', 'words', 'grammar']) {
      await go(tab);
      const back = page.locator('#back');
      assert(await back.count() === 0 || await back.isHidden(), `${tab} 页面仍显示左上角全局返回按钮`);
    }

    await go('exam');
    const typeButtons = page.locator('[data-action="type"]');
    const typeLabels = await typeButtons.allTextContents();
    assert(typeLabels.some(x => x.includes('小作文')), '真题题型筛选缺少小作文');
    assert(typeLabels.some(x => x.includes('大作文')), '真题题型筛选缺少大作文');
    assert.equal(await page.locator('.ex-year-bottom').count(), 0, '年份卡片仍显示多余的题型行');
    assert.equal(await page.locator('[data-action="mock-intro"]').count(), 0, '真题列表仍显示整套限时模考入口');

    for (const [label, expectedId] of [['小作文', '51'], ['大作文', '52']]) {
      await page.locator('[data-action="type"]').filter({ hasText: label }).first().click();
      const rows = page.locator('[data-action="open-section"]');
      assert(await rows.count() >= 17, `${label}筛选没有列出全部年度题目`);
      assert(await rows.evaluateAll((els, id) => els.every(el => el.dataset.questionId === id || el.dataset.writingId === id || el.textContent.includes(id)), expectedId), `${label}筛选混入另一道作文题`);
    }

    await go('exam');
    await page.locator('.ex-year-main[data-year="2026"]').click();
    await page.waitForSelector('.ex-section-list');
    assert(await page.locator('[data-action="mock-intro"]').isVisible(), '进入年度页面后缺少模拟入口');

    const clozeSections = await page.evaluate(() => (window.PAPERS || []).flatMap(p => p.sections.map((s, i) => s.type === 'cloze' ? [Number(p.year), i] : null).filter(Boolean)));
    assert.equal(clozeSections.length, 17, '内置完形真题年份数量应为 17');
    for (const [year, section] of clozeSections) {
      await go('exam', { year, section });
      const translate = page.locator('[data-action="toggle-translation"]');
      assert(await translate.isVisible(), `${year} 年完形缺少查看整篇译文按钮`);
      await translate.click();
      const note = page.locator('#ex-passage-note');
      await page.waitForFunction(() => document.querySelector('#ex-passage-note')?.classList.contains('open'));
      const text = (await note.innerText()).trim();
      assert(text.length > 10 && !/暂未录入|未录入对应|暂无对应译文/.test(text), `${year} 年完形译文为空或显示未录入提示`);
      const missing = await page.locator('.ex-passage-text').evaluate(el => ({
        text: el.textContent || '',
        rows: [...el.querySelectorAll('[data-translation-state="missing"]')].length
      }));
      assert(!/未录入对应的中文译文|未录入对应译文/.test(missing.text) && missing.rows === 0, `${year} 年完形仍有句子提示缺少中文译文`);
    }

    const sample = await page.evaluate(() => {
      for (const paper of window.PAPERS || []) for (let si = 0; si < paper.sections.length; si++) {
        const section = paper.sections[si];
        if (!['cloze', 'reading', 'new'].includes(section.type)) continue;
        const q = (section.questions || []).find(item => {
          const key = `${paper.year}-${item.id}`;
          return item.answer != null && !item.disputed && !(window.state.answers || {})[key] && (window.NOTES || {})[key]?.explain;
        });
        if (q) return { year: Number(paper.year), section: si, id: String(q.id), key: `${paper.year}-${q.id}` };
      }
      return null;
    });
    assert(sample, '没有找到可用于未作答查看解析的客观题');
    await go('exam', { year: sample.year, section: sample.section });
    const qcard = page.locator(`.ex-question[data-question-id="${sample.id}"]`);
    const answerBefore = await page.evaluate(k => JSON.stringify(window.state.answers[k] ?? null), sample.key);
    const wrongBefore = await page.evaluate(k => JSON.stringify(window.state.wrong[k] ?? null), sample.key);
    await qcard.locator('[data-action="show-note"]').click();
    assert(await qcard.locator('.ex-explanation').isVisible(), '未作答时查看解析没有显示解析内容');
    assert.equal(await page.evaluate(k => JSON.stringify(window.state.answers[k] ?? null), sample.key), answerBefore, '查看解析修改了答题记录');
    assert.equal(await page.evaluate(k => JSON.stringify(window.state.wrong[k] ?? null), sample.key), wrongBefore, '查看解析修改了错题记录');

    const writing = await page.evaluate(() => {
      for (const paper of window.PAPERS || []) {
        const section = paper.sections.find(s => s.type === 'writing' && s.questions?.some(q => String(q.id) === '51'));
        if (section) return { year: Number(paper.year), section: paper.sections.indexOf(section) };
      }
      return null;
    });
    assert(writing, '题库中没有小作文练习');
    await go('exam', writing);
    const essay = page.locator('.ex-question[data-question-id="51"]');
    const draftKey = `${writing.year}-51`;
    const draft = `QA小作文草稿-${Date.now()}`;
    await essay.locator(`[data-answer="${draftKey}"]`).fill(draft);
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(k => window.state.answers[k], draftKey), draft, '小作文草稿没有保存');
    await go('exam');
    await go('exam', writing);
    assert.equal(await essay.locator(`[data-answer="${draftKey}"]`).inputValue(), draft, '重新进入后没有恢复小作文草稿');
    await essay.locator('[data-action="show-note"]').click();
    assert(await essay.locator('.ex-explanation').isVisible(), '未作答时无法直接查看作文参考解析');

    const answerable = await page.evaluate(() => {
      for (const paper of window.PAPERS || []) for (let si = 0; si < paper.sections.length; si++) {
        const sec = paper.sections[si];
        const q = (sec.questions || []).find(x => x.answer != null && !x.disputed && x.options?.length);
        if (q) return { year: Number(paper.year), section: si, id: String(q.id), key: `${paper.year}-${q.id}`, answer: String(q.answer).match(/^[A-D]$/i) ? String(q.answer).toUpperCase() : 'A' };
      }
      return null;
    });
    assert(answerable, '没有可用于单题进度重置的客观题');
    await go('exam', { year: answerable.year, section: answerable.section });
    const answerCard = page.locator(`.ex-question[data-question-id="${answerable.id}"]`);
    assert(await progress('reset-one').count(), '题目页面缺少单题进度重置入口');
    await answerCard.locator('[data-action="choose"]').first().click();
    await page.locator('[data-action="submit-section"]').click();
    await page.locator(`.ex-question[data-question-id="${answerable.id}"] [data-action="choose"]`).last().click();
    await page.locator('[data-action="submit-section"]').click();
    const refreshedCard = page.locator(`.ex-question[data-question-id="${answerable.id}"]`);
    await refreshedCard.locator('[data-progress="attempts"]').click();
    assert(await page.locator('[data-attempt],.progress-attempt,.attempt-record').count() >= 2, '题目没有保留多次作答记录');
    const answersBeforeReset = await page.evaluate(k => window.state.answers[k], answerable.key);
    await confirmClick(refreshedCard.locator('[data-progress="reset-one"]'));
    assert.equal(await page.evaluate(k => window.state.answers[k] ?? null, answerable.key), null, '单题重置后仍保留作答');
    await page.locator(`.ex-question[data-question-id="${answerable.id}"] [data-progress="attempts"]`).click();
    assert(await progress('restore-one').count(), '单題重置没有生成可恢复的备份');
    await confirmClick(progress('restore-one').first());
    assert.equal(await page.evaluate(k => window.state.answers[k] ?? null, answerable.key), answersBeforeReset, '单题备份恢复后未还原作答');

    const largeWriting = await page.evaluate(() => {
      for (const paper of window.PAPERS || []) {
        const section = paper.sections.find(s => s.type === 'writing' && s.questions?.some(q => String(q.id) === '52'));
        if (section) return { year: Number(paper.year), section: paper.sections.indexOf(section) };
      }
      return null;
    });
    assert(largeWriting, '题库中没有大作文练习');
    await go('exam', largeWriting);
    const largeEssay = page.locator('.ex-question[data-question-id="52"]');
    const largeKey = `${largeWriting.year}-52`;
    const largeDraft = `QA大作文草稿-${Date.now()}`;
    await largeEssay.locator(`[data-answer="${largeKey}"]`).fill(largeDraft);
    await page.locator('[data-action="submit-section"]').click();
    await largeEssay.locator('[data-progress="attempts"]').click();
    assert(await page.locator('[data-attempt],.progress-attempt,.attempt-record').count(), '大作文没有保存答题历史');

    await go('me');
    assert(await progress('reset-all').count(), '个人页缺少整体学习进度重置入口');
    await confirmClick(progress('reset-all'));
    await page.waitForSelector('.hero');
    const cleared = await page.evaluate(() => ({
      answers: Object.keys(window.state.answers || {}).length,
      wrong: Object.keys(window.state.wrong || {}).length,
      book: Object.keys(window.state.book || {}).length,
      reviews: Object.keys(window.state.reviews || {}).length,
      lessons: Object.keys(window.state.lessons || {}).length,
      attempts: Object.keys(window.state.attempts || {}).length,
      days: Object.keys(window.state.days || {}).length
    }));
    assert(Object.values(cleared).every(n => n === 0), `整体进度重置后仍残留学习记录：${JSON.stringify(cleared)}`);
    await go('me');
    assert(await progress('backups').count(), '整体进度重置后没有可管理的备份入口');
    await progress('backups').evaluate(b=>b.scrollIntoView({block:'center'}));
    const anchor=(await progress('backups').boundingBox()).y;
    await progress('backups').click();
    await page.waitForSelector('.backup-list');
    assert(await progress('restore-all').count(), '备份管理页没有整体恢复操作');
    await confirmClick(progress('restore-all').first());
    await progress('backups').waitFor();
    assert(Math.abs((await progress('backups').boundingBox()).y-anchor)<3,'恢复进度后管理备份按钮应留在原处');
    assert.equal(await page.evaluate(k => window.state.answers[k], answerable.key), answersBeforeReset, '整体备份恢复没有还原答题进度');
    assert.equal(await page.evaluate(k => window.state.answers[k], draftKey), draft, '整体备份恢复没有还原小作文草稿');
    assert.equal(await page.evaluate(k => window.state.answers[k], largeKey), largeDraft, '整体备份恢复没有还原大作文草稿');

    await go('me');
    await progress('backups').click();
    await page.waitForSelector('.backup-list');
    assert.equal(await progress('restore-all').count(),2);
    if (shot) await shot('revision-progress');
    await confirmClick(progress('delete-all').first());
    await page.waitForFunction(()=>document.querySelectorAll('[data-progress="restore-all"]').length===1);
    assert.equal(await page.evaluate(k=>state.answers[k],largeKey),largeDraft);
    console.log('通过 版本回归：页面导航、作文筛选、完形译文、未作答解析、作答历史、单题及整体备份恢复');
  } finally {
    await page.evaluate(async original => {
      localStorage.clear();
      if (original.state !== null) localStorage.setItem('state', original.state);
      if (original.studyState !== null) localStorage.setItem('studyState', original.studyState);
      for (const [key, value] of Object.entries(original.settings)) localStorage.setItem(key, value);
      if (original.years) {
        const db = await new Promise((resolve, reject) => {
          const request = indexedDB.open('yanjiu-english', 1);
          request.onupgradeneeded = () => request.result.createObjectStore('years', { keyPath: 'year' });
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        await new Promise((resolve, reject) => {
          const tx = db.transaction('years', 'readwrite');
          const store = tx.objectStore('years');
          store.clear(); original.years.forEach(item => store.put(item));
          tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
        });
        db.close();
      }
    }, initial);
    await page.reload({ waitUntil: 'networkidle' });
  }
}
