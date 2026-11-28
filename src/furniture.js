import * as T from 'three';
import { ANGLE, GARAGE_LEVEL, SCALE, wing } from './plan.js';

export function furnish(root, tools, obstacles) {
  const {box:b,cylinder:c,ring,sphere:s,at}=tools;
  const place=(point,angle=0,y=0)=>at(root,point,y,angle);
  function contact(g,w,d){
    const shade=tools.mesh(g,new T.PlaneGeometry(w,d),'contact',0,.019,0,false);
    shade.rotation.x=-Math.PI/2;
  }
  const inWing=(u,v,angle=0,y=0)=>place(wing(u,v),angle-ANGLE,y);
  function blocking(g,w,d,x=0,z=0){
    g.updateWorldMatrix(true,false);
    obstacles.push([[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>{
      const p=g.localToWorld(new T.Vector3(u+x,0,v+z));
      return [p.x,p.z];
    }));
  }
  function legs(g,w,d,height,material,r=.035){
    for(const x of [-w/2,w/2])for(const z of [-d/2,d/2])b(g,material,r,height,r,x,height/2,z,.008);
  }
  function couch(g,width,depth,pillows){
    const base=.24, back=depth/2-.12;
    legs(g,width-.28,depth-.15,.09,'walnut',.05);
    b(g,'upholstery',width,.28,depth,0,base,0,.095);
    b(g,'upholstery',width-.08,.56,.23,0,.61,back,.08);
    const count=Math.round(width/.96), span=(width-.39)/count;
    for(let i=0;i<count;i++){
      const x=(i+.5)*span-(width-.39)/2;
      b(g,'upholstery',span-.025,.129,depth-.28,x,.46,-.105,.055);
      const cushion=b(g,'upholstery',span-.014,.44,.164,x,.696,back-.11,.071);
      cushion.rotation.x=-.1;
    }
    for(const x of [-(width-.18)/2,(width-.18)/2])b(g,'upholstery',.18,.33,depth-.06,x,.51,-.013,.075);
    for(const [x,mat,tilt] of pillows){
      const p=b(g,mat,.43,.43,.113,x,.715,back-.25,.068);
      p.rotation.z=tilt;p.rotation.x=-.22;
    }
    contact(g,width+.24,depth+.21);
    blocking(g,width,depth);
  }
  couch(place([1056,937]),3.36,1.02,[[-1.04,'sage',.24],[.86,'pillow',-.2]]);
  couch(place([1147,832],Math.PI/2),2.15,.99,[[-.61,'pillow',-.22]]);
  const loungeRug=place([999,820]);
  b(loungeRug,'rug',3.82,.013,2.85,0,.008,0,.002);
  const lowTable=place([1000,823]);
  legs(lowTable,1.13,.51,.43,'white',.07);
  b(lowTable,'white',1.33,.075,.7,0,.44,0,.018);
  b(lowTable,'white',1.2,.035,.58,0,.114,0,.01);
  b(lowTable,'walnut',.34,.019,.24,-.21,.488,.035,.012);
  b(lowTable,'pillow',.18,.028,.26,.2,.487,-.12,.008);
  const tray=c(lowTable,'counter',.14,.026,.23,.489,.13,28);
  tray.scale.z=.68;
  contact(lowTable,1.45,.92);
  blocking(lowTable,1.33,.7);

  const hearth=place([923.5,667]);
  for(const x of [-.55,.55])b(hearth,'brick',.22,.89,.13,x,.445,.027,.006);
  b(hearth,'brick',1.32,.21,.13,0,.815,.027,.009);
  b(hearth,'brick',1.42,.065,.36,0,.035,.20,.012);
  b(hearth,'iron',.88,.63,.027,0,.397,.104,.009);
  b(hearth,'black',.78,.52,.025,0,.397,.125);
  for(const x of [-.285,-.19,-.095,0,.095,.19,.285])b(hearth,'charcoal',.009,.486,.011,x,.4,.146);
  for(const t of [-1,1]){
    const log=c(hearth,'bark',.044,.46,t*.071,.196,.16,10);
    log.rotation.z=Math.PI/2+t*.18;
  }
  b(hearth,'black',1.32,.745,.043,0,1.555,.036,.012);
  b(hearth,'screen',1.273,.704,.013,0,1.56,.066,.009);
  blocking(hearth,1.43,.37,0,.18);

  const dining=inWing(-239,265);
  b(dining,'rug',2.84,.014,2.18,0,.008,0);
  const table=inWing(-239,264);
  legs(table,1.54,.70,.73,'stained',.071);
  b(table,'walnut',1.82,.072,.93,0,.755,0,.026);
  b(table,'stained',1.61,.097,.032,0,.678,.416,.008);
  b(table,'stained',1.61,.097,.032,0,.678,-.416,.008);
  b(table,'pillow',1.23,.012,.28,0,.8,0,.013);
  c(table,'ivory',.078,.17,.08,.887,0,18,.093);
  for(const i of [-1,0,1]){
    const stem=c(table,'leaf3',.006,.24,i*.045,1.035,0,8);
    stem.rotation.z=i*.19;
    s(table,'leaf2',.061,i*.067,1.14,.015,1.05,.39,.74);
  }
  contact(table,2.02,1.14);
  blocking(table,1.82,.93);
  function chair(g){
    legs(g,.36,.36,.45,'stained',.037);
    b(g,'stained',.43,.06,.44,0,.447,0,.017);
    b(g,'pillow',.385,.045,.385,0,.495,.018,.019);
    for(const x of [-.177,.177])b(g,'stained',.036,.50,.042,x,.68,-.188,.005);
    b(g,'walnut',.395,.065,.051,0,.936,-.187,.009);
    for(const a of [-.6,.6])b(g,'stained',.031,.395,.023,0,.739,-.19,.003).rotation.z=a;
    blocking(g,.43,.46);
  }
  for(const u of [-275,-206]){
    chair(inWing(u,213));
    chair(inWing(u,315,Math.PI));
  }
  chair(inWing(-320,264,Math.PI/2));
  chair(inWing(-157,264,-Math.PI/2));

  function shaker(g,w,h,front,center,y,mat='white',metal='bronze'){
    b(g,mat,w,h,.026,center,y,front,.004);
    b(g,mat,w-.068,h-.072,.012,center,y,front+.017,.004);
    b(g,'shoe',.011,h-.075,.008,center-w/2+.032,y,front+.022);
    b(g,metal,.076,.009,.018,center+w*.202,y+h*.28,front+.031,.004);
  }
  for(const v of [177,339]){
    const builtin=inWing(-376,v,Math.PI/2);
    b(builtin,'white',.61,2.38,.29,0,1.19,0,.012);
    b(builtin,'shoe',.55,1.24,.033,0,1.52,.159,.005);
    for(const y of [1.01,1.40,1.77,2.15])b(builtin,'white',.55,.025,.255,0,y,.062);
    b(builtin,'white',.021,1.24,.021,0,1.57,.189);
    for(const x of [-.142,.142])shaker(builtin,.27,.70,.163,x,.449);
    b(builtin,'white',.662,.057,.32,0,2.41,.01,.01);
  }

  function cabinet(u0,u1,upper=false){
    const span=(u1-u0)/SCALE, g=inWing((u0+u1)/2,upper?11:18);
    const y=upper?1.876:.455, h=upper?.725:.765, d=upper?.315:.498;
    b(g,'white',span-.012,h,d,0,y,0,.007);
    if(!upper){
      b(g,'shoe',span-.025,.083,d-.062,0,.05,-.022);
      b(g,'counter',span+.012,.039,d+.05,0,.886,.014,.009);
    }
    const panels=Math.max(1,Math.round(span/.41));
    for(let i=0;i<panels;i++)shaker(g,span/panels-.016,h-.055,d/2+.007,(i+.5)*span/panels-span/2,y);
    if(upper)b(g,'white',span+.027,.04,d+.021,0,y+h/2+.018,0,.005);
  }
  for(const [a,z] of [[-312,-261],[-261,-224],[-224,-190],[-190,-164],[-164,-137],[-85,-67]])cabinet(a,z);
  for(const [a,z] of [[-311,-252],[-154,-136],[-85,-67]])cabinet(a,z,true);
  blocking(inWing(-225,18),170/SCALE,.55);
  blocking(inWing(-101,18),68/SCALE,.55);
  function tap(g,x,y,z){
    const arc=ring(g,'chrome',.072,.010,x,y+.116,z+.03);
    arc.rotation.y=Math.PI/2;
    b(g,'chrome',.022,.13,.022,x,y+.058,z-.037,.008);
    c(g,'chrome',.025,.016,x,y+.01,z-.037,16);
  }
  const sink=inWing(-205,19);
  b(sink,'steel',.58,.017,.35,0,.913,0,.017);
  b(sink,'charcoal',.515,.011,.28,0,.924,.012,.022);
  b(sink,'steel',.46,.01,.21,0,.933,.014,.023);
  b(sink,'chrome',.018,.019,.22,0,.942,0,.004);
  tap(sink,0,.922,-.153);

  const range=inWing(-110,18);
  b(range,'steel',.754,.89,.56,0,.45,0,.015);
  b(range,'black',.76,.035,.56,0,.899,0,.009);
  for(const x of [-.17,.17])for(const z of [-.143,.14]){
    c(range,'charcoal',.103,.008,x,.92,z,30);
    const r=ring(range,'steel',.087,.005,x,.927,z);r.rotation.x=Math.PI/2;
  }
  b(range,'steel',.734,.225,.067,0,1.015,-.247,.013);
  for(const x of [-.28,-.135,.135,.28]){
    const knob=c(range,'black',.026,.018,x,1.025,-.2,16);knob.rotation.x=Math.PI/2;
  }
  for(const y of [.39,.667]){
    b(range,'black',.60,.193,.022,0,y,.286,.016);
    b(range,'steel',.61,.027,.043,0,y+.105,.315,.012);
  }
  const micro=inWing(-110,12);
  b(micro,'steel',.755,.396,.36,0,1.743,0,.018);
  b(micro,'screen',.526,.29,.018,-.08,1.743,.183,.015);
  b(micro,'steel',.029,.237,.045,.215,1.75,.202,.013);
  b(micro,'black',.097,.19,.009,.297,1.759,.184,.008);

  const fridge=inWing(-231,123,Math.PI);
  b(fridge,'steel',.727,1.78,.60,0,.89,0,.032);
  for(const x of [-.178,.178]){
    b(fridge,'steel',.346,1.12,.036,x,1.183,.31,.012);
    b(fridge,'chrome',.023,.79,.043,x*.32,1.176,.351,.009);
  }
  b(fridge,'steel',.705,.54,.037,0,.323,.31,.012);
  b(fridge,'chrome',.546,.023,.040,0,.506,.348,.009);
  blocking(fridge,.74,.64);

  function washer(u,mat){
    const g=inWing(u,21);
    b(g,'enamel',.474,.94,.50,0,.47,0,.026);
    b(g,'white',.464,.127,.014,0,.853,.256,.007);
    ring(g,'steel',.166,.030,0,.441,.268);
    const pane=c(g,'washerGlass',.152,.032,0,.441,.27,36);pane.rotation.x=Math.PI/2;
    const dial=c(g,'steel',.041,.030,.142,.862,.27,20);dial.rotation.x=Math.PI/2;
    b(g,'screen',.090,.034,.008,-.134,.866,.267,.005);
    if(mat)b(g,'white',.112,.045,.012,-.127,.809,.265,.008);
    blocking(g,.474,.5);
  }
  washer(-367.5,true);washer(-334.5,false);
  const upper=inWing(-359,132,Math.PI);
  b(upper,'stained',.62,.55,.31,0,1.67,0,.012);
  shaker(upper,.57,.50,.162,0,1.67,'stained');
  const pantry=inWing(-302,141,Math.PI);
  for(const y of [.45,.91,1.36,1.83]){
    b(pantry,'white',.67,.028,.36,0,y,.12);
    for(const x of [-.172,.07,.238]){
      c(pantry,x<0?'ivory':x>.2?'dawn':'sage',.043,.10,x,y+.068,.16,12);
      c(pantry,'bronze',.047,.012,x,y+.122,.16,14);
    }
  }

  function bed(g,style='primary'){
    const frame=style==='primary'?'iron':'stained';
    const blanket=style==='primary'?'sage':'pillow';
    for(const x of [-.725,.725])for(const z of [-.966,.966]){
      c(g,frame,.029,z<0?1.04:.56,x,z<0?.52:.28,z,14);
      s(g,frame,.038,x,z<0?1.063:.573,z);
    }
    for(const z of [-.965,.965]){
      const rail=b(g,frame,1.49,.037,.037,0,z<0?.989:.518,z,.008);
      for(const x of [-.51,-.34,-.17,0,.17,.34,.51])b(g,frame,.016,z<0?.58:.18,.017,x,z<0?.672:.398,z,.004);
    }
    b(g,frame,1.48,.129,1.939,0,.282,0,.012);
    b(g,'sheet',1.44,.181,1.871,0,.419,0,.063);
    b(g,blanket,1.462,.105,1.36,0,.538,.243,.041);
    b(g,blanket,1.476,.185,.306,0,.503,.801,.045);
    b(g,'sheet',1.41,.030,.22,0,.59,-.328,.014);
    for(const x of [-.345,.345])b(g,'pillow',.608,.128,.386,x,.56,-.688,.054).rotation.x=.08;
    contact(g,1.78,2.28);
    blocking(g,1.51,2.00);
  }
  bed(place([1092,249],-Math.PI/2));
  function nightstand(g){
    legs(g,.32,.30,.52,'walnut',.035);
    b(g,'stained',.398,.162,.36,0,.434,0,.015);
    b(g,'walnut',.429,.036,.388,0,.533,0,.01);
    b(g,'bronze',.083,.01,.019,0,.441,.19,.003);
    c(g,'bronze',.084,.025,0,.564,0,18);
    c(g,'bronze',.012,.223,0,.675,0,12);
    c(g,'shade',.088,.137,0,.822,0,26,.128);
    blocking(g,.44,.40);
  }
  nightstand(place([1155,179],-Math.PI/2));
  nightstand(place([1155,318],-Math.PI/2));
  const bedroomRug=place([1059,250],-Math.PI/2);
  b(bedroomRug,'rug',1.94,.011,2.53,0,.008,0);
  bed(place([958,559],Math.PI/2),'guest');
  const desk=place([1157,548],-Math.PI/2);
  legs(desk,.98,.34,.72,'stained',.048);
  b(desk,'walnut',1.10,.055,.48,0,.724,0,.014);
  b(desk,'black',.437,.262,.022,.06,.904,-.148,.008);
  b(desk,'iron',.09,.071,.025,.06,.774,-.15);
  blocking(desk,1.10,.48);

  function clothes(g,span){
    b(g,'white',span,.034,.33,0,1.84,-.055);
    const rail=c(g,'chrome',.012,span-.045,0,1.67,.010,12);
    rail.rotation.z=Math.PI/2;
    const fabrics=['sage','pillow','charcoal','sheet','dawn'];
    for(let i=0;i<6;i++){
      const x=(i-2.5)*span/7;
      b(g,fabrics[i%fabrics.length],.046,.535,.265,x,1.36,.014,.021).rotation.y=(i-2.5)*.022;
    }
  }
  clothes(place([754,180]),2.34);
  clothes(place([1000,648],Math.PI),1.39);
  clothes(place([1109,648],Math.PI),1.39);
  const hallCloset=place([862,613],-Math.PI/2);
  for(const y of [.32,.73,1.14,1.55,1.96])b(hallCloset,'white',.69,.027,.29,0,y,0);

  function vanity(g,w,mat='stained'){
    b(g,mat,w,.763,.43,0,.404,0,.008);
    for(const x of [-w*.275,w*.275])shaker(g,w*.43,.58,.221,x,.409,mat);
    b(g,'ivory',w+.041,.054,.475,0,.802,.019,.015);
    s(g,'ivory',.185,0,.832,.032,1.04,.11,.73);
    s(g,'shoe',.145,0,.841,.035,1.06,.06,.70);
    tap(g,0,.826,-.134);
    b(g,'stained',.61,.60,.03,0,1.44,-.225,.009);
    b(g,'mirror',.537,.528,.011,0,1.44,-.204,.005);
    blocking(g,w+.04,.49);
  }
  function toilet(g){
    b(g,'porcel',.405,.363,.19,0,.664,-.198,.044);
    b(g,'porcel',.421,.042,.219,0,.86,-.198,.021);
    s(g,'porcel',.231,0,.276,.05,.89,1.03,1.19);
    s(g,'porcel',.223,0,.4,.123,.89,.27,1.24);
    s(g,'shoe',.139,0,.441,.121,1,.08,1.24);
    blocking(g,.43,.65,0,.02);
  }
  function tub(g,w=1.51){
    b(g,'ivory',w,.499,.71,0,.25,0,.026);
    b(g,'porcel',w,.075,.73,0,.497,0,.024);
    b(g,'counter',w-.21,.016,.53,0,.539,0,.032);
    b(g,'ivory',w-.255,.009,.477,0,.547,0,.032);
    b(g,'ivory',w,.85,.047,0,.906,-.347,.013);
    for(const x of [-w/2+.026,w/2-.026])b(g,'ivory',.045,.85,.72,x,.906,0,.013);
    b(g,'chrome',w,.017,.019,0,2.066,.31,.008);
    const gathers=12;
    for(let i=0;i<gathers;i++){
      const x=-w/2+.03+i*.032;
      const fold=b(g,'curtain',.044,1.51,.016,x,1.26,.31+Math.sin(i*1.31)*.028,.003);
      fold.rotation.y=Math.sin(i*1.6)*.48;
      const loop=ring(g,'chrome',.021,.003,x,2.032,.31);loop.rotation.y=Math.PI/2;
    }
    b(g,'chrome',.04,.035,.11,w*.32,1.017,-.257,.016);
    blocking(g,w,.725);
  }
  vanity(place([1026,347]),1.16);
  toilet(place([1096,351]));
  tub(place([1155,387],-Math.PI/2),1.52);
  vanity(place([760,316],Math.PI),1.43);
  tub(place([737,264]),1.40);
  toilet(place([670,293],Math.PI/2));

  const workbench=inWing(-457,339,Math.PI,GARAGE_LEVEL);
  legs(workbench,1.65,.44,.92,'ply',.077);
  b(workbench,'ply',1.79,.059,.55,0,.922,0,.012);
  b(workbench,'ply',1.61,.052,.41,0,.236,0,.008);
  b(workbench,'ply',1.61,.647,.033,0,1.286,-.235);
  blocking(workbench,1.79,.55);
  const garageCabinet=inWing(-622,27,0,GARAGE_LEVEL);
  b(garageCabinet,'charcoal',.89,1.75,.53,0,.881,0,.022);
  for(const x of [-.218,.218])shaker(garageCabinet,.424,1.66,.274,x,.886,'charcoal','steel');
  blocking(garageCabinet,.89,.55);
}
