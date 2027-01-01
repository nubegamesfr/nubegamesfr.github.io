/* Graphiques de fin de partie : une courbe par joueur, tour par tour, plus le tableau déjà en place dans le jeu.
   S'ouvre par-dessus la fenêtre « Statistiques de la partie » de ui.js et se ferme avec elle : ui.js n'est pas modifié.
   Données : bilan-historique.js. Traits : pinceau.js. Français et anglais selon la langue de la page. */
(function(F){'use strict';
const NS='http://www.w3.org/2000/svg',esc=s=>(window.FOF.filtrer||String)(String(s)).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),EN=(document.documentElement.lang||'').slice(0,2)==='en',L10=(f,e)=>EN?e:f;
const COUL={};F.PLAYER_COLORS.forEach(c=>COUL[c.id]=c.hex);
const ONG=[['score','crown',L10('Score','Score')],['terr','banner',L10('Territoires','Territories'),L10('Terres','Lands')],['or','coins',L10('Or','Gold')],['force','swords',L10('Force militaire','Military strength'),L10('Force','Army')],['dip','dip',L10('Diplomatie','Diplomacy'),'Diplo.'],['temples','bld-T','Temples'],['table','scroll',L10('Tableau','Table')]];
const QUOI={score:L10('Chaque voie vers la couronne compte pour 100 points : les territoires, les temples et la diplomatie.','Each path to the crown is worth 100 points: territories, temples and diplomacy.'),terr:L10('Territoires tenus à la fin de chaque tour.','Territories held at the end of each round.'),or:L10('Or dans le trésor à la fin de chaque tour.','Gold in the treasury at the end of each round.'),force:L10('Puissance moyenne des troupes, plus celle du dirigeant.','Average power of the troops, plus the lord’s.'),dip:L10('Points de diplomatie. Un tyran n’en gagne plus.','Diplomacy points. A tyrant can no longer earn any.'),temples:L10('Temples possédés à la fin de chaque tour.','Temples owned at the end of each round.')};
const ICO={c:'castle',t:'crown',x:'skull'},HORS=L10('hors jeu','out'),TOUR=L10('Tour','Round'),DEP=L10('Départ','Start');
const Q=F.Pinceau,croix=(x,y,z,g)=>Q.touche(x-z,y-z,x+z,y+z,z*.62,g)+Q.touche(x+z,y-z,x-z,y+z,z*.62,g+5),CROIX='<svg class="los" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="'+croix(10,10,7,4)+'" fill="currentColor"/></svg>';
const VIDE='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
let choisi='score';   // l'onglet ouvert, gardé tant que la page reste ouverte

// el : la boîte ; st : l'état de la partie ; tableau : le tableau du jeu (HTML) ; fermer, menu : actions des deux boutons
function ouvrir(el,st,tableau,fermer,menu){
 const D=F.historique(st),n=st.players.length,V=st.victory,A=D?D.debut:0,T=D?D.fin:0,w=st.winner.pid;let tel,ong=D?choisi:'table',tour=null,toile=null;
 const img=(i,l)=>F.Blasons?F.Blasons.image(F.Blasons.pour(i),COUL[st.players[i].color],Math.round(l*3)):'';
 const B=(i,l)=>{const u=img(i,l);return u?`<img width="${l}" height="${Math.round(l*1.13)}" src="${u}" alt="">`:`<i class="sans" style="width:${l}px;height:${l}px;background:${COUL[st.players[i].color]}"></i>`};
 const val=(t,i,k)=>{const h=D.H[t]&&D.H[t][i];if(!h)return null;if(k!=='score')return h[k];const c=(x,m)=>100*Math.max(0,Math.min(1,x/m));return Math.round(c(h.terr,V.mil)+c(h.temples,V.rel)+c(h.dip,V.dip))};
 const fin=i=>{let t=T;while(t>A&&!D.H[t][i])t--;return t},nom=i=>st.players[i].name,lieu=x=>{try{return F.locName(st,x)}catch(e){return''}};
 const texte=e=>{const a=nom(e.p),d=st.players[e.d]&&nom(e.d),l=lieu(e.lieu);return e.k==='g'?L10(`${a} bat ${d} à ${l}`,`${a} beats ${d} at ${l}`):e.k==='r'?L10(`${d} repousse ${a} à ${l}`,`${d} repels ${a} at ${l}`):e.k==='t'?L10(`${a} devient un tyran`,`${a} becomes a tyrant`):e.k==='x'?L10(`${a} est hors jeu`,`${a} is out`):L10(`La capitale de ${a} est prise`,`${a}’s capital has fallen`)};
 const ev=(D?D.ev:[]).filter(e=>'grctx'.includes(e.k)).map(e=>({r:e.r,p:e.p,k:e.k==='g'||e.k==='r'?'bat':e.k,txt:texte(e)}));
 const med=(k,s)=>k==='bat'?CROIX:`<span class="med${k==='t'?' r':''}">${F.ic(ICO[k],s||18)}</span>`;
 const lignes=(t,k)=>st.players.map((p,i)=>({p,i,v:val(t,i,k)})).sort((a,b)=>(b.v===null?-1e9:b.v)-(a.v===null?-1e9:a.v)).map(x=>`<div class="gr-l${x.v===null?' mort':''}"><svg class="cle" viewBox="0 0 22 12" width="22" height="12"><path fill="${COUL[x.p.color]}" d="${Q.touche(1,6.6,21,5.4,9,x.i+2)}"/></svg>${B(x.i,22)}<span>${esc(x.p.name)}</span><b>${x.v===null?HORS:x.v}</b></div>`).join('');
 const evs=(t,max)=>{const l=ev.filter(e=>e.r===t).sort((a,b)=>(a.k==='bat')-(b.k==='bat')),x=l.slice(0,l.length>max?max-1:max);return x.map(e=>`<li>${med(e.k,16)}<span>${esc(e.txt)}</span></li>`).join('')+(l.length>max?`<li>${CROIX}<span>${(r=>x.some(e=>e.k==='bat')?L10('et '+r+(r>1?' autres batailles':' autre bataille'),'and '+r+' more'):r+L10(r>1?' batailles':' bataille',r>1?' battles':' battle'))(l.length-max+1)}</span></li>`:'')};
 function courbe(pts){ // interpolation monotone : jamais plus haut ou plus bas que les vraies valeurs
  const d=[],m=[];for(let i=0;i<pts.length-1;i++)d[i]=(pts[i+1][1]-pts[i][1])/(pts[i+1][0]-pts[i][0]);
  for(let i=0;i<pts.length;i++)m[i]=i===0?d[0]:i===pts.length-1?d[i-1]:d[i-1]*d[i]<=0?0:2/(1/d[i-1]+1/d[i]);
  const r=[];for(let i=0;i<pts.length-1;i++){const h=pts[i+1][0]-pts[i][0],N=Math.max(2,Math.ceil(h/3));for(let j=0;j<N;j++){const s=j/N,a=s*s,b=a*s;r.push([pts[i][0]+h*s,(2*b-3*a+1)*pts[i][1]+(b-2*a+s)*h*m[i]+(3*a-2*b)*pts[i+1][1]+(b-a)*h*m[i+1]])}}r.push(pts[pts.length-1]);return r}
 function remplir(lu){const k=ong;if(lu){const t=tour==null?T:tour;lu.innerHTML=`<h3>${t?TOUR+' '+t:DEP}<small>${L10('Glissez le doigt sur les courbes','Slide your finger on the chart')}</small></h3><div class="deux">${lignes(t,k)}</div><ul class="gr-ev">${evs(t,2)||`<li><span></span><span>${L10('Rien de marquant ce tour-ci.','Nothing notable this round.')}</span></li>`}</ul>`}}
 function graphe(z){
  const lu=el.querySelector('.gr-lu');remplir(lu);const W=z.clientWidth,H=z.clientHeight,mg=tel?{l:30,r:42,t:20,b:26}:{l:48,r:210,t:26,b:34},k=ong,but=k==='terr'?V.mil:k==='temples'?V.rel:k==='dip'?V.dip:null;
  let mx=but||1,mn=0;st.players.forEach((p,i)=>{for(let t=A;t<=fin(i);t++){mx=Math.max(mx,val(t,i,k));mn=Math.min(mn,val(t,i,k))}});
  const pas=[1,2,3,5,10,20,25,50,100,200].find(x=>mx/x<=(tel?5:6))||500;if(!but)mx=Math.ceil(mx/pas)*pas;
  const X=t=>mg.l+(W-mg.l-mg.r)*(t-A)/(T-A),Y=v=>H-mg.b-(H-mg.t-mg.b)*(Math.max(0,v))/mx;let s='';const peint=[];
  for(let v=0;v<=mx;v+=pas)if(!(but&&v!==but&&but-v<pas*.6&&but-v>0))s+=`<path d="${Q.touche(mg.l,Y(v),W-mg.r,Y(v),v?1.5:2.6,v+3)}" fill="#ffe9d2" fill-opacity="${v?.17:.5}"/><text class="ax" x="${mg.l-10}" y="${Y(v)+5}" text-anchor="end">${v}</text>`;
  const E=T-A,px=E>150?50:E>80?20:E>40?10:E>12?5:E>6?2:1;for(let t=A;t<T;t=(Math.floor(t/px)+1)*px)if((t===A||t-A>px*.45)&&T-t>px*.45)s+=`<text class="ax" x="${X(t)}" y="${H-6}" text-anchor="middle">${t||(tel?'0':DEP)}</text>`;
  s+=`<text class="ax" x="${X(T)}" y="${H-6}" text-anchor="middle">${tel?T:TOUR+' '+T}</text>`;
  if(but)s+=`<path d="${(()=>{let d='';const u=tel?13:20;for(let x=mg.l,a=0;x<W-mg.r-u*.5;x+=u,a++)d+=Q.touche(x,Y(but)+(a%3-1)*.5,Math.min(W-mg.r,x+u*.62),Y(but)+((a*2)%3-1)*.5,tel?2.6:3.6,a+9);return d})()}" fill="#ffe9d2" fill-opacity=".9"/><text class="but-t" x="${W-mg.r}" y="${Y(but)-7}" text-anchor="end">${L10('Victoire à ','Victory at ')+but+(k==='terr'?L10(' territoires',' territories'):k==='temples'?' temples':L10(' points',' points'))}</text>`;
  if(tour!=null)s+=`<path d="M${X(tour)} ${mg.t-8}V${H-mg.b}" stroke="#ffe9d2" stroke-width="1.5" stroke-opacity=".8"/>`;
  const ecart=k==='or'||k==='score'?1.5:tel?(n>4?2.2:3):5,dec=i=>(i-(n-1)/2)*ecart,ord=st.players.map((p,i)=>i).sort((a,b)=>(a===w)-(b===w)),L=tel?(n>4?5.6:7.5):(n>4?9:12),c={};
  ord.forEach(i=>{const pts=[];for(let t=A;t<=fin(i);t++)pts.push([X(t),Y(val(t,i,k))+dec(i)]);c[i]=pts;const q=courbe(pts),h=COUL[st.players[i].color];
   peint.push([q,h,L,i+3,fin(i)<T])});
  // batailles : petits losanges ; moments forts : médaillons
  const vus={};ev.filter(e=>e.k==='bat'&&c[e.p]&&c[e.p][Math.min(e.r,fin(e.p))-A]).forEach(e=>{const id=e.r+'-'+e.p;if(vus[id])return;vus[id]=1;const p=c[e.p][Math.min(e.r,fin(e.p))-A],z=tel?3.3:5.2,d=croix(p[0],p[1],z,e.r*7+e.p);s+=`<path d="${d}" fill="#17102b" stroke="#17102b" stroke-width="${tel?3:4}" stroke-linejoin="round"/><path d="${d}" fill="#ffe9d2"/>`});
  if(tour!=null)ord.forEach(i=>{const p=c[i][tour-A];if(p)s+=`<circle cx="${p[0]}" cy="${p[1]}" r="${tel?5:6.5}" fill="${COUL[st.players[i].color]}" stroke="#ffe9d2" stroke-width="2.5"/>`});
  const fort=ev.filter(e=>e.k!=='bat'&&e.k!=='win'&&!(e.k==='c'&&ev.some(x=>x.k==='x'&&x.p===e.p&&x.r===e.r))),R=tel?10:14;
  const medal=(x,y,k2)=>`<path d="${Q.tache(x,y,R*1.04,Math.round(x))}" fill="${k2==='t'?'#e02234':'#ffe9d2'}" stroke="#17102b" stroke-width="2.5"/><svg x="${x-R*.68}" y="${y-R*.68}" width="${R*1.36}" height="${R*1.36}" viewBox="0 0 100 100" style="color:${k2==='t'?'#fff':'#17102b'};position:static" fill="currentColor">${F.ic(ICO[k2],18).replace(/^<svg[^>]*>|<\/svg>$/g,'')}</svg>`;
  const mort=[],pris={};fort.forEach(e=>{const t=Math.min(e.r,fin(e.p)),p=c[e.p][t-A];if(e.k==='x')mort.push([e.p,p[0],p[1],ev.some(x=>x.k==='c'&&x.p===e.p&&x.r===e.r)]);else{pris[t+'-'+e.p]=1;s+=medal(p[0],p[1],e.k)}});
  // étiquettes de fin : blason, nom, valeur ; les éliminés gardent leur blason là où la courbe s'arrête
  const viv=st.players.map((p,i)=>i).filter(i=>fin(i)===T).map(i=>({i,y:c[i][T-A][1],y0:c[i][T-A][1]})).sort((a,b)=>a.y-b.y),eH=tel?32:46;
  for(let r=0;r<60;r++)for(let a=0;a<viv.length-1;a++){const d=eH-(viv[a+1].y-viv[a].y);if(d>0){viv[a].y-=d/2;viv[a+1].y+=d/2}}
  const bas=H-mg.b-(tel?8:12);for(let a=viv.length-1,m=bas;a>=0;a--){viv[a].y=Math.min(viv[a].y,m);m=viv[a].y-eH}for(let a=0,m=mg.t-6;a<viv.length;a++){viv[a].y=Math.max(viv[a].y,m);m=viv[a].y+eH}
  viv.forEach(v=>{const x=W-mg.r,p=st.players[v.i],l=tel?22:34,xb=x+(tel?14:26);s+=`<path d="M${x+3} ${v.y0}C${x+12} ${v.y0} ${xb-12} ${v.y} ${xb-3} ${v.y}" fill="none" stroke="${COUL[p.color]}" stroke-width="${tel?2:3}" stroke-linecap="round"/><image href="${img(v.i,34)||VIDE}" x="${xb}" y="${v.y-l*.565}" width="${l}" height="${l*1.13}"/>`;
   if(!tel)s+=`<text class="nom" x="${xb+44}" y="${v.y+6}">${esc(p.name)}</text><text class="val" x="${W-4}" y="${v.y+9}" text-anchor="end">${val(T,v.i,k)}</text>`});
  mort.sort((a,b)=>a[1]-b[1]).forEach((m,a)=>{const l=tel?18:26,y=Math.min(m[2],Y(0)),yb=y-R-4-l*1.13,nx=mort[a+1];pris[fin(m[0])+'-'+m[0]]=1;s+=medal(m[1],y,'x')+`<image href="${img(m[0],34)||VIDE}" x="${m[1]-l/2}" y="${yb}" width="${l}" height="${l*1.13}"/>`;if(m[3]&&!tel)s+=medal(m[1],yb-R-4,'c');
   if(!tel&&(!nx||nx[1]-m[1]>84))s+=`<text class="nom" style="font-size:17px;font-weight:400;paint-order:stroke;stroke:#17102b;stroke-width:5px" x="${m[1]+l/2+6}" y="${yb+l*.75}">${esc(st.players[m[0]].name)}</text>`});
  const cle=[ong,W,H].join();if(!toile||toile.cle!==cle){toile=document.createElement('canvas');toile.cle=cle;const r=Math.max(2,Math.min(3,devicePixelRatio||1)),m=12;toile.width=(W+2*m)*r;toile.height=(H+2*m)*r;toile.style.cssText=`position:absolute;left:${-m}px;top:${-m}px;width:${W+2*m}px;height:${H+2*m}px`;const g=toile.getContext('2d');g.scale(r,r);g.translate(m,m);peint.forEach(p=>Q.trait(g,p[0],p[1],p[2],p[3],p[4]))}
  z.innerHTML=`<svg xmlns="${NS}" role="img" aria-label="${esc(QUOI[k])}">${s}</svg>`;z.prepend(toile);
  if(tour!=null&&!tel){const d=document.createElement('div');d.className='gr-carte';d.innerHTML=`<h3>${tour?TOUR+' '+tour:DEP}</h3>${lignes(tour,k)}`+(evs(tour,4)?`<ul class="gr-ev">${evs(tour,4)}</ul>`:'');z.appendChild(d);const h=d.offsetHeight,cd=[];[mg.l+14,X(tour)+22,X(tour)-22-290].forEach(x=>[0,(H-mg.b-h)/2,H-mg.b-h].forEach(y=>{if(x<mg.l||x+290>W-mg.r+6)return;let q=0;ord.forEach(i=>c[i].forEach(p=>{if(p[0]>x-8&&p[0]<x+298&&p[1]>y-8&&p[1]<y+h+8)q++}));cd.push([x===mg.l+14&&!y?(q<4&&X(tour)>x+300?-1:q):q,x,y])}));cd.sort((a,b)=>a[0]-b[0]);if(cd[0]){d.style.left=cd[0][1]+'px';d.style.top=Math.max(0,cd[0][2])+'px'}}
  z.onpointermove=z.onpointerdown=e=>{const t=Math.max(A,Math.min(T,A+Math.round((e.clientX-z.getBoundingClientRect().left-mg.l)/(W-mg.l-mg.r)*(T-A))));if(t!==tour){tour=t;graphe(z)}};z.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1,PageUp:-5,PageDown:5}[e.key],v=e.key==='Home'?A:e.key==='End'?T:d?Math.max(A,Math.min(T,(tour==null?(d>0?A-1:T+1):tour)+d)):null;if(v===null)return;e.preventDefault();tour=v;graphe(z)};if(!tel)z.onblur=()=>{tour=null;graphe(z)};if(!tel)z.onpointerleave=()=>{tour=null;graphe(z)};
 }
 const voie={mil:L10('l’emporte par les armes','wins by arms'),rel:L10('l’emporte par les temples','wins by temples'),dip:L10('l’emporte par la diplomatie','wins by diplomacy'),survie:L10('reste seul en jeu','is the last one standing')}[st.winner.type];
 function table(){ // le tableau vient du jeu : mêmes colonnes, mêmes chiffres, avec le blason à la place du point de couleur
  const d=document.createElement('div');d.className='gr-table';d.innerHTML=tableau;
  d.querySelectorAll('tbody tr').forEach(tr=>{const pc=tr.style.getPropertyValue('--pc').trim(),i=st.players.findIndex(p=>COUL[p.color]===pc),dot=tr.querySelector('.dot');if(i>=0&&dot)dot.outerHTML=B(i,30)});return d}
 function rendre(garde){tel=innerWidth<=620;toile=null;const g=ong!=='table',O=ONG.find(x=>x[0]===ong);
  el.innerHTML=`<header class="gr-tete">${B(w,tel?40:58)}<div><h2 id="gr-titre">${L10('Bilan de la partie','Game summary')}</h2><p><b>${esc(st.players[w].name)}</b> ${voie}, ${L10('au tour','on round')} ${st.round}</p></div></header>
  <div class="gr-onglets" role="tablist">${ONG.map(x=>`<button type="button" role="tab" data-o="${x[0]}" id="gr-o-${x[0]}" aria-controls="gr-corps" aria-selected="${x[0]===ong}" tabindex="${x[0]===ong?0:-1}" aria-label="${esc(x[2])}"${!D&&x[0]!=='table'?' disabled':''}>${F.ic(x[1],tel?24:26)}<span>${tel&&x[3]||x[2]}</span></button>`).join('')}</div>
  <div class="gr-corps" id="gr-corps" role="tabpanel" aria-labelledby="gr-o-${ong}">${g?`<p class="gr-quoi"><b>${O[2]}</b>${QUOI[ong]}${A>0?` ${L10(`Les courbes commencent au tour ${A}.`,`The chart starts at round ${A}.`)}`:''}</p><div class="gr-zone" tabindex="0" aria-label="${L10('Graphique. Flèches gauche et droite pour changer de tour.','Chart. Use the left and right arrows to change round.')}"></div><div class="gr-legende"><span>${med('bat')}${L10('Bataille (sur la courbe de l’attaquant)','Battle (on the attacker’s line)')}</span><span>${med('c')}${L10('Capitale prise','Capital taken')}</span><span>${med('t')}${L10('Devient tyran','Becomes a tyrant')}</span><span>${med('x')}${L10('Hors jeu','Out')}</span></div><div class="gr-lu" aria-live="polite"></div>`:D?'':`<p class="gr-quoi">${L10('Pas de courbes pour cette partie : elle est trop courte, ou elle a commencé avant leur arrivée.','No charts for this game: it was too short, or it started before they existed.')}</p>`}</div>
  <div class="gr-bas"><button type="button" class="l">${L10('Retour','Back')}</button><button type="button" class="b">${L10('Revenir au menu','Back to menu')}</button></div>`;
  el.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{ong=choisi=b.dataset.o;tour=null;rendre(true)});
  el.querySelector('.gr-onglets').onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(!d)return;const l=[...el.querySelectorAll('[data-o]:not(:disabled)')],k=l.findIndex(b=>b.dataset.o===ong);e.preventDefault();l[(k+d+l.length)%l.length].click()};
  el.querySelector('.l').onclick=fermer;el.querySelector('.b').onclick=menu;
  if(g)graphe(el.querySelector('.gr-zone'));else el.querySelector('.gr-corps').append(table());
  if(garde){const b=el.querySelector('[aria-selected=true]');if(b)b.focus({preventScroll:true})}}
 rendre();return{rendre:rendre};
}

