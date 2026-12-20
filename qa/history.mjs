import assert from 'node:assert/strict';

export default async function history(page,shot) {
  await page.evaluate(() => window.go('exam',{year:2023,section:3}));
  await page.evaluate(() => {
    const now = new Date(), key = [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
    window.studyRoute('exam',{year:2023,section:1});
    window.studyActivity('exam',{year:2023,section:1,ids:['21','22']});
    window.save();
    window.__historyKey = key;
  });
  await page.waitForTimeout(2200);
  const record = await page.evaluate(() => {
    window.go('home');
    return window.state.days[window.__historyKey];
  });
  assert(record.studySeconds >= 1 && record.studySeconds <= 5,'only visible active time is recorded');
  assert.deepEqual(record.activities.exam.sections['2023-1'].ids,['21','22']);
  await page.evaluate(()=>{const d=state.days[window.__historyKey];d.activities.words={seconds:73,terms:['acquire']};d.activities.grammar={seconds:32,lessons:['基础词性']};d.studySeconds+=105;save();go('home')});
  assert.equal(await page.innerText('.module-row.words strong'),'1 分钟 13 秒');
  assert.equal(await page.innerText('.module-row.grammar strong'),'32 秒');
  assert.equal(await page.innerText('.module-row.exam strong'),record.studySeconds+' 秒');
  assert.match(await page.innerText('.hero-number'),/1.*分/);
  await page.locator('[data-history-open]').click();
  assert.equal(await page.locator('.study-history').count(),1);
  assert.match(await page.locator('.study-history-head').innerText(),/每日学习记录/);
  await page.locator('[data-history-month="-1"]').click();
  await page.locator('[data-history-month="1"]').click();
  await page.locator('[data-history-day="' + await page.evaluate(() => window.__historyKey) + '"]').click();
  assert.match(await page.locator('.study-day-card').innerText(),/2023 年 · 阅读/);
  assert(await page.locator('.study-day.selected small').evaluate(el=>{
    const box=el.getBoundingClientRect(),day=el.parentElement.getBoundingClientRect();
    return el.textContent==='今天'&&box.bottom<day.bottom-2&&box.top>day.top+2;
  }),'今天标签在选中边框内');
  await shot('calendar');
  await page.locator('[data-history-back]').click();
  assert.equal(await page.locator('.hero').count(),1);
}
