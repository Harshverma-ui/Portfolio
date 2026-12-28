// The metallic orbit stays live above the shrinking or expanding dark page.
(() => {
  const root = document.documentElement;
  const storageKey = 'hv-portfolio-theme';
  const themeColor = document.querySelector('meta[name="theme-color"]');
  let light = false;
  try { light = localStorage.getItem(storageKey)==='light'; } catch {}
  function paint(){
    root.classList.toggle('light', light);
    themeColor.content = light ? '#f9f8f5' : '#0a0a0b';
  }
  paint();
  document.addEventListener('DOMContentLoaded', () => {
    const system = document.querySelector('.system');
    const button = document.getElementById('mode-switch');
    let pending = null, busy = false;
    const label = () => {
      button.querySelector('.mode').textContent = light ? 'dark' : 'light';
      button.setAttribute('aria-label','Switch to '+(light?'dark':'light')+' mode');
    };
    label();

    // Measure the real stage, not the oversized canvas used during assembly.
    function geometry(){
      const box = system.getBoundingClientRect();
      return {x:box.left+box.width/2, y:box.top+box.height/2, r:box.width*.121};
    }
    function onBall(e){
      const {x,y,r} = geometry();
      return Math.hypot(e.clientX-x,e.clientY-y) <= Math.max(24,r);
    }
    system.addEventListener('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0 || !onBall(e))return;
      pending={id:e.pointerId,x:e.clientX,y:e.clientY};
      if(e.target.tagName!=='CANVAS')system.setPointerCapture(e.pointerId);
    });
    system.addEventListener('pointermove',e=>{
      if(e.pointerType==='mouse'){
        system.querySelector('#orbit').classList.toggle('over-core',!e.buttons && onBall(e));
      }
      if(pending && pending.id===e.pointerId && Math.hypot(e.clientX-pending.x,e.clientY-pending.y)>8)pending=null;
    });
    system.addEventListener('pointercancel',()=>pending=null);
    system.addEventListener('lostpointercapture',()=>pending=null);
    system.addEventListener('pointerup',e=>{
      const tap=pending;
      pending=null;
      if(tap && tap.id===e.pointerId && Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<=8 && onBall(e))toggle();
    });
    system.addEventListener('keydown',e=>{
      if(e.key==='Enter'||e.key===' '){
        e.preventDefault();
        if(!e.repeat)toggle();
      }
    });
    button.addEventListener('click',toggle);

    async function toggle(){
      if(busy)return;
      busy=true;
      const next=!light;
      function apply(){
        light=next;
        paint();
        label();
        try{localStorage.setItem(storageKey,light?'light':'dark')}catch{}
      }
      if(document.body.classList.contains('paused') || matchMedia('(prefers-reduced-motion: reduce)').matches){
        apply();busy=false;return;
      }
      const layer=document.createElement('canvas');
      layer.id='infall';
      layer.setAttribute('aria-hidden','true');
      document.body.append(layer);
      root.classList.add('eclipse');
      let transition, frame;
      try{
        const {x,y,r}=geometry();
        const w=innerWidth,h=innerHeight;
        const max=Math.hypot(Math.max(x,w-x),Math.max(y,h-y))*1.1;
        const ratio=Math.min(devicePixelRatio,1.5);
        layer.width=Math.round(w*ratio);
        layer.height=Math.round(h*ratio);
        const ctx=layer.getContext('2d');
        ctx.scale(ratio,ratio);
        ctx.translate(x,y);
        const tau=2*Math.PI;
        const duration=1500;
        const radii=(p,a)=>{
          const curl=1-p;
          const wave=Math.sin(a*3+curl*8)+.48*Math.sin(a*5+curl*14);
          return max*p*(1+.095*wave*Math.sin(Math.PI*p));
        };
        function outline(p){
          const points=[];
          for(let i=0;i<112;i++){
            const a=tau*i/112, length=radii(p,a);
            points.push((x+length*Math.cos(a)).toFixed(1)+'px '+(y+length*Math.sin(a)).toFixed(1)+'px');
          }
          if(next)return 'polygon('+points.join(',')+')';
          // Cut a growing hole in the old light page. The new dark page is underneath.
          points.push(points[0]);
          return 'polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,'+points.join(',')+')';
        }
        function draw(p,cover){
          ctx.clearRect(-x,-y,w,h);
          const power=Math.sin(p*Math.PI);
          const radius=max*p;
          ctx.globalAlpha=1;
          if(cover){
            ctx.beginPath();
            for(let i=0;i<=112;i++){
              const a=tau*i/112,d=radii(p,a);
              ctx.lineTo(d*Math.cos(a),d*Math.sin(a));
            }
            ctx.fillStyle='#0a0a0c';
            ctx.fill();
          }
          if(power<.001)return;
          // Curved filaments follow the moving dark boundary around the ball.
          ctx.lineCap='round';
          for(let i=0;i<45;i++){
            const a=i*2.4+(p-1)*5;
            const reach=.18+.52*(.5+.5*Math.sin(i*89));
            ctx.beginPath();
            for(let j=0;j<=28;j++){
              const u=j/28,theta=a+u*reach;
              const d=radii(p,theta)*(1+.066*Math.cos(i*9)-.155*u*u);
              ctx.lineTo(d*Math.cos(theta),d*Math.sin(theta));
            }
            if(i%4===0){
              ctx.lineWidth=1.25;ctx.strokeStyle='#ffad62';
              ctx.globalAlpha=power*.68;ctx.stroke();
            }else{
              for(let j=28;j>=0;j--){
                const u=j/28,theta=a+u*reach;
                const width=(.012+.036*(i%5)/5)*Math.sin(Math.PI*u);
                const d=radii(p,theta)*(1+.066*Math.cos(i*9)-.155*u*u-width);
                ctx.lineTo(d*Math.cos(theta),d*Math.sin(theta));
              }
              ctx.fillStyle='#121217';ctx.globalAlpha=power*.68;ctx.fill();
            }
          }
          // The same trajectories run backwards when darkness is released.
          for(let i=0;i<98;i++){
            const v=(i*.618034)%1;
            const d=r*.62+(radius-r*.62)*v;
            const a=i*2.4+Math.log(1+d/r)*1.31+(p-1)*3;
            ctx.beginPath();
            ctx.arc(0,0,Math.max(1,d),a,a+.006+.09*((i*.413)%1)*power);
            ctx.strokeStyle=i%3===0?'#fff1cc':'#ff822e';
            ctx.globalAlpha=power*(.28+.65*v);
            ctx.lineWidth=.55+i%4*.37;
            ctx.stroke();
          }
          const edge=r*(.8+.22*power);
          const glow=ctx.createRadialGradient(0,0,0,0,0,edge*1.65);
          glow.addColorStop(0,'#030307');
          glow.addColorStop(.48,'#08060b');
          glow.addColorStop(.54,'#ff6a0e');
          glow.addColorStop(.56,'#fff3bd');
          glow.addColorStop(.6,'#ff9839aa');
          glow.addColorStop(1,'#ff550000');
          ctx.globalAlpha=Math.min(1,power*1.7);
          ctx.fillStyle=glow;
          ctx.fillRect(-edge*2,-edge*2,edge*4,edge*4);
        }
        const progress=t=>next?1-t:t;
        const ease=t=>t*t*(3-2*t);
        if(document.startViewTransition && window.KeyframeEffect && 'pseudoElement' in KeyframeEffect.prototype){
          const keyframes=Array.from({length:49},(_,i)=>({clipPath:outline(progress(ease(i/48)))}));
          transition=document.startViewTransition(apply);
          await transition.ready;
          const reveal=root.animate(keyframes,{
            duration,fill:'both',pseudoElement:'::view-transition-old(root)'
          });
          const sync=()=>{
            const t=Math.min(1,Math.max(0,reveal.currentTime/duration));
            draw(progress(ease(t)),false);
            if(t<1)frame=requestAnimationFrame(sync);
          };
          sync();
          await transition.finished;
        }else{
          // Fallback for browsers without page snapshots.
          const start=performance.now();
          if(next){draw(1,true);apply()}
          await new Promise(resolve=>{
            const step=now=>{
              const t=Math.min(1,(now-start)/duration);
              draw(progress(ease(t)),true);
              if(t<1)frame=requestAnimationFrame(step);else resolve();
            };
            frame=requestAnimationFrame(step);
          });
          if(!next)apply();
        }
      }catch{
        transition?.skipTransition();
        apply();
      }finally{
        cancelAnimationFrame(frame);
        layer.remove();
        root.classList.remove('eclipse');
        busy=false;
      }
    }
  });
})();
