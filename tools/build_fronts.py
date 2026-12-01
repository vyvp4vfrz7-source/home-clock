"""Save today's UK newspaper front pages to fronts.json.

Run by .github/workflows/mags.yml every hour. The pictures come from Paperboy
(https://www.thepaperboy.com/front-pages/uk), which puts them up late each
night; the iPad loads them straight from Paperboy's picture server.
ORDER = which papers come first (any others Paperboy has follow after);
NAMES = how each one is written on the page. Add a name here for a new paper.
"""
import datetime, json, re, sys, urllib.request

PAGE = "https://www.thepaperboy.com/front-pages/uk"
ORDER = ["the_times", "the_guardian", "daily_telegraph", "financial_times", "the_independent", "i",
         "daily_mail", "daily_mirror", "the_sun", "daily_express", "metro", "daily_star",
         "the_observer", "sunday_times", "mail_on_sunday", "the_scotsman", "herald", "daily_record"]
NAMES = {
    "the_times": ("The Times", "泰晤士報"), "the_guardian": ("The Guardian", "衞報"),
    "daily_telegraph": ("The Daily Telegraph", "每日電訊報"), "financial_times": ("Financial Times", "金融時報"),
    "the_independent": ("The Independent", "獨立報"), "i": ("i", "i 報"),
    "daily_mail": ("Daily Mail", "每日郵報"), "daily_mirror": ("Daily Mirror", "每日鏡報"),
    "the_sun": ("The Sun", "太陽報"), "daily_express": ("Daily Express", "每日快報"), "metro": ("Metro", "都市報"),
    "daily_star": ("Daily Star", "每日星報"), "the_observer": ("The Observer", "觀察家報"),
    "sunday_times": ("The Sunday Times", "星期日泰晤士報"), "mail_on_sunday": ("The Mail on Sunday", "星期日郵報"),
    "the_scotsman": ("The Scotsman", "蘇格蘭人報"), "herald": ("The Herald", "先驅報 (蘇格蘭)"),
    "daily_record": ("Daily Record", "每日記錄報 (蘇格蘭)"),
}
UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15"}


def main(path):
    with urllib.request.urlopen(urllib.request.Request(PAGE, headers=UA), timeout=30) as r:
        page = r.read().decode("utf-8", "replace")
    found = re.findall(r'https://cdn\.thepaperboy\.com/frontpages/uk/(\d{8})/([a-z0-9_]+)\.jpg', page)
    if not found:
        sys.exit("no front pages found - Paperboy page changed?")
    day = max(d for d, _ in found)
    slugs = sorted({s for d, s in found if d == day}, key=lambda s: (ORDER.index(s) if s in ORDER else 99, s))
    papers = []
    for s in slugs:
        en, zh = NAMES.get(s, (s.replace("_", " ").title(), ""))
        papers.append({"k": s, "en": en, "zh": zh, "img": "https://cdn.thepaperboy.com/frontpages/uk/%s/%s.jpg" % (day, s)})
    try:
        old = json.load(open(path, encoding="utf-8"))
        if old.get("date", "") > day or (old.get("date") == day and len(old.get("papers", [])) > len(papers)):
            print("keeping", old.get("date"), len(old.get("papers", []))); return
    except Exception:
        pass
    date = "%s-%s-%s" % (day[:4], day[4:6], day[6:])
    json.dump({"date": date, "src": "Paperboy", "papers": papers}, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(date, [p["k"] for p in papers])


main(sys.argv[1] if len(sys.argv) > 1 else "fronts.json")
