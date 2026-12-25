import * as THREE from 'three';
import {createRng} from './lib.js';
import {envelope} from './tree.js';
export function createRegalia(tree){
 const group=new THREE.Group(),rng=createRng(154);
 const positions=[],phases=[];
 // Tiny champagne beads on scalloped loops. The upper arcs tuck into the foliage.
 for(let tier=0;tier<6;tier++){
  const h=.13+tier*.128;
  for(let i=0;i<164;i++){
   const a=i/164*Math.PI*2, swag=.5+.5*Math.cos(a*6+tier);
   const y=tree.y0+h*tree.h-.24*swag, r=envelope(tree,(y-tree.y0)/tree.h)+.035+.085*swag;
   positions.push(Math.cos(a)*r,y,tree.z+Math.sin(a)*r);phases.push(h+rng()*.02);
  }
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('phase',new THREE.Float32BufferAttribute(phases,1));
 const bead=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},density:{value:1}},vertexShader:`
 attribute float phase; uniform float t,density; varying float alpha;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);alpha=smoothstep(phase,phase+.06,(t-10.)/4.);
 gl_PointSize=clamp(32.*density/-p.z,1.,5.);gl_Position=projectionMatrix*p;}`,fragmentShader:`
 varying float alpha;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;
 gl_FragColor=vec4(mix(vec3(.58,.33,.23),vec3(1.5,1.18,.9),1.-d),alpha*(1.-smoothstep(.5,1.,d)));}`});
 const beads=new THREE.Points(geo,bead);
 // Broken arcs leave a quiet centre for the gifts and their reflection.
 const floor=new THREE.Group();
 floor.position.z=tree.z;
 const sand=[], traits=[];
 const arcs=[
   [-2.88,2.35,.91],[-.78,1.62,1.13],[.98,1.84,1.05],[2.87,1.43,1.20]
 ];
 for(let i=0;i<4100;i++){
   const [start,span,orbit]=arcs[i%arcs.length];
   const u=rng(), a=start+span*u, edge=Math.sin(Math.PI*u);
   const radius=tree.r*(orbit+.047*Math.sin(3*a)+.04*(u-.5))+rng.gauss()*(.045+.12*(1-edge));
   sand.push(Math.cos(a)*radius,.033+rng()*.07,Math.sin(a)*radius*.90);
   traits.push(rng(),edge,rng());
 }
 const grit=new THREE.BufferGeometry();
 grit.setAttribute('position',new THREE.Float32BufferAttribute(sand,3));
 grit.setAttribute('traits',new THREE.Float32BufferAttribute(traits,3));
 const groundMat=new THREE.ShaderMaterial({
   transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
   uniforms:{time:{value:0},px:{value:1}},
   vertexShader:`
     uniform float time,px;attribute vec3 traits;
     varying vec3 tint;varying float alpha;
     void main(){
       float rare=step(.977,traits.x);
       vec3 p=position;
       float angle=.009*time+.025*sin(time*.26+traits.z*6.28);
       p.xz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p.xz;
       p.y+=rare*.13*(.5+.5*sin(time*.55+traits.x*140.));
       vec4 mv=modelViewMatrix*vec4(p,1.);
       float pulse=.5+.5*cos(atan(p.z,p.x)-time*.31);
       tint=mix(vec3(1.,.47,.72),vec3(1.,.79,.54),traits.z);
       alpha=traits.y*(.14+.44*pulse*pulse+rare*.30)*smoothstep(6.,10.,time);
       gl_PointSize=clamp((17.+traits.z*17.+rare*47.)*px/max(-mv.z,.1),1.,8.);
       gl_Position=projectionMatrix*mv;
     }`,
   fragmentShader:`
     varying vec3 tint;varying float alpha;
     void main(){float r=length(gl_PointCoord*2.-1.);if(r>=1.)discard;
       gl_FragColor=vec4(tint,alpha*(1.-r)*(1.-r));}`
 });
 floor.add(new THREE.Points(grit,groundMat));group.add(floor);
 const rings=Array.from({length:3},(_,i)=>{
  const ring=new THREE.Mesh(new THREE.RingGeometry(1,1.006+i*.002,160), new THREE.MeshBasicMaterial({color:0xffb9dc,side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  ring.rotation.x=Math.PI*.48;group.add(ring);return ring;
 });
 return {group,beads,update(t,px){groundMat.uniforms.time.value=t;groundMat.uniforms.px.value=px;floor.visible=t>6;floor.scale.setScalar(Math.min(1,Math.max(0,(t-6)/4)));bead.uniforms.t.value=t;bead.uniforms.density.value=px;rings.forEach((ring,i)=>{
  const p=(t-4.4-i*.13)/1.55;ring.visible=p>0&&p<1;
  if(ring.visible){ring.scale.setScalar(.06+5.3*(1-(1-p)**2));ring.position.y=7.7-3.8*p+i*.08;ring.material.opacity=Math.sin(Math.PI*p)*.58}
 })}}
}
