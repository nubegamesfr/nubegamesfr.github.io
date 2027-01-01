/* Le pinceau des graphiques de fin de partie : chaque courbe est peinte touche par touche sur un canevas. Même graine = même trait. */
(function(F){'use strict';
function hasard(s){s=(s*7919+17)%2147483647||1;return()=>(s=s*16807%2147483647)/2147483647}
function bruit(al,n){const t=[];for(let i=0;i<n+3;i++)t.push(al());return x=>{const a=Math.max(0,Math.min(n,x|0)),f=Math.min(1,Math.max(0,x-a)),u=f*f*(3-2*f);return t[a]*(1-u)+t[a+1]*u}}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mel=(a,b,k)=>'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*k))+')';
// points régulièrement espacés le long du trait
function egal(p,pas){const r=[p[0].slice()];let d=0;for(let i=1;i<p.length;i++){let a=p[i-1],b=p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);while(d+l>=pas){const k=(pas-d)/l;a=[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];r.push(a);l=Math.hypot(b[0]-a[0],b[1]-a[1]);d=0}d+=l}return r}
// une touche : pâte pleine au départ, poils qui s'écartent et sèchent à la fin
function coup(g,P,N,a,b,c,L,al,dernier){
 const clair=[255,233,210],nuit=[23,16,43],n=b-a,ton=(al()-.5)*.34,co=ton>0?c.map((v,i)=>v+(clair[i]-v)*ton):c.map((v,i)=>v+(nuit[i]-v)*-ton*1.15);
 const pr=bruit(al,Math.ceil(n/22)+1),pen=(al()-.5)*L*.3,pen2=(al()-.5)*L*.3,gros=.86+al()*.34;
 const W=k=>L*.5*gros*(.72+.5*pr(k/22))*Math.min(1,.5+k/(L*.8)),C=k=>pen+(pen2-pen)*k/n,pt=(k,u)=>{const i=a+k,w=W(k)*u+C(k);return[P[i][0]+N[i][0]*w,P[i][1]+N[i][1]*w]};
 // pâte : pleine jusqu'aux deux tiers
 const fin=Math.round(n*(.6+.2*al())),h=[],d=[],r1=bruit(al,n),r2=bruit(al,n);for(let k=0;k<fin;k++){const f=k>fin*.75?1-(k-fin*.75)/(fin*.25)*.55:1;h.push(pt(k,-f*(.8+.3*r1(k/2.2))));d.push(pt(k,f*(.8+.3*r2(k/2.2))))}
 g.fillStyle=mel(co,nuit,0);g.beginPath();h.concat(d.reverse()).forEach((p,k)=>k?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill();
 // poils : sillons dans la pâte, puis traînée sèche
 const nb=Math.max(6,Math.round(L*1.25));g.lineCap='butt';g.lineJoin='round';
 for(let q=0;q<nb;q++){const u=-1+2*(q+al())/nb,bord=Math.abs(u),f=bruit(al,Math.ceil(n/13)+1),t=al(),s1=n-al()*n*.16-(dernier?0:al()*n*.06);let on=false;
  g.strokeStyle=t>.72?mel(co,clair,.1+.16*al()):t<.34?mel(co,nuit,.1+.2*al()):mel(co,nuit,0);g.lineWidth=L/nb*(.7+al()*1.5);g.beginPath();
  for(let k=Math.round(al()*L*.25);k<s1;k++){const e=k/n,sec=e<.45?(t>.34&&t<.72?0:.5):.3+.5*(e-.45)/.55;if(f(k/13)<sec*(.8+.35*bord)){on=false;continue}const p=pt(k,u);on?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]);on=true}g.stroke()}
}
function trait(g,pts,coul,L,graine,net){
 const al=hasard(graine),pas=2,q=egal(pts,pas);if(q.length<3)return;
 const bout=(a,b,n)=>{const l=Math.hypot(a[0]-b[0],a[1]-b[1])||1,r=[];for(let i=1;i<=n;i++)r.push([a[0]+(a[0]-b[0])/l*i*pas,a[1]+(a[1]-b[1])/l*i*pas]);return r};
 const P=bout(q[0],q[Math.min(4,q.length-1)],Math.round(L*.25)).reverse().concat(q,bout(q[q.length-1],q[Math.max(0,q.length-5)],net?0:Math.round(L*.2))),n=P.length;
 const N=P.map((p,i)=>{const a=P[Math.max(0,i-4)],b=P[Math.min(n-1,i+4)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[-(b[1]-a[1])/l,(b[0]-a[0])/l]}),c=rgb(coul);
 // liseré de nuit, irrégulier : sépare deux courbes qui se croisent
 g.strokeStyle='#17102b';g.lineJoin='round';g.lineCap='round';g.lineWidth=L+3;g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();
 // un fond continu et fin, pour que la courbe ne se coupe jamais, puis des touches qui se chevauchent
 g.strokeStyle=mel(c,[23,16,43],.22);g.lineWidth=L*.5;g.stroke();
 const t=[];let a=0;while(a<n-6){const l=Math.round(L*(3.6+al()*4.4)),b=Math.min(n,a+l);t.push([a,b]);if(b>=n)break;a=Math.round(b-l*(.3+.12*al()))}
 t.forEach((x,i)=>{if(x[1]-x[0]>5)coup(g,P,N,x[0],x[1],c,L,al,i===t.length-1)});
}
// pastille posée au pinceau, au contour irrégulier (chemin SVG)
function tache(x,y,R,graine){const al=hasard(graine),n=22,t=al()*6,a=[];for(let i=0;i<n;i++){const g=i/n*6.2832,r=R*(1+.055*Math.sin(g*2+t)+.045*Math.sin(g*3+t*2)+(al()-.5)*.07);a.push((x+Math.cos(g)*r).toFixed(1)+' '+(y+Math.sin(g)*r).toFixed(1))}return'M'+a.join('L')+'Z'}
// petite touche droite (chemin SVG) : bataille, pointillés
function touche(x0,y0,x1,y1,w,graine){const al=hasard(graine),l=Math.hypot(x1-x0,y1-y0),dx=(x1-x0)/l,dy=(y1-y0)/l,n=Math.max(4,Math.round(l/3)),h=[],b=[];for(let i=0;i<=n;i++){const k=i/n,e=w*.5*(.55+.6*Math.sin(Math.PI*Math.min(1,.18+k*.75)))*(.85+.3*al()),x=x0+dx*l*k,y=y0+dy*l*k;h.push((x-dy*e).toFixed(1)+' '+(y+dx*e).toFixed(1));b.push((x+dy*e).toFixed(1)+' '+(y-dx*e).toFixed(1))}return'M'+h.concat(b.reverse()).join('L')+'Z'}
F.Pinceau={trait:trait,tache:tache,touche:touche};
})(window.FOF=window.FOF||{});
