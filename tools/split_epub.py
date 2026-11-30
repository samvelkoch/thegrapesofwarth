"""Разбивает epub на book/full.txt, book/chNN.txt и book/index.json. Использование: unzip book.epub -d x; python3 tools/split_epub.py x book
Папку book/ в git не кладём."""
import sys,re,os,html,json
src,out=sys.argv[1],sys.argv[2]
os.makedirs(out,exist_ok=True)
opf=open(os.path.join(src,'content.opf'),encoding='utf-8').read()
ids=dict(re.findall(r'<item[^>]*id="([^"]+)"[^>]*href="([^"]+)"',opf))
ids.update({a:b for b,a in re.findall(r'<item[^>]*href="([^"]+)"[^>]*id="([^"]+)"',opf)})
spine=re.findall(r'<itemref[^>]*idref="([^"]+)"',opf)
txt=[]
for i in spine:
    h=open(os.path.join(src,ids[i]),encoding='utf-8').read()
    h=re.sub(r'(?s)<head.*?</head>','',h)
    h=re.sub(r'</(p|div|h\d)>|<br\s*/?>','\n',h)
    h=re.sub(r'<[^>]+>','',h)
    txt.append(html.unescape(h))
full='\n'.join(txt)
full=re.sub(r'\n\s*\n+','\n',full)
open(os.path.join(out,'full.txt'),'w').write(full)
print(len(full))

L = full.split('\n')
idx = [i for i, l in enumerate(L) if re.match(r'^\s*Глава [а-я ]+\s*$', l) and i > 5]
idx.append(next(i for i, l in enumerate(L) if i > idx[-1] and re.match(r'^\s*1\s*$', l)))
meta = []
for k in range(len(idx) - 1):
    t = '\n'.join(x.strip() for x in L[idx[k] + 1:idx[k + 1]])
    open(os.path.join(out, f'ch{k + 1:02d}.txt'), 'w').write(t)
    meta.append({'n': k + 1, 'chars': len(t), 'words': len(t.split())})
json.dump(meta, open(os.path.join(out, 'index.json'), 'w'), ensure_ascii=False)
print(len(meta), 'chapters')
