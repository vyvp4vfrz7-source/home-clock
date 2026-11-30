import re, sys, urllib.request
UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15", "Accept-Language": "en-GB,en;q=0.8"}
URLS = sys.argv[1:] or open('tools/probe_urls.txt').read().split()
for u in URLS:
    try:
        r = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=25)
        b = r.read().decode('utf-8', 'replace'); code = r.status; fin = r.geturl()
    except Exception as e:
        print('##', u, 'ERR', str(e)[:120]); continue
    og = re.findall(r'<meta[^>]+(?:property|name)="og:image"[^>]+content="([^"]+)"', b) or re.findall(r'content="([^"]+)"[^>]+property="og:image"', b)
    t = re.findall(r'<title[^>]*>(.*?)</title>', b, re.S)
    print('##', u, code, len(b), fin if fin != u else '', '| title:', (t[0].strip()[:80] if t else ''), '| og:', og[:1])
    items = re.findall(r'<item>.*?<title>(.*?)</title>', b, re.S)[:3] or re.findall(r'<entry>.*?<title[^>]*>(.*?)</title>', b, re.S)[:3]
    if items: print('   feed:', [i.strip()[:70] for i in items])
    for pat in ['UK_[A-Z]+', r'/issue/[^"\']+', r'(?:jpg|png|webp)[^"\']{0,0}', r'rss|feed']:
        pass
    imgs = re.findall(r'(?:src|data-src|href)="([^"]+(?:cover|front|Front|issue|Issue|UK_)[^"]*)"', b)[:6]
    if imgs: print('   imgs:', imgs)
    links = sorted(set(re.findall(r'href="([^"]*(?:rss|feed|/issue|/magazine|weeklyedition|printedition)[^"]*)"', b)))[:10]
    if links: print('   links:', links)
