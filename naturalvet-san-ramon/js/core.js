/* Kodeva v3 · núcleo de interacción. Sin dependencias externas salvo GSAP, ScrollTrigger y Lenis (incluidos). */
(()=>{
const d=document,root=d.documentElement;
root.classList.add('js');
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE=matchMedia('(hover:hover) and (pointer:fine)').matches;
const $=(s,c=d)=>c.querySelector(s),$$=(s,c=d)=>[...c.querySelectorAll(s)];
const G=window.gsap,ST=window.ScrollTrigger;
if(G&&ST)G.registerPlugin(ST);
setTimeout(()=>root.classList.add('safe'),7000); // red de seguridad: nunca dejar contenido oculto

/* Scroll suave */
let lenis=null;
if(!RM&&window.Lenis){
  lenis=new Lenis({duration:1.15,easing:t=>Math.min(1,1.001-Math.pow(2,-10*t)),smoothWheel:true});
  if(G&&ST){lenis.on('scroll',ST.update);G.ticker.add(t=>lenis.raf(t*1000));G.ticker.lagSmoothing(0)}
  else{const raf=t=>{lenis.raf(t);requestAnimationFrame(raf)};requestAnimationFrame(raf)}
}
const scrollTo=(t,off=-70)=>lenis?lenis.scrollTo(t,{offset:off}):t.scrollIntoView({behavior:RM?'auto':'smooth'});

/* Menú móvil */
const mnav=$('.mnav'),burger=$('.burger');
const closeMenu=()=>{if(!mnav)return;mnav.classList.remove('open');d.body.classList.remove('menu-open');burger&&burger.setAttribute('aria-expanded','false');lenis&&lenis.start()};
if(burger&&mnav)burger.addEventListener('click',()=>{const o=mnav.classList.toggle('open');d.body.classList.toggle('menu-open',o);burger.setAttribute('aria-expanded',o);o?lenis&&lenis.stop():lenis&&lenis.start()});
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
  const id=a.getAttribute('href');if(id.length<2)return;const t=$(id);if(!t)return;
  e.preventDefault();closeMenu();setTimeout(()=>scrollTo(t),mnav&&mnav.classList.contains('open')?10:0);
}));

/* Cabecera + progreso + dock */
const hdr=$('.hdr'),prog=$('.prog'),dock=$('.dock'),hero=$('[data-hero]');
let lastY=0;
const onScroll=()=>{
  const y=window.scrollY||root.scrollTop,h=root.scrollHeight-innerHeight;
  if(hdr){hdr.classList.toggle('solid',y>40);hdr.classList.toggle('hide',y>lastY&&y>420&&!d.body.classList.contains('menu-open'));}
  lastY=y;
  if(prog)prog.style.transform='scaleX('+(h>0?y/h:0)+')';
  if(dock)dock.classList.toggle('on',y>(hero?hero.offsetHeight*.6:500));
};
addEventListener('scroll',onScroll,{passive:true});onScroll();

/* Dividir titulares en palabras */
function split(el){
  el.setAttribute('aria-label',el.textContent.replace(/\s+/g,' ').trim());
  const walk=n=>[...n.childNodes].forEach(c=>{
    if(c.nodeType===3){
      const f=d.createDocumentFragment();
      let txt=c.textContent;
      const pv=c.previousSibling;
      if(pv&&pv.nodeType===1&&/^[^\s]/.test(txt)){ // puntuación pegada a una palabra anterior: no separarla en otra caja
        const m=txt.match(/^[^\s]+/)[0],last=[...pv.querySelectorAll('.wi')].pop();
        if(last){last.appendChild(d.createTextNode(m));txt=txt.slice(m.length)}
      }
      txt.split(/(\s+)/).forEach(tok=>{
        if(!tok)return;
        if(/^\s+$/.test(tok)){f.appendChild(d.createTextNode(' '));return}
        const w=d.createElement('span');w.className='w';w.setAttribute('aria-hidden','true');
        const i=d.createElement('span');i.className='wi';i.textContent=tok;w.appendChild(i);f.appendChild(w);
      });
      n.replaceChild(f,c);
    }else if(c.nodeType===1&&c.tagName!=='BR')walk(c);
  });
  walk(el);return $$('.wi',el);
}
const splits=$$('[data-split]').map(el=>({el,w:split(el)}));
if(G&&!RM)splits.forEach(s=>G.set(s.w,{yPercent:118}));

