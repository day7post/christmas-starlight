// Each bough is a fan of curved filaments. Broad, translucent grains cover
// the interior; smaller pearl grains pick out the descending tips.
import * as THREE from 'three';
import {createRng} from './lib.js';
import {palette,foliageGLSL} from './palette.js';
import {boughProfile} from './bough.js';

export function createCanopy(tree, compact, pixelRatio, ribbon) {
  const rng = createRng(1206);
  const positions = [], grains = [];
  const levels = 7;
  for (let level = 0; level < levels; level++) {
    const base = level / levels;
    const branches = Math.round(52 - 24 * base);
    for (let branch = 0; branch < branches; branch++) {
      const axis = 2 * Math.PI * (branch + rng.range(-.18,.18)) / branches + level * 2.4;
      const heightOffset = rng.range(-.045,.045);
      const reach = rng.range(.96,1.035);
      for (let finger = 0; finger < (compact ? 9 : 14); finger++) {
        const splay = rng.range(-1,1);
        const extension = 1 - .14 * Math.abs(splay);
        for (let j = 0; j < 17; j++) {
          const u = (j + rng()) / 17;
          const a = axis + (splay * .13 + .026*Math.sin(3*u+level)) * u;
          const bough = boughProfile(tree,level,a,u);
          const interior = 1 - u*u;
          const y = bough.y + heightOffset + (.03 + .095 * interior) * rng.gauss();
          if (y > tree.y0 + tree.h) continue;
          const h = (y-tree.y0)/tree.h;
          const radius = bough.radius * reach * extension + .018*rng.gauss();
          if (h>.65 && rng()<(h-.65)*1.7) continue;
          positions.push(radius*Math.cos(a), y, tree.z+radius*Math.sin(a));
          const grain = rng();
          grains.push(grain, rng(), u);
        }
      }
    }
  }
  // A fine terminal shoot above the last whorl, tapering right to its leader.
  for(let i=0;i<360;i++){
    const u=rng(), a=rng()*Math.PI*2;
    const radius=.18*(1-u)**1.35*Math.sqrt(rng());
    positions.push(Math.cos(a)*radius,tree.y0+tree.h-.31+.48*u,tree.z+Math.sin(a)*radius);
    grains.push(rng(),rng(),.70+.25*u);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('grain',new THREE.Float32BufferAttribute(grains,3));
  // Bind each spray to the nearest segment of the garland once. The light
  // front then colours the actual branch grains as it passes through them.
  const spill = new Float32Array(positions.length / 3 * 2);
  for(let i=0;i<positions.length/3;i++){
    let closest=.36, along=0;
    for(let j=0;j<ribbon.path.length;j+=4){
      const p=ribbon.path[j];
      const dx=positions[i*3]-p.x, dy=positions[i*3+1]-p.y, dz=positions[i*3+2]-p.z;
      const d=dx*dx+dy*dy+dz*dz;
      if(d<closest){closest=d;along=j/(ribbon.path.length-1);}
    }
    spill[2*i]=Math.exp(-closest/.058);
    spill[2*i+1]=along;
  }
  geometry.setAttribute('spill',new THREE.BufferAttribute(spill,2));
  const material = new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
    uniforms:{...palette,
      ribbonHead:ribbon.progress,form:{value:0},time:{value:0},base:{value:tree.y0},height:{value:tree.h},
      pixelRatio:{value:pixelRatio},axisZ:{value:tree.z}
    },
    vertexShader:`
      ${foliageGLSL}
      uniform vec3 ribbon;attribute vec3 grain; attribute vec2 spill; uniform float ribbonHead;
      uniform float form,time,base,height,pixelRatio,axisZ;
      varying vec3 tint; varying float opacity;
      void main(){
        float h=clamp((position.y-base)/height,0.,1.);
        float grown=smoothstep(.74*h,.74*h+.26,form);
        vec3 p=position;
        p.y+=.15*(1.-grown);
        p.x+=.009*sin(time*.68+p.y+grain.y*2.);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float pearl=step(.72,grain.x);
        float diameter=mix(78.+60.*grain.y,19.+18.*grain.y,pearl);
        gl_PointSize=clamp(diameter*pixelRatio/max(1.,-mv.z),1.,13.*pixelRatio);
        vec3 radial=normalize(normalMatrix*vec3(p.x,0.,p.z-axisZ));
        float facing=dot(radial,normalize(-mv.xyz));
        float rim=1.-smoothstep(.08,.92,abs(facing));
        float edge=smoothstep(.45,.91,grain.z);
        float shell=edge*(.26+.74*rim);
        vec3 rose=mix(vec3(.44,.18,.27),vec3(.92,.49,.63),edge);
        tint=mix(rose,vec3(1.,.83,.88),shell*(.53+.42*pearl));
        float feather=1.-.58*smoothstep(.90,1.,grain.z);
        opacity=mix(.115,.73,pearl)*mix(.66,1.12,shell)*feather
          *mix(.47,1.,smoothstep(-.9,.0,facing))
          *mix(1.,.50,smoothstep(.46,1.,h))*grown*(.91+.09*sin(time*.9+grain.y*32.));
        float blush=spill.x*smoothstep(spill.y,spill.y+.018,ribbonHead);
        tint=mix(foliage(h)*tint.r,ribbon,blush*.82);
        opacity*=1.+blush*.66;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec3 tint;varying float opacity;
      void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);
        if(d>=1.)discard;
        gl_FragColor=vec4(tint,opacity*(1.-d)*(1.-d));}`
  });
  const points=new THREE.Points(geometry,material);
  points.renderOrder=1;
  return {points,update(t,form){
    points.visible=form>0;
    material.uniforms.form.value=form;
    material.uniforms.time.value=t;
  }};
}
