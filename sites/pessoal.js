(()=>{ // troca o nome do modelo pelo do cliente: ?n=Nome&z=5517999990000&c=Cidade
const M=JSON.parse(document.getElementById('modelo').textContent),P=new URLSearchParams(location.search);
const limpa=v=>(v||'').replace(/[^\p{L}\p{N} &'.\-]/gu,'').replace(/\s+/g,' ').trim().slice(0,40),n=limpa(P.get('n')),c=limpa(P.get('c')),z=/^55\d{10,11}$/.test(P.get('z')||'')?P.get('z'):'';
if(!n)return;
const w=n.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[],art=w[0]==='auto'&&['center','posto','shopping'].includes(w[1])?'o':M.masc.includes(w[0])?'o':M.fem.includes(w[0])?'a':M.art;
const esc=M.nome.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),rx=new RegExp('(^|[^\\p{L}])((?:d|n|pel|D|N)?)([aoAO]) '+esc,'gu'),so=new RegExp(esc,'g');
const troca=t=>t.replace(rx,(m,a,p,g)=>a+p+(g===g.toUpperCase()?art.toUpperCase():art)+' '+n).replace(so,n).replaceAll('Sua cidade',c||'Sua cidade');
const it=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);for(let e;e=it.nextNode();)if(e.parentElement.tagName!=='SCRIPT'&&(e.data.includes(M.nome)||e.data.includes('Sua cidade')))e.data=troca(e.data);
document.title=troca(document.title);
const mapa='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent((n+' '+c).trim());
for(const a of document.querySelectorAll('a[href]')){if(a.href.includes('google.com/maps'))a.href=mapa;else if(z&&a.href.startsWith('https://wa.me/')&&!a.closest('.faixa'))a.href='https://wa.me/'+z+'?text='+encodeURIComponent('Oi! Vim pelo site d'+art+' '+n+'.');
 else if(a.href.startsWith('tel:')){if(z){const d=z.slice(2);a.href='tel:'+d;a.textContent='('+d.slice(0,2)+') '+d.slice(2,-4)+'-'+d.slice(-4)}else a.parentElement.remove()}}
for(const a of document.querySelectorAll('a[href^="privacidade.html"],a[href^="index.html"],a[href="./"]'))a.href=a.getAttribute('href').split(/[?#]/)[0]+location.search;
const s=document.getElementById('dados');if(s){const D=JSON.parse(s.textContent);D.nome=n;D.art=art;if(z){D.zap=z;D.tel=z.slice(2)}s.textContent=JSON.stringify(D)}
const f=document.querySelector('.faixa');if(f)f.textContent='Proposta de site feita por '+M.eu+' para '+art+' '+n+'. Itens, preços e horários são exemplos. Ainda não é o site oficial.';
const maior=Math.max(...n.split(' ').map(x=>x.length),5),ap=n.length<=26?1:.74,pc=Math.min(9*ap,(M.largo?84:47)/(maior*M.lw)),R=document.documentElement.style;
R.setProperty('--tam','clamp(34px,'+pc.toFixed(1)+'vw,'+Math.floor(pc*15)+'px)');R.setProperty('--tamcel',Math.min(16.5*ap,87/(maior*M.lw)).toFixed(1)+'vw');
})();