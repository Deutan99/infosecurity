/* ===== 저장/상태 ===== */
function load(){try{return JSON.parse(localStorage.getItem('isec')||'{}')}catch(e){return{}}}
function save(o){localStorage.setItem('isec',JSON.stringify(o))}
let ST=load();

/* ===== 홈: 응원 메시지 (새로고침·초기화마다 랜덤) ===== */
const HERO_MSGS=[
 '화이팅! 오늘도 한 걸음 🔥',
 '빈출 TOP 10부터 잡으면 60점이 보인다',
 '서술형은 눈이 아니라 손으로 외우는 것',
 '모르는 카드만 다시 — ⭐복습 탭 활용!',
 '어제의 나보다 카드 한 장만 더',
 '합격선은 60점, 완벽보다 꾸준함',
];
function setHero(){
  const el=document.getElementById('heroMsg'),cur=el.textContent;
  let msg;
  do{msg=HERO_MSGS[Math.floor(Math.random()*HERO_MSGS.length)];}while(msg===cur&&HERO_MSGS.length>1);
  el.textContent=msg;
}
setHero();

/* ===== 홈: 빈출 랭킹 ===== */
document.getElementById('rankList').innerHTML=RANK.map(r=>{
  const w=Math.round(r[1]/105*100);
  return `<div class="rank"><span style="width:110px;font-size:12px">${r[0]}</span>
    <div class="rbar" style="width:${w}%"></div><b style="font-size:12px">${r[1]}</b></div>`;}).join('');

/* ===== 홈: 최근 기출 ===== */
document.getElementById('recentList').innerHTML=RECENT.map(r=>{
  const col=r[0]==='30'?'#f87171':r[0]==='29'?'#fbbf24':'#4ade80';
  return `<div style="display:flex;gap:8px;padding:5px 0;font-size:13px;border-bottom:1px solid var(--line)">
    <span style="color:${col};font-weight:700;flex-shrink:0;width:34px">${r[0]}회</span>
    <div><b style="color:var(--txt)">${r[1]}</b> <span style="color:var(--dim)">— ${r[2]}</span></div></div>`;
}).join('');

/* ===== 홈: 학습 현황 ===== */
function updateHome(){
  const seen=(ST.fcSeen||[]).filter(q=>FLASH.some(f=>f[1]===q)).length;
  const unk=(ST.fcUnknown||[]).filter(q=>FLASH.some(f=>f[1]===q)).length;
  const es=Object.keys(ST.essaySeen||{}).filter(id=>ESSAY.some(d=>'e'+d.n===id)).length;
  document.getElementById('stFc').textContent=seen;
  document.getElementById('stUnk').textContent=unk;
  document.getElementById('stEssay').textContent=es;
}

/* ===== 서술형 렌더링 ===== */
function secH(s){
  let cls='st'+(s.c==='def'?' def':s.c==='resp'?' resp':'');
  let inner=s.tbl?('<table>'+s.tbl.map((r,i)=>'<tr>'+r.map(c=>i===0?`<th>${c}</th>`:`<td>${c}</td>`).join('')+'</tr>').join('')+'</table>'):`<div class="item">${s.v}</div>`;
  return `<div class="sec"><span class="${cls}">${s.h}</span>${inner}</div>`;
}
let essCat='전체';
const ECATS=['전체','시스템','네트워크','애플','일반','관리'];
document.getElementById('essCatPick').innerHTML=ECATS.map(c=>
  `<span class="cattag${c==='전체'?' on':''}" role="button" tabindex="0" onclick="pickEssCat('${c}',this)">${c}</span>`).join('');
function pickEssCat(c,el){
  essCat=c;
  document.querySelectorAll('#essCatPick .cattag').forEach(t=>t.classList.remove('on'));
  el.classList.add('on');
  renderEssay();
}
function renderEssay(){
  const list=essCat==='전체'?ESSAY:ESSAY.filter(d=>d.u===essCat);
  document.getElementById('essayList').innerHTML=list.map(d=>
    `<div class="card" data-id="e${d.n}">
      <div class="chead" role="button" tabindex="0" onclick="essClk(this)">
        <span class="num">${d.n}</span><span class="ctitle">${d.t}</span>
        <span class="badge ${d.b}">${d.bt}</span>
        <span class="arrow">▶</span></div>
      <div class="q">Q. ${d.q}</div>
      <div class="cbody">${d.s.map(secH).join('')}</div></div>`).join('');
}
renderEssay();

