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
