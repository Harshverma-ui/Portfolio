// Orbit — local WebGL 2 gyroscope. Distances are in units of the original stage radius.
(() => {
  'use strict';
  const canvas = document.querySelector('#orbit');
  const stage = canvas.parentElement;
  const landing = document.querySelector('#landing');
  const stars = landing.querySelector('.stars');
  const sparks = [...stars.children].filter((_,i)=>i%9===0);
  const gl = canvas.getContext('webgl2', {alpha:true, antialias:true, premultipliedAlpha:false});
  function fallback(){
    if (!canvas.isConnected) return;
    const poster = document.createElement('div');
    poster.id = 'orbit';
    poster.setAttribute('role','img');
    poster.setAttribute('aria-label','Titanium gyroscope with a glowing amber core');
    poster.style.cursor='auto';
    canvas.replaceWith(poster);
    landing.querySelector('.drag').style.display='none';
    stars.style.transform='';
    sparks.forEach(dot=>dot.style.transform='');
  }
  if (!gl) return fallback();
  canvas.addEventListener('webglcontextlost',fallback);

  const vertex = `#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 uvPiece;
    uniform mat3 model;
    uniform float arrive, spread, framing;
    uniform int id;
    out vec3 point, norm;
    out vec2 st;
    out vec2 cap;
    out float visibility;
    const float TAU=6.2831853;
    void main(){
      vec3 p=position;
      norm=model*normal;
      st=uvPiece.xy;
      cap=vec2(0.);
      visibility=1.;
      if(id<0){
        p*=max(.001,arrive);
        visibility=smoothstep(0.,.28,arrive);
      }else{
        float piece=uvPiece.z;
        if(piece<0.){
          piece=-piece-1.;
          float R=id==0?.845:(id==1?.64:.45);
          cap=vec2((length(p.xy)-R)*16.,1.);
        }
        float angle=(piece+.5)*TAU/6.;
        float lag=mod(piece*5.+float(id),6.)*.029;
        float progress=clamp((arrive-lag)/(1.-lag),0.,1.);
        visibility=smoothstep(0.,.24,progress);
        float gap=1.-smoothstep(0.,1.,progress);
        vec3 axis=vec3(cos(angle),sin(angle),0.);
        float side=mod(piece,2.)*2.-1.;
        p+=gap*spread*(axis*(.34+float(id)*.039)+vec3(0.,0.,side*.19));
      }
      point=model*p;
      float w=1.-.22*point.z;
      gl_Position=vec4(point.xy/framing,-.42*point.z,w);
    }`;

  const fragment = `#version 300 es
    precision highp float;
    precision highp int;
    in vec3 point,norm;
    in vec2 st;
    in vec2 cap;
    in float visibility;
    uniform float clock;
    uniform int id;
    uniform vec3 axes[3];
    uniform vec3 closed;
    out vec4 pixel;
    const vec3 ember=vec3(1.,.26,.035);
    const vec3 titanium=vec3(.88,.935,1.);
    const vec3 radius=vec3(.845,.64,.45);
    const vec3 depth=vec3(.112,.09,.074);
    const vec3 width=vec3(.061,.065,.055);
    const vec3 key=vec3(-.573,.742,.348);
    const float TAU=6.2831853;
    float sat(float x){return clamp(x,0.,1.);}
    float beam(vec3 r,vec3 dir,float sharp){
      return pow(sat(dot(r,normalize(dir))),sharp);
    }
    float strip(float x,float halfWidth,float feather){
      return 1.-smoothstep(halfWidth,halfWidth+feather,abs(x));
    }
    float stroke(float x,float halfWidth,float aa){
      return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(x));
    }
    float hash(vec2 p){
      vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p){
      vec2 cell=floor(p), f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(cell),hash(cell+vec2(1.,0.)),f.x),
                 mix(hash(cell+vec2(0.,1.)),hash(cell+1.),f.x),f.y);
    }
    // Large cool overhead panels, warm kicker and narrow rim lights.
    vec3 studio(vec3 r){
      float h=r.y+.24*r.x;
      vec3 c=titanium*(.075+.23*smoothstep(.04,.6,h)+.34*strip(h-.72,.135,.24));
      c+=titanium*(.91*strip(h-.53,.017,.058)+.45*strip(h+.79,.053,.15));
      c+=vec3(1.,.97,.92)*(1.66*beam(r,vec3(-.8,.45,.48),10.)+
           .97*strip(r.x-.26*r.y+.7,.043,.092)*smoothstep(-.42,.4,r.z));
      c+=vec3(.73,.85,1.)*1.7*beam(r,vec3(.89,.31,-.56),21.);
      c+=vec3(.98,.41,.12)*(.89*beam(r,vec3(.86,-.42,.13),16.)+
          .45*beam(r,vec3(-.8,-.32,-.46),14.));
      return c;
    }
    // Approximate a ray crossing the rounded band by intersecting its
    // bounding sphere and testing distance to the band's local plane.
    float occlusion(vec3 p,vec3 dir,int j){
      float along=-dot(p,dir);
      float disc=along*along+radius[j]*radius[j]-dot(p,p);
      float root=sqrt(max(0.,disc));
      vec2 t=along+vec2(-root,root);
      vec2 z=abs(dot(p,axes[j])+t*dot(dir,axes[j]));
      vec2 blur=.026+max(vec2(0.),t)*.10;
      vec2 mask=(1.-smoothstep(depth[j]-blur,depth[j]+blur,z))*smoothstep(.005,.08,t);
      return max(mask.x,mask.y)*smoothstep(-.09,.035,disc)*closed[j];
    }
    vec3 core(vec3 n,vec3 r,vec3 v){
      // Refracted layers of flowing amber light under a clear polished shell.
      float a=length(n.xy);
      float time=clock*.31;
      float rim=pow(1.-sat(dot(n,v)),2.);
      vec2 uv=n.xy*(1.+.48*a*a);
      vec2 drift=vec2(cos(time),sin(time*.83));
      float f=noise(uv*1.85+drift);
      float g=noise(uv*3.2-1.4*drift+1.48*f);
      float flow=1.46*f+.54*g+.09*noise(uv*8.+g+drift);
      float filaments=pow(.5+.5*cos(10.5*flow+uv.y*4.-time*1.7),7.);
      float hot=beam(n,vec3(.38,-.62,.84),3.7);
      float power=sat(.23+.51*hot+.17*flow+.045*sin(time*3.)+.24*a*a);
      vec3 c=mix(vec3(.46,.035,.004),vec3(1.28,.28,.012),power);
      c+=vec3(.34,.40,.051)*hot+vec3(.115,.118,.019)*filaments*(.3+hot);
      c+=vec3(1.,.75,.24)*pow(a,5.)*.77;
      c+=vec3(.86,.77,.39)*strip(a-.945,.005,.016)*.61;
      c+=studio(r)*(.052+.31*rim);
      c+=vec3(1.,.95,.82)*(.84*beam(r,vec3(-.62,.83,.45),46.)+
         .44*beam(r,vec3(-.68,.66,.53),170.));
      return c;
    }
    vec3 metal(vec3 n,vec3 v,vec3 r){
      vec3 axis=axes[id];
      float axial=dot(point,axis);
      vec3 radial=normalize(point-axis*axial);
      float inner=sat(-dot(n,radial));
      float side=abs(dot(n,radial));
      float edge=pow(1.-sat(dot(v,n)),3.);
      float u=st.x;
      float y=st.y;
      float q=(length(point-axis*axial)-radius[id])/width[id];
      float flank=smoothstep(.76,.985,side);
      float face=smoothstep(.88,.997,abs(dot(axis,n)));
      float ao=0., shadow=0., blocked=0.;
      for(int j=0;j<3;j++){
        if(j==id) continue;
        float z=abs(dot(point,axes[j]));
        float d=length(point-axes[j]*dot(point,axes[j]))-radius[j];
        float gap=length(max(vec2(abs(d)-width[j],z-depth[j]),vec2(0.)));
        ao+=exp(-gap*9.)*closed[j];
        shadow+=occlusion(point,key,j);
        if(j>id)blocked+=occlusion(point,-normalize(point),j);
      }
      float shine=sat(dot(n,key));
      vec3 env=studio(r);
      float brushCoord=mix(q*.59,y,flank);
      float brush=(noise(vec2(brushCoord*110.,u*38.))-.5)*.052;
      float fresnel=.26*edge;
      vec3 c=(.098+.095*shine+brush+fresnel)*titanium+env*(.69+.27*edge);
      c*=mix(1.,.62,flank);
      float bevel=1.-max(flank,face);
      c+=titanium*bevel*(.185+.32*shine);
      c*=1.-.43*inner;
      c*=1.-.39*sat(shadow);
      c*=1.-.78*sat(ao);
      float warmth=(.86-.56*sat(blocked))*(1.+.043*sin(clock*2.1));
      c+=ember*warmth*(inner*(.44+.86*beam(r,-point,4.))+.18*edge);

      // Engraved scale, inset screws and seams. Derivative filtering keeps
      // the markings stable while the rings turn nearly edge-on.
      float du=max(fwidth(u),.000012);
      float dy=clamp(fwidth(y)*.62,.008,.12);
      float dq=clamp(fwidth(q)*.6,.015,.13);
      float panel=fract(u*6.);
      float seam=stroke(min(panel,1.-panel),.004,du*3.4);
      float groove=stroke(abs(y)-.724,.024,dy)*flank;
      float rail=stroke(abs(q)-.64,.036,dq)*face;
      float minute=fract(u*120.)-.5;
      float major=step(.8,fract(u*24.));
      float tick=stroke(minute,.053+.032*major,du*69.)*stroke(y-.354,.096+.103*major,dy);
      tick*=1.-smoothstep(.004,.009,du);
      float mark=stroke(fract(u*60.)-.5,.1,du*36.)*stroke(q+.27,.14,dq);
      float notch=max(max(rail,groove),max(flank*tick,face*mark*.68));
      c=mix(c,c*.09+vec3(.012),max(notch*.93,seam*.95));
      vec2 bolt=vec2((abs(panel-.5)-.414)*radius[id]*1.047,q*width[id]);
      float dist=length(bolt);
      float aa=clamp(fwidth(dist)*.68,.0009,.004);
      float screw=stroke(dist,.018,aa)*face;
      vec3 screwMetal=mix(vec3(.033),titanium*(.54-.29*bolt.y/.018),stroke(dist,.013,aa));
      screwMetal*=1.-.86*stroke(dist,.006,aa);
      c=mix(c,screwMetal,screw);
      // Ceramic LED channel with an independently travelling light per ring.
      float line=stroke(y+.239,.136,dy)*flank;
      float slot=stroke(panel-.49,.333,du*4.);
      float pulse=pow(.5+.5*cos(TAU*(3.*u-clock*(.37+.07*float(id)))),8.);
      float led=slot*(.27+.73*pulse)+.8*stroke(panel-.095,.022,du*3.);
      c=mix(c,vec3(.017,.014,.019)+env*.07,line);
      c+=vec3(1.42,.32,.024)*line*led;
      c+=vec3(1.,.62,.23)*line*pulse*slot*stroke(y+.239,.05,dy);
      c+=ember*flank*led*.24*strip(y+.239,.133,.27);
      c+=vec3(1.,.44,.085)*rail*stroke(panel-.735,.068,du*3.);
      c+=titanium*flank*.185*stroke(abs(y)-.677,.013,dy);
      // The exposed ends show a central alignment key and two recessed pins.
      if(cap.y>.5){
        float pin=length(vec2(cap.x,1.45*(abs(y)-.49)));
        c=vec3(.115,.13,.16)+env*.45+brush;
        c=mix(c,vec3(.024,.024,.03),stroke(pin,.23,.025));
        c+=titanium*stroke(pin,.138,.02)*(.48+.22*cap.x);
        c=mix(c,ember*.66,stroke(abs(cap.x),.36,.04)*stroke(y,.065,.018));
      }
      // Compress only specular peaks to retain polished edges.
      return min(c,vec3(.82))+.18*(1.-exp(-max(c-.82,vec3(0.))*4.));
    }
    void main(){
      if(visibility<.001)discard;
      vec3 n=normalize(norm),v=normalize(vec3(0.,0.,4.545)-point);
      vec3 r=reflect(-v,n);
      vec3 c=id<0 ? core(n,r,v) : metal(n,v,r);
      pixel=vec4(c+(hash(gl_FragCoord.xy)-.5)*.027,visibility);
    }`;

  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
      console.warn(gl.getShaderInfoLog(shader));
      return fallback();
    }
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    console.warn(gl.getProgramInfoLog(program));
    return fallback();
  }
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  const loc=name=>gl.getUniformLocation(program,name);
  const uniforms=Object.fromEntries(['clock','model','id','framing','spread','arrive','axes[0]','closed'].map(k=>[k,loc(k)]));
  const tau=Math.PI*2;
  function mesh(vertices,indices){
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    function load(target,data){
      gl.bindBuffer(target,gl.createBuffer());
      gl.bufferData(target,data,gl.STATIC_DRAW);
    }
    load(gl.ARRAY_BUFFER,new Float32Array(vertices));
    load(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices));
    for(let i=0;i<3;i++){
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12);
    }
    return {vao,count:indices.length};
  }
  // Six independent arc castings per band, with closed end faces and
  // a slightly crowned body between the rounded polished shoulders.
  function band(radius,width,height,bevel){
    const vertices=[], indices=[], profile=[];
    for(let corner=0;corner<4;corner++){
      const rx=corner===0||corner===3?1:-1, rz=corner<2?1:-1;
      for(let k=0;k<=7;k++){
        const a=(corner+k/7)*tau/4, x=Math.cos(a),z=Math.sin(a);
        profile.push([rx*(width-bevel)+bevel*x,rz*(height-bevel)+bevel*z,x,z]);
      }
      if(corner%2===0) profile.push([0,rz*(height+.0015),0,rz]);
      else profile.push([rx*(width+.002),0,rx,0]);
    }
    const rows=profile.length, steps=48;
    for(let piece=0;piece<6;piece++){
      const base=vertices.length/9;
      for(let j=0;j<=steps;j++){
        const u=(piece+j/steps)/6, x=Math.cos(tau*u),y=Math.sin(tau*u);
        for(let k=0;k<rows;k++){
          const [d,z,n,w]=profile[k];
          vertices.push(x*(radius+d),y*(radius+d),z,x*n,y*n,w,u,z/height,piece);
          if(j){
            const a=base+j*rows+k,b=base+j*rows+(k+1)%rows;
            indices.push(a-rows,a,b,b,b-rows,a-rows);
          }
        }
      }
      for(const end of [0,1]){
        const u=(piece+end)/6, x=Math.cos(tau*u),y=Math.sin(tau*u);
        const pivot=vertices.length/9, sign=end?1:-1;
        const add=(d,z)=>vertices.push(x*(radius+d),y*(radius+d),z,-y*sign,x*sign,0,u,z/height,-piece-1);
        add(0,0);
        profile.forEach(([d,z],j)=>{
          add(d,z);
          const a=pivot+1+j, b=pivot+1+(j+1)%rows;
          indices.push(pivot,end?b:a,end?a:b);
        });
      }
    }
    return mesh(vertices,indices);
  }
  function sphere(){
    const vertices=[],indices=[];
    for(let j=0;j<=128;j++)for(let k=0;k<=64;k++){
      const a=tau*j/128,b=Math.PI*(k/64-.5);
      const x=Math.cos(a)*Math.cos(b), y=Math.sin(a)*Math.cos(b),z=Math.sin(b);
      vertices.push(x*.241,y*.241,z*.241,x,y,z,0,0,0);
      if(j&&k){
        const i=j*65+k;
        indices.push(i-66,i-1,i,i,i-65,i-66);
      }
    }
    return mesh(vertices,indices);
  }
  const rings=[band(.845,.061,.112,.019),band(.64,.065,.09,.017),band(.45,.055,.074,.014)];
  const orb=sphere();
  const identity=[1,0,0,0,1,0,0,0,1];
  const axes=new Float32Array(9);
  const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
  // Apply the yaw and pitch of the whole instrument after each local rotation.
  function rotation(slant,azimuth,spin,x,y){
    const basis=identity.slice();
    function turn(a,b,angle){
      const c=Math.cos(angle), s=Math.sin(angle);
      for(let i=0;i<9;i+=3){
        const p=basis[i+a],q=basis[i+b];
        basis[i+a]=c*p-s*q;
        basis[i+b]=s*p+c*q;
      }
    }
    turn(0,1,spin);turn(1,2,slant);turn(0,1,azimuth);
    turn(2,0,x);turn(1,2,y);
    return basis;
  }

  let visible=false, request=0, previous=0, t=0, entrance=0;
  let x=0,y=0, targetX=0,targetY=0, px=0,py=0, vx=0,vy=0, drag=null;
  let quality=1, avg=16.7, frames=0;
  let stageSize=0, expansion=0;
  const paused=()=>document.body.classList.contains('paused');
  function schedule(){
    if(!request && visible && !document.hidden && canvas.isConnected)request=requestAnimationFrame(draw);
  }
  canvas.onpointerdown=e=>{
    if(drag || e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,at:e.timeStamp};
    canvas.setPointerCapture(e.pointerId);
    vx=vy=0; px=py=0;
  };
  canvas.onpointermove=e=>{
    if(!drag || e.pointerId!==drag.id)return;
    const gain=4.8/stageSize;
    const sx=(e.clientX-drag.x)*gain, sy=(e.clientY-drag.y)*gain;
    const dt=Math.max(.008,(e.timeStamp-drag.at)*.001);
    vx=.44*vx+.56*clamp(sx/dt,-5,5);
    vy=.44*vy+.56*clamp(sy/dt,-5,5);
    targetX+=sx;targetY+=sy;
    drag.x=e.clientX; drag.y=e.clientY;drag.at=e.timeStamp;
    schedule();
  };
  canvas.onlostpointercapture=e=>{
    if(drag && drag.id===e.pointerId){
      if(e.timeStamp-drag.at>85)vx=vy=0;
      drag=null;
    }
  };
  canvas.onpointercancel=()=>{drag=null;vx=vy=0};
  canvas.onkeydown=e=>{
    const steps={ArrowLeft:[-.22,0],ArrowRight:[.22,0],ArrowUp:[0,-.22],ArrowDown:[0,.22]};
    const step=steps[e.key];
    if(!step)return;
    targetX+=step[0]; targetY+=step[1];
    e.preventDefault();schedule();
  };
  landing.addEventListener('pointermove',e=>{
    if(drag || paused() || e.pointerType==='touch')return;
    const rect=stage.getBoundingClientRect();
    px=.24*Math.tanh((e.clientX-rect.left-rect.width/2)*2/rect.width);
    py=.18*Math.tanh((e.clientY-rect.top-rect.height/2)*2/rect.height);
  });
  landing.addEventListener('pointerleave',()=>{px=py=0});
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    previous=0;
    if(visible)schedule();
  }).observe(landing);
  document.addEventListener('visibilitychange',()=>{previous=0;schedule()});
  new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class']});
  new ResizeObserver(()=>{
    stageSize=stage.clientWidth;
    const rect=stage.getBoundingClientRect();
    const width=landing.clientWidth;
    // Fit the whole swept volume, including the loose segments, on narrow phones.
    const margin=Math.min(rect.left+rect.width/2,width-rect.left-rect.width/2);
    expansion=clamp((2*margin/rect.width-.94)/.47,.035,1);
    schedule();
  }).observe(stage);
  function render(part,id,model,progress){
    gl.uniformMatrix3fv(uniforms.model,false,model);
    gl.uniform1i(uniforms.id,id);
    gl.uniform1f(uniforms.arrive,progress);
    gl.bindVertexArray(part.vao);
    gl.drawElements(gl.TRIANGLES,part.count,gl.UNSIGNED_SHORT,0);
  }
  function draw(now){
    request=0;
    if(!visible || !stageSize || !canvas.isConnected || document.hidden || gl.isContextLost())return;
    const freeze=paused();
    const dt=previous?Math.min(.07,(now-previous)*.001):1/60;
    previous=now;
    if(freeze){
      entrance=3;px=py=vx=vy=0;
      x=targetX;y=targetY;
    }else{
      t+=dt; entrance=Math.min(3,entrance+dt);
      if(!drag){
        targetX+=vx*dt;targetY+=vy*dt;
        vx*=Math.exp(-4.6*dt);vy*=Math.exp(-4.6*dt);
      }
      const follow=1-Math.exp(-(drag?21:8)*dt);
      x+=(targetX+px-x)*follow;y+=(targetY+py-y)*follow;
      if(entrance>=3){
        avg+=.055*(dt*1000-avg);
        if(++frames===90){
          if(avg>26)quality=Math.max(.65,quality-.15);
          if(avg<18.5)quality=Math.min(1,quality+.08);
          frames=0;
        }
      }
    }
    // A wider stage is used only while the pieces are separated. Projection
    // is compensated so the resting circumference never changes on resize.
    const framing=entrance<2.86?1.49:1;
    canvas.classList.toggle('assembling',framing>1);
    const pixels=Math.max(1,Math.min(1560,Math.round(stageSize*framing*Math.min(devicePixelRatio*1.35,2)*quality)));
    if(canvas.width!==pixels||canvas.height!==pixels){
      canvas.width=canvas.height=pixels;
      gl.viewport(0,0,pixels,pixels);
    }
    const arrivals=[clamp((entrance-.47)/2.38),clamp((entrance-.24)/2.1),clamp(entrance/1.89)];
    const loose=arrivals.map(k=>(1-k)*(1-k)*(1+2*k));
    const models=[
      rotation(.81+.23*Math.sin(t*.43)+loose[0]*.65,.72+.16*Math.sin(t*.32)-loose[0]*1.5,t*.133+loose[0]*1.7,x,y),
      rotation(-1.02+.3*Math.sin(t*.49)-loose[1]*.41,-.61-t*.195+loose[1]*1.63,-t*.23-loose[1]*1.2,x,y),
      rotation(1.08+.31*Math.cos(t*.57)+loose[2]*.82,.34+t*.325-loose[2]*1.74,t*.38+loose[2]*1.4,x,y)
    ];
    models.forEach((m,i)=>axes.set(m.slice(6),i*3));
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(uniforms.clock,t);
    gl.uniform1f(uniforms.framing,framing);
    gl.uniform1f(uniforms.spread,expansion);
    gl.uniform3fv(uniforms['axes[0]'],axes);
    gl.uniform3fv(uniforms.closed,loose.map(l=>1-l));
    const core=clamp(entrance/1.25);
    render(orb,-1,identity,1-(1-core)**3);
    rings.forEach((part,i)=>render(part,i,models[i],arrivals[i]));
    canvas.classList.add('ready');
    stars.style.transform=freeze?'':'translate3d('+(9*Math.sin(.6*x)+2*Math.sin(.43*t))+'px,'+
      (8*Math.sin(.58*y)+2*Math.cos(.34*t))+'px,0)';
    if(!freeze){
      for(let i=0;i<sparks.length;i++){
        const phase=t*(.19+.025*i)+i*2.4;
        const drift=(1+Math.hypot(vx,vy)*.7)*(4+i*.7)+loose[0]*12;
        sparks[i].style.transform='translate('+Math.cos(phase+x)*drift+'px,'+Math.sin(phase+y)*drift+'px)';
      }
      schedule();
    }
  }
})();
