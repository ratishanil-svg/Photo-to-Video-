const $=id=>document.getElementById(id);
const canvas=$('preview'),ctx=canvas.getContext('2d');
let photos=[],urls=[],musicFile=null,current=0,playing=false,raf=0,exporting=false,stopRequested=false;
let duration=3,transition='fade',audioCtx=null,sourceNode=null,musicElement=null;
const W=1920,H=1080,FPS=30;
function loadPhoto(file){return new Promise((resolve,reject)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>resolve({im,url:u,name:file.name});im.onerror=reject;im.src=u;});}
function drawCover(im,alpha=1,offset=0){const scale=Math.max(W/im.width,H/im.height),w=im.width*scale,h=im.height*scale;ctx.globalAlpha=alpha;ctx.drawImage(im,(W-w)/2+offset,(H-h)/2,w,h);ctx.globalAlpha=1;}
function paint(index=current,blend=0,nextIndex=null,progress=0){
 ctx.fillStyle='#080a10';ctx.fillRect(0,0,W,H);
 if(!photos.length){ctx.fillStyle='#9ba8bc';ctx.font='48px system-ui';ctx.textAlign='center';ctx.fillText('Choose photos to begin',W/2,H/2);return;}
 const a=photos[index%photos.length].im;
 if(nextIndex!==null && transition==='fade'){drawCover(a,1-progress);drawCover(photos[nextIndex%photos.length].im,progress);}
 else if(nextIndex!==null && transition==='slide'){const p=progress;drawCover(a,1,-W*p);drawCover(photos[nextIndex%photos.length].im,1,W*(1-p));}
 else drawCover(a);
}
function updateUI(){
 $('photoInfo').textContent=photos.length?`${photos.length} photo${photos.length===1?'':'s'} ready`:'No photos selected yet.';
 $('counter').textContent=`Photo ${photos.length?current+1:0} of ${photos.length}`;
 $('export').disabled=!photos.length||exporting;
 $('thumbs').innerHTML='';
 photos.forEach((p,i)=>{const im=document.createElement('img');im.src=p.url;im.className='thumb'+(i===current?' active':'');im.title=p.name;im.onclick=()=>{pause();current=i;paint();updateUI();};$('thumbs').append(im);});
}
function pause(){playing=false;cancelAnimationFrame(raf);$('play').textContent='▶ Preview';}
function previewLoop(start){if(!photos.length)return;playing=true;$('play').textContent='Ⅱ Pause';const total=duration*1000,trans=Math.min(700,total*.35);let then=performance.now();
 function frame(now){if(!playing)return;const elapsed=now-start,idx=Math.floor(elapsed/total)%photos.length,within=elapsed%total;current=idx;
  const next=(idx+1)%photos.length,blend=transition!=='cut'&&within>total-trans?(within-(total-trans))/trans:0;
  paint(idx,0,blend>0?next:null,blend);$('counter').textContent=`Photo ${idx+1} of ${photos.length}`;raf=requestAnimationFrame(frame);}
 raf=requestAnimationFrame(frame);}
$('photos').addEventListener('change',async e=>{pause();for(const u of urls)URL.revokeObjectURL(u);photos=[];urls=[];for(const f of [...e.target.files]){if(f.type.startsWith('image/')){const p=await loadPhoto(f);photos.push(p);urls.push(p.url);}}current=0;paint();updateUI();});
$('clearPhotos').onclick=()=>{pause();for(const u of urls)URL.revokeObjectURL(u);photos=[];urls=[];current=0;paint();updateUI();};
$('prev').onclick=()=>{if(!photos.length)return;pause();current=(current-1+photos.length)%photos.length;paint();updateUI();};
$('next').onclick=()=>{if(!photos.length)return;pause();current=(current+1)%photos.length;paint();updateUI();};
$('play').onclick=()=>{if(playing){pause();paint();}else previewLoop(performance.now());};
$('duration').oninput=e=>{duration=+e.target.value;$('durationVal').textContent=duration;};
$('transition').onchange=e=>{transition=e.target.value;paint();};
$('music').onchange=e=>{musicFile=e.target.files[0]||null;$('musicInfo').textContent=musicFile?musicFile.name:'Optional · choose an audio file from your device.';};
function drawExportFrame(t){
 const total=duration*photos.length,sec=Math.min(t,total-.001),idx=Math.floor(sec/duration),within=sec%duration,trans=Math.min(.7,duration*.35),blend=transition!=='cut'&&within>duration-trans?(within-(duration-trans))/trans:0,next=(idx+1)%photos.length;
 paint(idx,0,blend>0?next:null,blend);
}
$('export').onclick=async()=>{
 if(!photos.length||exporting)return;
 pause();exporting=true;stopRequested=false;$('export').disabled=true;$('stop').disabled=false;$('status').textContent='Preparing video…';$('progress').style.width='0%';
 let stream,recorder,chunks=[];
 try{
  stream=canvas.captureStream(FPS);
  let audioDest=null, audioEl=null;
  if(musicFile){
   audioCtx=new (window.AudioContext||window.webkitAudioContext)();
   audioDest=audioCtx.createMediaStreamDestination();
   audioEl=new Audio(URL.createObjectURL(musicFile));audioEl.loop=true;
   sourceNode=audioCtx.createMediaElementSource(audioEl);sourceNode.connect(audioDest);sourceNode.connect(audioCtx.destination);
   audioDest.stream.getAudioTracks().forEach(t=>stream.addTrack(t));
   await audioCtx.resume();await audioEl.play();
  }
  const mime=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(x=>MediaRecorder.isTypeSupported(x))||'';
  recorder=new MediaRecorder(stream,mime?{mimeType:mime,videoBitsPerSecond:8000000}:undefined);
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  const stopped=new Promise(resolve=>recorder.onstop=resolve);
  recorder.start(500);
  const total=duration*photos.length,begin=performance.now();
  await new Promise(resolve=>{
   function tick(now){const t=(now-begin)/1000;drawExportFrame(t);$('progress').style.width=Math.min(100,t/total*100)+'%';
    if(stopRequested||t>=total){resolve();return;}requestAnimationFrame(tick);}
   requestAnimationFrame(tick);
  });
  recorder.stop();await stopped;
  if(audioEl){audioEl.pause();audioEl.src='';}
  stream.getTracks().forEach(t=>t.stop());
  if(audioCtx){await audioCtx.close();audioCtx=null;}
  if(!stopRequested){const blob=new Blob(chunks,{type:recorder.mimeType||'video/webm'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='photo2video-1080p.webm';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);$('status').textContent='Export complete · saved photo2video-1080p.webm';$('progress').style.width='100%';}
  else $('status').textContent='Export stopped.';
 }catch(err){$('status').textContent='Export failed: '+(err.message||'Your browser may not support video recording.');}
 finally{if(stream)stream.getTracks().forEach(t=>t.stop());if(audioCtx){try{await audioCtx.close();}catch{}}exporting=false;$('export').disabled=!photos.length;$('stop').disabled=true;}
};
$('stop').onclick=()=>{stopRequested=true;};
paint();updateUI();
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
