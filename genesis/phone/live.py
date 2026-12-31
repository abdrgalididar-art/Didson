"""End-to-end test for the short-lived API 35 emulator in GitHub Actions only."""
import json, os, pathlib, re, subprocess as sp, sys, time, xml.etree.ElementTree as ET, zipfile
assert os.environ.get('GITHUB_ACTIONS')=='true'
def adb(*args):
 return sp.check_output(['adb',*args],timeout=60).decode('utf8','replace').strip()
def shell(*args):
 return adb('shell',*args)
assert shell('getprop','ro.kernel.qemu')=='1'
out=pathlib.Path(os.environ['RUNNER_TEMP'])/'simulation'
out.mkdir(exist_ok=True)
def screenshot(n):
 (out/(n+'.png')).write_bytes(sp.check_output(['adb','exec-out','screencap','-p']))
def capture():
 result=shell('uiautomator','dump','/sdcard/g7.xml')
 if 'dumped' not in result:raise ET.ParseError(result[:120])
 tree=ET.fromstring(shell('cat','/sdcard/g7.xml'))
 # On the first AVD boot, Launcher can stall while changing resolution.
 # Only acknowledge the Wait button of that system dialog, on this emulator.
 if any('Pixel Launcher isn' in x.get('text','') for x in tree.iter('node')):
  for x in tree.iter('node'):
   if x.get('text')=='Wait':
    a,b,c,d=map(int,re.findall(r'\d+',x.get('bounds')))
    print('Waiting for Pixel Launcher',flush=True)
    shell('input','tap',str((a+c)//2),str((b+d)//2))
    time.sleep(3)
    raise ET.ParseError('launcher busy')
 return tree
def find(text,swipe=False,tries=10):
 missed=0
 for i in range(tries):
  try:
   tree=capture()
  except ET.ParseError:
   time.sleep(1)
   continue
  for n in tree.iter('node'):
   t=n.get('text','')+' '+n.get('content-desc','')
   if text.lower() in t.lower() and n.get('enabled')=='true':
    a,b,c,d=map(int,re.findall(r'\d+',n.get('bounds')))
    if d<=b or c<=a:continue
    print('FOUND',text,t[:80],flush=True)
    return str((a+c)//2),str((b+d)//2)
  missed+=1
  if swipe and missed in [2,4,7]:shell('input','swipe','485','1670','485','980','440')
  time.sleep(1)
 raise RuntimeError('Not visible: '+text)
def tap(text,**opts):
 x,y=find(text,**opts)
 shell('input','tap',x,y)
 time.sleep(.85)
def launch(name,kind):
 print('START',shell('am','start','-W','-n',name+'/.MainActivity')[-190:])
 time.sleep(7)
 find('Верфь EGO',swipe=True)
 screenshot(kind+'-main')
 tap('Верфь EGO',swipe=True)
 time.sleep(.8)
 screenshot(kind+'-dock')
def drive():
 print('CPU',shell('getprop','ro.product.cpu.abilist'))
 time.sleep(12)
 shell('wm','size','1080x2160');shell('wm','density','380');shell('input','keyevent','82')
 time.sleep(8)
 signed=os.environ.get('GENESIS_SIGNED')=='1'
 path=out.parent/'release/EGO-Genesis-700.0.apk' if signed else 'genesis/app/build/outputs/apk/debug/app-debug.apk'
 print(adb('install','-t',str(path)),flush=True)
 launch('org.didson.genesis','android')
 find('В игре №2')
 tap('Запустить EGO',swipe=True)
 time.sleep(3);screenshot('compile')
 find('Сохранить APK',swipe=True,tries=9)
 screenshot('signed')
 apk=out/'local.apk'
 if signed:
  tap('Сохранить APK',swipe=True)
  time.sleep(3)
  screenshot('save-dialog')
  for i in range(8):
   try:tree=capture()
   except ET.ParseError:continue
   buttons=[n for n in tree.iter('node') if n.get('text','').lower() in ['save','сохранить'] and n.get('enabled')=='true' and 'documentsui' in n.get('package','')]
   if buttons:break
   time.sleep(1)
  else:raise AssertionError('Android file chooser not ready')
  a,b,c,d=map(int,re.findall(r'\d+',buttons[0].get('bounds')))
  shell('input','tap',str((a+c)//2),str((b+d)//2))
  time.sleep(4)
  screenshot('exported')
  print(adb('pull','/sdcard/Download/Genesis-Branch.apk',str(apk)),flush=True)
  print('PHONE_EXPORTED_APK',apk.stat().st_size,flush=True)
 else:
  apk.write_bytes(sp.check_output(['adb','exec-out','run-as','org.didson.genesis','cat','files/branch.apk']))
 buildtools=pathlib.Path(os.environ['ANDROID_HOME'])/'build-tools'/'35.0.0'
 sp.run([buildtools/'apksigner','verify','--verbose',apk],check=True)
 with zipfile.ZipFile(apk) as z:
  assert not z.testzip()
  data=z.read('assets/ui/ego-dispatch.js')
  assert b'revision:3,' in data
  assert 'assets/shell.bin' not in z.namelist()
  for item in z.namelist():
   if item.startswith('assets/') and item!='assets/ui/ego-dispatch.js':
    assert z.read(item)==(pathlib.Path('genesis')/item[7:]).read_bytes(),item
  (out/'phone-dispatch.js').write_bytes(data)
 sp.run(['node','-e',"""const assert=require("node:assert/strict"),Y=require('./genesis/ui/ego-shipyard.js'),p=require('./genesis/ui/ego-dispatch.js');
  const out=Y.evolve(p,Y.profile(),7001).report;
  assert(out.accepted);assert.equal(require('fs').readFileSync(process.argv[1],'utf8'),Y.source(out.next));""",out/'phone-dispatch.js'],check=True)
 print('PHONE_NEURAL_SOURCE_MATCH')
 print(adb('install',str(apk)))
 launch('org.didson.genesis.seed','branch')
 find('В игре №3')
 find('ВЕТКА И ОСНОВНАЯ ИГРА')
 print('PHONE_GENESIS_CHILD_RUNNING')
 apk.unlink()
def probe():
 time.sleep(5)
 screenshot('probe'+sys.argv[2])
 find('GENESIS 1 AFTER START' if sys.argv[2]=='1' else 'GENESIS 2 AFTER 1',tries=12)
 print('PHONE_CODE_ACTIVE')
try:
 if '--probe' in sys.argv:probe()
 else:drive()
except Exception:
 screenshot('error')
 try:
  print('VISIBLE',[(n.get('text') or n.get('content-desc') or '')[:76] for n in capture().iter('node') if n.get('text') or n.get('content-desc')][:42])
 except Exception:pass
 print(adb('logcat','-d','-s','GenesisBuild:E','AndroidRuntime:E','chromium:W')[-3000:])
 raise
