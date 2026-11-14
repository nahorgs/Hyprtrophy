"""Keep the pending starter kit pinned and outside the shipping app.

This is an integrity/isolation check for a draft, not scientific approval.
Replace it with approved-artifact admission checks when review is complete.
"""
from hashlib import sha256
from pathlib import Path
import re


root = Path(__file__).resolve().parents[1]
candidate = root / 'docs/content/STARTER-KIT-CANDIDATE-v0.1.md'
packet = root / 'docs/CONTENT-REVIEW-PACKET.md'
raw = candidate.read_bytes()
text = raw.decode('utf-8')
handoff = packet.read_text(encoding='utf-8')

digest = re.search(r'Candidate version / source revision:.*?SHA-256 `([0-9a-f]{64})`', handoff)
assert digest, 'Review packet needs the exact candidate digest'
assert sha256(raw).hexdigest() == digest.group(1), 'Candidate changed after review handoff was pinned'
assert 'Decision: **pending**' in handoff and 'Approved artifact digest and exact version, after review: **pending**' in handoff
assert "No item in this file is bundled into the app" in text

catalog = text.split('## Exercise catalog candidate', 1)[1].split('## Routine candidates', 1)[0]
routine_section = text.split('## Routine candidates', 1)[1].split('## Evidence topic candidates', 1)[0]
exercise_ids = re.findall(r'^\| `([a-z0-9-]+)` / ', catalog, flags=re.MULTILINE)
assert len(exercise_ids) == 12 and len(set(exercise_ids)) == 12, 'Expected 12 distinct draft exercises'
routine_rows = [line for line in routine_section.splitlines() if re.match(r'^\| `starter-[ab]-v1` / ', line)]
assert len(routine_rows) == 2, 'Expected two draft routines'
references = [identifier for row in routine_rows for identifier in re.findall(r'`([a-z0-9-]+)`', row)[1:]]
assert len(references) == 12 and set(references) == set(exercise_ids), 'Draft routines must reference all catalog entries exactly once'
assert all(references.count(identifier) == 1 for identifier in exercise_ids)
assert '### E01' in text and '### E02' in text
for pmid in ('27433992', '30558493', '27102172'):
    assert f'https://pubmed.ncbi.nlm.nih.gov/{pmid}/' in text, f'Missing source record {pmid}'

# Draft content must not be silently turned into a runtime artifact by a copy.
needles = [b'gym-v1-', b'starter-a-v1', b'starter-b-v1',
           b'Across the studies pooled in this review', b'The review did not detect a clear average']
for folder in ('app', 'src', 'assets'):
    for file in (root / 'apps/mobile' / folder).rglob('*'):
        if file.is_file():
            payload = file.read_bytes()
            assert not any(needle in payload for needle in needles), f'Unapproved draft appears in shipping source: {file}'

print('Pending candidate: digest pinned, 12 unique exercises, 2 valid routines, 2 topics and 3 source records; draft absent from app sources.')
