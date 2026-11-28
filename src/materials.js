import * as T from 'three';

function random(seed) {
  let n = seed;
  return () => {
    n ^= n << 13; n ^= n >>> 17; n ^= n << 5;
    return (n >>> 0) / 4294967296;
  };
}
function texture(size, draw, seed=45) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'),size,random(seed));
  const result = new T.CanvasTexture(canvas);
  result.wrapS = result.wrapT = T.RepeatWrapping;
  result.colorSpace = T.SRGBColorSpace;
  result.anisotropy = 8;
  return result;
}
function noise(ctx,n,r,strength=11) {
  const pixels=ctx.getImageData(0,0,n,n);
  for(let i=0;i<pixels.data.length;i+=4){
    const v=(r()-.5)*strength;
    for(let channel=0;channel<3;channel++) pixels.data[i+channel]+=v;
  }
  ctx.putImageData(pixels,0,0);
}
function wood(ctx,n,r,planks) {
  const rows=planks?16:1, row=n/rows;
  ctx.fillStyle=planks?'#b89b7b':'#76492c'; ctx.fillRect(0,0,n,n);
  for(let j=0;j<rows;j++){
    const y=j*row;
    for(let i=-1;i<4;i++){
      const start=i*n/3+(j*83%n/3);
      const tint=planks? 166+Math.floor(r()*34):107+Math.floor(r()*14);
      ctx.fillStyle=planks?'rgb('+tint+','+(tint-22)+','+(tint-46)+')':'rgb('+(tint+15)+','+(tint-21)+','+(tint-49)+')';
      ctx.fillRect(start,y,n/3,row);
      if(planks){
        ctx.fillStyle='#7c624b'; ctx.fillRect(start,y,.8,row); ctx.fillRect(start,y,n/3,1);
        ctx.fillStyle='rgba(250,224,191,.32)'; ctx.fillRect(start,y+1,n/3,1);
      }
    }
    for(let i=0;i<Math.round(row*2);i++){
      const yy=y+r()*row, stretch=40+r()*195, xx=r()*n;
      ctx.strokeStyle=r()>.54?'rgba(65,37,18,.19)':'rgba(255,229,182,.19)';
      ctx.lineWidth=.35+r()*.75;
      ctx.beginPath();ctx.moveTo(xx,yy);ctx.bezierCurveTo(xx+stretch*.28,yy+(r()-.5)*7,xx+stretch*.7,yy+(r()-.5)*6,xx+stretch,yy);ctx.stroke();
    }
    if(planks&&j%3===1){
      const xx=32+r()*(n-64), yy=y+row*.55;
      for(let k=1;k<=4;k++){
        ctx.strokeStyle='rgba(80,51,30,.12)';ctx.beginPath();ctx.ellipse(xx,yy,k*5,k*.65,.035,0,Math.PI*2);ctx.stroke();
      }
    }
  }
  noise(ctx,n,r,planks?17:11);
}
function textile(color) {
  return texture(256,(ctx,n,r)=>{
    ctx.fillStyle=color;ctx.fillRect(0,0,n,n);noise(ctx,n,r,32);
    for(let a=0;a<n;a+=3){
      ctx.fillStyle='rgba(250,247,234,.12)';ctx.fillRect(a,0,1,n);
      ctx.fillStyle='rgba(35,30,22,.11)';ctx.fillRect(0,a,n,1);
    }
  });
}
function tiles(base,grout,count,brick=false) {
  return texture(256,(ctx,n,r)=>{
    ctx.fillStyle=grout;ctx.fillRect(0,0,n,n);
    const u=n/count,v=brick?u*.5:u;
    for(let j=0;j<n/v;j++){
      for(let i=-1;i<count;i++){
        const x=i*u+(brick&&j%2?u/2:0),y=j*v;
        ctx.fillStyle=base;ctx.fillRect(x+1,y+1,u-2,v-2);
        ctx.fillStyle=r()>.5?'rgba(50,24,10,.12)':'rgba(255,240,222,.13)';
        ctx.fillRect(x+1,y+1,u-2,v-2);
      }
    }
    noise(ctx,n,r,25);
  });
}
function wallpaper() {
  return texture(512,(ctx,n,r)=>{
    ctx.fillStyle='#817c72';ctx.fillRect(0,0,n,n);noise(ctx,n,r,13);
    for(let row=-1;row<5;row++) for(let col=-1;col<5;col++){
      ctx.save();ctx.translate(col*128+(row%2?59:0),row*128+58);
      ctx.rotate((r()-.5)*.9);
      ctx.strokeStyle='#dad2be';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-17,68);ctx.quadraticCurveTo(26,27,-9,-49);ctx.stroke();
      for(let i=0;i<9;i++){
        const a=i%2?1:-1, y=47-i*10;
        ctx.fillStyle=i%3===0?'#bcb7a4':'#e1d9c6';
        ctx.beginPath();ctx.ellipse(a*12,y,16,4,a*.56,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
    }
  });
}
function rug() {
  return texture(512,(ctx,n,r)=>{
    ctx.fillStyle='#d9d0ba';ctx.fillRect(0,0,n,n);
    noise(ctx,n,r,26);
    for(let i=0;i<n;i+=3){
      ctx.fillStyle='rgba(103,91,66,.11)';ctx.fillRect(i,0,1,n);
    }
    for(const gap of [17,24,34,45]){
      ctx.strokeStyle=gap%2?'#a69a80':'#f6efdb';ctx.lineWidth=2.3;
      ctx.strokeRect(gap,gap,n-gap*2,n-gap*2);
    }
    ctx.strokeStyle='rgba(104,93,72,.24)';ctx.lineWidth=2;
    for(let y=63;y<n-52;y+=39) for(let x=68;x<n-52;x+=41){
      ctx.beginPath();ctx.moveTo(x-8,y);ctx.lineTo(x,y-9);ctx.lineTo(x+8,y);ctx.lineTo(x,y+9);ctx.closePath();ctx.stroke();
    }
  });
}
export function createMaterials() {
  const standard = (color,roughness=.78,extra={})=>new T.MeshStandardMaterial({color,roughness,...extra});
  const oak=texture(768,(c,n,r)=>wood(c,n,r,true),507);
  const stained=texture(384,(c,n,r)=>wood(c,n,r,false));
  const concrete=texture(256,(c,n,r)=>{
    c.fillStyle='#9d9b93';c.fillRect(0,0,n,n);noise(c,n,r,32);
    for(let i=0;i<220;i++){c.fillStyle=i%2?'#b0aea1':'#939286';c.fillRect(r()*n,r()*n,r()*3+1,r()*3+1);}
  });
  const linen=textile('#a4a199');
  const shadow=texture(128,(ctx,n)=>{
    const g=ctx.createRadialGradient(n/2,n/2,n*.12,n/2,n/2,n*.49);
    g.addColorStop(0,'rgba(56,43,30,.43)');g.addColorStop(.55,'rgba(56,43,30,.27)');g.addColorStop(1,'rgba(56,43,30,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,n,n);
  });
  return {
    paint:standard('#e9e5da'), ceiling:standard('#f2efe7'), white:standard('#f8f4e9'),
    shoe:standard('#e5e0d4'), charcoal:standard('#2f3231'), black:standard('#252724'),
    bronze:standard('#987956',.32,{metalness:.59}), iron:standard('#252a28',.46,{metalness:.57}),
    steel:standard('#b8bdbe',.29,{metalness:.68}), chrome:standard('#dfe0d4',.2,{metalness:.78}),
    oak:standard('#fff7e9',.67,{map:oak}), oakAngled:standard('#fff7e9',.67,{map:oak}),
    stained:standard('#d9b99f',.55,{map:stained}), walnut:standard('#bb9d77',.51,{map:stained}),
    ply:standard('#d7b17d',.81,{map:stained}),
    concrete:standard('#ddd9d1',.92,{map:concrete}), outside:standard('#afaf9f',.93,{map:concrete}),
    utilityTile:standard('#f4eade',.83,{map:tiles('#beb5a4','#9c927f',4)}),
    brick:standard('#c2a08f',.88,{map:tiles('#914f3d','#c7b29b',5,true)}),
    wallpaper:standard('#e8e4d7',.89,{map:wallpaper()}),
    counter:standard('#e5d1b0',.53), ivory:standard('#e9ddbc',.3), porcel:standard('#f4f2eb',.27),
    upholstery:standard('#e3dfd6',.94,{map:linen}), pillow:standard('#eee8da',.91,{map:textile('#e3d9c6')}),
    sage:standard('#b4c0a7',.94,{map:textile('#a4ad99')}), sheet:standard('#f6f1e5',.94,{map:textile('#ede6d6')}),
    curtain:standard('#f7f1df',.96,{map:textile('#efeadc'),side:T.DoubleSide}),
    rug:standard('#fff8e8',.97,{map:rug()}), grass:standard('#5c674b',1,{map:textile('#9d9c82')}),
    leaf:standard('#59694a',.98,{flatShading:true}), leaf2:standard('#6c7c56',.98,{flatShading:true}),
    leaf3:standard('#3f563b',.97,{flatShading:true}), bark:standard('#645346',.96),
    glass:new T.MeshPhysicalMaterial({color:'#d3e6e9',roughness:.14,metalness:.06,transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide}),
    contact:new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,opacity:.68}),
    screen:standard('#141c21',.46,{metalness:.11}), mirror:standard('#7e9294',.19,{metalness:.68}),
    enamel:standard('#f3f1e8',.4), washerGlass:standard('#273236',.18,{metalness:.35}),
    bulb:standard('#fff0cf',.24,{emissive:'#ffbe70',emissiveIntensity:.25}),
    shade:standard('#f5e6c9',.63,{emissive:'#d39a56',emissiveIntensity:.12}),
    earth:standard('#796950',.94), dawn:standard('#e9bf91',.87), print:standard('#83948b',.9),
  };
}
