'use strict';
/* ================= DADOS ================= */
const EL={folha:{n:'Folha',c:'#8fd69a',beats:'mare'},chama:{n:'Chama',c:'#f2a25c',beats:'folha'},mare:{n:'Maré',c:'#7fd6c4',beats:'chama'}};
const LINES=[
 {el:'folha',a:['Espinhel','Espinheiral'],hp:[14,24],atk:[3,5],def:[2,3]},
 {el:'folha',a:['Samambrita','Samambraço'],hp:[16,26],atk:[2,4],def:[3,5]},
 {el:'chama',a:['Centelhim','Coroa-de-brasa'],hp:[13,22],atk:[4,6],def:[1,2]},
 {el:'chama',a:['Cinzeta','Estilhaço'],hp:[12,20],atk:[4,7],def:[1,2]},
 {el:'mare',a:['Bolhinha','Medusa-de-vidro'],hp:[15,25],atk:[3,5],def:[2,4]},
 {el:'mare',a:['Véu','Abissal'],hp:[14,23],atk:[3,6],def:[2,3]}
];
const SPECIES=[];
LINES.forEach((l,i)=>[0,1].forEach(s=>SPECIES.push({id:i*2+s,line:i,stage:s,name:l.a[s],el:l.el,hp:l.hp[s],atk:l.atk[s],def:l.def[s],evo:s===0?i*2+1:null,img:`assets/c/${i*2+s}.webp`})));
const N=24;
const CELLS=[];
(function(){for(let c=0;c<7;c++)CELLS.push([0,c]);for(let r=1;r<7;r++)CELLS.push([r,6]);for(let c=5;c>=0;c--)CELLS.push([6,c]);for(let r=5;r>=1;r--)CELLS.push([r,0]);})();
const TILES=['ini','mato','mato','cura','mato','loja','gym','mato','evento','cura','mato','mato','gym','mato','loja','cura','mato','evento','gym','mato','cura','mato','loja','evento'];
const ICON={
 ini:'<path d="M3 11 12 3l9 8v10h-6v-6H9v6H3z" fill="none" stroke="currentColor" stroke-width="1.6"/>',
 cura:'<path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z" fill="none" stroke="currentColor" stroke-width="1.6"/>',
 loja:'<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 7v10M9 10h5a2 2 0 0 1 0 4H9" fill="none" stroke="currentColor" stroke-width="1.6"/>',
 evento:'<path d="M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="none" stroke="currentColor" stroke-width="1.6"/>',
 gym:'<path d="M3 18 5 7l4 5 3-7 3 7 4-5 2 11z" fill="none" stroke="currentColor" stroke-width="1.6"/>'};
const BOSSES=[
 {name:'A Jardineira',el:'folha',tile:6,lv:[2,3]},
 {name:'O Ferreiro de Cinzas',el:'chama',tile:12,lv:[3,3]},
 {name:'A Senhora das Marés',el:'mare',tile:18,lv:[3,4]}
];
const COLORS=['#e8c872','#e07a5f','#7fb7e0','#b99be0'];
const NAMES=['Você','Rudá','Tião','Lia'];
const rnd=n=>Math.floor(Math.random()*n);
const d6=()=>1+rnd(6);
let FAST=false;
const sleep=ms=>FAST?Promise.resolve():new Promise(r=>setTimeout(r,ms));
const $=id=>document.getElementById(id);

/* ================= CRIATURAS ================= */
const S=c=>SPECIES[c.sp];
const lvl=c=>1+Math.floor(c.xp/2);
const maxHp=c=>S(c).hp+3*(lvl(c)-1);
const atkOf=c=>S(c).atk+(lvl(c)-1);
const defOf=c=>S(c).def+Math.floor((lvl(c)-1)/2);
const alive=t=>t.some(c=>c.hp>0);
function mk(sp,l){const c={sp,xp:(l-1)*2,hp:0};c.hp=maxHp(c);return c}
function mult(a,b){const A=S(a).el,B=S(b).el;if(EL[A].beats===B)return 1.5;if(EL[B].beats===A)return 0.67;return 1}
async function gainXp(c,n,p){
 const before=lvl(c);c.xp+=n;const l=lvl(c);
 if(l>before){c.hp=Math.min(maxHp(c),c.hp+3);log(`${S(c).name} chegou ao nível ${l}.`);
  const sp=S(c);
  if(sp.evo!=null&&l>=3){const old=sp,nw=SPECIES[sp.evo];c.sp=sp.evo;c.hp=Math.min(maxHp(c),c.hp+8);log(`${old.name} evoluiu para ${nw.name}.`);
   if(p&&p.human&&!FAST)await showEvo(old,nw)}}
}

