import importlib.util,sys,tempfile,unittest,shutil
from pathlib import Path
from html.parser import HTMLParser

PACKAGE=Path(__file__).resolve().parents[1]
REFERENCE=Path(sys.argv.pop(1)).resolve() if len(sys.argv)>1 else Path.cwd()
spec=importlib.util.spec_from_file_location('apply_additions',PACKAGE/'apply-additions.py')
installer=importlib.util.module_from_spec(spec);spec.loader.exec_module(installer)
class Scripts(HTMLParser):
    def __init__(self):super().__init__();self.items=[];self.attrs=None;self.text=''
    def handle_starttag(self,t,a):
        if t=='script':self.attrs=dict(a);self.text=''
    def handle_data(self,d):
        if self.attrs is not None:self.text+=d
    def handle_endtag(self,t):
        if t=='script' and self.attrs is not None:self.items.append((self.attrs,self.text));self.attrs=None
def scripts(data):p=Scripts();p.feed(data.decode());return p.items
class InstallerTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name);self.original={}
        for name,(_sha,script) in installer.EXPECTED.items():
            raw=(REFERENCE/name).read_bytes().replace(installer.hook(script),b'').replace(installer.hook(script).replace(b'RL255-additive',b'RL254-additive'),b'');self.original[name]=raw;(self.root/name).write_bytes(raw)
        for name in ['operational-plan-additions.js','evaluation-analyzer-additions.js','operational-plan-builder-addon.html']:shutil.copyfile(PACKAGE/name,self.root/name)
    def tearDown(self):self.tmp.cleanup()
    def test_only_one_real_hook_and_no_original_script_changes(self):
        self.assertEqual(installer.apply(self.root),2)
        for name,(_sha,script) in installer.EXPECTED.items():
            changed=(self.root/name).read_bytes();self.assertEqual(changed.replace(installer.hook(script),b''),self.original[name])
            old,new=scripts(self.original[name]),scripts(changed);self.assertEqual(new[:-1],old);self.assertEqual(new[-1][0]['src'],script+'?v=RL255-additive')
            self.assertEqual((self.root/Path(name).with_suffix('.pre-RL255-additive.html')).read_bytes(),self.original[name])
    def test_reapplication_is_idempotent(self):
        self.assertEqual(installer.apply(self.root),2);saved={n:(self.root/n).read_bytes() for n in installer.EXPECTED};self.assertEqual(installer.apply(self.root),0)
        for name in saved:self.assertEqual((self.root/name).read_bytes(),saved[name])
    def test_unreviewed_second_file_aborts_before_any_mutation(self):
        name='evaluation_operational_nafis_analyzer.html';(self.root/name).write_bytes(self.original[name]+b'\n<!-- changed -->');before={n:(self.root/n).read_bytes() for n in installer.EXPECTED}
        with self.assertRaises(ValueError):installer.apply(self.root)
        for name in before:self.assertEqual((self.root/name).read_bytes(),before[name])
        self.assertEqual(list(self.root.glob('*.pre-RL255-additive.html')),[])
    def test_check_does_not_write_or_create_backups(self):
        self.assertEqual(installer.apply(self.root,check=True),2)
        for name in self.original:self.assertEqual((self.root/name).read_bytes(),self.original[name])
        self.assertEqual(list(self.root.glob('*.pre-RL255-additive.html')),[])
    def test_previous_additive_hook_upgrades_without_duplicates(self):
        for name,(_sha,script) in installer.EXPECTED.items():
            raw=self.original[name];tag=installer.hook(script).replace(b'RL255-additive',b'RL254-additive')
            if name=='evaluation_operational_nafis_analyzer.html':updated=raw+tag
            else:
                at=raw.rindex(b'</body>');updated=raw[:at]+tag+raw[at:]
            (self.root/name).write_bytes(updated)
        self.assertEqual(installer.apply(self.root),2)
        for name,(_sha,script) in installer.EXPECTED.items():
            changed=(self.root/name).read_bytes();self.assertEqual(changed.count(installer.hook(script)),1);self.assertNotIn(b'?v=RL254-additive',changed)
            self.assertEqual(changed.replace(installer.hook(script),b''),self.original[name])
    def test_two_versions_are_rejected_before_any_mutation(self):
        name='interactive_operational_plan.html';script=installer.EXPECTED[name][1];tag=installer.hook(script);raw=self.original[name]+tag+tag.replace(b'RL255-additive',b'RL254-additive');(self.root/name).write_bytes(raw)
        with self.assertRaises(ValueError):installer.apply(self.root)
        self.assertEqual((self.root/name).read_bytes(),raw);self.assertEqual(list(self.root.glob('*.pre-RL255-additive.html')),[])
if __name__=='__main__':unittest.main()
