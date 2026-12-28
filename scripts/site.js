const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const num=i=>String(i+1).padStart(2,'0');
const sections=all('main > *'), viewer=$('#viewer'), inside=$('.inside');
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
function motion(){
 if(paused){
  $('.wheel').style.removeProperty('--tilt');
 }
 document.body.classList.toggle('paused',paused);
 $('#motion span').textContent=paused?'Motion off':'Motion on';
 $('#motion').ariaLabel=paused?'Resume motion':'Pause motion';
 updateScene();
}
$('#motion').onclick=()=>{paused=!paused;motion()};
const reveal=new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting)e.target.classList.add('in');
},{threshold:.1});
all('.reveal').forEach(el=>reveal.observe(el));
function show(type,html){
 viewer.className=type;
 viewer.setAttribute('aria-label',type+' viewer');
 inside.innerHTML=html;
 inside.scrollLeft=0;
 if(!viewer.open)viewer.showModal();
 inside.scrollLeft=0;
 viewer.scrollTop=0;
 $('.close').focus({preventScroll:true});
}
inside.addEventListener('wheel',event=>{
 if(viewer.classList.contains('project') && innerWidth>760 && Math.abs(event.deltaY)>Math.abs(event.deltaX) && !event.ctrlKey){
  inside.scrollLeft+=event.deltaY; event.preventDefault();
 }
},{passive:false});
$('.close').onclick=()=>viewer.close();
viewer.onclick=e=>{if(e.target===viewer || e.target.closest('a[href^="#"]'))viewer.close()};
viewer.onclose=()=>{inside.innerHTML=''};
const links=sections.map((s,i)=>'<a href="#'+s.id+'" aria-label="'+s.ariaLabel+'"><small>'+num(i)+'</small>'+s.ariaLabel+'</a>');
$('#rail').innerHTML=sections.map(s=>'<a href="#'+s.id+'" aria-label="'+s.ariaLabel+'"></a>').join('');
$('#menu').onclick=()=>show('menu','<nav>'+links.join('')+'</nav>');
const rail=all('#rail a');
const stars=$('.stars');
for(let i=0;i<100;i++){
 const dot=document.createElement('i');
 dot.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*100+'%;opacity:'+Math.random()+';background:'+(i%4?'#ccc':'#ff6422');
 stars.append(dot);
}
function clock(){$('time').textContent=new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})}
clock();setInterval(clock,15000);

