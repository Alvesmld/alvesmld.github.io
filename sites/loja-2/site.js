(()=>{
const D=JSON.parse(document.getElementById('dados').textContent),$=i=>document.getElementById(i),real=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const el=(t,p={},...f)=>{const e=Object.assign(document.createElement(t),p);e.append(...f);return e};
const hm=m=>{m%=1440;const h=Math.floor(m/60),n=m%60;return h+'h'+(n?String(n).padStart(2,'0'):'')};
const enviar=t=>{if(D.zap)location.href='https://wa.me/'+D.zap+'?text='+encodeURIComponent(t);else if(D.tel)location.href='tel:'+D.tel};
// menu do celular
const nav=document.querySelector('.topo nav'),mb=$('menu');mb.addEventListener('click',()=>{const o=nav.classList.toggle('on');mb.setAttribute('aria-expanded',o)});
nav.addEventListener('click',()=>{nav.classList.remove('on');mb.setAttribute('aria-expanded',false)});
// aberto agora
const ab=$('aberto');if(ab&&D.horas){const n=new Date(),d=n.getDay(),m=n.getHours()*60+n.getMinutes(),hoje=D.horas[d]||[],ontem=D.horas[(d+6)%7]||[];
 const f=hoje.find(([a,b])=>m>=a&&m<b),v=ontem.find(([a,b])=>b>1440&&m<b-1440),prox=hoje.find(([a])=>a>m);
 if(f&&f[0]===0&&f[1]===1440)ab.textContent='Aberto 24 horas';else if(f||v)ab.textContent='Aberto agora, até '+hm((f||v)[1]);else if(prox)ab.textContent='Fechado agora, abre hoje às '+hm(prox[0]);
 else{ab.textContent='Fechado agora';for(let k=1;k<8;k++){const h=D.horas[(d+k)%7]||[];if(h.length){ab.textContent='Fechado agora, abre '+(k===1?'amanhã':['domingo','segunda','terça','quarta','quinta','sexta','sábado'][(d+k)%7])+' às '+hm(h[0][0]);break}}}
 ab.classList.toggle('sim',!!(f||v));ab.hidden=false}
// desenho acompanha o ponteiro
const arte=$('arte');if(arte&&!matchMedia('(prefers-reduced-motion:reduce)').matches)addEventListener('pointermove',e=>{if(e.pointerType==='mouse')arte.style.transform=`translate(${(e.clientX/innerWidth-.5)*-22}px,${(e.clientY/innerHeight-.5)*-14}px)`},{passive:true});
const itens=D.grupos.flatMap(g=>g.itens);
// ---------- carrinho
if(D.modo==='pedido'){
 const chave='pedido:'+D.nome;let cart={};try{cart=JSON.parse(localStorage.getItem(chave))||{}}catch(e){}
 const zap=$('zap'),barra=$('barra'),dlg=$('dlg');
 const lista=()=>itens.map((x,i)=>({...x,i,q:cart[i]||0})).filter(x=>x.q>0);
 const total=l=>l.reduce((s,x)=>s+(x.preco||0)*x.q,0),semPreco=l=>l.some(x=>x.preco==null);
 function pintar(){for(const c of document.querySelectorAll('.qt')){const q=cart[c.dataset.i]||0;c.querySelector('output').textContent=q;c.querySelector('output').hidden=c.querySelector('.menos').hidden=!q}
  const l=lista(),n=l.reduce((s,x)=>s+x.q,0);barra.hidden=!n;if(zap)zap.hidden=!!n;$('bn').textContent='Ver pedido ('+n+')';$('bt').textContent=total(l)?(semPreco(l)?'a partir de ':'')+real(total(l)):'';
  const u=$('lp');u.replaceChildren(...l.map(x=>el('li',{},el('span',{textContent:x.q+'x '+x.nome}),el('span',{textContent:x.preco==null?'a confirmar':real(x.preco*x.q)}))));
  if(total(l))u.append(el('li',{},el('b',{textContent:semPreco(l)?'Total dos itens com preço':'Total'}),el('b',{textContent:real(total(l))})));
  if(!n&&dlg.open)dlg.close();try{localStorage.setItem(chave,JSON.stringify(cart))}catch(e){}}
 document.addEventListener('click',e=>{const b=e.target.closest('.qt button');if(!b)return;const i=b.parentElement.dataset.i;cart[i]=Math.max(0,Math.min(99,(cart[i]||0)+(b.classList.contains('menos')?-1:1)));if(!cart[i])delete cart[i];pintar()});
 $('verp').addEventListener('click',()=>dlg.showModal());$('fecha').addEventListener('click',()=>dlg.close());
 $('como').addEventListener('change',()=>{const en=$('como').value==='entrega';$('cend').hidden=!en;$('end').required=en});
 $('fp').addEventListener('submit',e=>{e.preventDefault();const l=lista();if(!l.length)return;
  let t='*Pedido pelo site d'+D.art+' '+D.nome+'*\n\n'+l.map(x=>x.q+'x '+x.nome+(x.preco==null?'':' ('+real(x.preco*x.q)+')')).join('\n');
  if(total(l))t+='\n\n'+(semPreco(l)?'Subtotal: ':'Total: ')+real(total(l));
  t+='\n\nNome: '+$('nm').value.trim()+'\n'+($('como').value==='entrega'?'Entrega em: '+$('end').value.trim():'Vou retirar no local')+'\nPagamento: '+$('pg').value;if($('ob').value.trim())t+='\nObservação: '+$('ob').value.trim();enviar(t)});
 pintar();
}else{ // ---------- agenda
 let sel={s:null,d:null,h:null};const bs=$('ops'),bd=$('opd'),bh=$('oph'),res=$('res'),bt=$('marcar');
 const nd=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'],aperta=(box,b)=>box.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));
 const dd=d=>String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0');
 function resumo(){bt.disabled=!(sel.s&&sel.d&&sel.h!=null);res.textContent=[sel.s,sel.d&&nd[sel.d.getDay()]+' '+dd(sel.d),sel.h!=null&&'às '+hm(sel.h)].filter(Boolean).join(', ')}
 itens.forEach(x=>{const b=el('button',{type:'button',textContent:x.nome});b.setAttribute('aria-pressed',false);if(x.preco!=null)b.append(el('small',{textContent:real(x.preco)}));b.onclick=()=>{sel.s=x.nome;aperta(bs,b);resumo()};bs.append(b)});
 const horas=d=>D.horas?(D.horas[d.getDay()]||[]):(d.getDay()===0?[]:[[540,1080]]);
 const livres=d=>{const n=new Date(),hoje=n.toDateString()===d.toDateString(),m=n.getHours()*60+n.getMinutes(),r=[];for(const [a,b] of horas(d))for(let t=a;t<=b-30;t+=30)if(!hoje||t>=m+30)r.push(t);return r};
 function horarios(){bh.replaceChildren();for(const t of livres(sel.d)){const x=el('button',{type:'button',textContent:hm(t)});x.setAttribute('aria-pressed',false);x.onclick=()=>{sel.h=t;aperta(bh,x);resumo()};bh.append(x)}}
 let prim=null;for(let k=0,c=0;c<12&&k<30;k++){const d=new Date();d.setDate(d.getDate()+k);if(!livres(d).length)continue;c++;const b=el('button',{type:'button'},k===0?'Hoje':k===1?'Amanhã':nd[d.getDay()],el('small',{textContent:dd(d)}));b.setAttribute('aria-pressed',false);b.onclick=()=>{sel.d=d;sel.h=null;aperta(bd,b);horarios();resumo()};bd.append(b);prim=prim||b}
 if(prim)prim.click();
 document.addEventListener('click',e=>{const b=e.target.closest('.esc');if(!b)return;const alvo=[...bs.children][+b.dataset.i];alvo.click();$('agendar').scrollIntoView()});
 $('fa').addEventListener('submit',e=>{e.preventDefault();if(bt.disabled)return;enviar('Oi! Quero marcar n'+D.art+' '+D.nome+':\n\n'+sel.s+'\n'+nd[sel.d.getDay()]+' '+dd(sel.d)+' às '+hm(sel.h)+'\nNome: '+$('nm').value.trim()+'\n\nEsse horário está livre?')});
}})();