/* Estado abierto / cerrado (hora de Costa Rica, UTC-6 sin horario de verano) */
function crNow(){const t=new Date(Date.now()-6*3600*1000);return{day:t.getUTCDay(),min:t.getUTCHours()*60+t.getUTCMinutes()}}
const fmt=m=>{let h=Math.floor(m/60),mi=m%60;const ap=h>=12?'p. m.':'a. m.';h=h%12||12;return h+':'+String(mi).padStart(2,'0')+' '+ap};
const DN=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
function hoursStatus(){
  const H=window.__HRS;if(!H)return;
  const {day,min}=crNow();let txt='',open=false;
  const today=H[day]||[];
  for(const [a,b] of today){if(min>=a&&min<b){open=true;txt='Abierto ahora · cierra a las '+fmt(b);break}}
  if(!open){
    const next=today.find(([a])=>min<a);
    if(next)txt='Cerrado · abre hoy a las '+fmt(next[0]);
    else{for(let k=1;k<=7;k++){const dd=(day+k)%7,r=H[dd];if(r&&r.length){txt='Cerrado · abre '+(k===1?'mañana':'el '+DN[dd])+' a las '+fmt(r[0][0]);break}}}
  }
  $$('.status').forEach(s=>{s.textContent=txt;s.classList.toggle('open',open);s.classList.toggle('closed',!open)});
  $$('.hrs li').forEach(li=>li.classList.toggle('today',(li.dataset.ds||'').split(',').includes(String(day))));
}
hoursStatus();setInterval(hoursStatus,60000);

/* Revelado simple con IntersectionObserver */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px',threshold:.08});
$$('[data-r]').forEach(el=>io.observe(el));

/* Marquesinas */
$$('.mq').forEach(m=>{const t=$('.mq-t',m);if(!t)return;const c=t.cloneNode(true);c.setAttribute('aria-hidden','true');m.appendChild(c);const sp=m.dataset.speed;if(sp)m.style.setProperty('--dur',sp+'s');if(m.dataset.rev)$$('.mq-t',m).forEach(x=>x.style.animationDirection='reverse')});

/* Reels y videos bajo demanda: no se carga nada de terceros hasta que la persona lo pide */
$$('[data-embed]').forEach(b=>b.addEventListener('click',()=>{
  const f=d.createElement('iframe');f.src=b.dataset.embed;f.title=b.dataset.title||'Video';f.allow='autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share';f.allowFullscreen=true;f.loading='lazy';
  const w=d.createElement('div');w.className=b.className+' on';w.appendChild(f);b.replaceWith(w);
}));

