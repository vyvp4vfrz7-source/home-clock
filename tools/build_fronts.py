"""Save today's UK newspaper front pages, with a short summary and each paper's other top stories, to fronts.json.

Run by .github/workflows/mags.yml every hour.
- Pictures: Paperboy (https://www.thepaperboy.com/front-pages/uk); papers Paperboy hasn't got use the BBC's picture.
- Summary of each front page: BBC News "The Papers" (published late each evening for the next day's papers).
- Other top stories: each paper's own news feed (FEEDS below; gn: = Google News search when a paper blocks feeds).
ORDER = which papers come first; NAMES = how each one is written; ALIAS = how the BBC writes the paper's name.
"""
import datetime, email.utils, html, json, re, sys, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

PAGE = "https://www.thepaperboy.com/front-pages/uk"
BBC = "https://feeds.bbci.co.uk/news/topics/cpml2v678pxt/rss.xml"
ORDER = ["the_times", "the_guardian", "daily_telegraph", "financial_times", "the_independent", "i",
         "daily_mail", "daily_mirror", "the_sun", "daily_express", "metro", "daily_star",
         "the_observer", "sunday_times", "mail_on_sunday", "the_scotsman", "herald", "daily_record"]
NAMES = {
    "the_times": ("The Times", "泰晤士報"), "the_guardian": ("The Guardian", "衞報"),
    "daily_telegraph": ("The Daily Telegraph", "每日電訊報"), "financial_times": ("Financial Times", "金融時報"),
    "the_independent": ("The Independent", "獨立報"), "i": ("The i Paper", "i 報"),
    "daily_mail": ("Daily Mail", "每日郵報"), "daily_mirror": ("Daily Mirror", "每日鏡報"),
    "the_sun": ("The Sun", "太陽報"), "daily_express": ("Daily Express", "每日快報"), "metro": ("Metro", "都市報"),
    "daily_star": ("Daily Star", "每日星報"), "the_observer": ("The Observer", "觀察家報"),
    "sunday_times": ("The Sunday Times", "星期日泰晤士報"), "mail_on_sunday": ("The Mail on Sunday", "星期日郵報"),
    "the_scotsman": ("The Scotsman", "蘇格蘭人報"), "herald": ("The Herald", "先驅報 (蘇格蘭)"),
    "daily_record": ("Daily Record", "每日記錄報 (蘇格蘭)"),
}
ALIAS = {  # words in the BBC's picture text -> paper
    "Sunday Times": "sunday_times", "Mail on Sunday": "mail_on_sunday", "Observer": "the_observer",
    "Times": "the_times", "Guardian": "the_guardian", "Telegraph": "daily_telegraph", "Financial Times": "financial_times",
    "Independent": "the_independent", "i Paper": "i", "i weekend": "i", "Daily Mail": "daily_mail", "Mirror": "daily_mirror",
    "Sun": "the_sun", "Express": "daily_express", "Metro": "metro", "Daily Star": "daily_star", "Star": "daily_star",
    "Herald": "herald", "Scotsman": "the_scotsman", "Daily Record": "daily_record",
}
FEEDS = {
    "the_times": "gn:thetimes.com", "the_guardian": "gn:theguardian.com",
    "daily_telegraph": "https://www.telegraph.co.uk/rss.xml", "financial_times": "https://www.ft.com/world-uk?format=rss",
    "the_independent": "gn:independent.co.uk", "i": "https://inews.co.uk/feed",
    "daily_mail": "https://www.dailymail.co.uk/news/index.rss", "daily_mirror": "https://www.mirror.co.uk/news/?service=rss",
    "the_sun": "https://www.thesun.co.uk/news/feed/", "daily_express": "https://www.express.co.uk/posts/rss/1/news",
    "metro": "https://metro.co.uk/news/feed/", "daily_star": "https://www.dailystar.co.uk/news/?service=rss",
    "herald": "https://www.heraldscotland.com/news/rss/", "daily_record": "https://www.dailyrecord.co.uk/news/?service=rss",
    "the_scotsman": "gn:scotsman.com", "the_observer": "gn:theguardian.com",
    "sunday_times": "gn:thetimes.com", "mail_on_sunday": "https://www.dailymail.co.uk/news/index.rss",
}
STORIES = 5
UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
      "Accept-Language": "en-GB,en;q=0.8"}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return r.read().decode("utf-8", "replace")


def text(s):
    s = html.unescape(html.unescape(re.sub(r"<[^>]+>", " ", s or "")))
    return re.sub(r"\s+", " ", s).strip()


def rss(url):
    x = re.sub(r"&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)", "&amp;", get(url))
    out = []
    for it in ET.fromstring(x.encode("utf-8")).iter("item"):
        d = {c.tag.split("}")[-1]: (c.text or "") for c in it}
        when = None
        try:
            when = email.utils.parsedate_to_datetime(d.get("pubDate", ""))
        except Exception:
            pass
        out.append({"t": text(d.get("title")), "u": d.get("link", "").strip(), "d": text(d.get("description"))[:300], "when": when})
    return out


