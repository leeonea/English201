import assert from 'node:assert/strict';

export default async function autosave(page) {
  await page.evaluate(() => autoBackup.getLatest());
  const manualId = await page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open('english201-progress', 1);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const rows = await new Promise((resolve, reject) => {
      const tx = db.transaction('copies', 'readonly'), req = tx.objectStore('copies').getAll();
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
    });
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('copies', 'readwrite'), req = tx.objectStore('copies').add({ time: Date.now(), label: '手动备份测试', data: { answers: {}, book: {}, reviews: {}, days: {} } });
      tx.oncomplete = () => { db.close(); resolve(req.result); };
      tx.onabort = tx.onerror = () => { db.close(); reject(tx.error); };
    });
  });
  const result = await page.evaluate(async () => {
    const base = JSON.parse(JSON.stringify(state));
    const queued = JSON.parse(JSON.stringify(base));
    queued.answers['autosave-queued'] = 'older';
    autoBackup.schedule(queued);
    queued.answers['autosave-queued'] = 'latest';
    autoBackup.schedule(queued);
    await autoBackup.flush(queued, true);
    const queuedResult = (await autoBackup.restore()).answers['autosave-queued'];
    const ids = [];
    for (let i = 0; i < 7; i++) {
      const sample = { ...base, answers: { ...base.answers, ['autosave-' + i]: 'draft ' + i } };
      ids.push((await autoBackup.flush(sample, true)).id);
    }
    const latest = await autoBackup.getLatest();
    const restored = await autoBackup.restore(latest.id);
    const corrupt = { ...latest, data: { ...latest.data, answers: { damaged: 'value' } } };
    return { ids, latest, restored, valid: autoBackup.valid(latest), corruptValid: autoBackup.valid(corrupt), queued: queuedResult };
  });
  assert.equal(result.valid, true);
  assert.equal(result.corruptValid, false);
  assert.equal(result.restored.answers['autosave-6'], 'draft 6');
  assert.equal(result.latest.data.answers['autosave-6'], 'draft 6');
  assert.equal(result.queued, 'latest', '合并短时间内的写入并保存最新状态');
  const rows = await page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open('english201-progress', 1);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const values = await new Promise((resolve, reject) => {
      const tx = db.transaction('copies', 'readonly'), req = tx.objectStore('copies').getAll();
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return values;
  });
  const autos = rows.filter(row => row.kind === 'auto');
  assert.equal(autos.length, 5);
  assert.equal(rows.filter(row => row.kind !== 'auto').length, rows.length - autos.length);
  assert.deepEqual(autos.map(row => row.id).sort((a,b) => a-b), result.ids.slice(-5).sort((a,b) => a-b));
  const manualRetained = rows.some(row => row.id === manualId && row.label === '手动备份测试');
  assert.equal(manualRetained, true, '轮换自动备份不应删除手动快照');
  await page.evaluate(async id => {
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open('english201-progress', 1);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    await new Promise((resolve, reject) => {
      const tx = db.transaction('copies', 'readwrite'), store = tx.objectStore('copies');
      store.delete(id);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, manualId);
  console.log('通过 IndexedDB 自动快照校验、单份恢复、保留最近五份并保留手动快照');
}