/* Hoja de contacto */
const sheet=$('.sheet');
if(sheet){
  const open=()=>{sheet.classList.add('open');lenis&&lenis.stop();const f=$('a',sheet);f&&setTimeout(()=>f.focus(),60)};
  const close=()=>{sheet.classList.remove('open');lenis&&lenis.start()};
  $$('[data-sheet]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();open()}));
  sheet.addEventListener('click',e=>{if(e.target===sheet||e.target.closest('.x'))close()});
  addEventListener('keydown',e=>{if(e.key==='Escape')close()});
}

/* Cursor personalizado */
if(FINE&&!RM&&G){
  const c=d.createElement('div');c.className='cur';c.setAttribute('aria-hidden','true');d.body.appendChild(c);
  const qx=G.quickTo(c,'x',{duration:.35,ease:'power3'}),qy=G.quickTo(c,'y',{duration:.35,ease:'power3'});
  addEventListener('mousemove',e=>{c.classList.add('on');qx(e.clientX);qy(e.clientY)},{passive:true});
  d.addEventListener('mouseleave',()=>c.classList.remove('on'));
  d.addEventListener('mouseover',e=>{const t=e.target.closest('[data-cursor]');if(t){c.dataset.t=t.dataset.cursor;c.classList.add('big')}else c.classList.remove('big')});
}

/* Botones magnéticos */
if(FINE&&!RM&&G)$$('[data-mag]').forEach(el=>{
  const qx=G.quickTo(el,'x',{duration:.5,ease:'power3'}),qy=G.quickTo(el,'y',{duration:.5,ease:'power3'});
  el.addEventListener('mousemove',e=>{const r=el.getBoundingClientRect();qx((e.clientX-r.left-r.width/2)*.28);qy((e.clientY-r.top-r.height/2)*.28)});
  el.addEventListener('mouseleave',()=>{qx(0);qy(0)});
});

/* Animaciones con GSAP */
function motion(){
  if(!G||!ST||RM)return;
  // titulares
  splits.forEach(({el,w})=>{
    const hero=el.closest('[data-hero]');
    G.fromTo(w,{yPercent:118},{yPercent:0,duration:1.25,ease:'expo.out',stagger:.05,delay:hero?.15:0,...(hero?{}:{scrollTrigger:{trigger:el,start:'top 88%',once:true}})});
  });
  // entradas de hero
  const ins=$$('[data-in]');
  if(ins.length)G.fromTo(ins,{opacity:0,y:34},{opacity:1,y:0,duration:1.2,ease:'expo.out',stagger:.09,delay:.35});
  // paralaje de imágenes
  $$('[data-par]').forEach(el=>{
    const img=$('img,.par',el)||el,k=parseFloat(el.dataset.par)||.12;
    G.fromTo(img,{yPercent:-k*50},{yPercent:k*50,ease:'none',scrollTrigger:{trigger:el,start:'top bottom',end:'bottom top',scrub:true}});
  });
  // velo que se abre en imágenes
  $$('[data-clip]').forEach(el=>{
    const r=parseFloat(getComputedStyle(el).borderTopLeftRadius)||0;
    G.fromTo(el,{clipPath:'inset(12% 9% 12% 9% round '+(r+14)+'px)'},{clipPath:'inset(0% 0% 0% 0% round '+r+'px)',duration:1.5,ease:'expo.out',scrollTrigger:{trigger:el,start:'top 88%',once:true}});
  });
  // elementos que derivan con el scroll
  $$('[data-drift]').forEach(el=>{const k=parseFloat(el.dataset.drift)||60;G.to(el,{y:-k,ease:'none',scrollTrigger:{trigger:el,start:'top bottom',end:'bottom top',scrub:.6}})});
  $$('[data-spin]').forEach(el=>G.to(el,{rotation:'+=200',ease:'none',scrollTrigger:{trigger:el,start:'top bottom',end:'bottom top',scrub:.8}}));
  // contadores
  $$('[data-count]').forEach(el=>{
    const to=parseFloat(el.dataset.count),dec=(el.dataset.count.split('.')[1]||'').length,o={v:0};
    ST.create({trigger:el,start:'top 90%',once:true,onEnter:()=>G.to(o,{v:to,duration:1.8,ease:'power3.out',onUpdate:()=>{el.textContent=o.v.toFixed(dec).replace('.',',')}})});
  });
  // horizontal fijado (solo escritorio)
  const mm=G.matchMedia();
  mm.add('(min-width: 900px)',()=>{
    $$('.hs').forEach(hs=>{
      const tr=$('.hs-track',hs),bar=$('.hs-bar i',hs);
      const dist=()=>Math.max(0,tr.scrollWidth-hs.clientWidth);
      G.to(tr,{x:()=>-dist(),ease:'none',scrollTrigger:{trigger:hs,start:'top top',end:()=>'+='+dist(),pin:true,scrub:.7,invalidateOnRefresh:true,anticipatePin:1,onUpdate:s=>{if(bar)bar.style.transform='scaleX('+s.progress+')'}}});
    });
  });
  addEventListener('load',()=>ST.refresh());
  d.fonts&&d.fonts.ready.then(()=>ST.refresh());
}

/* Pantalla de carga */
const pre=$('.pre');
const start=()=>motion();
if(!pre){start()}
else{
  const t0=performance.now();
  const ready=Promise.all([d.fonts?d.fonts.ready:0,new Promise(r=>d.readyState==='complete'?r():addEventListener('load',r))]);
  const cap=new Promise(r=>setTimeout(r,3800));
  Promise.race([ready,cap]).then(()=>{
    const wait=Math.max(0,900-(performance.now()-t0));
    setTimeout(()=>{
      if(G&&!RM)G.to(pre,{yPercent:-100,duration:1,ease:'expo.inOut',onStart:()=>setTimeout(start,380),onComplete:()=>pre.remove()});
      else{pre.remove();start()}
    },wait);
  });
}
})();
