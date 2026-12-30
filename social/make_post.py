#!/usr/bin/env python3
"""Draws the @jazzinisrael Instagram posts. Needs Python 3.9+ and Pillow, nothing else.

  python3 social/make_post.py artist  --id EVENT_ID [--image poster.jpg]
  python3 social/make_post.py venue   --venue "Jazz Kissa" [--image room.jpg]
  python3 social/make_post.py tonight [--date 2026-12-31] [--ids a,b,c]
  python3 social/make_post.py weekend [--ids a,b,c]
  python3 social/make_post.py sacred  --id EVENT_ID [--image poster.jpg]
  python3 social/make_post.py listen  --id EVENT_ID [--image photo.jpg]
  python3 social/make_post.py tag

Add --size 4x5 (default), 1x1 or both, --lang he, and --out FOLDER (default social/out).
Every measure comes from templates.json; the words come from data/*.json, read the same way the site reads them.
"""
import argparse, datetime as dt, io, json, re, sys, unicodedata, urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
DATA = HERE.parent / 'data'
S = json.loads((HERE / 'templates.json').read_text('utf-8'))
KERN = json.loads((HERE / 'fonts/kerning.json').read_text('utf-8'))
C = S['colors']
X = 2  # drawn at twice the size, then scaled down, for smooth edges
HEBREW_FONT = {'josefin-600': 'assistant-600', 'newsreader-500': 'frank-500', 'newsreader-700': 'frank-500', 'dmsans-italic': 'assistant-400', 'frank-500': 'frank-500'}
LATIN_FONT = {'frank-500': 'newsreader-500'}
fail = lambda m: sys.exit('make_post: ' + m)

# ---------------------------------------------------------------- the shows, as the site shows them
load = lambda n: json.loads((DATA / n).read_text('utf-8'))
events, short, fixes, about, heb = load('events.json'), load('short-titles.json'), load('fixes.json'), load('about.json'), load('he.json')
SHOWS = events['events']
for e in SHOWS:
    e.update(fixes.get(f"{e['date']}|{e['title']}", {}))
SHOWS.sort(key=lambda e: e['date'] + (e.get('time') or '99'))


def short_title(e):
    t = e['title']
    if t in short:
        return short[t]
    s = re.sub(r'^(Jazz Kissa( Hang w/)?|Jazz at [^:]+):?\s+(?=\S)', '', t, flags=re.I)
    s = re.sub(r'\s*\([^)]*\)?', '', s)
    s = re.split(r'\s[—–]\s|;|,\s*(?=guest|feat|free|w/|")|\s+"', s)[0]
    s = re.sub(r'\s+(album (launch|release)|acoustic|solo|live)$', '', s, flags=re.I).strip()
    return s or t


def venue_name(e):
    v = str(e.get('venue') or '')
    if re.search('aggregator', v, re.I):
        return ''
    v = re.sub(r'\s*\[verify\]', '', v, flags=re.I)
    v = re.sub(r'\s*—.*$', '', v)
    v = re.sub(r'\s*\(.*$', '', v)
    v = re.sub(r'^Tel Aviv (Museum|Music Center),\s*', '', v).split(',')[0].strip()
    v = {'Amama Jazz Room': 'Amama', 'HaOgen Jaffa Port': 'HaOgen', 'Hoodna Bar': 'Hoodna', 'HaYesod': 'HaYesod 4'}.get(v, v)
    return '' if re.match('venue TBC', v, re.I) else v


def is_festival(e):
    return bool(re.search(r'festival|jazz on the edge|red sea jazz', f"{e['title']} {e.get('musician') or ''}", re.I))


def place_key(e):
    if is_festival(e):
        return 'festival'
    return {'Jerusalem': 'jerusalem', 'Tel Aviv': 'tel-aviv'}.get(e.get('city'), 'rest')


def title_of(e, he):
    en = short_title(e)
    return (heb['names'].get(en) or e.get('titleHe') or en) if he else en


def where(e, he):
    v, city = venue_name(e), e.get('city') or ''
    vn = heb['venues'].get(v) or heb['cities'].get(v, v) if he else v
    cn = heb['cities'].get(city, city) if he else city
    if not v:
        return cn
    return vn if not city or city.lower() in v.lower() else f'{vn}, {cn}'


