"""Build the site with pinned Hugo and PaperMod versions. Python 3.12+."""
from pathlib import Path
from urllib.request import urlopen
import argparse, hashlib, os, platform, shutil, subprocess, tarfile, tempfile

BASE = Path(__file__).resolve().parents[1]
VERSION = '0.172.4'
THEME_REV = '891566425463e82ea5a1fea102dc2067c46a8a30'
CACHE = BASE / '.cache'
THEME = BASE / 'themes/PaperMod'

def get(url, name, digest):
    CACHE.mkdir(exist_ok=True)
    dest = CACHE / name
    if not dest.exists():
        with urlopen(url, timeout=100) as response:
            data = response.read()
        if hashlib.sha256(data).hexdigest() != digest:
            raise ValueError(f'Checksum mismatch for {name}')
        dest.write_bytes(data)
    if hashlib.sha256(dest.read_bytes()).hexdigest() != digest:
        raise ValueError(f'Remove corrupt cache entry {dest}')
    return dest

def setup():
    if not (THEME/'theme.toml').exists():
        archive = get('https://codeload.github.com/adityatelange/hugo-PaperMod/tar.gz/'+THEME_REV,
                      'papermod-'+THEME_REV+'.tar.gz',
                      '3304324e2935aeeeaf656440b9c5b18dfd1261f74b3fe49a685334cb6139f381')
        THEME.parent.mkdir(exist_ok=True)
        with tempfile.TemporaryDirectory(dir=CACHE) as tmp:
            with tarfile.open(archive) as bundle:
                bundle.extractall(tmp, filter='data')
            shutil.move(Path(tmp)/('hugo-PaperMod-'+THEME_REV), THEME)
    binary = os.environ.get('HUGO_BIN') or shutil.which('hugo')
    if binary:
        return binary
    if platform.system()!='Linux' or platform.machine()!='x86_64':
        raise SystemExit('Install Hugo '+VERSION+' and add it to PATH first.')
    archive = get(f'https://github.com/gohugoio/hugo/releases/download/v{VERSION}/hugo_{VERSION}_linux-amd64.tar.gz',
                  'hugo-'+VERSION+'.tgz',
                  'e7a5c3373338eea0dad89f13a612ea2885cf60b25d72f33ce772f4a6f9a82a14')
    with tarfile.open(archive) as bundle:
        bundle.extract('hugo', CACHE, filter='data')
    return str(CACHE/'hugo')

def main():
    os.chdir(BASE)
    p = argparse.ArgumentParser()
    p.add_argument('--preview', action='store_true', help='Include private drafts in dist/ for review.')
    p.add_argument('--serve', action='store_true', help='Start Hugo locally and include drafts.')
    args = p.parse_args()
    hugo = setup()
    if args.serve:
        subprocess.run([hugo,'server','-D'],check=True)
        return
    out = 'dist' if args.preview else 'public'
    cmd=[hugo, '--destination', out, '--cleanDestinationDir', '--panicOnWarning']
    if args.preview:
        cmd += ['-D','--environment','development','--baseURL','/']
    subprocess.run(cmd, check=True)
    if not args.preview:
        (BASE/out/'.nojekyll').touch()
    subprocess.run([os.sys.executable,'scripts/check.py',out],check=True)

if __name__=='__main__':
    main()