/* ================= ESTADO / LOG ================= */
let G=null,mute=false;
function log(t){const e=$('log');const p=document.createElement('p');p.textContent=t;e.appendChild(p);while(e.children.length>80)e.removeChild(e.firstChild);e.scrollTop=1e9}
function newGame(){
 const starters=[0,2,4,6,8,10];
 G={players:[],turn:0,over:false,busy:false,round:1};
 for(let i=0;i<4;i++)G.players.push({id:i,name:NAMES[i],human:i===0,pos:0,coins:5,laces:3,badges:[],team:[mk(starters[(i*2+rnd(2))%6],1)],color:COLORS[i]});
 $('log').innerHTML='';
 log('O Vale Brumoso desperta. Role o dado para começar.');
 buildBoard();render();
}

/* ================= TABULEIRO ================= */
function buildBoard(){
 const pts=CELLS.map(([r,c])=>[c*100+50,r*100+50]);
 $('ring').innerHTML=`<defs><filter id="gl" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="7"/></filter></defs>
  <polygon points="${pts.map(p=>p.join(',')).join(' ')}" stroke-opacity=".35" stroke-width="10" filter="url(#gl)"/>
  <polygon points="${pts.map(p=>p.join(',')).join(' ')}" stroke-width="1.5"/>`;
 const nodes=$('nodes');nodes.innerHTML='';
 CELLS.forEach(([r,c],i)=>{const t=TILES[i],big=(t==='gym'||t==='ini');const d=document.createElement('div');
  d.className='node '+t+(big?' big':'');d.style.left=((c+.5)/7*100)+'%';d.style.top=((r+.5)/7*100)+'%';
  d.title={ini:'Vila',mato:'Mato',cura:'Santuário',loja:'Mercador',evento:'Acaso',gym:'Mestre'}[t];
  if(t==='gym'){const b=BOSSES.find(b=>b.tile===i);d.style.borderColor=EL[b.el].c;d.style.color=EL[b.el].c;d.style.boxShadow=`0 0 1.6rem ${EL[b.el].c}88,inset 0 0 .8rem #0008`}
  d.innerHTML=t==='mato'?'<i></i>':`<svg viewBox="0 0 24 24">${ICON[t]}</svg>`;nodes.appendChild(d)});
}
function placeTokens(){
 const box=$('tokens');
 G.players.forEach((p,k)=>{let t=box.children[k];if(!t){t=document.createElement('div');box.appendChild(t)}
  const [r,c]=CELLS[p.pos];
  const same=G.players.filter(q=>q.pos===p.pos).indexOf(p);
  t.className='tok'+(p.human?' me':'');t.style.setProperty('--c',p.color);
  t.style.left=`calc(${(c+.5)/7*100}% + ${same*0.9}rem)`;t.style.top=`calc(${(r+.5)/7*100}% + ${same*.9}rem)`;
  const f=p.team.find(x=>x.hp>0)||p.team[0];t.style.backgroundImage=`url(${S(f).img})`;t.title=p.name});
}
function render(){
 placeTokens();
 $('rodada').textContent='Rodada '+G.round;
 const pe=$('players');pe.innerHTML='<div class="sm" style="margin-bottom:.4rem">Jogadores</div>';
 G.players.forEach((p,i)=>{const d=document.createElement('div');d.className='prow'+(G.turn===i?' on':'');d.style.setProperty('--c',p.color);
  d.innerHTML=`<span class="dot"></span><span class="nm">${p.name}</span><span class="st">Insígnias ${p.badges.length}/3 · ${p.coins} moedas</span>`;pe.appendChild(d)});
 const me=G.players[0],te=$('team');te.innerHTML=`<div class="sm" style="margin-bottom:.3rem">Sua equipe</div>`;
 me.team.forEach(c=>{const d=document.createElement('div');d.className='crow'+(c.hp<=0?' ko':'');
  d.innerHTML=`<div class="av" style="background-image:url(${S(c).img})"></div><div style="flex:1"><div class="nm">${S(c).name}</div><div class="sm" style="color:${EL[S(c).el].c}">Nível ${lvl(c)} · ${EL[S(c).el].n} · PV ${c.hp}/${maxHp(c)}</div><div class="bar"><i style="width:${Math.max(0,c.hp/maxHp(c)*100)}%"></i></div></div>`;te.appendChild(d)});
 te.insertAdjacentHTML('beforeend',`<div class="stats sm"><span>Laços <b>${me.laces}</b></span><span>Moedas <b>${me.coins}</b></span><span>Insígnias <b>${me.badges.length}/3</b></span></div>`);
 $('btnRoll').disabled=G.busy||G.over||G.turn!==0;
 $('turnInfo').textContent=G.over?'Fim de jogo':(G.turn===0?'Sua vez':'Vez de '+G.players[G.turn].name);
}

