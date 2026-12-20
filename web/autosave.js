(() => {
  const dbName = 'english201-progress', storeName = 'copies', maxCopies = 5;
  const interval = 10 * 60 * 1000;
  let pending = null, timer = 0, lastRead;
  const checksum = text => {
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
    return (hash >>> 0).toString(16).padStart(8, '0');
  };
  const validState = data => data && typeof data === 'object' && !Array.isArray(data) &&
    data.answers && typeof data.answers === 'object' && !Array.isArray(data.answers) &&
    data.book && typeof data.book === 'object' && !Array.isArray(data.book) &&
    data.reviews && typeof data.reviews === 'object' && !Array.isArray(data.reviews);
  const valid = row => {
    if (!row || !Number.isFinite(row.time) || !validState(row.data)) return false;
    try {
      window.checkStudyData(row.data);
      return row.kind !== 'auto' || (row.format === 'english201-autosave-v1' && row.checksum === checksum(JSON.stringify(row.data)));
    }
    catch { return false; }
  };
  function openDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(dbName, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(storeName)) request.result.createObjectStore(storeName, { autoIncrement: true, keyPath: 'id' });
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        request.result.onversionchange = () => request.result.close();
        resolve(request.result);
      };
    });
  }
  async function getLatest(includeManual=false, id=null) {
    const db = await openDB();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(storeName,'readonly');
      const request=tx.objectStore(storeName).openCursor(id==null?null:Number(id),'prev');
      let row=null;
      request.onsuccess=()=>{
        const cursor=request.result;
        if(!cursor)return;
        const item=cursor.value;
        if((includeManual||item.kind==='auto')&&valid(item))row=item;
        else cursor.continue();
      };
      tx.oncomplete=()=>{db.close();resolve(row);};
      tx.onabort=()=>{db.close();reject(tx.error);};
    });
  }
  function readLastTime() {
    return lastRead ||= getLatest().then(row=>row?.time||0);
  }
  async function flush(state, force=false) {
    if(!state||!window.indexedDB)return null;
    const last=await readLastTime(),elapsed=Date.now()-last;
    if(!force&&last&&elapsed>=0&&elapsed<60000)return null;
    clearTimeout(timer);timer=0;
    const text=JSON.stringify(state);
    if(text.length>20*1024*1024)throw new Error('学习记录太大，自动备份未完成');
    const data=JSON.parse(text);
    if(!validState(data))throw new Error('学习记录格式无效，自动备份未完成');
    const row={time:Date.now(),label:'自动备份',kind:'auto',format:'english201-autosave-v1',checksum:checksum(text),data};
    const db=await openDB();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(storeName,'readwrite'),store=tx.objectStore(storeName);
      const request=store.openCursor(null,'prev');
      let kept=0,added;
      request.onsuccess=()=>{
        const cursor=request.result;
        if(!cursor){added=store.add(row);return;}
        const old=cursor.value;
        if(old.kind==='auto'){
          if(!kept&&!force&&old.format===row.format&&old.checksum===row.checksum&&JSON.stringify(old.data)===text)return;
          if(++kept>=maxCopies)cursor.delete();
        }
        cursor.continue();
      };
      tx.oncomplete=()=>{
        db.close();warned=false;
        if(added)lastRead=Promise.resolve(row.time);
        resolve(added?{...row,id:added.result}:null);
      };
      tx.onabort=()=>{db.close();reject(tx.error);};
    });
  }
  let warned=false;
  function failed() {
    lastRead=null;
    if(!warned)window.toast?.('本机自动备份失败，请检查存储空间并导出学习记录');
    warned=true;
  }
  function schedule(state) {
    pending = state;
    if (!window.indexedDB) return Promise.resolve(null);
    if (timer) return Promise.resolve(null);
    return readLastTime().then(last => {
      if (timer) return null;
      const elapsed=Date.now()-last;
      timer=setTimeout(()=>{timer=0;flush(pending).catch(failed);},last&&elapsed>=0?Math.max(15000,interval-elapsed):15000);
      return null;
    }).catch(failed);
  }
  async function restore(id) {
    const row=await getLatest(true,id);
    return row?.data||null;
  }
  window.autoBackup = { schedule, flush, getLatest, restore, valid };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && pending) flush(pending).catch(failed);
  });
  window.addEventListener('pagehide', () => {
    if (pending) flush(pending).catch(failed);
  });
})();
