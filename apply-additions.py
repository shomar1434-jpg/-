"""Add two script hooks to the reviewed platform files; no data or backend changes."""
from pathlib import Path
import argparse, hashlib, os

EXPECTED = {
    'interactive_operational_plan.html': ('b403e1ff39f9cbd71405d16589af3be3165d9a0b', 'operational-plan-additions.js'),
    'evaluation_operational_nafis_analyzer.html': ('e703f40cf7dfc6d8435533a4d4b5bc68fb05d57c', 'evaluation-analyzer-additions.js'),
}
def blob_sha(data):
    return hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
def hook(script):
    return ('\n<script src="'+script+'?v=RL255-additive"></script>\n').encode()
def apply(root, check=False):
    root=Path(root).resolve(); pending=[]
    for name,(expected,script) in EXPECTED.items():
        target=root/name
        data=target.read_bytes();tag=hook(script);previous=tag.replace(b'RL255-additive',b'RL254-additive')
        if data.count(tag)+data.count(previous)>1:raise ValueError('Duplicate hook: '+name)
        base=data.replace(tag,b'').replace(previous,b'')
        if blob_sha(base)!=expected:raise ValueError('The base file differs from the reviewed version; no files changed: '+name)
        if not (root/script).is_file():raise ValueError('Missing addition: '+script)
        if data.count(tag)==0:
            # The reviewed analyzer ends at </script>; its last '</body>' is
            # inside a print-template string. Never insert a tag into that string.
            if name=='evaluation_operational_nafis_analyzer.html':
                if not base.rstrip().endswith(b'</script>'):raise ValueError('Unexpected analyzer ending')
                new=base+tag
            else:
                at=base.rindex(b'</body>');new=base[:at]+tag+base[at:]
            pending.append((target,base,new,data))
    if not (root/'operational-plan-builder-addon.html').is_file():raise ValueError('Missing builder addition')
    if check:return len(pending)
    changed=[]
    try:
        for target,base,new,before in pending:
            backup=target.with_name(target.stem+'.pre-RL255-additive.html')
            if backup.exists() and backup.read_bytes()!=base:raise ValueError('Existing backup differs; retain it and review before applying: '+backup.name)
            if not backup.exists():backup.write_bytes(base)
            temporary=target.with_name(target.name+'.rl255.tmp');temporary.write_bytes(new);os.replace(temporary,target);changed.append((target,before))
    except Exception:
        for target,base in changed:target.write_bytes(base)
        raise
    return len(pending)
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('root',nargs='?',default='.');p.add_argument('--check',action='store_true');a=p.parse_args()
    try:print(('Files requiring hooks: ' if a.check else 'Updated files: ')+str(apply(a.root,a.check)))
    except (ValueError,OSError) as e:p.exit(1,str(e)+'\n')
