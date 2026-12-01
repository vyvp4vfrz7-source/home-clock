"""Save the 明報 星期日生活 cover sent by the iPhone Shortcut "Weekly Sun Cover" to suncover.json.

Ming Pao's pictures only load from Hong Kong, so Billy runs the Shortcut with his HK VPN on. The phone reads
Ming Pao's 副刊 page, takes the first picture (the 封面 cover story) and sends, via repository_dispatch:
    cover: 'https://fs.mingpao.com/pns/20261129/s00125/b446....jpg" alt="超越自己達人 ...'
    photo: the picture itself, base64
The photo is locked with the calendar passcode (CALENDAR_KEY, same scheme as calendar.json) so Ming Pao's
picture isn't republished on the public site; the iPad unlocks it with the passcode it already remembers.
The payload is read from the event file, never from env, so it doesn't show in the public Actions log.
Only Sunday issues are kept.
"""
import base64, datetime, html, json, os, re, sys

ev = json.load(open(os.environ["GITHUB_EVENT_PATH"], encoding="utf-8"))
p = ev.get("client_payload") or ev.get("inputs") or {}
raw, photo = str(p.get("cover") or ""), re.sub(r"\s+", "", str(p.get("photo") or ""))
m = re.search(r'(https://fs\.mingpao\.com/pns/(\d{8})/s\d+/\w+\.jpe?g)(?:"\s*alt="([^"]*))?', raw)
if not m:
    sys.exit("No Ming Pao picture address was sent (cover is %d characters)." % len(raw))
img, day, title = m.group(1), m.group(2), html.unescape(m.group(3) or "").strip()
d = datetime.datetime.strptime(day, "%Y%m%d").date()
if d.weekday() != 6:
    print(f"{d} is not a Sunday: nothing saved (run the Shortcut on Sunday).")
    sys.exit(0)
out = {"date": d.isoformat(), "title": title}
data = base64.b64decode(photo) if photo else b""
key = os.environ.get("CALENDAR_KEY", "").strip()
if data[:3] == b"\xff\xd8\xff" and key:
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
    ITER = 150000
    salt, iv = os.urandom(16), os.urandom(12)
    k = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=ITER).derive(key.encode())
    secret = json.dumps({"img": "data:image/jpeg;base64," + base64.b64encode(data).decode()}).encode()
    b64 = lambda x: base64.b64encode(x).decode()
    out["enc"] = {"iter": ITER, "salt": b64(salt), "iv": b64(iv), "data": b64(AESGCM(k).encrypt(iv, secret, None))}
    print(f"photo locked ({len(data) // 1024} KB)")
elif data:
    print("photo is not a JPEG (VPN off? Ming Pao sent something else) - saving the headline only")
else:
    print("no photo sent - saving the headline only (turn the HK VPN on for the photo)")
with open("suncover.json", "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
print(out["date"], out["title"])
