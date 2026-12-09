from pathlib import Path, PurePosixPath
from urllib.request import urlopen
import hashlib
import json

root = Path(__file__).resolve().parent
origin = 'https://ashwood-neither-side.hire-tkashwood.chatgpt.site'
for asset in json.loads((root / 'assets.json').read_text()):
    p = PurePosixPath(asset['path'])
    assert not p.is_absolute() and '..' not in p.parts
    expected = origin + '/' + str(p.relative_to('public'))
    assert asset['url'] == expected
    target = root / 'source' / p
    if target.is_file() and hashlib.sha256(target.read_bytes()).hexdigest() == asset['sha256']:
        continue
    with urlopen(expected, timeout=30) as response:
        if response.geturl() != expected:
            raise SystemExit(f'Unexpected redirect: {p}')
        raw = response.read(asset['bytes'] + 1)
    if len(raw) != asset['bytes'] or hashlib.sha256(raw).hexdigest() != asset['sha256']:
        raise SystemExit(f'Asset no longer matches the release: {p}')
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(raw)
    print(p)