DAYS = {'en': ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], 'he': ['שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת', 'ראשון']}
MONTHS = {'en': 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(), 'he': 'ינואר פברואר מרץ אפריל מאי יוני יולי אוגוסט ספטמבר אוקטובר נובמבר דצמבר'.split()}


def day(d, he, name=True, month=True):
    x, k = dt.date.fromisoformat(d), 'he' if he else 'en'
    return ' '.join(([DAYS[k][x.weekday()]] if name else []) + [str(x.day)] + ([('ב' if he else '') + MONTHS[k][x.month - 1]] if month else []))


def when(e, he):
    return day(e['date'], he) + (f", {e['time']}" if e.get('time') else '')


# ---------------------------------------------------------------- lettering: one letter at a time, with the fonts' own kerning, so every machine draws the same
_fonts = {}


def font(name, size):
    k = (name, round(size * X))
    if k not in _fonts:
        _fonts[k] = ImageFont.truetype(str(HERE / 'fonts' / f'{name}.ttf'), k[1], layout_engine=ImageFont.Layout.BASIC)
    return _fonts[k]


_glyphs = {}


def has(name, ch):
    if name not in _glyphs:
        f = ImageFont.truetype(str(HERE / 'fonts' / f'{name}.ttf'), 40, layout_engine=ImageFont.Layout.BASIC)
        _glyphs[name] = (f, bytes(f.getmask('\uffff')), {})
    f, missing, seen = _glyphs[name]
    if ch not in seen:
        seen[ch] = ch in ' \u00a0' or bytes(f.getmask(ch)) != missing
    return seen[ch]


is_heb = lambda ch: '\u0590' <= ch <= '\u05ff'
rtl = lambda s: any(map(is_heb, s))


def visual(s):
    """Left-to-right order for a line with Hebrew in it: Hebrew runs reversed, Latin words and numbers kept."""
    if not rtl(s):
        return s
    kind = ['R' if is_heb(c) else 'L' if c.isalnum() or c in '@#' else 'N' for c in s]
    i = 0
    while i < len(s):
        if kind[i] == 'N':
            j = i
            while j < len(s) and kind[j] == 'N':
                j += 1
            k = 'L' if i and j < len(s) and kind[i - 1] == kind[j] == 'L' else 'R'
            kind[i:j] = [k] * (j - i)
            i = j
        else:
            i += 1
    runs = [[kind[0], s[0]]]
    for k, c in zip(kind[1:], s[1:]):
        if k == runs[-1][0]:
            runs[-1][1] += c
        else:
            runs.append([k, c])
    flip = str.maketrans('()[]<>', ')(][><')
    return ''.join(t if k == 'L' else t[::-1].translate(flip) for k, t in reversed(runs))


def glyphs(s, name, size, tracking):
    """[(letter, font, x)], width, in final pixels"""
    out, x, prev = [], 0.0, None
    for ch in visual(s):
        fn = HEBREW_FONT[name] if is_heb(ch) else LATIN_FONT.get(name, name)
        if not has(fn, ch):  # e.g. ł, ś: fall back to the plain letter
            ch = {'ł': 'l', 'Ł': 'L', '׳': "'", '״': '"'}.get(ch) or unicodedata.normalize('NFD', ch)[0]
            if not has(fn, ch):
                continue
        if prev and prev[1] == fn:
            x += KERN[fn].get(prev[0] + ch, 0) * size
        out.append((ch, fn, x))
        x += font(fn, size).getlength(ch) / X + (0 if is_heb(ch) else tracking * size)
        prev = (ch, fn)
    return out, x


width = lambda s, st, size=None: glyphs(s, st['font'], size or st['size'], st.get('tracking', 0))[1]


def wrap(s, st, size, w):
    if '\n' in s:
        return [l for part in s.split('\n') for l in wrap(part, st, size, w)]
    lines, cur = [], ''
    for word in s.split():
        t = f'{cur} {word}'.strip()
        if cur and width(t, st, size) > w:
            lines.append(cur)
            cur = word
        else:
            cur = t
    return lines + [cur]


def fit(s, st, w, h=None):
    """The largest listed size at which the text fits its width, its number of lines and its height."""
    for size in st['sizes']:
        lines = wrap(s, st, size, w)
        if len(lines) <= st['lines'] and all(width(l, st, size) <= w for l in lines) and (h is None or len(lines) * size * st['leading'] <= h):
            return size, lines
    size = st['sizes'][-1]
    lines = wrap(s, st, size, w)[:st['lines']]
    lines[-1] = cut(lines[-1] + ' …', st, size, w) if len(wrap(s, st, size, w)) > st['lines'] else cut(lines[-1], st, size, w)
    return size, lines


