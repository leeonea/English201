import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

export default async function keyboard213(page){
  const activity=await readFile(new URL('../android/src/main/java/cn/enstudy/english201/MainActivity.java',import.meta.url),'utf8');
  await page.evaluate(()=>go('words',{library:true}));
  await page.waitForSelector('.vocab-search input');
  const nav=page.locator('.bottom-nav'),search=page.locator('.vocab-search input').first();
  assert.equal(await nav.evaluate(el=>getComputedStyle(el).display),'grid','打开词汇库时显示底栏');
  await search.focus();
  assert.equal(await search.evaluate(el=>getComputedStyle(el).outlineWidth),'0px','搜索框聚焦时不显示棕红方框');
  assert.equal(await nav.evaluate(el=>getComputedStyle(el).display),'grid','仅聚焦搜索框时保留底栏');
  await page.evaluate(()=>document.body.classList.add('keyboard-visible'));
  assert.equal(await nav.evaluate(el=>getComputedStyle(el).display),'none','键盘显示时隐藏底栏');
  await page.evaluate(()=>document.body.classList.remove('keyboard-visible'));
  assert.equal(await nav.evaluate(el=>getComputedStyle(el).display),'grid','键盘收起后恢复底栏');
  assert(activity.includes('WindowInsets.Type.ime()')&&activity.includes("classList.toggle('keyboard-visible'"),'Android 键盘状态连接已配置');
  console.log('通过 搜索框样式、软键盘状态下底栏隐藏与恢复');
}