/* ================= SOM ================= */
let AC=null;
function tone(f,d=.1,type='sine',g=.05,slide=0){if(mute)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),v=AC.createGain();o.type=type;o.frequency.value=f;if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),AC.currentTime+d);v.gain.setValueAtTime(g,AC.currentTime);v.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+d);o.connect(v);v.connect(AC.destination);o.start();o.stop(AC.currentTime+d)}catch(e){}}
const sfx={step:()=>tone(420,.06,'sine',.025),hit:m=>tone(m>1?240:160,.22,'triangle',.07,-90),miss:()=>tone(300,.12,'sine',.03,-80),win:()=>[392,494,587,784].forEach((f,i)=>setTimeout(()=>tone(f,.5,'sine',.045),i*140)),cap:()=>[660,880].forEach((f,i)=>setTimeout(()=>tone(f,.35,'sine',.04),i*120)),dice:()=>tone(220,.18,'triangle',.05,120)};

/* ================= MODAL ================= */
const ov=$('ov'),modal=$('modal');
function choose(title,opts,body=''){
 return new Promise(res=>{
  modal.innerHTML=`<h2>${title}</h2><div class="body">${body}</div><div class="opts">${opts.map((o,i)=>`<button class="act" data-i="${i}" ${o.dis?'disabled':''}>${o.t}</button>`).join('')}</div>`;
  ov.classList.add('on');
  modal.querySelectorAll('button').forEach(b=>b.onclick=()=>{ov.classList.remove('on');res(+b.dataset.i)});
 });
}
function showEvo(a,b){
 return new Promise(res=>{
  modal.innerHTML=`<h2>Metamorfose</h2><div class="evo"><img src="${a.img}" alt=""><span class="cz" style="color:var(--gold)">→</span><img src="${b.img}" alt=""></div><div class="body" style="text-align:center"><b>${a.name}</b> tornou-se <b>${b.name}</b>.</div><div class="opts"><button class="act">Continuar</button></div>`;
  ov.classList.add('on');sfx.win();modal.querySelector('button').onclick=()=>{ov.classList.remove('on');res()};
 });
}

/* ================= BATALHA (UI) ================= */
const battle=$('battle');
const BU={
 open(title){$('btitle').textContent=title;battle.classList.add('on');$('bmsg').textContent='';$('bbar').innerHTML='';$('bdice').textContent='';
  ['fL','fR'].forEach(id=>{$(id).className='fighter '+(id==='fL'?'l':'r')})},
 close(){battle.classList.remove('on')},
 np(id,c,tag){const hp=Math.max(0,c.hp/maxHp(c)*100);$(id).innerHTML=`<div class="n">${S(c).name}</div><div class="sm" style="color:${EL[S(c).el].c}">${tag?tag+' · ':''}Nível ${lvl(c)} · ${EL[S(c).el].n}</div><div class="hp"><i class="${hp<30?'low':''}" style="width:${hp}%"></i></div><div class="sm">PV ${c.hp} / ${maxHp(c)}</div>`},
 fighter(id,c){const f=$(id),img=f.querySelector('img');if(!img.src.endsWith(S(c).img)){img.src=S(c).img}f.style.setProperty('--g',EL[S(c).el].c+'aa')},
 refresh(m,f,mtag,ftag){this.np('npL',m,mtag);this.np('npR',f,ftag);this.fighter('fL',m);this.fighter('fR',f)},
 msg(t){$('bmsg').textContent=t},
 async lunge(id){const e=$(id);e.classList.add('lunge');await sleep(320);e.classList.remove('lunge')},
 async hit(id,dmg,m,miss){const e=$(id),r=e.getBoundingClientRect();
  const n=document.createElement('div');n.className='dnum'+(miss?' miss':'');n.textContent=miss?'errou':'−'+dmg;n.style.left=(r.left+r.width/2)+'px';n.style.top=(r.top+r.height*.1)+'px';$('dmg').appendChild(n);setTimeout(()=>n.remove(),1200);
  if(!miss){e.classList.add('hit');if(m>1||dmg>=7){battle.classList.add('shake');setTimeout(()=>battle.classList.remove('shake'),400)}await sleep(260);e.classList.remove('hit')}},
 ask(opts){return new Promise(res=>{const b=$('bbar');b.innerHTML='';opts.forEach(o=>{const x=document.createElement('button');x.className='act';x.innerHTML=o.t;x.disabled=!!o.dis;x.onclick=()=>{b.innerHTML='';res(o.v)};b.appendChild(x)})})}
};

