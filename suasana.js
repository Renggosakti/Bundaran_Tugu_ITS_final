// Material tepian memakai koordinat dunia sehingga tekstur menerus di kedua tebing.
function hidupkanKawasan(T, scene, surface) {
  const bank=scene.getObjectByName('Lingkungan Mulyosari');
  let ripples;

  // Tekstur atap genteng prosedural 128×128: baris selang-seling dengan lengkung dan nat.
  const dimension=128,texels=new Uint8Array(dimension*dimension*4);
  for(let y=0;y<dimension;y++){
    for(let x=0;x<dimension;x++){
      const row=Math.floor(y/16),u=(x+8*(row%2))%16,v=y%16;
      const roll=9*Math.cos(u*Math.PI/8),joint=v<2?-22:0;
      const tile=3*Math.sin(Math.floor((x+8*(row%2))/16)*1.8+row*2.3);
      const i=(y*dimension+x)*4,k=231+roll+joint+tile;
      texels.set([k,k,k,255],i);
    }
  }
  const roofMap=new T.DataTexture(texels,dimension,dimension);
  roofMap.wrapS=roofMap.wrapT=T.RepeatWrapping;
  roofMap.colorSpace=T.SRGBColorSpace;
  roofMap.generateMipmaps=true;
  roofMap.minFilter=T.LinearMipmapLinearFilter;
  roofMap.magFilter=T.LinearFilter;
  roofMap.needsUpdate=true;

  const roofColors=[0x8f5846,0xa3644e,0x865541,0x787570,0xb4684a,0x9a5a45,0xa9a9a2];
  const clock={value:0};
  const foliagePatches=[],clusters=new T.IcosahedronGeometry(1,1);
  const tuftSize=clusters.attributes.position.count;
  const scratch=new T.Vector3(),center=new T.Vector3();
  const leaves=[0x577647,0x657c4b,0x4b6943,0x708550];

  for(const m of bank.children){
    const color=m.material.color.getHex();

    if(roofColors.includes(color)){
      const g=m.geometry,p=g.attributes.position,n=g.attributes.normal,uv=[];
      for(let i=0;i<p.count;i++){
        uv.push((Math.abs(n.getX(i))>Math.abs(n.getZ(i))?p.getZ(i):p.getX(i))/2.5,p.getY(i)/1.16);
      }
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      m.material.map=roofMap;
      m.material.roughness=.92;
    }

    if(leaves.includes(color)){
      const pos=m.geometry.attributes.position,normal=m.geometry.attributes.normal,colors=[];
      // Recover each original crown center before adding smaller outer leaf clusters.
      for(let first=0;first+tuftSize<=pos.count;first+=tuftSize){
        center.set(0,0,0);
        for(let k=0;k<tuftSize;k++)center.add(scratch.fromBufferAttribute(pos,first+k));
        center.divideScalar(tuftSize);
        for(let k=0;k<tuftSize;k++){
          scratch.fromBufferAttribute(pos,first+k).sub(center).normalize();
          normal.setXYZ(first+k,scratch.x,scratch.y,scratch.z);
        }
        for(let k=0;k<12;k++){
          const idx=first+(17*k)%tuftSize;
          scratch.fromBufferAttribute(pos,idx);
          const n=.5+.5*Math.sin(scratch.x*91.3+scratch.z*37.9);
          foliagePatches.push([scratch.x,scratch.y,scratch.z,.32+.24*n,color,n]);
        }
      }
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
        const grain=.035*Math.sin(6.3*x+z)*Math.cos(5.1*y);
        const shade=.84+.12*normal.getY(i)+grain;
        colors.push(shade,shade+.016,shade-.016);
      }
      m.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      m.material.vertexColors=true;
    }

    if(color!==0x819168&&color!==0x526d5b)continue;

    const g=m.geometry,pos=g.attributes.position,uv=[];
    for(let i=0;i<pos.count;i++)uv.push(pos.getX(i)/5,pos.getZ(i)/5);
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));

    if(color===0x819168){
      Object.assign(m.material,surface('#71834d'));
      m.material.color.set(0xc4caac);
      m.material.normalScale.set(.32,.32);
    }else{
      // Normal map air riak prosedural; offset digeser tiap frame agar kilau air bergerak.
      const size=128,pixels=new Uint8Array(size*size*4);
      for(let j=0;j<size;j++){
        for(let i=0;i<size;i++){
          const u=i*2*Math.PI/size,v=j*2*Math.PI/size,k=(j*size+i)*4;
          pixels[k]=128+9*Math.cos(u*3+2*Math.sin(v));
          pixels[k+1]=128+32*Math.cos(v*7+1.4*Math.sin(u*2))+14*Math.sin(v*13+u*3);
          pixels[k+2]=250;
          pixels[k+3]=255;
        }
      }
      ripples=new T.DataTexture(pixels,size,size);
      ripples.wrapS=ripples.wrapT=T.RepeatWrapping;
      ripples.magFilter=T.LinearFilter;
      ripples.minFilter=T.LinearMipMapLinearFilter;
      ripples.generateMipmaps=true;
      ripples.needsUpdate=true;
      m.material.normalMap=ripples;
      m.material.normalScale.set(.35,.35);
      m.material.roughness=.4;
    }
  }

  if(foliagePatches.length){
    const m=new T.InstancedMesh(clusters,new T.MeshStandardMaterial({roughness:.94}),foliagePatches.length);
    m.name='rimbun_latar';
    const o=new T.Object3D(),col=new T.Color();
    foliagePatches.forEach(([x,y,z,r,c,n],i)=>{
      o.position.set(x,y,z);
      o.rotation.set(n,.7*i,n*.4);
      o.scale.set(r*1.35,r*.8,r);
      o.updateMatrix();
      m.setMatrixAt(i,o.matrix);
      m.setColorAt(i,col.set(c).multiplyScalar(.81+.34*n));
    });
    m.castShadow=m.receiveShadow=true;
    scene.add(m);
  }

  const skyUniforms={
    time:clock,
    sunDir:{value:new T.Vector3()},
    top:{value:new T.Color()},
    horizon:{value:new T.Color()}
  };
  // Kubah langit: noise 3 oktaf untuk awan, cakram matahari dari pow(dot(d, sunDir), 12).
  // gl_Position = p.xyww menempatkan kubah selalu di bidang jauh agar tidak terpotong kamera.
  const dome=new T.Mesh(new T.SphereGeometry(1,40,24),new T.ShaderMaterial({
    side:T.BackSide,
    depthWrite:false,
    uniforms:skyUniforms,
    vertexShader:'varying vec3 ray;void main(){ray=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
    fragmentShader:`varying vec3 ray;uniform vec3 top,horizon,sunDir;uniform float time;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    void main(){vec3 d=normalize(ray);float h=max(d.y,0.);vec2 p=d.xz/(.16+h)*2.8+vec2(.0025*time,.0008*time);float n=.54*noise(p)+.29*noise(p*2.1)+.17*noise(p*4.3);
    vec3 c=mix(horizon,top,smoothstep(0.,.75,h));c=mix(c,horizon*1.06,smoothstep(.48,.78,n)*smoothstep(.01,.26,h)*.64);float alignment=max(dot(d,sunDir),0.);c+=vec3(.19,.13,.075)*pow(alignment,12.)+vec3(.75,.54,.32)*smoothstep(.99935,.99989,alignment);gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }`
  }));
  dome.frustumCulled=false;
  dome.renderOrder=-100;
  scene.add(dome);

  scene.traverse(obj=>{
    const materials=Array.isArray(obj.material)?obj.material:[obj.material];
    for(const m of materials){
      if(m?.isMeshStandardMaterial)m.envMapIntensity=m.metalness>.2?.78:(m.normalMap===ripples ? .65 : .29);
    }
  });

  const probes=new Map();
  // Tekstur equirectangular kecil → PMREMGenerator → scene.environment; hasilnya di-cache per waktu.
  function skyProbe(dusk){
    if(probes.has(dusk))return probes.get(dusk);
    const w=128,h=64,data=new Uint8Array(w*h*4);
    const high=new T.Color(dusk?0x8998b7:0x98bddb);
    const low=new T.Color(dusk?0xf1c3a2:0xe1e9e9);
    const land=new T.Color(dusk?0x655b4b:0x7a8067);
    const c=new T.Color();
    for(let j=0;j<h;j++){
      for(let i=0;i<w;i++){
        const height=Math.sin(((j+.5)/h-.5)*Math.PI);
        if(height>0)c.copy(low).lerp(high,Math.sqrt(height));
        else c.copy(low).lerp(land,Math.min(1,-height*7));
        const k=(j*w+i)*4;
        data.set([255*c.r,255*c.g,255*c.b,255],k);
      }
    }
    const tex=new T.DataTexture(data,w,h);
    tex.mapping=T.EquirectangularReflectionMapping;
    tex.needsUpdate=true;
    const generator=new T.PMREMGenerator(renderer),target=generator.fromEquirectangular(tex);
    generator.dispose();
    tex.dispose();
    probes.set(dusk,target.texture);
    return target.texture;
  }

  // Warna langit bisa berasal dari interpolasi jam; jika tidak diberikan, pakai palet mode.
  function setSky(dusk,night,topColor,horizonColor){
    scene.environment=skyProbe(dusk||night);
    skyUniforms.sunDir.value.copy(sun.position).normalize();
    skyUniforms.top.value.set(topColor!=null?topColor:(night?0x040816:dusk?0x778aa8:0x83add1));
    skyUniforms.horizon.value.set(horizonColor!=null?horizonColor:(night?0x1a2644:dusk?0xeacdb9:0xd7e3e4));
  }

  const wind={value:0};
  const canopy=scene.getObjectByName('Taman dan lingkungan tepi');
  for(const mesh of canopy.children){
    const c=mesh.material.color;
    if(c.g<=c.r||c.g<=c.b)continue;
    const prevOBC=mesh.material.onBeforeCompile;
    // Sisipkan hembusan angin ke vertex shader: daun bergoyang sesuai tinggi dan posisi.
    mesh.material.onBeforeCompile=shader=>{
      if(prevOBC&&prevOBC.toString().includes('leafMap'))prevOBC(shader);
      shader.uniforms.breeze=wind;
      shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n transformed.x += .009*clamp(position.y,0.,9.)*sin(.85*breeze+.20*position.z+.16*position.x);'
      );
    };
  }

  function update(dt){
    clock.value+=dt;
    wind.value+=dt;
    if(ripples)ripples.offset.y=(ripples.offset.y+dt*.022)%1;
  }
  setSky(false);
  return {setSky,update,dome};
}
