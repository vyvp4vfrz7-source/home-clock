"""Save the 明報 星期日生活 cover photo sent by the iPhone Shortcut "Sunday Cover" to suncover.json.

Ming Pao blocks GitHub's computers, so the phone reads Ming Pao's 副刊 page itself and sends the first
picture on it (the 封面 cover story photo) as text like:
    https://fs.mingpao.com/pns/20261129/s00125/b446....jpg" alt="超越自己達人 方力申 ...
The iPad shows the picture straight from Ming Pao (it can reach Ming Pao). Only Sunday issues are kept,
so running the Shortcut on another day does nothing.
"""
import datetime, html, json, os, re, sys

raw = os.environ.get("COVER", "")
m = re.search(r'(https://fs\.mingpao\.com/pns/(\d{8})/s\d+/\w+\.jpe?g)(?:"\s*alt="([^"]*))?', raw)
if not m:
    sys.exit(f"No Ming Pao picture in: {raw[:200]!r}")
img, day, title = m.group(1), m.group(2), html.unescape(m.group(3) or os.environ.get("TITLE", "")).strip()
d = datetime.datetime.strptime(day, "%Y%m%d").date()
if d.weekday() != 6:
    print(f"{d} is not a Sunday: nothing saved (run the Shortcut on Sunday).")
    sys.exit(0)
out = {"date": d.isoformat(), "img": img, "title": title}
with open("suncover.json", "w") as f:
    json.dump(out, f, ensure_ascii=False)
print(out)
