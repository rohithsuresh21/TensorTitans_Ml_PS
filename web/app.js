import {hero} from './hero.js';
hero((T,g)=>{const grid=new T.GridHelper(26,26,0x6b543a,0x3d3024);g.add(grid);const ring=new T.Mesh(new T.RingGeometry(4,4.12,64),new T.MeshBasicMaterial({color:0xffb000,side:2}));ring.rotation.x=-Math.PI/2;g.add(ring);
const sweep=new T.Mesh(new T.CircleGeometry(11,32,0,.6),new T.MeshBasicMaterial({color:0xffb000,transparent:true,opacity:.18,side:2}));sweep.rotation.x=-Math.PI/2;g.add(sweep);
const people=[0,1,2,3,4].map(i=>{const m=new T.Mesh(new T.CapsuleGeometry(.3,.9),new T.MeshBasicMaterial({color:0xf6eee3,wireframe:true}));g.add(m);return m});
return(t,mx)=>{sweep.rotation.z=t;people.forEach((p,i)=>{const r=3+Math.sin(t*.4+i*2)*3.5,a=i*1.3+t*.15;p.position.set(Math.cos(a)*r,.8,Math.sin(a)*r);p.material.color.set(r<4?0xff4d2e:0xf6eee3)});g.rotation.set(.55,mx*.8,0);g.position.y=-1}});
const $=id=>document.getElementById(id),cv=$('view'),x=cv.getContext('2d'),video=document.createElement('video');video.muted=true;video.playsInline=true;video.loop=true;
const S=416,off=document.createElement('canvas');off.width=off.height=S;const ox=off.getContext('2d',{willReadFrequently:true});
let ort,session,zone=[],boxes=[],busy=false,inside=false,last=0;
try{ort=await import('./vendor/ort.wasm.min.mjs');ort.env.wasm.wasmPaths=new URL('./vendor/',import.meta.url).href;ort.env.wasm.proxy=true;ort.env.wasm.numThreads=crossOriginIsolated?Math.max(1,Math.min(4,(navigator.hardwareConcurrency||2)-1)):1;session=await ort.InferenceSession.create('yolo11n.onnx');$('cam').disabled=$('vid').disabled=false;$('status').textContent='Ready. Choose a camera or a video.'}catch(e){console.error(e);$('status').textContent='The detector did not load. Reload the page.'}
const inPoly=(px,py)=>zone.reduce((c,[ax,ay],i)=>{const[bx,by]=zone[(i+1)%zone.length];return(ay>py)!==(by>py)&&px<(bx-ax)*(py-ay)/(by-ay)+ax?!c:c},false);
async function detect(){busy=true;const k=Math.min(S/cv.width,S/cv.height);ox.fillStyle='#727272';ox.fillRect(0,0,S,S);ox.drawImage(video,0,0,cv.width*k,cv.height*k);
 const d=ox.getImageData(0,0,S,S).data,inp=new Float32Array(3*S*S);for(let i=0;i<S*S;i++)for(let c=0;c<3;c++)inp[c*S*S+i]=d[i*4+c]/255;
 const o=(await session.run({images:new ort.Tensor('float32',inp,[1,3,S,S])})).output0,n=o.dims[2],a=o.data,found=[];
 for(let i=0;i<n;i++){const s=a[4*n+i];if(s<.4)continue;const w=a[2*n+i]/k,h=a[3*n+i]/k;found.push({x:a[i]/k-w/2,y:a[n+i]/k-h/2,w,h,s})}
 const iou=(p,q)=>{const i=Math.max(0,Math.min(p.x+p.w,q.x+q.w)-Math.max(p.x,q.x))*Math.max(0,Math.min(p.y+p.h,q.y+q.h)-Math.max(p.y,q.y));return i/(p.w*p.h+q.w*q.h-i)};
 boxes=found.sort((p,q)=>q.s-p.s).filter((b,i,all)=>!all.slice(0,i).some(c=>iou(b,c)>.5));boxes.forEach(b=>b.in=zone.length>2&&inPoly(b.x+b.w/2,b.y+b.h));busy=false}
function log(){const li=document.createElement('li'),im=new Image();im.src=cv.toDataURL('image/jpeg',.6);im.alt='Snapshot';li.append(im,new Date().toLocaleTimeString());const l=$('alerts');if(!l.querySelector('img'))l.replaceChildren();l.prepend(li);while(l.children.length>20)l.lastChild.remove()}
function draw(){requestAnimationFrame(draw);x.clearRect(0,0,cv.width,cv.height);const live=video.readyState>=2;if(live){x.drawImage(video,0,0,cv.width,cv.height);if(!busy&&session)detect().catch(e=>{console.error(e);busy=false})}
 const hit=boxes.some(b=>b.in);if(zone.length){x.beginPath();zone.forEach(p=>x.lineTo(...p));x.closePath();x.lineWidth=2;x.strokeStyle=x.fillStyle=hit?'#ff4d2e':'#ffb000';x.stroke();x.globalAlpha=.18;x.fill();x.globalAlpha=1;zone.forEach(p=>x.fillRect(p[0]-3,p[1]-3,6,6))}
 boxes.forEach(b=>{x.strokeStyle=b.in?'#ff4d2e':'#7dffb0';x.strokeRect(b.x,b.y,b.w,b.h)});if(live&&hit&&!inside&&performance.now()-last>3000){log();last=performance.now()}inside=hit}
draw();
cv.onclick=e=>{const r=cv.getBoundingClientRect();zone.push([(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height])};$('clear').onclick=()=>zone=[];
async function start(){await video.play();window.busy=true;cv.height=640*video.videoHeight/video.videoWidth;cv.style.aspectRatio=`${cv.width}/${cv.height}`;zone=[];boxes=[];$('status').textContent='Watching. Click the picture to draw the zone.'}
$('cam').onclick=async()=>{try{video.srcObject=await navigator.mediaDevices.getUserMedia({video:true});await start()}catch{$('status').textContent='Camera access was blocked. Allow it in the browser, or open a video.'}};
$('vid').onclick=()=>$('file').click();$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;video.srcObject=null;video.src=URL.createObjectURL(f);try{await start()}catch{$('status').textContent='That video would not play. Try an MP4 or WebM file.'}};
