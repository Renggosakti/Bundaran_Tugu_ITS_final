// The outer gardens use local metres, with north along +Z.
function tamanPinggir(T){
  const group=new T.Group();
  group.name='Taman dan lingkungan tepi';
  const buckets=new Map();
  let seed=36189;
  const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);

  function add(color,geom){
    if(!buckets.has(color))buckets.set(color,{positions:[],normals:[]});
    const target=buckets.get(color),g=geom.index?geom.toNonIndexed():geom;
    target.positions.push(...g.attributes.position.array);
    target.normals.push(...g.attributes.normal.array);
  }
  function box(color,x,y,z,w,h,d,turn=0){
    const g=new T.BoxGeometry(w,h,d);
    g.rotateY(turn);
    g.translate(x,y,z);
    add(color,g);
  }
  function limb(a,b,r,s){
    const v=new T.Vector3(...b).sub(new T.Vector3(...a));
    const g=new T.CylinderGeometry(s,r,v.length(),7);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));
    g.translate(...a.map((p,i)=>(p+b[i])/2));
    add(0x776d56,g);
  }

  const greens=[0x536d43,0x657d47,0x6d824e,0x506c48,0x778855];
  function clump(x,y,z,w,h,d,color){
    const g=new T.SphereGeometry(1,10,6),p=g.attributes.position,phase=rand()*7;
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),b=p.getY(i),c=p.getZ(i);
      const r=1+.095*Math.sin(4*a+phase+3*c)*Math.cos(5*b-3*c);
      p.setXYZ(i,a*r*w,b*r*h,c*r*d);
    }
    g.computeVertexNormals();
    g.rotateY(rand()*6.28);
    g.translate(x,y,z);
    add(color,g);
  }
  function shadeTree(x,z,h){
    const lean=(rand()-.5)*1.3;
    limb([x,-.22,z],[x+lean,h*.51,z+.25],h*.042,h*.026);
    for(let i=0;i<5;i++){
      const a=1.26*i+rand()*.47,r=h*(.23+rand()*.15);
      const tip=[x+lean+r*Math.cos(a),h*(.66+rand()*.21),z+r*Math.sin(a)];
      limb([x+lean,h*.46,z+.25],tip,h*.024,.09);
      const hue=greens[Math.floor(rand()*greens.length)];
      clump(...tip,h*.34,h*.155,h*.29,hue);
      clump(tip[0]+.6,tip[1]+.34,tip[2]-.4,h*.26,h*.15,h*.24,hue);
    }
  }

  // Low planting beds follow the outer edge of the campus-side walk.
  for(let i=0;i<32;i++){
    const a=-.90+i*.052,r=33.6+1.4*Math.cos(a*3),x=r*Math.sin(a),z=-r*Math.cos(a);
    if(i>13&&i<17)continue;
    box(0xa6a392,x,.0,z,1.85,.26,1.9,-a);
    for(let j=0;j<3;j++){
      clump(
        x+(rand()-.5)*1.2,.26+rand()*.12,z+(rand()-.5)*.9,
        .65,.36+rand()*.31,.57,
        [0x70804a,0x686e42,0x816859,0x718950][Math.floor(i/5)%4]
      );
    }
  }

  for(const [color,v] of buckets){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(v.positions,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(v.normals,3));
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.91}));
    m.castShadow=m.receiveShadow=true;
    group.add(m);
  }
  return group;
}
