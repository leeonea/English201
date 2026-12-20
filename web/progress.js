(() => {
  function snapshots(action,key) {
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open('english201-progress',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('copies',{autoIncrement:true,keyPath:'id'});
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>{
        const db=req.result;
        try{
          const tx=db.transaction('copies',['get','list'].includes(action)?'readonly':'readwrite');
          const store=tx.objectStore('copies');
          if(action==='list'){
            const rows=[],op=store.openCursor(null,'prev');
            op.onsuccess=()=>{
              const cursor=op.result;
              if(!cursor)return;
              const row=cursor.value;
              rows.push({id:row.id,time:row.time,label:row.label,kind:row.kind,valid:autoBackup.valid(row),
                answered:Object.values(row.data?.answers||{}).filter(Boolean).length,days:Object.keys(row.data?.days||{}).length});
              cursor.continue();
            };
            tx.oncomplete=()=>resolve(rows);
          }else{
            const op=store[action](key);
            tx.oncomplete=()=>resolve(op.result);
          }
          tx.onabort=()=>reject(tx.error);
        }catch(error){reject(error);}
        finally{db.close();}
      };
    });
  }
  let anchorTop;
  window.returnFromBackups=top=>{
    go('me');
    const anchor=document.querySelector('[data-progress=backups]');
    if(anchor&&Number.isFinite(top??anchorTop))scrollBy(0,anchor.getBoundingClientRect().top-(top??anchorTop));
  };
  async function showBackups(){
    const previous=document.querySelector('.backup-list')?scrollY:0;
    const origin=document.querySelector('[data-progress=backups],.backup-list');
    const rows=await snapshots('list');
    if(!origin?.isConnected)return;
    view('<section class="backup-list"><button class="ex-back" data-progress="close">‹ 返回我的</button><h1>本机进度备份</h1><p>恢复前会保存当前进度。卸载应用会删除本机备份，换机前请先导出学习数据。</p>'+
      (rows.sort((a,b)=>Number(a.kind==='auto')-Number(b.kind==='auto')).map(r=>{
        const kind=r.kind==='auto'?'auto':'all',damaged=r.kind==='damaged';
        const status=damaged?'仅供排查，无法直接恢复':'已答 '+r.answered+' 题 · 学习记录 '+r.days+' 天';
        const action=damaged?'<button data-progress="export-damaged">导出原件</button>':
          `<button data-progress="restore-${kind}" ${r.valid?'':'disabled'}>${r.valid?'恢复进度':'校验失败'}</button>`;
        return `<article class="card progress-card"><strong>${esc(new Date(r.time).toLocaleString())}</strong><p>${esc(r.label)} · ${status}</p><div class="attempt-tools" data-copy="${r.id}">${action}<button data-progress="delete-${kind}">删除备份</button></div></article>`;
      }).join('')||'<p>尚无备份</p>')+'</section>');
    if(previous)scrollTo(0,previous);
  }
  let busy=false;
  document.addEventListener('click',async e=>{
    const b=e.target.closest('[data-progress]');
    if(!b||busy)return;
    const action=b.dataset.progress.replace('-auto','-all');
    if(!['reset-all','backups','restore-all','delete-all','close','recover-empty','export-damaged'].includes(action))return;
    busy=true;
    try{
      if(action==='close')return returnFromBackups();
      if(action==='backups'){
        anchorTop=b.getBoundingClientRect().top;
        return await showBackups();
      }
      const id=Number(b.parentElement.dataset.copy);
      if(action==='recover-empty'){
        if(!confirm('保留无法读取的原始记录并清空当前学习进度？原件可在「我的 → 管理备份」导出，仅供排查。'))return;
        const raw=localStorage.getItem('state')??localStorage.getItem('studyState');
        if(raw==null)throw Error('没有可归档的记录');
        await snapshots('add',{kind:'damaged',raw,time:Date.now(),label:'异常记录原件'});
        writeProgress(emptyProgress());
        location.reload();
        return;
      }
      if(action==='export-damaged'){
        const row=await snapshots('get',id);
        if(row?.kind==='damaged')exportDamaged(row);
        return;
      }
      if(action==='delete-all'){
        if(!confirm('永久删除这份本机备份？'))return;
        await snapshots('delete',id);
        return await showBackups();
      }
      const reset=action==='reset-all';
      if(!confirm(reset?'重置全部答题、背词、语法和学习记录？将先自动备份。':'恢复此备份？当前进度会先自动备份。'))return;
      const row=reset?null:await snapshots('get',id);
      if(!reset&&!autoBackup.valid(row))throw Error('备份损坏');
      const next=reset?emptyProgress():row.data;
      await snapshots('add',{time:Date.now(),label:reset?'重置前':'恢复前',data:state});
      writeProgress(next);
      if(!reset&&Number.isFinite(anchorTop)){
        try{sessionStorage.setItem('backupAnchor',String(anchorTop));}catch{}
      }
      location.reload();
    }catch{toast('操作失败，请检查本机存储空间。');}
    finally{busy=false;}
  });
})();
