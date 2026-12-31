{
const CHUVA=[4.2,3.8,4.2,8.3,7,6.3,4.5,4.9,3.7,5.1,9,6.6], TMAX=[28.7,29.1,29.2,28.1,26.7,25.6,24.9,25,26,27,27.3,28.1];
const NOME=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const CURTO=NOME.map(n=>n.slice(0,3));
const AERO={GIG:'Galeão',SDU:'Santos Dumont',RIO:'Rio de Janeiro'};
// Só viagens a partir desta data (janeiro está perto demais e fevereiro é Carnaval no Rio).
const INICIO='2027-03-01';
// Feriados com folga: [nome, primeiro dia do feriado, último dia, ida sugerida, volta sugerida]. Conferir as pontes a cada ano.
const FERIADOS=[
  ['São Sebastião (Rio)','2027-01-20','2027-01-20','2027-01-19','2027-01-24'],
  ['Carnaval','2027-02-08','2027-02-09','2027-02-05','2027-02-10'],
  ['Páscoa','2027-03-26','2027-03-28','2027-03-25','2027-03-28'],
  ['Tiradentes e São Jorge','2027-04-21','2027-04-23','2027-04-20','2027-04-25'],
  ['Corpus Christi','2027-05-27','2027-05-27','2027-05-26','2027-05-30'],
  ['Independência','2027-09-07','2027-09-07','2027-09-03','2027-09-07'],
  ['Nossa Senhora Aparecida','2027-10-12','2027-10-12','2027-10-08','2027-10-12'],
  ['Finados','2027-11-02','2027-11-02','2027-10-29','2027-11-02'],
  ['Proclamação da República','2027-11-15','2027-11-15','2027-11-12','2027-11-15']];
// Marca a viagem: feriado só quando ela cabe inteira na folga (véspera ao último dia, pegando ao menos um dia do feriado);
// fim de semana quando a ida é sexta ou sábado e a volta é domingo ou segunda; férias com ida em junho ou julho.
function folgas(v){const r=[],h=FERIADOS.find(h=>v.ida>=h[3]&&v.volta<=h[4]&&v.ida<=h[2]&&v.volta>=h[1]),i=dia(v.ida).getDay(),t=dia(v.volta).getDay();
  if(h)r.push(['feriado',h[0]]);if(v.n<=4&&i>=4&&t<=1)r.push(['fds','Fim de semana longo']);
  if(/-0[67]-/.test(v.ida))r.push(['ferias','Férias de '+NOME[dia(v.ida).getMonth()]]);return r}
// cabem: pessoas que dividem cada diária
const HOSP={hotel:{nome:'hotel',cabem:2,regra:'quarto de hotel para 2'},casa:{nome:'casa ou apê',cabem:4,regra:'casa ou apartamento para até 4'},hostel:{nome:'hostel',cabem:1,regra:'uma cama em hostel por pessoa'}};
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const url=u=>/^https:\/\//.test(u)?esc(u):'#';
const rs=n=>'R$\u00a0'+Math.round(n).toLocaleString('pt-BR');
const dia=s=>new Date(s+'T12:00');
const Cap=s=>s[0].toUpperCase()+s.slice(1);
const link=(u,t,c='')=>`<a${c?` class="${c}"`:''} target="_blank" rel="noopener" href="${url(u)}">${t}</a>`;

const f={pess:4,aero:'',quando:'folgas',direto:false,hosp:'hotel',ordem:'passagem',mes:null,max:6};
try{Object.assign(f,JSON.parse(localStorage.rumo||'{}'),{mes:null,max:6});if(!HOSP[f.hosp])f.hosp='hotel';}catch{}
const guarda=()=>{try{localStorage.rumo=JSON.stringify(f)}catch{}};

const noites=(a,b)=>Math.round((dia(b)-dia(a))/864e5);
const MIN=3,MAX=5; // noites por viagem
const semana=()=>({folgas:3,fds:3}[f.quando]||4);
const data=s=>{const d=dia(s);return`${d.toLocaleDateString('pt-BR',{weekday:'short'}).replace('.','')}, ${d.getDate()} de ${NOME[d.getMonth()]}`};
const curta=s=>dia(s).toLocaleDateString('pt-BR',{day:'numeric',month:'short'}).replace('.','').replace(' de ',' ');
function visto(s){const h=(Date.now()-new Date(s))/36e5,d=Math.round(h/24);return h<1.5?'visto há pouco':h<24?`visto há ${Math.round(h)} h`:`visto há ${d} dia${d>1?'s':''}`}
const cia=s=>String(s||'').replace(/GOL Linhas Aéreas|Gol Linhas Aéreas Inteligentes/g,'GOL').replace(/LATAM Airlines/g,'LATAM');

// Hospedagem por pessoa: cada noite usa a diária média do mês dela.
const diarias=()=>window.DADOS.hospedagem?.[f.hosp]?.meses;
const parte=()=>Math.ceil(f.pess/HOSP[f.hosp].cabem)/f.pess;
function hospedagem(ida,volta){const t=diarias();if(!t)return null;let s=0;for(const d=dia(ida),v=dia(volta);d<v;d.setDate(d.getDate()+1))s+=t[d.getMonth()];return s*parte()}
const hospMes=m=>diarias()?diarias()[m]*semana()*parte():0;

// Preços conferidos no Google Voos: valem por 14 dias.
function conferidos(){const c=window.CONFERIDOS;if(!c||Date.now()-new Date(c.visto)>14*864e5)return[];
  return c.tarifas.map(t=>({...t,site:'Google Voos',visto:c.visto,url:'https://www.google.com/travel/flights?hl=pt-BR&gl=BR&curr=BRL&q='+encodeURIComponent(`flights RIO to BPS ${t.ida} through ${t.volta}`)}))}
// Bilhetes de ida e volta (mesmas datas agrupadas entre sites) + pares de trechos avulsos.
function viagens(){
  const D=window.DADOS,[a,b]=[MIN,MAX],cabe=n=>n>=a&&n<=b,serve=x=>x.ida>=INICIO&&(!f.aero||(x.aero===f.aero&&(x.aeroVolta||x.aero)===f.aero))&&(!f.direto||x.direto===true),g=new Map();
  for(const x of D.tarifas.concat(conferidos()))if(x.tipo==='idavolta'&&serve(x)&&cabe(noites(x.ida,x.volta))){const k=[x.aero,x.ida,x.volta].join(),v={...x,cia:cia(x.cia)};g.get(k)?.push(v)??g.set(k,[v])}
  const barata=t=>{const m={};for(const x of D.tarifas)if(x.tipo===t&&serve(x)&&!(m[x.ida]?.preco<=x.preco))m[x.ida]=x;return Object.values(m)};
  const pares=[],voltas=barata('volta');
  for(const i of barata('ida'))for(const v of voltas)if(v.ida>i.ida&&cabe(noites(i.ida,v.ida)))
    pares.push({par:[i,v],preco:i.preco+v.preco,ida:i.ida,volta:v.ida,aero:i.aero,aeroVolta:v.aero,visto:i.visto<v.visto?i.visto:v.visto});
  const r=[...g.values()].map(l=>{l.sort((x,y)=>x.preco-y.preco);const s={};for(const x of l)s[x.site]??=x;return{...l[0],outros:Object.values(s).slice(1)}});
  return r.concat(pares).map(v=>{const h=hospedagem(v.ida,v.volta);return{...v,n:noites(v.ida,v.volta),hosp:h,total:v.preco+(h||0)}}).map(v=>({...v,tags:folgas(v)})).filter(v=>f.quando==='todas'||(f.quando==='folgas'?v.tags.some(t=>t[0]!=='ferias'):v.tags.some(t=>t[0]===f.quando))).sort((x,y)=>x.preco-y.preco||(x.visto<y.visto?1:-1));
}
function doze(){const h=new Date();h.setDate(h.getDate()+1);const z=h>dia(INICIO)?h:dia(INICIO);return Array.from({length:12},(_,i)=>new Date(z.getFullYear(),z.getMonth()+i,1)).filter(d=>d.getFullYear()===2027).map(d=>{;return{k:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'),m:d.getMonth(),y:d.getFullYear()}})}

// Melhor época: menor custo de passagem + hospedagem para a mesma duração; até 10% de diferença, ganha o mês com menos chuva.
function melhor(ms){const c=ms.filter(x=>x.v);if(!c.length)return null;const min=Math.min(...c.map(x=>x.custo));return c.filter(x=>x.custo<=min*1.1).sort((a,b)=>CHUVA[a.m]-CHUVA[b.m]||a.custo-b.custo)[0]}

function trechos(v){
  const vo=v.site==='Google Voos'?'Rio (aeroporto a conferir)':AERO[v.aeroVolta||v.aero],linha=(t,d,de,pa,p)=>`<div class="tr"><b>${t}</b><span class="d">${data(d)}</span><small>${de} para ${pa}${p?`, ${esc([cia(p.cia),p.direto===true?'direto':p.direto===false?'com conexão':''].filter(Boolean).join(', '))}`:''}</small><span class="tp">${p?rs(p.preco):''}</span></div>`;
  return linha('Ida',v.ida,AERO[v.aero],'Porto Seguro',v.par?.[0])+linha('Volta',v.volta,'Porto Seguro',vo,v.par?.[1]);
}
const compra=(v,c='bt')=>v.par?link(v.par[0].url,'Comprar ida: '+esc(v.par[0].site),c)+link(v.par[1].url,'Comprar volta: '+esc(v.par[1].site),c):link(v.url,'Comprar no '+esc(v.site),c);
function hoteis(v){const q=Math.ceil(f.pess/2);return[
  link(`https://www.airbnb.com.br/s/Porto-Seguro--Bahia/homes?checkin=${v.ida}&checkout=${v.volta}&adults=${f.pess}`,'Airbnb'),
  link(`https://www.booking.com/searchresults.pt-br.html?ss=Porto+Seguro%2C+Bahia&checkin=${v.ida}&checkout=${v.volta}&group_adults=${f.pess}&no_rooms=${q}&group_children=0`,'Booking'),
  link('https://www.decolar.com/hoteis/hl/881/i1/hoteis-em-porto+seguro','Decolar (escolha as datas lá)')].join(', ')}

function pinta(){
  const D=window.DADOS;
  if(!D){$('#hero').innerHTML='<h1>Falta a primeira busca.</h1><p class="porque">Abra o arquivo “Atualizar agora.cmd” na pasta do app e recarregue esta página.</p>';return}
  const V=viagens(),ms=doze().map(x=>{const v=V.find(v=>v.ida.startsWith(x.k)),h=hospMes(x.m);return{...x,v,h,custo:v?v.preco+h:null}}),B=melhor(ms),N=semana(),H=HOSP[f.hosp];
  const at=new Date(D.atualizado),velho=(Date.now()-at)/36e5>20,hoje=at.toDateString()===new Date().toDateString();
  $('#quando').textContent=(velho?'Sem atualizar desde ':'Atualizado ')+(hoje?'hoje, ':at.toLocaleDateString('pt-BR',{day:'numeric',month:'short'})+', ')+at.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
  $('#pess').textContent=f.pess;
  for(const e of document.querySelectorAll('input'))if(e.type==='radio')e.checked=f[e.name]===e.value;else e.checked=f[e.name];

  if(!B)$('#hero').innerHTML='<h1>Nada com esses filtros.</h1><p class="porque">Tente qualquer dia ou qualquer aeroporto.</p>';
  else{const v=B.v,caro=ms.filter(x=>x.v).sort((a,b)=>b.custo-a.custo)[0];
    $('#hero').innerHTML=`<h1>${Cap(NOME[B.m])} é a melhor época.</h1>
    <p class="porque">Contando ${N} noites em todos os meses, sai por cerca de ${rs(B.custo)} por pessoa, com passagem e ${H.nome}${caro!==B?`. Em ${NOME[caro.m]} seriam ${rs(caro.custo)}`:''}. Faz ${Math.round(TMAX[B.m])} °C e chove de verdade em ${Math.round(CHUVA[B.m])} dias do mês.${ms.filter(x=>x.v).length<ms.length*.75?` Por enquanto, há preço para essas datas em só ${ms.filter(x=>x.v).length} dos ${ms.length} meses.`:""}</p>
    <div class="bilhete"><small style="margin:0 0 4px">Viagem mais barata do mês: ${v.n} noites</small>${trechos(v)}
      <dl><div><dt>Passagem, ida e volta</dt><dd>${rs(v.preco)}</dd></div>${v.hosp?`<div><dt>Hospedagem, ${v.n} noite${v.n>1?'s':''}</dt><dd>${rs(v.hosp)}</dd></div><div class="tot"><dt>Total por pessoa</dt><dd>${rs(v.total)}</dd></div>`:''}</dl>
      <div class="acoes">${compra(v)}</div><small>${v.par?'':[cia(v.cia),v.direto===true?'voo direto':v.direto===false?'com conexão':'',v.obs].filter(Boolean).map(esc).join(', ').replace(/(.)$/,'$1. ')}Preço ${visto(v.visto)}. Hospedagem é uma média, não uma reserva.</small></div>`}

  // ano
  const top=Math.ceil(Math.max(1000,...ms.map(x=>(x.v?.preco||0)+x.h))/1000)*1000,A=280,y=v=>v/top*(A-30),passo=top>8000?4000:top>3000?2000:1000,ticks=[];for(let t=0;t<=top;t+=passo)ticks.push(t);
  $('#anosub').textContent=`Quanto custa por pessoa ir em cada mês e ficar ${N} noites: a passagem mais barata que achamos mais a diária média de ${H.nome}. Toque em um mês para ver as viagens dele.`;
  $('#regra').textContent=`A conta divide ${H.regra}, com ${f.pess} ${f.pess>1?'pessoas':'pessoa'} no grupo. Um traço quer dizer que nenhum site publicou preço para essas datas. As gotas são os dias com 5 mm de chuva ou mais em Porto Seguro, média de 2016 a 2025.`;
  $('#ano').innerHTML=`<div class="eixo" aria-hidden="true">${ticks.map(t=>`<span style="bottom:${y(t)}px">${t.toLocaleString('pt-BR')}</span>`).join('')}</div><div class="meses">${ticks.map(t=>`<i class="gr" style="top:${A-y(t)}px"></i>`).join('')}${ms.map((x,i)=>`<button class="mes" type="button" data-k="${x.k}" data-i="${i}" aria-pressed="${f.mes===x.k}" aria-label="${NOME[x.m]} de ${x.y}: ${x.v?`total ${rs(x.custo)}, passagem ${rs(x.v.preco)}, hospedagem ${rs(x.h)}`:'sem passagem publicada'}, ${Math.round(CHUVA[x.m])} dias de chuva">
    <span class="plot">${x.v?`<span class="val" style="bottom:${y(x.custo)+5}px">${Math.round(x.custo).toLocaleString('pt-BR')}</span><span class="col">${x.h?`<i class="h" style="height:${y(x.h)}px"></i>`:''}<i class="p" style="height:${y(x.v.preco)}px"></i></span>`:'<span class="val" style="bottom:6px;font-weight:400"><span aria-hidden="true">–</span></span>'}</span>
    <strong>${CURTO[x.m]}</strong><span class="chuva gota" style="--c:${CHUVA[x.m]}">${Math.round(CHUVA[x.m])}<span class="dd"> dias</span></span></button>`).join('')}</div>`;
  $('#ano')._ms=ms;

  // viagens
  const sel=ms.find(x=>x.k===f.mes),conta={};
  const L=V.filter(v=>{if(f.mes)return v.ida.startsWith(f.mes);if(!v.par)return true;const k=v.ida.slice(0,7);return(conta[k]=(conta[k]||0)+1)<=2});
  if(f.ordem==='total')L.sort((a,b)=>a.total-b.total);
  $('#tit').textContent=sel?`Viagens em ${NOME[sel.m]} de ${sel.y}`:({folgas:'Fins de semana e feriados mais baratos',fds:'Fins de semana mais baratos',feriado:'Feriados mais baratos',ferias:'Férias de junho e julho mais baratas'}[f.quando]||'As viagens mais baratas');
  $('#limpa').hidden=!f.mes;$('#mais').hidden=L.length<=f.max;
  $('#lista').innerHTML=L.slice(0,f.max).map(v=>{const old=v.par?null:v.antes,dif=old?v.preco-old:0;
    const obs=v.par?'Duas passagens separadas, uma para cada trecho.':[cia(v.cia),v.direto===true?'voo direto':v.direto===false?'com conexão':'',v.obs,v.vendedor?'vendido por '+v.vendedor:''].filter(Boolean).join(', ');
    return`<li class="of"><div class="voo">${v.tags.length?`<div class="tags">${v.tags.map(t=>`<span class="${t[0]}">${esc(t[1])}</span>`).join('')}</div>`:''}${trechos(v)}<small class="obs">${esc(obs)}${v.outros?.length?`${obs?'. ':''}Também: ${v.outros.map(o=>`${link(o.url,esc(o.site))} ${rs(o.preco)}`).join(', ')}`:''}</small></div>
    <dl><div><dt>Passagem, ida e volta${dif?`<small class="${dif<0?'baixou':'subiu'}">${dif<0?'▼ baixou':'▲ subiu'} ${rs(Math.abs(dif))}</small>`:''}</dt><dd>${rs(v.preco)}</dd></div>
    ${v.hosp?`<div><dt>Hospedagem, ${v.n} noite${v.n>1?'s':''}</dt><dd>${rs(v.hosp)}</dd></div>`:''}<div class="tot"><dt>Total por pessoa</dt><dd>${rs(v.total)}</dd></div>${f.pess>1?`<div class="gp"><dt>Grupo de ${f.pess}</dt><dd>${rs(v.total*f.pess)}</dd></div>`:''}</dl>
    <div class="ir">${compra(v)}<small>Hospedagem: ${hoteis(v)}</small><small>Preço ${visto(v.visto)}</small></div></li>`}).join('')||'<li class="vazio">Nenhum site publicou passagem para esse mês com esses filtros. A próxima busca pode trazer.</li>';

  // calendário de folgas: ignora o filtro de data, respeita aeroporto e voo direto
  const g=f.quando;f.quando='todas';const T=viagens();f.quando=g;
  const hojeR=new Date().toLocaleDateString('sv'),hojeK=hojeR>INICIO?hojeR:INICIO,linhaF=(nome,v,a,b)=>{if(a&&noites(a,b)>MAX){const d=dia(b);d.setDate(d.getDate()-MAX);a=d.toLocaleDateString('sv')}const u='https://www.google.com/travel/flights?hl=pt-BR&gl=BR&curr=BRL&q='+encodeURIComponent(`flights RIO to BPS ${a} through ${b}`);
    return`<li><div><b>${nome}</b><small>${v?`Ida ${curta(v.ida)}, volta ${curta(v.volta)}, ${v.n} noite${v.n>1?'s':''}`:`Sugestão: ida ${curta(a)}, volta ${curta(b)}`}</small></div>${v?`<div class="pf">${rs(v.preco)}<small>${v.hosp?`${rs(v.total)} com hospedagem`:'passagem'}</small></div><div class="lk">${compra(v,'')}</div>`:`<div class="pf sem">Nenhum site publicou preço ainda</div><div class="lk">${link(u,'Buscar no Google Voos')}</div>`}</li>`};
  const de=k=>T.find(v=>v.tags.some(t=>t[0]===k)),fj=m=>T.find(v=>v.ida.startsWith('2027-'+m));
  $('#folgas').innerHTML=[...FERIADOS.filter(h=>h[3]>hojeK).map(h=>[h[3],linhaF(h[0],T.find(v=>v.tags.some(t=>t[1]===h[0])),h[3],h[4])]),
    ...(hojeK<'2027-06-30'?[['2027-06-15',linhaF('Férias de junho',fj('06'),'2027-06-17','2027-06-20')]]:[]),...(hojeK<'2027-07-31'?[['2027-07-01',linhaF('Férias de julho',fj('07'),'2027-07-15','2027-07-18')]]:[]),
    ...(de('fds')?[['0',linhaF('Fim de semana mais barato',de('fds'))]]:[])].sort((a,b)=>a[0]<b[0]?-1:1).map(x=>x[1]).join('');

  // sites
  const q=B?encodeURIComponent(`voos do Rio de Janeiro para Porto Seguro ${B.v.ida} até ${B.v.volta}`):'';
  $('#sites').innerHTML=`<table><thead><tr><th>Site</th><th>Menor ida e volta</th></tr></thead><tbody>${D.sites.map(s=>{const m=D.tarifas.filter(t=>t.site===s.nome&&t.tipo==='idavolta'&&t.ida>=INICIO).sort((a,b)=>a.preco-b.preco)[0],o=D.tarifas.some(t=>t.site===s.nome&&t.ida>=INICIO);
    return`<tr><td>${link(s.pagina,esc(s.nome))}${m?`<small>${curta(m.ida)} a ${curta(m.volta)}</small>`:''}${s.ok?'':`<small class="erro">Não respondeu na última busca${s.ultimo?', mostrando a anterior':''}</small>`}</td><td>${m?rs(m.preco):o?'só trechos avulsos':'nenhuma'}</td></tr>`}).join('')}</tbody></table>
    <p class="nota">Voos de GOL e LATAM chegam por esses sites. O Google Voos entra com preços conferidos à mão, que valem por 14 dias. Estes o app não consegue ler sozinho: ${link('https://www.google.com/travel/flights?hl=pt-BR&gl=BR&curr=BRL&q='+q,'Google Voos')}, ${link('https://www.decolar.com/passagens-aereas/rio/bps/passagens-aereas-para-porto+seguro-saindo-de-rio+de+janeiro','Decolar')}, ${link('https://www.latamairlines.com/br/pt','LATAM')} e ${link('https://www.voegol.com.br/','GOL')}.</p>`;
  historico(D);
}

function historico(D){
  const h=(D.historico||[]).map(x=>({em:x.em,menor:Math.min(...Object.entries(x.meses||{}).filter(([k])=>k>=INICIO.slice(0,7)).map(e=>e[1]))})).filter(x=>isFinite(x.menor)),el=$('#hist');
  if(h.length<2){el.innerHTML=`<p class="nota">A primeira busca achou ${h[0]?rs(h[0].menor):'nenhum preço'}. A linha aparece a partir da segunda.</p>`;return}
  const W=520,H=230,l=46,r=64,t=16,b=28,vs=h.map(x=>x.menor),lo=Math.floor((Math.min(...vs)-20)/50)*50,hi=Math.ceil((Math.max(...vs)+20)/50)*50;
  const x0=+new Date(h[0].em),x1=+new Date(h.at(-1).em),X=i=>l+(x1===x0?0:(new Date(h[i].em)-x0)/(x1-x0))*(W-l-r),Y=v=>t+(hi-v)/(hi-lo)*(H-t-b);
  const dt=s=>curta(s.slice(0,10)),u=h.length-1;
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Menor preço passou de ${rs(vs[0])} para ${rs(vs[u])} em ${h.length} buscas" font-size="13" fill="#565a78">
  ${[lo,(lo+hi)/2,hi].map(v=>`<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e3e5f2"/><text x="${l-8}" y="${Y(v)+4}" text-anchor="end">${Math.round(v)}</text>`).join('')}
  <path d="${h.map((_,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(vs[i]).toFixed(1)).join('')}" fill="none" stroke="#1e28be" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
  <circle cx="${X(u)}" cy="${Y(vs[u])}" r="5" fill="#1e28be" stroke="#fff" stroke-width="2"/><text x="${X(u)+10}" y="${Y(vs[u])+5}" fill="#181a33" font-weight="600">${rs(vs[u])}</text>
  <text x="${l}" y="${H-6}">${dt(h[0].em)}</text>${dt(h[0].em)!==dt(h[u].em)?`<text x="${W-r}" y="${H-6}" text-anchor="end">${dt(h[u].em)}</text>`:''}
  <line id="mira" y1="${t}" y2="${H-b}" stroke="#8d92b0" visibility="hidden"/><rect x="${l}" y="0" width="${W-l-r+20}" height="${H}" fill="transparent"/></svg><div class="dica" hidden></div>`;
  const s=el.querySelector('svg'),d=el.querySelector('.dica'),m=el.querySelector('#mira');
  s.onpointermove=e=>{const k=s.getBoundingClientRect(),z=k.width/W,px=(e.clientX-k.left)/z;let i=0;h.forEach((_,j)=>{if(Math.abs(X(j)-px)<Math.abs(X(i)-px))i=j});
    m.setAttribute('x1',X(i));m.setAttribute('x2',X(i));m.setAttribute('visibility','visible');d.hidden=false;d.style.left=Math.max(70,X(i)*z)+'px';d.style.top=Y(vs[i])*z-12+'px';
    d.innerHTML=`<b>${rs(vs[i])}</b><br>${new Date(h[i].em).toLocaleString('pt-BR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}`};
  s.onpointerleave=()=>{d.hidden=true;m.setAttribute('visibility','hidden')};
}

document.addEventListener('change',e=>{const t=e.target;if(!(t.name in f))return;f[t.name]=t.type==='checkbox'?t.checked:t.value;f.max=6;guarda();pinta()});
$('#filtros').addEventListener('submit',e=>e.preventDefault());
$('#filtros').addEventListener('click',e=>{const p=e.target.dataset.p;if(!p)return;f.pess=Math.min(12,Math.max(1,f.pess+ +p));guarda();pinta()});
$('#ano').addEventListener('click',e=>{const b=e.target.closest('.mes');if(!b)return;const k=b.dataset.k;f.mes=f.mes===k?null:k;f.max=6;dica?.remove();pinta();$(`.mes[data-k="${k}"]`)?.focus({preventScroll:true});if(f.mes)$('#ofertas').scrollIntoView()});
let dica;
function mostra(b){const x=$('#ano')._ms[b.dataset.i],a=window.DADOS.medias?.meses?.[x.m+1],c=$('#ano');dica?.remove();dica=document.createElement('div');dica.className='dica';
  dica.innerHTML=`<b>${Cap(NOME[x.m])} de ${x.y}</b><br>${x.v?`Passagem: ${rs(x.v.preco)}<br>Ida ${curta(x.v.ida)}, volta ${curta(x.v.volta)}`:'Sem passagem publicada ainda'}<br>Hospedagem, ${semana()} noites: ${rs(x.h)}${a?`<br>Passagem costuma custar ${rs(a)}`:''}<br>Máxima de ${Math.round(TMAX[x.m])} °C`;
  c.append(dica);const r=b.getBoundingClientRect(),q=c.getBoundingClientRect();dica.style.left=Math.min(q.width-125,Math.max(125,r.left-q.left+r.width/2))+'px';dica.style.top='-6px'}
$('#ano').addEventListener('pointerover',e=>{const b=e.target.closest('.mes');if(b&&e.pointerType!=='touch')mostra(b)});
$('#ano').addEventListener('focusin',e=>{if(e.target.matches('.mes:focus-visible'))mostra(e.target)});
$('#ano').addEventListener('pointerleave',()=>dica?.remove());$('#ano').addEventListener('focusout',()=>dica?.remove());
$('#limpa').onclick=()=>{f.mes=null;f.max=6;pinta()};
$('#mais').onclick=()=>{f.max+=10;pinta()};
// Com a página aberta, relê os dados a cada 10 minutos.
setInterval(()=>{const s=document.createElement('script'),a=window.DADOS?.atualizado;s.src='dados/dados.js?'+Date.now();s.onload=()=>{s.remove();if(window.DADOS.atualizado!==a)pinta()};s.onerror=()=>s.remove();document.head.append(s)},6e5);
pinta();
}