/* ---------- branchement : suit la fenêtre « endstats » de ui.js ---------- */
let boite=null,vue=null;
function oter(){if(boite){boite.remove();boite=vue=null}}
function suivre(){
 const m=document.getElementById('modal'),s=m&&!m.hidden&&m.querySelector('.modal.endstats'),st=F.currentState&&F.currentState();
 if(!s||!st||!st.winner)return oter();if(boite)return;
 const t=s.querySelector('table.stats'),clic=q=>()=>{const b=m.querySelector(q);if(b)b.click()};if(!t)return;
 boite=document.createElement('div');boite.id='bilan';boite.className='gr';boite.setAttribute('role','dialog');boite.setAttribute('aria-modal','true');boite.setAttribute('aria-labelledby','gr-titre');
 const fermer=clic('[data-closestats]');
 boite.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){fermer();return}if(e.key!=='Tab')return;
  const l=[...boite.querySelectorAll('button:not(:disabled),[tabindex="0"]')].filter(x=>x.tabIndex>=0),k=l.indexOf(document.activeElement);if(e.shiftKey?k<=0:k===l.length-1){e.preventDefault();l[e.shiftKey?l.length-1:0].focus()}});
 document.body.append(boite);
 try{vue=ouvrir(boite,st,t.outerHTML,fermer,clic('.endstats [data-act=newgame]'));boite.tabIndex=-1;boite.focus({preventScroll:true});if(document.fonts&&document.fonts.status!=='loaded'){const v=vue;document.fonts.ready.then(()=>{if(vue===v&&v)v.rendre()})}}
 catch(e){if(window.console)console.warn('bilan',e);oter()}   // en cas de panne, l'ancien tableau reste dessous
}
function brancher(){const m=document.getElementById('modal');if(!m)return;new MutationObserver(suivre).observe(m,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
 let r=0;addEventListener('resize',()=>{clearTimeout(r);r=setTimeout(()=>{if(vue)vue.rendre()},150)});
 if(F.Blason)F.Blason.quandPret(()=>{if(vue)vue.rendre()});suivre()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',brancher);else brancher();
F.Graphes={ouvrir:ouvrir};
})(window.FOF=window.FOF||{});
