"""Save the latest issue covers and headlines of a few magazines to mags.json.

Run by .github/workflows/mags.yml every 3 hours (the iPad can't reach some of
these sites itself). To add or remove a magazine, edit MAGS below:
  key    short id (letters only)          name / zh   shown on the page
  feed   RSS feed for the headlines        site        opened by "more"
  cover  how to find the cover picture:
           {"issue": page, "find": regex}  -> open page, find the latest issue link, use its og:image
           {"sat": url with {d}}           -> weekly cover dated on a Saturday (YYYYMMDD)
           {"og": url}                     -> og:image of that page
           {"natgeo": magazine page}       -> newest /magazine/issue/<month>-<year> page: cover + that issue's stories
           left out                        -> the first story's picture, with the name drawn on it
"""
import datetime, html, json, re, sys, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

MAGS = [
    {"key": "soho", "name": "Sportsoho", "zh": "運動版圖", "where": "HK", "color": "#ff8a3d",
     "site": "https://mag.sportsoho.com/", "feed": "https://mag.sportsoho.com/rss.xml", "coverword": "Cover Story"},
    {"key": "mpwb", "name": "MPW Culture · B-side", "zh": "明周文化", "where": "HK", "color": "#c9a46a",
     "site": "https://www.mpweekly.com/culture", "feed": "https://www.mpweekly.com/culture/feed"},
    {"key": "eco", "name": "The Economist", "zh": "經濟學人", "where": "UK", "color": "#e3120b",
     "site": "https://www.economist.com/weeklyedition", "feed": "https://www.economist.com/leaders/rss.xml",
     "cover": {"sat": "https://www.economist.com/content-assets/images/{d}_DE_UK.jpg"}},
    {"key": "sciam", "name": "Scientific American", "zh": "科學人", "where": "US", "color": "#4fa3e0",
     "site": "https://www.scientificamerican.com/", "feed": "https://www.scientificamerican.com/platform/syndication/rss/",
     "cover": {"issue": "https://www.scientificamerican.com/", "find": r'/issue/sa/\d{4}/\d\d-\d\d/'}},
    {"key": "natgeo", "name": "National Geographic", "zh": "國家地理", "where": "US", "color": "#ffd200",
     "site": "https://www.nationalgeographic.com/magazine",
     "feed": "https://news.google.com/rss/search?q=site:nationalgeographic.com+when:7d&hl=en-GB&gl=GB&ceid=GB:en",
     "cover": {"natgeo": "https://www.nationalgeographic.com/magazine"}},
    {"key": "disc", "name": "Discover", "zh": "發現", "where": "US", "color": "#f2c230",
     "site": "https://www.discovermagazine.com/", "feed": "https://www.discovermagazine.com/rss/all"},
]
PER = 8  # headlines kept per magazine
UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15",
      "Accept-Language": "en-GB,en;q=0.8,zh-HK;q=0.6"}


def get(url, raw=False):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        b = r.read()
    return b if raw else b.decode("utf-8", "replace")


def ok(url):
    try:
        req = urllib.request.Request(url, headers=UA, method="HEAD")
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status == 200 and r.headers.get("Content-Type", "").startswith("image")
    except Exception:
        return False


def og(page):
    m = re.search(r'<meta[^>]+property="og:image"[^>]+content="([^"]+)"', page) or \
        re.search(r'<meta[^>]+content="([^"]+)"[^>]+property="og:image"', page)
    return html.unescape(m.group(1)).split("?w=")[0] if m else ""


def clean(s):
    s = html.unescape(html.unescape(re.sub(r"<[^>]+>", " ", s or "")))
    s = re.sub(r"The post .* appeared first on .*$", "", s)  # WordPress footer
    return re.sub(r"\s+", " ", s).replace("[…]", "…").strip()


