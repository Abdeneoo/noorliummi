"""Builds the radio libraries (src/data/radio/libraries.json): every recording a station may play, with its duration in
seconds, so the virtual radio can compute one shared timeline without relaying audio. Durations come from ffprobe reading
only the start of each file (Range request) — the audio is never downloaded or stored. Re-runs reuse durations.json.
Usage: python3 -I radio-probe.py <site-base-url>   (e.g. https://noorliummi.io; uses its public /api/v1 endpoints)"""
import json, os, subprocess, sys, time, urllib.request, glob
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.dirname(HERE); OUT = os.path.join(WEB, 'src/data/radio')
BASE = sys.argv[1].rstrip('/')
ALBUMS = [728787, 725265, 724910, 724909, 724680, 728779, 435494, 728777, 461506, 422812, 471796, 433756, 453973, 411624, 402401, 341137, 326582,
          728789, 728788, 474047, 472960, 376914, 376913, 322927]
UA = {'User-Agent': 'NoorLiUmmi-radio/1.0 (+https://noorliummi.io)'}
def get(url):
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r: return json.load(r)
        except Exception as e:
            if i == 3: raise
            time.sleep(3 + i * 4)
cache_f = os.path.join(OUT, 'durations.json'); cache = json.load(open(cache_f)) if os.path.exists(cache_f) else {}
def dur(url):
    if url in cache: return cache[url]
    try:
        o = subprocess.run(['ffprobe', '-v', 'error', '-user_agent', UA['User-Agent'], '-show_entries', 'format=duration', '-of', 'csv=p=0', url], capture_output=True, text=True, timeout=60).stdout.strip()
        d = round(float(o), 1) if o else 0
    except Exception: d = 0
    cache[url] = d; return d
def local_dur(path):
    o = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True).stdout.strip()
    return round(float(o), 1) if o else 0
libs = {}
# 1) IslamHouse mushafs (written approval 26-11-2026): one track per surah.
albums = {a['id']: a for a in get(f'{BASE}/api/v1/albums')['items']}
todo = []
for aid in ALBUMS:
    a = get(f'{BASE}/api/v1/album?id={aid}'); time.sleep(0.5)
    files = sorted([f for f in a['files'] if 1 <= f['n'] <= 114], key=lambda f: f['n'])
    libs[f'mushaf:{aid}'] = {'title': a['title'], 'rights': 'ih', 'tracks': [{'u': f['url'], 'n': f['n']} for f in files]}
    todo += [f['url'] for f in files]
# 2) IslamHouse audio lessons: Arabic by main category, and the newest in other languages.
FEAT = [192525, 199946, 5366, 728011, 344947, 795, 192527, 729107]
def lessons(lang, cat=None, pages=2):
    out = []
    for p in range(1, pages + 1):
        try: j = get(f'{BASE}/api/v1/lessons?lang={lang}&page={p}' + (f'&cat={cat}' if cat else ''))
        except Exception: break
        for x in j.get('items', []):
            for k, f in enumerate(x['files']):
                if lang == 'ur' and any('\u0900' <= ch <= '\u097f' for ch in x['title']): continue  # Hindi items listed under Urdu
                out.append({'u': f['url'], 't': x['title'] + (f' ({k + 1}/{len(x["files"])})' if len(x['files']) > 1 else ''), 'by': '، '.join(dict.fromkeys(x.get('by') or []))})
        time.sleep(1)
        if p >= j.get('pages', 1): break
    return out
for c in FEAT:
    libs[f'lessons:ar:{c}'] = {'title': f'IslamHouse lessons {c}', 'rights': 'ih', 'tracks': lessons('ar', c, 2)}; todo += [t['u'] for t in libs[f'lessons:ar:{c}']['tracks']]
for l in ['en', 'tr', 'id', 'ur', 'fr']:
    libs[f'lessons:{l}'] = {'title': f'IslamHouse lessons {l}', 'rights': 'ih', 'tracks': lessons(l, None, 3)}; todo += [t['u'] for t in libs[f'lessons:{l}']['tracks']]
