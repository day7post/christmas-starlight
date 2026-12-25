export function createTransport({seek,togglePause,music}){
 const $=id=>document.getElementById(id),pause=$('pause');
 pause.onclick=togglePause;$('replayButton').onclick=()=>seek(0,true);
 $('musicButton').onclick=()=>{const on=music.toggle();$('soundLabel').textContent=on?'Sound on':'Sound off';$('musicButton').setAttribute('aria-pressed',on)};
 $('full').onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()};
 document.addEventListener('fullscreenchange',()=>$('full').setAttribute('aria-label',document.fullscreenElement?'Exit fullscreen':'Fullscreen'));
 return paused=>{
  pause.classList.toggle('paused',paused);pause.title=paused?'Resume':'Pause';pause.setAttribute('aria-label',pause.title);
 }
}
