// View-only interaction state. Never put a pointer, an audio preference or a
// partially completed placement into a save or the simulation's random stream.
(()=>{
  'use strict';
  function soundtrack(notify){
    const button=$('musicSwitch'),key='genesis:meadow:music';
    const track=$('meadowMusic');
    track.volume=.36;
    let enabled=true,activated=false,failed=false,request=0;
    try{enabled=localStorage.getItem(key)!=='off'}catch(_){}
    function reflect(){
      button.setAttribute('aria-pressed',String(enabled&&!failed));
      const action=failed?'Повторить запуск музыки':enabled?'Выключить звук':'Включить звук';
      button.setAttribute('aria-label',action);button.title=action;
    }
    function pause(){request++;track.pause();$('panClink').pause()}
    function play(explicit=false){
      if(!activated||!enabled||document.hidden||!track.paused)return;
      const token=++request;
      track.play().then(()=>{if(token===request){failed=false;reflect()}}).catch(()=>{
        if(token!==request)return;
        failed=true;reflect();
        if(explicit)notify('Музыка недоступна. Коснитесь динамика, чтобы повторить');
      });
    }
    button.onclick=()=>{
      activated=true;enabled=failed||!enabled;failed=false;
      try{localStorage.setItem(key,enabled?'on':'off')}catch(_){}
      reflect();
      if(enabled)play(true);else pause();
    };
    function first(e){
      if(!e.isTrusted||button.contains(e.target)||activated&&!failed)return;
      activated=true;play();
    }
    document.addEventListener('pointerup',first,true);
    document.addEventListener('click',first,true);
    document.addEventListener('keydown',first,true);
    document.addEventListener('visibilitychange',()=>document.hidden?pause():play());
    window.addEventListener('pagehide',pause);
    window.addEventListener('pageshow',()=>play());
    reflect();
  }
  window.makeMeadow=({notify,text,closeSheet})=>{
    const map=$('world'),bar=$('quickGifts'),cancelBtn=$('giftCancel'),arena=$('arena');
    const tray=[0,48,49,5,47],buttons=[];
    let selection=null,pointer=null,ignore=null,help=true;
    const ghost=document.createElement('canvas'),spot=document.createElement('div');
    ghost.id='giftGhost';ghost.width=ghost.height=120;spot.id='giftSpot';
    for(const node of [ghost,spot]){node.setAttribute('aria-hidden','true');node.hidden=true;document.body.append(node)}
    const glyph=(canvas,i,prepared)=>{
      const c=canvas.getContext('2d'),size=canvas.width;
      c.clearRect(0,0,size,size);
      if(!prepared&&window.glade.item(c,i,size/2,size/2,size/33))return;
      c.textAlign='center';c.textBaseline='middle';c.font=Math.round(size*.7)+'px sans-serif';
      c.fillStyle='#fff';c.fillText(prepared==='pie'?'🥧':prepared?'🍲':types[i][1],size/2,size/2);
    };
    const label=pick=>pick.design?GenesisDiscoveries.title(pick.design):pick.object?GenesisFood.label(pick.object)||types[pick.i][0]:types[pick.i][0];
    const show=()=>{
      text('giftPrompt',selection?label(selection)+' · коснись места на поляне':
        help?'Ставь предметы и наблюдай за персонажем':'Перетащи вещь или выбери подарок');
      cancelBtn.hidden=!selection;
      arena.classList.toggle('choosing',!!selection);
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(!!selection&&!selection.object&&!selection.design&&selection.i===Number(b.dataset.gift))));
    };
    function clearPointer(){
      const old=pointer;pointer=null;
      ghost.hidden=spot.hidden=true;
      if(old&&old.source.hasPointerCapture?.(old.id))old.source.releasePointerCapture(old.id);
    }
    function cancel(){
      if(!pointer&&!selection)return false;
      clearPointer();selection=null;show();return true;
    }
    function select(pick){
      cancel();selection=pick;show();
      if($('snack').textContent==='Перемещение отменено')$('snack').hidden=true;
      const r=map.getBoundingClientRect();
      if(r.top<0||r.bottom>innerHeight-60)arena.scrollIntoView({block:'center'});
    }
    const choose=(i,design=null)=>select({i,design,world:s});
    function toggleGift(i){
      if(selection&&!selection.object&&!selection.design&&selection.i===i)cancel();else choose(i);
    }
    function commit(pick,x,y){
      if(s!==pick.world||!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>360||y>280)return;
      const name=label(pick);
      if(pick.object){
        const why=meadowMove(s,pick.object,x,y);
        if(why){notify(why);return}
        note('Новое место · '+name);
      }else if(pick.design){
        const why=GenesisDiscoveries.place(s,GenesisDiscoveries.key(pick.design),x,y);
        if(why){notify(why);return}
        note('Подарок по открытому рецепту · '+name);
      }else{
        if(!placeObject(s,pick.i,x,y)){notify('На поляне нет свободного места для подарка');return}
        lifeObjectKeys(s);GenesisFood.ensureIds(s);
        GenesisProvenance.gift(s,s.objects.at(-1));note('На поляне появился подарок · '+name);
      }
      if(!pick.design)window.GenesisBehavior?.offer(s,pick.object||s.objects.at(-1));
      help=false;show();draw(); // draw() checkpoints the change, including while paused
      if(saveProblem)notify(saveProblem);
    }
    function place(x,y){
      if(!selection)return false;
      const pick=selection;cancel();commit(pick,x,y);return true;
    }
    function inspect(box,o){
      const use=meadowOwners(s).get(o);
      if(use){
        const info=document.createElement('p');info.className='busyNote';
        info.textContent=use.label+' · перемещение недоступно';box.prepend(info);return;
      }
      const button=document.createElement('button');
      button.id='moveItem';button.className='primary full';button.textContent='Переместить на поляне';
      button.onclick=()=>{
        closeSheet();
        if(!s.objects.includes(o)){notify('Этого предмета уже нет на поляне');return}
        const busy=meadowOwners(s).get(o);
        if(busy){notify(busy.label);return}
        select({world:s,object:o,i:o.i});
      };
      box.prepend(button);
    }
    function pos(e){
      const r=map.getBoundingClientRect();
      if(!r.width||!r.height||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return null;
      return {x:(e.clientX-r.left)*360/r.width,y:(e.clientY-r.top)*280/r.height};
    }
    function begin(e){
      if(!e.isPrimary||e.button!==0||pointer)return;
      let pick;
      if(e.currentTarget===map){
        const p=pos(e);if(!p)return;
        if(selection)pick=selection;
        else{
          const d=o=>Math.hypot(o.x-p.x,o.y-p.y);
          const object=window.glade.ownerAt(p.x,p.y)||s.objects.filter(o=>d(o)<=15).sort((a,b)=>d(a)-d(b))[0];
          if(object)pick={world:s,i:object.i,object,busy:meadowOwners(s).get(object)};
        }
      }else pick={world:s,i:Number(e.currentTarget.dataset.gift)};
      pointer={id:e.pointerId,source:e.currentTarget,x:e.clientX,y:e.clientY,pick,drag:false};
      try{pointer.source.setPointerCapture(pointer.id)}catch(_){}
    }
    function motion(e){
      const p=pointer;if(!p||p.id!==e.pointerId)return;
      if(!p.drag&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<6)return;
      if(!p.pick){p.drag=true;return}
      if(!p.drag){
        p.drag=true;selection=null;show();
        if(p.pick.busy){notify(p.pick.busy.label);return}
        if(p.pick.object?.special){
          const c=ghost.getContext('2d');c.clearRect(0,0,120,120);
          window.GenesisCollection.paintItem(c,p.pick.object.special,60,60,4);
        }else glyph(ghost,p.pick.i,p.pick.object?.foodPrepared);
        ghost.hidden=false;
      }
      if(p.pick.busy)return;
      const here=pos(e);spot.hidden=!here;
      spot.style.transform='translate('+(e.clientX-13)+'px,'+(e.clientY-13)+'px)';
      ghost.style.transform='translate('+(e.clientX-23)+'px,'+(e.clientY-70)+'px)';
      ghost.style.opacity=here?'1':'.55';
    }
    function finish(e){
      if(!pointer||pointer.id!==e.pointerId)return;
      const p=pointer,here=pos(e);
      clearPointer();
      // Chrome can omit click immediately after a cancelled touch sequence.
      // Resolve the tap here and suppress only the matching compatibility click.
      ignore={source:p.source,id:p.id,when:e.timeStamp};
      if(!p.drag){
        if(p.source===map){if(here)window.activateGladePoint(here.x,here.y)}
        else toggleGift(p.pick.i);
        return;
      }
      if(!p.pick)return;
      if(!p.pick.busy&&here)commit(p.pick,here.x,here.y);
      else if(!here&&!p.pick.busy)notify('Перемещение отменено');
    }
    document.addEventListener('pointerdown',()=>{ignore=null},true);
    document.addEventListener('click',e=>{
      if(ignore&&e.timeStamp-ignore.when<700&&(e.detail>0||e.pointerType==='touch')&&
        (ignore.source.contains(e.target)||e.pointerId===ignore.id)){
        ignore=null;e.stopImmediatePropagation();e.preventDefault();
      }
    },true);
    for(const i of tray){
      const b=document.createElement('button'),art=document.createElement('canvas'),name=document.createElement('span');
      b.type='button';b.dataset.gift=i;
      name.textContent=types[i][0];art.width=art.height=96;art.setAttribute('aria-hidden','true');glyph(art,i);
      b.append(art,name);bar.append(b);buttons.push(b);
      b.onclick=()=>toggleGift(i);
    }
    for(const n of [map,...buttons]){
      n.addEventListener('pointerdown',begin);
      n.addEventListener('lostpointercapture',e=>{if(pointer?.id===e.pointerId)clearPointer()});
      n.addEventListener('contextmenu',e=>e.preventDefault());
    }
    document.addEventListener('pointermove',motion);
    document.addEventListener('pointerup',finish);
    document.addEventListener('pointercancel',e=>{if(pointer?.id===e.pointerId)clearPointer()});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
    window.addEventListener('pagehide',cancel);
    cancelBtn.onclick=cancel;
    soundtrack(notify);
    function reset(){
      cancel();ignore=null;help=true;show();
      $('settlementPanel').open=false;
      arena.classList.remove('dawn');
      if(s.tick<20&&originSolo(s)){void arena.offsetWidth;arena.classList.add('dawn')}
    }
    return {cancel,choose,place,inspect,reset};
  };
})();
