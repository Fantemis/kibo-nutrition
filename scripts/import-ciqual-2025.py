#!/usr/bin/env python3
"""Offline, additive Ciqual upgrade. No network, journal or provider access."""
import argparse
import hashlib
import json
import re
from pathlib import Path

SOURCE_SHA = 'd2082938522d909119fbdc8772c028017163650dd81e31d13fdb8a8bd702f32e'
LEGACY_SHA = 'f0222078a9ae8f1ab05d9385b6d9e64917958faee95464f9db3e2764f2e1d774'
ADDITIONS_SHA = '60f2b680153897d15e5cfeb1e277d5ae69c251932aa50732ab0eab54c1bfc2a7'
HERE = Path(__file__).resolve().parents[1]
FIELDS = ('alim_code', 'alim_nom_fr', 'Energie, Règlement UE N° 1169 2011 (kcal 100 g)',
          'Protéines, N x 6.25 (g 100 g)', 'Glucides (g 100 g)', 'Lipides (g 100 g)')
sha = lambda data: hashlib.sha256(data).hexdigest()


def compact(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':'), allow_nan=False).encode()


def certified(raw):
    """Unknown, trace, '< threshold' and negatives are not numeric observations."""
    s = str(raw).strip().replace(',', '.')
    if not re.fullmatch(r'\d+(?:\.\d+)?', s):
        return None
    return float(s) if '.' in s else int(s)


def extract(workbook, legacy):
    from openpyxl import load_workbook  # offline updater only, no runtime dependency
    if sha(workbook.read_bytes()) != SOURCE_SHA:
        raise ValueError('Unexpected source workbook; review the new release before import.')
    book = load_workbook(workbook, read_only=True, data_only=True)
    try:
        rows = book['composition nutritionnelle'].values
        names = [' '.join(str(cell).split()) for cell in next(rows)]
        indexes = [names.index(name) for name in FIELDS]
        seen, new = set(), {}
        for row in rows:
            code, name, *raw = [row[i] for i in indexes]
            code = str(code)
            if not code.isdigit() or code in seen or not isinstance(name, str) or not name.strip():
                raise ValueError('Duplicate or malformed Anses food code/name.')
            seen.add(code)
            if code in legacy:
                continue
            values = [certified(cell) for cell in raw]
            if None not in values:
                new[code] = [name, *values]
        if len(seen) != 3484 or len(new) != 443 or len(seen & set(legacy)) != 2913:
            raise ValueError('Source coverage differs from verified release.')
        return {key: new[key] for key in sorted(new, key=int)}
    finally:
        book.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--catalogue', type=Path, default=HERE / 'dist/ciqual.json')
    parser.add_argument('--additions', type=Path, default=HERE / 'data/ciqual-2025-additions.json')
    parser.add_argument('--workbook', type=Path, help='Rebuild the add-on from the pinned official XLSX.')
    parser.add_argument('--check', action='store_true', help='Verify without writing files.')
    args = parser.parse_args()
    current = args.catalogue.read_bytes()
    if sha(current) == LEGACY_SHA:
        base = current
    else:
        suffix = args.additions.read_bytes()[1:] if args.additions.exists() else b''
        if not suffix or not current.endswith(b',' + suffix):
            raise ValueError('Unexpected catalogue; refusing to overwrite other edits.')
        base = current[:-len(suffix)-1] + b'}'
        if sha(base) != LEGACY_SHA:
            raise ValueError('Unexpected legacy catalogue.')
    legacy = json.loads(base)
    if args.workbook:
        add = compact(extract(args.workbook, legacy))
    else:
        add = args.additions.read_bytes()
    if sha(add) != ADDITIONS_SHA:
        raise ValueError('Unexpected add-on; refusing import.')
    new = json.loads(add)
    if len(legacy) != 3092 or len(new) != 443 or set(legacy) & set(new):
        raise ValueError('Invalid or overlapping new identifiers.')
    merged = base[:-1] + b',' + add[1:]
    parsed = json.loads(merged)
    if not (len(parsed) == 3535 and all(parsed[k] == v for k, v in legacy.items())):
        raise ValueError('History preservation failed.')
    if args.check:
        if current != merged or args.additions.read_bytes() != add:
            raise SystemExit('Catalogue differs from reproducible build.')
    else:
        if args.workbook and (not args.additions.exists() or args.additions.read_bytes() != add):
            args.additions.write_bytes(add)
        if current != merged:
            temp = args.catalogue.with_suffix('.ciqual-import.tmp')
            with temp.open('xb') as f:
                f.write(merged)
            temp.replace(args.catalogue)
    print(f'{len(legacy)} legacy + {len(new)} Anses 2025 = {len(parsed)}; sha256 {sha(merged)}')


if __name__ == '__main__':
    main()