/* ================= BATALHA (motor) ================= */
const first=t=>t.findIndex(c=>c.hp>0);
function calcDmg(a,t,roll,big){let v=Math.max(1,Math.round((atkOf(a)+roll-defOf(t)*0.5)*mult(a,t)));return big?v*2:v}
function aiPick(me,foe){
 const a=me.team[me.i],t=foe.team[foe.i];
 if(me.team.length>1){const cur=mult(a,t);for(let k=0;k<me.team.length;k++){const c=me.team[k];if(c.hp>0&&k!==me.i&&mult(c,t)>cur&&cur<1&&Math.random()<.5)return{k:'swap',i:k}}}
 return Math.random()<.2?{k:'big'}:{k:'atk'};
}
async function fight(A,B,{vis,title}){
 A.i=first(A.team);B.i=first(B.team);A.fought=new Set([A.i]);B.fought=new Set([B.i]);
 const mine=A.human?A:(B.human?B:null),foe=mine===A?B:A;
 const show=vis&&mine&&!FAST;
 const tagOf=s=>s.boss?'Mestre':s.wild?'Selvagem':'';
 const refresh=()=>{if(!show)return;BU.refresh(mine.team[mine.i],foe.team[foe.i],'',tagOf(foe))};
 if(show){BU.open(title);refresh();await sleep(700)}
 const msg=t=>{log(t);if(show)BU.msg(t)};
 let cur=A,oth=B,fled=false,captured=null;
 const idOf=s=>s===mine?'fL':'fR';
 for(let guard=0;guard<300;guard++){
  if(!alive(A.team)||!alive(B.team))break;
  const me=cur,ot=oth;let act;
  if(me.human&&show){
   const alts=me.team.map((m,k)=>({m,k})).filter(x=>x.m.hp>0&&x.k!==me.i);
   const full=me.p.team.length>=4;
   BU.msg('Sua vez. O que fará?');
   act=await BU.ask([{t:'Atacar',v:{k:'atk'}},{t:'Golpe forte<small>falha com 1 ou 2</small>',v:{k:'big'}},
    ...(ot.wild?[{t:`Laço · ${me.laces}`+(full?'<small>equipe cheia</small>':''),v:{k:'lace'},dis:me.laces<1||full},{t:'Fugir',v:{k:'flee'}}]:[]),
    ...(alts.length?[{t:'Trocar',v:{k:'swapmenu'}}]:[])]);
   if(act.k==='swapmenu'){const back=await BU.ask([...alts.map(x=>({t:`${S(x.m).name}<small>Nível ${lvl(x.m)} · PV ${x.m.hp}/${maxHp(x.m)}</small>`,v:{k:'swap',i:x.k}})),{t:'Voltar',v:{k:'back'}}]);
    if(back.k==='back'){cur=me;oth=ot;continue}act=back}
  } else act=aiPick(me,ot);
  const a=me.team[me.i],t=ot.team[ot.i];
  if(act.k==='swap'){me.i=act.i;me.fought.add(me.i);msg(`${me.name==='Você'?'Você':me.name} chamou ${S(me.team[me.i]).name}.`);refresh();await sleep(600)}
  else if(act.k==='flee'){const r=d6();if(show)$('bdice').textContent='dado '+r;if(r>=3){msg('Você escapou pela névoa.');fled=true;await sleep(700);break}else{msg(`A fuga falhou (dado ${r}).`);await sleep(700)}}
  else if(act.k==='lace'){
   me.laces--;me.p.laces--;const r=d6(),hr=t.hp/maxHp(t),bonus=hr<=.4?2:hr<=.7?1:0;
   if(show){$('bdice').textContent=`laço · dado ${r} + ${bonus}`;sfx.dice();await sleep(600)}
   if(r+bonus>=6){msg(`${S(t).name} foi capturado.`);if(show){const f=$(idOf(ot));f.classList.add('cap');sfx.cap();await sleep(900)}captured=t;break}
   else{msg('O laço se desfez na névoa.');await sleep(700)}
  } else {
   const big=act.k==='big',r=d6();
   if(show){$('bdice').textContent=`dado ${r}`;sfx.dice();await BU.lunge(idOf(me))}
   if(big&&r<=2){msg(`${S(a).name} errou o golpe forte.`);if(show){sfx.miss();await BU.hit(idOf(ot),0,1,true)}}
   else{
    const dm=calcDmg(a,t,r,big),m=mult(a,t);
    t.hp=Math.max(0,t.hp-dm);
    msg(`${S(a).name} causou ${dm}${m>1?' — super efetivo':m<1?' — pouco efetivo':''}.`);
    if(show){sfx.hit(m);refresh();await BU.hit(idOf(ot),dm,m,false)}
    if(t.hp<=0){msg(`${S(t).name} desfaleceu.`);if(show){$(idOf(ot)).classList.add('down');await sleep(900)}
     if(alive(ot.team)){ot.i=first(ot.team);ot.fought.add(ot.i);if(show){$(idOf(ot)).className='fighter '+(idOf(ot)==='fL'?'l':'r');refresh();await sleep(400)}}}
   }
  }
  refresh();if(show)await sleep(550);
  cur=oth;oth=me;
 }
 let result='draw';
 if(fled)result='fled';else if(captured)result='captured';else if(!alive(B.team))result='A';else if(!alive(A.team))result='B';
 if(show){await sleep(500);BU.close();await sleep(500)}
 return{result,captured,A,B};
}
const sideOf=(p,human)=>({name:p.name,team:p.team,human:human&&p.human,laces:p.laces,p,wild:false});
async function giveXp(s,n){for(const i of s.fought){const c=s.team[i];if(c&&c.hp>0)await gainXp(c,n,s.p)}}