/* ===== 핵심개념 렌더링 ===== */
const FLD={개념:'fl-c',특징:'fl-f',장점:'fl-p',단점:'fl-m',구분:'fl-x',예시:'fl-x',대응:'fl-x'};
function itemHTML(it){
  let inner;
  if(it.f){ // 구조화 필드
    inner=it.f.map(row=>{
      const cls=FLD[row[0]]||'fl-x';
      return `<div class="frow"><span class="flabel ${cls}">${row[0]}</span><span class="ftext">${row[1]}</span></div>`;
    }).join('');
  } else { inner=`<div class="kv">${it.v}</div>`; }
  return `<div class="kitem"><div class="kt">${it.k}</div>${inner}</div>`;
}
document.getElementById('conceptList').innerHTML=CONCEPT.map(c=>
  `<div class="card">
    <div class="chead" role="button" tabindex="0" onclick="this.parentElement.classList.toggle('open')">
      <span class="num ${c.g}">${c.n}</span><span class="ctitle">${c.t}</span>
      <span class="badge b2" style="background:rgba(59,130,246,.15);color:var(--blue)">${c.items.length}</span>
      <span class="arrow">▶</span></div>
    <div class="cbody">${c.items.map(itemHTML).join('')}</div></div>`).join('');

/* ===== 통합 검색 ===== */
const strip=s=>String(s).replace(/<[^>]*>/g,'');
function doSearch(q){
  q=q.trim().toLowerCase();
  const res=document.getElementById('searchResults'),list=document.getElementById('conceptList');
  if(!q){res.style.display='none';list.style.display='block';return;}
  const has=t=>strip(t).toLowerCase().includes(q);
  let out='';
  // 핵심개념
  const cHits=[];
  CONCEPT.forEach(c=>c.items.forEach(it=>{
    const txts=[it.k,...(it.f?it.f.map(r=>r[1]):[it.v||''])];
    if(txts.some(has))cHits.push({cat:c.t,it});
  }));
  if(cHits.length)out+=`<div class="prog"><h3>📚 핵심개념 (${cHits.length})</h3>`
    +cHits.map(h=>`<div style="font-size:11px;color:var(--dim);margin:8px 0 4px">${h.cat}</div>`+itemHTML(h.it)).join('')+`</div>`;
  // 서술형
  const eHits=ESSAY.filter(d=>has(d.t)||has(d.q)||d.s.some(s=>has(s.v||'')||(s.tbl||[]).flat().some(has)));
  if(eHits.length)out+=`<div class="prog"><h3>🎯 서술형 (${eHits.length})</h3>`
    +eHits.map(d=>`<div class="srow" role="button" tabindex="0" onclick="goEssay(${d.n})"><b>${d.n}. ${d.t}</b><span>Q. ${d.q}</span></div>`).join('')+`</div>`;
  // 단답
  const fHits=[];
  FLASH.forEach((f,i)=>{if(f.some(has))fHits.push(i)});
  if(fHits.length)out+=`<div class="prog"><h3>⚡ 단답 (${fHits.length})</h3>`
    +fHits.map(i=>{const f=FLASH[i];
      return `<div class="srow" role="button" tabindex="0" onclick="goFlash(${i})"><b>${f[1]}</b><span>${f[2]}</span></div>`}).join('')+`</div>`;
  if(!out)out=`<div class="prog" style="text-align:center;color:var(--dim)">'${q}' 검색 결과가 없어요</div>`;
  res.innerHTML=out;res.style.display='block';list.style.display='none';
}
function goEssay(n){
  goTab('essay');
  let c=document.querySelector(`[data-id="e${n}"]`);
  if(!c){ // 단원 필터에 걸러져 있으면 전체로 전환
    essCat='전체';
    document.querySelectorAll('#essCatPick .cattag').forEach(t=>t.classList.toggle('on',t.textContent==='전체'));
    renderEssay();
    c=document.querySelector(`[data-id="e${n}"]`);
  }
  if(c){c.classList.add('open');
    c.scrollIntoView({behavior:'smooth',block:'start'});}
}
function goFlash(i){
  goTab('flash');
  curCat='전체';fcList=FLASH;fcIdx=i;
  document.querySelectorAll('#catPick .cattag').forEach(t=>t.classList.remove('on'));
  const first=document.querySelector('#catPick .cattag');if(first)first.classList.add('on');
  showFc();
}

/* ===== 탭 이동 ===== */
function go(name,el){
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('on'));
  document.getElementById('p-'+name).classList.add('on');
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('on'));
  el.classList.add('on');window.scrollTo(0,0);
}
function goTab(name){
  const el=document.querySelector(`.tab[data-page="${name}"]`);
  if(el)go(name,el);
}
function goReview(){ // 홈 '복습 대기' → 단답암기 ⭐복습 필터
  goTab('flash');
  const el=[...document.querySelectorAll('#catPick .cattag')].find(t=>t.textContent==='⭐복습');
  if(el)pickCat('⭐복습',el);
}
function resetProgress(){
  if(!confirm('학습 기록(단답 학습·복습 대기·서술형 확인)을 모두 초기화할까요?'))return;
  delete ST.fcSeen;delete ST.fcUnknown;delete ST.essaySeen;
  save(ST);updateHome();setHero();
  if(curCat==='⭐복습')fcList=[];
  fcIdx=0;showFc();
}

