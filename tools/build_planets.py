#!/usr/bin/env python3
"""Best / newest real photo of each planet from NASA's image library (images-api.nasa.gov),
plus today's whole-Earth photo from DSCOVR/EPIC. Writes planets.json.
Keeps the old entry for a planet when NASA has nothing new or does not answer."""
import json, re, sys, urllib.request, urllib.parse, datetime

OUT = sys.argv[1] if len(sys.argv) > 1 else 'planets.json'
UA = {'User-Agent': 'home-clock/1.0'}
# Best real full-planet photo NASA has of each one: nasa_id, when it was taken, camera.
# Most planets have no camera near them now, so these are the newest good whole-planet views;
# Jupiter swaps to Juno's newest picture whenever NASA posts one, Earth is today's DSCOVR photo.
PICKS = {
    'Mercury': ('GSFC_20171208_Archive_e001922', '2011-03-29', 'MESSENGER'),
    'Venus':   ('PIA23791', '1974-02-05', 'Mariner 10', '100% 50%'),   # two views side by side: show the right one
    'Mars':    ('GSFC_20171208_Archive_e000334', '2016-05-12', 'Hubble'),
    'Mars2':   ('PIA04591', '2003-08-26', 'Hubble'),
    'Jupiter': ('PIA25726', '2023-05-16', 'Juno'),
    'Saturn':  ('PIA11141', '2008-07-01', 'Cassini'),
    'Uranus':  ('PIA18182', '1986-01-14', 'Voyager 2'),
    'Neptune': ('PIA01492', '1989-08-20', 'Voyager 2'),
}
BAD = re.compile(r'artist|illustrat|concept|animation|graphic|render|model|chart|diagram|map|team|launch|io\b|europa|ganymede|callisto|moon', re.I)


def get(url, timeout=30):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode('utf-8'))


def clean(t):
    t = re.sub(r'<[^>]+>', ' ', t or '')
    return re.sub(r'\s+', ' ', t).strip()


def meta(nid):
    return get('https://images-api.nasa.gov/search?nasa_id=' + urllib.parse.quote(nid))['collection']['items'][0]['data'][0]


def image(nid):
    files = [f.get('href', '') for f in get('https://images-api.nasa.gov/asset/' + urllib.parse.quote(nid))['collection']['items']]
    for size in ('~medium.jpg', '~large.jpg', '~small.jpg', '~orig.jpg'):
        for f in files:
            if f.lower().endswith(size):
                return f.replace('http://', 'https://')
    return ''


def entry(nid, date, by):
    d = meta(nid)
    img = image(nid)
    with urllib.request.urlopen(urllib.request.Request(img, headers=UA, method='HEAD'), timeout=30) as r:
        print('  check', r.status, r.headers.get('Content-Type'), r.headers.get('Content-Length'))
    return {'img': img, 'title': clean(d.get('title'))[:120], 'date': date, 'by': by,
            'text': clean(d.get('description'))[:320], 'id': nid}


def newest_juno():
    url = 'https://images-api.nasa.gov/search?' + urllib.parse.urlencode({'q': 'Jupiter Juno', 'media_type': 'image'})
    best = None
    for it in get(url)['collection']['items']:
        d = it['data'][0]
        t = clean(d.get('title'))
        if 'jupiter' in t.lower() and not BAD.search(t) and (best is None or d.get('date_created', '') > best.get('date_created', '')):
            best = d
    return best


def earth():
    lst = get('https://epic.gsfc.nasa.gov/api/natural')
    if not lst:
        return None
    e = lst[-1]
    day = e['date'][:10].replace('-', '/')
    return {'img': 'https://epic.gsfc.nasa.gov/archive/natural/%s/jpg/%s.jpg' % (day, e['image']),
            'title': 'Earth from DSCOVR, 1.5 million km away', 'date': e['date'][:16], 'by': 'NASA EPIC / DSCOVR',
            'text': 'Whole sunlit Earth, taken every day from a million miles away.', 'id': e['image']}


try:
    old = json.load(open(OUT))
except Exception:
    old = {}
out = {'updated': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), 'planets': dict(old.get('planets') or {})}
for p, pick in PICKS.items():
    nid, date, by = pick[:3]
    try:
        if p == 'Jupiter':
            j = newest_juno()
            if j and j.get('date_created', '')[:10] > date:
                nid, date = j['nasa_id'], j['date_created'][:10]
        out['planets'][p] = entry(nid, date, by)
        if len(pick) > 3:
            out['planets'][p]['pos'] = pick[3]
        print(p, '->', date, out['planets'][p]['title'], out['planets'][p]['img'])
    except Exception as e:
        print(p, 'failed', e)
try:
    r = earth()
    if r:
        out['planets']['Earth'] = r
    print('Earth ->', r and (r['date'], r['img']))
except Exception as e:
    print('Earth failed', e)
json.dump(out, open(OUT, 'w'), ensure_ascii=False, indent=1)