/* ================= TURNO ================= */
function wildFor(p){const l=1+Math.min(3,p.badges.length)+(Math.random()<.3?1:0),ln=rnd(6);return mk(l>=3?ln*2+1:ln*2,l)}
function sendHome(p,why){p.team.forEach(c=>c.hp=maxHp(c));p.pos=0;p.coins=Math.max(0,p.coins-Math.ceil(p.coins/3));log(`${p.name} ${why} e voltou à Vila para se recuperar.`);placeTokens()}
async function encounter(p){
 const w=wildFor(p);log(`${p.name} encontrou ${S(w).name} (nível ${lvl(w)}) na névoa.`);
 const A=sideOf(p,true),B={name:'selvagem',team:[w],wild:true,human:false,laces:0};
 const r=await fight(A,B,{vis:p.human,title:'Encontro selvagem'});
 if(r.result==='A'){const g=1+rnd(2);p.coins+=g;await giveXp(A,1,p);log(`${p.name} venceu e recebeu ${g} moeda(s).`)}
 else if(r.result==='captured'){if(p.team.length<4){r.captured.hp=Math.max(1,r.captured.hp);p.team.push(r.captured);log(`${S(r.captured).name} agora acompanha ${p.name}.`)}}
 else if(r.result==='B')sendHome(p,'caiu em combate');
}
async function gym(p){
 const bi=BOSSES.findIndex(b=>b.tile===p.pos),b=BOSSES[bi];
 if(p.badges.includes(bi)){log(`${p.name} já possui a insígnia de ${b.name}.`);return}
 log(`${p.name} desafia ${b.name}.`);
 const pool=SPECIES.filter(s=>s.el===b.el&&s.stage===1);
 const team=b.lv.map((l,k)=>mk(pool[k%pool.length].id,l));team.forEach(c=>c.hp=maxHp(c));
 const A=sideOf(p,true),B={name:b.name,team,wild:false,human:false,laces:0,boss:true};
 const r=await fight(A,B,{vis:p.human,title:b.name});
 if(r.result==='A'){p.badges.push(bi);p.coins+=4;await giveXp(A,2,p);log(`${p.name} conquistou a insígnia de ${b.name}.`);sfx.win()}
 else sendHome(p,`foi vencido por ${b.name}`);
}
async function duel(p,q){
 log(`${p.name} e ${q.name} se cruzam no caminho: duelo.`);
 const A=sideOf(p,true),B=sideOf(q,true);
 const r=await fight(A,B,{vis:p.human||q.human,title:'Duelo — '+(p.human?q.name:p.name)});
 const w=r.result==='A'?p:r.result==='B'?q:null,l=w===p?q:p;
 if(w){const tk=Math.min(2,l.coins);l.coins-=tk;w.coins+=tk;await giveXp(w===p?A:B,1,w);log(`${w.name} venceu o duelo e levou ${tk} moeda(s).`);l.team.forEach(c=>{if(c.hp<=0)c.hp=1})}
 [p,q].forEach(x=>{if(!alive(x.team))sendHome(x,'sucumbiu no duelo')});
}
async function shop(p){
 if(p.human&&!FAST){
  const i=await choose('Mercador do vale',[{t:'Dois laços · 3 moedas',dis:p.coins<3},{t:'Curar a equipe · 2 moedas',dis:p.coins<2},{t:'Seguir caminho'}],`Você tem ${p.coins} moedas e ${p.laces} laços.`);
  if(i===0){p.coins-=3;p.laces+=2;log('Você comprou dois laços.')}
  if(i===1){p.coins-=2;p.team.forEach(c=>c.hp=maxHp(c));log('Sua equipe foi curada.')}
 } else {
  if(p.coins>=3&&p.laces<3){p.coins-=3;p.laces+=2;log(`${p.name} comprou laços.`)}
  else if(p.coins>=2&&p.team.some(c=>c.hp<maxHp(c)*.6)){p.coins-=2;p.team.forEach(c=>c.hp=maxHp(c));log(`${p.name} curou a equipe com o mercador.`)}
 }
}
async function evento(p){
 const r=rnd(6);
 if(r===0){p.coins+=3;log(`${p.name} encontrou uma bolsa esquecida: +3 moedas.`)}
 else if(r===1){p.laces++;log(`${p.name} ganhou um laço.`)}
 else if(r===2){p.team.forEach(c=>c.hp=Math.min(maxHp(c),c.hp+6));log(`Uma fonte cura a equipe de ${p.name}.`)}
 else if(r===3){const l=Math.min(p.coins,2);p.coins-=l;log(`${p.name} foi saqueado por um gambá: −${l} moeda(s).`)}
 else if(r===4){log(`Uma ventania empurra ${p.name} duas casas adiante.`);await moveBy(p,2)}
 else{for(const c of p.team)if(c.hp>0)await gainXp(c,1,p);log(`${p.name} treinou a equipe e ganhou experiência.`)}
}
async function moveBy(p,n){for(let k=0;k<n;k++){p.pos=(p.pos+1)%N;placeTokens();sfx.step();await sleep(p.human?170:90)}if(n===2&&TILES[p.pos]!=='x')await landing(p)}
async function landing(p){
 const t=TILES[p.pos];
 const other=G.players.find(q=>q!==p&&q.pos===p.pos&&t!=='ini'&&t!=='cura');
 if(other){await duel(p,other);if(!alive(p.team))return;if(p.pos===0)return}
 if(t==='mato'){if(p.human||Math.random()<.8)await encounter(p);else log(`${p.name} atravessou o mato sem encontros.`)}
 else if(t==='cura'||t==='ini'){p.team.forEach(c=>c.hp=maxHp(c));log(p.human?'O santuário restaura sua equipe.':`${p.name} descansou no santuário.`)}
 else if(t==='loja')await shop(p);
 else if(t==='evento')await evento(p);
 else if(t==='gym')await gym(p);
}
async function takeTurn(p){
 G.busy=true;render();
 const r=d6();const dd=$('dado');dd.textContent=r;dd.classList.remove('roll');void dd.offsetWidth;dd.classList.add('roll');sfx.dice();
 log(`${p.name} rolou ${r}.`);
 if(!alive(p.team))p.team.forEach(c=>c.hp=maxHp(c));
 await sleep(450);
 for(let k=0;k<r;k++){p.pos=(p.pos+1)%N;placeTokens();sfx.step();await sleep(p.human?170:90)}
 await landing(p);
 render();
 if(p.badges.length>=3){G.over=true;await endGame(p);return}
 G.busy=false;
}
async function endGame(p){
 render();const win=p.human;if(win)sfx.win();
 await choose(win?'Vitória':`${p.name} venceu`,[{t:'Jogar de novo'}],win?'Você reuniu as três insígnias e é o novo Guardião do Vale Brumoso.':`${p.name} reuniu as três insígnias primeiro. A revanche espera.`);
 newGame();
}
async function advance(){
 for(let guard=0;guard<2000&&!G.over;guard++){
  G.turn=(G.turn+1)%4;if(G.turn===0)G.round++;
  render();
  if(G.turn===0){G.busy=false;render();return}
  await sleep(350);
  await takeTurn(G.players[G.turn]);
  if(G.over)return;
 }
}
async function humanRoll(){if(G.busy||G.over||G.turn!==0)return;await takeTurn(G.players[0]);if(G.over)return;await advance()}

