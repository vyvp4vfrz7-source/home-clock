"""Save 明報 星期日生活 article text sent by the iPhone Shortcut "Sunday Articles", locked with the calendar passcode.

The phone reads each article in sunlife.json ("mp" links) with Safari Reader and sends one repository_dispatch
(event "sun-text") per article:  client_payload {"url": "<news.mingpao.com article link>", "text": "<article text>"}.
Without a Ming Pao sign-in only the free part of a paid article comes through.
The text is encrypted with CALENDAR_KEY (same scheme as calendar.json and suncover.json) so nothing copied from
Ming Pao is readable on the public site; the iPad unlocks it with the passcode it already remembers.
The payload is read from the event file, never from env, so it doesn't show in the public Actions log.

  python3 tools/save_sun_text.py lock    -> encrypts the article to $RUNNER_TEMP/sunart.json
  python3 tools/save_sun_text.py place   -> puts it in suntext/<id>.json, drops older issues, rebuilds suntext/index.json
(The workflow runs "place" again after each failed push, because many articles arrive at the same time.)
"""
import base64, datetime, glob, json, os, re, sys

TMP = os.path.join(os.environ.get("RUNNER_TEMP", "/tmp"), "sunart.json")


def lock():
    ev = json.load(open(os.environ["GITHUB_EVENT_PATH"], encoding="utf-8"))
    p = ev.get("client_payload") or {}
    url, text = str(p.get("url") or ""), str(p.get("text") or "")
    m = re.search(r"/article/(\d{8})/s\d+/(\d+)", url)
    if not m:
        sys.exit("No Ming Pao article link was sent (url is %d characters)." % len(url))
    day, aid = m.group(1), m.group(2)
    text = re.sub(r"[ \t　]+\n", "\n", text.replace("\r", ""))
    text = re.sub(r"\n{3,}", "\n\n", text).strip()
    if len(text) < 20:
        sys.exit(f"Article {aid}: no text came through ({len(text)} characters). Is Safari Reader working on it?")
    key = os.environ.get("CALENDAR_KEY", "").strip()
    if not key:
        sys.exit("CALENDAR_KEY secret is missing: not saving the text unlocked.")
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
    ITER = 150000
    salt, iv = os.urandom(16), os.urandom(12)
    k = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=ITER).derive(key.encode())
    b64 = lambda x: base64.b64encode(x).decode()
    enc = {"iter": ITER, "salt": b64(salt), "iv": b64(iv),
           "data": b64(AESGCM(k).encrypt(iv, json.dumps({"text": text}, ensure_ascii=False).encode(), None))}
    d = datetime.datetime.strptime(day, "%Y%m%d").date().isoformat()
    json.dump({"id": aid, "date": d, "n": len(text), "enc": enc}, open(TMP, "w"), separators=(",", ":"))
    print(f"Article {aid} ({d}): {len(text)} characters locked")


def place():
    rec = json.load(open(TMP))
    os.makedirs("suntext", exist_ok=True)
    with open(f"suntext/{rec['id']}.json", "w") as f:
        json.dump(rec, f, separators=(",", ":"))
    recs = []
    for fn in glob.glob("suntext/*.json"):
        if fn.endswith("index.json"):
            continue
        try:
            recs.append((json.load(open(fn)), fn))
        except Exception:
            os.remove(fn)
    newest = max(r["date"] for r, _ in recs)
    ids = []
    for r, fn in recs:
        if r["date"] != newest:
            os.remove(fn)   # keep only the newest issue
        else:
            ids.append(r["id"])
    with open("suntext/index.json", "w") as f:
        json.dump({"date": newest, "ids": sorted(ids)}, f, separators=(",", ":"))
    print(f"{newest}: {len(ids)} articles saved")


{"lock": lock, "place": place}[sys.argv[1]]()
