"""Builds src/data/intl-books/<lang>/<slug>.json from IslamHouse Word books (verbatim; see extract-ih-book.py).
The .doc/.docx files are downloaded once into a cache folder (not committed); their SHA-256 must match SHA256SUMS.
Usage: python3 -I build-intl-books.py <cache-dir>"""
import hashlib, json, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importlib import import_module
ex = import_module('extract-ih-book'.replace('-', '_')) if False else None
import runpy
EX = runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'extract-ih-book.py'))

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SUMS = os.path.join(ROOT, '../../database/sources/islamhouse-intl/SHA256SUMS')
BOOKS = [
  dict(lang='tr', slug='hac-umre-rehberi', kind='umrah', ih=841, file='tk_alhaj_alomrah.doc', url='https://d1.islamhouse.com/data/tr/ih_books/single/tk_alhaj_alomrah.doc',
       title="Kur’an ve Sünnetten Hac ve Umre Rehberi", author='Said b. Ali el-Kahtani', by='Muhammed Şahin', publisher='Rabva İslâmî Dâvet Bürosu - Riyad'),
  dict(lang='tr', slug='abdest-ve-gusul', kind='fiqh', ih=278898, file='tg_Issues_and_the_provisions_of_the_ablution.doc', url='https://d1.islamhouse.com/data/tr/ih_books/single/tg_Issues_and_the_provisions_of_the_ablution.doc',
       title='Abdest ve Boy Abdesti İlgili Meselelere Cevaplar', author='Bir Grup Âlim', by='Muhammed Şahin, Ali Rıza Şahin', publisher='Rabva İslâmî Dâvet Bürosu - Riyad', split='Soru:', label='Soru'),
  dict(lang='tr', slug='namaz-kilis-sekli', kind='fiqh', ih=264101, file='tk_Description_of_Prayer_Albaanee.doc', url='https://d1.islamhouse.com/data/tr/ih_books/single/tk_Description_of_Prayer_Albaanee.doc',
       title='Peygamber -sallallahu aleyhi ve sellem-’in Namaz Kılış Şekli', author='Muhammed Nâsıruddin el-Elbânî', by='Muhammed Şahin', publisher='Guraba Yayınevi'),
  dict(lang='id', slug='pedoman-umrah-dan-haji', kind='umrah', ih=2837277, file='id-alhaj.docx', url='https://d1.islamhouse.com/data/id/ih_books/single/id-alhaj.docx',
       title='Pedoman Pelaksanaan Ibadah Umrah dan Haji', author='Muhammad bin Shalih Al-Utsaimin', by='', publisher='IslamHouse'),
  dict(lang='id', slug='fikih-bersuci-salat-jenazah', kind='fiqh', ih=2837278, file='id-ahkam.docx', url='https://d1.islamhouse.com/data/id/ih_books/single/id-ahkam.docx',
       title='Hukum-Hukum Fikih Terkait Bersuci, Salat, dan Jenazah', author='Muhammad bin Shalih Al-Utsaimin', by='', publisher='IslamHouse'),
  dict(lang='ur', slug='hajj-ke-masail', kind='umrah', ih=2825465, file='ur_Hujj_me_bakasrat_pooche_jane_wale_masael.docx', url='https://d1.islamhouse.com/data/ur/ih_books/single2/ur_Hujj_me_bakasrat_pooche_jane_wale_masael.docx',
       title='حج میں بکثرت پوچھے جانے والے مسائل', author='عبد اللہ بن صالح الفوزان', by='شفیق الرحمن ضیاء اللہ مدنی؛ مراجعہ: جمشید عالم عبد السلام سلفی', publisher='دفتر تعاون برائے دعوت وتوعیۃ الجالیات، ربوہ، ریاض'),
  dict(lang='ur', slug='wuzu-aur-namaz', kind='fiqh', ih=2832227, file='ur-sifat-alwodo-wa-alsalah.docx', url='https://d1.islamhouse.com/data/ur/ih_books/single2/ur-sifat-alwodo-wa-alsalah.docx',
       title='وضو اور نماز کا نبوی طریقہ', author='', by='سیف الرحمن تیمی', publisher='IslamHouse'),
]
def sha(f): return hashlib.sha256(open(f, 'rb').read()).hexdigest()
def main(cache):
    known = dict(l.split()[::-1] for l in open(SUMS).read().split('\n') if l.strip()) if os.path.exists(SUMS) else {}
    sums = {}
    for b in BOOKS:
        src = os.path.join(cache, b['file']); h = sha(src); sums[b['file']] = h
        if b['file'] in known and known[b['file']] != h: raise SystemExit(f"checksum mismatch: {b['file']}")
        docx = src
        if src.endswith('.doc'):
            subprocess.run(['soffice', '--headless', '--convert-to', 'docx', '--outdir', os.path.join(cache, 'conv'), src], check=True, capture_output=True)
            docx = os.path.join(cache, 'conv', b['file'][:-4] + '.docx')
        out_dir = os.path.join(ROOT, 'src/data/intl-books', b['lang']); os.makedirs(out_dir, exist_ok=True)
        tmp = os.path.join(out_dir, b['slug'] + '.json')
        EX['run'](docx, tmp, b.get('split'), b.get('label'))
        body = json.load(open(tmp, encoding='utf-8'))
        meta = {k: b[k] for k in ('lang', 'slug', 'kind', 'ih', 'title', 'author', 'by', 'publisher')}
        meta['source'] = f"https://islamhouse.com/ar/books/{b['ih']}/"
        json.dump({**meta, 'sections': body['sections']}, open(tmp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    open(SUMS, 'w').write(''.join(f'{h}  {f}\n' for f, h in sorted(sums.items())))
if __name__ == '__main__': main(sys.argv[1])