/* ===== 서술형 조작 ===== */
function essClk(el){
  const c=el.parentElement;
  c.classList.toggle('open');
  if(c.classList.contains('open')){
    ST.essaySeen=ST.essaySeen||{};
    if(!ST.essaySeen[c.dataset.id]){ST.essaySeen[c.dataset.id]=true;save(ST);updateHome();}
  }
}
function essayAll(o){document.querySelectorAll('#essayList .card').forEach(c=>c.classList.toggle('open',o))}

/* ===== 플래시카드 ===== */
let fcIdx=0,fcList=FLASH,curCat='전체';
const CATS=['전체','⭐복습','시스템','네트워크','애플','일반','관리'];
document.getElementById('catPick').innerHTML=CATS.map(c=>
  `<span class="cattag${c==='전체'?' on':''}" role="button" tabindex="0" onclick="pickCat('${c}',this)">${c}</span>`).join('');
function pickCat(c,el){
  curCat=c;fcIdx=0;
  document.querySelectorAll('#catPick .cattag').forEach(t=>t.classList.remove('on'));
  el.classList.add('on');
  fcList=c==='전체'?FLASH
    :c==='⭐복습'?FLASH.filter(f=>(ST.fcUnknown||[]).includes(f[1]))
    :FLASH.filter(f=>f[0]===c);
  showFc();
}
function showFc(){
  const card=document.getElementById('flashcard');
  card.classList.remove('show');
  document.getElementById('knowRow').style.display='none';
  if(!fcList.length){
    document.getElementById('fcCat').textContent=curCat;
    document.getElementById('fcQ').textContent=curCat==='⭐복습'?'복습할 카드가 없어요 🎉':'카드가 없어요';
    document.getElementById('fcA').textContent='';
    document.getElementById('fcD').textContent='';
    document.getElementById('fcInfo').textContent='0 / 0';
    return;
  }
  const f=fcList[fcIdx];
  document.getElementById('fcCat').textContent=f[0];
  document.getElementById('fcQ').textContent=f[1];
  document.getElementById('fcA').textContent=f[2];
  document.getElementById('fcD').textContent=f[3]||'';
  document.getElementById('fcInfo').textContent=`${fcIdx+1} / ${fcList.length}`;
}
function flip(){
  if(!fcList.length)return;
  const card=document.getElementById('flashcard');
  card.classList.toggle('show');
  const shown=card.classList.contains('show');
  document.getElementById('knowRow').style.display=shown?'flex':'none';
  if(shown){ // 정답을 본 시점에 학습으로 기록
    ST.fcSeen=ST.fcSeen||[];
    const key=fcList[fcIdx][1];
    if(!ST.fcSeen.includes(key)){ST.fcSeen.push(key);save(ST);updateHome();}
  }
}
function nextFc(){if(!fcList.length)return;fcIdx=(fcIdx+1)%fcList.length;showFc()}
function prevFc(){if(!fcList.length)return;fcIdx=(fcIdx-1+fcList.length)%fcList.length;showFc()}
function shuffleFc(){
  if(!fcList.length)return;
  const a=[...fcList];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  fcList=a;fcIdx=0;showFc();
}
function markKnow(known){
  if(!fcList.length)return;
  const key=fcList[fcIdx][1];
  ST.fcUnknown=(ST.fcUnknown||[]).filter(k=>k!==key);
  if(!known)ST.fcUnknown.push(key);
  save(ST);updateHome();
  if(curCat==='⭐복습'){ // 복습 목록에서는 '알아요' 즉시 제외
    fcList=FLASH.filter(f=>ST.fcUnknown.includes(f[1]));
    if(fcIdx>=fcList.length)fcIdx=0;
    showFc();
  }else nextFc();
}

/* ===== 스와이프 (플래시카드) ===== */
(function(){
  const card=document.getElementById('flashcard');
  let sx=0,sy=0;
  card.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY;},{passive:true});
  card.addEventListener('touchend',e=>{
    const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;
    if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)){dx<0?nextFc():prevFc();}
  },{passive:true});
})();

/* ===== 키보드 ===== */
document.addEventListener('keydown',e=>{
  if(e.target.matches('input,textarea,button'))return;
  // div로 만든 버튼류에 Enter/Space 지원
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('.tab,.chead,.cattag,.fc,.srow,.stat')){
    e.preventDefault();e.target.click();return;
  }
  // 단답암기 페이지 단축키
  if(document.getElementById('p-flash').classList.contains('on')){
    if(e.key==='ArrowRight')nextFc();
    else if(e.key==='ArrowLeft')prevFc();
    else if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();flip();}
    else if(e.key==='1')markKnow(true);
    else if(e.key==='2')markKnow(false);
  }
});

/* ===== 테마 ===== */
function applyTheme(){
  const light=ST.theme==='light';
  document.body.classList.toggle('light',light);
  document.getElementById('themeBtn').textContent=light?'☀️':'🌙';
}
function toggleTheme(){ST.theme=ST.theme==='light'?'dark':'light';save(ST);applyTheme();}

/* ===== PWA ===== */
if('serviceWorker' in navigator&&location.protocol!=='file:'){
  navigator.serviceWorker.register('sw.js');
}

applyTheme();updateHome();showFc();
