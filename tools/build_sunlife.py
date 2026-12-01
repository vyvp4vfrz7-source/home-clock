"""Save the article list of the latest Ming Pao 星期日生活 (Sunday Life, the Sunday 副刊) to sunlife.json.

Run by .github/workflows/mags.yml. Ming Pao's own site blocks GitHub's computers, so the list comes from
Google News searches of news.mingpao.com: every 副刊 article dated the latest Sunday. Tapping an article on
the iPad opens it on Ming Pao's site (which the iPad itself can reach).
"""
import datetime, html, json, re, sys, time, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

QUERIES = ["site:news.mingpao.com 副刊 when:8d", "明報 副刊 when:8d", "明報 星期日生活 when:8d"]
UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15"}
SKIP = re.compile(r"^(副刊|星期日生活)$")


def search(q):
    u = "https://news.google.com/rss/search?" + urllib.parse.urlencode({"q": q, "hl": "zh-HK", "gl": "HK", "ceid": "HK:zh-Hant"})
    with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30) as r:
        root = ET.fromstring(r.read())
    for it in root.iter("item"):
        yield (it.findtext("title") or ""), (it.findtext("link") or "")


def real_url(gn, tries=2):
    """Google News hands out its own redirect links; ask Google News for the real Ming Pao address."""
    try:
        aid = urllib.parse.urlparse(gn).path.rstrip("/").split("/")[-1]
        with urllib.request.urlopen(urllib.request.Request("https://news.google.com/rss/articles/" + aid, headers=UA), timeout=30) as r:
            page = r.read().decode("utf-8", "replace")
        sg = re.search(r'data-n-a-sg="([^"]+)"', page).group(1)
        ts = re.search(r'data-n-a-ts="([^"]+)"', page).group(1)
        inner = json.dumps(["garturlreq", [["X", "X", ["X", "X"], None, None, 1, 1, "US:en", None, 1, None, None, None, None, None, 0, 1],
                                           "X", "X", 1, [1, 1, 1], 1, 1, None, 0, 0, None, 0], aid, int(ts), sg])
        body = urllib.parse.urlencode({"f.req": json.dumps([[["Fbv4je", inner, None, "generic"]]])}).encode()
        req = urllib.request.Request("https://news.google.com/_/DotsSplashUi/data/batchexecute", data=body,
                                     headers=dict(UA, **{"Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"}))
        with urllib.request.urlopen(req, timeout=30) as r:
            out = r.read().decode("utf-8", "replace")
        for line in out.splitlines():
            if "garturlres" in line:
                return json.loads(json.loads(line)[0][2])[1]
        print("no link in reply:", out[:200], file=sys.stderr)
    except Exception as e:
        if "429" in str(e) and tries > 1:   # asked too fast: wait and try once more
            time.sleep(40); return real_url(gn, tries - 1)
        print("real_url failed:", e, file=sys.stderr)
    return ""


def main(path):
    found = {}
    for q in QUERIES:
        try:
            for t, u in search(q):
                m = re.match(r"^(.*?)\s*-\s*(\d{8})\s*-\s*副刊\s*-\s*明報新聞網$", html.unescape(t).strip())
                if not m:
                    continue
                title, day = m.group(1).strip(), m.group(2)
                if datetime.datetime.strptime(day, "%Y%m%d").weekday() != 6 or SKIP.match(title):
                    continue   # Sundays only
                found.setdefault(day, {}).setdefault(title, u)
        except Exception as e:
            print(q, "failed:", e, file=sys.stderr)
    if not found:
        sys.exit("nothing found")
    day = max(found)
    try:   # links already found last time (Google News allows only a few look-ups a minute)
        known = {i["t"]: i.get("mp", "") for i in json.load(open(path, encoding="utf-8")).get("items", [])}
    except Exception:
        known = {}
    items = []
    for t, u in found[day].items():
        col, _, rest = t.partition("：")
        if not rest or len(col) > 12:
            col, rest = "", t
        mp = known.get(rest, "")
        if not mp:
            mp = real_url(u); time.sleep(4)
        items.append({"col": col, "t": rest, "u": u, "mp": mp})
    items.sort(key=lambda i: (i["col"] == "", i["col"]))
    try:
        old = json.load(open(path, encoding="utf-8"))
        if old.get("date") == "%s-%s-%s" % (day[:4], day[4:6], day[6:]) and len(old.get("items", [])) > len(items) \
                and all(i.get("mp") for i in old["items"]):
            print("keeping old list"); return
    except Exception:
        pass
    sec = "https://news.mingpao.com/pns/%E5%89%AF%E5%88%8A/section/" + day + "/s00005"   # the whole Sunday 副刊 on Ming Pao
    json.dump({"date": "%s-%s-%s" % (day[:4], day[4:6], day[6:]), "section": sec, "items": items},
              open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(day, len(items), [(i["col"] + "：" + i["t"])[:20] + " " + i["mp"][:80] for i in items])


main(sys.argv[1] if len(sys.argv) > 1 else "sunlife.json")
