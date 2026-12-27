const $=s=>document.querySelector(s),stage=$('#stage'),modal=$('#modal')
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 28 28"><path d="${paths[k]}"/></svg>`
const hat=`<svg class="hat" viewBox="0 0 120 100" aria-hidden="true"><g class="tip"><path fill="#111e39" d="M26 70Q37 55 39 31L51 9Q66 3 91 22L72 21 74 36Q81 60 95 68Q64 85 26 70Z"/><path d="M32 57Q60 67 87 56M30 63Q60 73 90 62M57 27l3 10 10 3-10 3-3 10-3-10-10-3 10-3ZM13 32h16m-8-8v16m67 0h18m-9-9v18"/></g><path fill="#101c34" d="M28 67C-8 70 1 90 58 90S130 71 93 67Q68 80 28 67Z"/><path d="M18 78Q60 92 102 77"/></svg>`
$('#brand').innerHTML=hat+'<span>霍格沃茨<small>HOGWARTS</small></span>'
let enabled=true,ctx,answers=[],page='home',timer,locked=false
function chime(n=0){
 if(!enabled||!window.AudioContext)return
 ctx??=new AudioContext()
 const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime
 o.frequency.value=440*2**(n/12)
 g.gain.setValueAtTime(.032,t);g.gain.exponentialRampToValueAtTime(.0001,t+1.2)
 o.connect(g).connect(ctx.destination);o.start();o.stop(t+1.3)
}
function soundUI(){
 const b=$('#sound')
 b.innerHTML=icon(enabled?'sound':'mute');b.title=enabled?'关闭音效和配乐':'开启音效和配乐';b.setAttribute('aria-label',b.title)
}
soundUI()
$('#sound').onclick=()=>{enabled=!enabled;soundUI();chime(5);if(!enabled)soundtrack.pause();else if(page==='reading')playSound()}
function popup(html){$('article').innerHTML=html;modal.showModal()}
$('#close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal)modal.close()}
$('#help').onclick=()=>popup(`<h2>关于分院</h2><p>凭直觉选择，每题选一项。可用 A 至 D 或数字键 1 至 4 作答，按 ← 返回上一题。右上角控制提示音与分院配乐。点击学院徽章可以查看介绍。</p><p>这是非官方的个人娱乐测试。28 道中文题、计分和独白均为原创。每个选择为一个学院加一票，同票时优先采用最近一次投给同票学院的选择。刷新页面会清空进度。</p><a target="_blank" rel="noopener" href="https://www.harrypotter.com/sorting-hat">前往官方分院测试 ↗</a>`)
function view(name,html){
 clearTimeout(timer);page=name;locked=false;document.body.dataset.page=name;stage.innerHTML=html;window.scrollTo(0,0)
}
const rule='<div class="rule"><i></i>✦<i></i></div>'
const primary=(id,label,k='wand')=>`<button class="primary" id="${id}">${icon(k)}${label}</button>`
function houseRow(){return '<div class="houses">'+houses.map(([name],i)=>`<button data-house="${i}">${crest(i)}${name}</button>`).join('')+'</div>'}
function home(){
 fadeSound();answers=[]
 view('home',`<section class="hero"><div class="eyebrow">THE SORTING HAT</div><h1>分院帽测试</h1>${rule}<p>戴上分院帽，发现你真正属于的学院</p>${primary('start','开始分院')}<div class="meta"><button id="mode" title="切换答题模式"></button></div>
 <small class="landscape-hint"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="10" width="20" height="12" rx="2.5"/><path d="M19 15v2M5 7a8 8 0 0 1 13-2l1 2m0-4v4h-4"/></svg>横屏体验更佳</small>
 </section>${houseRow()}`)
 const mode=()=>{$('#mode').textContent=(full?'完整 28 题 · 约 8 分钟':'随机 8 题 · 约 3 分钟')+'　⇄'}
 // Pick the random set once so the prefetched image matches the first question.
 function prepareHome(){
  mode()
  prepare()
  sceneImages.clear()
  if(document.readyState==='complete')warmFirst()
 }
 prepareHome()
 $('#mode').onclick=()=>{full=!full;prepareHome()}
 $('#start').onclick=start
}
$('#brand').onclick=()=>{
 if(locked)return
 if(page==='quiz'||page==='reading'){
 popup('<h2>离开分院仪式？</h2><p>回到首页将清空本次选择。</p><button id="leave">确认离开</button>')
 $('#leave').onclick=()=>{modal.close();home()}
 }else home()
}
stage.onclick=e=>{
 const b=e.target.closest('button')
 if(!b||locked)return
 if(b.hasAttribute('data-house')){
 const i=+b.dataset.house,[name,en,,traits,desc]=houses[i]
 chime(i+3);popup(`${crest(i)}<h2>${name}</h2><small>${en.toUpperCase()}</small><h3>${traits}</h3><p>${desc}</p>`)
 }
 if(b.hasAttribute('data-choice')){
 choose(b)
 }
}
document.addEventListener('keydown',e=>{
 if(locked||page!=='quiz'||modal.open||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
 if(e.key==='ArrowLeft')$('#prev').click()
 if(/^[a-d]$/i.test(e.key))document.querySelectorAll('[data-choice]')['abcd'.indexOf(e.key.toLowerCase())].click()
 if(/^[1-4]$/.test(e.key))document.querySelectorAll('[data-choice]')[+e.key-1].click()
})
function ranking(){
 return houses.map((_,i)=>({i,count:answers.filter(v=>v===i).length})).sort((a,b)=>b.count-a.count||answers.lastIndexOf(b.i)-answers.lastIndexOf(a.i))
}
function reading(){
 const [first,second]=ranking(),winner=first.i
 const memory=n=>quiz[n][answers[n]+2][2]
 const other=answers.findIndex(a=>a===second.i)
 const lines=['唔……让我瞧瞧，你心里藏了些什么？', '我记得，你'+memory(other<0?0:other)+'。', '还有，你'+memory(answers.lastIndexOf(winner))+'……', (first.count===second.count?'真难选啊。可你':'我看得出来，你')+houses[winner][5]+'。','好，我决定了。你属于……']
 view('reading',`<section class="reading"><div class="orbit">${hat}</div><h2 id="line" aria-live="polite"></h2><button id="skip">跳过独白　›</button></section>`)
 let k=0
 elapsed=0;playSound()
 function next(){
 if(modal.open){soundtrack.pause();timer=setTimeout(next,300);return}
 if(enabled&&soundtrack.paused&&k>0)playSound()
 if(k===lines.length)return result()
 const s=lines[k++];$('#line').textContent=s;$('#line').animate([{opacity:0},{opacity:1}],600)
 const ms=[2400,3600,3600,3400,2000][k-1];elapsed+=ms;timer=setTimeout(next,ms)
 }
 $('#skip').onclick=()=>{fadeSound();result()};next()
}
$('#dust').innerHTML=Array.from({length:64},()=>`<i style="left:${Math.random()*100}%;top:${Math.random()*100}%;animation-delay:-${Math.random()*10}s"></i>`).join('')
window.addEventListener('load',warmFirst,{once:true})
home()
