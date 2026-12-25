import * as THREE from 'three';
import {smoothstep} from './lib.js';
import {PHASE} from './timeline.js';

export function createStar(softTex, flareTex) {
  const group=new THREE.Group(), vertices=[], colors=[];
  const rim=Array.from({length:10},(_,i)=>{
    const radius=i%2 ? .21 : .47, a=Math.PI/2+i*Math.PI/5;
    return [Math.cos(a)*radius,Math.sin(a)*radius,0];
  });
  for(let i=0;i<10;i++){
    for(const side of [1,-1]){
      const a=rim[i], b=rim[(i+1)%10];
      vertices.push(0,0,side*.17,...(side===1?a:b),...(side===1?b:a));
      const tint=new THREE.Color(i%2?'#e5a642':'#ffedb4');
      for(let j=0;j<3;j++)colors.push(tint.r,tint.g,tint.b);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const star=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
    vertexColors:true,roughness:.29,metalness:.48,emissive:0xb0791f,emissiveIntensity:.34
  }));
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex,color:0xffcf67,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));
  halo.scale.setScalar(2.15);
  const glint=new THREE.Sprite(new THREE.SpriteMaterial({map:flareTex,color:0xffeba8,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  glint.position.set(.04,.11,.18);glint.scale.setScalar(.63);
  group.add(star,halo,glint);
  return {group, update(t){
    const grown=smoothstep(PHASE.star.start,PHASE.star.end,t);
    group.visible=grown>0;group.scale.setScalar(Math.max(.001,grown));
    group.rotation.y=-group.parent.rotation.y+.22*Math.sin(t*.7)+(1-grown)*1.45;
    halo.material.opacity=.25+.035*Math.sin(t*1.4);
    glint.material.opacity=.14+.43*Math.pow(.5+.5*Math.cos(t*1.4),7);
  }};
}
