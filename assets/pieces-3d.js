const V=(x,y,z)=>new THREE.Vector3(x,y,z); const glow=true,strength=.9; function halo(){}
function matSet(f){
const white=f==='white',light=white?0xffcf80:0x9090ff, body=white?0xf2e7d2:0x262e55;
const shell=new THREE.MeshPhysicalMaterial({color:body,metalness:.22,roughness:.18,clearcoat:1,clearcoatRoughness:.18,transmission:0,thickness:.4,ior:1.42,envMapIntensity:1.3,flatShading:true});
const base=new THREE.MeshPhysicalMaterial({color:white?0x9f9589:0x19203a,metalness:.72,roughness:.27,clearcoat:.7,envMapIntensity:1.2});
const trim=new THREE.MeshStandardMaterial({color: white?0xf0d3a0:0x646dbe,metalness:.83,roughness:.25,envMapIntensity:1.6});
const lit=new THREE.MeshStandardMaterial({color:light,emissive:light,emissiveIntensity:glow?strength*2.0:0,metalness:.25,roughness:.23});lit.userData.lit=true;
const edge=new THREE.LineBasicMaterial({color:white?0xffe4b0:0x949dfd,transparent:true,opacity:.42});
return {shell,base,trim,lit,edge,light};
}
function mesh(g,geo,mat,x=0,y=0,z=0,edges=false){
const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);
if(edges){let l=new THREE.LineSegments(new THREE.EdgesGeometry(geo,24),g.userData.m.edge);m.add(l)}
return m;
}
function lathe(g,points,mat,n=48){return mesh(g,new THREE.LatheGeometry(points.map(p=>new THREE.Vector2(...p)),n),mat);}
function ring(g,r,t,y,mat,rx=Math.PI/2,rz=0,x=0,z=0){let m=mesh(g,new THREE.TorusGeometry(r,t,10,64),mat,x,y,z);m.rotation.set(rx,0,rz);return m;}
function tube(g,pts,r,mat,closed=false){const curve=new THREE.CatmullRomCurve3(pts,closed);return mesh(g,new THREE.TubeGeometry(curve,Math.max(12,pts.length*5),r,7,closed),mat);}
function segment(g,a,b,r,mat){const d=b.clone().sub(a);const m=mesh(g,new THREE.CylinderGeometry(r,r,d.length(),8),mat);m.position.copy(a.clone().add(b).multiplyScalar(.5));m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m;}
function gem(g,x,y,z,r,h,mat,edges=true){const m=mesh(g,new THREE.OctahedronGeometry(r,0),mat,x,y,z,edges);m.scale.y=h/r;return m;}
function loft(g,rows,mat,rotation=0,edges=true){
const vertices=[],indices=[];for(const [x,y,z,w,d] of rows){for(const [a,b] of [[-1,0],[0,-1],[1,0],[0,1]])vertices.push(x+a*w,y,z+b*d)}
for(let i=0;i<rows.length-1;i++)for(let j=0;j<4;j++){let a=i*4+j,b=i*4+(j+1)%4,c=b+4,d=a+4;indices.push(a,d,b,b,d,c)}
indices.push(0,1,2,0,2,3);let k=(rows.length-1)*4;indices.push(k,k+2,k+1,k,k+3,k+2);
const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();const m=mesh(g,geo,mat,0,0,0,edges);m.rotation.y=rotation;return m;
}
function star(g,y,size,m){
let shape=new THREE.Shape();
for(let i=0;i<8;i++){let a=Math.PI/2+i*Math.PI/4,r=i%2?size*.22:size;let x=Math.cos(a)*r,y=Math.sin(a)*r*(i%4===0?1.5:1);i?shape.lineTo(x,y):shape.moveTo(x,y)}shape.closePath();
let obj=mesh(g,new THREE.ExtrudeGeometry(shape,{depth:.055,bevelEnabled:true,bevelSize:.022,bevelThickness:.02,bevelSegments:1,steps:1}),m.shell,0,y,-.027,true);obj.rotation.y=.15;
let other=obj.clone();other.rotation.y=Math.PI/2;g.add(other);
gem(g,0,y,0,size*.12,size*.18,m.lit,false);
}
function oldHalo(g,x,y,z,size,opacity=.2){let mat=new THREE.SpriteMaterial({map:haloTexture,color:g.userData.m.light,transparent:true,opacity:glow?opacity*strength:0,depthWrite:false,blending:THREE.AdditiveBlending});mat.userData.halo=opacity;let s=new THREE.Sprite(mat);s.position.set(x,y,z);s.scale.set(size,size,1);g.add(s)}
function pedestal(g,id,m){
lathe(g,[[0,0],[.77,0],[.82,.045],[.82,.12],[.76,.16],[.76,.23],[.65,.42],[.60,.44],[.60,.49],[0,.49]],m.base,48);
ring(g,.79,.024,.13,m.lit);ring(g,.62,.015,.443,m.trim);ring(g,.76,.012,.07,m.trim);
for(let i=0;i<12;i++){let a=i*Math.PI/6;let x=Math.sin(a)*.703,z=Math.cos(a)*.703;gem(g,x,.285,z,.014,.025,m.lit,false)}
// Symbol on the forward face is cut from fine luminous three-dimensional strokes.
const sy=.285,sz=.72,pts=(arr)=>arr.map(([x,y])=>V(x,sy+y,sz+(.014-Math.abs(x)*.06)));
let paths=[];
if(id===0)paths=[[[0,.105],[.022,.022],[.105,0],[.022,-.022],[0,-.105],[-.022,-.022],[-.105,0],[-.022,.022],[0,.105]]];
if(id===1)paths=[[[-.08,-.08],[.08,-.08],[.08,.08],[-.08,.08],[-.08,-.08]],[[0,-.08],[0,.08]],[[-.08,0],[.08,0]]];
if(id===2)paths=[[[0,.10],[.10,0],[0,-.10],[-.10,0],[0,.10]]];
if(id===3)paths=[[[-.1,-.08],[.01,.08]],[[-.035,-.08],[.075,.08]],[[.03,-.08],[.14,.08]]];
if(id===4)paths=[[[-.10,-.02],[0,.08],[.10,-.02]],[[-.10,-.09],[0,.01],[.10,-.09]]];
if(id===5)paths=[[[-.09,-.07],[0,.10],[.09,-.07],[-.09,-.07]]];
for(const p of paths){const a=pts(p);for(let j=1;j<a.length;j++)segment(g,a[j-1],a[j],.010,m.lit)}
halo(g,0,.16,0,1.8,.12);
}
function makePiece(id,f){
let g=new THREE.Group(),m=matSet(f);g.userData.m=m;pedestal(g,id,m);
const S=m.shell,T=m.trim,L=m.lit;
if(id===0){
lathe(g,[[0,.49],[.45,.49],[.33,.66],[.22,1.12],[.15,1.86],[.22,2.12],[.13,2.24],[0,2.24]],S,8);
for(let i=0;i<3;i++){let a=i*2*Math.PI/3;loft(g,[[.33,.5,0,.12,.10],[.28,.82,0,.11,.08],[.34,1.38,0,.09,.065],[.58,1.85,0,.10,.058],[.58,2.22,0,.08,.045],[.41,2.55,0,.012,.015]],S,a)}
mesh(g,new THREE.SphereGeometry(.235,28,20),S,0,2.13,0);mesh(g,new THREE.IcosahedronGeometry(.105,1),L,0,2.13,0);
ring(g,.85,.038,2.29,T,1.29,.27);ring(g,.85,.014,2.29,L,1.29,.27);
star(g,2.98,.27,m);gem(g,0,2.68,0,.06,.19,T);halo(g,0,2.13,0,.95,.18);halo(g,0,2.98,0,.80,.14);
}else if(id===1){
lathe(g,[[0,.49],[.43,.49],[.32,.72],[.22,1.72],[.31,1.93],[0,1.93]],S,4);
for(let i=0;i<4;i++){let a=i*Math.PI/2;
loft(g,[[.43,.50,0,.085,.105],[.30,.8,0,.075,.075],[.30,1.75,0,.065,.068],[.48,2.03,0,.12,.09],[.58,2.36,0,.055,.055],[.60,2.43,0,.005,.008]],S,a);
const p=[V(.38,.55,0),V(.27,1.1,0),V(.29,1.78,0),V(.55,2.12,0)].map(v=>v.applyAxisAngle(V(0,1,0),a));tube(g,p,.016,L);
}
for(let i=0;i<4;i++){let a=i*Math.PI/2, b=mesh(g,new THREE.BoxGeometry(.86,.14,.18),T,0,2.14,0);b.rotation.y=a}
gem(g,0,2.31,0,.17,.34,S);halo(g,0,2.14,0,1.0,.12);
}else if(id===2){
loft(g,[[0,.49,0,.39,.39],[0,.8,0,.26,.26],[0,1.55,0,.21,.21],[0,2.55,0,.14,.14],[0,2.87,0,.005,.005]],S);
for(let j=0;j<2;j++){let rows=[],line=[];for(let i=0;i<=32;i++){let t=i/32,a=t*5.65+j*Math.PI,r=.27+.24*Math.sin(Math.PI*t)+.08*t;let x=Math.cos(a)*r,z=Math.sin(a)*r,y=.60+t*2.00;rows.push([x,y,z,.09*Math.sin(Math.PI*t)+.018,.085*Math.sin(Math.PI*t)+.015]);line.push(V(x,y,z))}
loft(g,rows,S,0,false);tube(g,line,.018,T)}
star(g,2.94,.20,m);halo(g,0,2.94,0,.65,.15);
}else if(id===3){
// Angular, asymmetric L-shaped crest. No horse silhouette.
loft(g,[[.03,.49,0,.40,.30],[.15,.76,0,.32,.22],[.30,1.08,0,.26,.19],[.32,1.50,0,.26,.16],[.10,1.91,0,.24,.13],[-.34,2.14,0,.22,.10],[-.53,2.41,0,.013,.018]],S);
loft(g,[[.12,1.05,0,.12,.16],[.13,1.42,.02,.18,.13],[-.10,1.78,.04,.24,.09],[-.61,1.82,.04,.11,.06],[-.78,1.69,.04,.008,.01]],S);
loft(g,[[.34,.62,0,.08,.1],[.53,1.05,0,.1,.09],[.55,1.57,0,.085,.065],[.35,2.01,0,.04,.033],[.07,2.37,0,.005,.007]],T);
tube(g,[V(.23,.62,.19),V(.39,1.18,.13),V(.25,1.65,.12),V(-.07,2.01,.09),V(-.45,2.27,.025)],.018,L);gem(g,-.22,1.88,0,.10,.12,L,false);
}else if(id===4){
loft(g,[[0,.49,0,.36,.30],[.13,.73,0,.27,.22],[-.13,1.08,0,.25,.18],[-.40,1.48,0,.22,.14],[-.25,1.90,0,.20,.10],[.18,2.31,0,.13,.06],[.57,2.53,0,.006,.008]],S);
loft(g,[[.01,.49,0,.18,.15],[.01,.78,0,.19,.11],[.31,1.09,0,.21,.10],[.50,1.44,0,.015,.009]],S);
tube(g,[V(.1,.55,.20),V(.22,.76,.13),V(-.1,1.14,.11),V(-.28,1.51,.10),V(-.09,1.90,.07),V(.50,2.48,.012)],.018,L);
let top=loft(g,[[-.45,2.10,0,.005,.012],[-.19,2.26,0,.07,.035],[.18,2.45,0,.065,.025],[.61,2.64,0,.008,.012]],T);halo(g,0,1.35,0,.75,.10);
}else{
lathe(g,[[0,.49],[.39,.49],[.30,.65],[.17,1.05],[.15,1.28],[.24,1.38],[0,1.38]],S,8);
gem(g,0,1.68,0,.38,.54,S);gem(g,0,1.68,0,.10,.19,L,false);
ring(g,.52,.035,1.25,T,1.28,.44);ring(g,.52,.012,1.25,L,1.28,.44);halo(g,0,1.68,0,.75,.15);
}
return g;
}
function disposeGroup(g){const gs=new Set(),ms=new Set();g.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)ms.add(o.material)});gs.forEach(x=>x.dispose());ms.forEach(x=>x.dispose())}
function batchModel(id,f){let g=makePiece(id,f);g.updateMatrixWorld(true);let groups=new Map();
 g.traverse(o=>{if(!o.isMesh)return;let geom=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geom.applyMatrix4(o.matrixWorld);if(!geom.attributes.normal)geom.computeVertexNormals();let obj=groups.get(o.material)||{p:[],n:[]};obj.p.push(geom.attributes.position.array);obj.n.push(geom.attributes.normal.array);groups.set(o.material,obj);geom.dispose()});
 let out=new THREE.Group();for(const [mat,obj] of groups){let geom=new THREE.BufferGeometry();for(const [name,arrs] of [['position',obj.p],['normal',obj.n]]){let a=new Float32Array(arrs.reduce((s,x)=>s+x.length,0)),off=0;for(const x of arrs){a.set(x,off);off+=x.length}geom.setAttribute(name,new THREE.BufferAttribute(a,3))}out.add(new THREE.Mesh(geom,mat))}
 g.traverse(o=>{if(o.geometry)o.geometry.dispose()});return out;
}
function labelTexture(text){let c=document.createElement('canvas');c.width=c.height=64;let x=c.getContext('2d');x.font='bold 36px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#e2d3b8';x.fillText(text,32,32);let t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
