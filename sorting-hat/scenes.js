const soundtrack=new Audio('sanctuary.wav')
soundtrack.preload='metadata'
let fadeHandle,elapsed=0
function fadeSound(){
 clearInterval(fadeHandle)
 if(soundtrack.paused)return
 fadeHandle=setInterval(()=>{
 soundtrack.volume=Math.max(0,soundtrack.volume-.035)
 if(soundtrack.volume<.01){clearInterval(fadeHandle);soundtrack.pause()}
 },45)
}
function playSound(){
 clearInterval(fadeHandle)
 if(!enabled){soundtrack.pause();return}
 soundtrack.volume=.85
 soundtrack.playbackRate=.78
 soundtrack.currentTime=Math.min(elapsed*.00078,18)
 soundtrack.play().catch(()=>{if(page==='reading')$('#sound').title='点击开启声音'})
}
const paintings=bank.map((_,i)=>i?'art'+i:'crossing')
// Only retain images for the current question and the next two in quiz order.
const sceneImages=new Map()
function loadScene(name,priority){
 let img=sceneImages.get(name)
 if(!img){
  img=new Image()
  img.fetchPriority=priority
  img.src='webp/'+name+'.webp'
  sceneImages.set(name,img)
 }else img.fetchPriority=priority
 return img
}
function warmFirst(){
 if(page!=='home')return
 loadScene(paintings[bank.indexOf(quiz[0])],'low')
}
async function showScene(root,n){
 const names=quiz.slice(n,n+3).map(item=>paintings[bank.indexOf(item)])
 for(const key of sceneImages.keys()){
  if(!names.includes(key))sceneImages.delete(key)
 }
 const img=loadScene(names[0],'high')

 // Keep the preview visible until decoding succeeds, even on a failed request.
 try{
  await img.decode()
 }catch{
  if(!root.isConnected)return
  img.src=names[0]+'.jpg'
  try{await img.decode()}catch{return}
 }finally{
  // On slow connections, even low-priority requests can delay the visible image.
  if(root.isConnected){
   for(const name of names.slice(1))loadScene(name,'low')
  }
 }
 if(!root.isConnected)return
 const detail=root.querySelector('.detail')
 detail.style.setProperty('--img',`url("${img.src}")`)
 detail.classList.add('ready')
 root.querySelector('.preview').classList.add('hidden')
}
function start(){
 answers=[];chime(4);question()
}
// Draw each letter and its frame around the same origin, independent of font metrics.
const choiceLetters={
 A:'M-5.3 6 0-6 5.3 6M-3.5 2h7',
 B:'M-4.5-6H.8C5.4-6 5.4-.4.8-.4H-4.5M.8-.4C5.75-.4 5.75 6 .8 6H-4.5V-6',
 C:'M4.6-4.3C1.5-7.8-4.6-5.9-4.6 0S1.5 7.8 4.6 4.3',
 D:'M-4.6-6H-1C6.5-6 6.5 6-1 6H-4.6Z'
}
function choiceKey(letter){
 return `<svg class="choice-key" viewBox="-16 -16 32 32" role="img" aria-label="${letter}"><path class="diamond" d="M0-15 15 0 0 15-15 0Z"/><path d="${choiceLetters[letter]}"/></svg>`
}
function question(){
 const n=answers.length,[scene,q,...options]=quiz[n],idx=bank.indexOf(quiz[n])
 const order=[0,1,2,3].map(k=>(k*(idx%2?3:1)+idx+Math.floor(idx/4))%4)
 const prompt=q.replace(/。(?=.{3,13}$)/,'。<br>')
 view('quiz',`<div class="painting" data-scene="${paintings[idx]}"><div class="art preview"></div><div class="art detail"></div><div class="light"></div><div class="mist"></div><div class="choices">${order.map((a,k)=>`<button data-choice="${a}" data-corner="${k}"><span>${choiceKey('ABCD'[k])}<strong>${options[a][1]}</strong></span></button>`).join('')}</div><section class="prompt"><small>${String(n+1).padStart(2,'0')} / ${quiz.length} · ${scene}</small><h2>${prompt}</h2></section><button id="prev">←　${n?'上一题':'首页'}</button></div>`)
 const root=$('.painting')
 for(const b of document.querySelectorAll('[data-corner]')){
 b.onpointerenter=b.onfocus=()=>focusScene(b)
 b.onpointerleave=b.onblur=()=>{if(!locked)root.classList.remove('hover')}
 }
 $('#prev').onclick=()=>{if(locked)return;if(!n)return home();answers.pop();question()}
 showScene(root,n)
}
function focusScene(b){
 if(locked)return
 const k=Number(b.dataset.corner),s=$('.painting')
 s.style.setProperty('--x',k%2?'100%':'0%');s.style.setProperty('--y',k<2?'0%':'100%')
 s.style.setProperty('--lx',k%2?'75%':'25%');s.style.setProperty('--ly',k<2?'23%':'77%')
 s.classList.add('hover')
}
function choose(b){
 focusScene(b);locked=true
 answers.push(+b.dataset.choice)
 $('.painting').className='painting zoom'
 document.body.classList.add('leaving')
 if(answers.length===quiz.length&&enabled){
 soundtrack.volume=0
 soundtrack.play().then(()=>{if(page==='quiz')soundtrack.pause()}).catch(()=>{})
 }
 timer=setTimeout(()=>{
 document.body.classList.remove('leaving')
 if(answers.length===quiz.length)reading();else question()
 },matchMedia('(prefers-reduced-motion: reduce)').matches?250:1870)
}
function crest(i){
 return `<span class="crest crest${i}" aria-hidden="true"></span>`
}
function result(){
 const list=ranking(),i=list[0].i,[name,en,color,traits,desc]=houses[i]
 const pigments=['#ec5650','#5cafff','#ffce56','#52d9a0']
 const amounts=list.map(o=>o.count*1000/answers.length)
 const percent=amounts.map(Math.floor)
 const extra=1000-percent.reduce((s,n)=>s+n,0)
 amounts.map((v,k)=>[v-percent[k],k]).sort((a,b)=>b[0]-a[0]).slice(0,extra).forEach(([,k])=>percent[k]++)
 percent.forEach((value,k)=>percent[k]=value/10)
 const bars=list.map(({i,count},k)=>`<button data-house="${i}" class="share" style="--ink:${pigments[i]}" title="${count} / ${answers.length}">${crest(i)}<span>${houses[i][0]}</span><svg viewBox="0 0 240 34" preserveAspectRatio="none"><defs><linearGradient id="paint${i}"><stop stop-color="${pigments[i]}" stop-opacity=".38"/><stop offset=".65" stop-color="${pigments[i]}"/><stop offset="1" stop-color="${pigments[i]}" stop-opacity=".74"/></linearGradient></defs><path d="M3 17H237" stroke="#ffe0a340"/><g filter="url(#bleed)"><g style="transform:scaleX(${count/answers.length})"><path fill="url(#paint${i})" stroke="none" d="M2 16Q30 3 109 8L190 4 225 7 207 10 238 13 226 17 237 20 197 21 218 26 113 24 43 29 8 23Z"/><path d="M4 24Q94 32 212 24M28 7L180 4" stroke="${pigments[i]}" opacity=".55"/></g></g></svg><b>${percent[k]}%</b></button>`).join('')
 view('result',`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="bleed" x="-10%" y="-50%" width="120%" height="200%"><feTurbulence baseFrequency=".065 .32" numOctaves="3" result="grain"/><feDisplacementMap in="SourceGraphic" in2="grain" scale="8" xChannelSelector="R" yChannelSelector="G"/></filter></svg><section class="reveal" style="--house:${color}"><div class="identity">${crest(i)}<div class="eyebrow">${en.toUpperCase()}</div><h1>${name}</h1><h3>${traits}</h3></div><div class="report"><p>${desc}</p>${bars}<div class="actions"><button id="again">重新测试</button><button id="replay">重温分院</button></div></div></section>`)
 $('#again').onclick=()=>{fadeSound();prepare();start()};$('#replay').onclick=reading
}
