const portal = document.querySelector('#portal');
const glyphs = [...portal.querySelectorAll('[data-gp-letter]')];
function focusGlyph(link) {
  glyphs.forEach(item => item.classList.toggle('selected', item===link));
  portal.dataset.gpFocus = link.textContent;
  portal.dataset.gpFocusIndex = link.dataset.gpLetter;
  portal.querySelector('[data-gp-enter]').textContent = link.textContent+' · '+link.dataset.project;
}
for (const link of glyphs) {
  link.addEventListener('focus',()=>focusGlyph(link));
  link.addEventListener('pointerenter',()=>focusGlyph(link));
  link.addEventListener('click',event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    if(document.querySelector('.portal-curtain'))return;
    focusGlyph(link);
    const target=document.querySelector(link.hash);
    function enter(){
      location.hash=link.hash;
      target.scrollIntoView();
      target.tabIndex=-1;
      target.focus({preventScroll:true});
      target.classList.remove('project-arrival');
      requestAnimationFrame(()=>target.classList.add('project-arrival'));
    }
    if(document.documentElement.dataset.mode==='executive'||matchMedia('(prefers-reduced-motion: reduce)').matches){enter();return;}
    // Fit the selected letter to its on-screen position, then enlarge the transparent cutout.
    const box=link.getBoundingClientRect();
    const w=innerWidth,h=innerHeight,x=box.left+box.width/2,y=box.top+box.height/2;
    const ns='http://www.w3.org/2000/svg';
    const veil=document.createElementNS(ns,'svg');
    veil.setAttribute('class','portal-curtain');veil.setAttribute('aria-hidden','true');
    veil.setAttribute('viewBox',`0 0 ${w} ${h}`);
    veil.innerHTML=`<defs><mask id="letter-hole"><rect width="100%" height="100%" fill="white"/><text data-gp-glyph x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" fill="black" style="font:${getComputedStyle(link).fontSize} "Space Grotesk"">${link.textContent}</text></mask></defs><rect width="100%" height="100%" fill="#0f3d3e" mask="url(#letter-hole)"/>`;
    document.body.append(veil);
    veil.style.transformOrigin=x+'px '+y+'px';
    enter();
    const animation=veil.animate([{transform:'scale(1)',opacity:1},{transform:'scale(18)',opacity:0}],{duration:720,easing:'cubic-bezier(.6,0,.38,1)',fill:'forwards'});
    animation.onfinish=()=>veil.remove();animation.oncancel=()=>veil.remove();
  });
}
focusGlyph(glyphs[0]);
