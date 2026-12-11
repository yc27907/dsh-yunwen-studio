"""Build an allowlisted, privacy-checked local DSH distribution."""
from pathlib import Path
import argparse, fnmatch, hashlib, json, zipfile

FORBIDDEN = ()
EXCLUDED = {'__pycache__', 'node_modules', '.git', 'userdata', 'user-data', 'projects', 'exports', 'private', '.ai-temp'}
TEXT = {'.js', '.mjs', '.cjs', '.json', '.py', '.cpp', '.h', '.md', '.yml', '.yaml', '.svg', '.ps1', '.txt', '.css', '.html'}

def release(root, destination, forbidden=()):
    root = root.resolve()
    manifest = json.loads((root / 'package.json').read_text(encoding='utf-8-sig'))
    patterns = manifest.get('files', [])
    if not patterns:
        raise ValueError('package.json must explicitly allowlist files')
    picked = {root / 'package.json'}
    for pattern in patterns:
        if '..' in Path(pattern).parts or Path(pattern).is_absolute():
            raise ValueError('unsafe distribution pattern: ' + pattern)
        for path in root.glob(pattern):
            if path.is_file(): picked.add(path)
            elif path.is_dir(): picked.update(p for p in path.rglob('*') if p.is_file())
    entries = []
    for path in sorted(picked):
        rel = path.relative_to(root)
        if path.is_symlink() or root not in path.resolve().parents:
            raise ValueError('distribution symlink rejected: ' + str(rel))
        if EXCLUDED.intersection(rel.parts) or path.suffix in {'.pyc', '.pyo', '.log'}:
            continue
        data = path.read_bytes()
        for term in (*FORBIDDEN, *forbidden):
            for encoding in ('utf-8', 'utf-16-le'):
                if term.casefold().encode(encoding) in data.lower():
                    raise ValueError('private marker in bytes of ' + str(rel) + ': ' + term)
        if path.suffix.lower() in TEXT:
            text = data.decode('utf-8-sig')
            for term in (*FORBIDDEN, *forbidden):
                if term.casefold() in text.casefold():
                    raise ValueError('private marker in ' + str(rel) + ': ' + term)
        entries.append((path, rel.as_posix(), data))
    names = {item[1] for item in entries}
    required = {'index.js', 'client.js', 'cordis.patch.yml', 'icon.svg', 'python/worker.py', 'locale/zh.json', 'locale/en.json', 'resources/reference-style.json', 'resources/builtin-templates/catalog.json', 'skills/dsh-yunwen-humanizer/SKILL.md'}
    catalog = json.loads((root / 'resources/builtin-templates/catalog.json').read_text(encoding='utf-8-sig'))
    if not catalog.get('templates'):
        raise ValueError('bundled template catalog is empty')
    required.update('resources/builtin-templates/' + item['html'] for item in catalog['templates'])
    missing = required - names
    if missing: raise ValueError('missing distribution files: ' + ', '.join(sorted(missing)))
    report = {'name': manifest['name'], 'version': manifest['version'], 'privateMaterialIncluded': False, 'fileCount': len(entries), 'files': [{'path': name, 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()} for _, name, data in entries]}
    destination = destination.resolve()
    destination.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(destination, 'w', zipfile.ZIP_DEFLATED) as archive:
        for _, name, data in entries: archive.writestr(manifest['name'] + '/' + name, data)
        archive.writestr(manifest['name'] + '/RELEASE-MANIFEST.json', json.dumps(report, ensure_ascii=False, indent=2))
    with zipfile.ZipFile(destination) as archive:
        bad = archive.testzip()
        if bad: raise ValueError('zip CRC failed: ' + bad)
    report['archive'] = str(destination)
    report['archiveSha256'] = hashlib.sha256(destination.read_bytes()).hexdigest()
    return report

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--private-marker', action='append', default=[])
    args = parser.parse_args()
    print(json.dumps(release(args.root, args.output, args.private_marker), ensure_ascii=False, indent=2))
