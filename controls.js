let tab=1,room='Bedroom'
const buttons=[...$('tabs').children],locations=['Entrance','Bedroom','Lounge','Kitchen','Bathroom']
function dismiss(){$('panel').hidden=true;select('');draw()}
function go(i){
 tab=i
 if(!ready)return
 $('panel').hidden=true;select('')
 buttons.forEach((a,j)=>{a.classList.toggle('active',i===j);a.setAttribute('aria-pressed',i===j)})
 $('rooms').hidden=i!==2;$('pad').hidden=i!==4
 $('hint').textContent=['Drag to pan · Scroll to zoom','Drag to orbit · Scroll to zoom','Drag to look · Scroll to zoom','Drag to orbit · Scroll to zoom','WASD to move · Drag to look'][i]
 camera(['Floor plan','Dollhouse',room,'Dollhouse','Walkthrough'][i])
}
buttons.forEach((a,i)=>a.onclick=()=>go(i))
for(const loc of locations){
 const b=document.createElement('button');b.textContent=loc;b.onclick=()=>{room=loc;go(2)}
 $('rooms').append(b)
}
function syncUI(){
 $('zoom').textContent=Math.round(100/zoom)+'%'
 for(let b of $('rooms').children)b.classList.toggle('active',room===b.textContent)
 $('hide').textContent=hide.has($('cut').value)?'Show':'Hide'
 $('overnight').classList.toggle('active',states.Sleeper>.5)
 $('day').classList.toggle('active',!(states.Sleeper>.5))
 if(choice==='Drop-leaf desk')$('measure').textContent='Tabletop · 74 × 43 cm\nHeight 76 cm · 48 cm from wall'
}
function arrangement(on){
 if(!ready)return
 if(!furniture)furniture=true
 for(let name of ['Sleeper','Dining']){
 const v=states[name]||0
 if((v>.5)!==on)toggle(name)
 else {timers[name]=null;states[name]=Number(on)}
 }
 draw()
}
$('day').onclick=()=>arrangement(false)
$('overnight').onclick=()=>arrangement(true)
$('specs').onclick=()=>{if(!ready)return;if(choice==='Drop-leaf desk'&&!$('panel').hidden)return dismiss();select('Drop-leaf desk');$('panel').hidden=false}
$('tools').onclick=()=>{if($('panel').hidden)$('panel').hidden=false;else dismiss()}
$('close').onclick=dismiss
$('plus').onclick=()=>{zoom=clamp(zoom/1.14,.3,1.55);draw()}
$('minus').onclick=()=>{zoom=clamp(zoom*1.14,.3,1.55);draw()}
$('zoom').onclick=()=>go(tab)
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{document.body.classList.toggle('focus');setTimeout(draw,20)}
}
$('time').oninput=()=>{
 let t=+$('time').value,hr=Math.floor(t/60)
 $('hour').textContent=(hr%12||12)+':'+String(t%60).padStart(2,'0')+(hr>=12?' PM':' AM')
 $('time').style.setProperty('--at',t/14.4+'%')
 draw()
}
$('time').oninput()
$('reset').onclick=()=>{reset();$('time').value=1020;$('time').oninput();go(tab)}
for(const b of $('pad').children){
 let task
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);move(+b.dataset.dir);task=setInterval(()=>move(+b.dataset.dir),65)}
 b.onlostpointercapture=()=>clearInterval(task)
}
let touches=new Map,span
canvas.addEventListener('pointerdown',e=>{
 touches.set(e.pointerId,[e.clientX,e.clientY]);if(touches.size>1){press=null;span=null}
})
canvas.addEventListener('pointermove',e=>{
 if(!touches.has(e.pointerId))return
 touches.set(e.pointerId,[e.clientX,e.clientY])
 if(touches.size===2){
 let [a,b]=touches.values(),d=Math.hypot(a[0]-b[0],a[1]-b[1])
 if(span&&d){zoom=clamp(zoom*span/d,.3,1.55);draw()}span=d
 }
})
canvas.onlostpointercapture=e=>{touches.delete(e.pointerId);press=null}
$('variant').onchange=()=>{for(let k in timers)timers[k]=null;load().catch(fail)}
load().catch(fail)
document.addEventListener('fullscreenchange',()=>{setTimeout(draw,60)})
