(function(){
var d=document,root=d.documentElement;
var fine=matchMedia('(hover: hover) and (pointer: fine)').matches,still=matchMedia('(prefers-reduced-motion: reduce)').matches;
window.FX={fine:fine,still:still};
window.tilt=function(scope){(scope||d).querySelectorAll('.tilt').forEach(function(c){if(c.dataset.t)return;c.dataset.t='1';var l=d.createElement('span');l.className='light';l.setAttribute('aria-hidden','true');c.appendChild(l);
 c.addEventListener('pointermove',function(e){var r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;c.style.setProperty('--mx',Math.round(e.clientX-r.left)+'px');c.style.setProperty('--my',Math.round(e.clientY-r.top)+'px');if(fine&&!still){c.style.setProperty('--rx',((.5-y)*6).toFixed(2)+'deg');c.style.setProperty('--ry',((x-.5)*8).toFixed(2)+'deg')}});
 c.addEventListener('pointerleave',function(){c.style.setProperty('--rx','0deg');c.style.setProperty('--ry','0deg')})})};
tilt();
if(fine&&!still){d.querySelectorAll('.magnetic').forEach(function(el){el.addEventListener('pointermove',function(e){var r=el.getBoundingClientRect();el.style.translate=Math.round((e.clientX-(r.left+r.width/2))*.25)+'px '+Math.round((e.clientY-(r.top+r.height/2))*.35)+'px'});el.addEventListener('pointerleave',function(){el.style.translate='0px 0px'})});
 var par=d.querySelectorAll('[data-depth]');if(par.length){var fr=0;addEventListener('pointermove',function(e){if(fr)return;fr=requestAnimationFrame(function(){fr=0;var px=e.clientX/innerWidth-.5,py=e.clientY/innerHeight-.5;par.forEach(function(el){var k=+el.dataset.depth;el.style.setProperty('--px',Math.round(px*k)+'px');el.style.setProperty('--py',Math.round(py*k*.75)+'px')})})})}}
var tb=d.querySelector('[data-theme-toggle]');if(tb){var key=root.dataset.key;var sync=function(){tb.setAttribute('aria-label',root.dataset.theme==='dark'?'Açık temaya geç':'Koyu temaya geç')};sync();tb.addEventListener('click',function(){var n=root.dataset.theme==='dark'?'light':'dark';root.dataset.theme=n;sync();try{localStorage.setItem(key,n)}catch(e){}})}
var io='IntersectionObserver' in window?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.1}):null;
d.querySelectorAll('.reveal').forEach(function(el,i){el.style.transitionDelay=(i%3)*90+'ms';io?io.observe(el):el.classList.add('in')});
d.querySelectorAll('img').forEach(function(i){i.addEventListener('error',function(){i.style.visibility='hidden'})});
d.querySelectorAll('[data-year]').forEach(function(e){e.textContent=new Date().getFullYear()});
})();
