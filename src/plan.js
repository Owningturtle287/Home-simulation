// Plan coordinates come from the latest upstairs sketch. The 104-unit French
// opening is treated as five feet, so all dimensions remain approximate.
export const SCALE = 104 / (5 * .3048);
export const CEILING = 2.48;
export const GARAGE_LEVEL = -.51;
export const PIVOT = [660, 705];
export const SLOPE = .35;
export const ANGLE = -Math.atan(SLOPE);
const cos = Math.cos(ANGLE), sin = Math.sin(ANGLE);
export const wing = (x, z) => [684 + x * cos - z * sin, 658 + x * sin + z * cos];
export const world = ([x,z]) => [(x-PIVOT[0])/SCALE, (z-PIVOT[1])/SCALE];
export const drawing = (x,z) => [x*SCALE+PIVOT[0],z*SCALE+PIVOT[1]];
export const rect = (x,z,w,d) => [[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
const local = (coordinates) => coordinates.map(([x,z])=>wing(x,z));
const diagonal = (x) => [x,928+(1035-x)*SLOPE];
export const fireplace = { x:878, z:662, width:91 };
export const bend = diagonal(878+91/2-104/5);
const turn = [654,890];
const run = (diagonal(turn[0])[1]-turn[1])/(1+SLOPE*SLOPE);
const frenchEnd = [turn[0]+run*SLOPE,turn[1]+run];
const kitchenTop = -30 / cos;
const kitchenBottom = kitchenTop-146*SLOPE;
const wingDepth = (diagonal(684)[1]-658)*cos;
const diningEdge = wing(-387,wingDepth);
const diningStart = wing(-387,146);

export const outline = [[654,168],[1186,168],[1186,bend[1]],bend,diningEdge,wing(-690,wingDepth),wing(-690,0),wing(kitchenTop,0)];
export const rooms = [
  { id:'living', name:'Living room', shape:[[654,662],[1186,662],[1186,bend[1]],bend,frenchEnd,turn], at:[740,873], look:[1034,780], material:'oak' },
  { id:'dining', name:'Dining room', shape:[diningStart,wing(kitchenBottom,146),turn,frenchEnd,diningEdge], at:wing(-120,194), look:wing(-295,280), material:'oakAngled' },
  { id:'kitchen', name:'Kitchen', shape:local([[-315,0],[kitchenTop,0],[kitchenBottom,146],[-270,146],[-270,93],[-315,39]]), at:wing(-86,65), look:wing(-222,48), material:'oakAngled' },
  { id:'utility', name:'Utility room', shape:local([[-387,0],[-315,0],[-315,39],[-270,93],[-270,146],[-387,146]]), at:wing(-338,70), look:wing(-350,10), material:'utilityTile' },
  { id:'garage', name:'Garage', shape:local(rect(-690,0,303,wingDepth)), at:wing(-466,96), look:wing(-615,204), material:'concrete', level:GARAGE_LEVEL },
  { id:'hall', name:'Hallway', shape:[[654,331],[955,331],[955,443],[766,443],[766,662],[654,662]], at:[712,635], look:[709,399], material:'oak' },
  { id:'primary', name:'Primary bedroom', shape:rect(878,168,308,163), at:[930,306], look:[1118,241], material:'oak' },
  { id:'ensuite', name:'En suite', shape:rect(654,248,224,83), at:[850,282], look:[704,300], material:'oak' },
  { id:'walkin', name:'Walk-in closet', shape:rect(654,168,224,80), at:[835,215], look:[700,211], material:'oak' },
  { id:'guest', name:'Guest bedroom', shape:rect(878,443,308,179), at:[933,468], look:[1130,550], material:'oak' },
  { id:'bath', name:'Guest bath', shape:rect(955,331,231,112), at:[984,386], look:[1147,382], material:'oak' },
  { id:'hall-closet', name:'Hall closet', shape:rect(766,562,112,100), material:'oak' },
  { id:'guest-closet', name:'Built-in closet', shape:rect(940,622,228,40), material:'oak' },
];

// Wall openings are specified as distance along the wall. Window and door
// headers are added by the renderer, with ground-level collision under windows.
export const walls = [];
const wall = (a,b,holes=[],style='paint')=>walls.push({a,b,holes,style});
const w = (x,z,X,Z,holes=[],style)=>wall([x,z],[X,Z],holes,style);
const l = (x,z,X,Z,holes=[],style)=>wall(wing(x,z),wing(X,Z),holes,style);
const door = (from,to,kind='pass',side=1)=>({from,to,kind,side});
const win = (from,to,kind='pair')=>({from,to,kind});
w(654,168,1186,168,[win(377,452,'single')]);
w(1186,168,1186,bend[1],[win(46,156),win(324,427),win(570,681)]);
const flatWindow = (1186-bend[0]-102)/2;
wall(bend,[1186,bend[1]],[win(flatWindow,flatWindow+102)]);
const angledLength = Math.hypot(bend[0]-frenchEnd[0],bend[1]-frenchEnd[1]);
const angleOpening = 116/cos;
wall(frenchEnd,bend,[win((angledLength-angleOpening)/2,(angledLength+angleOpening)/2)]);
wall(diningEdge,frenchEnd,[win((511-diningEdge[0])/cos,(684-diningEdge[0])/cos)]);
l(-690,wingDepth,-387,wingDepth,[],'garage');
l(-690,0,-690,wingDepth,[door(85,285,'overhead')],'garage');
l(-690,0,-387,0,[],'garage');
l(-387,0,kitchenTop,0,[win(4,68,'single'),win(139,228)]);
w(654,168,654,668.5,[win(242,345),door(385,448,'entry',-1)]);
w(654,668.5,654,890,[door(40,97)]);
wall(turn,frenchEnd,[door(8,112,'french',1)]);
w(654,331,1186,331,[door(233,292,'wood',-1)]);
w(654,248,878,248);
w(878,168,878,331,[door(27,72,'wood',-1),door(100,145,'wood',1)]);
w(955,331,955,443,[door(25,87,'wood',-1)],'bath');
w(878,443,1186,443,[door(10,69,'wood',1),door(105,155,'closed')]);
w(878,443,878,662);
w(766,562,766,662,[door(48,92,'wood',1)]);
w(766,562,878,562);
w(766,662,1186,662);
w(878,622,1186,622,[door(70,170,'closet'),door(183,282,'closet')]);
w(940,622,940,662);
w(1168,622,1168,662);
l(-387,0,-387,wingDepth,[door(39,92,'garageEntry',-1)]);
l(-315,0,-315,39);
l(-270,93,-270,146);
l(-387,146,-162,146);
l(-198,96,-198,146);
l(-331,96,-331,146);
l(-331,96,-270,96,[door(6,53,'pantry',-1)]);

export const stairs = {
  basement:rect(766,443,112,119),
  garage:local(rect(-433,39,46,53)),
};
export const stops = rooms.filter(room=>room.at);
export const faces = [
  { id:'living', text:'Fireplace, sectional and the angled window wall.' },
  { id:'dining', text:'French doors, warm wood and built-in cabinets.' },
  { id:'kitchen', text:'White cabinetry, stainless appliances and an open galley.' },
  { id:'utility', text:'Side-by-side laundry under the window and a pantry.' },
  { id:'garage', text:'Concrete floor, exposed framing and steps to the utility room.' },
  { id:'hall', text:'The entry, basement stairs and bedroom junction.' },
  { id:'primary', text:'A sage bedspread, black metal bed and two window walls.' },
  { id:'ensuite', text:'A long vanity and a curtained tub.' },
  { id:'walkin', text:'Open shelving and hanging rails.' },
  { id:'guest', text:'Wood-trimmed windows and a recessed double closet.' },
  { id:'bath', text:'Botanical wallcovering, a beige vanity and a full-width tub.' },
];
export function inside([x,z], poly) {
  let hit = false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++) {
    const [a,b]=poly[i], [c,d]=poly[j];
    if ((b>z)!==(d>z) && x<(c-a)*(z-b)/(d-b)+a) hit=!hit;
  }
  return hit;
}
export const garageLocal = ([x,z]) => {
  const dx=x-684, dz=z-658;
  return [dx*cos+dz*sin, -dx*sin+dz*cos];
};
export function elevation(point) {
  if (inside(point,stairs.garage)) {
    const [u] = garageLocal(point);
    return GARAGE_LEVEL*Math.max(0,Math.min(1,(-387-u)/46));
  }
  return inside(point,rooms[4].shape) ? GARAGE_LEVEL : 0;
}
