{
const $=s=>document.querySelector(s),W=1600,H=900;let host=/(^|[?#&])host/.test(location.search+location.hash);
const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
const store={get(k){try{return localStorage.getItem('sotong.'+k)}catch(e){return null}},set(k,v){try{localStorage.setItem('sotong.'+k,v)}catch(e){}},del(k){try{localStorage.removeItem('sotong.'+k)}catch(e){}}};
const say=t=>{const m=$('#msg');m.textContent=t;m.hidden=false;clearTimeout(say.t);say.t=setTimeout(()=>m.hidden=true,2600)};
const copy=async t=>{let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(e){const a=el('textarea',t);document.body.append(a);a.select();try{ok=document.execCommand('copy')}catch(_){}a.remove()}say(ok?'복사했습니다':'복사하지 못했습니다. 문장을 직접 선택해 주세요')};
const rid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
/* ---------- 연결 ---------- */
let net,me=null,room='',S={i:0},players={},notes={},talks={};
const setIn=(o,p,v)=>{const a=p.split('/');const l=a.pop();for(const k of a)o=o[k]??={};if(v===null)delete o[l];else o[l]=v};
async function firebaseNet(){
 const load=s=>new Promise((r,j)=>{const e=el('script');e.src='https://www.gstatic.com/firebasejs/10.12.5/firebase-'+s+'-compat.js';e.onload=r;e.onerror=()=>j(Error('연결 파일을 불러오지 못했습니다'));document.head.append(e)});
 await load('app');await load('auth');await load('database');
 firebase.initializeApp(FIREBASE);if(FIREBASE.emulator){firebase.database().useEmulator('127.0.0.1',9000)}
 let id;if(FIREBASE.emulator)id=store.get('eid')||(store.set('eid',rid()),store.get('eid'));else{await firebase.auth().signInAnonymously();id=firebase.auth().currentUser.uid}
 const db=firebase.database();let base;
 let lock=false,tc=0,rm='',off=0;const subs=new Set;
 /* 방 번호마다 마지막으로 쓴 시각을 at 에 적어 두고, 6시간이 지난 방은 누구든 화면을 열 때 지운다. 규칙도 지난 방만 지우게 막는다. 규칙의 조회 조건은 글자 비교만 되므로 at 에는 시각을 글자로 적는다 */
 const TS=firebase.database.ServerValue.TIMESTAMP,touch=()=>{tc=Date.now();return db.ref().update({['rooms/'+rm+'/at']:TS,['at/'+rm]:String(Date.now()+off)})},gone=r=>db.ref().update({['rooms/'+r]:null,['at/'+r]:null}).catch(e=>db.ref('at/'+r).remove().catch(()=>{throw e}));
 let sw=null;const sweep=()=>sw??=(async()=>{try{off=(await db.ref('.info/serverTimeOffset').once('value')).val()||0;const q=await db.ref('at').orderByValue().endAt(String(Date.now()+off-LIFE-6e4)).limitToFirst(50).once('value');for(const r of Object.keys(q.val()||{}))await gone(r).catch(()=>{})}catch(e){}finally{setTimeout(()=>sw=null,2e3)}})();sweep();setInterval(sweep,6e5);
 /* 모둠 방은 talk/장면_차례_모둠 에 따로 저장하고, 규칙이 그 방 사람과 발표자에게만 열어 준다.
    새 규칙이 아직 없는 저장소에서는 의견과 같은 칸에 저장한다. 말: tk, 반응: rm(말 번호)과 e(그림 번호) */
 const tm={},rx={},ri={},emit=k=>tm[k]&&onTalk(tm[k].tk,k,{...tm[k],l:{...rx[k]}});
 const fromNote=(k,v)=>{if(v?.tk){tm[k]=v;emit(k);return true}if(v?.rm){ri[k]=v;(rx[v.rm]??={})[v.u]=v.e;emit(v.rm);return true}
  if(v===null&&tm[k]){const m=tm[k];delete tm[k];onTalk(m.tk,k,null);return true}if(v===null&&ri[k]){const m=ri[k];delete ri[k];delete rx[m.rm]?.[m.u];emit(m.rm);return true}return false};
 const talkSet=async([,key,k,l,u],v)=>{if(S.lk)return base.child('talk/'+key+'/'+k+(l?'/l/'+u:'')).set(v);const i=+key.split('_')[0];if(!l)return base.child('notes/'+k).set(v&&{...v,i,tk:key});
  const c=base.child('notes/r_'+k+'_'+u);if(rx[k]?.[u]!=null)await c.set(null);if(v!==null)await c.set({u,n:me.n,i,x:'반응',rm:k,e:v,t:Date.now()})};
 return{id,live:true,get lock(){return lock},peek:async r=>{const b=db.ref('rooms/'+r),h=await b.child('host').get();return h.exists()&&h.val()===id?{at:(await b.child('at').get().catch(()=>null))?.val()||0}:null},sweep,drop:gone,fresh:false,talk(key){if(!S.lk&&!(host&&lock)||subs.has(key))return;subs.add(key);const f=s=>closed||onTalk(key,s.key,s.val()),no=()=>{subs.delete(key);delete talks[key];syncTalk()},q=base.child('talk/'+key);q.on('child_added',f,no);q.on('child_changed',f,()=>{});q.on('child_removed',s=>closed||onTalk(key,s.key,null),()=>{})},async open(r){if(host)await sweep();rm=r;base=db.ref('rooms/'+r);const h=await base.child('host').get();
   if(host){if(!h.exists()){await base.child('host').set(id);this.fresh=true}else if(h.val()!==id)throw Error('다른 발표자가 쓰는 방 번호입니다. 번호를 바꿔 주세요.')}
   else if(!h.exists())throw Error('아직 열리지 않은 방입니다. 번호를 확인해 주세요.');else{const at=await base.child('at').get().then(x=>x.val(),()=>null);if(!at)throw Error('아직 열리지 않은 방입니다. 번호를 확인해 주세요.');if(at<Date.now()+off-LIFE)throw Error('지난 연수 방이라 닫혔습니다. 번호를 다시 확인해 주세요.')}
   if(host){await touch().catch(()=>base.child('at').set(TS)).catch(()=>{});lock=await base.child('ver').set(2).then(()=>true,()=>false);if(lock)base.child('talk').on('child_added',s=>this.talk(s.key));else setTimeout(()=>say('모둠 방 잠금 규칙이 아직 저장소에 없습니다. 가이드의 규칙 바꾸기를 해 주세요'),900)}
   base.child('state').on('value',s=>closed||onState(s.val()||{i:0}));let seen=false;base.child('host').on('value',s=>{if(s.exists())seen=true;else if(seen)roomClosed()});
   for(const c of['players','notes']){const h=(k,v)=>closed||c==='notes'&&fromNote(k,v)||onChild(c,k,v),f=s=>h(s.key,s.val());base.child(c).on('child_added',f);base.child(c).on('child_changed',f);base.child(c).on('child_removed',s=>h(s.key,null))}
   db.ref('.info/connected').on('value',s=>{if(s.val()&&me){base.child('players/'+id).onDisconnect().remove();base.child('players/'+id).set(me)}$('#meta').dataset.off=s.val()?'':'1'})},
  set:(p,v)=>closed?0:(host&&Date.now()-tc>3e5&&touch().catch(()=>{}),p.startsWith('talk/')?talkSet(p.split('/'),v):base.child(p).set(v)).catch(()=>say('저장하지 못했습니다. 인터넷 연결을 확인해 주세요')),wipe:()=>gone(rm)}}
function demoNet(){
 const id=rid(),T={state:{i:0},players:{},notes:{},talk:{}};let ch;try{ch=new BroadcastChannel('sotong')}catch(e){}
 const ap=(p,v)=>{const a=p.split('/');if(a[0]==='state'&&a.length===1){T.state=v;onState(v)}else if(a[0]==='talk'){setIn(T,p,v);onTalk(a[1],a[2],T.talk[a[1]]?.[a[2]]??null)}else{setIn(T,p,v);onChild(a[0],a[1],T[a[0]][a[1]]??null)}};
 const n={id,live:false,async open(){let got=false;if(ch){ch.onmessage=e=>{const d=e.data;if(d.hi)ch.postMessage({all:T});else if(d.all){if(!got){got=true;for(const c of['players','notes'])for(const k in d.all[c])ap(c+'/'+k,d.all[c][k]);for(const g in d.all.talk)for(const k in d.all.talk[g])ap('talk/'+g+'/'+k,d.all.talk[g][k]);ap('state',d.all.state)}}else ap(d.p,d.v)};ch.postMessage({hi:1})}
   await new Promise(r=>setTimeout(r,250));if(!got)bots(n);onState(T.state)},
  set(p,v){v=v===null?null:JSON.parse(JSON.stringify(v));ap(p,v);ch?.postMessage({p,v})},wipe(){for(const c of['players','notes'])for(const k in T[c])n.set(c+'/'+k,null);for(const g in T.talk)for(const k in T.talk[g])n.set('talk/'+g+'/'+k,null)}};
 addEventListener('pagehide',()=>me&&n.set('players/'+id,null));return n}
/* 연습 모드의 예시 참가자 */
function bots(n){
 const N=['봄내','감자','바람','오늘도칼퇴','물안개','시월','도토리','산책','우유','느티','호수','연필'],B=N.map((x,i)=>({id:'bot'+i,n:x,k:[16,0,13,18,3,19,4,14,17,6,2,10][i],c:null,h:null,x:250+i*95,y:480+(i*137)%300,s:'',t:0}));
 const A=[['1모둠은 직접 해 보는 시간이 길수록 반응이 좋았다고 해요','학교 안내장처럼 실제로 쓰는 자료로 하면 바로 따라 하십니다','두 분씩 짝을 지으면 속도 차이가 덜 났어요','실습할 때 계정부터 확인해야 시간이 남아요'],['학교마다 컴퓨터 환경이 달라서 준비한 실습이 안 됐어요','선생님들 수준 차이가 커서 속도 맞추기가 어려웠어요','계정이 없는 분이 많아 앞부분에 시간이 다 갔어요'],['회의 녹음을 글로 바꿔서 할 일만 뽑아요','안내장은 작년 파일을 주고 날짜만 고치게 해요','단원평가 결과를 붙여 넣고 많이 틀린 문항부터 물어봐요'],['학교에서 실제로 쓰는 안내장으로 해 보니 바로 따라 하셨어요','결과물을 하나 들고 가시게 했더니 만족도가 높았어요'],['요청을 짧게 했더니 엉뚱한 표가 나왔어요','날짜는 잘 찾았는데 안내문이 너무 길었어요'],['진도표 만들기','동의서 안 낸 학생 확인하기'],['학교 계정으로는 어디까지 쓸 수 있나요?','무료로만 연수해도 괜찮을까요?']];
 const at0=0;const TK=[[[0,'저는 학교 안내장을 받아 가서 그걸로 실습했는데 반응이 제일 좋았어요'],[1,'오 실제 문서로요? 개인정보는 어떻게 하셨어요?'],[0,'이름이랑 전화번호는 미리 지우고 갔어요'],[2,'저는 업무보다 수업 자료 만들기를 더 좋아하시더라고요'],[3,'학교마다 다르네요. 우리는 생활기록부 이야기에 제일 집중하셨어요'],[1,'결국 내일 바로 쓸 수 있는 걸 좋아하시는 것 같아요']],
 [[0,'만들어 간 걸 보여 드릴 때보다 직접 해 볼 때가 훨씬 좋았어요'],[1,'맞아요. 설명은 10분만 하고 바로 시작했어요'],[2,'저는 두 분씩 짝을 지어 드렸더니 못 따라오시는 분이 없었어요'],[0,'그거 좋네요. 다음에 해 볼게요'],[3,'속도 차이 문제도 같이 풀리겠어요']],
 [[0,'퀴즈 만들기가 제일 반응이 좋았어요. 자기 반 이름이 나오니까요'],[1,'저도요. 완성된 게 눈에 보여서 그런가 봐요'],[2,'마지막에 서로 만든 걸 돌려 보는 시간을 넣었더니 질문이 많이 나왔어요'],[3,'시간이 모자라지 않았어요?'],[2,'그래서 기능 하나를 뺐어요. 빼니까 더 좋았어요']]];
 const RE=['오 그거 저도 해 보고 싶어요','왜 반응이 좋았던 것 같으세요?','그 자료 나중에 공유해 주실 수 있어요?'];const at={};let rn=0;
 let asked={};
 setInterval(()=>{const p=P[S.i]||P[0];
  for(const b of B){if(Math.random()<(p.k==='talk'&&S.g?.[b.id]!=null?.05:.35)){let x=120+Math.random()*1360,y=440+Math.random()*400;
    if(p.k==='zone'){b.z??={};const z=b.z[S.i]??=Math.floor(Math.random()*4);x=110+z*374+Math.random()*250;y=640+Math.random()*130}
    if(p.k==='ox'){b.z??={};const o=b.z[S.i]??=(Math.random()<.8?p.a:p.a==='O'?'X':'O');x=(o==='O'?130:900)+Math.random()*560}
    b.x=Math.round(x);b.y=Math.round(y)}
   b.s=p.k==='do'?(b.s||(Math.random()<.12?'done':Math.random()<.02?'help':'')):'';
   const{z,...v}=b;delete v.id;n.set('players/'+b.id,v)}
  if(p.k==='ask'){const q=P.slice(0,S.i).filter(x=>x.k==='ask').length,L=A[q]||[];asked[S.i]??=0;if(asked[S.i]<L.length&&Math.random()<.6){const b=B[(asked[S.i]*5+S.i)%12];n.set('notes/'+rid(),{u:b.id,n:b.n,i:S.i,x:L[asked[S.i]++],t:Date.now()})}}

  if(p.k==='talk'&&S.g){for(let t=0;t<S.gn;t++){const key=keyOf(t),M=B.filter(b=>S.g[b.id]===t),L=Object.entries(talks[key]||{}).sort((a,b)=>a[1].t-b[1].t),z=L.at(-1)?.[1];if(!M.length)continue;at[key]??=0;const say=(b,x)=>n.set('talk/'+key+'/'+rid(),{u:b.id,n:b.n,k:b.k,x,p:S.tp||'',t:Date.now()});
    if(z&&!z.u.startsWith('bot')&&Date.now()-z.t>1800){say(M[rn%M.length],RE[rn++%3]);continue}
    const T0=TK[(t+(S.gr||0))%3];if(at[key]<T0.length&&(!z||Date.now()-z.t>2600)&&Math.random()<.55){const[w,x]=T0[at[key]++];say(M[w%M.length],x)}
    else if(L.length&&Math.random()<.16){const[id,m]=L[Math.max(0,L.length-1-Math.floor(Math.random()*3))],b=M[Math.floor(Math.random()*M.length)];if(b.id!==m.u&&m.l?.[b.id]==null)n.set('talk/'+key+'/'+id+'/l/'+b.id,Math.floor(Math.random()*5))}}}
 },1500)}
function onChild(c,k,v){
 if(c==='players')logPlayer(k,v,players[k]&&{...players[k]});
 if(c==='players'){if(v===null)delete players[k];else{const o=players[k];if(!o&&k!==net?.id&&host)snd('join');players[k]=Object.assign(o||{px:v.x,py:v.y},{sy:'',s:'',...v});if(v.sy&&(!o||o.lt!==v.t)){players[k].lt=v.t;players[k].su=performance.now()+6000}}}
 else{if(v===null)delete notes[k];else{if(!notes[k]&&v.u!==net?.id)snd('msg');notes[k]=v}drawNotes()}
 if(c==='players'){statusLine();place();syncTalk()}}
let last=-1;
function onState(s){const z=S;S=s;if(z.gr!==s.gr&&s.g)snd('move');else if(s.tp&&z.tp!==s.tp)snd('topic');const p=P[S.i]||P[0];$('#q').textContent=p.k==='talk'&&topic()||p.q;$('#app').dataset.k=p.k;$('#app').classList.toggle('host',host);pbar();drawTopics();$('#ans').hidden=!(p.k==='ox'&&S.rev);if(p.k==='ox')$('#ans').textContent=p.a+'입니다. '+p.w;
 const f=S.f&&notes[S.f];$('#big').hidden=!f;if(f){$('#big p').textContent=f.x;$('#big span').textContent=f.n}$('#big button').hidden=!host;
 if(last!==S.i){last=S.i;if(me&&me.s){me.s='';push()}drawTask();$('#write').hidden=p.k!=='ask'||!host;for(const k in seen)delete seen[k];big=null;$('#txt').value=''}
 $('#qr').hidden=!(host&&p.k==='lobby');if(host){for(const o of document.querySelectorAll('#tabs button'))o.setAttribute('aria-pressed',+o.dataset.i===S.i);const cp=$('#cp');if(cp)cp.hidden=p.k!=='ask'||!!p.qa;const t=$('#tm');if(t)t.hidden=p.k!=='do'&&p.k!=='talk';const gt=$('#gt');if(gt)gt.hidden=p.k!=='talk';const d=$('#gd');if(d){d.hidden=p.k!=='talk';d.textContent=S.g?'다시 나누기':'모둠 나누기'}}
 const sl=$('#prog');if(sl)sl.value=S.i;place();syncTalk();
 drawNotes();statusLine()}
/* ---------- 오른쪽 칸 ---------- */
function drawTask(){const p=P[S.i],t=$('#task');t.replaceChildren();t.hidden=p.k!=='do';$('#list').hidden=p.k==='do';
 if(p.k!=='do'){$('#st').textContent=p.qa?'궁금한 점':p.k==='ask'?'모둠 의견':p.k==='lobby'?'입장':p.k==='talk'?'모둠 대화':'지금까지 나온 의견';return}
 $('#st').textContent='그대로 붙여 넣을 문장';
 p.r.forEach((r,i)=>{t.append(el('p',r,'req'));const b=el('button',i?'이어서 쓸 문장 복사':'문장 복사','p');b.type='button';b.onclick=()=>copy(!i&&p.cal?r+'\n\n'+CAL:r);t.append(b)});
 if(p.cal)t.append(el('p','첫 문장을 복사하면 연습용 학사일정도 함께 복사됩니다.'));
 if(p.sh&&SHEET.startsWith('https://')){const a=el('a','강의 사례 시트 사본 만들기');a.href=SHEET;a.target='_blank';a.rel='noopener';const q=el('p');q.append(a);t.append(q)}
 t.append(el('h3','확인하기'));const u=el('ul');p.c.forEach(c=>u.append(el('li',c)));t.append(u,el('h3','바꿔 보기'),el('p',p.b));
}
const noteEl=([k,n])=>{const d=el('div',null,'note');d.append(el('p',n.x));const r=el('div');r.append(el('span',n.n));const c=Object.keys(n.l||{}).length;
  if(host){const y=el('button',c?'공감 '+c:'공감');y.setAttribute('aria-pressed',!!n.l?.[net.id]);y.onclick=()=>net.set('notes/'+k+'/l/'+net.id,n.l?.[net.id]?null:true);r.append(y);const b=el('button','크게 보기');b.onclick=()=>net.set('state',{...S,f:k});const x=el('button','지우기');x.onclick=()=>net.set('notes/'+k,null);r.append(b,x)}
  else{const b=el('button',c?'공감 '+c:'공감');b.setAttribute('aria-pressed',!!n.l?.[net.id]);b.onclick=()=>net.set('notes/'+k+'/l/'+net.id,n.l?.[net.id]?null:true);r.append(b);if(n.u===net.id){const x=el('button','지우기');x.onclick=()=>net.set('notes/'+k,null);r.append(x)}}
  d.append(r);return d};
let nd=0;
function drawNotes(){if(nd)return;nd=requestAnimationFrame(()=>{nd=0;drawQa();const p=P[S.i],L=$('#list');
 if(p.k==='lobby'){L.replaceChildren(el('p','방향키를 누르거나 가고 싶은 곳을 누르면 캐릭터가 움직입니다.'),el('p','아래 칸에 글을 쓰면 말풍선이 뜹니다.'));$('#write').hidden=true;return}
 if(p.k==='talk'){L.replaceChildren(el('p','곧 네 명씩 모둠을 나눕니다. 모둠은 무작위로 정해집니다.'),el('p','모둠 방의 말은 그 방 사람과 발표자만 봅니다. 발표자가 기록으로 저장하니 학교와 사람 이름은 적지 말아 주세요.'));return}
 let a=Object.entries(notes);if(p.k==='ask')a=a.filter(([,n])=>n.i===S.i);
 a.sort((x,y)=>Object.keys(y[1].l||{}).length-Object.keys(x[1].l||{}).length||y[1].t-x[1].t);
 L.replaceChildren(...a.map(noteEl));if(!a.length)L.append(el('p',p.qa?'아직 질문이 없습니다. 궁금한 점을 적어 주세요.':p.k==='ask'?'아직 올라온 의견이 없습니다. 모둠 대화에서 의견으로 올리거나 여기에 바로 적어 주세요.':'게시판에 붙인 의견이 여기에 모입니다.'))})}
$('#write').onsubmit=e=>{e.preventDefault();const x=$('#txt').value.trim();if(!x)return;net.set('notes/'+rid(),{u:net.id,n:me?me.n:'발표자',i:S.i,x,t:Date.now()});$('#txt').value=''};
$('#big button').onclick=()=>net.set('state',{...S,f:null});
function statusLine(){const a=Object.values(players),p=P[S.i];let t=a.length+'명 참여';if(p.k==='do'){const h=a.filter(x=>x.s==='help').map(x=>x.n);t+=', '+a.filter(x=>x.s==='done').length+'명 완료';if(host&&h.length)t+=' / 도움 요청: '+h.join(', ')}if(p.k==='talk'&&S.g)t+=host?', '+S.gn+'모둠':', '+((S.g[net?.id]??0)+1)+'모둠';$('#meta').textContent=(net&&!net.live?'연습 모드, 예시 참가자 / ':'방 '+room+' / ')+t}
/* ---------- 모둠 대화 ---------- */
const EM=['👍','❤️','😂','👏','😮'],EN=['좋아요','하트','웃겨요','박수','놀라워요'];
const bub={},seen={},R0=new Map;let big=null;
const boss=()=>host||(net&&!net.live&&!S.hosted);
const here=t=>Object.keys(players).filter(k=>S.g?.[k]===t);
function divide(){const a=Object.keys(players);if(!a.length)return say('아직 들어온 사람이 없습니다');for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 const n=Math.max(1,Math.ceil(a.length/(TP.s||4))),m={};a.forEach((k,i)=>m[k]=i%n);const gr=(S.gr||0)+1;net.set('state',{...S,i:TI,hid:host?net.id:'',g:m,gn:n,gr,...(net.lock&&{lk:1})});big=null;logTeam(m,gr)}
const keyOf=t=>S.i+'_'+(S.gr||0)+'_'+t;
const keep=()=>({...(S.g&&{g:S.g,gn:S.gn,gr:S.gr||0}),...(S.lk&&{lk:1}),...(S.th&&{th:S.th,tp:S.tp}),...(S.hid&&{hid:S.hid})});
/* 이야기 주제: 이 브라우저에 저장해 두고, 발표자가 넘기면 모두의 화면에 뜬다 */
let TP={l:['연수에서 힘들었던 순간은 언제였고, 어떻게 해결하셨나요?','선생님은 AI를 어떻게 사용하고 계신가요? 좋은 팁을 공유해 주세요.','AI 덕분에 시간이 가장 많이 줄어든 업무는 무엇인가요?','연수에서 반응이 가장 좋았던 활동은 무엇이었나요? 왜 좋았을까요?'],m:6,s:4};try{const v=JSON.parse(store.get('topics')||'null');if(v?.l?.length&&v.l[0]!='찾학컨에서 반응이 제일 좋았던 건 뭐였나요? 왜 좋았을까요?')TP=v}catch(e){}
const TI=P.findIndex(p=>p.k==='talk'),topic=()=>S.th?.[S.tp]?.q;
function startTopic(q){const th={...(S.th||{})};let id=Object.keys(th).find(k=>th[k].q===q);if(!id)id='t'+(Object.keys(th).length+1);th[id]={q,m:TP.m};snap();net.set('state',{...keep(),i:TI,hosted:1,hid:net.id,th,tp:id,...(TP.m>0&&{end:Date.now()+TP.m*60000})});ev('주제','발표자',q,'');say(S.g?'주제를 띄웠습니다':'주제를 띄웠습니다. 모둠 나누기를 눌러 주세요')}
function openSet(){$('#setl').value=TP.l.join('\n');$('#setm').value=TP.m;$('#sets').value=TP.s;$('#set').hidden=false;$('#setl').focus()}
/* 주제 고르는 단추는 두지 않는다. 발표자가 넘기면 모두의 화면에 뜬다 */
const tpAt=()=>TP.l.indexOf(topic()),tpGo=d=>{const q=TP.l[tpAt()+d];if(q)startTopic(q)};
function drawTopics(){const b=$('#topics');if(!b)return;const on=P[S.i].k==='talk';b.hidden=!on;if(!on)return;const n=tpAt(),L=TP.l.length,B=(l,d,off)=>{const x=el('button',l);x.type='button';x.disabled=off;x.title=TP.l[n+d]||'';x.setAttribute('aria-label',l+' 주제');x.onclick=()=>tpGo(d);return x};b.replaceChildren(B('이전',-1,n<1),el('b',n<0?'주제 '+L+'개':'주제 '+(n+1)+' / '+L),B('다음',1,n>=L-1))}
/* 늦게 온 사람은 인원이 가장 적은 모둠으로 */
function place(){if(!net||P[S.i].k!=='talk'||!S.g||!boss())return;const w=Object.keys(players).filter(k=>S.g[k]==null);if(!w.length)return;const m={...S.g},c=Array.from({length:S.gn},(_,t)=>here(t).length);for(const k of w){const t=c.indexOf(Math.min(...c));m[k]=t;c[t]++}net.set('state',{...S,g:m});logTeam(m,S.gr||0)}
function onTalk(key,id,v){const o=talks[key]??={},b=o[id];if(v===null)delete o[id];else o[id]=v;
 if(v&&!b&&Date.now()-v.t<15000){snd(v.u===net.id?'send':'msg');const l=bub[v.u];if(!l||l.m<=v.t)bub[v.u]={x:v.x,m:v.t,e:performance.now()+8000}}
 if(v&&b)for(const u in v.l||{})if(b.l?.[u]!==v.l[u])fly(key,u,EM[v.l[u]]);
 syncTalk()}
function fly(key,u,e){const q=R0.get(key),c=q?.pos[u];if(!c||!e)return;const f=el('b',e,'fly');f.style.left=c[0]+'px';f.style.top=c[1]+'px';q.el.append(f);setTimeout(()=>f.remove(),1500)}
let td=0;function syncTalk(){if(!td)td=requestAnimationFrame(()=>{td=0;drawTalk()})}
let lastTp='';
function drawTalk(){const p=P[S.i],on=!!net&&p.k==='talk'&&!!S.g&&(host||S.g[net.id]!=null),app=$('#app'),box=$('#talk');app.classList.toggle('talk',on);box.hidden=!on;
 if(!on){for(const q of R0.values())q.el.remove();R0.clear();lastTp='';return}
 const L=host?Array.from({length:S.gn},(_,i)=>i):[S.g[net.id]],live=new Set;
 for(const t of L){const key=keyOf(t);live.add(key);net.talk?.(key);let q=R0.get(key);if(!q){q=mkRoom(key,t);R0.set(key,q);box.append(q.el);if(!host)seat(t)}fillRoom(q,key,t)}
 for(const[k,q]of R0)if(!live.has(k)){q.el.remove();R0.delete(k)}
 if(host){if(big!=null&&big>=S.gn)big=null;const n=big!=null?1:L.length,c=n<2?1:n===3?3:n<5?2:n<10?3:4;box.style.gridTemplateColumns='repeat('+c+',minmax(0,1fr))';box.style.gridAutoRows='minmax('+(n>6?290:0)+'px,1fr)';for(const q of R0.values()){q.el.hidden=big!=null&&big!==q.t;q.el.classList.toggle('solo',n===1)}}
 else{box.style.gridTemplateColumns='minmax(0,1fr)';box.style.gridAutoRows='minmax(0,1fr)';if(S.tp&&lastTp&&lastTp!==S.tp)banner([...R0.values()][0],topic(),'새 주제입니다')}
 lastTp=S.tp||' '}
/* 방에 들어가면 서로 겹치지 않게 선다 */
function seat(t){if(!me)return;const a=here(t).sort(),i=Math.max(0,a.indexOf(net.id)),n=Math.max(1,a.length);me.x=1600*(i+.5)/n;me.y=600+(i%2)*110;push()}
function banner(q,a,b){const o=el('div',null,'go');o.append(el('b',a),el('span',b));q.el.append(o);setTimeout(()=>o.remove(),2600)}
function mkRoom(key,t){const T=THEME[t%THEME.length],e=el('section',null,'room'+(host?'':' solo')),cvs=el('canvas'),card=el('div',null,'card'),hd=el('header'),h=el('h2'),log=el('div',null,'log'),more=el('button','맨 아래로','p more');
 cvs.setAttribute('aria-label',(t+1)+'모둠 '+T.n);log.tabIndex=0;log.setAttribute('role','log');log.setAttribute('aria-label',(t+1)+'모둠 대화');more.type='button';more.hidden=true;more.onclick=()=>{log.scrollTop=log.scrollHeight;more.hidden=true};log.onscroll=()=>{const up=log.scrollHeight-log.scrollTop-log.clientHeight>60;more.hidden=!up;if(!up)more.textContent='맨 아래로'};
 const q={el:e,h,log,more,t,cv:cvs,nodes:new Map,pos:{},who:el('p',null,'who'),stick:true};const w=el('div');w.append(h,q.who);hd.append(w);
 if(host){const b=el('button');b.type='button';b.onclick=()=>{big=big===t?null:t;syncTalk()};q.b=b;hd.append(b)}
 const m=el('div',null,'mid');m.append(log,more);card.append(hd,m);
 if(host){const f=el('form',null,'ts'),i=el('input');i.maxLength=120;i.placeholder='이 모둠에 한마디';i.setAttribute('aria-label',(t+1)+'모둠에 한마디');f.append(i,el('button','보내기','p'));f.onsubmit=ev=>{ev.preventDefault();const x=i.value.trim();if(!x)return;net.set('talk/'+key+'/'+rid(),{u:net.id,n:'발표자',k:7,ho:1,x,p:S.tp||'',t:Date.now()});i.value=''};card.append(f)}
 else{const b=el('button','대화 넓게 보기');b.type='button';b.onclick=()=>{const w=e.classList.toggle('wide');b.textContent=w?'대화 줄여 보기':'대화 넓게 보기';log.scrollTop=log.scrollHeight};hd.append(b);cvs.addEventListener('pointerdown',()=>document.activeElement?.blur())}
 new ResizeObserver(()=>{if(more.hidden)log.scrollTop=log.scrollHeight}).observe(log);e.append(cvs,card);if(!host)banner(q,(t+1)+'모둠 '+T.n+'으로 이동합니다'.replace('으로',/[ㄱ-힣]$/.test(T.n)&&(T.n.charCodeAt(T.n.length-1)-44032)%28===0?'로':'으로'),here(t).map(k=>players[k].n).join(', '));return q}
function fillRoom(q,key,t){const M=here(t),A=Object.entries(talks[key]||{}).sort((a,b)=>a[1].t-b[1].t),T=THEME[t%THEME.length];
 q.h.textContent=(t+1)+'모둠 '+T.n;q.who.textContent=host?M.length+'명, 말 '+A.length+'개, 말한 사람 '+new Set(A.filter(([,m])=>!m.ho).map(([,m])=>m.u)).size+'명':'이 방 사람과 발표자만 봅니다';if(q.b)q.b.textContent=big===t?'모두 보기':'크게 보기';
 const L=q.log,end=L.scrollHeight-L.scrollTop-L.clientHeight<60;let add=false,mine=false,pv='';
 for(const[id,n]of q.nodes)if(!talks[key]?.[id]){n.remove();q.nodes.delete(id)}
 if(!A.length&&!q.nodes.size){if(!L.firstChild)L.append(el('p',host?'아직 말이 없습니다':'첫 말을 걸어 보세요','empty'))}else L.querySelector('.empty')?.remove();
 A.forEach(([id,m],i)=>{const dv=m.p&&m.p!==pv?S.th?.[m.p]?.q:'';pv=m.p||pv;const sig=JSON.stringify([m.l||0,dv||0]);let n=q.nodes.get(id);if(n&&n.dataset.s===sig)return;const nw=line(key,id,m,t,dv);nw.dataset.s=sig;if(n)n.replaceWith(nw);else{const nx=A.slice(i+1).map(([k])=>q.nodes.get(k)).find(Boolean);nx?nx.before(nw):L.append(nw);add=true;if(m.u===net.id)mine=true}q.nodes.set(id,nw)});
 if(end||mine)L.scrollTop=L.scrollHeight;else if(add){q.more.hidden=false;q.more.textContent='새 말 보기'}}
addEventListener('resize',()=>{for(const q of R0.values())q.log.scrollTop=q.log.scrollHeight});
let openId='';
function line(key,id,m,t,dv){const o0=el('div'),d=el('div',null,'ln'+(m.u===net.id?' me':'')+(m.ho?' ho':'')),c=el('canvas'),w=el('div',null,'tx');if(dv)o0.append(el('div',dv,'dv'));c.width=22;c.height=22;c.getContext('2d').drawImage(Sprite.get(m.k||0,m.c??null,m.h??null,'down',0),-5,-2);c.setAttribute('aria-hidden','true');
 const hid=S.hid,mineE=m.l?.[net.id],cnt={};for(const u in m.l||{})if(u!==hid)cnt[m.l[u]]=(cnt[m.l[u]]||0)+1;const act=e=>{snd('tick');return net.set('talk/'+key+'/'+id+'/l/'+net.id,mineE===e?null:e)},rx=el('div',null,'rx');
 for(const e in cnt){const b=el('button',EM[e]+' '+cnt[e]);b.type='button';b.setAttribute('aria-label',EN[e]+' '+cnt[e]+'명');b.setAttribute('aria-pressed',mineE===+e);b.onclick=()=>act(+e);rx.append(b)}
 if(hid&&m.l?.[hid]!=null){const b=el('button','발표자 '+EM[m.l[hid]],'th');b.type='button';b.disabled=!host;b.onclick=()=>act(m.l[hid]);rx.append(b)}
 const o=el('button',null,'op'),pick=el('div',null,'pk'),P1=(l,f)=>{const b=el('button',l);b.type='button';b.onclick=()=>{openId='';pick.hidden=true;f()};pick.append(b);return b};o.type='button';o.title='반응';o.setAttribute('aria-label','반응 고르기');o.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.2c1.8 2.2 5.2 2.2 7 0M9 9.6v.2M15 9.6v.2"/></svg>';pick.hidden=openId!==id;o.setAttribute('aria-expanded',openId===id);
 o.onclick=()=>{const v=pick.hidden;document.querySelectorAll('.pk').forEach(x=>x.hidden=true);pick.hidden=!v;openId=v?id:'';o.setAttribute('aria-expanded',v);if(v)pick.scrollIntoView({block:'nearest'})};
 EM.forEach((e,i)=>{const b=P1(e,()=>act(i));b.className='em';b.setAttribute('aria-label',EN[i]);b.setAttribute('aria-pressed',mineE===i)});
 if(!host&&!m.ho)P1('모둠 의견으로 올리기',()=>{const j=P.findIndex((x,i)=>i>S.i&&x.k==='ask');net.set('notes/'+rid(),{u:net.id,n:(t+1)+'모둠',i:j,x:m.x,t:Date.now()});say('모둠 의견으로 올렸습니다')});
 if(host||m.u===net.id)P1('지우기',()=>net.set('talk/'+key+'/'+id,null));
 const hd=el('div',null,'hd'),bb=el('div',null,'bb');hd.append(el('b',m.n));bb.append(el('p',m.x),o);rx.hidden=!rx.childElementCount;w.append(hd,bb,rx,pick);d.append(c,w);o0.append(d);return o0}
/* ---------- 기록 저장(발표자) ---------- */
let LG={e:[],a:{},t:{}},lt=0;const lkey=()=>'log.'+room;
const saveLog=()=>{if(!net?.live||lt)return;lt=setTimeout(()=>{lt=0;store.set(lkey(),JSON.stringify(LG))},600)};
const loadLog=()=>{try{const v=JSON.parse(store.get(lkey())||'null');if(v?.e)LG=v}catch(e){}};
const ev=(k,n,x,u)=>{if(!host)return;LG.e.push({t:Date.now(),i:S.i,k,n,x,u});saveLog()};
function logTeam(m,gr){if(!host)return;LG.t[gr]={t:Date.now(),m:Object.fromEntries(Object.entries(m).filter(([k])=>players[k]||LG.t[gr]?.m[k]).map(([k,g])=>[k,[g,players[k]?.n||LG.t[gr].m[k][1]]]))};saveLog()}
/* O X와 자리 고르기의 답을 적어 둔다. 정답을 볼 때, 보지 않았으면 넘길 때 */
function snap(force){if(!host)return;const p=P[S.i];if(p.k!=='ox'&&p.k!=='zone'||LG.a[S.i]&&!force)return;const A=Object.values(players);if(!A.length)return;LG.a[S.i]={t:Date.now(),v:A.map(q=>[q.n,p.k==='ox'?(q.x<800?'O':'X'):p.o[Math.max(0,Math.min(p.o.length-1,Math.floor((q.x-56)/374)))]])};saveLog()}
function logPlayer(k,v,o){if(!host)return;if(v===null){if(o)ev('나감',o.n,'',k);return}if(!o){if(!LG.e.some(e=>e.u===k&&e.k==='입장'))ev('입장',v.n,'',k)}if(v.sy&&v.t&&(!o||o.t!==v.t)&&!LG.e.some(e=>e.u===k&&e.vt===v.t)){ev('말풍선',v.n,v.sy,k);LG.e.at(-1).vt=v.t}if(v.s&&(!o||o.s!==v.s))ev('실습 상태',v.n,v.s==='done'?'다 했어요':'도와주세요',k)}
const hm=t=>new Date(t).toLocaleTimeString('ko-KR',{hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'});
function sheets(){const like=n=>Object.keys(n.l||{}).length,N=Object.values(notes).sort((a,b)=>a.i-b.i||a.t-b.t),rx=m=>{const c={};for(const u in m.l||{}){if(u===S.hid)continue;c[m.l[u]]=(c[m.l[u]]||0)+1}return[...Object.entries(c).map(([e,n])=>EM[e]+' '+n),...(m.l?.[S.hid]!=null?['발표자 '+EM[m.l[S.hid]]]:[])].join(', ')};
 const T=Object.keys(talks).flatMap(k=>{const[i,gr,g]=k.split('_').map(Number);return Object.values(talks[k]).map(m=>({i,gr,g,m}))}).sort((a,b)=>a.i-b.i||a.gr-b.gr||a.g-b.g||a.m.t-b.m.t);
 const F=[...LG.e.map(e=>[e.t,P[e.i]?.t,e.k,'',e.n,e.x]),...N.map(n=>[n.t,P[n.i]?.t,n.i===QI?'궁금한 점':'게시판','',n.n,n.x]),...T.map(({i,g,m})=>[m.t,P[i]?.t,'모둠 대화',(g+1)+'모둠',m.n,m.x])].sort((a,b)=>a[0]-b[0]).map(a=>[hm(a[0]),...a.slice(1)]);
 return[['모둠 대화',[['주제','나눈 차례','모둠','시각','별명','말','반응'],...T.map(({gr,g,m})=>[S.th?.[m.p]?.q||'',gr,(g+1)+'모둠',hm(m.t),m.n,m.x,rx(m)])],[44,10,9,11,14,80,18]],
  ['게시판 의견',[['질문','시각','별명','의견','공감'],...N.filter(n=>n.i!==QI).map(n=>[P[n.i]?.q,hm(n.t),n.n,n.x,like(n)])],[44,11,14,80,8]],
  ['궁금한 점',[['시각','별명','질문','공감'],...N.filter(n=>n.i===QI).sort((a,b)=>like(b)-like(a)).map(n=>[hm(n.t),n.n,n.x,like(n)])],[11,14,80,8]],
  ['모둠 구성',[['나눈 차례','나눈 시각','모둠','별명'],...Object.keys(LG.t).flatMap(g=>Object.values(LG.t[g].m).sort((a,b)=>a[0]-b[0]).map(([k,n])=>[+g,hm(LG.t[g].t),(k+1)+'모둠',n]))],[10,11,9,14]],
  ['전체 흐름',[['시각','장면','구분','모둠','별명','내용'],...F],[11,30,12,9,14,80]]]}
/* 엑셀 파일 만들기: 압축 없는 zip 안에 표를 넣는다 */
function xlsx(sh){const E=x=>String(x??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'),H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',M='http://schemas.openxmlformats.org/',C=n=>String.fromCharCode(65+n),f={};
 f['[Content_Types].xml']=H+'<Types xmlns="'+M+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sh.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>';
 f['_rels/.rels']=H+'<Relationships xmlns="'+M+'package/2006/relationships"><Relationship Id="r1" Type="'+M+'officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
 f['xl/workbook.xml']=H+'<workbook xmlns="'+M+'spreadsheetml/2006/main" xmlns:r="'+M+'officeDocument/2006/relationships"><sheets>'+sh.map(([n],i)=>'<sheet name="'+E(n)+'" sheetId="'+(i+1)+'" r:id="s'+(i+1)+'"/>').join('')+'</sheets></workbook>';
 f['xl/_rels/workbook.xml.rels']=H+'<Relationships xmlns="'+M+'package/2006/relationships">'+sh.map((_,i)=>'<Relationship Id="s'+(i+1)+'" Type="'+M+'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="st" Type="'+M+'officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
 f['xl/styles.xml']=H+'<styleSheet xmlns="'+M+'spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="11"/><name val="맑은 고딕"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8EDFB"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs></styleSheet>';
 sh.forEach(([,R,W],i)=>{f['xl/worksheets/sheet'+(i+1)+'.xml']=H+'<worksheet xmlns="'+M+'spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+W.map((w,c)=>'<col min="'+(c+1)+'" max="'+(c+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+R.map((q,y)=>'<row r="'+(y+1)+'">'+q.map((v,x)=>typeof v==='number'?'<c r="'+C(x)+(y+1)+'" s="'+(y?0:1)+'"><v>'+v+'</v></c>':'<c r="'+C(x)+(y+1)+'" s="'+(y?0:1)+'" t="inlineStr"><is><t xml:space="preserve">'+E(v)+'</t></is></c>').join('')+'</row>').join('')+'</sheetData><autoFilter ref="A1:'+C(W.length-1)+Math.max(1,R.length)+'"/></worksheet>'});
 const T=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^n>>>1:n>>>1;return n>>>0}),crc=b=>{let c=-1;for(const x of b)c=T[(c^x)&255]^c>>>8;return(c^-1)>>>0},te=new TextEncoder,out=[],cd=[];let off=0,n=0;const u=(...a)=>{const b=new Uint8Array(a.reduce((s,[w])=>s+w,0)),d=new DataView(b.buffer);let p=0;for(const[w,v]of a){w===4?d.setUint32(p,v,true):d.setUint16(p,v,true);p+=w}return b};
 for(const k in f){const nm=te.encode(k),b=te.encode(f[k]),c=crc(b),h=[[2,20],[2,0x800],[2,0],[2,0],[2,0x21],[4,c],[4,b.length],[4,b.length],[2,nm.length],[2,0]];out.push(u([4,0x04034b50],...h),nm,b);cd.push(u([4,0x02014b50],[2,20],...h,[2,0],[2,0],[2,0],[4,0],[4,off]),nm);off+=30+nm.length+b.length;n++}
 const cl=cd.reduce((s,b)=>s+b.length,0);return new Blob([...out,...cd,u([4,0x06054b50],[2,0],[2,0],[2,n],[2,n],[4,cl],[4,off],[2,0])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
const saveAll=()=>{snap();return saveFile(room,sheets(),new Date)};
async function saveFile(room,sh,d){const z=x=>String(x).padStart(2,'0'),name='소통방 기록 '+room+' '+d.getFullYear()+z(d.getMonth()+1)+z(d.getDate())+'-'+z(d.getHours())+z(d.getMinutes())+'.xlsx',b=xlsx(sh);
 if(window.claude?.use){const k=await Promise.race([claude.use('downloads'),new Promise(r=>setTimeout(()=>r(null),4000))]);if(!k){say('이 화면에서는 저장할 수 없습니다');return false}try{await k.save({filename:name,data:b})}catch(e){return false}}
 else{const a=el('a');a.href=URL.createObjectURL(b);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}
 say('기록을 저장했습니다');return true}
/* ---------- 질문함 ---------- */
const QI=P.findIndex(p=>p.qa);
function drawQa(){const a=Object.entries(notes).filter(([,n])=>n.i===QI),b=$('#qb');if(b)b.textContent=(host?'궁금한 점':'질문')+(a.length?' '+a.length:'');if($('#qa').hidden)return;const c=([,n])=>Object.keys(n.l||{}).length;a.sort((x,y)=>c(y)-c(x)||y[1].t-x[1].t);$('#qal').replaceChildren(...(a.length?a.map(noteEl):[el('p','아직 질문이 없습니다. 연수 중 아무 때나 적어 주세요.')]))}
$('#qax').onclick=()=>{$('#qa').hidden=true;$('#qb')?.focus()};
$('#qaf').onsubmit=e=>{e.preventDefault();const i=$('#qat'),x=i.value.trim();if(!x)return;net.set('notes/'+rid(),{u:net.id,n:me?me.n:'발표자',i:QI,x,t:Date.now()});i.value=''};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#qa').hidden)$('#qax').click()});
/* ---------- 효과음: 파일 없이 만든 짧은 소리 ---------- */
let AC=null,sOn=(store.get('snd')??(host?'1':'0'))==='1',sT={},sFrom=1/0;
const SND={join:[[523,0,.09],[784,.08,.14]],msg:[[880,0,.07]],send:[[660,0,.06],[990,.05,.08]],tick:[[1175,0,.05]],move:[[392,0,.1],[523,.09,.1],[659,.18,.1],[784,.27,.22]],topic:[[784,0,.22],[587,.2,.36]],end:[[659,0,.3],[523,.28,.3],[392,.56,.6]]},GAP={join:500,msg:700};
function snd(n,force){if(!sOn||(!force&&performance.now()<sFrom)||!AC)return;const t=performance.now();if(GAP[n]&&t-(sT[n]||-1e9)<GAP[n])return;sT[n]=t;if(AC.state==='suspended')AC.resume();for(const[f,d,l]of SND[n]){const o=AC.createOscillator(),v=AC.createGain(),a=AC.currentTime+d+.01;o.type='triangle';o.frequency.value=f;v.gain.setValueAtTime(0,a);v.gain.linearRampToValueAtTime(n==='msg'||n==='join'?.07:.16,a+.012);v.gain.exponentialRampToValueAtTime(.0008,a+l+.12);o.connect(v).connect(AC.destination);o.start(a);o.stop(a+l+.15)}}
addEventListener('pointerdown',()=>{try{AC??=new AudioContext;if(AC.state==='suspended')AC.resume()}catch(e){}},{capture:true});
const sndBtn=B=>{const b=B('',()=>{sOn=!sOn;store.set('snd',sOn?'1':'0');f();snd('send',true)}),f=()=>{b.textContent=sOn?'소리 끄기':'소리 켜기'};f();return b};
/* 참석자 소리 단추는 위 칸 오른쪽에 둔다 */
function topSnd(){if($('#snd'))return;const b=el('button');b.id='snd';b.type='button';const f=()=>{b.title=sOn?'소리 끄기':'소리 켜기';b.setAttribute('aria-label',b.title);b.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.6L12 18.5v-13L7.6 9.5z" fill="currentColor"/>'+(sOn?'<path d="M15.5 9a4.2 4.2 0 010 6M18.2 6.5a8 8 0 010 11"/>':'<path d="M16 9.5l5 5M21 9.5l-5 5"/>')+'</svg>'};b.onclick=()=>{sOn=!sOn;store.set('snd',sOn?'1':'0');f();snd('send',true)};f();$('#top').append(b)}
/* ---------- 움직임 ---------- */
const keys=new Set;let lastPush=0,joy=[0,0];
/* 휴대폰과 태블릿은 조이스틱으로 움직인다 */
let tch=matchMedia('(pointer:coarse)').matches;const touchy=()=>tch;
{const j=document.querySelector('#joy'),k=j.firstElementChild;let id=null;
 const mv=e=>{const r=j.getBoundingClientRect(),R=r.width/2;let x=(e.clientX-r.left-R)/(R*.62),y=(e.clientY-r.top-R)/(R*.62),m=Math.hypot(x,y);if(m>1){x/=m;y/=m;m=1}joy=m<.22?[0,0]:[x,y];k.style.transform='translate('+x*R*.62+'px,'+y*R*.62+'px)'},
 up=e=>{if(e&&e.pointerId!==id)return;id=null;joy=[0,0];k.style.transform='';j.classList.remove('on')};
 j.addEventListener('pointerdown',e=>{if(id!==null)return;id=e.pointerId;j.setPointerCapture(id);j.classList.add('on');document.activeElement?.blur();mv(e);e.preventDefault()});j.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e)});j.addEventListener('pointerup',up);j.addEventListener('pointercancel',up);j.addEventListener('contextmenu',e=>e.preventDefault());addEventListener('blur',()=>up());
 addEventListener('touchstart',()=>{if(!tch){tch=true;pk='';pbar()}},{passive:true})}
/* 화면 자판이 올라오면 보이는 높이에 맞춘다 */
if(window.visualViewport){const f=()=>{const h=visualViewport.height;document.documentElement.style.setProperty('--vh',h+'px');scrollTo(0,0)};visualViewport.addEventListener('resize',f);f()}

const DIR={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
const typing=()=>/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'');
addEventListener('keydown',e=>{if(e.isComposing)return;const a=document.activeElement,emp=a?.id==='sayin'&&!a.value;if(DIR[e.key]&&(!typing()||emp)&&!a?.closest?.('#set,#qa,#join')){keys.add(e.key);e.preventDefault()}else if((e.key==='PageUp'||e.key==='PageDown')&&!host&&R0.size){const l=[...R0.values()][0].log;l.scrollBy({top:(e.key==='PageUp'?-.8:.8)*l.clientHeight});e.preventDefault()}else if(e.key==='Enter'&&(!a||a===document.body)){const i=$('#sayin');if(i){i.focus();e.preventDefault()}}});
addEventListener('keyup',e=>keys.delete(e.key));addEventListener('blur',()=>keys.clear());
function push(){if(me)net.set('players/'+net.id,{...me,x:Math.round(me.x),y:Math.round(me.y)})}
const cv=$('#cv'),g=cv.getContext('2d'),U=2.5;let K=2,LW=640,LH=360,LX=0,LY=0,ds=1,sc=1,ox=0,oy=0,bg=null,bgk='';
/* 낮은 해상도로 그린 뒤 정수 배로 키워 도트가 또렷하게 보이도록 한다 */
const inset=()=>{const s=$('#stage').getBoundingClientRect(),t=$('#top').getBoundingClientRect(),b=$('#bar').getBoundingClientRect(),d=$('#side').getBoundingClientRect(),o={t:Math.max(0,t.bottom-s.top),b:b.height?Math.max(0,s.bottom-b.top):0,r:0,w:s.width,h:s.height};if(d.width){if(d.width<s.width*.7)o.r=s.right-d.left;else o.b=s.bottom-d.top}$('#app').style.setProperty('--jb',Math.max(0,s.bottom-b.top)+'px');$('#stage').style.setProperty('--t',o.t+'px');$('#stage').style.setProperty('--b',o.b+'px');return o};
let IN={t:0,b:0,r:0,w:1,h:1},Z=1,cam=0;
const fit=()=>{IN=inset();const d=Math.min(devicePixelRatio||1,2);Z=!host&&me&&IN.w<IN.h*.8&&!/ask|do/.test(P[S.i].k)?P[S.i].k==='lobby'||P[S.i].k==='talk'?1.9:1.5:1;cv.style.width=Z*100+'%';const w=IN.w*d*Z,h=IN.h*d;if(!w||!h)return;const aw=(IN.w-IN.r)*d*Z,ah=(IN.h-IN.b-IN.t*.7)*d,u=Math.max(Math.min(aw/640,ah/346),.4);K=Math.max(1,Math.ceil(u-.15));LW=Math.ceil(w/u);LH=Math.ceil(h/u);cv.width=LW*K;cv.height=LH*K;ds=cv.width/(IN.w*Z);LX=Math.round((aw/u-640)/2);LY=Math.round(IN.t*.7*d/u+(ah/u-346)/2-22);sc=K/U;ox=LX*K;oy=LY*K;bg=null};
{const o=new ResizeObserver(fit);for(const k of['#stage','#top','#bar','#side'])o.observe($(k))}
cv.addEventListener('pointerdown',()=>document.activeElement?.blur());
/* ---------- 그리기 ---------- */
const rnd=(x,y)=>{x=Math.floor(x);y=Math.floor(y);let n=Math.imul(x,374761393)+Math.imul(y,668265263);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
function ground(){const p=P[S.i],k=S.i+'|'+LW+'|'+LH;if(bg&&bgk===k)return;bgk=k;bg=document.createElement('canvas');bg.width=LW;bg.height=LH;const c=bg.getContext('2d');
 const R=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(Math.round(x)+LX,Math.round(y)+LY,Math.round(w),Math.round(h))},L=-LX,E=LW-LX,TP=-LY,BT=LH-LY,Q=(x,y,f)=>R(x,y,1,1,f);
 const blob=(cx,cy,rx,ry,f)=>{for(let y=-ry;y<=ry;y++){const w=Math.round(rx*Math.sqrt(1-(y*y)/(ry*ry+.01)));if(w>0)R(cx-w,cy+y,w*2,1,f)}};
 // 하늘: 색 단계 사이를 점으로 섞는다
 const SKY=['#5fa8dc','#76b7e4','#90c8ec','#abd8f2','#c6e7f7'];for(let y=TP;y<166;y++){const v=Math.max(0,y+10)/36,n=Math.min(4,Math.floor(v)),q=v-n;R(L,y,E-L,1,SKY[n]);if(n<4&&q>.55)for(let x=L+(y&1)*2;x<E;x+=q>.8?2:4)Q(x,y,SKY[n+1])}
 for(const[x,y,s]of[[70,18,1],[250,34,.7],[430,14,1.1],[575,40,.8],[-90,30,1],[720,24,1]]){for(const[dx,dy,rx,ry]of[[0,0,26,6],[-12,-5,11,7],[6,-8,14,9],[20,-2,10,5]])blob(x+dx*s,y+dy*s,Math.round(rx*s),Math.round(ry*s),'#ffffff');R(x-24*s,y+4*s,46*s,2,'#d3e8f5')}
 // 산
 const ridge=(b,a,w,o,f,hi)=>{for(let x=L;x<E;x++){const h=Math.round(b-a*(Math.sin((x+o)/w)*.55+Math.sin((x+o)/w*2.3)*.28+Math.sin((x+o)/w*5.1)*.1));R(x,h,1,172-h,f);if((x+h)%3)R(x,h,1,2,hi);if(rnd(x,h)>.6)R(x,h+3+rnd(x,1)*20,2,1,hi)}};
 ridge(112,34,58,120,'#7fa9c4','#9dc0d6');ridge(134,20,40,30,'#5c8f8e','#77a8a0');ridge(150,10,26,80,'#4b8a5d','#66a56f');
 // 운동장 바닥
 R(L,164,E-L,BT-164,'#e6bf88');R(L,162,E-L,4,'#7a9a4e');R(L,166,E-L,2,'#c89a62');
 for(let y=168;y<BT;y++)for(let x=L;x<E;x++){const n=rnd(x,y);if(n>.985)R(x,y,2,1,'#d6a96f');else if(n<.012)Q(x,y,'#f3d6a6')}
 // 학교
 const bx=156,by=66,bw=328;R(bx,by,bw,98,'#efe3cd');R(bx+bw-6,by,6,98,'#d3c1a2');for(let y=by+6;y<158;y+=6)for(let x=bx+(y%12?0:6);x<bx+bw;x+=22)if(rnd(x,y)>.72)R(x,y,8,1,'#dfcfb2');R(bx,150,bw,14,'#b9a88c');for(let x=bx;x<bx+bw;x+=14)R(x,150,1,14,'#a39274');
 R(bx-5,by-8,bw+10,8,'#c0503c');R(bx-5,by-8,bw+10,2,'#dc7358');R(bx-5,by-1,bw+10,1,'#823226');
 for(let i=0;i<34;i++){R(320-1.35*i-3,30+i,2.7*i+6,1,i<4||0?'#c0503c':'#efe3cd');R(320-1.35*i-5,30+i,6,1,'#c0503c');R(320+1.35*i-1,30+i,6,1,'#a13f2f')}
 blob(320,50,10,10,'#39455c');blob(320,50,8,8,'#ffffff');R(319,44,2,7,'#39455c');R(320,50,5,2,'#d8432f');
 const win=(x,y)=>{R(x-2,y-2,30,24,'#ffffff');R(x-2,y+21,30,2,'#cbb997');R(x,y,26,20,'#4f7fae');R(x,y,26,3,'#3c6490');R(x+3,y+5,5,1,'#a9d3ee');R(x+2,y+7,4,1,'#a9d3ee');R(x+16,y+5,6,1,'#86bade');R(x+15,y+7,5,1,'#86bade');R(x+12,y,2,20,'#ffffff');R(x,y+9,26,1,'#dfe9f2')};
 for(let r=0;r<2;r++)for(let i=0;i<8;i++)if(!r||(i!==3&&i!==4))win(168+i*39+(i>3?4:0),78+r*36);
 R(292,112,56,52,'#39455c');R(290,108,60,5,'#c0503c');R(296,116,23,48,'#7db2da');R(321,116,23,48,'#7db2da');for(const x of[299,324]){R(x,120,4,12,'#b8dcf2');R(x+5,120,2,8,'#b8dcf2')}R(316,138,2,8,'#f0c860');R(322,138,2,8,'#f0c860');R(284,164,72,3,'#cfc3ae');R(280,167,80,3,'#b5a88f');
 // 게양대, 화단, 나무
 R(520,40,2,126,'#e8edf2');R(522,40,1,126,'#98a3b3');blob(521,38,2,2,'#f0c860');R(523,44,30,18,'#2f5fd0');R(523,44,30,2,'#5583e6');R(523,60,30,2,'#22459c');blob(538,53,6,6,'#ffffff');R(534,51,4,5,'#f0c860');R(539,51,4,5,'#f0c860');R(538,51,1,6,'#22459c');
 for(const[a,b]of[[158,284],[356,484]])for(let x=a;x<b;x+=9){blob(x+5,161,6,5,'#3d7d4d');R(x+2,157,3,1,'#6fb66c');if(rnd(x,9)>.35)R(x+4,158,2,2,['#e8759a','#f0c860','#ffffff'][Math.floor(rnd(x,3)*3)])}
 const tree=(x,y,s)=>{for(let i=-20;i<22;i++)if(Math.abs(i)<18*s)R(x+i+3,y,1,2,'#c39a62');R(x-3*s,y-20*s,6*s,20*s,'#7a4e30');R(x-3*s,y-20*s,2,20*s,'#9c6a42');const B=[[0,-38,19],[-11,-28,13],[12,-28,13]];for(const[dx,dy,r]of B)blob(x+dx*s,y+dy*s+1,Math.round(r*s)+1,Math.round(r*s*.86)+1,'#1f5138');for(const[dx,dy,r]of B)blob(x+dx*s,y+dy*s,Math.round(r*s),Math.round(r*s*.86),'#357a4a');for(const[dx,dy,r]of B)blob(x+(dx-4)*s,y+(dy-4)*s,Math.round(r*s*.62),Math.round(r*s*.5),'#53a05a');for(let i=0;i<34;i++){const a=rnd(i,x)*6.3,d=rnd(x,i)*17*s,X=x+Math.cos(a)*d,Y=y-34*s+Math.sin(a)*d*.8;R(X,Y,3,1,i%3?'#7cc272':'#28633f')}};
 for(const[x,s]of[[122,1.05],[78,.85],[34,1],[566,1],[604,.85],[640,1.05],[-10,.9],[-56,1],[-100,.9],[686,.9],[732,1],[776,.9]])if(x>L-20&&x<E+20)tree(x,168,s);
 // 놀이 기구와 의자
 for(const x of[60,560]){R(x,172,26,2,'#b9824c');R(x,176,26,2,'#8d5f35');R(x+2,178,2,5,'#4a4f60');R(x+22,178,2,5,'#4a4f60')}
 // 석회선
 const chalk=(x,y,w,h)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(rnd(x+i,y+j)>.07)Q(x+i,y+j,'#fffdf4')};
 if(p.k==='zone'){const F=['#d8432f','#2f5fd0','#2f9560','#7d55b8'];p.o.forEach((o,i)=>{const x=22+i*150;c.globalAlpha=.26;R(x,178,146,174,F[i]);c.globalAlpha=1;for(let y=180;y<352;y+=4)for(let q=x+(y%8?2:0);q<x+146;q+=8)if(rnd(q,y)>.55){c.globalAlpha=.3;Q(q,y,F[i]);c.globalAlpha=1}chalk(x,178,146,3);chalk(x,349,146,3);chalk(x,178,3,174);chalk(x+143,178,3,174)})}
 else if(p.k==='ox'){chalk(318,176,4,178);for(let y=-66;y<=66;y++)for(let x=-66;x<=66;x++){const d=Math.hypot(x,y);if(d<66&&d>54&&rnd(x+70,y+70)>.06)Q(168+x,266+y,'#fffdf4');}for(let i=-58;i<=58;i++)for(const s of[1,-1])chalk(472+i*s-6,266+i,13,1)}
 else{const oval=(x,y,w,h,r,f)=>{for(let j=0;j<h;j++){const d=j<r?r-j-.5:j>=h-r?j-(h-r)+.5:0,q=d?r-Math.sqrt(Math.max(0,r*r-d*d)):0;R(x+q,y+j,w-q*2,1,f)}};oval(44,184,552,160,80,'#fffdf4');oval(46,186,548,156,78,'#cf8450');for(const[d,f]of[[14,'#fffdf4'],[15,'#cf8450'],[29,'#fffdf4'],[30,'#cf8450'],[44,'#fffdf4'],[46,'#e6bf88']])oval(44+d,184+d*.86,552-2*d,160-1.72*d,Math.round(80-d*.86),f);
  for(let y=230;y<298;y++)for(let x=100;x<540;x++){const n=rnd(x,y);if(n>.985)R(x,y,2,1,'#d6a96f')}for(let y=186;y<342;y++)for(let x=46;x<594;x++)if(rnd(y,x)>.988){const v=c.getImageData?0:0;}
  chalk(312,186,2,38);for(let i=0;i<3;i++)chalk(318,190+i*12,5,5);chalk(220,263,200,2);for(let a=0;a<6.28;a+=.03)Q(320+Math.cos(a)*24,264+Math.sin(a)*18,'#fffdf4')}
}
/* ---------- 모둠 방 그림 ---------- */
const THEME=[
 {n:'도서관',w:['#e4d3b0','#d6c199','#8a5f3c'],f:'wood',c:['#c08a58','#b27c4b','#cf9c69'],rug:['#7c3f4c','#94525f','#e0c08c'],it:['shelf','shelf','globe','shelf','lamp','shelf','plant'],on:['win','clock','win']},
 {n:'카페',w:['#9cc4b2','#8bb5a2','#4f7a6b'],f:'check',c:['#f3ead8','#d9c4a3'],rug:['#c86f4a','#d9835d','#f4dfb8'],it:['counter','plant','sofa','lamp','table','plant'],on:['menu','win','menu']},
 {n:'과학실',w:['#d5e4ee','#c4d7e4','#7f9cb0'],f:'tile',c:['#eef3f6','#dfe8ee','#cbd8e1'],rug:['#4f86a8','#5f97b9','#bfe0ee'],it:['lab','cabinet','lab','scope','cabinet','plant'],on:['ptable','win','ptable']},
 {n:'음악실',w:['#d9cbe6','#cbbadb','#7f6a9c'],f:'wood',c:['#b98a63','#a97a54','#c99b75'],rug:['#5a4a86','#6b5a9b','#d8c7ee'],it:['piano','stand','speaker','drum','stand','plant'],on:['notes','win','notes']},
 {n:'미술실',w:['#f5e3c6','#ead3ae','#c08a5a'],f:'tile',c:['#f7efe2','#ecdfca','#dccbb0'],rug:['#3f8f86','#52a298','#cdeae2'],it:['easel','paint','easel2','plant','easel','paint'],on:['pics','win','pics']},
 {n:'캠핑장',w:null,f:'grass',c:['#7fae5e','#73a253','#8fbd6d'],rug:null,it:['tent','tree','fire','log','tree','tent'],on:[]}];
const RB=new Map;
function roomBg(ti,W,H,F){const key=[ti,W,H,F].join(),old=RB.get(key);if(old)return old;if(RB.size>40)RB.clear();const T=THEME[ti],cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
 const R=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))},B=(cx,cy,rx,ry,f)=>{for(let y=-ry;y<=ry;y++){const w=Math.round(rx*Math.sqrt(1-(y*y)/(ry*ry+.01)));if(w>0)R(cx-w,cy+y,w*2,1,f)}};
 // 벽
 if(T.w){R(0,0,W,F,T.w[0]);for(let x=0;x<W;x+=16)R(x,0,1,F,T.w[1]);R(0,F-26,W,26,T.w[1]);R(0,F-27,W,2,T.w[2]);for(let x=8;x<W;x+=24)R(x,F-22,16,16,T.w[0]);R(0,F-4,W,4,T.w[2])}
 else{const s=['#23345f','#2c4273','#3a568a','#5273a3','#7a97bd'];for(let y=0;y<F;y++)R(0,y,W,1,s[Math.min(4,Math.floor(y/F*5))]);for(let i=0;i<W/9;i++)R(rnd(i,1)*W,rnd(i,2)*F*.6,rnd(i,3)>.8?2:1,1,'#f5efcf');B(W*.86,F*.2,11,11,'#f7edc4');B(W*.86-5,F*.2-3,9,9,s[0]);for(let x=0;x<W;x++){const h=16+Math.sin(x/37)*9+Math.sin(x/13)*4;R(x,F-h,1,h,'#24483f')}}
 // 바닥
 if(T.f==='wood'){R(0,F,W,H-F,T.c[0]);for(let y=F,r=0;y<H;y+=9,r++){R(0,y,W,1,T.c[1]);for(let x=(r%3)*23-10;x<W;x+=62)R(x,y,1,9,T.c[1]);for(let x=0;x<W;x+=31)if(rnd(x,y)>.55)R(x+rnd(y,x)*20,y+4,9,1,T.c[2])}}
 else if(T.f==='check'){for(let y=F,r=0;y<H;y+=14,r++)for(let x=0,q=0;x<W;x+=20,q++)R(x,y,20,14,T.c[(r+q)%2])}
 else if(T.f==='tile'){R(0,F,W,H-F,T.c[0]);for(let y=F;y<H;y+=15)R(0,y,W,1,T.c[2]);for(let x=0;x<W;x+=22)R(x,F,1,H-F,T.c[2]);for(let y=F;y<H;y+=15)for(let x=0;x<W;x+=22)if(rnd(x,y)>.7)R(x+1,y+1,21,14,T.c[1])}
 else{R(0,F,W,H-F,T.c[0]);for(let i=0;i<W*(H-F)/70;i++){const x=rnd(i,7)*W,y=F+rnd(i,8)*(H-F);R(x,y,2,1,T.c[1+i%2]);if(i%9===0)R(x,y-1,1,2,T.c[2]);if(i%61===0)R(x,y,2,2,['#f6e38a','#f3f3f3','#eaa0b4'][i%3])}}
 R(0,F,W,3,'rgba(40,25,20,.18)');
 if(T.rug){const w=Math.min(W*.62,300),h=(H-F)*.56,x=(W-w)/2,y=F+(H-F)*.27;R(x-2,y+2,w+4,h,'rgba(40,25,20,.18)');R(x,y,w,h,T.rug[0]);R(x+4,y+4,w-8,h-8,T.rug[2]);R(x+6,y+6,w-12,h-12,T.rug[1]);for(let i=0;i<w;i+=5){R(x+i,y-2,2,2,T.rug[2]);R(x+i,y+h,2,2,T.rug[2])}}
 const y=F+5,BK=['#c0503c','#2f5fd0','#e0a93c','#3d7d4d','#7d55b8','#d9785a','#4a8fae'];
 const pot=(x,s)=>{R(x+5,y-9,12,9,'#b9613f');R(x+4,y-10,14,3,'#d07a55');for(const[a,b,r]of[[11,-20,8],[5,-16,6],[17,-16,6],[11,-27,6]])B(x+a,y+b,r,r-1,'#2f6f45');for(const[a,b]of[[9,-22],[4,-18],[16,-18],[12,-29]])R(x+a,y+b,3,2,'#66ad6c')};
 const I={
  shelf(x){R(x,y-64,48,64,'#6e4526');R(x+2,y-62,44,60,'#4d2f1a');for(let r=0;r<4;r++){const by=y-49+r*15;let q=x+4;while(q<x+42){const w=2+Math.floor(rnd(q,by)*3),h=8+Math.floor(rnd(by,q)*4);R(q,by-h,w,h,BK[Math.floor(rnd(q,r+3)*7)]);R(q,by-h+2,w,1,'rgba(255,255,255,.45)');q+=w+(rnd(q,9)>.85?3:0)}R(x+2,by,44,2,'#94623a')}R(x,y-64,48,2,'#a06d42');return 50},
  globe(x){R(x+8,y-4,10,4,'#6e4526');R(x+12,y-10,2,7,'#8a5f3c');B(x+13,y-19,9,9,'#3f86bf');R(x+8,y-24,7,5,'#6bb36a');R(x+13,y-17,6,4,'#6bb36a');R(x+7,y-25,3,2,'#bfe3f5');return 28},
  lamp(x){R(x+7,y-3,10,3,'#4a4f60');R(x+11,y-44,2,42,'#6b7186');B(x+12,y-50,14,12,'rgba(255,232,150,.22)');R(x+5,y-56,14,3,'#f2cf74');R(x+3,y-53,18,9,'#ffe3a0');return 26},
  plant(x){pot(x);return 26},
  counter(x){R(x,y-30,92,30,'#7a4e30');R(x,y-33,92,5,'#f1dfc0');for(let i=4;i<92;i+=15)R(x+i,y-24,11,20,'#8f6040');R(x+8,y-54,24,21,'#3b4152');R(x+10,y-52,20,5,'#8fa2b8');R(x+16,y-45,8,4,'#c0503c');R(x+18,y-38,5,5,'#fff');for(const i of[42,50,58]){R(x+i,y-39,6,6,'#ffffff');R(x+i+6,y-38,2,3,'#dfe5ee')}R(x+68,y-47,18,14,'#cfe5ee');R(x+70,y-41,6,6,'#e0a93c');R(x+78,y-41,6,6,'#c86f4a');return 98},
  sofa(x){R(x,y-26,62,22,'#4a6fa5');R(x+2,y-26,58,3,'#6a8fc4');R(x,y-14,62,11,'#5a80b8');R(x-3,y-18,7,16,'#3f6094');R(x+58,y-18,7,16,'#3f6094');R(x+30,y-13,1,9,'#3f6094');R(x+6,y-22,11,9,'#f2cf74');R(x+2,y-3,4,3,'#4d2f1a');R(x+56,y-3,4,3,'#4d2f1a');return 72},
  table(x){R(x+4,y-20,36,4,'#a06d42');R(x+4,y-20,36,1,'#cf9c69');R(x+20,y-16,4,14,'#7a4e30');R(x+14,y-3,16,3,'#7a4e30');R(x+11,y-26,6,6,'#fff');R(x+25,y-28,5,8,'#66ad6c');R(x-6,y-14,8,3,'#c86f4a');R(x-5,y-11,2,11,'#7a4e30');R(x,y-11,2,11,'#7a4e30');R(x+43,y-14,8,3,'#c86f4a');R(x+44,y-11,2,11,'#7a4e30');R(x+49,y-11,2,11,'#7a4e30');return 58},
  lab(x){R(x,y-26,80,26,'#5f7688');R(x-2,y-30,84,5,'#f4f8fa');for(let i=5;i<80;i+=19)R(x+i,y-21,14,18,'#71899b');const fl=(q,f)=>{R(x+q+3,y-44,4,6,'#d8e8f0');R(x+q+1,y-39,8,3,'#d8e8f0');R(x+q,y-36,10,6,f)};fl(6,'#5fc2a6');fl(20,'#e88aa4');R(x+38,y-41,3,11,'#b8cdd9');R(x+38,y-36,3,6,'#f0c860');R(x+44,y-41,3,11,'#b8cdd9');R(x+44,y-37,3,7,'#7d9ff0');R(x+62,y-48,4,14,'#39455c');R(x+58,y-50,8,4,'#39455c');R(x+56,y-33,16,3,'#39455c');R(x+66,y-42,4,9,'#6b7a94');return 88},
  cabinet(x){R(x,y-62,40,62,'#8ea6b6');R(x+3,y-59,16,38,'#c9e2ee');R(x+21,y-59,16,38,'#c9e2ee');for(const r of[0,1,2])for(const q of[5,10,24,30])R(x+q,y-53+r*12,4,6,BK[(r*4+q)%7]);for(const r of[0,1])R(x+3,y-47+r*12,34,1,'#7f9cb0');R(x+3,y-18,16,15,'#a3bac8');R(x+21,y-18,16,15,'#a3bac8');return 46},
  scope(x){R(x+4,y-3,26,3,'#4a4f60');R(x+15,y-26,3,23,'#6b7186');R(x+6,y-18,3,15,'#6b7186');R(x+25,y-18,3,15,'#6b7186');for(let i=0;i<22;i++)R(x+4+i,y-26-i*.7,3,7,i>17?'#f0c860':'#d9e2ea');return 38},
  piano(x){R(x,y-48,70,48,'#2b2734');R(x,y-48,70,3,'#4c4660');R(x+3,y-42,64,14,'#3a3547');R(x-3,y-24,76,7,'#1f1c28');R(x,y-23,70,5,'#ffffff');for(let i=3;i<68;i+=5)R(x+i,y-23,2,3,'#1f1c28');R(x+26,y-44,18,14,'#fff8e6');for(const i of[0,4,8])R(x+29,y-41+i,12,1,'#8d8698');R(x+28,y-9,14,2,'#7a3f4c');return 78},
  stand(x){R(x+8,y-26,2,26,'#6b7186');R(x+3,y-3,12,2,'#6b7186');R(x,y-38,18,13,'#3b4152');R(x+2,y-37,14,10,'#fff8e6');for(const i of[2,5])R(x+4,y-37+i,9,1,'#39455c');return 24},
  speaker(x){R(x,y-50,24,50,'#33303f');B(x+12,y-37,8,8,'#575268');B(x+12,y-37,4,4,'#1f1c28');B(x+12,y-15,10,10,'#575268');B(x+12,y-15,5,5,'#1f1c28');return 30},
  drum(x){B(x+26,y-13,15,13,'#c0503c');B(x+26,y-13,12,10,'#f8f1e2');R(x+4,y-26,15,11,'#d9785a');R(x+4,y-27,15,2,'#fff');R(x+33,y-26,15,11,'#d9785a');R(x+33,y-27,15,2,'#fff');R(x+3,y-15,2,15,'#6b7186');R(x+48,y-15,2,15,'#6b7186');R(x-4,y-41,17,2,'#f0c860');R(x+4,y-39,1,38,'#6b7186');R(x+40,y-41,17,2,'#f0c860');R(x+48,y-39,1,38,'#6b7186');return 62},
  easel(x,v){R(x+6,y-52,3,52,'#8a5f3c');R(x+25,y-52,3,52,'#8a5f3c');R(x+16,y-56,2,54,'#6e4526');R(x+1,y-46,32,26,'#fffdf4');if(v){B(x+17,y-34,8,8,'#f2a65a');R(x+3,y-28,28,6,'#4a8fae')}else{R(x+3,y-44,28,12,'#a9d3ee');R(x+3,y-32,28,10,'#7fae5e');B(x+24,y-39,3,3,'#f2cf74');B(x+11,y-32,6,6,'#3d7d4d')}R(x,y-20,34,3,'#a06d42');return 42},
  easel2(x){return I.easel(x,1)},
  paint(x){R(x,y-30,46,30,'#a06d42');R(x-2,y-33,50,4,'#cf9c69');for(let i=0;i<5;i++){R(x+3+i*9,y-41,7,8,BK[i]);R(x+3+i*9,y-42,7,2,'#f4f8fa')}for(const r of[0,1]){R(x+3,y-26+r*12,40,9,'#7a4e30');R(x+20,y-22+r*12,6,2,'#f0c860')}return 54},
  tent(x){for(let i=0;i<44;i++){const w=i*1.75;R(x+40-w/2,y-46+i,w,1,i%12<6?'#e0793f':'#f4b45f')}for(let i=0;i<30;i++)R(x+40-i*.33,y-32+i,i*.66,1,'#4a2c26');R(x+39,y-50,2,6,'#6e4526');return 88},
  tree(x){R(x+17,y-30,7,30,'#5b3a24');for(const[a,b,r]of[[20,-30,18],[20,-44,14],[20,-56,9]])for(let i=0;i<r;i++)R(x+a-i,y+b-r+i*1.3,i*2,2,i%5===4?'#2c5f45':'#36745a');return 48},
  fire(x){R(x+2,y-4,26,4,'#5b3a24');R(x+5,y-7,20,3,'#7a4e30');B(x+15,y-15,15,12,'rgba(255,190,90,.25)');B(x+15,y-13,7,8,'#e8622f');B(x+15,y-11,4,6,'#ffd15c');R(x+14,y-24,3,6,'#f2a65a');return 36},
  log(x){R(x,y-10,46,10,'#7a4e30');R(x,y-10,46,2,'#a06d42');B(x+45,y-5,4,5,'#cf9c69');B(x+45,y-5,2,3,'#a06d42');return 58}};
 const O={win(x,t){R(x-3,t-3,44,46,'#fffdf6');R(x,t,38,38,'#8cc6ea');R(x,t,38,14,'#6fb2de');B(x+12,t+15,7,3,'#fff');B(x+28,t+23,6,2,'#fff');R(x,t+31,38,7,'#7fae5e');R(x+18,t,2,38,'#fffdf6');R(x,t+18,38,2,'#fffdf6');R(x-5,t+41,48,3,'#d9c7a3');return 44},
  clock(x,t){B(x+12,t+16,12,12,'#39455c');B(x+12,t+16,10,10,'#fff');R(x+12,t+9,1,8,'#39455c');R(x+12,t+16,6,1,'#d8432f');return 26},
  menu(x,t){R(x,t,50,34,'#8a5f3c');R(x+2,t+2,46,30,'#2f3b3a');R(x+12,t+5,26,2,'#f4dfb8');for(const i of[11,17,23]){R(x+6,t+i,20,1,'#cfe0d8');R(x+38,t+i,7,1,'#f0c860')}return 52},
  ptable(x,t){R(x,t,56,36,'#ffffff');for(let r=0;r<5;r++)for(let q=0;q<9;q++)if(!(r===0&&q>0&&q<8)&&!(r===1&&q>1&&q<5))R(x+4+q*5.4,t+5+r*5.6,4.4,4.6,['#f2a65a','#7fb8e0','#8fc98a','#d9a0d0'][(q+r)%4]);return 58},
  notes(x,t){R(x,t,50,32,'#fffdf4');for(let i=0;i<5;i++)R(x+4,t+8+i*4,42,1,'#9a90ab');for(const[a,b]of[[10,18],[20,14],[30,20],[40,12]]){B(x+a,t+b,2,2,'#39324a');R(x+a+1,t+b-9,1,9,'#39324a')}return 52},
  pics(x,t){R(x-4,t,74,1,'#8a5f3c');['#f2cf74','#a9d3ee','#f0b0b8'].forEach((f,i)=>{R(x+i*24,t+3,18,22,'#fff');R(x+2+i*24,t+5,14,14,f);R(x+7+i*24,t-1,3,5,'#c0503c')});return 72}};
 if(T.on.length){let x=16,i=0;while(x<W-44){x+=O[T.on[i++%T.on.length]](x,Math.max(6,F-112))+Math.max(20,W*.05)}}
 let x=10,i=0;while(x<W-30){const k=T.it[i++%T.it.length],need={tent:80,counter:92,lab:82,piano:72}[k]||46;if(x+need>W-2){if(x+26<W){T.w?pot(x):0}break}R(x+2,y-1,need-6,3,'rgba(40,25,20,.2)');x+=I[k](x)+8}
 RB.set(key,cv);return cv}

function guy(c,p,x,y,s,w,t,dir){const f=w?Math.floor(t/130)%4:(t+(p.sd||0))%3600<130?9:0,im=Sprite.get(p.k||0,p.c??null,p.h??null,dir||'down',f);c.imageSmoothingEnabled=false;c.drawImage(im,Math.round(x-Sprite.SW*s/2),Math.round(y-Sprite.foot*s),Sprite.SW*s,Sprite.SH*s)}
const FT='"Galmuri11",Pretendard,"Malgun Gothic",sans-serif';
/* 캐릭터, 이름, 말풍선을 그리는 붓. 말풍선끼리 겹치면 위로 올린다 */
function pen(g,K,W,top){const used=[],fz=K===1?12:K===2?18:12*Math.max(1,Math.round(K*.7));return{
 body(q,X,Y,t){g.fillStyle='rgba(30,22,30,.28)';g.beginPath();g.ellipse(X,Y-K*.5,10*K,3*K,0,0,7);g.fill();guy(g,q,X,Y,K,q.w,t,q.dir)},
 name(s,X,Y,own){g.font='bold '+fz+'px '+FT;g.textAlign='center';g.textBaseline='middle';const w=g.measureText(s).width/2+K*2;pad=K*3;X=Math.min(Math.max(X,w+pad),W-w-pad);const hh=fz*1.35;g.fillStyle=own?'#ffd84d':'rgba(24,26,44,.86)';g.beginPath();g.roundRect(Math.round(X-w-pad+K*2),Math.round(Y),Math.round(w*2+pad*2-K*4),Math.round(hh),K*2);g.fill();g.fillStyle=own?'#1c1e30':'#ffffff';g.fillText(s,X,Math.round(Y+hh*.54))},
 bub(s,X,Y,o={}){const z=o.big?fz*1.5:fz,mw=(o.w||130)*K,pad=Math.round(z*.55);g.font=(o.big?'bold ':'')+z+'px '+FT;let L=[''];for(const w of String(s).split(' ')){let q=(L.at(-1)+' '+w).trim();if(g.measureText(q).width<=mw){L[L.length-1]=q;continue}if(L.at(-1))L.push('');q=w;while(g.measureText(q).width>mw){let n=q.length;while(n>1&&g.measureText(q.slice(0,n)).width>mw)n--;L[L.length-1]=q.slice(0,n);L.push('');q=q.slice(n)}L[L.length-1]=q}
  const mx=o.n||3;if(L.length>mx){L=L.slice(0,mx);let e=L[mx-1];while(e&&g.measureText(e+'…').width>mw)e=e.slice(0,-1);L[mx-1]=e+'…'}
  const w=Math.ceil(Math.max(...L.map(q=>g.measureText(q).width)))+pad*2,lh=Math.round(z*1.3),h=L.length*lh+Math.round(pad*.9),x=Math.round(Math.min(Math.max(X-w/2,3*K),W-w-3*K)),y0=Math.round(Y-h);let y=y0;for(let i=0;i<30&&used.some(u=>x<u[0]+u[2]&&x+w>u[0]&&y<u[1]+u[3]&&y+h>u[1]);i++)y-=3*K;y=Math.max(top||0,y);if(o.skip&&used.some(u=>x<u[0]+u[2]&&x+w>u[0]&&y<u[1]+u[3]&&y+h>u[1]))return;used.push([x,y,w,h]);
  g.fillStyle='rgba(20,20,40,.22)';g.beginPath();g.roundRect(x,y+K*1.5,w,h,5*K);g.fill();g.fillStyle=o.bg||'#ffffff';g.beginPath();g.roundRect(x,y,w,h,5*K);g.fill();if(!o.big&&!o.flat&&y===y0){const q=Math.min(Math.max(X,x+8*K),x+w-8*K);g.beginPath();g.moveTo(q-4*K,y+h-1);g.lineTo(q+4*K,y+h-1);g.lineTo(q,y+h+4*K);g.fill()}
  g.fillStyle=o.fg||'#1c1e30';g.textAlign='center';g.textBaseline='middle';L.forEach((q,i)=>g.fillText(q,Math.round(x+w/2),Math.round(y+pad*.45+lh*(i+.54))))}}}
const status=(q,B,X,Y,t)=>{if(q.s)B.bub(q.s==='done'?'다 했어요':'도와주세요',X,Y,{fg:'#fff',bg:q.s==='done'?'#2a8a57':'#d2402c'})};
let tp=performance.now();
function step(dt,t){
 if(me){let dx=0,dy=0;for(const k of keys){dx+=DIR[k][0];dy+=DIR[k][1]}dx+=joy[0];dy+=joy[1];
  const m=Math.hypot(dx,dy);if(m){me.x=Math.min(1560,Math.max(40,me.x+dx/m*330*dt));me.y=Math.min(880,Math.max(470,me.y+dy/m*330*dt));me.mv=1;if(t-lastPush>140){lastPush=t;push()}}else if(me.mv){delete me.mv;push()}}
 for(const k in players){const q=players[k],own=me&&k===net.id,T=own?me:q,d=Math.hypot(T.x-q.px,T.y-q.py),z=own?1:Math.min(1,dt*(d>500?2.4:5));q.px+=(T.x-q.px)*z;q.py+=(T.y-q.py)*z;q.w=d>5||(own&&me.mv);if(q.w){const vx=T.x-(q.lx??T.x-1),vy=T.y-(q.ly??T.y),dx=z===1?vx:T.x-q.px,dy=z===1?vy:T.y-q.py;if(Math.abs(dx)+Math.abs(dy)>.5)q.dir=Math.abs(dx)>Math.abs(dy)*.8?(dx<0?'left':'right'):dy<0?'up':'down';q.idle=0}else q.idle=(q.idle||0)+dt;if(q.idle>1.2)q.dir='down';q.lx=T.x;q.ly=T.y;q.sd??=Math.random()*3600}}
function drawField(t){ground();g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;g.drawImage(bg,0,0,LW*K,LH*K);const p=P[S.i],A=Object.entries(players).sort((a,b)=>a[1].py-b[1].py),X=x=>ox+x*sc,Y=y=>oy+y*sc,B=pen(g,K,cv.width-IN.r*ds,IN.t*ds);
 if(p.k==='zone')p.o.forEach((o,i)=>{const n=A.filter(([,q])=>q.x>=56+i*374&&q.x<430+i*374).length;B.bub(o+' '+n+'명',X(237+i*375),Y(482),{fg:'#fff',bg:['#d2402c','#2f5fd0','#2a8a57','#7d55b8'][i],w:146,flat:1})});
 if(p.k==='ox'){const n=A.filter(([,q])=>q.x<800).length;B.bub('O '+n+'명',X(420),Y(500),{fg:'#fff',bg:'#2f5fd0',big:1});B.bub('X '+(A.length-n)+'명',X(1180),Y(500),{fg:'#fff',bg:'#d2402c',big:1})}
 for(const[,q]of A)B.body(q,X(q.px),Y(q.py),t);
 for(const[k,q]of A)B.name(q.n,X(q.px),Y(q.py)+4*K,k===net?.id);
 for(const[,q]of A){if(q.s)status(q,B,X(q.px),Y(q.py)-47*K,t);else if(q.sy&&t<q.su)B.bub(q.sy,X(q.px),Y(q.py)-47*K)}}
/* 모둠 방: 위 절반은 대화창, 아래는 방바닥 */
function drawRoom(q,t){const c=q.cv,r=c.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),w=r.width*d,h=r.height*d;if(!w||!h)return;const solo=q.el.classList.contains('solo'),u=Math.max(.6,Math.min(h/(solo?host?300:345:265),w/(solo?host?270:235:215))),k=Math.max(1,Math.ceil(u-.15)),W=Math.ceil(w/u),H=Math.ceil(h/u),cr=q.el.querySelector('.card').getBoundingClientRect(),bot=host?0:IN.b*d/u,lb=(cr.bottom-r.top)*d/u,F=Math.round(lb+(H-bot-lb)*.24),y1=H-bot-24,y0=Math.min(y1-6,Math.max(F+20,Math.round(lb+(solo?78:70))));if(c.width!==W*k||c.height!==H*k){c.width=W*k;c.height=H*k}q.v={W,H,y0,y1};
 const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(roomBg(q.t%THEME.length,W,H,F),0,0,W*k,H*k);const A=here(q.t).map(i=>[i,players[i]]).sort((a,b)=>a[1].py-b[1].py),X=p=>Math.min(Math.max(p.px/1600*W,17),W-17)*k,Y=p=>(y0+(p.py-470)/410*(y1-y0))*k,B=pen(x,k,W*k,(lb+2)*k),now=performance.now();
 for(const[i,p]of A){B.body(p,X(p),Y(p),t);q.pos[i]=[X(p)/k*u/d,(Y(p)/k-52)*u/d]}for(const[i,p]of A)B.name(p.n,X(p),Y(p)+4*k,i===net.id);
 for(const[i,p]of [...A].sort((a,b)=>(bub[b[0]]?.m||0)-(bub[a[0]]?.m||0))){const b=bub[i];if(b&&b.e>now)B.bub(b.x,X(p),Y(p)-47*k,{w:solo?Math.min(190,W*.6):96,n:solo&&!host?2:1,skip:1})}}
let rt=0,eT=0;
function frame(t){const dt=Math.min((t-tp)/1000,.05);tp=t;step(dt,t);
 if(R0.size){if(!host||t-rt>66){rt=t;for(const q of R0.values())if(!q.el.hidden)drawRoom(q,t)}}else if(cv.width){drawField(t);if(Z>1){const w=IN.w,x=me?(ox+(players[net.id]?.px??me.x)*sc)/ds:w*Z/2;cam=Math.max(0,Math.min(w*(Z-1),x-w/2));cv.style.transform='translateX('+-Math.round(cam)+'px)'}else cv.style.transform=''}
 const e=$('#timer');if(S.end&&(P[S.i].k==='do'||P[S.i].k==='talk')){const r=Math.max(0,Math.ceil((S.end-Date.now())/1000));if(r)eT=S.end;else if(eT===S.end){eT=0;snd('end')}e.hidden=false;e.classList.toggle('last',r<=60);const x=r?Math.floor(r/60)+':'+String(r%60).padStart(2,'0'):'시간이 다 됐습니다';if(e.textContent!==x)e.textContent=x}else e.hidden=true;
 requestAnimationFrame(frame)}
requestAnimationFrame(frame);
/* ---------- 참석자 아래 칸: 장면마다 필요한 것만 ---------- */
const toggleQa=()=>{const q=$('#qa');q.hidden=!q.hidden;drawQa();if(!q.hidden)$('#qat').focus()};
let pk='';
function pbar(){if(host||!me)return;const p=P[S.i],inR=p.k==='talk'&&S.g?.[net.id]!=null,key=S.i+'|'+inR;$('#joy').hidden=!touchy()||p.k==='ask'||p.k==='do';if(pk===key)return;pk=key;const b=$('#bar'),B=(l,f,c)=>{const e=el('button',l,c);e.type='button';e.onclick=f;b.append(e);return e};b.replaceChildren();
 const input=(ph,mx,lb,go)=>{const f=el('form'),i=el('input');i.id='sayin';i.maxLength=mx;i.placeholder=ph;i.autocomplete='off';i.setAttribute('aria-label',ph);f.append(i,el('button',lb,'p'));f.onsubmit=e=>{e.preventDefault();const x=i.value.trim();if(!x)return;go(x);i.value='';if(p.k!=='talk'&&p.k!=='ask')i.blur()};b.append(f)};
 if(p.k==='ask')input(p.qa?'궁금한 점을 적어 주세요':'의견을 한 줄 적어 주세요',160,'붙이기',x=>net.set('notes/'+rid(),{u:net.id,n:me.n,i:S.i,x,t:Date.now()}));
 else if(inR)input('모둠에 말하기',120,'보내기',x=>net.set('talk/'+keyOf(S.g[net.id])+'/'+rid(),{u:net.id,n:me.n,k:me.k,...(me.c!=null&&{c:me.c}),...(me.h!=null&&{h:me.h}),x,p:S.tp||'',t:Date.now()}));
 else if(p.k==='ox'||p.k==='zone')b.append(el('p',(touchy()?'조이스틱으로':'방향키로')+(p.k==='ox'?' 걸어서 O나 X 쪽에 서 주세요':' 걸어서 내 답이 적힌 칸에 서 주세요')+(touchy()?p.k==='ox'?'. 왼쪽이 O, 오른쪽이 X입니다':'. 왼쪽부터 '+p.o.join(', ')+'입니다':'')));
 else if(p.k==='do'){const a=[];for(const[k,l]of[['done','다 했어요'],['help','도와주세요']]){const x=B(l,()=>{me.s=me.s===k?'':k;push();a.forEach(([y,q])=>y.setAttribute('aria-pressed',me.s===q))});x.setAttribute('aria-pressed',me.s===k);a.push([x,k])}}
 else input('말풍선으로 말하기',40,'말하기',x=>{me.sy=x;me.t=Date.now();push()});
 if(!p.qa)B('질문',toggleQa).id='qb';drawQa();topSnd()}
/* ---------- 발표자 아래 칸 ---------- */

function bar(){const b=$('#bar');b.replaceChildren();const B=(l,f,c,id)=>{const e=el('button',l,c);e.type='button';if(id)e.id=id;e.onclick=f;b.append(e);return e};
 if(!host)return;const tr=el('div');tr.id='topics';tr.hidden=true;
 const go=i=>{if(P[i]?.k==='talk'&&!topic())return startTopic(TP.l[0]);snap();return net.set('state',{i:Math.max(0,Math.min(P.length-1,i)),hosted:1,...keep(),hid:net.id})},tb=el('div');tb.id='tabs';P.forEach((p,i)=>{const o=B(p.t,()=>go(i),'',p.qa?'qb':'');o.dataset.i=i;tb.append(o)});b.append(tb,tr);
 B('모둠 나누기',()=>{big=null;divide()},'p','gd');B('주제 설정',openSet,'','gt');B('시간 다시 재기',()=>net.set('state',{...S,end:Date.now()+(S.th?.[S.tp]?.m||TP.m||6)*60000}),'','tm');
 const list=()=>Object.values(notes).sort((a,b)=>a.i-b.i||a.t-b.t);
 const tl=()=>Object.keys(talks).sort().flatMap(k=>{const[i,,t]=k.split('_');return Object.values(talks[k]).sort((a,b)=>a.t-b.t).map(m=>({q:P[i]?.t+' '+(+t+1)+'모둠',n:m.n,x:m.x,l:m.l}))});
 B('정리 맡길 문장 복사',()=>copy('아래는 연수 참석자들이 적은 의견이야. 비슷한 것끼리 묶어서 가장 많이 나온 것부터 정리해 줘. 의견에 없는 내용은 더하지 마.\n\n'+[...list().map(n=>P[n.i].q+'\t'+n.x),...tl().map(n=>n.q+'\t'+n.x)].join('\n')),'','cp');sndBtn(B);
 B('기록 모두 저장',saveAll);
 let w=0;B('방 비우기',e=>{if(!w){w=1;e.target.textContent='한 번 더 누르면 기록을 저장하고 지웁니다';setTimeout(()=>{w=0;e.target.textContent='방 비우기'},4000)}else saveAll().then(ok=>{if(!ok)return say('저장하지 못해서 지우지 않았습니다');if(net.live)closed=true;net.wipe();LG={e:[],a:{},t:{}};dropRoom(room);say('방을 비웠습니다');if(net.live)setTimeout(()=>location.reload(),1500)})},'dg')}
/* ---------- 입장 ---------- */
const v={k:Math.floor(Math.random()*Sprite.LIST.length),c:null,h:null,sd:0};const pv=()=>{const c=$('#pv').getContext('2d'),t=performance.now(),d=['down','right','up','left'][Math.floor(t/1100)%4];c.clearRect(0,0,192,276);guy(c,v,96,264,6,true,t,d);if(!$('#join').hidden)requestAnimationFrame(pv)};
const pick=k=>{v.k=k;v.c=v.h=null;document.querySelectorAll('#cast button').forEach((b,i)=>b.setAttribute('aria-pressed',i===k))};
Sprite.LIST.forEach((l,i)=>{const b=el('button');b.type='button';b.title=l[0];b.setAttribute('aria-label',l[0]);const c=el('canvas');c.width=32;c.height=46;c.getContext('2d').drawImage(Sprite.get(i,null,null,'down',0),0,0);b.append(c);b.onclick=()=>pick(i);$('#cast').append(b)});pick(v.k);requestAnimationFrame(pv);
$('#bc').onclick=()=>{v.c=((v.c??-1)+1)%Sprite.COL.length};$('#bh').onclick=()=>{v.h=((v.h??-1)+1)%Sprite.HC.length};$('#br').onclick=()=>{pick(Math.floor(Math.random()*Sprite.LIST.length));v.c=Math.floor(Math.random()*Sprite.COL.length);v.h=Math.floor(Math.random()*Sprite.HC.length)};
$('#js').onclick=openSet;$('#setx').onclick=()=>{$('#set').hidden=true};$('#setf').onsubmit=e=>{e.preventDefault();const l=$('#setl').value.split('\n').map(x=>x.trim().slice(0,120)).filter(Boolean);if(!l.length)return say('주제를 한 줄 이상 적어 주세요');TP={l,m:Math.max(0,Math.min(60,+$('#setm').value||0)),s:Math.max(2,Math.min(8,+$('#sets').value||4))};store.set('topics',JSON.stringify(TP));$('#set').hidden=true;if(net)drawTopics();say('주제를 저장했습니다')};
const m=location.search.match(/[?&]r=(\w+)/);if(m)$('#code').value=m[1];if(!FIREBASE){$('#code').value='1234';$('#nick').value=host?'':'선생님'}
/* 이 브라우저에서 연 방 목록. 방이 지워져도 기록은 이 브라우저에 30일 남긴다 */
const LIFE=216e5,myRooms=()=>{try{return JSON.parse(store.get('rooms')||'[]')}catch(e){return[]}},setRooms=L=>store.set('rooms',JSON.stringify(L.slice(0,40))),keepRoom=r=>setRooms([{r,t:Date.now()},...myRooms().filter(x=>x.k||x.r!==r)]),dropRoom=(r,k)=>{const n='rec.'+(k||r);store.del(n);if(!k)store.del('log.'+r);setRooms(myRooms().filter(x=>k?x.k!==k:x.k||x.r!==r))};
const recOf=x=>{try{const v=JSON.parse(store.get('rec.'+(x.k||x.r))||'null');return v?.sh?v:null}catch(e){return null}};
/* 지워진 방과 같은 번호로 새로 열면 예전 기록은 따로 둔다 */
function freshRoom(r){const x=myRooms().find(x=>!x.k&&x.r===r),v=x&&recOf(x);if(v){const k=r+'_'+v.t;store.set('rec.'+k,JSON.stringify(v));setRooms(myRooms().map(y=>y===x||!y.k&&y.r===r?{r,t:v.t,k}:y));store.del('rec.'+r)}store.del('log.'+r);LG={e:[],a:{},t:{}}}
/* 발표자 화면이 열려 있는 동안 기록을 이 브라우저에도 적어 둔다 */
let recLast='',closed=false;const keepRec=()=>{if(!host||closed||!net?.live||!room||!$('#join').hidden)return;const sh=sheets(),j=JSON.stringify(sh);if(j===recLast||!sh.some(x=>x[1].length>1))return;recLast=j;store.set('rec.'+room,JSON.stringify({t:Date.now(),sh}))};setInterval(keepRec,4000);addEventListener('pagehide',keepRec);
function roomClosed(){if(closed)return;closed=true;me=null;say(host?'방이 지워졌습니다. 기록은 첫 화면에서 받을 수 있습니다':'연수 방이 닫혔습니다. 함께해 주셔서 고맙습니다');setTimeout(()=>location.href=location.pathname+(host?'?host':''),2500)}
const day=t=>{const d=new Date(t);return(d.getMonth()+1)+'월 '+d.getDate()+'일'},left=ms=>{const m=Math.max(1,Math.round(ms/6e4));return m<60?m+'분':Math.floor(m/60)+'시간'+(m%60?' '+m%60+'분':'')};
async function listRooms(){const b=$('#rooms');b.replaceChildren();b.hidden=true;for(const x of myRooms())if(Date.now()-x.t>2592e6)dropRoom(x.r,x.k);const L=myRooms();if(!L.length||!FIREBASE)return;try{net=await getNet();await net.sweep()}catch(e){return}
 const R=await Promise.all(L.map(async x=>({...x,v:x.k?null:await net.peek(x.r).catch(()=>undefined)})));b.replaceChildren(el('b','내가 연 방'));
 for(const x of R){if(x.v===undefined)continue;const rec=recOf(x);if(!x.v&&!rec){dropRoom(x.r,x.k);continue}b.hidden=false;const d=el('div'),B=(t,f)=>{const e=el('button',t);e.type='button';e.onclick=f;d.append(e);return e},out=()=>{dropRoom(x.r,x.k);d.remove();if(b.children.length<2)b.hidden=true};
  d.append(el('b',x.r),el('span',x.v?left((x.v.at||x.t)+LIFE-Date.now())+' 뒤에 지워짐':day(rec.t)+' 기록, 방은 지워짐'));
  if(x.v)B('들어가기',()=>{$('#code').value=x.r;$('#join form').requestSubmit()});else B('기록 받기',()=>saveFile(x.r,rec.sh,new Date(rec.t)));
  let w=0;const rm=B('지우기',()=>{if(!w){w=1;rm.textContent=x.v?'저장하지 않고 지우기':'기록까지 지우기';setTimeout(()=>{w=0;rm.textContent='지우기'},4000);return}x.v?net.drop(x.r).then(out,()=>say('지우지 못했습니다')):out()});b.append(d)}}
let netP=null;const getNet=()=>netP??=firebaseNet().catch(e=>{netP=null;throw e});
const hostForm=()=>{$('#gh').hidden=true;$('#jp').textContent='발표자 화면입니다. 방 번호를 정하면 참석자가 그 번호로 들어옵니다. 방은 마지막으로 쓴 지 6시간이 지나면 저절로 지워집니다.';$('#nl').hidden=true;$('#nick').required=false;$('#face').hidden=$('#cast').hidden=true;$('#go').textContent='방 열기';$('#js').hidden=false;listRooms();if(!$('#code').value)$('#code').value=store.get('room')||String(1000+Math.floor(Math.random()*9000))};
if(FIREBASE)getNet().catch(()=>{});if(host)hostForm();else if(!FIREBASE){$('#gh').hidden=false;$('#gh').onclick=()=>{host=true;hostForm();$('#join form').requestSubmit()}}
$('#join form').onsubmit=async e=>{e.preventDefault();const b=$('#go');b.disabled=true;try{room=$('#code').value.replace(/\W/g,'');if(!room)throw Error('방 번호를 적어 주세요');net=FIREBASE?await getNet():demoNet();
  if(!host)me={n:$('#nick').value.trim().slice(0,8),k:v.k,c:v.c,h:v.h,x:500+Math.random()*600,y:560+Math.random()*250,s:''};
  if(host){bar();loadLog()}await net.open(room);if(host){store.set('room',room);if(net.fresh)freshRoom(room);loadLog();keepRoom(room)}else push();$('#join').hidden=true;
  if(host){const u=location.href.split(/[?#]/)[0]+'?r='+room,q=$('#qr');try{const c=qrcode(0,'M');c.addData(u);c.make();q.innerHTML=c.createSvgTag({scalable:true,margin:0})}catch(_){}q.append(el('div',net.live?u.replace(/^https?:\/\//,''):'연습 모드에서는 접속할 수 없습니다'),el('div','방 번호 '+room))}
  onState(S);sFrom=performance.now()+1500;if(!host)snd('join',true)}catch(x){me=null;say(x.message||'연결하지 못했습니다')}b.disabled=false};
}

/* 단추를 눌러도 자판이 내려가지 않게 해서 화면이 움직이지 않는다 */
addEventListener('mousedown',e=>{if(document.activeElement?.id==='sayin'&&e.target.closest?.('.solo button,#bar button[class=p]'))e.preventDefault()});
