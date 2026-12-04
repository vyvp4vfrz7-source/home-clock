#!/usr/bin/env python3
"""Newest real photo of each planet from NASA's image library (images-api.nasa.gov),
plus today's whole-Earth photo from DSCOVR/EPIC. Writes planets.json.
Keeps the old entry for a planet when NASA has nothing new or does not answer."""
import json, re, sys, urllib.request, urllib.parse, datetime

OUT = sys.argv[1] if len(sys.argv) > 1 else 'planets.json'
UA = {'User-Agent': 'home-clock/1.0'}
PLANETS = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune']
# words that mean "not a real photo of the planet"
BAD = re.compile(r'artist|illustrat|concept|animation|graphic|render|model|chart|diagram|poster|logo|infographic|'
                 r'team|meeting|student|launch|rocket|engineer|technician|cleanroom|clean room|award|lecture|'
                 r'simulat|map of|mosaic of the|lander|rover|helicopter|selfie|parachute|heat shield|crater|dune|rock|'
                 r'sample|soil|instrument|spacecraft|mockup|test|exhibit|museum|event|visitor', re.I)
GOOD = re.compile(r'juno|junocam|webb|jwst|hubble|cassini|voyager|messenger|bepicolombo|parker|akatsuki|'
                  r'mars express|hope|maven|reconnaissance|europa clipper|psyche|new horizons', re.I)


def get(url, timeout=30):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode('utf-8'))


def clean(t):
    t = re.sub(r'<[^>]+>', ' ', t or '')
    return re.sub(r'\s+', ' ', t).strip()


def pick(planet):
    best = None
    for q in (planet, planet + ' planet'):
        url = 'https://images-api.nasa.gov/search?' + urllib.parse.urlencode(
            {'q': q, 'media_type': 'image', 'year_start': str(datetime.date.today().year - 6)})
        for it in get(url).get('collection', {}).get('items', []):
            d = (it.get('data') or [{}])[0]
            title, desc = clean(d.get('title')), clean(d.get('description'))
            text = title + ' ' + ' '.join(d.get('keywords') or [])
            if planet.lower() not in title.lower() or BAD.search(title) or BAD.search(' '.join(d.get('keywords') or [])):
                continue
            if planet != 'Mars' and re.search(r'moon|satellite', title, re.I) and planet.lower() not in title.lower()[:30]:
                continue
            score = (d.get('date_created') or '')[:10]
            if not GOOD.search(text + ' ' + desc[:400]):
                score = '0' + score                     # mission-less pictures only when nothing else
            if best is None or score > best[0]:
                best = (score, d, it)
    if not best:
        return None
    d, it = best[1], best[2]
    nid = d.get('nasa_id')
    img = ''
    try:
        files = [f.get('href', '') for f in get('https://images-api.nasa.gov/asset/' + urllib.parse.quote(nid))['collection']['items']]
        for size in ('~medium.jpg', '~large.jpg', '~small.jpg', '~orig.jpg'):
            hit = [f for f in files if f.lower().endswith(size)]
            if hit:
                img = hit[0]; break
    except Exception as e:
        print('asset', nid, e)
    if not img:
        img = ((it.get('links') or [{}])[0]).get('href', '')
    desc = clean(d.get('description'))
    return {'img': img.replace('http://', 'https://'), 'title': clean(d.get('title'))[:120],
            'date': (d.get('date_created') or '')[:10], 'by': clean(d.get('secondary_creator') or d.get('center') or 'NASA')[:60],
            'text': desc[:320], 'id': nid}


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
out = {'updated': datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%MZ'), 'planets': dict(old.get('planets') or {})}
for p in PLANETS:
    try:
        r = pick(p)
        if r:
            out['planets'][p] = r
        print(p, '->', r and (r['date'], r['title'], r['img']))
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
