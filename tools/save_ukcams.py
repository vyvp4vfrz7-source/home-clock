"""Keep the last 3 hours of TfL JamCam photos for the UK corner page.
TfL only publishes the newest photo of each camera, so this saves a copy every run into a folder
(the 'ukcams' branch, checked out by .github/workflows/ukcams.yml) and drops photos older than 3 hours.
Writes ukcams.json: {"saved": "...", "cams": {"<camera id>": ["YYMMDD_HHMM", ...oldest first]}}  (times in UTC).
Standard library only."""
import json, os, sys, urllib.request
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime

CAMS = ["00001.04502", "00001.04254", "00001.04223", "00001.07450", "00001.06502"]   # Big Ben, Thames at Albert Embankment, Waterloo Bridge/South Bank, Piccadilly, Trafalgar Sq
URL = "https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/%s.jpg"
KEEP = timedelta(hours=3, minutes=5)

root = sys.argv[1] if len(sys.argv) > 1 else "ukcams"
now = datetime.now(timezone.utc)
index = {}
for cam in CAMS:
    folder = os.path.join(root, cam)
    os.makedirs(folder, exist_ok=True)
    try:
        req = urllib.request.Request(URL % cam, headers={"User-Agent": "home-clock-ukcams/1.0"})
        with urllib.request.urlopen(req, timeout=30) as r:
            data = r.read()
            when = parsedate_to_datetime(r.headers.get("Last-Modified")) if r.headers.get("Last-Modified") else now
    except Exception as e:  # one camera down shouldn't stop the others
        print("skip", cam, e)
        data = None
    names = sorted(f[:-4] for f in os.listdir(folder) if f.endswith(".jpg"))
    if data and len(data) > 2000:   # TfL sends a tiny grey picture when a camera is off
        name = when.astimezone(timezone.utc).strftime("%y%m%d_%H%M")
        last = os.path.join(folder, names[-1] + ".jpg") if names else None
        same = last and open(last, "rb").read() == data
        if name not in names and not same:
            with open(os.path.join(folder, name + ".jpg"), "wb") as f:
                f.write(data)
            names.append(name)
    keep = []
    for n in names:
        t = datetime.strptime(n, "%y%m%d_%H%M").replace(tzinfo=timezone.utc)
        if now - t > KEEP:
            os.remove(os.path.join(folder, n + ".jpg"))
        else:
            keep.append(n)
    index[cam] = keep
    print(cam, len(keep), "photos")
with open(os.path.join(root, "ukcams.json"), "w") as f:
    json.dump({"saved": now.strftime("%Y-%m-%dT%H:%M:%SZ"), "cams": index}, f, separators=(",", ":"))