// The About components are positioned in CSS pixels, including the 3D cable mesh.
// Only redraw the cables during a connection or after the layout changes.
const assembly = (() => {
  const rack = $('#about .network');
  const panels = [...rack.querySelectorAll('.node')];
  const svg = rack.querySelector('svg');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  rack.append(canvas);
  const narrow = matchMedia('(max-width:760px)');
  const limit = x => Math.max(0, Math.min(1,x));
  const ease = x => x*x*(3-2*x);
  const starts = [null,null,null];
  let frame = 0, width = 0, height = 0;
  function port(type) {
    const el = document.createElement('i');
    el.className = 'port '+type;
    el.setAttribute('aria-hidden','true');
    return el;
  }
  const leads = [0,1].map(()=>({
    output:port('jack-out'), input:port('jack-in')
  }));

  // A single transparent surface for both cords. Orthographic projection keeps
  // the metal ends aligned to the real DOM sockets at all widths.
  function renderer() {
    const gl = canvas.getContext('webgl2',{antialias:true,alpha:true});
    if(!gl) return null;
    const program = gl.createProgram();
    function compile(kind,code) {
      const shader=gl.createShader(kind);
      gl.shaderSource(shader,code);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    compile(gl.VERTEX_SHADER,`#version 300 es
      layout(location=0) in vec3 p;
      layout(location=1) in vec3 n;
      layout(location=2) in float kind;
      uniform vec2 viewport;
      out vec3 norm;
      flat out int material;
      void main(){
        norm=n; material=int(kind);
        gl_Position=vec4((p.xy/viewport-.5)*vec2(2.,-2.),-p.z/100.,1.);
      }`);
    compile(gl.FRAGMENT_SHADER,`#version 300 es
      precision highp float;
      in vec3 norm;
      flat in int material;
      out vec4 pixel;
      void main(){
        vec3 N=normalize(norm);
        float light=max(dot(N,normalize(vec3(-.42,-.85,.75))),0.);
        float spec=pow(max(0.,dot(N,normalize(vec3(-.34,-.44,1.)))),24.);
        float edge=pow(1.-abs(N.z),2.);
        vec3 color;
        if(material==0) {
          // Cobalt insulation with a soft top highlight and dark underside.
          color=vec3(.018,.055,.195)+vec3(.033,.245,.67)*light;
          color+=vec3(.2,.34,.46)*spec+vec3(.05,.09,.16)*edge;
        } else {
          float shine=.19+.47*light+.44*spec+.18*edge+.25*pow(abs(N.z),12.);
          if(material==1)color=vec3(.39,.43,.5)*shine;
          else if(material==2)color=vec3(.91,.94,1.)*shine;
          else if(material==3)color=vec3(1.,.79,.42)*shine;
          else color=vec3(.13,.14,.17)*shine;
        }
        pixel=vec4(color,1.);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    const viewport=gl.getUniformLocation(program,'viewport');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    for(const [loc,size,offset] of [[0,3,0],[1,3,12],[2,1,24]]){
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,size,gl.FLOAT,false,28,offset);
    }
    const sides=20;
    const verts=new Float32Array(80000), indices=new Uint16Array(64000);
    let vi=0, ii=0;
    // Sweep circular sections along the tangent of the spatial curve.
    function ring(x,y,z,dx,dy,dz,radius,material,join) {
      const base=vi/7, len=Math.hypot(dx,dy)||1, mag=Math.hypot(len,dz);
      const ax=dy/len, ay=-dx/len;
      for(let i=0;i<sides;i++) {
        const angle=2*Math.PI*i/sides;
        const a=Math.cos(angle), b=Math.sin(angle);
        const nx=a*ax-b*dx*dz/(mag*len), ny=a*ay-b*dy*dz/(mag*len), nz=b*len/mag;
        verts[vi++]=x+radius*nx;verts[vi++]=y+radius*ny;verts[vi++]=z+radius*nz;
        verts[vi++]=nx;verts[vi++]=ny;verts[vi++]=nz;verts[vi++]=material;
        if(!join)continue;
        const k=base+i, l=base+(i+1)%sides;
        indices[ii++]=k-sides;indices[ii++]=l-sides;indices[ii++]=l;
        indices[ii++]=k-sides;indices[ii++]=l;indices[ii++]=k;
      }
    }
    // Axial profile: contact pin, chamfer, gold collar, ferrule, strain relief.
    const plug=[[0,4.7,3],[4,4.7,3],[4.3,8,4],[6,8,2],[7,8,3],[9,8,3],
      [9.5,8,4],[10,8,2],[15,8,2],[16,7,1],[17,6.6,4],[19,6.6,1],
      [19.4,5.9,4],[20.6,5.9,4],[21,6.2,1],[22.5,6.2,1],[23,5,4],[25,4.7,1]];
    function connector(x,y,dir,z,size){
      plug.forEach(([d,r,m],j)=>ring(x,y+dir*d*size,z,0,1,0,r*size,m,j>0));
    }
    return routes=>{
      vi=ii=0;
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.uniform2f(viewport,width,height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      for(const route of routes){
        const {x,y,end,tip,size,lift}=route;
        const dx=end-x, dy=tip-y-47*size;
        for(let j=0;j<=96;j++){
          const t=j/96, s=1-t;
          const u=t*t*t*(10-15*t+6*t*t);
          const v=t+1.12*t*s*(1-2*t);
          const arch=Math.sin(Math.PI*t);
          ring(x+dx*u,y+23.5*size+dy*v,lift*u+15*arch*arch,
               dx*30*t*t*s*s,dy*(1+1.12*(1-6*t*s)),lift*30*t*t*s*s+15*Math.PI*Math.sin(2*Math.PI*t),
               4.45*size,0,j>0);
        }
        connector(x,y,1,0,size);
        connector(end,tip,-1,lift,size);
      }
      if(!ii)return;
      gl.bufferData(gl.ARRAY_BUFFER,verts.subarray(0,vi),gl.DYNAMIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices.subarray(0,ii),gl.DYNAMIC_DRAW);
      gl.drawElements(gl.TRIANGLES,ii,gl.UNSIGNED_SHORT,0);
    };
  }

  function vectorCables(routes){
    canvas.hidden=true;
    svg.innerHTML=routes.map(({x,y,end,tip})=>{
      const mid=(y+tip)/2;
      const d='M'+x+' '+y+' C'+x+' '+(mid+20)+' '+end+' '+(mid-20)+' '+end+' '+tip;
      return '<path d="'+d+'" stroke="#0b2465" stroke-width="9"/>'+
        '<path d="'+d+'" stroke="#3466ce" stroke-width="6"/>'+
        '<path d="'+d+'" transform="translate(-1 -1)" stroke="#91bdff" stroke-width="1.5"/>'+
        [x,end].map((p,i)=>'<rect x="'+(p-7)+'" y="'+(i?tip-16:y)+'" width="14" height="16" rx="3" fill="#656c7c" stroke="#e6c27e"/>').join('');
    }).join('');
  }
  let render;
  try { render=renderer()||vectorCables; } catch { render=vectorCables; }
  canvas.addEventListener('webglcontextlost',()=>{render=vectorCables;queue()});

  function layout(){
    width=rack.clientWidth; height=rack.clientHeight;
    const scale=Math.min(2,Math.max(1.5,devicePixelRatio||1));
    canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
    for(const [i,cable] of leads.entries()) {
      const top=panels[narrow.matches?i:0], bottom=panels[i+1];
      const from=narrow.matches?(i ? .31 : .69):(i ? .58 : .42);
      const to=narrow.matches?1-from:.5;
      if(cable.output.parentNode!==top)top.append(cable.output);
      if(cable.input.parentNode!==bottom)bottom.append(cable.input);
      cable.output.style.setProperty('--jack-x',from*100+'%');
      cable.input.style.setProperty('--jack-x',to*100+'%');
      cable.x=top.offsetLeft+from*top.offsetWidth;
      cable.y=top.offsetTop+top.offsetHeight+1;
      cable.end=bottom.offsetLeft+to*bottom.offsetWidth;
      cable.tip=bottom.offsetTop+1;
    }
    queue();
  }
  function queue(){
    if(!frame)frame=requestAnimationFrame(draw);
  }
  function draw(now){
    frame=0;
    const routes=[];
    let moving=false;
    for(const [i,c] of leads.entries()){
      const start=starts[i+1];
      const t=paused?1:start===null?0:limit((now-start-370)/795);
      if(start!==null && t<1)moving=true;
      const connected=t>=.99;
      c.input.classList.toggle('live',connected);
      c.output.classList.toggle('live',t>.03);
      if(!t)continue;
      const reach=ease(limit(t/.88));
      const travel=1-Math.pow(1-t,2);
      const span=c.tip-c.y;
      if(span<30) continue;
      const lift=26*Math.sin(Math.PI*t);
      const tip=c.y+span*(.13+.72*travel+.15*ease(limit((t-.84)/.16)));
      routes.push({x:c.x,y:c.y,end:c.x+(c.end-c.x)*reach,tip,lift,
        size:Math.min(narrow.matches ? .87 : 1,(tip-c.y)/64)});
    }
    render(routes);
    if(moving)queue();
  }

  // Stagger the panels as they enter, allowing the phone layout to assemble
  // one connection at a time. Replay only after the section leaves the view.
  function update(rect,h){
    const now=performance.now();
    if(!paused && (rect.bottom<0 || rect.top>h)){
      if(starts[0]!==null){
        starts.fill(null);
        panels.forEach(panel=>panel.classList.remove('docked'));
        queue();
      }
      return;
    }
    panels.forEach((panel,i)=>{
      if(paused){
        panel.classList.add('docked');
        starts[i]=now-2000;
        return;
      }
      const visible=i===0?rect.top<h*.29:rect.top+rack.offsetTop+panel.offsetTop<h*.98;
      if(!visible||starts[i]!==null||(i && starts[0]===null))return;
      const delay=i?Math.max(0,starts[0]+185*i-now):0;
      starts[i]=now+delay;
      panel.style.transitionDelay=delay+'ms';
      panel.classList.add('docked');
      queue();
    });
    if(paused && !leads[1].input.classList.contains("live"))queue();
  }
  const watcher=new ResizeObserver(()=>{layout();update($('#about').getBoundingClientRect(),innerHeight)});
  [rack,...panels].forEach(panel=>watcher.observe(panel));
  narrow.addEventListener('change',layout);
  layout();
  return update;
})();


// Books open on their spine, with direct links to relevant work.
$('.shelf').innerHTML=skills.map(([name],i)=>'<button class="spine"><span>'+num(i)+'</span>'+name+'<i>✳</i></button>').join('');

// Run the entrance once per visit, even if the visitor stops scrolling.
const shelf = $('#skills .shelf');
const spines = [...shelf.children];
function finishShelf() {
  shelf.classList.remove('waiting','arriving');
  spines.forEach(book=>book.classList.remove('flying'));
}
shelf.addEventListener('focusin', finishShelf);
shelf.addEventListener('animationend', e=>{
  if(e.animationName==='bookFlight'){
    e.target.classList.remove('flying');
    if(!shelf.querySelector('.flying')) finishShelf();
  }
});
function updateShelf(section, height) {
  if(paused || shelf.matches(':focus-within')) {
    if(shelf.matches('.waiting,.arriving')) finishShelf();
    return;
  }
  if(section.bottom<=0 || section.top>=height) {
    if(!shelf.classList.contains('waiting')){
      finishShelf();
      shelf.classList.add('waiting');
    }
    return;
  }
  if(!shelf.classList.contains('waiting')) return;
  const r = shelf.getBoundingClientRect();
  const visible = Math.min(height,r.bottom) - Math.max(0,r.top);
  if(visible < .38*Math.min(height,r.height)) return;
  // On the way back up, start with the books nearest the bottom edge.
  const reverse = r.top<0;
  spines.forEach((book,i)=>{
    book.style.setProperty('--order',reverse ? spines.length-1-i : i);
    book.classList.add('flying');
  });
  shelf.classList.replace('waiting','arriving');
}
shelf.classList.add('waiting');
all('.spine').forEach((el,i)=>el.onclick=()=>{
 const [name,category,description,index]=skills[i];
 const bookStyle = getComputedStyle(el);

viewer.style.setProperty(
    '--book-bg', bookStyle.backgroundImage
);

viewer.style.setProperty(
    '--book-text', bookStyle.color
);
 show('book','<article><small>'+category+'</small><h3>'+name+'</h3><p>'+description+'</p><button class="action">'+(index==null?'View projects':'Open '+projects[index].name)+' ↗</button><div class="cover">'+name+'</div></article>');
 $('.action').onclick=()=>{if(index!=null)openProject(index);else{viewer.close();location.hash='projects'}};
});

// Continuous carousel, including swipes and keyboard navigation.
const deck=$('.deck'), total=projects.length;
let current=0;
const work='assets/work/';
deck.innerHTML=projects.map((p,i)=>'<button class="card '+(p.icon?'icon':'')+'" aria-label="Open '+p.name+'">'+
 (p.media?'<img loading="lazy" src="'+work+p.media[0]+'" alt="">':'<strong>'+p.symbol+'</strong>')+
 '<span>'+num(i)+' &nbsp; / &nbsp; '+p.name+'</span></button>').join('');
const cards=all('.card');
function select(index){
 if(showcase.classList.contains('deck-enter'))showProjectsNow();
 current=(index+total)%total;
 cards.forEach((c,i)=>{
  const d=(i-current+total+Math.floor(total/2))%total-Math.floor(total/2);
  c.style.setProperty('--d',d);
  c.style.setProperty('--a',Math.abs(d));
  c.style.zIndex=10-Math.abs(d);
  c.classList.toggle('hidden',Math.abs(d)>2);
  c.tabIndex=d===0?0:-1;
 });
 $('.controls h3').textContent=projects[current].name;
 $('.controls small').textContent=num(current)+' / '+total;
}
const [prev,next]=all('.controls button');
prev.onclick=()=>select(current-1);next.onclick=()=>select(current+1);

// Reveal the title first, then unfold the selected project's four neighbours.
// Reset only after leaving the whole section, never on small scroll reversals.
const showcase = $('#projects');
const projectTitle = showcase.querySelector('h2');
reveal.unobserve(projectTitle);
let titleStart = null;
function showProjectsNow(){
  projectTitle.classList.add('in');
  showcase.classList.remove('deck-wait','deck-enter');
}
function updateProjects(rect,h){
  if(paused || showcase.querySelector(':focus-visible')){
    showProjectsNow();
    return;
  }
  // Anchor scrolling rounds fractional coordinates to whole pixels.
  if(rect.bottom<=1 || rect.top>=h-1){
    if(!showcase.classList.contains('deck-wait') || titleStart!==null){
      titleStart=null;
      projectTitle.classList.remove('in');
      showcase.classList.remove('deck-enter');
      showcase.classList.add('deck-wait');
    }
    return;
  }
  if(!showcase.classList.contains('deck-wait')) return;
  if(titleStart===null && rect.top+projectTitle.offsetTop<h*.91){
    titleStart=performance.now();
    projectTitle.classList.add('in');
  }
  if(titleStart===null || rect.top+deck.offsetTop>h*.76) return;
  const delay=Math.max(0,560-(performance.now()-titleStart));
  showcase.style.setProperty('--deck-delay',delay+'ms');
  showcase.classList.replace('deck-wait','deck-enter');
}
showcase.classList.add('deck-wait');
showcase.addEventListener('focusin',e=>{
  if(e.target.matches(':focus-visible'))showProjectsNow();
});
deck.addEventListener('animationend',event=>{
  if(event.animationName==='projectArrival')showProjectsNow();
});
select(0);
function openProject(i){
 const p=projects[i];
 const gallery=p.media?p.media.map((file,j)=>file.endsWith('.mp4')?
 '<video src="'+work+file+'" controls playsinline preload="metadata" aria-label="Home automation demo '+(j-2)+'"></video>':
 '<img loading="lazy" src="'+work+file+'" alt="'+p.name+' '+(p.icon?'icon':'build')+' '+(j+1)+'">').join(''):
 '<div class="source"><small>Python · source excerpt</small><pre>'+p.code+'</pre></div>';
 show('project','<article><small>Project '+num(i)+' / '+total+'</small><h2>'+p.name+'</h2><small>'+p.stack+'</small><p>'+p.text+'</p>'+
 (p.link?'<a class="action" href="'+p.link+'" target="_blank" rel="noopener">View repository ↗</a>':'')+'</article><div class="gallery '+(p.icon?'icons':'')+'">'+gallery+'</div><button class="action next">Next project →</button>');
 $('.next').onclick=()=>openProject((i+1)%total);
}
let origin=null,moved=false;
deck.onpointerdown=e=>{
 origin=e.clientX;moved=false;
 e.target.closest('button')?.setPointerCapture(e.pointerId);
};
deck.onpointermove=e=>{
 if(origin==null)return;
 const dx=e.clientX-origin;
 if(Math.abs(dx)>8)moved=true;
 if(Math.abs(dx)>Math.min(110,innerWidth*.18)){select(current-Math.sign(dx));origin=e.clientX}
};
window.addEventListener('pointerup',()=>origin=null);
deck.onpointercancel=()=>origin=null;
cards.forEach((el,i)=>el.onclick=e=>{if(!moved||!e.detail){select(i);openProject(i)}});
$('#projects').onkeydown=e=>{
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();select(current+(e.key==='ArrowRight'?1:-1));cards[current].focus({preventScroll:true});
 }
};

// Certificate ring tracks both page scroll and pointer position.
const wheel=$('.wheel');
certificates.forEach(([file,title,desc],i)=>{
 const btn=document.createElement('button');
 const thumb='assets/cert/'+file.split('.')[0]+'.webp';
 btn.innerHTML='<img loading="lazy" src="'+thumb+'" alt="'+title+'">';
 btn.style.setProperty('--theta',i*360/certificates.length+'deg');
 btn.onclick=()=>show('certificate','<img src="'+thumb+'" alt="'+title+'"><article><h3>'+title+'</h3><p>'+desc+'</p><a class="action" href="assets/cert/'+file+'" target="_blank" rel="noopener">View original ↗</a></article>');
 wheel.append(btn);
});
wheel.onpointermove=e=>{
 if(e.pointerType==='mouse'&&!paused&&!e.target.closest('button'))wheel.style.setProperty('--tilt',(e.clientX/innerWidth-.5)*22+'deg');
};
$('.socials').innerHTML=contacts.map(([name,url,svg],i)=>'<a style="--i:'+i+'" href="'+url+'" '+(url.startsWith('http')?'target="_blank" rel="noopener"':'')+'><svg viewBox="0 0 24 24" aria-hidden="true">'+svg+'</svg>'+name+'</a>').join('');

const word=$('.word');
word.innerHTML=[...'Harsh Verma'].map(l=>'<span aria-hidden="true">'+(l===' '?'&nbsp;':l)+'</span>').join('');
word.onpointermove=e=>{
 if(paused)return;
 for(const l of word.children){
  const distance=Math.abs(e.clientX-l.offsetLeft-l.offsetWidth/2);
  const k=Math.max(0,1-distance/(innerWidth*.18));
  l.style.transform='translateY('+(-.23*k)+'em) scaleY('+(1+k*.6)+')';
  l.style.color=k>.68?'#FBB117':'';
 }
};
word.onpointerleave=()=>{for(const l of word.children)l.removeAttribute('style')};

const clamp=x=>Math.max(0,Math.min(x,1));
const intro=$('#intro'), stage=$('.stage'),computer=$('.computer');
function updateScene(){
 const h=innerHeight;
 const bounds=sections.map(s=>s.getBoundingClientRect());
 let active=Math.max(0,bounds.filter(r=>r.top<h*.5).length-1);
 if(active===2&&!paused&&bounds[2].top>h*.22)active=1;
 $('header').classList.toggle('compact',scrollY>60);
 rail.forEach((el,i)=>{
  if(el.classList.contains('active')!==(active===i)){
   el.classList.toggle('active',active===i); el.textContent=active===i?num(i):'';
  }
 });
 const r=bounds[1];
 if(r.bottom>0&&r.top<h){
  const progress=paused?0:clamp(-r.top/Math.max(1,r.height-stage.offsetHeight));
  const k=progress*progress;
  const cx=stage.clientWidth/2-computer.offsetLeft-computer.offsetWidth/2;
  const cy=stage.clientHeight/2-computer.offsetTop-computer.offsetHeight*.4;
  computer.style.transform='translate('+cx*k+'px,'+cy*k+'px) scale('+(1+k*4.8)+') rotateY('+(-18*(1-progress))+'deg)';
  $('.bio').style.opacity=1-clamp(progress*2.2);
  $('.screen span').style.opacity=1-clamp((progress-.55)*6.5);
  stage.style.opacity=1-clamp((progress-.69)*4.1);
 }
 const fade=paused?1:clamp((h*.34-bounds[2].top)/(h*.26));
 $('#about').style.opacity=fade;
 $('#about').style.pointerEvents=fade>.5?'':'none';
 assembly(bounds[2],h);
 updateShelf(bounds[3],h);
 updateProjects(bounds[4],h);
 wheel.style.setProperty('--rotation',paused?'0deg':(h*.5-bounds[5].top-bounds[5].height*.5)/h*85+'deg');
}
let pending=false;
function schedule(){
 if(!pending)requestAnimationFrame(()=>{pending=false;updateScene()});
 pending=true;
}
addEventListener('scroll',schedule,{passive:true});
addEventListener('resize',schedule);
motion();
