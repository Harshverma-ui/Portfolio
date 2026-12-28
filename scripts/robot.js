// The contact mascot. Local WebGL 2 meshes, with no network or build dependency.
(() => {
  'use strict';
  const section = document.querySelector('#contact');
  const frame = section.querySelector('.robot');
  const canvas = frame.querySelector('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
  const fallback = () => frame.classList.add('still');
  if (!gl) return fallback();

  const vertex = `#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in float material;
    uniform vec4 pose; // yaw, pitch, roll, height
    uniform float aspect;
    out vec3 world, surface, local;
    flat out int part;

    mat2 rot(float a) {
      return mat2(cos(a), sin(a), -sin(a), cos(a));
    }
    vec3 turn(vec3 p) {
      p.yz = rot(pose.y) * p.yz;
      p.zx = rot(pose.x) * p.zx;
      p.xy = rot(pose.z) * p.xy;
      return p;
    }
    void main() {
      local = position;
      part = int(material);
      surface = turn(normal);
      world = turn(position) + vec3(0., pose.w, 0.);
      float w = 1. - world.z / 6.;
      gl_Position = vec4(world.xy * vec2(1.,aspect) / 1.49, -world.z * .37, w);
    }`;
  const fragment = `#version 300 es
    precision highp float;
    in vec3 world, surface, local;
    flat in int part;
    uniform vec4 expression; // gaze position, eyelid opening, smile
    out vec4 pixel;

    float sat(float x) { return clamp(x,0.,1.); }
    float shine(vec3 r, vec3 axis, float power) {
      return pow(sat(dot(r,normalize(axis))),power);
    }
    float band(float v, float a, float b) {
      return 1.-smoothstep(a,b,abs(v));
    }
    // Softboxes in world space give the moving shell and visor different reflections.
    vec3 studio(vec3 r) {
      float h = r.y + .14*r.x;
      float key = shine(r,vec3(-.72,.8,.3),7.);
      float side = shine(r,vec3(.9,.36,-.4),9.);
      float strip = band(h-.58,.042,.15) * smoothstep(-.15,.48,r.z);
      float rim = band(r.x-.18*r.y+.86,.025,.095);
      return vec3(.07,.08,.105) + vec3(.45,.47,.5)*smoothstep(-.18,.75,h)
          + vec3(1.,.97,.89)*(key*1.05 + strip*.7 + rim*.6)
          + vec3(.68,.8,1.)*(side*1.45 + .37*band(h+.74,.045,.21))
          + vec3(1.,.59,.25)*shine(r,vec3(.87,-.6,.12),14.);
    }
    float box(vec2 p, vec2 halfSize, float radius) {
      vec2 q = abs(p)-halfSize+radius;
      return length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
    }
    float trace(float dist) {
      float aa = max(.001, fwidth(dist)*.6);
      return 1.-smoothstep(-aa,aa,dist);
    }
    vec3 face(vec3 r, vec3 env, float edge) {
      vec2 p = local.xy - vec2(0.,.035);
      vec3 c = vec3(.023,.031,.049) + env*.042 + vec3(.10,.12,.14)*edge;
      float arc = p.y+.32*p.x*p.x+.13*p.x;
      c += vec3(.12,.14,.17)*smoothstep(.02,.58,arc);
      c += vec3(.09,.1,.12)*smoothstep(.25,.26,arc)*smoothstep(.23,.93,-p.x+.46);
      c += vec3(.16,.18,.21)*shine(r,vec3(-.65,.73,.44),17.);
      c += vec3(.2,.22,.25)*band(arc-.476,.001,.013)*smoothstep(.15,.7,-p.x);
      vec2 gaze = p - expression.xy;
      float open = expression.z;
      float happy = expression.w;
      vec2 e = vec2(abs(gaze.x)-.31,gaze.y-.038);
      e.y += happy*(e.x*e.x*2.4-.01);
      float width = .072 + .021*(1.-open);
      float height = .014 + .15*open;
      float d = box(e,vec2(width,height),min(width,height));
      // Small curved mouth responds to proximity and hovering a contact link.
      vec2 m = p-vec2(.44*expression.x, -.181+.32*expression.y);
      m.y -= (1.92+happy*.85)*m.x*m.x;
      float mouth = box(m,vec2(.088+.044*happy,.012),.012);
      float led = min(d,mouth);
      float glow = exp(-max(d,0.)*20.) + .46*exp(-max(mouth,0.)*32.);
      vec3 warm = vec3(1.,.31,.047);
      c += warm*glow*.63 + warm*exp(-max(led,0.)*78.)*.4;
      vec3 core = mix(vec3(1.,.51,.09),vec3(1.,.89,.51),sat(-led*36.+.23));
      core += vec3(.04,.07,.12)*band(led+.008,.002,.006);
      return mix(c,core,trace(led));
    }
    void main() {
      vec3 n = normalize(surface);
      vec3 v = normalize(vec3(0.,0.,6.)-world);
      vec3 r = reflect(-v,n);
      float edge = pow(1.-sat(dot(n,v)),3.);
      vec3 env = studio(r);
      float key = sat(dot(n,normalize(vec3(-.48,.77,.55))));
      float fill = sat(dot(n,normalize(vec3(.9,.33,.26))));
      float spec = shine(r,vec3(-.5,.74,.6),12.);
      vec3 c;
      if(part==0) { // ceramic titanium
        float light = .28+.45*key+.22*fill+.065*n.y;
        c = vec3(.95,.95,.97)*light + env*.18 + .22*edge + spec*.14;
        c += vec3(.11,.07,.034)*sat(-n.y);
        c += vec3(.15,.19,.25)*shine(r,vec3(.9,.14,-.54),12.);
        float join = smoothstep(.85,1.01,abs(local.x))*band(local.y,.04,.56);
        c = min(c,vec3(.78)) + .23*(1.-exp(-4.2*max(c-.78,vec3(0.))));
        c *= 1.-.34*join*band(local.z,.24,.59);
        // Six small inset speaker slots in the lower shell.
        if(local.z>.45 && local.y<-.52 && abs(local.x)<.19){
          vec2 p=vec2(mod(local.x,.048)-.024,local.y+.661-.24*local.x*local.x);
          float slit=box(p,vec2(.010,.035),.009);
          float gate=1.-step(.144,abs(local.x));
          c += gate*trace(slit-.005)*.23;
          c=mix(c,vec3(.045,.04,.04),gate*trace(slit));
        }
      } else if(part==1) { // graphite seals
        c=vec3(.024,.027,.033)+env*.12+edge*.08;
      } else if(part==2) { // warm anodized trim
        c=vec3(1.,.78,.44)*(.27+env*.87+edge*.28+key*.18);
      } else if(part==3) {
        c=face(r,env,edge);
      } else if(part==4) { // brushed aluminium
        c=vec3(.14,.15,.18)+env*.71+edge*.23+key*.16;
      } else if(part==5) { // amber status light
        c=vec3(1.,.58,.12)+key*vec3(0.,.24,.3);
      } else { // radial machined ear cap
        vec2 p = local.yz - vec2(0.,-.025);
        float a = atan(p.y,p.x);
        c=vec3(.34,.35,.38)+env*.47+.13*cos(2.*a+r.y*3.);
        c+=.03*cos(75.*length(p));
        c=mix(c,vec3(.08,.07,.06),trace(abs(length(p)-.124)-.004));
        vec2 q=vec2(mod(p.x+.021,.042)-.021,p.y);
        float d=box(q,vec2(.009,.041-.33*abs(p.x)),.007);
        if(abs(p.x)<.064)c=mix(c,vec3(.08,.08,.085),trace(d));
      }
      float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.545)-.5;
      pixel=vec4(c+grain*(part==3?.009:.021),1.);
    }`;

  // Build a closed surface from rings. Each cross section supplies its own
  // width, height, depth, vertical offset and superellipse exponent.
  const vertices = [], indices = [];
  const segments = 112;
  const power = (x,k) => Math.sign(x)*Math.pow(Math.abs(x),k);
  const minus = (a,b) => a.map((x,i)=>x-b[i]);
  function normal(a,b) {
    const c = [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const m = Math.hypot(...c)||1;
    return c.map(x=>x/m);
  }
  function surface(profile, side=0) {
    const rings = profile.map(([z,w,h,y,k]) => Array.from({length:segments},(_,i)=>{
      const angle = 2*Math.PI*i/segments;
      const px = w*power(Math.cos(angle),k);
      const py = h*power(Math.sin(angle),k)+y;
      return side ? [side*z,py,-.025-side*px] : [px,py,z];
    }));
    for(let j=1;j<rings.length;j++) {
      const base=vertices.length/7;
      for(const row of [j-1,j]){
        const points=rings[row];
        for(let i=0;i<segments;i++){
          const tangent=minus(points[(i+1)%segments],points[(i+segments-1)%segments]);
          const before=minus(points[i],rings[Math.max(row-1,0)][i]);
          const after=minus(rings[Math.min(row+1,rings.length-1)][i],points[i]);
          const d1=Math.hypot(...before)||1, d2=Math.hypot(...after)||1;
          const n=normal(tangent,before.map((x,k)=>x/d1+after[k]/d2));
          vertices.push(...points[i],...n,profile[j][5]);
        }
      }
      for(let i=0;i<segments;i++){
        const a=base+i, b=base+(i+1)%segments;
        indices.push(a,b,b+segments,a,b+segments,a+segments);
      }
    }
  }
  // Back dome, equatorial seam, front housing, bevel, gasket and curved glass.
  surface([
    [-.865,.00001,.00001,0,1,0],[-.85,.22,.19,0,.91,0],
    [-.80,.43,.36,0,.87,0],[-.7,.655,.54,0,.83,0],
    [-.53,.87,.69,0,.8,0],[-.34,.989,.79,0,.79,0],
    [-.22,1.024,.822,0,.78,0],[-.182,1.025,.824,0,.78,4],
    [-.165,1.015,.817,0,.78,1],[-.13,1.016,.818,0,.78,1],
    [-.12,1.035,.832,0,.78,2],[-.096,1.039,.836,0,.78,2],
    [-.078,1.04,.837,0,.78,1],[.03,1.044,.84,0,.77,0],
    [.18,1.031,.83,0,.77,0],[.34,1.002,.799,.002,.76,0],
    [.49,.949,.746,.009,.74,0],[.58,.898,.675,.026,.72,0],
    [.623,.852,.618,.04,.71,0],[.63,.832,.593,.048,.71,0],
    [.628,.818,.58,.05,.71,4],[.63,.81,.572,.05,.71,1],
    [.64,.804,.568,.05,.71,2],[.645,.791,.554,.05,.71,2],
    [.63,.78,.542,.05,.71,1],[.634,.763,.529,.05,.71,1],
    [.664,.749,.517,.05,.71,3],[.689,.722,.497,.05,.71,3],
    [.719,.664,.453,.05,.73,3],[.75,.568,.39,.05,.76,3],
    [.78,.424,.29,.05,.81,3],[.8,.24,.165,.05,.9,3],
    [.81,.00001,.00001,.05,1,3]
  ]);
  for(const side of [-1,1]){
    surface([
      [.878,.295,1],[.98,.358,1],[1.036,.372,1],[1.057,.37,4],
      [1.079,.365,2],[1.088,.36,1],[1.14,.355,0],[1.18,.336,0],
      [1.203,.308,4],[1.21,.294,1],[1.21,.272,1],[1.218,.258,5],
      [1.219,.25,1],[1.227,.235,4],[1.241,.22,2],[1.249,.207,4],
      [1.255,.18,6],[1.261,.08,6],[1.262,.00001,6]
    ].map(([x,r,m])=>[x,r,r,0,1,m]),side);
  }

  function compile(type, source) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  function init() {
    const program=gl.createProgram();
    gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.clearColor(0,0,0,0);
    function upload(target,data) {
      gl.bindBuffer(target,gl.createBuffer());
      gl.bufferData(target,data,gl.STATIC_DRAW);
    }
    upload(gl.ARRAY_BUFFER,new Float32Array(vertices));
    upload(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices));
    for(const [i,count,offset] of [[0,3,0],[1,3,12],[2,1,24]]){
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,count,gl.FLOAT,false,28,offset);
    }
    const uniform = key=>gl.getUniformLocation(program,key);
    const pose=uniform('pose'), expression=uniform('expression'), aspect=uniform('aspect');
    let yaw=-.24, pitch=-.04, eyesX=0, eyesY=0, joy=0, lift=0;
    let time=0, previous=0, tracking=false, active=false, visible=false, request=0;
    let tx=0, ty=0, lastTouch=0;
    const still=()=>document.body.classList.contains('paused');
    function aim(event) {
      if(still() || !visible) return;
      const box=frame.getBoundingClientRect();
      // Use a stationary reference rectangle, never the transformed head.
      tx=Math.tanh((event.clientX-box.left-box.width*.5)/(box.width*.67));
      ty=Math.tanh((event.clientY-box.top-box.height*.5)/(box.height*.79));
      tracking=true;
      active=!!event.target.closest('.socials a, .robot');
      lastTouch=event.pointerType==='touch'?performance.now():0;
    }
    function reset(){tracking=active=false;lastTouch=0}
    section.addEventListener('pointermove',aim);
    section.addEventListener('pointerdown',aim,{passive:true});
    section.addEventListener('pointerleave',reset);
    section.addEventListener('pointercancel',reset);
    section.addEventListener('focusin',e=>{
      const link=e.target.closest('.socials a');
      if(!link) return;
      const b=link.getBoundingClientRect();
      aim({target:link,clientX:b.left+b.width/2,clientY:b.top+b.height/2});
    });
    section.addEventListener('focusout',reset);
    window.addEventListener('blur',reset);
    window.addEventListener('scroll',reset,{passive:true});
    function schedule(){
      if(visible && !document.hidden && !request && !gl.isContextLost()) request=requestAnimationFrame(draw);
    }
    function resize(){
      const dpr=Math.min(2.25,Math.max(1.5,window.devicePixelRatio||1));
      const w=Math.round(frame.clientWidth*dpr),h=Math.round(frame.clientHeight*dpr);
      if(!w||!h) return;
      canvas.width=w; canvas.height=h;
      gl.viewport(0,0,w,h);
      gl.uniform1f(aspect,w/h);
      schedule();
    }
    function draw(now) {
      request=0;
      if(!visible||document.hidden||gl.isContextLost()) return;
      const dt=Math.min(.05,(now-previous)/1000);
      previous=now;
      const paused=still();
      if(lastTouch && now-lastTouch>1350)reset();
      if(!paused) time+=dt;
      const smooth=(a,b,rate)=>a+(b-a)*(1-Math.exp(-dt*rate));
      const x=tracking?tx:Math.sin(time*.57)*.21-.31;
      const y=tracking?ty:Math.sin(time*.88)*.13-.09;
      yaw=paused?-.19:smooth(yaw,x*.52,9.2);
      pitch=paused?-.02:smooth(pitch,y*.317,9.2);
      eyesX=paused?0:smooth(eyesX,x*.109,20);
      eyesY=paused?0:smooth(eyesY,-y*.075,20);
      joy=paused?0:smooth(joy,active?1:0,7);
      lift=paused?0:.039*Math.sin(time*1.72);
      const roll=paused?0:-yaw*.09+.018*Math.sin(.98*time);
      const blink=phase=>Math.exp(-Math.pow((time%10.8-phase)/.072,2));
      const open=paused?1:1-.985*(blink(3.19)+blink(8.05)+blink(8.36));
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(pose,yaw,pitch,roll,lift+.034);
      gl.uniform4f(expression,eyesX,eyesY,open,joy);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
      frame.style.setProperty('--shadow-size',1-lift*1.7);
      frame.style.setProperty('--shadow-alpha',.8-lift*3);
      if(!paused)schedule();
    }
    canvas.addEventListener('webglcontextlost',fallback);
    new ResizeObserver(resize).observe(frame);
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(visible) schedule(); else reset();
    }).observe(frame);
    new MutationObserver(()=>{reset();schedule()}).observe(document.body,{attributes:true,attributeFilter:['class']});
    document.addEventListener('visibilitychange',schedule);
    resize();
  }
  try { init(); }
  catch(error) { console.warn('Robot renderer unavailable',error);fallback(); }
})();
