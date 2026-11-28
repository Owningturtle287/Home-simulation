import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ANGLE, CEILING, GARAGE_LEVEL, SCALE, outline, rooms, stairs, walls, wing, world } from './plan.js';
import { workshop, batch } from './geometry.js';
import { createMaterials } from './materials.js';
import { furnish } from './furniture.js';

const wallThickness=.103;
const doorHeight=2.035;
const mix=(a,b,t)=>a+(b-a)*t;

export function createHouse(renderer){
  const scene=new T.Scene();
  const structure=new T.Group(), ceiling=new T.Group(), garden=new T.Group();
  scene.add(structure,ceiling,garden);
  const pmrem=new T.PMREMGenerator(renderer), environment=new RoomEnvironment();
  const reflection=pmrem.fromScene(environment,.16);
  scene.environment=reflection.texture;scene.environmentIntensity=.23;
  environment.dispose();pmrem.dispose();

  const materials=createMaterials();
  const tools=workshop(materials);
  const {box:b,cylinder:c,sphere:s,at,surface}=tools;
  const wallsForCollision=[], furnitureForCollision=[];

  function sectionalWall(def){
    const {a,b:end,holes,style}=def;
    const [x,z]=world(a), [X,Z]=world(end);
    const length=Math.hypot(X-x,Z-z), yaw=-Math.atan2(Z-z,X-x);
    const g=at(structure,a,0,yaw);
    const exteriorGarage=style==='garage';
    const lower=exteriorGarage?GARAGE_LEVEL:0;
    const openEnd=style==='garage'?2.19:doorHeight;
    function collide(from,to){
      wallsForCollision.push([[mix(x,X,from/length),mix(z,Z,from/length)],[mix(x,X,to/length),mix(z,Z,to/length)]]);
    }
    function plaster(from,to,bottom,top){
      if(to-from<.006||top-bottom<.006)return;
      b(g,exteriorGarage?'ply':'paint',to-from,top-bottom,wallThickness,(from+to)/2,(bottom+top)/2,0);
    }
    function base(from,to){
      if(to-from<.006)return;
      if(exteriorGarage){
        for(let u=from+.076;u<to-.04;u+=.415)b(g,'ply',.038,CEILING-lower,.066,u,(CEILING+lower)/2,.066);
        return;
      }
      for(const z0 of [-.061,.061]){
        b(g,'white',to-from,.092,.020,(from+to)/2,.046,z0,.004);
        b(g,'shoe',to-from,.023,.028,(from+to)/2,.016,z0,.005);
      }
    }
    function windowFrame(from,to,kind,bottom,top){
      const u=(from+to)/2,w=to-from,h=top-bottom,y=(top+bottom)/2;
      for(const z0 of [-.063,.063]){
        for(const x0 of [from+.018,to-.018])b(g,'white',.048,h+.045,.030,x0,y,z0,.004);
        for(const y0 of [bottom+.019,top-.019])b(g,'white',w+.035,.044,.030,u,y0,z0,.004);
      }
      b(g,'white',w+.11,.042,.185,u,bottom+.009,.012,.006);
      b(g,'glass',w-.084,h-.067,.010,u,y,0);
      b(g,'white',w-.04,.034,.072,u,y,0,.003);
      if(kind==='pair')b(g,'white',.041,h-.05,.082,u,y,0,.004);
    }
    function jamb(from,to,mat){
      const w=to-from, x=(from+to)/2;
      for(const z0 of [-.066,.066]){
        for(const x0 of [from-.017,to+.017])b(g,mat,.053,doorHeight+.06,.034,x0,doorHeight/2+.02,z0,.004);
        b(g,mat,w+.095,.053,.035,x,doorHeight+.018,z0,.004);
      }
      for(const x0 of [from+.007,to-.007])b(g,mat,.018,doorHeight,.105,x0,doorHeight/2,0,.002);
    }
    function leaf(width,mat,glazed=false){
      const d=new T.Group();
      if(glazed){
        const jambWidth=.075;
        for(const x0 of [jambWidth/2,width-jambWidth/2])b(d,mat,jambWidth,doorHeight-.026,.045,x0,doorHeight/2,0,.005);
        for(const y0 of [.075,doorHeight-.057])b(d,mat,width,.094,.045,width/2,y0,0,.006);
        b(d,'glass',width-2*jambWidth,doorHeight-.21,.012,width/2,doorHeight/2,0);
        for(let i=1;i<=6;i++)b(d,mat,width-2*jambWidth,.020,.039,width/2,.12+i*.255,0,.002);
        for(const x0 of [width*.34,width*.66])b(d,mat,.019,doorHeight-.132,.04,x0,doorHeight/2,0,.002);
      } else {
        b(d,mat,width,doorHeight-.028,.039,width/2,doorHeight/2,0,.005);
        const panels=mat==='white'?4:6;
        for(let i=0;i<panels;i++){
          const y=.23+i*(1.60/panels);
          for(const z0 of [-.024,.024]){
            b(d,mat,width-.130,.187,.009,width/2,y,z0,.006);
            b(d,mat,width-.185,.135,.010,width/2,y,z0*1.22,.004);
          }
        }
      }
      for(const z0 of [-.04,.04])s(d,mat==='white'?'steel':'bronze',.025,width-.061,.925,z0);
      return d;
    }
    function opening(h,from,to){
      const kind=h.kind,w=to-from;
      if(kind==='overhead'){
        const bottom=GARAGE_LEVEL;
        b(g,'white',w,openEnd-bottom,.065,(from+to)/2,(bottom+openEnd)/2,0);
        for(let row=0;row<5;row++){
          const y=bottom+(openEnd-bottom)*(row+.5)/5;
          b(g,'shoe',w-.055,.015,.025,(from+to)/2,y-.239,.038);
          for(let col=0;col<4;col++){
            const u=from+(col+.5)*w/4;
            b(g,'shoe',w/4-.077,.29,.015,u,y,.04,.012);
          }
        }
        collide(from,to);return;
      }
      if(kind==='pass'){
        for(const x0 of [from+.007,to-.007])b(g,'paint',.018,doorHeight,.105,x0,doorHeight/2,0);
        return;
      }
      const trim=['wood','closet','french','closed','pantry'].includes(kind)?'stained':'white';
      jamb(from,to,trim);
      const closed=['entry','closed','pantry'].includes(kind);
      if(kind==='closet'||kind==='french'){
        const half=w/2-.025, glazed=kind==='french';
        const left=leaf(half,trim,glazed), right=leaf(half,trim,glazed);
        left.position.x=from+.012;right.position.x=to-.012;
        const bend=glazed?1.47:.34;
        left.rotation.y=-bend;right.rotation.y=Math.PI+bend;
        left.position.z=right.position.z=glazed?.043:-.027;
        g.add(left,right);
        if(!glazed)collide(from,to);
      }else{
        const v=leaf(w-.034,trim);
        const reverse=h.side<0;
        v.position.x=reverse?to-.015:from+.015;
        v.rotation.y=(reverse?Math.PI:0)+(closed?0:reverse?-1.43:-1.45);
        v.position.z=closed?-.005:.036;
        if(kind==='garageEntry')v.position.y=-.015;
        g.add(v);
        if(closed)collide(from,to);
      }
    }
    let pos=0;
    for(const h of holes){
      const from=h.from/SCALE,to=h.to/SCALE;
      plaster(pos,from,lower,CEILING);base(pos,from);collide(pos,from);
      if(h.kind==='single'||h.kind==='pair'){
        const sill=.94,header=2.03;
        plaster(from,to,lower,sill);plaster(from,to,header,CEILING);base(from,to);collide(from,to);
        windowFrame(from,to,h.kind,sill,header);
      }else{
        plaster(from,to,openEnd,CEILING);
        opening(h,from,to);
      }
      pos=to;
    }
    plaster(pos,length,lower,CEILING);base(pos,length);collide(pos,length);
  }
  walls.forEach(sectionalWall);
  for(const room of rooms){
    surface(structure,room.material,room.shape,room.level??0,['oakAngled','utilityTile','concrete'].includes(room.material));
  }
  surface(ceiling,'ceiling',outline,CEILING,false,true);
  surface(ceiling,'ceiling',outline,CEILING+.019);
  const railColor='stained';
  const handrail=at(structure,[766,445]);
  const railLength=116/SCALE;
  for(let i=0;i<=12;i++){
    const z=i*railLength/12;
    const post=i===0||i===12?.09:.027;
    b(handrail,i===0||i===12?railColor:'white',post,.872,post,0,.436,z,.003);
  }
  b(handrail,railColor,.084,.066,railLength+.105,0,.893,railLength/2,.012);
  b(handrail,'white',.058,.065,railLength,0,.069,railLength/2);
  wallsForCollision.push([world([766,443]),world([766,562])],[world([766,446]),world([878,446])]);
  const basement=at(structure,[822,443]);
  for(let i=0;i<10;i++){
    const d=119/SCALE/10, y=-.17*(i+1);
    b(basement,'stained',1.59,.057,d,0,y-.029,(i+.5)*d,.003);
    b(basement,'paint',1.59,.164,.023,0,y+.051,i*d);
  }
  b(basement,'paint',.083,1.8,1.73,-.77,-.91,.89);
  b(basement,'paint',.083,1.8,1.73,.78,-.91,.89);
  b(basement,'charcoal',1.60,.05,.64,0,-1.72,1.55);

  const garageSteps=at(structure,wing(-387,65.5),0,-ANGLE);
  for(let i=0;i<3;i++){
    const d=46/SCALE/3;
    b(garageSteps,'ply',d,.51-i*.17,53/SCALE,-(i+.5)*d,-(.51+i*.17)/2,0,.006);
  }
  const garageRail=at(structure,wing(-387,40),0,-ANGLE);
  for(let i=0;i<3;i++)b(garageRail,'stained',.055,.83,.055,-i*.33,.41-i*.17,0,.004);
  b(garageRail,'stained',.805,.057,.065,-.33,.67,0,.01).rotation.z=.475;
  for(const z of [39,92])wallsForCollision.push([world(wing(-435,z)),world(wing(-387,z))]);

  // Tiled surrounds and a botanical paper frieze match the guest bath.
  function paper(a,end){
    const [x,z]=world(a),[X,Z]=world(end);
    const g=at(structure,a,0,-Math.atan2(Z-z,X-x)), len=Math.hypot(X-x,Z-z);
    b(g,'wallpaper',len,1.54,.010,len/2,1.708,.059);
    b(g,'white',len,.053,.027,len/2,.963,.066,.004);
  }
  paper([958,331],[1184,331]);paper([1184,443],[1035,443]);paper([1186,333],[1186,441]);
  paper([955,356],[955,332]);paper([955,442],[955,418]);

  furnish(structure,tools,furnitureForCollision);

  const lampRefs=[];
  function light(point,y,power=13){
    const lamp=new T.PointLight('#ffd8a1',power,7,2);
    const [x,z]=world(point);lamp.position.set(x,y,z);scene.add(lamp);lampRefs.push({lamp,power});
  }
  function ceilingDome(point,power){
    const g=at(ceiling,point);
    c(g,'bronze',.112,.046,0,2.425,0,24);
    s(g,'shade',.105,0,2.37,0,1,.5,1);
    if(power)light(point,2.26,power);
  }
  for(const [pt,brightness] of [[[718,427],12],[[1030,246],27],[[1024,533],25],[[1065,385],16],[[775,291],13],[[762,208],12]])ceilingDome(pt,brightness);
  ceilingDome(wing(-343,80),15);
  ceilingDome(wing(-562,164),35);
  const kitchenLamp=at(ceiling,wing(-154,73),0,-ANGLE);
  b(kitchenLamp,'white',.95,.068,.218,0,2.42,0,.025);
  b(kitchenLamp,'shade',.83,.027,.146,0,2.378,0,.014);
  light(wing(-155,73),2.25,49);
  const fan=at(ceiling,[977,816]);
  c(fan,'bronze',.088,.054,0,2.451,0,24);
  c(fan,'iron',.023,.13,0,2.371,0);
  c(fan,'bronze',.13,.078,0,2.279,0,24);
  for(let j=0;j<5;j++){
    const blade=new T.Group();blade.rotation.y=j*2*Math.PI/5;fan.add(blade);
    b(blade,'walnut',.57,.023,.125,.38,2.273,0,.011);
  }
  s(fan,'shade',.103,0,2.205,0,1,.55,1);
  light([977,816],2.16,63);
  const chandelier=at(ceiling,wing(-239,265),0,-ANGLE);
  c(chandelier,'bronze',.083,.035,0,2.445,0,24);
  c(chandelier,'bronze',.013,.42,0,2.22,0);
  c(chandelier,'bronze',.07,.093,0,2.005,0,24);
  for(let i=0;i<4;i++){
    const arm=new T.Group();arm.rotation.y=i*Math.PI/2+Math.PI/4;chandelier.add(arm);
    b(arm,'bronze',.30,.015,.015,.145,2.009,0,.005);
    c(arm,'bronze',.013,.106,.30,2.06,0);
    c(arm,'shade',.065,.139,.30,2.172,0,26,.104);
  }
  light(wing(-239,265),1.98,43);

  // Directional sunlight penetrates the window openings. Local fills model
  // diffuse window light and can be independently turned off.
  const sunlight=new T.DirectionalLight('#ffe1af',2.25);
  sunlight.target.position.set(0,.4,.7);
  sunlight.castShadow=true;
  sunlight.shadow.mapSize.set(2048,2048);
  sunlight.shadow.camera.left=-15;sunlight.shadow.camera.right=15;
  sunlight.shadow.camera.top=15;sunlight.shadow.camera.bottom=-15;
  sunlight.shadow.camera.near=.5;sunlight.shadow.camera.far=55;
  sunlight.shadow.normalBias=.035;sunlight.shadow.bias=-.00013;
  sunlight.shadow.radius=3;
  scene.add(sunlight,sunlight.target);
  const ambient=new T.HemisphereLight('#e7f4ff','#b18c64',1);
  scene.add(ambient);
  const windows=[
    [[1070,947],37],[[1160,390],28],[[1090,206],22],[[1157,535],26],
    [wing(-211,24),29],[wing(-234,343),35],[wing(-352,19),17],[[682,472],19]
  ].map(([pos,power])=>{
    const lamp=new T.PointLight('#fff4e5',power,6.6,2);
    const [x,z]=world(pos);lamp.position.set(x,1.70,z);scene.add(lamp);return {lamp,power};
  });
  const distant=new T.Color('#b6cbd0');
  scene.background=distant;
  scene.fog=new T.Fog('#b6cbd0',29,71);
  surface(garden,'grass',[[-3300,-3300],[3900,-3300],[3900,3900],[-3300,3900]],-.60);
  const drive=at(garden,wing(-779,186),-.595,-ANGLE);
  b(drive,'outside',3.9,.035,3.52,0,0,0,.018);
  for(const side of [-1,1])for(let i=0;i<13;i++){
    const z=194+i*91, x=side===1?1450+Math.sin(i*4)*125:133-Math.sin(i*4)*170;
    const tree=at(garden,[x,z],-.59);
    c(tree,'bark',.097,2.55,0,1.275,0,8,.16);
    for(let j=0;j<5;j++){
      const a=j*2.4, radius=.76+.31*Math.sin(i+j), h=2.05+.32*j+(i%4)*.22;
      const blob=new T.IcosahedronGeometry(radius,1);
      tools.mesh(tree,blob,['leaf','leaf2','leaf3'][j%3],Math.cos(a)*.46,h,Math.sin(a)*.45,false);
    }
  }
  for(let i=0;i<7;i++){
    const plant=at(garden,[447+i*145,1354+Math.sin(i*20)*63],-.59);
    for(let j=0;j<3;j++)tools.mesh(plant,new T.IcosahedronGeometry(.44+(j%2)*.15,1),'leaf2',(j-1)*.34,.42,(j%2)*.23,false);
  }
  batch(structure);batch(ceiling);batch(garden);
  return {
    scene,ceiling,garden,materials,ambient,sunlight,windows,lampRefs,
    wallsForCollision,furnitureForCollision,
    lighting({hour,daylight,fixtures,brightness}){
      const phase=Math.PI*(hour-6)/12;
      const altitude=Math.max(0,Math.sin(phase));
      const direct=daylight?altitude:0;
      const day=daylight?Math.pow(altitude,.64):0;
      const warm=1-Math.min(1,altitude*2.5);
      const skyNight=new T.Color('#243343'),skyDay=new T.Color('#b8ced8'),skyDusk=new T.Color('#e2ac87');
      skyDay.lerp(skyDusk,warm*.43);
      distant.copy(skyNight).lerp(skyDay,day);
      scene.fog.color.copy(distant);
      sunlight.position.set(-16*Math.cos(phase),4+altitude*18,2+Math.sin(phase*.72)*14);
      sunlight.intensity=direct*2.25;
      sunlight.visible=direct>.016;
      sunlight.color.set('#fff3de').lerp(new T.Color('#ffad6d'),warm*.64);
      ambient.color.set('#dae5ff').lerp(new T.Color('#edf5ff'),day);
      ambient.groundColor.set(fixtures?'#c7a47a':'#8b8b7b');
      ambient.intensity=.21+day*.70+(fixtures?brightness*.16:0);
      scene.environmentIntensity=.08+day*.19+(fixtures?brightness*.05:0);
      windows.forEach(({lamp,power})=>{
        lamp.intensity=power*day*.48;lamp.visible=day>.015;
        lamp.color.set('#e3efff').lerp(new T.Color('#ffbe87'),warm*.52);
      });
      lampRefs.forEach(({lamp,power})=>{lamp.visible=fixtures&&brightness>0;lamp.intensity=power*brightness*.57;});
      materials.bulb.emissiveIntensity=fixtures?brightness*.72:0;
      materials.shade.emissiveIntensity=fixtures?brightness*.45:0;
      sunlight.shadow.needsUpdate=true;
    }
  };
}
