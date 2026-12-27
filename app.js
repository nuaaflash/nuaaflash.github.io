const $ = selector => document.querySelector(selector)
const dialog = $('dialog')
const input = $('input')
function search() {
  const term = input.value.trim().toLowerCase()
  for (const item of dialog.querySelectorAll('a')) {
    item.hidden = !(item.textContent + item.dataset.text).toLowerCase().includes(term)
  }
  $('dialog p').hidden = !!$('dialog a:not([hidden])')
}
$('#search').onclick = () => {
  dialog.showModal()
  input.select()
}
input.oninput = search
$('dialog button').onclick = () => dialog.close()
dialog.onclick = e => {
  if (e.target === dialog) dialog.close()
}
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    $('#search').click()
  }
})
$('#theme').onclick = () => {
  const root = document.documentElement
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  try { localStorage.theme = root.dataset.theme } catch {}
}
for (const button of document.querySelectorAll('.filters button')) {
  button.onclick = () => {
    $('.filters [aria-pressed=true]').setAttribute('aria-pressed', 'false')
    button.setAttribute('aria-pressed', 'true')
    for (const card of document.querySelectorAll('.card')) {
      card.hidden = button.textContent !== '全部' && card.dataset.type !== button.textContent &&
        !(button.textContent === '录屏' && card.dataset.video === 'true')
    }
    $('#empty').hidden = !!$('.card:not([hidden])')
  }
}

if ($('#road')) {
  const speed = $('#speed'), jobs = $('#jobs')
  let frame
  // Six independent jobs. The vehicle receives a single input bundle.
  function estimate(n) {
    const fixed = (6 - n) * 0.25
    const mobile = n ? (3 + n) / 10 : 0
    const limit = 12 / speed.value
    return { n, fixed, mobile, limit, total: mobile > limit ? Infinity : Math.max(fixed, mobile) }
  }
  function position(fraction) {
    $('#car').setAttribute('transform', 'translate(' + (48 + 462 * fraction) + ' 0)')
  }
  function renderRoad() {
    cancelAnimationFrame(frame)
    $('#clockMark').setAttribute('opacity', 0)
    position(0)
    const state = estimate(Number(jobs.value))
    const { fixed, mobile, limit, total } = state
    $('#speedLabel').value = speed.value + ' 米/秒'
    $('#jobsLabel').value = jobs.value + ' 道'
    for (const [bar, label, seconds] of [['fixed','ft',fixed],['mobile','mt',mobile]]) {
      $('#' + bar).setAttribute('width', 410 * seconds / 1.5)
      $('#' + label).textContent = seconds.toFixed(2) + ' 秒'
    }
    $('#mobile').setAttribute('fill', mobile > limit ? '#d35d36' : '#119989')
    $('#verdict').value = '还能连通 ' + limit.toFixed(2) + ' 秒。' + (total === Infinity
      ? '车开走了，还差 ' + (mobile - limit).toFixed(2) + ' 秒才能做完。'
      : '收齐答案用时 ' + total.toFixed(2) + ' 秒。' + (!mobile ? '这次全由路边计算机完成。' : ''))
    return state
  }
  speed.oninput = jobs.oninput = renderRoad
  $('#best').onclick = () => {
    const options = Array.from({length:7}, (_,n) => estimate(n))
    jobs.value = options.sort((a,b) => a.total - b.total)[0].n
    renderRoad()
  }
  $('#run').onclick = () => {
    const {limit,total} = renderRoad()
    const start = performance.now()
    const stop = Math.min(limit,total)
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    function step(now) {
      const t = reduce ? stop : Math.min(stop, Math.max(0,now-start)/3000)
      position(t / limit)
      $('#clockMark').setAttribute('opacity', 1)
      $('#clockMark').setAttribute('transform', 'translate(' + (410 * t / 1.5) + ' 0)')
      if(t < stop) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
  }
  renderRoad()
}
if ($('#euler')) {
  const buttons = [...document.querySelectorAll('#euler button')]
  function renderEuler(){
    const [ac,bd] = buttons.map(button => {
      const enabled = button.getAttribute('aria-pressed') === 'true'
      $('#' + button.dataset.edge).classList.toggle('on',enabled)
      return enabled
    })
    document.querySelectorAll('#euler circle').forEach((circle,i) => {
      const odd = i % 2 ? bd : ac
      circle.classList.toggle('odd',odd)
      circle.nextElementSibling.textContent = odd ? 3 : 2
    })
    $('#euler output').value = ac && bd ? '四个奇度顶点，不能一笔画完。' :
      ac || bd ? '半欧拉图。试试 ' + (ac ? 'A → B → C → D → A → C' : 'B → C → D → A → B → D') :
      '欧拉图。沿 A → B → C → D → A 回到原点。'
  }
  for (const button of buttons) {
    button.onclick = () => {
      button.setAttribute('aria-pressed',button.getAttribute('aria-pressed') !== 'true')
      renderEuler()
    }
    $('#' + button.dataset.edge).onclick = () => button.click()
  }
  renderEuler()
}
if ($('#tsp')) {
  const select = $('#tsp select')
  function compareRoutes(){
    const d = select.selectedOptions[0].dataset.dist.split(',').map(Number)
    document.querySelectorAll('#tsp .meter').forEach((row,i) => {
      row.querySelector('b').textContent = d[i]
      row.querySelector('i').style.width = d[i] / Math.max(...d) * 100 + '%'
    })
    $('#tsp output').value = select.value + ' 这次用遗传算法，路程比贪心算法短了 ' +
      ((1 - d[1]/d[0])*100).toFixed(2) + '%。'
  }
  select.onchange = compareRoutes
  compareRoutes()
}