def items(feed):
    x = re.sub(r"&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)", "&amp;", get(feed))
    root = ET.fromstring(x.encode("utf-8"))
    out = []
    for it in root.iter("item"):
        d = {c.tag.split("}")[-1]: c for c in it}
        body = "".join((d[k].text or "") for k in ("encoded", "description") if k in d)
        img = ""
        for c in it:
            if c.tag.split("}")[-1] in ("enclosure", "content", "thumbnail") and c.get("url"):
                img = c.get("url"); break
        if not img:
            m = re.search(r'<img[^>]+src="([^"]+)"', body)
            img = html.unescape(m.group(1)) if m else ""
        out.append({"t": clean(d["title"].text if "title" in d else ""),
                    "u": (d["link"].text or "").strip() if "link" in d else "",
                    "d": clean(d["description"].text if "description" in d else "")[:220],
                    "img": img})
    if "news.google." in feed:   # Google News adds " - Source" to each title
        for i in out:
            i["t"] = re.sub(r"\s+-\s+[^-]+$", "", i["t"]); i["d"] = ""
    return [i for i in out if i["t"]]


MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"]


def natgeo(page):
    """National Geographic: the newest issue page gives the cover (og:image) and that issue's stories."""
    links = set(re.findall(r'/magazine/issue/(' + "|".join(MONTHS) + r')-(\d{4})', get(page)))
    mon, yr = max(links, key=lambda x: (int(x[1]), MONTHS.index(x[0])))
    url = "https://www.nationalgeographic.com/magazine/issue/%s-%s" % (mon, yr)
    p = get(url)
    st, seen = [], set()
    for m in re.finditer(r'data-track-story_title="([^"]+)"[^>]*>\s*<a[^>]+href="([^"]+)"', p):
        t = clean(m.group(1))
        if t not in seen and "/article/" in m.group(2) and "masthead" not in m.group(2):
            seen.add(t); st.append({"t": t, "u": m.group(2), "d": "", "img": ""})
    return og(p), "%s-%02d" % (yr, MONTHS.index(mon) + 1), st


def cover(m, stories):
    c = m.get("cover") or {}
    try:
        if "sat" in c:
            today = datetime.date.today()
            sat = today + datetime.timedelta(days=(5 - today.weekday()) % 7)  # this coming Saturday
            for k in range(4):
                d = sat - datetime.timedelta(days=7 * k)
                u = c["sat"].format(d=d.strftime("%Y%m%d"))
                if ok(u):
                    return u, d.isoformat()
        if "issue" in c:
            p = get(c["issue"])
            f = re.search(c["find"], p)
            if f:
                u = urllib.parse.urljoin(c["issue"], f.group(0))
                return og(get(u)), f.group(0)
        if "og" in c:
            return og(get(c["og"])), ""
    except Exception as e:
        print(m["key"], "cover failed:", e, file=sys.stderr)
    word = m.get("coverword")
    pick = next((s for s in stories if word and word.lower() in s["t"].lower() and s["img"]), None) or \
        next((s for s in stories if s["img"]), None)
    return (pick["img"], "story") if pick else ("", "")


def main(path):
    try:
        old = {x["key"]: x for x in json.load(open(path, encoding="utf-8")).get("mags", [])}
    except Exception:
        old = {}
    mags = []
    for m in MAGS:
        try:
            st = items(m["feed"])[:PER]
        except Exception as e:
            print(m["key"], "feed failed:", e, file=sys.stderr); st = []
        if not st and m["key"] in old:  # keep yesterday's rather than show nothing
            mags.append(old[m["key"]]); continue
        if "natgeo" in (m.get("cover") or {}):
            try:   # this issue's own stories first, then the latest from the website
                img, issue, own = natgeo(m["cover"]["natgeo"])
                st = (own + [s for s in st if s["t"] not in {o["t"] for o in own}])[:PER]
            except Exception as e:
                print(m["key"], "issue page failed:", e, file=sys.stderr); img, issue = cover(m, st)
        else:
            img, issue = cover(m, st)
        if not img and m["key"] in old:
            img, issue = old[m["key"]].get("cover", ""), old[m["key"]].get("issue", "")
        e = {k: m[k] for k in ("key", "name", "zh", "where", "color", "site")}
        e.update({"cover": img, "issue": issue, "drawn": issue in ("story", ""), "stories": st})
        print(m["key"], len(st), "stories, cover:", img[:90])
        mags.append(e)
    json.dump({"updated": datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%MZ"), "mags": mags},
              open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


main(sys.argv[1] if len(sys.argv) > 1 else "mags.json")
