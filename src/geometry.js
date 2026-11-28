import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { world, garageLocal, SCALE } from './plan.js';

export function workshop(materials) {
  function mesh(parent,geometry,material,x,y,z,cast=true) {
    const object=new T.Mesh(geometry,materials[material]??material);
    object.position.set(x,y,z);
    object.castShadow=cast&&!object.material.transparent;
    object.receiveShadow=!object.material.transparent;
    parent.add(object);
    return object;
  }
  function box(parent,mat,w,h,d,x=0,y=0,z=0,r=0) {
    const radius=Math.min(r,w/3,h/3,d/3);
    return mesh(parent,radius>0?new RoundedBoxGeometry(w,h,d,2,radius):new T.BoxGeometry(w,h,d),mat,x,y,z);
  }
  function cylinder(parent,mat,r,h,x=0,y=0,z=0,segments=18,bottom=r) {
    return mesh(parent,new T.CylinderGeometry(r,bottom,h,segments),mat,x,y,z);
  }
  function ring(parent,mat,r,t,x,y,z) {
    return mesh(parent,new T.TorusGeometry(r,t,9,40),mat,x,y,z);
  }
  function sphere(parent,mat,r,x,y,z,sx=1,sy=1,sz=1) {
    const o=mesh(parent,new T.SphereGeometry(r,15,10),mat,x,y,z);
    o.scale.set(sx,sy,sz);return o;
  }
  function at(parent,point,y=0,rotation=0) {
    const [x,z]=world(point), group=new T.Group();
    group.position.set(x,y,z);group.rotation.y=rotation;parent.add(group);return group;
  }
  function surface(parent,mat,poly,y,angled=false,down=false) {
    const form=new T.Shape(poly.map(p=>{const [x,z]=world(p);return new T.Vector2(x,-z);}));
    const g=new T.ShapeGeometry(form);
    const uv=g.attributes.uv,positions=g.attributes.position;
    for(let i=0;i<positions.count;i++){
      const x=positions.getX(i),z=-positions.getY(i);
      if(angled){
        const [u,v]=garageLocal([x*SCALE+660,z*SCALE+705]);
        uv.setXY(i,u/SCALE/3,v/SCALE/3);
      } else uv.setXY(i,x/3,z/3);
    }
    g.rotateX(-Math.PI/2);
    if(down){
      const ix=g.index;
      for(let i=0;i<ix.count;i+=3){const b=ix.getX(i+1);ix.setX(i+1,ix.getX(i+2));ix.setX(i+2,b);}
      g.computeVertexNormals();
    }
    return mesh(parent,g,mat,0,y,0,!down);
  }
  return {mesh,box,cylinder,ring,sphere,at,surface};
}

export function batch(group) {
  group.updateMatrixWorld(true);
  const buckets=new Map(), remove=[];
  group.traverse(o=>{
    if(!o.isMesh||o.material.transparent||Array.isArray(o.material))return;
    const key=[o.material.id,o.castShadow,o.receiveShadow].join('/');
    if(!buckets.has(key))buckets.set(key,{material:o.material,cast:o.castShadow,receive:o.receiveShadow,geometries:[]});
    const geometry=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
    for(const attribute of Object.keys(geometry.attributes))if(!['position','normal','uv'].includes(attribute))geometry.deleteAttribute(attribute);
    buckets.get(key).geometries.push(geometry.applyMatrix4(o.matrixWorld));
    remove.push(o);
  });
  for(const o of remove){o.removeFromParent();o.geometry.dispose();}
  for(const b of buckets.values()){
    const combined=mergeGeometries(b.geometries);
    b.geometries.forEach(g=>g.dispose());
    if(!combined)continue;
    const m=new T.Mesh(combined,b.material);
    m.castShadow=b.cast;m.receiveShadow=b.receive;group.add(m);
  }
}