def cut(s, st, size, w):
    if width(s, st, size) <= w:
        return s
    s = s.rstrip(' …')
    while s and width(s + '…', st, size) > w:
        s = s[:-1].rstrip(' ,&')
    return s + '…'


def shrink(s, st, w):
    size = st['size']
    while size > st.get('min', size) and width(s, st, size) > w:
        size -= 1
    return size, cut(s, st, size, w)


class Post:
    def __init__(self, size, bg, ink, he):
        z = S['sizes'][size]
        self.size, self.w, self.h, self.mx, self.my, self.he = size, z['w'], z['h'], z['mx'], z['my'], he
        self.cw, self.ink, self.bg = self.w - 2 * self.mx, ink, bg
        self.im = Image.new('RGB', (self.w * X, self.h * X), C[bg])
        self.d = ImageDraw.Draw(self.im)

    def text(self, s, st, y, size=None, color=None, left=None, right=None, end=False):
        """One line. y = baseline. Starts at the left margin, or the right one in Hebrew; end=True puts it at the other side."""
        size = size or st['size']
        left, right = self.mx if left is None else left, self.w - self.mx if right is None else right
        gs, w = glyphs(s, st['font'], size, st.get('tracking', 0))
        x0 = right - w if self.he != end else left
        for ch, fn, x in gs:
            self.d.text(((x0 + x) * X, y * X), ch, font=font(fn, size), fill=C[color or self.ink], anchor='ls')
        return w

    def block(self, s, st, bottom, w=None, h=None, color=None):
        """Lines that end with their last baseline at `bottom`. Returns the first baseline and the size."""
        size, lines = fit(s, st, w or self.cw, h)
        step = size * st['leading']
        for i, l in enumerate(lines):
            self.text(l, st, bottom - (len(lines) - 1 - i) * step, size, color)
        return bottom - (len(lines) - 1) * step, size

    def rect(self, x, y, w, h, color, radius=0):
        self.d.rounded_rectangle([x * X, y * X, (x + w) * X - 1, (y + h) * X - 1], radius * X, fill=C[color])

    def picture(self, pic, top, bottom):
        """The whole picture, never cropped, as large as the space allows, centered across, at the top of its space."""
        k = min(self.cw / pic.width, (bottom - top) / pic.height, S['image']['max_upscale'])
        w, h = round(pic.width * k), round(pic.height * k)
        self.im.paste(pic.resize((w * X, h * X), Image.LANCZOS), (round((self.w - w) / 2) * X, round(top) * X))
        return top + h

    def wordmark(self, y=None, color=None):
        st, y = S['wordmark'], y or self.h - self.my
        parts = [('jazz', self.ink), ('in', color or self.ink), ('israel', self.ink), ('.', color or self.ink)]
        w = width('jazzinisrael.', st)
        x = self.mx if self.he else self.w - self.mx - w
        gs, _ = glyphs('jazzinisrael.', st['font'], st['size'], st['tracking'])
        inks = [c for t, c in parts for _ in t]
        for (ch, fn, gx), c in zip(gs, inks):
            self.d.text(((x + gx) * X, y * X), ch, font=font(fn, st['size']), fill=C[c], anchor='ls')
        return w

    def save(self, path):
        path.parent.mkdir(parents=True, exist_ok=True)
        self.im.resize((self.w, self.h), Image.LANCZOS).save(path, optimize=True)
        print(path)


CAP = {'josefin-600': .70, 'newsreader-500': .66, 'frank-500': .60}  # height of a capital letter, as a share of the size
cap = lambda st, size: CAP[st['font']] * size


# ---------------------------------------------------------------- the templates
def artist(p, e, pic, he):
    st, v = S['artist'], S['venue_line']
    base = p.h - p.my
    mark = p.wordmark()
    size, line = shrink(where(e, he), v, p.cw - mark - 40)
    p.text(line, v, base, size)
    tb = base - size - st['gap_title_venue']
    if pic:
        first, ts = p.block(title_of(e, he), st['title_with_image'], tb)
        dy = first - cap(st['title_with_image'], ts) - st['gap_date_title']
        p.text(when(e, he), st['date'], dy)
        p.picture(pic, p.my, dy - cap(st['date'], st['date']['size']) - S['image']['gap_below'])
    else:
        dy = p.my + cap(st['date'], st['date']['size'])
        p.text(when(e, he), st['date'], dy)
        p.block(title_of(e, he), st['title_alone'], tb, h=tb - dy - 60)


