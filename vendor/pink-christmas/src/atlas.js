// A procedural star chart. Coordinates are normalized so the engraving follows the stage.
import {createRng} from './lib.js';
export function createAtlas(canvas){
 const ctx=canvas.getContext('2d'), rng=createRng(2512);
 const stars=Array.from({length:410},()=>[rng(),rng(),rng(),rng()]);
 const charts=[[[.05,.55],[.079,.51],[.096,.56],[.137,.6]],[[.76,.19],[.795,.16],[.81,.21],[.853,.225],[.88,.19]],[[.84,.69],[.875,.74],[.92,.72],[.95,.77]],[[.32,.23],[.339,.18],[.37,.195]]];
 let last=-1;
 return function draw(t){
  if(last>=0&&Math.abs(last-t)<.07&&canvas.clientWidth===canvas.width)return;
  last=t;const w=innerWidth,h=innerHeight;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  ctx.clearRect(0,0,w,h);
  ctx.globalAlpha=.12+.55*Math.min(1,Math.max(0,(t-7)/3));
  function spark(x,y,r,a){ctx.fillStyle='rgba(255,219,193,'+a+')';ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x+r*.09,y-r*.1,x+r*.69,y);ctx.quadraticCurveTo(x+r*.08,y+r*.1,x,y+r);ctx.quadraticCurveTo(x-r*.08,y+r*.1,x-r*.69,y);ctx.quadraticCurveTo(x-r*.08,y-r*.1,x,y-r);ctx.fill()}
  for(const [x,y,s,p] of stars){const a=.17+.3*(.5+.5*Math.sin(t*.45+p*40));if(s>.97)spark(x*w,y*h,2+s*3,a+.18);else{ctx.fillStyle='rgba(249,214,202,'+a+')';ctx.fillRect(x*w,y*h,s+.4,s+.4)}}
  ctx.globalAlpha *= .28;
  for(const line of charts){ctx.beginPath();line.forEach(([x,y],i)=>i?ctx.lineTo(x*w,y*h):ctx.moveTo(x*w,y*h));ctx.strokeStyle='#ddb18c29';ctx.stroke();line.forEach(([x,y],i)=>spark(x*w,y*h,i%2?3.5:5,.65))}
  // Faint streams lift from the script as its calls reach the scene.
  if(t<21.8 && t>.6 && w>700){
   for(let i=0;i<28;i++){
    const p=(t*.36+i*.618)%1, a=Math.sin(Math.PI*p)*(.23+.17*Math.sin(i));
    const x=w*(.26+.23*p),y=h*(.525-.08*Math.sin(p*Math.PI)+.045*Math.sin(i*9+p*4));
    spark(x,y,i%8===0?3.5:1.4,a)
   }
  }
  const x=w*(w>700?.575:.5),y=h*.47,r=Math.min(h*.33,w*.32);
  for(const [scale,a,b,color] of [[1,0,6.283,'#d7aa8b24'],[1.035,.7,3.8,'#c8a18118'],[.972,3.25,5.85,'#c8a18120']]){
   ctx.beginPath();ctx.arc(x,y,r*scale,a,b);ctx.strokeStyle=color;ctx.stroke()
  }
  for(let i=0;i<96;i++){let a=i*Math.PI/48;let c=Math.cos(a),s=Math.sin(a);ctx.beginPath();ctx.moveTo(x+c*r*1.01,y+s*r*1.01);let len=i%8===0?5:1.6;ctx.lineTo(x+c*(r*1.01+len),y+s*(r*1.01+len));ctx.strokeStyle=i%8===0?'#e2b89a68':'#e2b89a2a';ctx.stroke()}
  for(const a of [-2.4,-.48,.98,2.79])spark(x+Math.cos(a)*r,y+Math.sin(a)*r,5.3,.88)
 }
}
