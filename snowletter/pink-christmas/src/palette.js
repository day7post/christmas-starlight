import * as THREE from 'three';

const layers = [
  ['low','下层枝叶','#e887b1'],['mid','中层枝叶','#ffb3d5'],
  ['high','上层枝叶','#ffe2ee'],['ribbon','光尘丝带','#ff96c9']
];
export const palette={};
for(const [key,,color] of layers)palette[key]={value:new THREE.Color(color)};

export const foliageGLSL=`
  uniform vec3 low,mid,high;
  vec3 foliage(float h){
    return mix(mix(low,mid,smoothstep(.21,.45,h)),high,smoothstep(.56,.82,h));
  }`;

export function setupPalette(){
  const menu=document.querySelector('#palette-panel'), toggle=document.querySelector('#palette-toggle');
  const fields=document.querySelector('#layer-fields'), inputs=[];
  let saved={};
  try{saved=JSON.parse(localStorage.getItem('noel-layer-colors'))||{}}catch{}
  const previousDefaults = ['#b2c9e7', '#d5e5f4', '#f1f4ff', '#b9e8ff'];
  if (layers.every(([key], index) => saved[key] === previousDefaults[index])) saved = {};
  function persist(){
    try{localStorage.setItem('noel-layer-colors',JSON.stringify(Object.fromEntries(inputs.map(([key,input])=>[key,input.value]))))}catch{}
  }
  for(const [key,name,color] of layers){
    const label=document.createElement('label'), input=document.createElement('input');
    input.type='color';input.value=/^#[0-9a-f]{6}$/i.test(saved[key])?saved[key]:color;
    palette[key].value.set(input.value);
    input.oninput=()=>{palette[key].value.set(input.value);persist()};
    label.append(name,input);fields.append(label);inputs.push([key,input,color]);
  }
  function open(show){
    menu.hidden=!show;toggle.setAttribute('aria-expanded',String(show));
    if(show)inputs[0][1].focus();
  }
  toggle.onclick=()=>open(menu.hidden);
  document.querySelector('#palette-reset').onclick=()=>{
    for(const [key,input,color] of inputs){input.value=color;palette[key].value.set(color)}persist()
  };
  document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!toggle.contains(e.target))open(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){open(false);toggle.focus()}});
}