print('probing', len(set(todo)) - sum(1 for u in set(todo) if u in cache), 'new files', flush=True)
with ThreadPoolExecutor(6) as ex: list(ex.map(dur, sorted(set(todo))))
json.dump(cache, open(cache_f, 'w'), indent=0)
for k, v in libs.items():
    for t in v['tracks']: t['d'] = cache.get(t['u'], 0)
    v['tracks'] = [t for t in v['tracks'] if t['d'] > 5]
# 3) Ahmed Amer's series (his public podcast feed; durations from the feed).
vs = json.load(open(os.path.join(WEB, 'src/data/video-series.json')))
for s in vs['series']:
    eps = [{'u': e['audio']['u'], 't': e['audio'].get('t') or e['t'], 'd': e['audio']['s']} for e in s['eps'] if e.get('audio')]
    if eps: libs[f'series:{s["slug"]}'] = {'title': s['title'], 'rights': 'amer', 'tracks': eps}
# 4) Hisn al-Muslim recited (OpenDua, CC BY 4.0; files hosted on the site) and the Qunut (CC0).
gen = os.path.join(WEB, 'src/generated/adhkar')
for f in sorted(glob.glob(os.path.join(gen, '*.json')), key=lambda x: int(os.path.basename(x)[:-5]) if os.path.basename(x)[:-5].isdigit() else 0):
    if not os.path.basename(f)[:-5].isdigit(): continue
    c = json.load(open(f)); tr = []
    for it in c['items']:
        if it.get('a'):
            p = os.path.join(WEB, 'public/audio/adhkar', it['a'])
            if os.path.exists(p): tr.append({'u': f'/audio/adhkar/{it["a"]}', 't': c['title'], 'd': local_dur(p)})
    if tr: libs[f'hisn:{c["id"]}'] = {'title': c['title'], 'rights': 'opendua', 'tracks': tr}
q = os.path.join(WEB, 'public/audio/qunut')
libs['qunut'] = {'title': 'دعاء القنوت', 'rights': 'cc0', 'tracks': [{'u': f'/audio/qunut/{n}', 't': t, 'd': local_dur(os.path.join(q, n))} for n, t in [('doa-qunut.mp3', 'دعاء القنوت'), ('qunut-nazilah.mp3', 'قنوت النازلة')] if os.path.exists(os.path.join(q, n))]}
# 5) Umrah duas in the order they are said (same OpenDua recordings as the Umrah guide).
um = [('OD-207-1.mp3', 'دعاء السفر'), ('OD-020.mp3', 'دعاء دخول المسجد'), ('OD-241.mp3', 'التكبير عند الحجر الأسود'), ('OD-235.mp3', 'ربنا آتنا في الدنيا حسنة'), ('OD-236-1.mp3', 'على الصفا'), ('OD-236-2.mp3', 'على الصفا والمروة'), ('OD-207-2.mp3', 'آيبون تائبون')]
libs['umrah'] = {'title': 'أدعية العمرة', 'rights': 'opendua', 'tracks': [{'u': f'/audio/adhkar/{n}', 't': t, 'd': local_dur(os.path.join(WEB, 'public/audio/adhkar', n))} for n, t in um if os.path.exists(os.path.join(WEB, 'public/audio/adhkar', n))]}
for k in [k for k, v in libs.items() if not v['tracks']]: del libs[k]  # sources that no longer answer (e.g. albums removed at the source)
json.dump(libs, open(os.path.join(OUT, 'libraries.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(libs), 'libraries;', sum(len(v['tracks']) for v in libs.values()), 'tracks;', round(sum(t['d'] for v in libs.values() for t in v['tracks']) / 3600), 'hours')
print({k: (len(v['tracks']), round(sum(t['d'] for t in v['tracks']) / 3600, 1)) for k, v in libs.items()})
