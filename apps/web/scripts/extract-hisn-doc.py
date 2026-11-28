"""Turns the IslamHouse Word editions of Hisn al-Muslim (Turkish item 861, Indonesian item 1089) into chapter JSON.
The text is copied verbatim: only numbering prefixes ("12-", "12. (4/1)") and trailing footnote markers are removed,
and lines are grouped into segments (an Arabic run followed by its translation). Nothing is reworded.
Usage: python3 -I extract-hisn-doc.py <tr.txt> <id.txt> <out-dir>   (txt = LibreOffice "Text (encoded):UTF8" export of the .doc)"""
import json, re, sys, unicodedata

AR = re.compile(r'[؀-ۿﭐ-﷿ﹰ-﻿]')
def is_ar(s):
    letters = [c for c in s if c.isalpha()]
    return bool(letters) and sum(1 for c in letters if AR.match(c)) / len(letters) > 0.5
FOOT = re.compile(r'(?<=[”"’\'.)\]!?»])\s*\d{1,3}\s*$')
# The Indonesian .doc writes the honorifics with a symbol font (private-use code points); they are spelled out here in Arabic.
GLYPHS = {'\uf072': 'ﷺ', '\uf074': '(رضي الله عنه)', '\uf075': '(عليه السلام)', '\uf055': '(سبحانه وتعالى)'}
def clean(s):
    for k, v in GLYPHS.items(): s = s.replace(k, v)
    return FOOT.sub('', re.sub(r'\s+', ' ', s.replace('\u00a0', ' ')).strip())

def segments(lines, num_ar, num_tr):
    """lines → [{n, ar, t}]: an Arabic run opens a segment; translation lines attach to it."""
    out = []; cur = None
    for raw in lines:
        s = raw.strip()
        if not s: continue
        n = None
        m = num_ar.match(s) if is_ar(s) else num_tr.match(s)
        if m: n = int(m.group(1)); s = s[m.end():].strip()
        if not s and n is None: continue
        if is_ar(s):
            if cur is None or cur['t'] or (n is not None and cur['n'] is not None and n != cur['n']):
                cur = {'n': n, 'ar': [], 't': []}; out.append(cur)
            cur['ar'].append(clean(s))
            if n is not None: cur['n'] = n
        else:
            if n is not None and cur is not None and not cur['t'] and cur['ar'] and (cur['n'] in (None, n)):
                cur['n'] = n
            elif n is not None or cur is None:
                cur = {'n': n, 'ar': [], 't': []}; out.append(cur)
            if s: cur['t'].append(clean(s))
    return [{'n': x['n'], 'ar': '\n'.join(a for a in x['ar'] if a), 't': '\n'.join(t for t in x['t'] if t)} for x in out if x['ar'] or x['t']]

def indonesian(path):
    L = open(path, encoding='utf-8').read().split('\n')
    start = next(i for i, l in enumerate(L) if l.strip() == '1' and 'BANGUN' in ' '.join(L[i + 1:i + 3]).upper() and i > 300)
    chs = []; expect = 1; i = start; body = []; cur = None
    while i < len(L):
        s = L[i].strip()
        nxt = next((x.strip() for x in L[i + 1:i + 4] if x.strip()), '')
        if s.isdigit() and upperish(nxt):  # the printed chapter numbers skip and repeat in this edition, so count them ourselves
            if cur: cur['items'] = segments(body, NUM_AR, NUM_ID)
            j = i + 1; head = []
            while j < len(L) and not is_ar(L[j]) and not re.match(r'^\s*\d+\s*[-.]', L[j]) and len(head) < 3:
                if L[j].strip(): head.append(re.sub(r'\s+', ' ', L[j].strip()))
                j += 1
            cur = {'ch': expect, 'title': clean(' '.join(head))}; chs.append(cur); body = []; expect += 1; i = j; continue
        body.append(L[i]); i += 1
    if cur: cur['items'] = segments(body, NUM_AR, NUM_ID)
    return chs

def upperish(s):
    if is_ar(s): return False
    letters = [c for c in s if c.isalpha()]
    if len(letters) < 4: return False
    r = sum(1 for c in letters if c.isupper()) / len(letters)
    return r > 0.85 or (r > 0.5 and s.rstrip().endswith(('?', ':')))

def turkish(path, n2ch):
    L = open(path, encoding='utf-8').read().split('\n')
    first = [i for i, l in enumerate(L) if l.strip().startswith('UYKUDAN UYANINCA YAPILAN')][1]
    secs = []; cur = None
    for l in L[first:]:
        s = l.strip()
        if upperish(s) and not re.match(r'^\d', s):
            cur = {'title': re.sub(r'\s+', ' ', s).rstrip(':').strip(), 'lines': []}; secs.append(cur)
        elif cur: cur['lines'].append(l)
    chs = {}; order = []; last = None
    for sec in secs:
        items = segments(sec['lines'], NUM_AR, NUM_TR)
        votes = [n2ch[x['n']] for x in items if x['n'] in n2ch]
        ch = max(set(votes), key=votes.count) if votes else last
        if ch is None: continue
        if ch not in chs: chs[ch] = {'ch': ch, 'title': sec['title'], 'items': []}; order.append(ch)
        else: items = [{'n': None, 'ar': '', 't': sec['title']}] + items
        chs[ch]['items'] += items; last = ch
    return [chs[c] for c in order]

NUM_AR = re.compile(r'^(\d{1,3})\s*[-.]\s*')
NUM_ID = re.compile(r'^(\d{1,3})\s*[.\-]\s*')
NUM_TR = re.compile(r'^(\d{1,3})\s*[-.]\s*(?:\(\d+/\d+\)\s*)?')

if __name__ == '__main__':
    tr_txt, id_txt, out = sys.argv[1:4]
    ind = indonesian(id_txt)
    n2ch = {x['n']: c['ch'] for c in ind for x in c['items'] if x['n']}
    trk = turkish(tr_txt, n2ch)
    for name, data in (('id', ind), ('tr', trk)):
        json.dump(data, open(f'{out}/{name}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
        nums = {x['n'] for c in data for x in c['items'] if x['n']}
        print(name, 'chapters', len(data), 'segments', sum(len(c['items']) for c in data), 'numbered', len(nums), 'max', max(nums))
