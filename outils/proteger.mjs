// Fabrique la version publique du site : node proteger.mjs <dossier source> <dossier de sortie>
// La source n'est jamais modifiée. À relancer à chaque nouvelle version.
import fs from 'fs';import path from 'path';import crypto from 'crypto';import {minify} from 'terser';import ob from 'javascript-obfuscator';import {transform} from 'lightningcss';
const [,,SRC,OUT]=process.argv;if(!SRC||!OUT||path.resolve(SRC)===path.resolve(OUT)||fs.existsSync(OUT))throw Error('usage : node proteger.mjs <source> <sortie qui n’existe pas encore>');
const J=path.join,lire=f=>fs.readFileSync(f,'utf8'),H=s=>crypto.createHash('sha256').update(s),court=s=>H(s).digest('hex').slice(0,10);
// les fichiers .md cités par une page (crédits, sources des images) restent publics : les licences l'exigent
const CITES=new Set();(function va(d){for(const e of fs.readdirSync(J(SRC,d),{withFileTypes:true})){const r=path.posix.join(d,e.name);if(e.name[0]==='.')continue;if(e.isDirectory())va(r);else if(/\.html$/.test(r))for(const m of lire(J(SRC,r)).matchAll(/href="(?!https?:)([^"#?]+\.md)"/g))CITES.add(m[1][0]==='/'?m[1].slice(1):path.posix.join(path.posix.dirname(r),m[1]))}})('');
const PRIVE=/(^|\/)(\.git|\.github|node_modules|outils|_docs|functions)(\/|$)|\.(md|map|sql|ps1|py)$|(^|\/)(bugs\.html|package(-lock)?\.json|\.gitignore)$/i;
const TIERS=/(^|\/)lib\//;                       // three.js (MIT) : copié tel quel, avec sa licence
const HOTES='nubegames.fr www.nubegames.fr localhost 127.0.0.1 '+(process.env.HOTES_EN_PLUS||'');
const GARDE=`(function(){var h=location.hostname;if(${JSON.stringify(HOTES.trim().split(/\s+/))}.indexOf(h)<0){location.replace('https://nubegames.fr'+location.pathname);return}
['contextmenu','dragstart'].forEach(function(t){document.addEventListener(t,function(e){var c=e.target;if(c&&c.closest&&c.closest('img,picture,canvas,video'))e.preventDefault()})})})();\n`;
const files=[];(function va(d){for(const e of fs.readdirSync(J(SRC,d),{withFileTypes:true})){const r=path.posix.join(d,e.name);if(PRIVE.test(r)&&!CITES.has(r))continue;e.isDirectory()?va(r):files.push(r)}})('');
const T={compress:{passes:2,drop_debugger:true,pure_funcs:['console.log','console.debug']},format:{comments:false}};
// préfixe propre à chaque fichier : deux scripts d'une même page ne doivent pas partager le même décodeur
async function classique(code){const m=(await minify(code,{...T,mangle:true})).code;
 return ob.obfuscate(m,{target:'browser-no-eval',compact:true,seed:parseInt(court(m).slice(0,7),16),identifierNamesGenerator:'mangled',identifiersPrefix:'n'+court(m).slice(0,5),renameGlobals:false,renameProperties:false,stringArray:true,stringArrayThreshold:.6,stringArrayEncoding:['base64'],stringArrayWrappersCount:1,splitStrings:false,controlFlowFlattening:false,deadCodeInjection:false,selfDefending:false,transformObjectKeys:false,numbersToExpressions:false,simplify:true}).getObfuscatedCode()}
const html=files.filter(f=>f.endsWith('.html')),pages={},pages0={},bundles={},servis=new Set();
const vrai=(page,src)=>{const u=src.split('?')[0],b=(pages0[page].match(/<base href="([^"]+)"/)||[])[1];if(b)page=path.posix.join(b[0]==='/'?b.slice(1):path.posix.join(path.posix.dirname(page),b),'x');return u[0]==='/'?u.slice(1):path.posix.join(path.posix.dirname(page),u)};
for(const f of html){pages0[f]=lire(J(SRC,f));let s=pages0[f].replace(/<!--(?!\[if)[\s\S]*?-->\n?/g,'');
 // les scripts voisins d'une page sont réunis en un seul fichier
 s=s.replace(/(?:<script src="(?!https?:)[^"]+"( defer)?><\/script>\s*)+/g,bloc=>{const l=[...bloc.matchAll(/src="([^"]+)"( defer)?/g)].map(m=>[vrai(f,m[1]),!!m[2]]);if(l.some(x=>!fs.existsSync(J(SRC,x[0]))))throw Error('script absent dans '+f+' : '+l.filter(x=>!fs.existsSync(J(SRC,x[0]))).map(x=>x[0]));
  const k=l.map(x=>x[0]).join('|');if(!bundles[k])bundles[k]={l:l.map(x=>x[0]),dir:path.posix.dirname(l[0][0]),cle:'@@'+court(k)+'@@'};return `<script src="${bundles[k].cle}"${l[0][1]?' defer':''}></script>\n`});pages[f]=s}
for(const b of Object.values(bundles)){const code=GARDE+b.l.map(x=>{servis.add(x);return lire(J(SRC,x))}).join('\n;\n');b.code=await classique(code);b.nom=b.dir+'/'+court(b.code)+'.js'}
// scripts chargés un par un (balise avec d'autres attributs) : gardés sous leur nom ; scripts que rien n'appelle : non publiés
const seuls=new Set(),inutiles=[];for(const [f,s] of Object.entries(pages))for(const m of s.matchAll(/<script[^>]*src="(?!https?:|@@)([^"]+)"/g))seuls.add(vrai(f,m[1]));
const textes=files.filter(f=>/\.(js|html)$/.test(f)).map(f=>[f,lire(J(SRC,f))]);
const ecrit=(f,c)=>{fs.mkdirSync(path.dirname(J(OUT,f)),{recursive:true});fs.writeFileSync(J(OUT,f),c)};
const inline=new Set();
for(const [f,s0] of Object.entries(pages)){let s=s0;for(const b of Object.values(bundles))s=s.split(b.cle).join('/'+b.nom);
 // Cloudflare sert les pages sans .html : on aligne les liens internes, canonical, hreflang et og:url
 s=s.replace(/((?:href|content)=")((?:https:\/\/nubegames\.fr)?\/[^"?#:]*?)\.html((?:#[^"]*)?")/g,'$1$2$3');
 // empreintes des scripts inline (apres toute transformation) pour _headers, + garde-fou : une page dont le meta CSP cite l'empreinte de son propre script ne doit jamais etre cassee par la construction
 const dedans=new Set();for(const m of s.matchAll(/<script(?![^>]*(?:src=|ld\+json))[^>]*>([\s\S]*?)<\/script>/g)){const h=`'sha256-${H(m[1]).digest('base64')}'`;inline.add(h);dedans.add(h)}
 const meta=(s.match(/http-equiv="Content-Security-Policy"[^>]*content="([^"]*)"/i)||[])[1];
 if(meta)for(const h of meta.match(/'sha256-[^']*'/g)||[])if(!dedans.has(h))throw Error('Construction interrompue : '+f+' contient dans son meta CSP l\'empreinte '+h+' qui ne correspond plus a aucun script inline apres transformation. Ce fichier ne doit pas etre modifie par la construction.');
 ecrit(f,s)}
for(const b of Object.values(bundles))ecrit(b.nom,b.code);
for(const f of files){if(f.endsWith('.html'))continue;const a=J(SRC,f);
 if(f.endsWith('.js')&&!TIERS.test(f)){if(!seuls.has(f)){if(servis.has(f))continue;const n=path.basename(f);if(!textes.some(([g,t])=>g!==f&&t.includes(n))){inutiles.push(f);continue}}const c=lire(a),mod=/(^|\n|;)\s*(import|export)[\s{*'"]/.test(c);ecrit(f,mod?(await minify(c,{...T,module:true,mangle:{toplevel:true}})).code:await classique(c))}
 else if(f.endsWith('.css'))ecrit(f,transform({filename:f,code:fs.readFileSync(a),minify:true}).code);
 else if(f==='sitemap.xml')ecrit(f,lire(a).replace(/(<loc>https:\/\/nubegames\.fr\/[^<]*?)\.html<\/loc>/g,'$1</loc>'));
 else{fs.mkdirSync(path.dirname(J(OUT,f)),{recursive:true});fs.copyFileSync(a,J(OUT,f))}}
// en-têtes de sécurité (lus par Cloudflare Pages, sans effet sur GitHub Pages)
const csp=`default-src 'self'; script-src 'self' ${[...inline].join(' ')}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self'; connect-src 'self' https://wucrnsmogswphekitodw.supabase.co; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`;
if(csp.length>1950)throw Error('CSP trop longue : '+csp.length);
ecrit('_headers',`/*\n  Content-Security-Policy: ${csp}\n  Strict-Transport-Security: max-age=31536000\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  Cross-Origin-Resource-Policy: same-origin\n  ! Access-Control-Allow-Origin\n`);
console.log('pages',html.length,'| paquets',Object.keys(bundles).length,'| scripts réunis',servis.size,'| non publiés car inutilisés :',inutiles.join(' ')||'aucun','| CSP',csp.length,'car.');