/* ================= INTERFACE ================= */
$('btnRoll').onclick=humanRoll;
$('btnNew').onclick=()=>{if(G)G.over=true;newGame()};
$('btnMute').onclick=e=>{mute=!mute;e.target.textContent='Som: '+(mute?'desligado':'ligado')};
$('btnHelp').onclick=()=>choose('Como jogar',[{t:'Entendi'}],
 `<p>Role o dado e percorra o anel do Vale Brumoso. Em cada casa algo acontece: <b>mato</b> traz um encontro selvagem, o <b>santuário</b> cura, o <b>mercador</b> vende laços, o <b>acaso</b> surpreende e a <b>coroa</b> guarda um mestre.</p><p>Nas batalhas o dado decide o dano. Folha vence Maré, Maré vence Chama e Chama vence Folha.</p><p>Enfraqueça um selvagem antes de usar o laço para capturar. A equipe comporta até quatro criaturas, que evoluem no nível 3.</p><p>Vence quem reunir as três insígnias dos mestres primeiro. Se dois jogadores caem na mesma casa, há um duelo.</p>`);
$('btnStart').onclick=()=>{$('intro').classList.add('off');setTimeout(()=>$('intro').remove(),900)};
newGame();

/* ================= PARTÍCULAS ================= */
(function(){
 const cv=$('motes'),ctx=cv.getContext('2d');let W,H,dpr;const P=[];
 function rs(){dpr=Math.min(window.devicePixelRatio||1,2);W=cv.width=innerWidth*dpr;H=cv.height=innerHeight*dpr}
 addEventListener('resize',rs);rs();
 for(let i=0;i<55;i++)P.push({x:Math.random(),y:Math.random(),r:.6+Math.random()*1.8,s:.00005+Math.random()*.00012,a:.15+Math.random()*.45,p:Math.random()*6});
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 (function f(t){ctx.clearRect(0,0,W,H);P.forEach(q=>{q.y-=q.s*16;q.x+=Math.sin(t/4000+q.p)*.0002;if(q.y<-.02){q.y=1.02;q.x=Math.random()}
  ctx.beginPath();ctx.fillStyle=`rgba(232,200,114,${q.a*(.6+.4*Math.sin(t/1200+q.p))})`;ctx.arc(q.x*W,q.y*H,q.r*dpr,0,6.3);ctx.fill()});requestAnimationFrame(f)})(0);
})();

/* ================= SIMULAÇÃO (teste) ================= */
window.__sim=async function(){
 FAST=true;G.players.forEach(p=>p.human=false);
 for(let t=0;t<3000&&!G.over;t++){const p=G.players[t%4];G.turn=t%4;
  if(!alive(p.team))p.team.forEach(c=>c.hp=maxHp(c));
  const r=d6();for(let k=0;k<r;k++)p.pos=(p.pos+1)%N;await landing(p);
  if(p.badges.length>=3){G.over=true;FAST=false;return{winner:p.name,turns:t,badges:G.players.map(x=>x.badges.length)}}}
 FAST=false;return{winner:null};
};
