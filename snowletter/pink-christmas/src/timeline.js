export const PHASE = {
  idle:{start:0,end:.8}, open:{start:.8,end:1.6}, spiral:{start:1.6,end:4.4},
  scatter:{start:4.4,end:5.5}, gather:{start:5.5,end:6.6}, form:{start:6.6,end:10},
  ribbon:{start:10,end:14}, star:{start:14,end:16}
};
export const SHOW_END=16, UNLOCK_AT=22, REPLAY_AT=22;
export const chapters=[
  [0,'Awakening'],[1.6,'Light trail'],[4.4,'Starburst'],[6.6,'Formation'],
  [10,'Adornment'],[14,'Starlight'],[16,'Inscription'],[22,'Afterglow']
];
const script=[
 [0,'// A Christmas written in starlight.'],[.18,'const gift = world.createGift();'],[.85,'await gift.open();'],
 [1.6,'const light = gift.releaseStarlight();'],[2.35,'await light.traceSpiral({'],[3.05,'  trail: "diamond-dust"'],[3.85,'});'],
 [4.4,'const dust = await light.expand();'],[5.5,'await dust.gather();'],[6.6,'const tree = await world.growTree({'],
 [7.5,'  material: "stardust",'],[8.55,'  structure: "fir"'],[9.55,'});'],[10,'await tree.weaveRibbon();'],
 [11.4,'await tree.decorate({'],[12.25,'  pearls: true, gold: true'],[13.5,'});'],[14,'await tree.crownWithStar();'],
 [15.5,'await world.awakenSnow();'],[16.6,'await world.write("Merry Christmas");'],[20,'// Let the code become light.']
];
export const CODE_LINES=script.map(([t,src],i)=>({no:String(i+1).padStart(2,'0'),t,src,cps:Math.max(15,src.length/Math.min(1.4,(script[i+1]?.[0]??22)-t))}));
