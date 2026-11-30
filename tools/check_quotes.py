"""Проверяет, что все цитаты из data.json дословно есть в тексте книги, и пересчитывает ord.
Использование: python3 tools/check_quotes.py book   (book/full.txt из tools/split_epub.py)"""
import json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
norm = lambda s: re.sub(r'\s+', ' ', s).strip()
full = norm((Path(sys.argv[1]) / 'full.txt').read_text(encoding='utf-8'))
d = json.loads((ROOT / 'data.json').read_text(encoding='utf-8'))
bad = 0
for q in d['quotes']:
    pos = full.find(norm(q['text']))
    if pos < 0:
        bad += 1; print('НЕТ В ТЕКСТЕ:', q['ch'], q['text'][:80])
    else:
        q['ord'] = pos
(ROOT / 'data.json').write_text(json.dumps(d, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print(len(d['quotes']), 'цитат, не найдено:', bad)
sys.exit(1 if bad else 0)
