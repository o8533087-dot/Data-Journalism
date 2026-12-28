(()=>{

const opening=document.querySelector('.opening'),stage=document.querySelector('.stage'),journey=document.querySelector('.journey'),trail=document.querySelector('.trail');const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};let queued=false;
function render(){queued=false;const range=Math.max(1,opening.offsetHeight-innerHeight),p=clamp(-opening.getBoundingClientRect().top/range),facade=stage.querySelector('.facade'),push=smooth((p-.37)/.63),maxZoom=Math.max(14,innerHeight/(facade.offsetWidth*(941/1671)*.18)*1.15,innerWidth/(facade.offsetWidth*.096)*1.15);stage.style.setProperty('--title-opacity',1-smooth(p/.31));stage.style.setProperty('--building-opacity',.22+.78*smooth((p-.08)/.34));stage.style.setProperty('--door-offset',`${9*(1-smooth((p-.37)/.32))}svh`);stage.style.setProperty('--zoom',1+(maxZoom-1)*push);stage.style.setProperty('--hall-opacity',smooth((p-.64)/.28));const rect=journey.getBoundingClientRect(),j=clamp(-rect.top/(journey.offsetHeight-innerHeight));const hall=document.querySelector('.journey-bg .hall-inner'),exitSpace=document.querySelector('.exit-space'),exit=clamp((innerHeight-exitSpace.getBoundingClientRect().top)/Math.max(1,exitSpace.offsetHeight));hall.style.transformOrigin='50% 54.8%';hall.style.setProperty('--hall-scale',1+j*.65+2.5*smooth(exit));document.querySelector('.journey-bg').style.setProperty('--exit-opacity',smooth((exit-.44)/.28));for(let k=0;k<3;k++){const phase=(j*2.8+k/3)%1,suffix=k?'-'+k:'';hall.style.setProperty('--frame-scale'+suffix,1+phase*phase*4.5);hall.style.setProperty('--frame-opacity'+suffix,.34*Math.sin(Math.PI*phase))}}
function updateScenes(){document.querySelectorAll('.has-art').forEach(section=>{const rect=section.getBoundingClientRect(),h=innerHeight,enter=clamp((h-rect.top)/(h*.8)),leave=clamp((rect.bottom)/(h*.7)),visibility=smooth(enter)*smooth(leave);section.querySelectorAll('.scene-art').forEach(img=>{img.style.setProperty('--art-opacity',visibility);img.style.setProperty('--art-y',`${(1-smooth(enter))*65}px`)});});}
addEventListener('scroll',()=>requestAnimationFrame(updateScenes),{passive:true});addEventListener('resize',updateScenes);updateScenes();
addEventListener('pageshow',render);
addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(render)}},{passive:true});addEventListener('resize',render);render();
if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>entries.forEach(e=>e.target.classList.toggle('active',e.isIntersecting)),{rootMargin:'-27% 0px -27% 0px',threshold:0});document.documentElement.classList.add('js-ready');document.querySelectorAll('.passage').forEach(p=>observer.observe(p));}
const files=['01_咖啡研磨机.webp','02_筷子.webp','03_巧克力.webp','04_灶台.webp','05_票证.webp','06_漆器.webp','07_锁具.webp','08_留声机.webp','09_3D打印机.webp','10_电线线轴.webp'];
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const glow=document.createElement('div');glow.className='cursor-glow';trail.appendChild(glow);
let index=0,lastPoint=null,glowX=0,glowY=0,targetX=0,targetY=0,glowFrame=0,glowStarted=false;
// Preload the cut-outs so their first appearance can fade in without waiting for decoding.
if(matchMedia('(hover: hover) and (pointer: fine)').matches&&!reduce.matches){files.forEach((file,i)=>{const load=()=>{const image=new Image();image.src='assets/intro/'+file;image.decode?.().catch(()=>{});};setTimeout(load,i*180);});}
function moveGlow(){glowX+=(targetX-glowX)*.2;glowY+=(targetY-glowY)*.2;glow.style.transform=`translate3d(${glowX}px,${glowY}px,0)`;if(Math.abs(targetX-glowX)+Math.abs(targetY-glowY)>.15)glowFrame=requestAnimationFrame(moveGlow);else glowFrame=0;}
let lastRelicStart=0;
function placeRelic(x,y){
 const img=document.createElement('img');img.className='relic';img.alt='';img.decoding='async';img.src='assets/intro/'+files[index++%files.length];
 const now=performance.now(),start=Math.max(now,Math.min(lastRelicStart+18,now+90));lastRelicStart=start;
 const angle=(Math.random()-.5)*9,driftX=(Math.random()-.5)*22,driftY=-14-Math.random()*16;
 trail.appendChild(img);const size=img.getBoundingClientRect().width;const ox=x-size/2,oy=y-size/2;
 const animation=img.animate([
  {opacity:0,filter:'blur(9px) saturate(.7)',easing:'ease-out',transform:`translate3d(${ox}px,${oy+7}px,0) rotate(${angle}deg) scale(.83)`},
  {opacity:.58,filter:'blur(1px) saturate(.75)',offset:.12,easing:'linear'},
  {opacity:.61,filter:'blur(0px) saturate(.75)',offset:.5,easing:'ease-in'},
  {opacity:0,filter:'blur(4px) saturate(.7)',transform:`translate3d(${ox+driftX}px,${oy+driftY}px,0) rotate(${angle+2}deg) scale(1.08)`}
 ],{duration:2300,delay:start-now,easing:'linear',fill:'both'});
 animation.onfinish=()=>img.remove();const relics=trail.querySelectorAll('.relic');if(relics.length>16)relics[0].remove();
}
stage.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch'||reduce.matches||Number(stage.style.getPropertyValue('--title-opacity'))<.3)return;
 targetX=e.clientX;targetY=e.clientY;if(!glowStarted){glowX=targetX;glowY=targetY;glowStarted=true;}glow.classList.add('is-visible');if(!glowFrame)glowFrame=requestAnimationFrame(moveGlow);
 if(!lastPoint){lastPoint={x:targetX,y:targetY};placeRelic(targetX,targetY);return;}
 let dx=targetX-lastPoint.x,dy=targetY-lastPoint.y,distance=Math.hypot(dx,dy),spacing=70,count=0;
 while(distance>=spacing&&count<6){const ratio=spacing/distance;lastPoint={x:lastPoint.x+dx*ratio,y:lastPoint.y+dy*ratio};placeRelic(lastPoint.x,lastPoint.y);dx=targetX-lastPoint.x;dy=targetY-lastPoint.y;distance=Math.hypot(dx,dy);count++;}
 if(count===6&&distance>=spacing)lastPoint={x:targetX,y:targetY};
},{passive:true});
stage.addEventListener('pointerleave',()=>{glow.classList.remove('is-visible');lastPoint=null;glowStarted=false;});

})();
