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
 # Dismiss only the frozen home screen on the disposable CI emulator. Never close the game.
 if any('Pixel Launcher isn' in x.get('text','') for x in tree.iter('node')):
  for x in tree.iter('node'):
   if x.get('text')=='Close app' and x.get('package')=='android':
    a,b,c,d=map(int,re.findall(r'\d+',x.get('bounds')))
    print('AVD home screen unresponsive. Closing the frozen launcher.',flush=True)
    shell('input','tap',str((a+c)//2),str((b+d)//2))
    time.sleep(3)
    raise ET.ParseError('launcher busy')
 return tree
def find(text,swipe=False,tries=10):
 # Reports above the switch vary with real discoveries and online sources.
 # Scroll by less than a screen at a time until the requested control is on screen.
 report=swipe and text in ('Как учатся жители','Включить поиск','Выключить поиск','Обучение на походах')
 if report:tries=max(tries,15)
 missed=0
 for i in range(tries):
  try:
   tree=capture()
  except (ET.ParseError,sp.CalledProcessError,sp.TimeoutExpired):
   time.sleep(1)
   continue
  for n in tree.iter('node'):
   t=n.get('text','')+' '+n.get('content-desc','')
   if text.lower() in t.lower() and n.get('enabled')=='true':
    a,b,c,d=map(int,re.findall(r'\d+',n.get('bounds')))
    if d<=b or c<=a:continue
    if report and (b+d)//2>=1880:break
    # WebView exposes clipped cards in the accessibility tree even when the
    # fixed bottom tabs intercept their centre on the 1080x2160 emulator.
    if swipe and text in ('Разум EGO','Выключить поиск','Включить поиск','Кто здесь?','Изобретения','Автосборка EGO','Школа мастеров','Цена решения','APK №2 готов','Сборка на телефоне') and (b+d)//2>=1880:
     print('SCROLL_ABOVE_NAV',text,b,d,flush=True)
     shell('input','swipe','490','1660','490','1220','560')
     time.sleep(1)
     break
    print('FOUND',text,t[:80],flush=True)
    return str((a+c)//2),str((b+d)//2)
  missed+=1
  if report:
   shell('input','swipe','485','1650','485','960','570')
  elif swipe and missed in [2,4,7]:shell('input','swipe','485','1670','485','980','440')
  time.sleep(1)
 raise RuntimeError('Not visible: '+text)
def tap(text,**opts):
 x,y=find(text,**opts)
 shell('input','tap',x,y)
 time.sleep(.85)
PARENT='org.didson.genesis.practice'
def start_app(name):
 component=name+('/org.didson.genesis.MainActivity' if name==PARENT else '/.MainActivity')
 print('START',shell('am','start','-W','-n',component)[-190:],flush=True)
 time.sleep(7)
def wait_download(edition):
 for i in range(160 if edition==2 else 130):
  try:
   if 'Genesis-1200-source.zip' in shell('ls','/sdcard/Download/Genesis/'):
    for filename,ext in [('Genesis-1200-world.apk','apk'),('Genesis-1200-source.zip','zip')]:
     adb('pull','/sdcard/Download/Genesis/'+filename,str(out/('world'+str(edition)+'.'+ext)))
    with zipfile.ZipFile(out/('world'+str(edition)+'.zip')) as src:
     if ('android:versionName="1200.3.'+str(edition)+'"').encode() in src.read('AndroidManifest.xml'):return
  except (sp.CalledProcessError,zipfile.BadZipFile,KeyError):pass
  if i in [5,21,40]:
   screenshot('progress'+str(i))
   try:capture()
   except Exception:pass
  time.sleep(2)
 raise RuntimeError('No automatic output in Download/Genesis')
def check(edition):
 import hashlib
 apk=out/('world'+str(edition)+'.apk')
 code=out/('world'+str(edition)+'.zip')
 tools=pathlib.Path(os.environ['ANDROID_HOME'])/'build-tools'/'35.0.0'
 sp.run([tools/'apksigner','verify','--verbose',apk],check=True)
 badging=sp.check_output([tools/'aapt','dump','badging',apk]).decode()
 print(badging.splitlines()[0],flush=True)
 assert "name='org.didson.genesis.orbit'" in badging and "versionCode='"+str(120003+edition)+"'" in badging and 'uses-permission:' not in badging
 with zipfile.ZipFile(apk) as z,zipfile.ZipFile(code) as src:
  assert not z.testzip() and not src.testzip()
  ai={x for x in z.namelist() if x.startswith('assets/')}
  assert set(z.namelist())-ai=={'classes.dex','AndroidManifest.xml'}
  assert set(src.namelist())-ai=={'MainActivity.smali','AndroidManifest.xml'}
  assert 'assets/ui/ego-genome.js' in ai and 'assets/ui/world800.js' in ai and 'assets/shell.bin' not in ai
  # These three files are newly generated, not rewrites of base modules.
  plan=json.loads(z.read('assets/ui/world800.js').decode().split('const plan=')[1].split(';\n')[0])
  assert plan['edition']==edition
  for module,compiled,field in [('ego-school','school1000','school'),('ego-crafts','devices900','crafts')]:
   expected=sp.check_output(['node','-e','process.stdout.write(require("./genesis/ui/'+module+'.js").source(JSON.parse(process.argv[1])))',json.dumps(plan[field])])
   assert expected==z.read('assets/ui/'+compiled+'.js')
  print('PHONE_PROGRAMS_MATCH',edition,flush=True)
  school=z.read('assets/ui/school1000.js')
  assert b'function ordinary(x)' in school and b'function shortage(x)' in school
  print('PHONE_SCHOOL',edition,hashlib.sha256(school).hexdigest(),flush=True)
  rules=z.read('assets/ui/devices900.js')
  assert b'function device1(' in rules and b'cell.commit(' in rules
  if edition==2:
   assert b'function device2(' in rules
   with zipfile.ZipFile(out/'world1.apk') as old:
    original=old.read('assets/ui/devices900.js').split(b'globalThis.Devices900=')[0]
    assert rules.startswith(original)
  print('PHONE_CODE',edition,hashlib.sha256(rules).hexdigest(),flush=True)
  for item in ai:
   assert src.read(item)==z.read(item)
   if item.endswith(('.js','.css','.html')) and item not in ('assets/ui/world800.js','assets/ui/devices900.js','assets/ui/school1000.js'):
    assert z.read(item)!=(pathlib.Path('genesis')/item[7:]).read_bytes(),item
  assert b'Lorg/didson/genesis/orbit/MainActivity;' in z.read('classes.dex')
  for obj in ['classes.dex','AndroidManifest.xml']:
   print('PHONE_NEW_FILE',edition,obj,hashlib.sha256(z.read(obj)).hexdigest(),flush=True)
  print('PHONE_SOURCE_OK',len(ai),apk.stat().st_size,flush=True)
  return z.read('classes.dex')
# Accessibility waits for an idle window. The gears animate even with the game
# clock stopped. Read the active tab in the rendered frame on this disposable
# 1080x2160 test device and verify that the highlight follows the tap.
def active_tab(tab):
 import struct
 for attempt in range(3):
  time.sleep(.85)
  frame=sp.check_output(['adb','exec-out','screencap'],timeout=20)
  w,h,fmt=struct.unpack_from('<III',frame)
  start=len(frame)-w*h*4
  assert (w,h)==(1080,2160) and 0<=start<512,(w,h,fmt,start)
  def marked(x,y):
   i=start+4*(y*w+x)
   rgb=frame[i:i+3]
   return all(abs(x-y)<9 for x,y in zip(rgb,[157,229,198]))
  rows=[y for y in range(990,1510,4) if marked(134+tab*328,y) and marked(270+tab*328,y) and not marked(134+((tab+1)%3)*328,y)]
  if len(rows)>=9:
   cy=(rows[0]+rows[-1])//2
   print('JOURNAL_TAB',tab,cy,flush=True)
   return cy
 raise RuntimeError('Tab highlight missing '+str(tab))

def journal():
 y=active_tab(0)
 screenshot('devices')
 shell('input','tap','535',str(y))
 y=active_tab(1)
 screenshot('scheme')
 shell('input','tap','860',str(y))
 active_tab(2)
 screenshot('functions')
 # Return button in the top left of the non-scrolling header.
 shell('input','tap','154','190')
 time.sleep(1)
 print('PHONE_VISIBLE_INVENTIONS',flush=True)


def play_contact():
 # Use only visible controls in the signed app on the temporary CI emulator.
 # The clock resumes automatically at 8x and freezes on each new observation.
 assert os.environ.get('GENESIS_SIGNED')=='1'
 tap('Пауза',swipe=True)
 tap('Кто здесь?',swipe=True)
 find('Оставить яблоко')
 screenshot('contact-start')
 tap('Оставить яблоко')
 tap('Наблюдать')
 tap('Яблоко там же',tries=28)
 tap('Наблюдать')
 find('Яблоко у знака',tries=42)
 screenshot('contact-sign')
 tap('Яблоко у знака')
 find('Совпадение?')
 screenshot('contact-first')
 tap('Наблюдать')
 tap('Яблоко у знака',tries=45)
 find('Кто-то меня видит')
 screenshot('contact-second')
 print('PHONE_OBSERVED_TWO_ANSWERS',flush=True)
 tap('К карте')
 time.sleep(2)
 shell('am','force-stop',PARENT)
 start_app(PARENT)
 tap('Кто здесь?',swipe=True)
 find('Кто-то меня видит')
 screenshot('contact-reopened')
 print('PHONE_CONTACT_REOPENED',flush=True)

def drive():
 print('CPU',shell('getprop','ro.product.cpu.abilist'),flush=True)
 time.sleep(10);shell('wm','size','1080x2160');shell('wm','density','380');shell('input','keyevent','82');time.sleep(6)
 signed=os.environ.get('GENESIS_SIGNED')=='1'
 path=out.parent/'release/EGO-Genesis-1200.3.apk' if signed else 'genesis/app/build/outputs/apk/debug/app-debug.apk'
 print(adb('install','-t',str(path)),flush=True)
 start_app(PARENT)
 if os.environ.get('GENESIS_PLAY')=='1':return play_contact()
 wait_download(1)
 find('Автосборка EGO',swipe=True)
 screenshot('automatic')
 print('PHONE_AUTONOMOUS_BEFORE_TAP',flush=True)
 first=check(1)
 # Keep the live journal from updating while UIAutomator reads its accessibility tree.
 # The first release has already been produced. A speed button resumes real simulation.
 tap('Пауза',swipe=True)
 print('PHONE_FREEZE_FOR_INSPECTION',flush=True)
 tap('Разум EGO',swipe=True)
 find('Цель EGO',swipe=True)
 screenshot('initiative')
 find('Как учатся жители',swipe=True)
 screenshot('field-learning')
 print('PHONE_FIELD_LEARNING_VISIBLE',flush=True)
 tap('Выключить поиск',swipe=True)
 find('Включить поиск',swipe=True)
 tap('Включить поиск',swipe=True)
 find('Выключить поиск',swipe=True)
 print('PHONE_LEARNING_TOGGLE_OK',flush=True)
 find('Обучение на походах',swipe=True)
 screenshot('learning')
 tap('Карта',swipe=True)
 tap('Изобретения',swipe=True)
 journal()
 tap('Школа мастеров',swipe=True)
 find('Код EGO',swipe=True)
 screenshot('school')
 tap('Код EGO',swipe=True)
 find('Обычный день',swipe=True)
 screenshot('school-formula')
 tap('Дефицит',swipe=True)
 find('school1000.js',swipe=True)
 screenshot('school-code')
 shell('input','swipe','520','535','520','1840','350')
 time.sleep(1)
 tap('К карте')
 print('PHONE_SCHOOL_VISIBLE',flush=True)
 tap('Цена решения',swipe=True)
 find('+120 дн.')
 screenshot('decision')
 tap('+30 дн.')
 find('Проверка продолжается')
 screenshot('first-month')
 tap('К карте')
 print('PHONE_FUTURES_VISIBLE',flush=True)
 tap('Кто здесь?',swipe=True)
 find('Оставить яблоко',swipe=True)
 screenshot('contact')
 tap('К карте')
 print('PHONE_CONTACT_VISIBLE',flush=True)
 tap('Автосборка EGO',swipe=True)
 find('К миру')
 find('APK №1 готов')
 screenshot('source')
 tap('Проверить сборку')
 find('Оптимизировано файлов',swipe=True)
 screenshot('details')
 try:
  values=[x.get('text','') for x in capture().iter('node') if 'Оптимизировано файлов' in x.get('text','')]
  if values:print('ON_DEVICE_OPTIMIZATION',values[0][:230].replace('\n',' '),flush=True)
 except (ET.ParseError,sp.CalledProcessError,sp.TimeoutExpired):pass
 shell('input','swipe','520','640','520','1750','300')
 time.sleep(1)
 tap('Проверить сборку')
 if signed:
  shell('input','swipe','520','640','520','1750','320')
  time.sleep(.8)
  tap('К миру')
  tap('60×')
  print('PHONE_WAIT_NEXT_WITHOUT_BUILD_BUTTON',flush=True)
 else:tap('Собрать следующую версию',swipe=True)
 wait_download(2)
 if signed:
  tap('Пауза',swipe=True)
  find('APK №2 готов',swipe=True)
  screenshot('second')
  tap('Школа мастеров',swipe=True)
  find('Практика')
  screenshot('school-result')
  tap('Жители')
  find('Журнал школы',swipe=True)
  screenshot('students')
  shell('input','swipe','510','540','510','1850','320')
  time.sleep(.9)
  tap('К карте')
  tap('Автосборка EGO',swipe=True)
  find('К миру')
  find('APK №2 готов')
  screenshot('receipt2')
 else:
  screenshot('second')
 second=check(2)
 assert first!=second
 for i in (1,2):
  print(adb('install','-r',str(out/('world'+str(i)+'.apk'))),flush=True)
  start_app('org.didson.genesis.orbit')
  find('Мир №'+str(i),swipe=True)
  screenshot('branch'+str(i))
  tap('Сборка на телефоне',swipe=True)
  find('Работает новая программа')
  screenshot('inspect'+str(i))
  print('PHONE_CHILD_LIVE',i,flush=True)
 print('PHONE_GENESIS_REBUILD_OK',flush=True)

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
 print(adb('logcat','-d','-s','GenesisBuild:V','AndroidRuntime:E','chromium:W')[-3000:])
 raise