def stories(slug, splash):
    f = FEEDS.get(slug)
    if not f:
        return []
    if f.startswith("gn:"):
        f = "https://news.google.com/rss/search?" + urllib.parse.urlencode(
            {"q": "site:%s when:1d" % f[3:], "hl": "en-GB", "gl": "GB", "ceid": "GB:en"})
    try:
        items = rss(f)
    except Exception as e:
        print(slug, "feed failed:", e, file=sys.stderr); return []
    now = datetime.datetime.now(datetime.timezone.utc)
    seen, out = set(), []
    for i in items:
        t = re.sub(r"\s+[-|]\s+[^-|]{2,40}$", "", i["t"]) if "news.google" in f else i["t"]   # drop " - The Guardian"
        k = re.sub(r"\W+", " ", t.lower())[:50]
        if not t or k in seen or (i["when"] and now - i["when"] > datetime.timedelta(hours=36)):
            continue
        if re.search(r"(?i)\b(live|quiz|crossword|horoscopes?|deals?|discounts?|offers?|sales?|vouchers?|cyber monday|black friday)\b", t):
            continue
        seen.add(k); out.append({"t": t, "u": i["u"]})
        if len(out) >= STORIES:
            break
    return out


def bbc_papers():
    """The newest BBC 'The Papers' article: {slug: {head, sum, img}} and the overall line."""
    try:
        items = rss(BBC)
    except Exception as e:
        print("BBC feed failed:", e, file=sys.stderr); return {}, None
    items = [i for i in items if i["when"]]
    if not items:
        return {}, None
    a = max(items, key=lambda i: i["when"])
    if datetime.datetime.now(datetime.timezone.utc) - a["when"] > datetime.timedelta(hours=30):
        return {}, None
    page = get(a["u"].split("?")[0])
    out = {}
    for fig in re.findall(r"<figure.*?</figure>", page, re.S):
        alt = re.search(r'alt="([^"]*front page of the ([^"]*?) (?:reads|says)[^"]*)"', fig)
        if not alt:
            continue
        name = html.unescape(alt.group(2)).strip()
        slug = next((s for k, s in sorted(ALIAS.items(), key=lambda a: -len(a[0])) if re.search(r"\b%s\b" % re.escape(k), name)), None)
        if not slug or slug in out:
            continue
        head = re.search(r"reads:?\s*(.*)$", html.unescape(alt.group(1)))
        cap = re.search(r"<figcaption.*?</figcaption>", fig, re.S)
        src = re.search(r'<img[^>]+src="([^"]+)"', fig)
        out[slug] = {"head": head.group(1).strip(" .“”\"") if head else "",
                     "sum": text(cap.group(0)).replace("Image caption,", "").strip() if cap else "",
                     "img": src.group(1).replace("/standard/240/", "/standard/800/") if src else ""}
    print("BBC:", a["t"], sorted(out))
    return out, {"t": a["t"].replace("The Papers: ", ""), "d": a["d"], "u": a["u"].split("?")[0],
                 "when": a["when"].isoformat()}


def main(path):
    page = get(PAGE)
    found = re.findall(r'https://cdn\.thepaperboy\.com/frontpages/uk/(\d{8})/([a-z0-9_]+)\.jpg', page)
    day = max(d for d, _ in found) if found else ""
    pb = {s for d, s in found if d == day}
    bbc, lead = bbc_papers()
    try:
        old = json.load(open(path, encoding="utf-8"))
    except Exception:
        old = {}
    if lead:   # the BBC article belongs to the next morning's papers
        bday = (datetime.datetime.fromisoformat(lead["when"]) + datetime.timedelta(hours=6)).strftime("%Y%m%d")
        if bday > day:
            pb, day = set(), bday   # Paperboy not up yet: BBC pictures for now
    if not day:
        sys.exit("no front pages found")
    slugs = sorted(pb | set(bbc), key=lambda s: (ORDER.index(s) if s in ORDER else 99, s))
    papers = []
    for s in slugs:
        en, zh = NAMES.get(s, (s.replace("_", " ").title(), ""))
        b = bbc.get(s, {})
        img = "https://cdn.thepaperboy.com/frontpages/uk/%s/%s.jpg" % (day, s) if s in pb else b.get("img", "")
        papers.append({"k": s, "en": en, "zh": zh, "img": img, "head": b.get("head", ""), "sum": b.get("sum", ""),
                       "top": stories(s, b.get("head", ""))})
    date = "%s-%s-%s" % (day[:4], day[4:6], day[6:])
    if old.get("date", "") > date or (old.get("date") == date and len(old.get("papers", [])) > len(papers)):
        print("keeping", old.get("date"), len(old.get("papers", []))); return
    json.dump({"date": date, "src": "Paperboy · BBC News", "lead": lead, "papers": papers},
              open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(date, [(p["k"], bool(p["sum"]), len(p["top"])) for p in papers])


main(sys.argv[1] if len(sys.argv) > 1 else "fronts.json")
