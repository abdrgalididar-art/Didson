// Visible game only. Search terms are composed from the limited public lexicon.
// Outside text proposes experiments; no content is executed, copied to a prompt
// or used as a training label. The caller gates rate and user permission.
(function(root){
'use strict';
const endpoint='https://ru.wikipedia.org/w/api.php';
const words=['лоза','кора','тростник','дерево','глина','ткань'];
const nouns=['лозы','коры','тростника','дерева','глины','ткани'];
const lex=[/(?:^|[^а-я])(?:лоз[аыуеой]|ивов|ивняк|пруть)/,/берест|(?:^|[^а-я])кор[ауыое](?:$|[^а-я])/,/тростник|камыш/,/деревян|древесин|дерев[аоу]|дощат/,/глинян|(?:^|[^а-я])глин[аеыу]|керамик/,/(?:^|[^а-я])ткан[ьиоея]|полотн|мешковин/];
const terms=[['корзина','переноска продуктов','плетёная корзина'],['сосуд для воды','кувшин','переноска воды']];
const context=[/корзин|плетен|продовольств|грибов|ягод|кузов|лукошк/,/жидкост|сосуд|емкост|вод[аыуео]|кувшин/];
// Short notes from the project team's reading. Never presented as a live hit.
const shelf=[
 [{title:'Корзина',extract:'Для плетения корзин используют лозу, а также бересту.'},
  {title:'Кузов (корзина)',extract:'Береста подходит для плетёного кузова для переноски ягод.'}],
 [{title:'Кувшин',extract:'Один из материалов для сосудов с водой — глина.'},
  {title:'Туес',extract:'Берестяной сосуд с деревянным дном может служить ёмкостью для жидкости.'}]
];
const normalize=s=>s.toLowerCase().normalize('NFC').replace(/[\u0300-\u036f]/g,'').replace(/ё/g,'е');
function question(w){
 const b=w.ego.experience;
 if(!b?.last||b.actual<2||w.day<(b.revisit||0))return null;
 const score=k=>(1.6/Math.sqrt(1+b.counts[k])+b.surprise[k]+.7*b.miss[k])/(1+.9*b.asked[k]);
 const k=score(1)>score(0)?1:0, i=b.asked[k], last=b.last;
 const h=w.homes[last.at]||w.homes[0];
 const missing=Array.from(new Set(h.bin[2].filter(t=>!t.special).map(t=>t.mat))).find(m=>!b.tests.some(t=>t.k===k&&t.mat===m));
 const focused=i>=2&&missing!=null;
 const query=terms[k][i%3]+(focused?' из '+nouns[missing]:'');
 const why=b.miss[k]?'Есть неудачные походы':b.surprise[k]>.45?'Прогноз расходится с результатом':'Мало наблюдений';
 const time=Math.max(4,2*Math.ceil(Math.hypot(h.x-h.spots[k].x,h.y-h.spots[k].y)/4));
 // Hypothetical plentiful supply, same distance. No loans from the real inventory.
 return {k,variant:i%3,query,why,day:w.day,time,missing:focused?missing:null}
}
function urlFor(q){
 if(![0,1].includes(q.k)||!terms[q.k].some(a=>q.query===a||nouns.some(n=>q.query===a+' из '+n)))throw Error('query');
 const qs=new URLSearchParams({action:'query',format:'json',formatversion:'2',origin:'*',generator:'search',gsrnamespace:'0',gsrsearch:q.query,gsrlimit:'5',prop:'extracts',exintro:'1',explaintext:'1',exchars:'900',exlimit:'5'});
 return endpoint+'?'+qs.toString()
}
async function request(q,signal){
 const r=await fetch(urlFor(q),{credentials:'omit',redirect:'error',mode:'cors',referrerPolicy:'no-referrer',
  headers:{'Api-User-Agent':'GenesisLearning/1.0 (interactive game experiment)'},signal});
 if(!r.ok||!r.headers.get('Content-Type')?.toLowerCase().includes('application/json'))throw Error('api');
 if(Number(r.headers.get('content-length'))>100000)throw Error('size');
 const rd=r.body?.getReader();if(!rd)throw Error('reader');
 const dec=new TextDecoder();let raw='',total=0;
 while(true){const {done,value}=await rd.read();if(done)break;total+=value.byteLength;if(total>100000){await rd.cancel();throw Error('size')}raw+=dec.decode(value,{stream:true})}
 const data=JSON.parse(raw+dec.decode());
 if(data.error||!Array.isArray(data.query?.pages))throw Error('response');
 return data.query.pages.slice(0,5)
}
function pick(b,q,pages){
 let best=null,rank=-Infinity;
 for(const p of pages.slice(0,5)){
  if(!p||typeof p.title!=='string'||!/^[а-яёА-ЯЁ0-9A-Za-z ()«».,–—-]{1,85}$/.test(p.title)||typeof p.extract!=='string')continue;
  const entry=normalize(p.title+' '+p.extract.slice(0,1100));
  if(/фильм|живопис|картина|значения|биограф|интерфейс|роман |музык|экономик|валют|потребительск|сказка|мультфильм|спектакл/.test(entry)||!context[q.k].test(entry))continue;
  if(!/(?:плет|плетен|емкост|издел|сосуд|посуд|изготов|припас|тара|бондар|хранен)/.test(entry))continue;
  lex.forEach((re,mat)=>{
   if(!re.test(entry))return;
   const count=(b.knowledge.find(t=>t.k===q.k&&t.mat===mat)?.n||0)/12;
   const value=(q.missing===mat?2:0)-3*count;
   if(value>rank){best={mat,title:p.title};rank=value}
  })
 }
 return best
}
function resolve(w,q,pages,measure,mode){
 const b=w.ego.experience;
 let idea=pages&&pick(b,q,pages);
 const live=!!idea&&mode==='online';
 if(!idea){idea=pick(b,q,shelf[q.k]);if(mode==='online')mode='empty'}
 if(!idea)return null;
 const test=root.EgoExperience.compare(b,measure,idea.mat,q.k,[0,12,12,q.time],.6,idea.title);
 Object.assign(test,{day:w.day,query:q.query,why:q.why,live,mode:live?'online':mode});
 b.asked[q.k]++;b.revisit=w.day+14;
 return test
}
const article=title=>'https://ru.wikipedia.org/wiki/'+encodeURIComponent(title.replace(/ /g,'_'));
root.EgoResearch={question,urlFor,request,pick,resolve,article,words,nouns,shelf};
})(globalThis);