def sacred(p, e, pic, he):
    st, sh, v = S['sacred'], S['artist'], S['venue_line']
    p.rect(0, 0, p.w, st['band'], S['ground'][place_key(e)]['bg'])
    hebrew, english, base = title_of(e, True), title_of(e, False), p.h - p.my
    mark = p.wordmark(color='accent')
    size, line = shrink(where(e, he), v, p.cw - mark - 40)
    p.text(line, v, base, size)
    dy = base - size - 26
    p.text(when(e, he), sh['date'], dy, color='accent')
    y = dy - cap(sh['date'], sh['date']['size']) - 44
    if rtl(hebrew):
        side, p.he = p.he, False
        first, es = p.block(english, st['english'], y)
        y = first - cap(st['english'], es) - (40 if pic else 0)
        p.he = True
        top = st['band'] + p.my
        if pic:
            first, hs = p.block(hebrew, st['hebrew_with_image'], y)
            y = first - cap(st['hebrew_with_image'], hs)
        else:
            hs, lines = fit(hebrew, st['hebrew'], p.cw, y - top - 60)
            p.block(hebrew, st['hebrew'], top + cap(st['hebrew'], hs) + (len(lines) - 1) * hs * st['hebrew']['leading'], h=y - top - 60)
        p.he = side
    else:  # no Hebrew name on file: never invent one
        first, es = p.block(english, dict(st['english'], sizes=st['hebrew']['sizes'], lines=3, leading=.98), y)
        y = first - cap(st['english'], es)
    if pic:
        p.picture(pic, st['band'] + p.my, y - S['image']['gap_below'])


def venue(p, name, shows, pic, he):
    st, v = S['venue'], S['venue_line']
    city = shows[0].get('city') or ''
    base, r = p.h - p.my, st['row']
    mark = p.wordmark()
    size, line = shrink(heb['cities'].get(city, city) if he else city, v, p.cw - mark - 40)
    p.text(line, v, base, size)
    y = base - size - 34
    for e in reversed(shows[:st['rows'] if not pic else 0]):
        top = y - r['height']
        p.rect(p.mx, top, p.cw, r['rule'], p.ink)
        by = top + (r['height'] + r['rule']) / 2 + cap(r, r['size']) / 2
        p.text(day(e['date'], he, month=False), r, by)
        size, t = shrink(title_of(e, he), r, p.cw - r['date_width'])
        p.text(t, r, by, size, left=p.mx + (0 if he else r['date_width']), right=p.w - p.mx - (r['date_width'] if he else 0))
        y = top
    label = heb['venues'].get(name, name) if he else name
    if pic:
        first, ns = p.block(label, dict(st['name'], sizes=[112, 96, 80, 68]), y)
        p.picture(pic, p.my, first - cap(st['name'], ns) - S['image']['gap_below'])
    else:
        ns, lines = fit(label, st['name'], p.cw, y - p.my - 40)
        p.block(label, st['name'], p.my + cap(st['name'], ns) + (len(lines) - 1) * ns * st['name']['leading'], h=y - p.my - 40)


def card(p, e, y, he, with_day):
    st, h = S['list'], S['list']['card']['height'][p.size]
    c, g = st['card'], S['ground'][place_key(e)]
    p.rect(p.mx, y, p.cw, h, g['bg'], c['radius'])
    a, b = p.mx + c['pad'], p.w - p.mx - c['pad']
    tl, tr = (a, b - c['time_width']) if he else (a + c['time_width'], b)
    mid, time = y + h / 2, e.get('time') or ('יפורסם' if he else 'TBC')
    ts, title = shrink(title_of(e, he), st['title'], tr - tl)
    ps, place = shrink(where(e, he), st['place'], tr - tl)
    p.text(title, st['title'], mid - 4, ts, g['ink'], tl, tr)
    p.text(place, st['place'], mid + 38, ps, g['ink'], tl, tr)
    if with_day:
        p.text(day(e['date'], he, month=False), st['day'], mid - 8, None, g['ink'], a, b)
        p.text(time, st['time'], mid + 38, 40 if e.get('time') else 32, g['ink'], a, b)
    else:
        p.text(time, st['time'], mid + cap(st['time'], 42) / 2, 42 if e.get('time') else 32, g['ink'], a, b)


