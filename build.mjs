import {readFileSync, writeFileSync, readdirSync, existsSync} from 'node:fs'
const read = f => readFileSync(f,'utf8').trim()
const save = (file,data) => writeFileSync(file,data+'\n')
const site = 'https://' + (existsSync('CNAME') ? read('CNAME') : 'nuaaflash.github.io')
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function paragraph(text){
  const photo=text.match(/^!\[([^\]]+)\]\((assets\/[a-z0-9-]+\.(?:jpg|webp|png))\)$/)
  if(photo){
    if(!existsSync(photo[2])) throw Error(photo[2])
    return '<figure class="essay-photo"><img src="'+photo[2]+'" alt="'+esc(photo[1])+'"></figure>'
  }
  if(text.startsWith('## ')) return '<h2>'+esc(text.slice(3))+'</h2>'
  if(text.startsWith('> ')) return '<aside>'+esc(text.slice(2))+'</aside>'
  if(/^`[^`]+`$/.test(text)) return '<pre><code>'+esc(text.slice(1,-1))+'</code></pre>'
  const inline=esc(text).replace(/`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^\s)]+|[a-z0-9-]+\.html)\)/g,
    (_,code,label,url)=>code ? '<code>'+code+'</code>' : '<a href="'+url+'">'+label+'</a>')
  return '<p>'+inline.replace(/\\\r?\n/g,'<br>')+'</p>'
}
const posts = readdirSync('posts').filter(f=>f.endsWith('.md')).map(f=>{
  const [head,...paragraphs]=read('posts/'+f).split(/\r?\n\s*\r?\n/)
  const [published,title,img,summary,video,detail,poster]=head.split(/\r?\n/)
  const date=published.slice(0,10)
  if(!summary || !existsSync('assets/'+img) || (video && video!=='game' && !existsSync('assets/'+video))) throw Error(f)
  const game=video==='game'?f.replace(/\.md$/, '/index.html'):null
  if(game && !existsSync(game)) throw Error(game)
  return {date,game,action:game?esc(detail||"立即试玩"):null,title:esc(title),img,summary:esc(summary),video,duration:game?null:detail,poster,url:f.replace(/\.md$/,'.html'),type:video==='game'?'游戏':video&&!poster?'录屏':'文章',
    published,body:paragraphs.map(paragraph).join('\n')}
}).sort((a,b)=>b.date.localeCompare(a.date)||b.url.localeCompare(a.url))
const paths={
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
 moon:'M21 14A9.5 9.5 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
 pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 work:'M2 7h20v14H2zM8 7V4q0-1 1-1h6q1 0 1 1v3M2 12q10 4 20 0M12 13v3',
 school:'M1 9l11-5 11 5-11 5zM5 11v6q7 5 14 0v-6M22 10v7',
 rss:'M4 4a16 16 0 0 1 16 16M4 11a9 9 0 0 1 9 9M6 19a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 文章:'M5 2h10l4 4v16H5ZM14 2v6h5M9 12h6m-6 4h5',
 游戏:'M8 6h8q4 0 5 5l1 7q-1 4-5-1l-1-2H8l-1 2q-4 5-5 1l1-7q1-5 5-5ZM6 11h4m-2-2v4m8-1h.2m1.8-2h.2',
 录屏:'M3 5h13v14H3zM16 10l6-4v12l-6-4',
 close:'M5 5l14 14M5 19 19 5'
}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
const bio=`<div class="bio"><p>${icon('work')}Staff Engineer · 三星（电子）中国研发中心</p><p>${icon('school')}南京航空航天大学 · 16 院</p><p>${icon('pin')}中国 · 南京</p></div>
<a class="red" target="_blank" rel="noopener" href="https://www.xiaohongshu.com/search_result?keyword=95447366028&amp;type=54"><b>小红书</b> Shelhan · 95447366028 ↗</a>`
const intro='我是 Shelhan，生活在南京的工程师。在这里分享技术文章、试用录屏和一些旧作。'
function page(file,name,body,desc=intro,img='nanjing.jpg'){
 const title=name==='首页'?'Shelhan 的个人博客':name+' · Shelhan'
 save(file,`<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${desc}">
<link rel="canonical" href="${site}/${file==='index.html'?'':file}">
<meta property="og:title" content="${title}"><meta property="og:image" content="${site}/assets/${img}">
<link rel="icon" href="assets/plane.svg"><link rel="alternate" type="application/rss+xml" href="feed.xml" title="Shelhan">
<script>try{document.documentElement.dataset.theme=localStorage.theme||'light'}catch{}</script>
<link rel="stylesheet" href="style.css"><script defer src="app.js"></script></head>
<body><header><div class="wrap bar"><a class="brand" href="index.html"><img width="36" height="36" src="assets/plane.svg" alt="">Shelhan</a>
<nav>${[['首页','index.html'],['归档','archive.html'],['关于我','about.html']].map(([label,url])=>`<a href="${url}" ${label===name?'aria-current="page"':''}>${label}</a>`).join('')}</nav>
<button id="search" aria-label="搜索内容">${icon('search')}</button><button id="theme" aria-label="切换深浅色">${icon('moon')}${icon('sun')}</button></div></header>
<main class="wrap">${body}</main>
<footer class="wrap"><span>© 2026 Shelhan</span><a href="feed.xml">${icon('rss')} RSS 订阅</a></footer>
<dialog aria-label="站内搜索"><div>${icon('search')}<input type="search" autofocus placeholder="搜索文章、录屏和游戏" aria-label="关键词"><button aria-label="关闭">${icon('close')}</button></div>
<section>${posts.map(p=>`<a href="${p.url}" data-text="${esc(p.body.replace(/<[^>]*>/g,''))}">${p.title}<small>${p.type} · ${p.date}</small></a>`).join('')}<p hidden>没有找到相关内容</p></section></dialog>
</body></html>`)
}
const hero=`<section class="hero"><div><h1>你好，我是 <em>Shelhan</em></h1>${bio}</div><img src="assets/nanjing.jpg" width="1440" height="720" alt="南京长江大桥水彩画"></section>`
page('index.html','首页',hero+`<section class="heading"><h2>最近更新</h2><div class="filters">${['全部','文章','录屏','游戏'].map(t=>`<button aria-pressed="${t==='全部'}">${t}</button>`).join('')}</div></section>
<div class="grid">${posts.map(p=>`<article class="card" data-type="${p.type}" data-video="${!!p.poster}"><a class="cover" aria-label="${p.game?'开始体验 '+p.title:p.title}" href="${p.game||p.url}"><img src="assets/${p.img}" alt="">${p.type==='游戏'?'<span>立即试玩 ↗</span>':p.video?`<i>▶</i><span>${p.duration||'录屏'}</span>`:''}</a>
<a href="${p.url}"><div class="meta"><strong>${icon(p.type)}${p.type}${p.poster?" + 录屏":""}</strong> · <time>${p.date.replaceAll('-','.')}</time></div>
<h3>${p.title}</h3><p>${p.summary}</p></a></article>`).join('')}</div><p id="empty" hidden>暂时还没有相关内容。</p>`)
page('archive.html','归档',`<section class="reading"><h1>归档</h1>${posts.map(p=>`<a class="row" href="${p.url}"><time>${p.date}</time>${icon(p.type)}${p.title}</a>`).join('')}</section>`)
page('about.html','关于我',hero+`<article class="reading about"><h2>关于这个博客</h2><p>我喜欢把调试时遇到的问题写下来。比如，电视上的浮窗为什么总在按下 Home 键几秒后消失？一句语音指令，又要经过多少步才能让屏幕有反应？</p><p>这里收集了我的排查过程、实测数据和试用录屏。内容仅代表个人观点。也可以在小红书搜索小红书号 95447366028 找到我。</p><a href="archive.html">浏览全部内容 →</a></article>`)
function player(p){
  return `<video controls playsinline preload="none" poster="assets/${p.poster||p.img}" src="assets/${p.video}"></video>`
}
const play = p => `<a class="play" href="${p.game}">${p.action} ↗</a>`
const timeline = `<figure class="timeline">
<figcaption>两项任务的运行时间 <small>12 月 27 日 · 南京时间</small></figcaption>
<div>新闻报告 · 118 秒</div><div class="track"><i style="width:37.7%"></i></div>
<div>电影推荐 · 279 秒</div><div class="track"><i style="margin-left:10.5%;width:89.5%"></i></div>
<small>10:49:08 <span>10:54:21</span></small>
</figure>`
const references = `<p>模型能力见 <a href="https://github.com/OpenBMB/MiniCPM-o">MiniCPM-o 项目说明</a>。桌面端的实现可对照 <a href="https://github.com/OpenBMB/CPM-o-Desktop">CPM-o Desktop 源码</a>和<a href="https://github.com/OpenBMB/CPM-o-Desktop/blob/main/docs/architecture.md">架构文档</a>。</p>
<p>本文时间取自 2026 年 12 月 27 日上午的一次本机会话，按任务创建和最后更新时间计算，四舍五入到秒。结果仅描述这次运行。</p>`
for(const p of posts){
  const body=p.body.replace(/<p>\[(road|euler|tsp|results)\]<\/p>/g,(_,name)=>read('figures/'+name+'.html'))
    .replace('<p>[video]</p>',()=>player(p))
    .replace('<p>[timeline]</p>',timeline).replace('<p>[references]</p>',references)
  page(p.url,p.title,`<article class="reading"><a href="index.html">← 返回首页</a>
<h1>${p.title}</h1><small>Shelhan · ${p.date} · ${p.type}${p.poster?' + 录屏':''}</small>
${p.type==='录屏'?player(p):p.game?play(p):''}${body}
<a href="archive.html">浏览全部内容 →</a></article>`,p.summary,p.img)
}
save('feed.xml',`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Shelhan</title><link>${site}/</link><description>${intro}</description>
${posts.map(p=>`<item><title>${p.title}</title><guid>${site}/${p.url}</guid><link>${site}/${p.url}</link><pubDate>${new Date(p.published).toUTCString()}</pubDate><description>${p.summary}</description></item>`).join('\n')}</channel></rss>`)
