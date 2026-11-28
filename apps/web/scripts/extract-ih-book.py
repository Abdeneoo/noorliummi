"""IslamHouse Word books (.docx, or .doc converted with LibreOffice) → {sections:[{h, p:[...]}]} JSON, verbatim.
A paragraph is a heading when Word marks it as one, or when all of its text is bold and it is short (quotations excluded).
Verses typed in a Quran-font encoding (unreadable code points) become ﴿ … ﴾ with their reference kept. Nothing is reworded.
Usage: python3 -I extract-ih-book.py <book.docx> <out.json>"""
import json, re, sys
import docx

GLYPHS = {'\ufdd0': 'ﷺ', '\uf020': ' ', '\uf05d': '﴿', '\uf05b': '﴾', '\uf072': 'ﷺ', '\uf074': '(رضي الله عنه)', '\uf075': '(عليه السلام)', '\uf055': '(سبحانه وتعالى)'}
def clean(s):
    for k, v in GLYPHS.items(): s = s.replace(k, v)
    s = QURAN_GLYPHS.sub('﴿ … ﴾', s)  # verses typed in a Quran-font encoding cannot be read back; the reference after them is kept
    return re.sub(r'[ \t ]+', ' ', s).strip()

QURAN_GLYPHS = re.compile(r'ﮋ[^\[\]]*?ﮊ')
def is_heading(p):
    st = (p.style.name or '').lower()
    if st.startswith('heading') or st in ('title', 'subtitle'): return True
    t = p.text.strip(); runs = [r for r in p.runs if r.text.strip()]
    if t[:1] in '“"«(([﴿{‘\'-–' or 'ﮋ' in t or t.count(' ') > 14: return False
    return bool(runs) and len(t) <= 110 and all(r.bold or (r.style and r.style.font and r.style.font.bold) for r in runs) and not t.endswith(('.', '،', ':', '۔')) or False

def main(src, out, split=None, label=None):
    d = docx.Document(src); secs = []; cur = {'h': '', 'p': []}; secs.append(cur)
    for p in d.paragraphs:
        t = clean(p.text)
        if not t or t in ('*', '***'): continue
        if (p.style.name or '').startswith('TOC'): continue
        if split and t.startswith(split):
            n = sum(1 for x in secs if x['h'].startswith(label)) + 1
            cur = {'h': f'{label} {n}', 'p': []}; secs.append(cur)
            rest = t[len(split):].strip()
            if rest: cur['p'].append(rest)
            continue
        if not split and is_heading(p):
            if cur['p'] or cur['h']: cur = {'h': t, 'p': []}; secs.append(cur)
            else: cur['h'] = t
        else: cur['p'].append(t)
    secs = [s for s in secs if s['p'] or s['h']]
    json.dump({'sections': secs}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print(out.split('/')[-1], 'sections', len(secs), 'paragraphs', sum(len(s['p']) for s in secs))

def run(src, out, split=None, label=None): return main(src, out, split, label)
if __name__ == '__main__': main(*sys.argv[1:5])
