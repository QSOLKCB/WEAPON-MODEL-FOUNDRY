"""Check the repository's inline Markdown links, heading fragments and local artwork."""
from pathlib import Path
import re
import subprocess
from urllib.parse import unquote, urlsplit

root = Path(__file__).resolve().parents[1]
tracked = {root/path for path in subprocess.check_output(['git','ls-files','-z'],cwd=root,text=True).split('\0') if path}
folders = {folder for path in tracked for folder in path.parents if folder.is_relative_to(root)}
pages = sorted(p for p in tracked if p.suffix=='.md')
images, external, errors = set(), set(), []
count = 0
for page in pages:
    for image, url in re.findall(r'(!?)\[[^\]]*\]\(([^)]+)\)', page.read_text()):
        target = urlsplit(url)
        if target.scheme=='https' and target.netloc:
            external.add(url)
            continue
        path = (page.parent/unquote(target.path)).resolve() if target.path else page
        if path not in tracked | folders or not path.exists():
            errors.append((page,url))
            continue
        if target.fragment:
            headings = re.findall(r'^#+ (.+)$', path.read_text(), re.M)
            slugs = {re.sub(r'[^\w -]', '', t.lower()).replace(' ', '-') for t in headings}
            if unquote(target.fragment) not in slugs:
                errors.append((page,url))
        if image or path.suffix.lower() in {'.png','.jpg','.gif'}:
            if not path.is_file() or not path.stat().st_size:
                errors.append((page,url))
            images.add(path)
        count += 1
if errors:
    raise SystemExit(str(errors))
print(len(pages),'pages,',count,'local links,',len(images),'distinct images,',len(external),'external URLs excluded')
