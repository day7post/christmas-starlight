// 舞台：挂在镜头上的暗玫瑰渐变背景（无论怎么环绕，主体始终衬在光晕中心），
// 以及地面倒影 —— 把实体镜像到地面之下并压暗，省掉平面反射的一整套开销。

import * as THREE from "three";

export function createBackdrop(camera) {
  const DIST = 60;   // 放在远裁剪面内的固定距离
  const mat = new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: {
      uAspect: {value: 1}, uTime: {value: 0},
      uInner: {value: new THREE.Color(0x481830)}
    },
    // Compute the slow-moving dust lanes on a coarse sky mesh, keeping the
    // full-screen fragment stage cheap on phone GPUs.
    vertexShader: `
      uniform float uAspect,uTime;
      varying vec2 vUv;
      varying vec3 vCloud;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                   mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vUv=uv;
        vec2 q=(uv-.5)*vec2(uAspect,1.);
        vec2 flow=vec2(sin(uTime*.023),cos(uTime*.017))*.075;
        float n=noise(q*4.+flow);
        float wisps=.55*n+.30*noise(q*11.+2.*n)+.15*noise(q*27.);
        float y=q.y-.28*q.x-.09*sin(q.x*4.5)-.18;
        float band=exp(-32.*y*y);
        float opening=.36+.64*smoothstep(.08,.47,length(q));
        float density=band*smoothstep(.24,.82,wisps)*opening*smoothstep(1.,8.,uTime);
        vCloud=mix(vec3(.026,.009,.022),vec3(.061,.018,.041),n)*density;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float uAspect;uniform vec3 uInner;
      varying vec2 vUv;varying vec3 vCloud;
      void main(){
        vec2 p=(vUv-vec2(.5,.56))*vec2(uAspect,1.);
        float core=pow(max(0.,1.-length(p)/.8),2.6);
        float low=(1.-smoothstep(-.7,.45,p.y))*.22;
        gl_FragColor=vec4(vec3(.004,.002,.006)+uInner*(core+low)+vCloud,1.);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1,1,120,78), mat);
  mesh.position.z = -DIST; mesh.renderOrder = -10; mesh.frustumCulled = false;
  camera.add(mesh);
  return {
    mesh,
    update(t){mat.uniforms.uTime.value=t;},
    resize(aspect) {   // 让面片恰好铺满视锥，渐变中心即画面中心
      const h = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (1.18 / camera.zoom);
      mesh.scale.set(h * aspect, h, 1);
      mat.uniforms.uAspect.value = aspect;
    },
  };
}

// 地面倒影：镜像组整体 scale.y = -1。镜像实体层级时几何体与实例矩阵共享、材质换成压暗版；
// 灯光、精灵、加色特效不复制。粒子类对象由各自模块提供孪生体，用 addTwin 挂进来
//（孪生体继承源对象的本地变换）。
export function createMirror() {
  const group = new THREE.Group(), pairs = [], dimmed = new Map();
  group.scale.y = -.32;
  const dim = mat => {
    if (!dimmed.has(mat)) {
      const m = mat.clone();
      m.transparent = true; m.opacity = .24; m.depthWrite = false;
      m.onBeforeCompile = shader => {   // 倒影越深入地面越淡，像磨砂黑镜面
        const decl = `varying float vFloorY;`;
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", `#include <common>
            ${decl}`)
          .replace("#include <worldpos_vertex>", `
            #ifdef USE_INSTANCING
              vFloorY = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).y;
            #else
              vFloorY = (modelMatrix * vec4(transformed, 1.)).y;
            #endif
            #include <worldpos_vertex>`);
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", `#include <common>
            ${decl}`)
          .replace("#include <opaque_fragment>", `diffuseColor.a *= exp(min(0., vFloorY) * 2.4);
            #include <opaque_fragment>`);
      };
      dimmed.set(mat, m);
    }
    return dimmed.get(mat);
  };
  const isSolid = o => o.isMesh && o.material && o.material.transparent !== true && o.material.blending === THREE.NormalBlending;
  function twin(source) {
    const out = new THREE.Group();
    for (const child of source.children) {
      let t = null;
      if (isSolid(child)) {
        t = child.isInstancedMesh ? new THREE.InstancedMesh(child.geometry, dim(child.material), child.count) : new THREE.Mesh(child.geometry, dim(child.material));
        if (child.isInstancedMesh) t.instanceMatrix = child.instanceMatrix;
      } else if (child.children.length && !child.isLight && !child.isSprite && !child.isPoints) {
        t = twin(child);
      }
      if (t) { pairs.push([child, t]); out.add(t); }
    }
    return out;
  }
  return {
    group,
    add(source) { const t = twin(source); pairs.push([source, t]); group.add(t); },
    addTwin(source, t) { pairs.push([source, t]); group.add(t); },
    sync() {   // 让镜像跟随原物体的姿态（原物体每帧都在动）；可见性由各模块自己管
      for (const [s, t] of pairs) { t.position.copy(s.position); t.quaternion.copy(s.quaternion); t.scale.copy(s.scale); }
    },
  };
}
