import assert from 'node:assert/strict';

export default async function calendar21(page,shot) {
  await page.evaluate(()=>{
    go('home');
    state.days ||= {};
    window.__calendarOriginal=JSON.stringify(state.days);
    state.days['2024-02-29']={studySeconds:95,activities:{words:{seconds:95,terms:['leap']}}};
    state.days['2012-03-15']={studySeconds:60,activities:{grammar:{seconds:60,lessons:['past record']}}};
    save();
    window.__calendarSource=JSON.stringify(state.days);
  });
  await page.locator('[data-history-open]').click();
  await page.setViewportSize({width:320,height:640});
  await page.evaluate(()=>{document.getElementById('main').style.minHeight='1600px';});
  await page.waitForTimeout(50);
  const scrollY=await page.evaluate(()=>{window.scrollTo(0,260);return window.scrollY;});
  await page.locator('[data-history-year]').selectOption('2024');
  await page.waitForTimeout(50);
  assert.equal(await page.evaluate(()=>window.scrollY),scrollY,'year selection keeps the current scroll position');
  await page.locator('[data-history-month-picker]').selectOption('1');
  await page.locator('[data-history-day="2024-01-31"]').click();
  await page.locator('[data-history-month-picker]').selectOption('2');
  assert.equal(await page.locator('.study-day.selected').getAttribute('data-history-day'),'2024-02-29','January 31 clamps to leap-day in February');
  await page.locator('[data-history-year]').selectOption('2023');
  assert.equal(await page.locator('.study-day.selected').getAttribute('data-history-day'),'2023-02-28','leap-day clamps to February 28 in a common year');
  await page.locator('[data-history-year]').selectOption('2024');
  await page.locator('[data-history-month-picker]').selectOption('12');
  await page.locator('[data-history-month="1"]').click();
  assert.equal(await page.locator('[data-history-year]').inputValue(),'2025','month navigation crosses into the next year');
  assert.equal(await page.locator('[data-history-month-picker]').inputValue(),'1');
  await page.locator('[data-history-year]').selectOption('2024');
  await page.locator('[data-history-month-picker]').selectOption('2');
  await page.locator('[data-history-day="2024-02-29"]').click();
  assert.match(await page.locator('.study-day-card').innerText(),/词汇学习/,'a saved leap-day record remains visible');
  const today=await page.evaluate(()=>{
    const d=new Date();
    return {year:String(d.getFullYear()),month:String(d.getMonth()+1),key:[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
  });
  await page.locator('[data-history-year]').selectOption(today.year);
  await page.locator('[data-history-month-picker]').selectOption(today.month);
  await page.locator('[data-history-day="'+today.key+'"]').click();
  assert.equal(await page.locator('.study-day.selected').getAttribute('data-history-day'),today.key,'year and month selectors return to today');
  const future=await page.evaluate(()=>{
    const year=document.querySelector('[data-history-year]');
    const month=document.querySelector('[data-history-month-picker]');
    const now=new Date();
    return [...month.options].filter(option=>Number(option.value)>now.getMonth()+1).every(option=>option.disabled)&&year.options.length>1&&[...year.options].every(option=>Number(option.value)<=now.getFullYear());
  });
  assert(future,'future months and years are unavailable');
  assert.equal(await page.locator('[data-history-month="1"]').isDisabled(),true,'next-month navigation is disabled in the current month');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true,'calendar fits a 320px viewport');
  assert.equal(await page.locator('.study-calendar-nav>button, .study-calendar-pickers select').evaluateAll(els=>els.every(el=>el.getBoundingClientRect().height>=44)),true,'calendar controls meet the 44px touch target');
  assert.equal(await page.evaluate(()=>JSON.stringify(state.days)===window.__calendarSource),true,'view changes do not alter saved day records');
  await shot('calendar21');
  await page.setViewportSize({width:412,height:915});
  await page.evaluate(()=>{document.getElementById('main').style.minHeight='';state.days=JSON.parse(window.__calendarOriginal);save();});
  await page.locator('[data-history-back]').click();
}
