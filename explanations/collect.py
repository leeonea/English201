import requests,pymupdf,hashlib,time
from pathlib import Path
for year in [2026,2016]+[i for i in range(2010,2026) if i!=2016]:
 path=Path(f'pdf/{year}.pdf')
 url=f'https://downloads.lazynote.cn/kaoyan/{year}-english-one/考研英语一{year}年真题及答案解析（整卷）.pdf'
 try:
  if not path.exists():
   time.sleep(2)
   r=requests.get(url,timeout=30)
   if r.status_code in (403,429): print(year,r.status_code);break
   r.raise_for_status()
   assert r.content.startswith(b'%PDF')
   path.write_bytes(r.content)
  with pymupdf.open(path) as doc:
   s='\n'.join(page.get_text() for page in doc)
   assert str(year) in s and len(s)>10000
   path.with_suffix('.txt').write_text(s)
   print(year,len(doc),len(s),{k:s.count(k) for k in ['解析','译文','范文','干扰','答案']},hashlib.sha256(path.read_bytes()).hexdigest())
 except Exception as e: print(year,repr(e))
