import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createHouse } from './house.js';
import { drawing, elevation, faces, inside, outline, rooms, stops, world } from './plan.js';
import './style.css';

const $ = (id) => document.getElementById(id);
const keys = new Set();
const coarse = matchMedia('(pointer: coarse)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const settings={hour:14,daylight:true,fixtures:true,brightness:.65,quality:'auto'};
try {
  const saved=JSON.parse(localStorage.getItem('home-simulation-light')??'{}');
  if(typeof saved.daylight==='boolean') settings.daylight=saved.daylight;
  if(typeof saved.fixtures==='boolean') settings.fixtures=saved.fixtures;
  if(Number.isFinite(saved.hour))settings.hour=clamp(saved.hour,0,23.75);
  if(Number.isFinite(saved.brightness))settings.brightness=clamp(saved.brightness,0,1);
  if(['auto','smooth','high'].includes(saved.quality))settings.quality=saved.quality;
} catch { /* Browsers in private or embedded modes can disable storage. */ }

let renderer, house, walkCamera, overviewCamera, orbit;
let walk=true, x=0, z=0, yaw=0, pitch=0, activeRoom;
let joystick=[0,0], pointer, target, marker, mapPoint, messageTimer;
let deferredInstall;
let framePending=true;

function showMessage(message){
  clearTimeout(messageTimer);
  $('message').textContent=message;$('message').hidden=false;
  messageTimer=setTimeout(()=>{$('message').hidden=true;},5600);
}
function choosePanel(name){
  for(const id of ['map','light','install']){
    $(id+'-panel').hidden=id!==name;
    $(id+'-button').setAttribute('aria-expanded',String(id===name));
  }
}
for(const id of ['map','light','install']){
  $(id+'-button').addEventListener('click',()=>choosePanel($(id+'-panel').hidden?id:null));
  $(id+'-panel').querySelector('.close').addEventListener('click',()=>{
    choosePanel(null);$(id+'-button').focus();
  });
}
$('copy-link').addEventListener('click',async()=>{
  try{
    await navigator.clipboard.writeText(new URL('./',location.href).href);
    $('install-status').textContent='Walkthrough link copied.';
  }catch{
    $('install-status').textContent='Copy this page’s address from your browser’s address bar.';
  }
});
window.addEventListener('beforeinstallprompt',(event)=>{
  event.preventDefault();deferredInstall=event;$('native-install').hidden=false;
});
$('native-install').addEventListener('click',async()=>{
  if(!deferredInstall)return;
  const result=await deferredInstall.prompt();
  if(result?.outcome==='accepted')choosePanel(null);
  deferredInstall=null;$('native-install').hidden=true;
});

function distanceToSegment(px,pz,[[ax,az],[bx,bz]]){
  const dx=bx-ax,dz=bz-az;
  const t=clamp(((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz||1),0,1);
  return (px-ax-t*dx)**2+(pz-az-t*dz)**2;
}
function playable(px,pz){
  const p=drawing(px,pz);
  if(!rooms.some(room=>inside(p,room.shape)))return false;
  if(house.wallsForCollision.some(line=>distanceToSegment(px,pz,line)<.188**2))return false;
  for(const poly of house.furnitureForCollision){
    if(inside([px,pz],poly))return false;
    for(let i=0;i<poly.length;i++)if(distanceToSegment(px,pz,[poly[i],poly[(i+1)%poly.length]])<.115**2)return false;
  }
  return true;
}
function setRoom(room){
  if(room.id===activeRoom?.id)return;
  activeRoom=room;
  $('tour').dataset.room=room.id;
  $('room-title').textContent=room.name;
  $('room-description').textContent=faces.find(face=>face.id===room.id)?.text??'';
  $('rooms').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.room===room.id)));
  $('floor-map').querySelectorAll('[data-room]').forEach(el=>{
    el.classList.toggle('current',el.dataset.room===room.id);
    el.setAttribute('aria-pressed',String(el.dataset.room===room.id));
  });
}
function setMode(next){
  if(!renderer)return;
  walk=next;
  target=null;keys.clear();joystick=[0,0];
  document.body.dataset.mode=walk?'walk':'overview';
  $('walk-mode').setAttribute('aria-pressed',String(walk));
  $('overview-mode').setAttribute('aria-pressed',String(!walk));
  $('joystick').hidden=walk? !coarse.matches:true;
  house.ceiling.visible=walk;
  house.garden.visible=walk;
  house.sunlight.shadow.needsUpdate=true;
  renderer.shadowMap.needsUpdate=true;
  framePending=true;
  orbit.enabled=!walk;
  if(!walk)orbit.update();
}
function jump(room,focus=false){
  if(!house)return;
  const [px,pz]=world(room.at),[tx,tz]=world(room.look);
  x=px;z=pz;
  if(!playable(x,z)){
    let found=false;
    for(let radius=.14;radius<1.55&&!found;radius+=.13){
      for(let i=0;i<20;i++){
        const a=i*Math.PI/10,nx=px+Math.cos(a)*radius,nz=pz+Math.sin(a)*radius;
        if(inside(drawing(nx,nz),room.shape)&&playable(nx,nz)){x=nx;z=nz;found=true;break;}
      }
    }
  }
  yaw=Math.atan2(x-tx,z-tz);pitch=-.055;
  target=null;setMode(true);setRoom(room);
  walkCamera.position.set(x,1.59+elevation(drawing(x,z)),z);
  walkCamera.rotation.set(pitch,yaw,0,'YXZ');
  if(focus&&innerWidth<=740)choosePanel(null);
  if(focus) renderer.domElement.focus({preventScroll:true});
  markPlan();
}
function markPlan(){
  if(!marker)return;
  const [px,pz]=drawing(x,z);
  marker.setAttribute('cx',px);marker.setAttribute('cy',pz);
  mapPoint.setAttribute('x1',px);mapPoint.setAttribute('y1',pz);
  mapPoint.setAttribute('x2',px-Math.sin(yaw)*45);mapPoint.setAttribute('y2',pz-Math.cos(yaw)*45);
}
function makeNavigation(){
  for(const room of stops){
    const b=document.createElement('button');b.type='button';
    b.dataset.room=room.id;b.textContent=room.name;b.setAttribute('aria-pressed','false');
    b.addEventListener('click',()=>jump(room,true));$('rooms').appendChild(b);
  }
  const xy=p=>p.map(a=>a.join(',')).join(' ');
  const short={living:'Living',dining:'Dining',kitchen:'Kitchen',utility:'Utility',garage:'Garage',hall:'Hall',primary:'Primary',ensuite:'En suite',walkin:'Closet',guest:'Guest',bath:'Bath'};
  const labels={living:[893,826],dining:[541,1002],kitchen:[548,753],utility:[403,872],garage:[221,1023],hall:[802,392],primary:[1014,253],ensuite:[763,290],walkin:[767,214],guest:[1025,546],bath:[1062,400]};
  $('floor-map').innerHTML='<svg viewBox="-5 133 1230 1130" role="group" aria-label="Select a room on the upstairs floor plan">'
    +stops.map(r=>'<polygon class="map-room" data-room="'+r.id+'" points="'+xy(r.shape)+'" tabindex="0" role="button" aria-label="Go to '+r.name+'"></polygon>').join('')
    +'<polygon class="map-outline" points="'+xy(outline)+'"></polygon>'
    +stops.map(r=>'<text x="'+labels[r.id][0]+'" y="'+labels[r.id][1]+'">'+short[r.id]+'</text>').join('')
    +'<line class="pos" id="heading" stroke-width="9"></line><circle class="pos" id="position" r="18"></circle></svg>';
  marker=$('position');mapPoint=$('heading');
  $('floor-map').querySelectorAll('[data-room]').forEach(el=>{
    const go=()=>jump(stops.find(room=>room.id===el.dataset.room),true);
    el.addEventListener('click',go);
    el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go();}});
  });
}
function timeText(hour){
  const m=Math.round(hour*60), h=Math.floor(m/60)%24;
  return (h%12||12)+':'+String(m%60).padStart(2,'0')+(h>=12?' PM':' AM');
}
function applySettings(){
  $('clock').value=timeText(settings.hour);
  $('intensity').value=Math.round(settings.brightness*100)+'%';
  $('brightness').disabled=!settings.fixtures;
  document.querySelectorAll('[data-hour]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.hour===settings.hour)));
  house?.lighting(settings);
  if(renderer)renderer.shadowMap.needsUpdate=true;
  framePending=true;
  try{localStorage.setItem('home-simulation-light',JSON.stringify(settings));}catch{}
}
for(const id of Object.keys(settings)){
  const ctl=$(id);
  if(ctl.type==='checkbox')ctl.checked=settings[id];else ctl.value=settings[id];
  ctl.addEventListener('input',()=>{
    settings[id]=ctl.type==='checkbox'?ctl.checked:ctl.type==='range'?+ctl.value:ctl.value;
    applySettings();
    if(id==='quality')resize();
  });
}
document.querySelectorAll('[data-hour]').forEach(b=>b.addEventListener('click',()=>{
  settings.hour=+b.dataset.hour;$('hour').value=settings.hour;applySettings();
}));
$('walk-mode').addEventListener('click',()=>setMode(true));
$('overview-mode').addEventListener('click',()=>setMode(false));
coarse.addEventListener('change',()=>{if(renderer){$('joystick').hidden=!walk||!coarse.matches;resize();}});

const movementKeys=new Set(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright','shift']);
window.addEventListener('keydown',event=>{
  const k=event.key.toLowerCase();
  if(k==='escape'){choosePanel(null);target=null;return;}
  if(event.target.closest('input,select,textarea,button,[role=button]')||event.ctrlKey||event.metaKey||event.altKey)return;
  if(k==='1')setMode(true);
  if(k==='2')setMode(false);
  if(k==='m')choosePanel($('map-panel').hidden?'map':null);
  if(walk&&movementKeys.has(k)){keys.add(k);target=null;event.preventDefault();}
});
window.addEventListener('keyup',event=>keys.delete(event.key.toLowerCase()));
window.addEventListener('blur',()=>{keys.clear();pointer=null;joystick=[0,0];$('joystick').firstElementChild.style.transform='';});

const stick=$('joystick');
function steer(event){
  const rect=stick.getBoundingClientRect(),radius=rect.width*.33;
  const sx=(event.clientX-rect.left-rect.width/2)/radius,sy=(event.clientY-rect.top-rect.height/2)/radius;
  const length=Math.max(1,Math.hypot(sx,sy));
  joystick=[sx/length,sy/length];
  stick.firstElementChild.style.transform='translate('+(joystick[0]*radius)+'px,'+(joystick[1]*radius)+'px)';
}
stick.addEventListener('pointerdown',event=>{
  if(event.button!==0)return;
  stick.setPointerCapture(event.pointerId);target=null;steer(event);
});
stick.addEventListener('pointermove',event=>{if(stick.hasPointerCapture(event.pointerId))steer(event);});
for(const event of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(event,()=>{
  joystick=[0,0];stick.firstElementChild.style.transform='';
});

const ray=new T.Raycaster(), plane=new T.Plane(new T.Vector3(0,1,0),0), hit=new T.Vector3();
function floorHit(event,camera){
  const bounds=renderer.domElement.getBoundingClientRect();
  ray.setFromCamera({x:2*(event.clientX-bounds.left)/bounds.width-1,y:1-2*(event.clientY-bounds.top)/bounds.height},camera);
  plane.constant=walk?-elevation(drawing(x,z)):.035;
  return ray.ray.intersectPlane(plane,hit);
}
function registerLook(canvas){
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||pointer)return;
    if(walk)canvas.setPointerCapture(e.pointerId);
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0,walk};
  });
  canvas.addEventListener('pointermove',e=>{
    if(!pointer||pointer.id!==e.pointerId)return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    pointer.travel+=Math.hypot(dx,dy);
    pointer.x=e.clientX;pointer.y=e.clientY;
    if(walk&&pointer.walk){
      const sensitivity=coarse.matches?.0048:.0035;
      yaw-=dx*sensitivity;pitch=clamp(pitch-dy*sensitivity,-1.26,1.08);
      framePending=true;
      if(pointer.travel>7)target=null;
    }
  });
  canvas.addEventListener('pointerup',e=>{
    if(!pointer||e.pointerId!==pointer.id)return;
    const tap=pointer.travel<8;
    pointer=null;
    if(!tap)return;
    const point=floorHit(e,walk?walkCamera:overviewCamera);
    if(!point)return;
    if(walk&&Math.hypot(point.x-x,point.z-z)<11&&playable(point.x,point.z)){
      target=[point.x,point.z];canvas.focus({preventScroll:true});
    }else if(!walk){
      const selected=stops.find(r=>inside(drawing(point.x,point.z),r.shape));
      if(selected)jump(selected,true);
    }
  });
  for(const event of ['pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(pointer?.id===e.pointerId)pointer=null;});
}
function resize(){
  if(!renderer)return;
  framePending=true;
  const w=$('view').clientWidth,h=$('view').clientHeight, aspect=w/Math.max(1,h);
  const maxRatio=settings.quality==='smooth'?1:settings.quality==='high'?2:coarse.matches?1.24:1.65;
  renderer.setPixelRatio(Math.min(devicePixelRatio,maxRatio));
  renderer.setSize(w,h,false);
  const shadows=settings.quality==='high'||(settings.quality==='auto'&&!coarse.matches);
  if(renderer.shadowMap.enabled!==shadows){renderer.shadowMap.enabled=shadows;renderer.shadowMap.needsUpdate=true;house.sunlight.shadow.needsUpdate=true;}
  walkCamera.aspect=aspect;walkCamera.fov=aspect<.85?80:67;walkCamera.updateProjectionMatrix();
  const radius=10.9/Math.min(1,aspect);
  overviewCamera.left=-radius*aspect;overviewCamera.right=radius*aspect;
  overviewCamera.top=radius;overviewCamera.bottom=-radius;overviewCamera.updateProjectionMatrix();
}
let frameAt=performance.now(), previousPlanUpdate=0;
function loop(now){
  const dt=Math.min(.035,(now-frameAt)/1000);frameAt=now;
  if(walk){
    let right=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'))+joystick[0];
    let ahead=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown'))-joystick[1];
    const n=Math.max(1,Math.hypot(right,ahead));right/=n;ahead/=n;
    let vx=right*Math.cos(yaw)-ahead*Math.sin(yaw),vz=-right*Math.sin(yaw)-ahead*Math.cos(yaw);
    if(target&&!right&&!ahead){
      const tx=target[0]-x,tz=target[1]-z,d=Math.hypot(tx,tz);
      if(d<.08)target=null;
      else {vx=tx/d;vz=tz/d;}
    }
    if(vx||vz){
      const step=dt*(keys.has('shift')?3.0:1.76);
      const oldX=x,oldZ=z;
      if(playable(x+vx*step,z))x+=vx*step;
      if(playable(x,z+vz*step))z+=vz*step;
      if(x!==oldX||z!==oldZ)framePending=true;
      else if(target)target=null;
      const room=rooms.find(r=>inside(drawing(x,z),r.shape));
      if(room)setRoom(room);
    }
    const eye=1.59+elevation(drawing(x,z));
    const currentY=walkCamera.position.y;
    const nextY=reduced.matches||Math.abs(eye-currentY)<.002?eye:T.MathUtils.lerp(currentY,eye,Math.min(1,dt*13));
    if(currentY!==nextY)framePending=true;
    walkCamera.position.set(x,nextY,z);
    walkCamera.rotation.set(pitch,yaw,0,'YXZ');
    if(!$('map-panel').hidden&&now-previousPlanUpdate>80){markPlan();previousPlanUpdate=now;}
  } else orbit.update();
  if(framePending){
    renderer.render(house.scene,walk?walkCamera:overviewCamera);
    framePending=false;
  }
}
function start(){
  try{
    renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.06;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;
    renderer.domElement.tabIndex=0;
    renderer.domElement.setAttribute('aria-label','Walkthrough. Drag to look and use arrow keys or W A S D to move.');
    $('view').appendChild(renderer.domElement);
    renderer.domElement.addEventListener('webglcontextlost',e=>{
      e.preventDefault();renderer.setAnimationLoop(null);
      showMessage('The 3D view lost its graphics context. Reload this page to reopen the walkthrough.');
    });
    house=createHouse(renderer);
    walkCamera=new T.PerspectiveCamera(67,1,.048,90);
    overviewCamera=new T.OrthographicCamera(-13,13,13,-13,.05,110);
    overviewCamera.position.set(15,29,20);
    orbit=new OrbitControls(overviewCamera,renderer.domElement);
    orbit.target.set(-.6,0,.2);
    orbit.enableDamping=!reduced.matches;
    orbit.minZoom=.55;orbit.maxZoom=3.1;orbit.maxPolarAngle=Math.PI/2-.24;
    orbit.minPolarAngle=.06;orbit.enablePan=true;
    orbit.addEventListener('change',()=>{framePending=true;});
    orbit.update();
    makeNavigation();registerLook(renderer.domElement);
    resize();addEventListener('resize',resize);
    applySettings();jump(stops[0]);
    renderer.setAnimationLoop(loop);
    requestAnimationFrame(()=>$('loading').hidden=true);
    if('serviceWorker'in navigator&&import.meta.env.PROD) navigator.serviceWorker.register('./sw.js').catch(()=>{});
  }catch(error){
    console.error(error);$('loading').hidden=true;
    showMessage('The 3D renderer could not start. Try a browser with WebGL 2 enabled.');
    if(!$('floor-map').childElementCount)makeNavigation();
    choosePanel('map');
  }
}
applySettings();
requestAnimationFrame(()=>setTimeout(start,0));