def pick(shows, n):
    """Without --ids: shows with a time only, one per venue and per act, taking the days in turn and, inside a day, Jerusalem, Tel Aviv, elsewhere in turn."""
    days = {}
    for e in shows:
        if e.get('time'):
            days.setdefault(e['date'], {0: [], 1: [], 2: []})[{'Jerusalem': 0, 'Tel Aviv': 1}.get(e.get('city'), 2)].append(e)
    order, seen, out = sorted(days), set(), []
    turn = {d: i for i, d in enumerate(order)}  # each day starts with a different place, so all three show up
    while len(out) < n and any(g for d in order for g in days[d].values()):
        for d in order:
            for _ in range(3):
                g, found = days[d][turn[d] % 3], None
                turn[d] += 1
                while g and not found:
                    e = g.pop(0)
                    found = e if not seen & {venue_name(e), short_title(e)} else None
                if found:
                    seen |= {venue_name(found), short_title(found)}
                    out.append(found)
                    break
    return sorted(out[:n], key=lambda e: e['date'] + e['time'])


def listing(p, head, sub, shows, total, he, with_day):
    st = S['list']
    size, lines = fit(head, st['headline'], p.cw)
    y = p.my + cap(st['headline'], size)
    p.text(lines[0], st['headline'], y, size)
    y += 76
    p.text(sub, st['date'], y, color='soft')
    n, c = len(shows), st['card']
    h = c['height'][p.size]
    y = p.h - p.my - 78 - n * h - (n - 1) * c['gap']
    for e in shows:
        card(p, e, y, he, with_day)
        y += h + c['gap']
    p.wordmark()
    more = total - n
    if more > 0:
        p.text(f'ועוד {more} באתר' if he else f'+ {more} more on the site', S['venue_line'], p.h - p.my, 34)


def listen(p, e, pic, he):
    st = S['listen']
    size, lines = fit('להאזין לפני' if he else 'Listen first', st['headline'], p.cw)
    y = p.my + cap(st['headline'], size)
    p.text(lines[0], st['headline'], y, size)
    h = S['list']['card']['height'][p.size]
    top = p.h - p.my - 78 - h
    card(p, e, top, he, True)
    p.wordmark()
    p.text('בספוטיפיי' if he else 'On Spotify', S['venue_line'], p.h - p.my, 34)
    if pic:
        p.picture(pic, y + 56, top - 48)
    else:
        name = re.sub(r'\s*(\(.*|\[.*|feat\..*)$', '', str(e.get('musician') or short_title(e))).strip()
        p.block(heb['names'].get(name, title_of(e, True)) if he else name, st['name_alone'], top - 64, h=top - 64 - y - 70)


def tag(p, he):
    st = S['tag']
    f = st['at']
    gs, w = glyphs('@', f['font'], f['size'], 0)
    box = font(f['font'], f['size']).getbbox('@', anchor='ls')
    x = p.w - p.mx - box[2] / X if he else p.mx - box[0] / X
    p.d.text((x * X, (p.my * X - box[1])), '@', font=font(f['font'], f['size']), fill=C['accent'], anchor='ls')
    base = p.h - p.my
    p.text('@jazzinisrael', st['handle'], base, color='accent')
    p.block('מנגנים?\nתייגו אותנו.' if he else 'Playing live?\nTag us.', st['line'], base - 48 - 62)


