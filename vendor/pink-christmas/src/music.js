// An original eight-bar nocturne in D major. A felt-key attack sits over
// softly bowed fifths; rests leave space for the stage to breathe.
const beat = 60 / 56;
const score = [
  [[50,57,61,66], [69,0,66,0]],
  [[47,54,57,62], [66,64,0,62]],
  [[43,50,54,59], [0,62,66,0]],
  [[45,52,59,61], [64,0,61,0]],
  [[50,57,62,66], [66,0,69,71]],
  [[47,54,57,62], [69,66,0,0]],
  [[43,50,54,59], [62,0,59,0]],
  [[45,52,57,62], [64,61,0,0]]
];

export function createMusic() {
  let ctx, master, timer, bar, next;
  function voice(midi, start, length, level, pad) {
    const gain = ctx.createGain();
    gain.connect(master);
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.exponentialRampToValueAtTime(level,start+(pad ? .95 : .052));
    gain.gain.exponentialRampToValueAtTime(.0001,start+length);
    const osc = ctx.createOscillator();
    osc.type=pad?'sine':'triangle';
    osc.frequency.value=440*2**((midi-69)/12);
    osc.connect(gain); osc.start(start); osc.stop(start+length+.03);
    osc.onended=()=>{osc.disconnect();gain.disconnect()};
  }
  function schedule() {
    if(next<ctx.currentTime) next=ctx.currentTime+.08;
    while(next<ctx.currentTime+.7){
      const [chord, melody]=score[bar%score.length];
      chord.forEach((note,i)=>voice(note,next+.07*i,5.6,.045,true));
      chord.slice(0,3).forEach((note,i)=>voice(note+12,next+beat*(i*.75+.5),2.8,.038,false));
      melody.forEach((note,i)=>{if(note)voice(note,next+i*beat,3.1,.09,false)});
      bar++;next+=4*beat;
    }
  }
  return {
    toggle() {
      if(ctx){
        clearInterval(timer);
        const old=ctx, end=old.currentTime+.22;
        master.gain.setTargetAtTime(.0001,old.currentTime,.035);
        setTimeout(()=>old.close().catch(()=>{}),Math.max(0,end-old.currentTime)*1000);
        ctx=null;return false;
      }
      ctx=new AudioContext();
      master=ctx.createGain();master.gain.value=.36;
      const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=1650;filter.Q.value=.55;
      master.connect(filter);filter.connect(ctx.destination);
      ctx.resume();bar=0;next=ctx.currentTime+.08;schedule();
      timer=setInterval(schedule,240);return true;
    }
  };
}
