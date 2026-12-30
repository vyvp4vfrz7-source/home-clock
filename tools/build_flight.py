"""Find the aircraft (ICAO hex) flying each flight in flight.html's PLAN, so the page can lock the live map onto it.
Writes flight.json: {"planes": {"AFR185": {"hex": "39bd24", "first": "2026-12-30T15:10Z", "from": "HKG", "to": "CDG"}}}.
Also keeps where each plane was last seen ("last"), so the page can estimate the position over places with no receivers."""
import json, re, sys, time, urllib.request, datetime as dt

OUT = sys.argv[1] if len(sys.argv) > 1 else 'flight.json'
UA = {'User-Agent': 'home-clock-flight/1.0'}

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20) as r:
        return json.load(r)

html = open('flight.html', encoding='utf-8').read()
plan = re.search(r'var PLAN = \[(.*?)\];', html, re.S).group(1)
now = dt.datetime.now(dt.timezone.utc)
flights = []
for f, a, b in re.findall(r"f:\s*'([^']+)',\s*from:\s*'([^']+)',\s*until:\s*'([^']+)'", plan):
    t0 = dt.datetime.fromisoformat(a.replace('Z', '+00:00')) - dt.timedelta(hours=2)
    t1 = dt.datetime.fromisoformat(b.replace('Z', '+00:00'))
    if t0 <= now < t1:
        flights += [x.strip().upper() for x in re.split(r'[+,&/]', f) if x.strip()]

try:
    old = json.load(open(OUT))
except Exception:
    old = {}
planes = {}
for k, v in (old.get('planes') or {}).items():   # keep planes seen in the last day
    try:
        if now - dt.datetime.fromisoformat(v['first'].replace('Z', '+00:00')) < dt.timedelta(hours=30):
            planes[k] = v
    except Exception:
        pass

for f in flights:
    try:
        fr = get('https://api.adsbdb.com/v0/callsign/' + f)['response']['flightroute']
        cs = fr.get('callsign_icao') or f
    except Exception:
        fr, cs = None, f
    try:
        ac = [a for a in get('https://api.adsb.lol/v2/callsign/' + cs).get('ac', []) if a.get('lat') is not None]
    except Exception as e:
        print(cs, 'lookup failed', e); continue
    ac = [a for a in ac if a.get('alt_baro') != 'ground'] or ac
    if not ac:
        print(cs, 'not seen'); continue
    hx = ac[0]['hex'].lower().lstrip('~')
    if planes.get(cs, {}).get('hex') != hx:
        planes[cs] = {'hex': hx, 'first': now.strftime('%Y-%m-%dT%H:%MZ')}
        if fr and fr.get('origin'):
            planes[cs].update({'from': fr['origin']['iata_code'], 'to': fr['destination']['iata_code']})
    a = ac[0]   # last place seen, so the page can estimate where the plane is when it flies out of receiver range
    planes[cs]['last'] = {'lat': round(a['lat'], 3), 'lon': round(a['lon'], 3), 't': int(time.time() - (a.get('seen_pos') or 0)),
                          'gs': round(a.get('gs') or 0), 'alt': a.get('alt_baro') if a.get('alt_baro') != 'ground' else 0}
    tr = planes[cs].setdefault('track', [])   # the real path seen so far (drawn as a solid line)
    pt = [round(a['lat'], 3), round(a['lon'], 3)]
    if not tr or tr[-1] != pt:
        tr.append(pt)
    del tr[:-600]
    print(cs, hx)
    time.sleep(1)

new = {'planes': planes}
if new != {'planes': old.get('planes') or {}}:
    json.dump(new, open(OUT, 'w'), indent=1)
    print('written')
