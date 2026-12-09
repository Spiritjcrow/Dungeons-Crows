from pathlib import Path
import hashlib, json
root=Path(__file__).resolve().parent
for entry in json.loads((root/'split-manifest.json').read_text()):
    data=b''.join((root/p).read_bytes() for p in entry['parts'])
    if hashlib.sha256(data).hexdigest()!=entry['sha256']: raise SystemExit('Checksum mismatch: '+entry['filename'])
    (root/entry['filename']).write_bytes(data)
    print('Verified '+entry['filename'])