# ---------------------------------------------------------------- command line
def picture(src):
    if not src:
        return None
    try:
        raw = urllib.request.urlopen(urllib.request.Request(src, headers={'User-Agent': 'Mozilla/5.0'}), timeout=20).read() if re.match('https?:', src) else Path(src).read_bytes()
        im = Image.open(io.BytesIO(raw))
        im = im.convert('RGBA') if im.mode in ('P', 'LA', 'RGBA') else im.convert('RGB')
    except Exception as x:
        print(f'picture not used ({x}); drawing the version without one', file=sys.stderr)
        return None
    if im.width < S['image']['min_width']:
        print(f"picture not used (only {im.width}px wide, needs {S['image']['min_width']}); drawing the version without one", file=sys.stderr)
        return None
    if im.mode == 'RGBA':
        flat = Image.new('RGB', im.size, C['paper'])
        flat.paste(im, mask=im.getchannel('A'))
        im = flat
    return im


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('template', choices=['artist', 'venue', 'tonight', 'weekend', 'sacred', 'listen', 'tag'])
    for o in ('--id', '--ids', '--venue', '--date', '--image'):
        a.add_argument(o)
    a.add_argument('--no-image', action='store_true', help='ignore the picture in events.json')
    a.add_argument('--size', choices=['4x5', '1x1', 'both'], default='4x5')
    a.add_argument('--lang', choices=['en', 'he'], default='en')
    a.add_argument('--out', default=str(HERE / 'out'))
    o = a.parse_args()
    he, t = o.lang == 'he', o.template
    today = o.date or dt.datetime.now(ZoneInfo('Asia/Jerusalem')).date().isoformat()
    byid = {e['id']: e for e in SHOWS}
    e = shows = pic = None
    name = t
    if t in ('artist', 'sacred', 'listen'):
        e = byid.get(o.id) or fail(f'--id: no show with id {o.id!r} in events.json')
        name += '-' + e['date'] + '-' + (re.sub(r'[^a-z0-9]+', '-', short_title(e).lower()).strip('-') or e['id'])[:40]
        if t == 'sacred' and e['category'] != 'sacred':
            fail('this show is not marked sacred in events.json; use the artist template')
        if t == 'listen' and not any(m.get('spotify') for m in events['musicians'] if m['name'] == e.get('musician')):
            fail('no checked Spotify link for this act in events.json')
        src = o.image or ('' if o.no_image or e['title'] in about.get('noPoster', []) else e.get('image'))
        pic = picture(src)
    elif t == 'venue':
        shows = [x for x in SHOWS if x['date'] >= today and venue_name(x) == o.venue] or fail(f'no coming shows at {o.venue!r}; use the short name the site shows')
        name += '-' + re.sub(r'[^a-z0-9]+', '-', o.venue.lower()).strip('-')
        pic = picture(o.image)
    elif t in ('tonight', 'weekend'):
        x = dt.date.fromisoformat(today)
        if t == 'weekend':  # Thursday to Saturday, as on the site; once it has started, what is left of it
            dow = x.isoweekday() % 7
            first, last = x if dow >= 4 else x + dt.timedelta(4 - dow), x + dt.timedelta(6 - dow)
        else:
            first = last = x
        pool = [s for s in SHOWS if first.isoformat() <= s['date'] <= last.isoformat()] or fail('no shows on these dates')
        name += '-' + first.isoformat()
    for size in ['4x5', '1x1'] if o.size == 'both' else [o.size]:
        if t in ('artist', 'venue'):
            g = S['ground'][place_key(e or shows[0]) if t == 'artist' else {'Jerusalem': 'jerusalem', 'Tel Aviv': 'tel-aviv'}.get(shows[0].get('city'), 'rest')]
        else:
            g = {'bg': 'navy', 'ink': 'paper'} if t in ('sacred', 'tag') else {'bg': 'paper', 'ink': 'navy'}
        p = Post(size, g['bg'], g['ink'], he)
        if t == 'artist':
            artist(p, e, pic, he)
        elif t == 'sacred':
            sacred(p, e, pic, he)
        elif t == 'listen':
            listen(p, e, pic, he)
        elif t == 'venue':
            venue(p, o.venue, shows, pic, he)
        elif t == 'tag':
            tag(p, he)
        else:
            n = S['list']['rows'][size]
            chosen = [byid.get(i) or fail(f'--ids: no show with id {i!r}') for i in o.ids.split(',')][:n] if o.ids else pick(pool, n)
            sub = day(first.isoformat(), he) if first == last else (f'{day(first.isoformat(), he)} עד {day(last.isoformat(), he)}' if he else f'{day(first.isoformat(), he)} to {day(last.isoformat(), he)}')
            head = ('הערב' if he else 'Tonight') if t == 'tonight' else ('סוף השבוע' if he else 'This weekend')
            listing(p, head, sub, chosen, len(pool), he, t == 'weekend')
        p.save(Path(o.out) / f"{name}-{size}{'-he' if he else ''}.png")


if __name__ == '__main__':
    main()
