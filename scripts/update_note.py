"""noteの最新記事を personal.html（3本）と index.html（1本）に書き込む。
<!-- note:start --> と <!-- note:end --> の間だけを書き換える。標準ライブラリだけで動く。
読み取りに失敗したときは、ページを変えずに終了コード1で終わる。"""
import html
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime
from email.utils import parsedate_to_datetime
from pathlib import Path

FEED = 'https://note.com/kaoruokasaku/rss'
ARTICLE = re.compile(r'https://note\.com/kaoruokasaku/n/[0-9a-z]+')
IMAGE = re.compile(r'https://assets\.st-note\.com/[\w./%-]+')
BLOCK = re.compile(r'(<!-- note:start -->\n).*?(<!-- note:end -->)', re.S)
ROOT = Path(__file__).resolve().parent.parent


def load(source):
    if source:
        return Path(source).read_bytes()
    req = urllib.request.Request(FEED, headers={'User-Agent': 'Mozilla/5.0 (site feed reader)'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def articles(xml):
    out = []
    for item in ET.fromstring(xml).iter('item'):
        title = ' '.join((item.findtext('title') or '').split())
        link = ARTICLE.match(item.findtext('link') or '')
        image = IMAGE.match(item.findtext('{http://search.yahoo.com/mrss/}thumbnail') or '')
        if title and link:
            day = parsedate_to_datetime(item.findtext('pubDate'))
            out.append((day, title, link[0], image[0] + '?width=640' if image else ''))
    return sorted(out, key=lambda a: a[0], reverse=True)


def day_text(d: datetime):
    return f'<time datetime="{d:%Y-%m-%d}">{d.year}年{d.month}月{d.day}日</time>'


def card(a):
    day, title, link, image = a
    img = f'<img src="{html.escape(image)}" width="640" height="335" alt="" loading="lazy">' if image else ''
    return f'<li><a href="{link}">{img}<h3>{html.escape(title)}</h3></a>{day_text(day)}</li>\n'


def write(name, body):
    path = ROOT / name
    old = path.read_text(encoding='utf-8')
    new, n = BLOCK.subn(lambda m: m[1] + body + m[2], old)
    if n != 1:
        raise SystemExit(f'{name}: 差し込み口が {n} か所あります（1か所のはず）')
    if new != old:
        path.write_text(new, encoding='utf-8', newline='\n')
    print(name, '更新' if new != old else '変更なし')


def main():
    try:
        found = articles(load(sys.argv[1] if len(sys.argv) > 1 else None))
    except Exception as e:
        raise SystemExit(f'noteを読み取れませんでした: {e!r}')
    if len(found) < 3:
        raise SystemExit(f'記事が {len(found)} 本しか読めないため、更新しません')
    write('personal.html', '<ul class="posts">\n' + ''.join(map(card, found[:3])) + '</ul>\n')
    day, title, link, _ = found[0]
    write('index.html', f'<p class="latest"><span>noteの最新記事</span><a href="{link}">{html.escape(title)}</a>{day_text(day)}</p>\n')


main()
