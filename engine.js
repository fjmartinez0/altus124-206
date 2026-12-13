// Standalone WebGL 2 harness for this export profile. Column-major, glTF Y up.
'use strict'
const $=id=>document.getElementById(id),canvas=$('screen'),gl=canvas.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true})
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0), add=(a,b)=>a.map((x,i)=>x+b[i]), scale=(a,s)=>a.map(x=>x*s), norm=a=>scale(a,1/Math.sqrt(dot(a,a))), cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],mul=(a,b)=>I.map((_,i)=>[0,1,2,3].reduce((s,j)=>s+a[j*4+i%4]*b[(i>>2)*4+j],0))
const yUp=([x,y,z])=>[x,z,-y],clamp=(v,m,M)=>Math.max(m,Math.min(M,v))
function matrix({translation:[u,v,w]=[0,0,0],rotation:[x,y,z,r]=[0,0,0,1],scale:[a,b,c]=[1,1,1],matrix}){
return matrix||[(1-2*y*y-2*z*z)*a,(2*x*y+2*z*r)*a,(2*x*z-2*y*r)*a,0,(2*x*y-2*z*r)*b,(1-2*x*x-2*z*z)*b,(2*y*z+2*x*r)*b,0,(2*x*z+2*y*r)*c,(2*y*z-2*x*r)*c,(1-2*x*x-2*y*y)*c,0,u,v,w,1]}
function look(p,d,up){
 const z=scale(norm(d),-1),x=norm(cross(up,z)),y=cross(z,x)
 return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,p),-dot(y,p),-dot(z,p),1]
}
function program(v,f){
 let p=gl.createProgram()
 for(let [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
 let a=gl.createShader(t);gl.shaderSource(a,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(a)
 if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(a));gl.attachShader(p,a)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 return p
}
const shader=program(`
layout(location=0)in vec3 position;layout(location=1)in vec3 normal;layout(location=2)in vec2 uv;
uniform mat4 model,vp;out vec3 P,N;out vec2 U;
void main(){P=(model*vec4(position,1)).xyz;N=mat3(model)*normal;U=uv;gl_Position=vp*vec4(P,1);}`,`
in vec3 P,N;in vec2 U;
uniform vec4 base;uniform vec3 eye,emit;uniform float rough,metal,number,section,glass,glow;
uniform sampler2D col,normalMap,reflection;
uniform vec4 clipSide;
uniform vec2 pixels;uniform float sun;uniform float hour;
uniform bool silver;
uniform bool mapped,bumped,selected,overview;
layout(location=0)out vec4 result;layout(location=1)out vec4 id;
const vec3 warm=vec3(1.,.70,.46);
vec3 source(vec3 n,vec3 a,vec3 v,vec3 pos,vec3 color,float radius){
 vec3 delta=pos-P,l=normalize(delta),h=normalize(l+v);
 float nl=max(0.,dot(n,l)),nh=max(0.,dot(n,h));
 float spec=mix(98.,5.,rough),att=1./(radius+dot(delta,delta));
 vec3 f=mix(vec3(.035),a,metal);
 return color*att*nl*(a*(1.-metal*.65)+f*pow(nh,spec)*(spec*.12+.1));
}
void main(){
 if(P.y>section||dot(vec4(P,1.),clipSide)<-.0001)discard;
 vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
 vec3 v=normalize(eye-P);
 if(dot(n,v)<0.)n=-n;
 if(bumped){
 vec3 dp=dFdx(P),dq=dFdy(P);vec2 t=dFdx(U),u=dFdy(U);
 vec3 T=dp*u.y-dq*t.y,B=dq*t.x-dp*u.x;
 vec2 xy=texture(normalMap,U).rg*2.-1.;
 n=normalize(n+.37*(T*xy.x+B*xy.y)/max(.0000001,max(length(T),length(B))));}
 vec3 a=base.rgb;if(mapped)a*=pow(texture(col,U).rgb,vec3(2.2));
 float fr=pow(1.-abs(dot(n,v)),4.);
 vec3 c=a*(overview?.66+.23*n.y:.335+.08*n.y)*vec3(1.06,.985,.91);
 if(overview)c+=source(n,a,v,vec3(3.,8.,-2.),vec3(34.),1.);
 else{
 float room=1.-smoothstep(3.1,3.8,-P.z),bath=smoothstep(1.52,1.68,P.x)*smoothstep(4.8,5.05,-P.z);
 c+=source(n,a,v,vec3(.98,1.58,.05),vec3(3.7,3.86,4.12)*room,1.18);
 c+=source(n,a,v,vec3(1.17,2.25,-2.33),vec3(1.,.89,.78)*1.08*room,.79);
 c+=source(n,a,v,vec3(2.43,1.24,-.81),warm*.24*room,.15);
 c+=source(n,a,v,vec3(2.30,1.61,-1.42),warm*.18*room,.12);
 c+=source(n,a,v,vec3(1.,2.15,-4.85),vec3(1.,.88,.76)*1.72*(1.-bath),.85);
 c+=source(n,a,v,vec3(.34,1.51,-5.5),warm*.34,.36);
 c+=source(n,a,v,vec3(2.66,2.19,-5.58),vec3(1.,.88,.75)*1.58*bath,.63);
 c+=source(n,a,v,vec3(1.97,1.61,-5.26),warm*.23*bath,.24);}
 c*=vec3(1.13,1.01,.97);
 if(!overview){
 c+=source(n,a,v,vec3(2.47,1.22,-.85),vec3(1.,.55,.29)*.24,.115);
 c+=source(n,a,v,vec3(1.98,1.72,-5.12),vec3(1.,.60,.36)*.19,.145);
 c*=1.-.1*exp(-max(P.y,0.)*14.);
 }
 float day=smoothstep(-.16,.32,sun);
 float pool=exp(-.65*distance(P,vec3(2.3,1.3,-.9)))+exp(-.9*distance(P,vec3(.3,1.3,-5.3)))+exp(-.97*distance(P,vec3(2.1,1.5,-5.2)));
 c*=mix(vec3(.115,.113,.16)+warm*pool*.75,vec3(1.06,.95+.09*sun,.82+.20*sun),day);
 c+=source(n,a,v,vec3(1.+1.6*cos(hour),2.1,.15),vec3(1.,.83,.63)*day*.49,1.2);
 c+=emit*2.2+vec3(.14,.12,.095)*(fr*.4+metal*.75)*(1.-rough);
 if(glow>0.)c+=vec3(.66,.72,.78)*glow;
 if(selected)c=mix(c,vec3(.85,.48,.18),.13+.3*fr);
 c=pow(1.-exp(-1.30*c),vec3(.475));
 if(silver)c=mix(c,texture(reflection,gl_FragCoord.xy/pixels).rgb,.93);
 result=vec4(c,base.a);
 id=vec4(number/255.,0.,0.,1.);
}`)
const post=program(`out vec2 U;void main(){U=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(U*2.-1.,0.,1.);}`,`
in vec2 U;uniform sampler2D colorImage;uniform highp sampler2D depthImage;uniform bool ortho;out vec4 result;
float depth(vec2 p){float d=texture(depthImage,p).r;return ortho?d*60.:1.5/(60.-59.975*d);}
void main(){
 vec3 c=texture(colorImage,U).rgb;float z=depth(U);float occ=0.;
 vec2 r=vec2(textureSize(colorImage,0));
 float a=6.28*fract(sin(dot(gl_FragCoord.xy,vec2(12.991,78.117)))*43758.545);
 for(int i=0;i<20;i++){
 a+=2.4;vec2 s=vec2(cos(a),sin(a))*(1.+float(i)*.67)/r;
 float dz=z-depth(U+s);
 occ+=smoothstep(.003,.022,dz)*(1.-smoothstep(.048,.27,dz));
 }
 vec2 dx=vec2(.66/r.x,0.),dy=vec2(0.,.66/r.y);
 vec3 neighbor=.25*(texture(colorImage,U+dx).rgb+texture(colorImage,U-dx).rgb+texture(colorImage,U+dy).rgb+texture(colorImage,U-dy).rgb);
 result=vec4(mix(c,neighbor,.30)*(1.-occ*.021),1.);
}`)
const uniform=(p,n)=>gl.getUniformLocation(p,n)
const gpu=[], release=()=>{for(const [type,o]of gpu)gl['delete'+type](o);gpu.length=0}
function own(t){let o=gl['create'+t]();gpu.push([t,o]);return o}
let G,M,bin,meshes,states={},choice='',colors={},hide=new Set,overview=false,ceiling=true,cut=false,furniture=true,eye,dir,zoom=1,focus,angles,frame=0,ready=false
const list=(id,items)=>$(id).replaceChildren(...items.map(n=>new Option(n.replace('RT • ','').split(' | ')[0],n)))
function acc(i){
 const a=G.accessors[i],b=G.bufferViews[a.bufferView],C={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType]
 if(b.byteStride)throw Error('Unexpected interleaved buffer')
 return new C(bin,(a.byteOffset||0)+(b.byteOffset||0),a.count*({SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type]))
}
let textures
async function load(){
 ready=false;$('status').hidden=false;$('variant').disabled=true;$('status').textContent='Loading…'
 const path='assets/'+$('variant').value
 $('meta').href=path+'.scene.json'
 let [buf,data]=await Promise.all([fetch(path+'.glb').then(r=>r.arrayBuffer()),fetch($('meta').href).then(r=>r.json())])
 release(); M=data
 const len=new DataView(buf).getUint32(12,true)
 G=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,len)));bin=buf.slice(28+len)
 textures=await Promise.all(G.images?.map(async im=>{
 let b=G.bufferViews[im.bufferView],img=await createImageBitmap(new Blob([bin.slice(b.byteOffset,b.byteOffset+b.byteLength)],{type:im.mimeType}),{colorSpaceConversion:'none'})
 let t=own('Texture');gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);img.close();return t
 })||[])
 meshes=new Map()
 G.meshes.forEach((m,i)=>meshes.set(i,m.primitives.map(p=>{
 const vao=own('VertexArray');gl.bindVertexArray(vao)
 ;['POSITION','NORMAL','TEXCOORD_0'].forEach((n,k)=>{
 const a=p.attributes[n];if(a===undefined)return
 const o=own('Buffer');gl.bindBuffer(gl.ARRAY_BUFFER,o);gl.bufferData(gl.ARRAY_BUFFER,acc(a),gl.STATIC_DRAW)
 gl.vertexAttribPointer(k,k===2?2:3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(k)})
 let el=own('Buffer');gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,el);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,acc(p.indices),gl.STATIC_DRAW)
 return {vao,idx:G.accessors[p.indices],mat:G.materials[p.material]}
 })))
 gl.bindVertexArray(null)
 list('view',Object.keys(M.cameras));list('motion',G.animations.map(a=>a.name))
 list('cut',Object.keys(M.cutaways).filter(n=>n!='ceiling'));list('item',Object.keys(M.items).sort())
 reset();ready=true;$('variant').disabled=false;$('status').hidden=true;go(tab)
}
function reset(){states={};colors={};choice='';furniture=true;hide.clear();ceiling=true;cut=false;select('');if(ready)camera($('view').value)}
function camera(n){
 $('view').value=n
 let c=M.cameras[n];eye=yUp(c.position);dir=norm(yUp(c.direction));overview=!!c.ortho;ceiling=!overview;cut=overview;zoom=1;focus=[1.63,1.12,-3.08];hide.clear()
 if(n==='Dollhouse'){
 const wide=canvas.clientWidth>canvas.clientHeight
 dir=norm(tab===3?[-.62,-.36,-1]:wide?[-1,-.945,-.34]:[-.31,-1.28,-1])
 if(tab===3){ceiling=true;cut=false;focus=[1.75,1.1,-3.14]}
 eye=add(focus,scale(dir,-16))
 }
 if(n==='Kitchen'||n==='Lounge')states['Entry door hinge']=1
 if(n==='Entrance'||n==='Walkthrough'||n==='Dollhouse')states['Entry door hinge']=n==='Entrance'?0:1
 angles=[Math.atan2(dir[0],-dir[2]),Math.asin(dir[1])];draw()
}
function select(n){
 choice=n;$('item').value=n;let d=M.items[n]
 $('swatch').hidden=!d;if(!d){$('measure').textContent='Choose an item or click its surface.';list('finish',[]);return}
 list('finish',d.materials);if(d.controls.length)$('motion').value=d.controls[0]
 measure();draw()
}
function measure(){
 let d=M.items[choice];if(!d)return
 let dim=d.alternateDimensions&&states[d.controls[0]]>.5?d.alternateDimensions:d.dimensions
 $('measure').textContent=d.category+' · X × Y × Z\n'+dim.map(v=>(v*100).toFixed(1)).join(' × ')+' cm'
}
function anim(){
 for(let a of G.animations)for(let ch of a.channels){
 let s=a.samplers[ch.sampler],t=states[a.name]||0,v=acc(s.output),k=acc(s.input),stride=v.length/k.length,i=0
 while(i<k.length-2&&t>=k[i+1])i++
 let f=t===1?1:s.interpolation==='STEP'?0:(t-k[i])/(k[i+1]-k[i])
 let q=Array.from(v.slice(i*stride,i*stride+stride),(x,j)=>x*(1-f)+v[(i+1)*stride+j]*f)
 G.nodes[ch.target.node][ch.target.path]=stride==4?norm(q):q
 }
}
const mirrors={}
let fb,colorID,depthID,pickID,w,h
function target(){
 const ratio=Math.max(1,Math.min(window.devicePixelRatio,1.8,1850/canvas.clientWidth))
 if(w===Math.round(canvas.clientWidth*ratio)&&h===Math.round(canvas.clientHeight*ratio))return
 w=canvas.width=Math.round(canvas.clientWidth*ratio);h=canvas.height=Math.round(canvas.clientHeight*ratio)
 if(fb){[colorID,pickID,depthID].forEach(x=>gl.deleteTexture(x));gl.deleteFramebuffer(fb)}
 fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
 const tex=(att,depth=false)=>{
 let t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,depth?gl.DEPTH_COMPONENT24:gl.RGBA8,w,h)
 for(let a of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,gl.NEAREST)
 for(let a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,att,gl.TEXTURE_2D,t,0);return t}
 colorID=tex(gl.COLOR_ATTACHMENT0);pickID=tex(gl.COLOR_ATTACHMENT1);depthID=tex(gl.DEPTH_ATTACHMENT,true)
 gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1])
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer')
}
function bind(p,n,t,j){gl.activeTexture(gl.TEXTURE0+j);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(uniform(p,n),j)}
const names=()=>Object.keys(M.items),isF=d=>d.category==='Furniture'||d.category==='Decoration'||d.node==='Item | Headboard luminaires'||d.node==='Item | Television'
function draw(){
 if(!ready)return
 target();anim();measure()
 const angle=(+$('time').value/60-6)*Math.PI/12,sun=Math.sin(angle),daylight=clamp((sun+.16)/.48,0,1);const mode=$('view').value,c=M.cameras[mode],plan=mode==='Floor plan',asp=w/h
 let P,up=plan?[0,0,-1]:[0,1,0]
 if(overview){
 let size=zoom*(plan?Math.max(7.38,4.62/asp):asp>1?Math.max(6.45,8.87/asp):Math.max(8.77,6.45/asp))
 if(!plan){
 const right=norm(cross(dir,up)),vertical=cross(right,dir)
 const corners=[]
 for(const d of Object.values(M.items))if(d.category==='Walls')for(const a of d.bounds){
 for(let x of [a.min[0],a.max[0]])for(let y of [a.min[1],a.max[1]])for(let z of [-.12,2.30]){
 const p=[x,z,-y];corners.push([dot(p,right),dot(p,vertical)])
 }}
 const ext=j=>{const a=corners.map(p=>p[j]);return [Math.min(...a),Math.max(...a)]}
 const [l,r]=ext(0),[b,t]=ext(1)
 size=Math.max(size,(r-l)*1.11*zoom/asp,(t-b)*1.10*zoom)
 eye=add(add(scale(right,(l+r)/2),scale(vertical,(b+t)/2)),scale(dir,-16))
 }
 P=[2/(size*asp),0,0,0,0,2/size,0,0,0,0,-2/60,0,0,0,-1,1]
 }else{
 let x=2*c.lens/(36*zoom),y=x*asp
 if(asp>1.65){y=x*1.65;x=y/asp}
 if(asp<1){y=x;x=y/asp}
 P=[x,0,0,0,0,y,0,0,0,0,-60.025/59.975,-1,0,0,-3/59.975,0]
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND)
 gl.clearColor(...(overview?[1,1,1,1]:[.12+.75*daylight,.14+.75*daylight,.21+.72*daylight,1]));gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT)
 gl.clearBufferfv(gl.COLOR,1,[0,0,0,0]);gl.useProgram(shader)
 const u=n=>uniform(shader,n)
 const cameraVP=mul(P,look(eye,dir,up));gl.uniformMatrix4fv(u('vp'),false,cameraVP);gl.uniform3fv(u('eye'),eye);gl.uniform1i(u('overview'),overview);gl.uniform1f(u('hour'),angle);gl.uniform1f(u('sun'),sun)
 let queue=[],labels=names()
 function visit(i,m,tag){
 const o=G.nodes[i];if(o.scale?.[0]<.001)return
 m=mul(m,matrix(o));tag=o.extras?.item||tag
 let d=M.items[tag],plane=d?.cut
 if(d&&(!furniture&&isF(d)||hide.has(plane)||!ceiling&&plane==='ceiling'))return
 let section=50
 if(cut&&d){
 const front=['Studio east','Bath front','Bath east','Chase end','Chase return','Spine','Studio return','Facade projection','Facade solid','Window apron','Window head','Bath lintel']
 if(plan) section=1.15
 else{
 const near=dir[0]<0?['Studio east','Bath east','Spine','Chase end','Bath lintel']:['Long west','Facade west','Entry pier','Studio pier','Pier closure','Chase end']
 near.push(...(dir[2]<0?['Bath front','Chase return','Studio return','Facade projection','Facade solid','Window apron','Window head']:['Bath back','Kitchen back','Entry lintel','Chase return']))
 if(near.includes(plane)){
 if(['Hall mirror','Stone cladding','Basin mirror','Curtains','Shower fittings','Lounge artwork','Headwall','Headboard artwork','Headboard luminaires','Backsplash','Television'].includes(tag))return
 if(d.category==='Walls'){
 m=m.slice();m[5]*=.18;m[13]*=.18
 }else section=.41
 }
 if(tag==='Shower screen')section=.95
 if(tag==='Window'&&dir[2]<0)return
 if(near.includes('Spine')&&tag==='Bath jamb')section=.43
 if(near.includes('Spine')&&tag==='Bath frame head')return
 if(near.includes('Spine')&&tag==='Bath door')section=.4
 if(near.includes('Spine')&&tag==='Skirting')return
 if(tag==='Bath door'&&dir[2]>0)section=.45
 
 if(tag==='Curtains'&&dir[2]<0)return
 }
 if(plan&&d.category==='Walls')section=50
 if(plan&&/Upper |Pantry|Headboard luminaires/.test(tag))return
 }
 if(o.mesh!==undefined)for(let a of meshes.get(o.mesh))queue.push({...a,m,tag,section})
 for(const c of o.children||[])visit(c,m,tag)
 }
 G.scenes[G.scene||0].nodes.forEach(i=>visit(i,I,''))
 queue.sort((a,b)=>(a.mat.alphaMode==='BLEND')-(b.mat.alphaMode==='BLEND'))
 const planes={ 'Hall mirror':[0,1.465,-1], 'Basin mirror':[2,-5.081,-1], 'Wardrobe':[2,-2.482,1] }
 const reflected={}
 function pass(key){
 let vp=cameraVP,side=[0,0,0,1],origin=eye.slice()
 if(key){
 const [axis,k,sign]=planes[key],r=I.slice()
 r[axis*5]=-1;r[12+axis]=2*k;vp=mul(vp,r);origin[axis]=2*k-eye[axis]
 side[axis]=sign;side[3]=-sign*k-.001
 }
 gl.depthMask(true);gl.disable(gl.BLEND);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);gl.clearBufferfv(gl.COLOR,1,[0,0,0,0])
 gl.uniformMatrix4fv(u('vp'),false,vp);gl.uniform4fv(u('clipSide'),side);gl.uniform3fv(u('eye'),origin);gl.uniform2f(u('pixels'),w,h)
 for(const {vao,idx,mat,m,tag,section}of queue){
 const silver=mat.name.includes('Silver')
 if(silver&&key)continue
 const ref=silver&&reflected[tag]
 gl.uniform1i(u('silver'),!!ref);bind(shader,'reflection',ref||null,2)

 let p=mat.pbrMetallicRoughness||{},c=p.baseColorFactor||[1,1,1,1],tex=p.baseColorTexture,normal=mat.normalTexture
 if(mat.alphaMode==='BLEND'){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)}
 if(colors[mat.name]){c=[...colors[mat.name],c[3]];tex=null}
 gl.uniformMatrix4fv(u('model'),false,m);gl.uniform4fv(u('base'),c);gl.uniform3fv(u('emit'),mat.emissiveFactor||[0,0,0])
 if(plan&&cut&&M.items[tag].category==='Walls'){gl.uniform4fv(u('base'),[.041,.033,.025,1]);tex=null}
 gl.uniform1f(u('metal'),p.metallicFactor??1);gl.uniform1f(u('rough'),p.roughnessFactor??1)
 gl.uniform1i(u('selected'),tag===choice&&!!choice);gl.uniform1f(u('section'),section);gl.uniform1f(u('number'),labels.indexOf(tag)+1)
 gl.uniform1f(u('glow'),mat.name.includes('Silver')?.37:0)
 gl.uniform1i(u('mapped'),!!tex);gl.uniform1i(u('bumped'),!!normal)
 bind(shader,'col',tex?textures[G.textures[tex.index].source]:null,0)
 bind(shader,'normalMap',normal?textures[G.textures[normal.index].source]:null,1)
 gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,idx.count,idx.componentType,0)
 }
 if(key){
 const t=mirrors[key]||(mirrors[key]=gl.createTexture())
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,t)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.copyTexImage2D(gl.TEXTURE_2D,0,gl.RGBA,0,0,w,h,0);reflected[key]=t
 }
 }
 if(!overview&&M.variant==='Walnut'){
 for(const key of Object.keys(planes)){
 const [axis,k,sign]=planes[key]
 const c=key==='Wardrobe'?[.2,1.15,-2.48]:key==='Hall mirror'?[1.46,1.12,-4.13]:[1.98,1.5,-5.08]
 if((eye[axis]-k)*sign>.001&&dot(norm(add(c,scale(eye,-1))),dir)>.39&&(key!=='Basin mirror'||eye[0]>1.5)&&queue.some(x=>x.tag===key&&x.mat.name.includes('Silver')))pass(key)
 }}
 pass(null)
 gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindVertexArray(null);gl.useProgram(post)
 gl.uniform1i(uniform(post,'ortho'),overview);bind(post,'colorImage',colorID,0);bind(post,'depthImage',depthID,1);gl.drawArrays(gl.TRIANGLES,0,3)
 syncUI()
 for(let [k,t]of Object.entries({roof:ceiling,furn:furniture,walls:cut,hide:hide.has($('cut').value),sleep:states.Sleeper>.5,desk:states.Dining>.5}))$(k).classList.toggle('active',!!t)
}
const timers={}
function toggle(name){
 let token=timers[name]=Symbol()
 let start=performance.now(),a=states[name]||0,b=a>.5?0:1
 function step(now){
 if(timers[name]!==token||!ready)return
 let f=clamp((now-start)/520,0,1)
 states[name]=a+(b-a)*(f*f*(3-2*f))
 draw();if(f<1)requestAnimationFrame(step)
 }
 requestAnimationFrame(step)
}
function allowed(p){
 let [x,z,y]=p;y=-y;const r=.16
 if(!((x>r&&x<2.57-r&&y>r&&y<3.45-r)||(x>r&&x<1.48-r&&y>3.2&&y<6.38-r)||(x>1.2&&x<3.77-r&&y>5.02+r&&y<6.38-r)))return false
 for(const a of M.collision){
 let d=M.items[a.item],j=M.motions[a.joint],X=x,Y=y
 if(!furniture&&isF(d))continue
 if(j){
 const t=states[j.name]||0
 if(j.kind==='swap'&&!!j.delta!==(t>.5))continue
 if(j.kind==='yaw'){
 let A=-t*j.delta,[u,v]=j.pivot
 X=u+Math.cos(A)*(x-u)-Math.sin(A)*(y-v);Y=v+Math.sin(A)*(x-u)+Math.cos(A)*(y-v)
 }else if(j.kind==='slideY')Y-=t*j.delta
 }
 if(X>a.min[0]-r&&X<a.max[0]+r&&Y>a.min[1]-r&&Y<a.max[1]+r)return false
 }
 return true
}
let press
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);press=[e.clientX,e.clientY,...angles,eye[0],eye[2]]}
canvas.onpointermove=e=>{
 if(!press)return
 let dx=e.clientX-press[0],dy=e.clientY-press[1]
 if(Math.abs(dx)+Math.abs(dy)<4)return
 if($('view').value==='Floor plan'){let k=zoom*Math.max(7.38,4.62*h/w)/canvas.clientHeight;eye=[press[4]-dx*k,12,press[5]-dy*k];draw();return}
 angles=[press[2]+dx*.006,clamp(press[3]-dy*.006,-1.52,overview?-.05:1.52)]
 let [a,b]=angles;dir=[Math.sin(a)*Math.cos(b),Math.sin(b),-Math.cos(a)*Math.cos(b)]
 if(overview)eye=add(focus,scale(dir,-16))
 draw()
}
canvas.onpointerup=e=>{
 if(press&&Math.abs(e.clientX-press[0])+Math.abs(e.clientY-press[1])<4){
 let px=new Uint8Array(4),r=canvas.getBoundingClientRect()
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.readBuffer(gl.COLOR_ATTACHMENT1)
 gl.readPixels(Math.floor((e.clientX-r.left)*w/r.width),h-1-Math.floor((e.clientY-r.top)*h/r.height),1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);const hit=names()[px[0]-1]||'';select(hit);$('panel').hidden=!hit;draw()
 }
 press=null
}
canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.001),.3,1.55);draw()}
window.onkeydown=e=>{
 if(e.key==='Escape'){dismiss();return}
 if($('view').value!=='Walkthrough'||e.target.matches('select,input'))return
 let i='wdsa'.indexOf(e.key.toLowerCase());if(i<0)return
 move(i)
}
function move(i){let a=angles[0]+i*Math.PI/2,p=add(eye,[.086*Math.sin(a),0,-.086*Math.cos(a)])
 if(allowed(p)){eye=p;draw()}
}
$('view').onchange=e=>camera(e.target.value)
$('variant').onchange=()=>load().catch(fail)
$('item').onchange=e=>select(e.target.value)
$('play').onclick=()=>toggle($('motion').value)
$('desk').onclick=()=>toggle('Dining')
$('sleep').onclick=()=>toggle('Sleeper')
$('walls').onclick=()=>{cut=!cut;draw()}
$('roof').onclick=()=>{ceiling=!ceiling;draw()}
$('furn').onclick=()=>{furniture=!furniture;draw()}
$('hide').onclick=()=>{let k=$('cut').value;hide.has(k)?hide.delete(k):hide.add(k);draw()}
$('cut').onchange=draw
$('apply').onclick=()=>{colors[$('finish').value]=$('paint').value.slice(1).match(/../g).map(x=>(parseInt(x,16)/255)**2.2);draw()}
$('restore').onclick=()=>{delete colors[$('finish').value];draw()}
$('reset').onclick=reset;window.onresize=draw
function fail(e){$('status').hidden=false;$('status').textContent=String(e);console.error(e)}
