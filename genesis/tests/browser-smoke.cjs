// Exercise the shipped UI inside a narrow, same-origin frame. No test hooks in the APK.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {execFile}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const version=fs.readFileSync(path.join(root,'app/build.gradle'),'utf8').match(/versionName '([^']+)'/)[1];

function verify(version){
  const report=document.querySelector('output'),frame=document.querySelector('iframe');
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const failures=[];
  let phase=0,saved;
  window.reportErrorInGame=message=>failures.push(message);
  frame.onload=()=>{
    try{
      const w=frame.contentWindow,d=w.document,find=q=>d.querySelector(q);
      const state=()=>JSON.parse(w.exportWorld()).world;
      const click=q=>{
        const control=find(q);
        check(control&&control.getClientRects().length&&!control.disabled,'Unreachable '+q);
        control.click();
        check(!failures.length,failures.join(', '));
      };
      check(!failures.length,failures.join(', '));
      check(d.title==='EGO Genesis '+version&&find('.build').innerText===version,'Incorrect header');
      check(typeof w.onWorldFrame==='function'&&find('#time').textContent,'Shell startup');
      const map=find('#world'),panel=find('#settlementPanel'),bar=find('#quickGifts');
      const openBoard=()=>{if(!panel.open)click('#settlementPanel > summary')};
      const point=(x,y)=>{const r=map.getBoundingClientRect();return {clientX:r.left+x*r.width/360,clientY:r.top+y*r.height/280}};
      const tap=(x,y)=>map.dispatchEvent(new w.MouseEvent('click',{bubbles:true,...point(x,y)}));
      const gifts=[...bar.children];
      check(!panel.open&&gifts.map(b=>b.dataset.gift).join()==='0,48,49,5,47','Quick gifts or collapsed panel');
      check(w.scrollY===0&&map.getBoundingClientRect().top>0&&map.getBoundingClientRect().height>200&&
        gifts.every(b=>{const r=b.getBoundingClientRect();return r.width>=48&&r.top>=map.getBoundingClientRect().bottom&&r.bottom<find('nav').getBoundingClientRect().top&&r.left>=0&&r.right<=w.innerWidth}),'Map and all five gifts above navigation');
      check(d.documentElement.scrollWidth<=w.innerWidth+1,'Meadow horizontal overflow');
      if(phase===0){
        check(find('#giftPrompt').textContent==='Ставь предметы и наблюдай за персонажем','Welcome prompt');
        check(find('#musicSwitch').getAttribute('aria-pressed')==='true','Music default');
        click('#musicSwitch');
        check(find('#musicSwitch').getAttribute('aria-pressed')==='false','Mute');
        check(state().life.origin.active&&state().life.origin.joined===null&&find('#residentCount').textContent==='1','Solo startup');
        check(find('#originStatus').textContent.includes('Один основатель'),'Solo status');
        click('[data-speed="1"]');
        for(let i=0;i<40&&!state().life.origin.solo.last;i++)w.clockPulse();
        const observation=state().life.origin.solo.last;
        check(observation?.type===48&&find('#taskA').textContent==='Изучил ложку','Actual first observation');
        check(find('#focusAction').textContent==='A · Изучил ложку'&&find('#focusMoment').dataset.phase==='result','Contact caption');
        const observed=JSON.stringify(state().life.behavior);
        click('#focusMoment');
        check(!find('#observedSheet').hidden&&find('#observedSheet .momentRow b').textContent==='Изучил ложку','Completed actions sheet');
        click('#close');
        check(observed===JSON.stringify(state().life.behavior),'Viewing a result cannot teach it twice');
        const occupied=state().objects.find(o=>o.i===observation.type);
        tap(occupied.x-21,occupied.y-6);
        check(!find('#moveItem')&&find('#inspectSheet .busyNote')?.textContent.includes('A · изучает'),'Tap a real owner marker');
        click('#close');
        openBoard();click('#openColony');check(d.querySelectorAll('.colonyItem').length===1,'Only one resident');click('#close');
        const count=state().objects.length;click('#addObject');click('#controls button:nth-child(49)');
        check(state().objects.length===count,'A pending gift is not a new item');tap(200,200);
        const gift=state().objects.at(-1);check(state().objects.length===count+1&&gift.i===48&&Math.abs(gift.x-200)<2&&Math.abs(gift.y-200)<2,'Solo tap placement');
        check(state().life.provenance.items[gift.provenanceId]?.origin.kind==='gift','Solo gift provenance');
        click('[data-gift="5"]');click('#giftCancel');
        click('[data-gift="5"]');check(w.goBackGenesis()&&find('#giftCancel').hidden,'Android back cancels placement');
        check(state().objects.length===count+1,'Cancelled gifts cannot duplicate');
        click('[data-speed="8"]');
        for(let n=0;n<90&&state().life.origin.joined===null;n++)w.clockPulse();
        check(state().life.origin.joined!==null&&find('#residentCount').textContent==='2','Real arrival on origin map');
        check(['notice','approach'].includes(find('#focusMoment').dataset.meeting),'Visible second resident greeting');
        const arrival=state().objects.length;
        click('[data-gift="49"]');tap(240,116);
        const pan=state().objects.at(-1);
        check(state().objects.length===arrival+1&&pan.i===49&&Math.abs(pan.x-240)<2&&Math.abs(pan.y-116)<2,'Placement after actual arrival');
        click('[data-speed="1"]');
        click('#openData');click('#reset');click('[data-new="garden"]');
        check(!state().life.origin&&find('#residentCount').textContent==='2','Separate classic world');
        check(state().life.community&&find('#originStatus').textContent.includes('Наблюдаем за связями'),'Classic relationships enabled');
      }
      check(!panel.open,'Settlement panel resets on world change');
      openBoard();
      check(find('#lifeBoard').getClientRects().length&&find('#lifeBirth').textContent.includes('рождения'),'Live board visible');
      check(find('#lifeBoard').getBoundingClientRect().top>bar.getBoundingClientRect().bottom,'Life board below gifts');
      check(find('#lifeStock').textContent.includes('Фонд')&&find('#lifeWork').textContent.includes('Сырьё'),'Real stock and work');
      check(find('#vocationsDetails').getClientRects().length&&find('#vocationsReport').textContent.includes('Доставка')&&find('#vocationsReport').textContent.includes('Деревья')&&find('#vocationsReport').textContent.includes('Материалы')&&find('#vocationsReport').textContent.includes('Уроки мастеров')&&find('#vocationsReport').textContent.includes('Личный резерв')&&find('#vocationsReport').textContent.includes('Эволюция мастерских')&&find('#vocationsReport').textContent.includes('Сезон')&&find('#vocationsReport').textContent.includes('История с такта')&&find('#vocationsReport').textContent.includes('аванпосты')&&find('#vocationsReport').textContent.includes('Логистика')&&find('#vocationsReport').textContent.includes('Совет')&&find('#vocationsReport').textContent.includes('Цепочки')&&find('#vocationsReport').textContent.includes('Долгие цели')&&find('#vocationsReport').textContent.includes('Региональные знания')&&find('#vocationsReport').textContent.includes('Диагностика')&&find('#vocationsReport').textContent.includes('Саморазвитие'),'Experience and resource provenance board');
      check(find('#workshopDetails').getClientRects().length&&find('#workshopDiagnostic').textContent.includes('мастерской'),'Workshop diagnostic visible');
      if(phase===0){
        click('#pause');
        const initial=state();
        click('#single');click('#addObject');click('#controls button:nth-child(27)');
        check(state().objects.length===initial.objects.length,'Classic mode waits for a location');
        tap(170,225);
        check(Math.abs(state().objects.at(-1).x-170)<2&&Math.abs(state().objects.at(-1).y-225)<2,'Classic placement coordinates');
        check(state().objects.length===initial.objects.length+1&&state().tick===initial.tick+1,'Gift or single step');
        const gift=state().objects.at(-1);check(state().life.provenance.items[gift.provenanceId]?.origin.kind==='gift','Gift provenance');
        saved=w.exportWorld();
        click('#openColony');
        check(d.querySelectorAll('.colonyItem').length===2,'Founder cards');
        click('.colonyItem summary');click('#close');
        check(saved===w.exportWorld(),'Inspection changed the world');
        click('#openData');
        check(find('.version').innerText.includes(version),'Settings version');
        check(w.persistWorld(),'Local save');
        phase++;w.location.reload();return;
      }
      check(find('#musicSwitch').getAttribute('aria-pressed')==='false','Music preference survived restart');
      const id=JSON.parse(saved).world.objects.at(-1).provenanceId;
      check(state().objects.length===JSON.parse(saved).world.objects.length&&state().objects.filter(o=>o.provenanceId===id).length===1,'No clone after reload');
      check(state().tick===JSON.parse(saved).world.tick&&!find('#single').hidden,'Paused restart');
      check(!w.importWorld('invalid')&&w.importWorld(saved),'Import');
      const base=state().tick;
      click('[data-speed="8"]');w.clockPulse();click('#pause');
      check(state().tick===base+8,'Clock speed');
      // Deterministic integration fixture for crowded map markers and the live report.
      const data=JSON.parse(saved),world=data.world,life=world.life;
      world.tick=240;
      life.population.members=[{id:'C1',generation:1,parent:'A',born:200,x:150,y:120}];
      life.population.history=[{kind:'birth',id:'C1',parent:'A',generation:1,tick:200}];life.population.births=1;
      life.population.civic.buildings=[{kind:'store',x:150,y:120,condition:.9,tick:199}];
      const ids=[101,102,103];
      [3,25,30].forEach((i,k)=>world.objects.push({uid:ids[k],i,x:150,y:120}));
      world.craftTools=[{creator:'A',tick:175,x:150,y:120,condition:.8,ids}];
      life.community.groups=[{id:'G7',members:['A','B','C1'],formed:230,last:240}];
      life.community.events=[
        {tick:240,kind:'join',group:'G7',actors:['A','B','C1'],member:'C1',reason:'cooperation'},
        {tick:234,kind:'lesson',actors:['A','B'],from:'B',to:'A',reason:'practice'}];
      check(w.importWorld(JSON.stringify(data)),'Population fixture');
      const relations=find('#originStatus').textContent;
      check(relations.includes('C1 присоединился к группе G7')&&relations.includes('B научил A'),'Group membership and real lesson direction');
      check(find('#residentCount').textContent==='3'&&find('#lifeLatest').textContent.includes('C1'),'Live lineage and verified event');
      check(find('#lifeTasks').textContent.includes('C1'),'Descendant current task');
      check(find('#populationBrief').textContent==='3 жителя · 1 группа','Compact facts');
      openBoard();click('#residentPlans summary');w.onWorldFrame();
      check(find('#planList').textContent.includes('C1')&&find('#planTally').textContent.includes('в работе'),'Resident goals visible');
      check(d.documentElement.scrollWidth<=d.documentElement.clientWidth+2,'Goals on a narrow screen');
      click('#residentPlans summary');
      check(d.documentElement.scrollWidth<=d.documentElement.clientWidth+2,'Narrow layout has horizontal overflow');
      click('#openColony');
      check(d.querySelectorAll('.colonyItem').length===5,'All colony cards');
      check(find('#inspectSheet').textContent.includes('Личность:')&&find('#inspectSheet').textContent.includes('Память:'),'Descendant mind visible');
      check(find('#inspectSheet').textContent.includes('Свои опыты:'),'Descendant experiments visible');
      check(find('#inspectSheet').textContent.includes('Отношения:'),'Descendant relationships visible');
      check(find('#inspectSheet').textContent.includes('Словарь:'),'Descendant language visible');
      check(find('#inspectSheet').textContent.includes('Освоение местности:'),'Descendant adaptation visible');
      click('#close');
      const canvas=find('#world'),rect=canvas.getBoundingClientRect();
      canvas.dispatchEvent(new w.MouseEvent('click',{bubbles:true,clientX:rect.left+rect.width*150/360,clientY:rect.top+rect.height*120/280}));
      check(d.querySelectorAll('.colonyItem').length===3,'Overlapping map hit targets');
      click('#close');
      for(const [selector,view] of [['#openLab','lab'],['#openTown','town'],['#openChronicle','span'],['[data-tab=mind]','mind'],['[data-tab=history]','history'],['[data-tab=talk]','talk']]){
        click(selector);check(!find('[data-view='+view+']').hidden,'Navigation '+view);
        if(view==='lab'){click('#stores summary');check(find('#stockStats').textContent.includes('Общий фонд'),'Stock details')}
        click('[data-tab=home]');
      }
      check(find('#warning').hidden&&!failures.length,'Runtime warnings '+failures.join(', '));
      report.textContent='GENESIS_UI_OK '+version;
    }catch(err){report.textContent='FAIL '+err.message+' '+err.stack}
  };
  frame.src='/index.html';
}
const wrapper='<!doctype html><meta charset="utf-8"><output>testing</output><iframe width="384" height="840"></iframe><script>('+verify.toString()+')('+JSON.stringify(version)+')</script>';
const server=http.createServer((req,res)=>{
  if(req.url==='/')return res.writeHead(200,{'Content-Type':'text/html'}).end(wrapper);
  const name=req.url.slice(1);
  if(!/^(?:index\.html|ui\/[a-z]+(?:-[a-z]+)*\.(?:js|css|ogg))$/.test(name))return res.writeHead(404).end();
  const file=path.join(root,name);
  if(!fs.existsSync(file))return res.writeHead(404).end();
  if(name.endsWith('.ogg'))return res.writeHead(200,{'Content-Type':'audio/ogg'}).end(fs.readFileSync(file));
  const type={'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(name)];
  let body=fs.readFileSync(file,'utf8');
  if(name==='index.html')body=body.replace('<head>',"<head><script>addEventListener('error',e=>parent.reportErrorInGame(e.message))</script>");
  res.writeHead(200,{'Content-Type':type+';charset=utf-8'}).end(body);
});
server.listen(0,'127.0.0.1',()=>{
  const profile=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'genesis-ui-'));
  execFile(process.env.CHROME_BIN||'google-chrome',['--headless','--disable-dev-shm-usage','--disable-background-networking','--no-first-run','--disable-gpu','--user-data-dir='+profile,'--virtual-time-budget=8000','--dump-dom','http://127.0.0.1:'+server.address().port+'/'],{timeout:45000},(err,out,stderr)=>{
    server.close();
    fs.rmSync(profile,{recursive:true,force:true,maxRetries:3});
    const result=out.match(/<output>([^<]*)<\/output>/)?.[1];
    if(err||result!=='GENESIS_UI_OK '+version){
      console.error(result||'No test result',err?.message||'',stderr.slice(-900));
      process.exitCode=1;
    }else console.log(result,'384px, quick tray, mute/restart, arrival, gift coordinates, speed, import, colony, map, tabs');
  });
});
