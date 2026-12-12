const $ = s => document.querySelector(s)
const tg = window.Telegram?.WebApp
const serverless = location.hostname.endsWith('.tgcloud.ai')
const cloud = serverless || !!tg?.initData || (tg?.platform && tg.platform!=='unknown' && tg.isVersionAtLeast?.('6.9'))
const dialog = $('dialog')
const key = 'nextset-preview-v1'
const today = () => new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)
const fmt = n => n.toLocaleString('uk-UA',{maximumFractionDigits:2})
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const icons = [
'M2 9v6m3-9v12m14-12v12m3-9v6M5 12h14',
'M3 3v18h18M7 15l5-6 4 3 5-7',
'M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h3',
'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12h.1m3.9 0h.1m3.9 0h.1',
'M4 16L17 3l4 4L8 20H4zM14 6l4 4'
]
const icon = i => '<svg viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>'
let data, version, tab=0, draft, selected='', busy=false
const paths=['Програма','Прогрес','Каталог','Ще']
const call = input => !serverless ? telegramJournal(tg.CloudStorage,input) : new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error()),15000)
  tg.Serverless.call('journal',input,(err,result)=>{
    clearTimeout(timer)
    err ? reject(err) : resolve(result)
  })
})
async function boot(){
  tg?.ready()
  tg?.expand()
  try {
    const row=cloud ? await call({}) : JSON.parse(localStorage.getItem(key)||'{}')
    version=row.version||0
    data=upgrade(row.data)
    render()
  } catch {
    $('main').innerHTML='Не вдалося відкрити щоденник. Перевір мережу та онови Telegram.<button class="primary" onclick="location.reload()">Повторити</button>'
  }
}
async function save(next,dest=tab){
  if(busy)return
  busy=true
  $('body').inert=true
  $('#status').textContent='Збереження…'
  try {
    if(cloud) version=(await call({version,data:next})).version
    else localStorage.setItem(key,JSON.stringify({data:next}))
    data=next
    dialog.close()
    render(dest)
  } catch {
    $('#status').textContent='Помилка запису'
    alert('Запис не підтверджено. Перевір мережу. Якщо журнал змінено на іншому пристрої, скопіюй введені значення й відкрий його знову.')
  } finally {busy=false;$('body').inert=false}
}
const total = (w,field) => w.list.flatMap(x=>x.sets).reduce((n,[kg,r])=>n+(field==='reps'?r:kg*r),0)
const allNames=()=>[...new Set([...templates.concat(data.programs).filter(p=>p.sport===sport()).flatMap(p=>p.plan.flatMap(day=>day.list)),...journal().flatMap(w=>w.list.map(x=>x.name))])]
function render(i=tab){
  tab=i
  document.body.dataset.sport=sport()
  $('#sports').innerHTML=sports.map((name,j)=>`<button aria-pressed="${sport()===j}" onclick="switchSport(${j})">${name}</button>`).join('')
  theme(localStorage.getItem('olympus-theme')==='light')
  $('#status').textContent=cloud?(serverless?'Serverless':'CloudStorage'):'Локальний перегляд'
  $('nav').innerHTML=paths.map((s,j)=>`<button class="${i===j?'active':''}" onclick="render(${j})">${icon(j)}${s}</button>`).join('')
  $('main').innerHTML=[home,progressPage,library,more][i]()
  window.scrollTo(0,0)
}
function modal(html){
  dialog.innerHTML='<div class="row"><strong>OLYMPUS</strong><button aria-label="Закрити" onclick="dialog.close()">✕</button></div>'+html
  dialog.showModal()
  dialog.scrollTop=0
}
function start(single){
  const name=single
  const program=current()
  const week=Math.floor(checkedIn()/program.plan.length)%program.weeks
  const p=weekPlan(program,week)[checkedIn()%program.plan.length]
  draft={sport:sport(),name:name||p.name,date:today(),planned:!name,program:data.active,targets:name?[]:p.list.map((name,i)=>({name,...p.targets[i]})),list:(name?[name]:p.list).map((name,i)=>({name,sets:Array.from({length:single?1:p.targets[i].sets},()=>['',''])}))}
  editor()
}
function editor(){
  modal(`<h2>${esc(draft.name)}</h2><form onsubmit="finish(event)"><input aria-label="Дата" required type="date" max="${today()}" value="${draft.date}" oninput="draft.date=this.value">
  ${draft.list.map((x,i)=>`<section><div class="row"><h3>${esc(x.name)}</h3><button type="button" aria-label="Прибрати вправу" onclick="draft.list.splice(${i},1);editor()">−</button></div>
  ${hint(x.name)}<div class="set"><small>№</small><small>Вага, кг</small><small>Повтори</small></div>
  ${x.sets.map((s,j)=>`<div class="set">${j+1}${s.map((v,k)=>`<input aria-label="${k?'Повтори':'Вага'}" type="number" inputmode="${k?'numeric':'decimal'}" min="${k}" max="9999" step="${k?1:0.01}" value="${v}" placeholder="${(draft.targets.find(t=>t.name===x.name)?.series?.[j]||draft.targets.find(t=>t.name===x.name))?.[k?'reps':'kg']??(k?'8':'0')}" oninput="draft.list[${i}].sets[${j}][${k}]=this.value">`).join('')}<button type="button" onclick="draft.list[${i}].sets.splice(${j},1);editor()">×</button></div>`).join('')}
  <button type="button" onclick="draft.list[${i}].sets.push(['','']);editor()">＋ Підхід</button></section>`).join('')}
  <div class="row"><input id="custom" maxlength="70" placeholder="Додаткова вправа" list="names"><datalist id="names">${allNames().map(n=>`<option value="${esc(n)}">`).join('')}</datalist><button type="button" onclick="addExercise()">＋</button></div>
  <p>Порожні підходи буде пропущено. Для власної ваги введи 0 кг.</p>
  <button class="primary">Зберегти тренування</button></form>`)
}
function addExercise(){
  const name=$('#custom').value.trim()
  if(name){draft.list.push({name,sets:[['','']]});editor();dialog.scrollTop=dialog.scrollHeight}
}
function finish(e){
  e.preventDefault()
  if($('#custom').value.trim())return alert('Натисни ＋ біля нової вправи')
  const w=structuredClone(draft)
  for(const x of w.list){
    x.sets=x.sets.filter(s=>s.some(v=>v!==''))
    if(x.sets.some(s=>s.includes('')))return alert('Вкажи вагу та повтори')
    x.sets=x.sets.map(s=>s.map(Number))
  }
  w.list=w.list.filter(x=>x.sets.length)
  if(!w.list.length)return alert('Запиши хоча б один підхід')
  offset=0;weekFocus=-1; selected=''
  save({...data,log:[...data.log,w]},1)
}
function library(){
  return '<h1>Каталог вправ</h1><p>Запис поза програмою</p><section>'+allNames().map((n,i)=>`<div class="item">${icon(0)}<span>${esc(n)}</span><button aria-label="Записати ${esc(n)}" onclick="start(allNames()[${i}])">＋</button></div>`).join('')+'</section>'
}
function more(){
  return `<h1>Ще</h1><section><h3>Моя програма</h3><button onclick="editPlan()">Редагувати вправи</button></section>
  <section><h3>Імпорт із NextSet UA</h3><p>Розділ імпорту — ${sports[sport()]}. Вибери nextset_details.csv зі старого бота. Переносимо дату, назву, вагу та повтори. Кардіо й нотатки залишаються у файлі.</p><input type="file" accept=".csv" onchange="importLog(this.files[0])"></section>
  <section><h3>Дані</h3><p>${cloud?'Щоденник у Telegram прив’язано до твого акаунта.':'Локальна версія зберігає записи лише у цьому браузері.'}</p><button onclick="backup()">Завантажити JSON</button></section>`
}
function backup(){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
  a.download='Olympus-'+today()+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function csv(text){
  let rows=[],row=[],field='',quoted=false
  for(let i=0;i<text.length;i++){
    const c=text[i]
    if(c==='"'){
      if(quoted&&text[i+1]==='"'){field+='"';i++}
      else quoted=!quoted
    }else if(!quoted&&(c===','||c==='\n')){
      row.push(field.trim());field=''
      if(c==='\n'){rows.push(row);row=[]}
    }else field+=c
  }
  if(quoted)throw Error()
  if(row.length||field)rows.push([...row,field.trim()])
  return rows
}
async function importLog(file){
  if(!file)return
  try{
    const [head,...rows]=csv(await file.text())
    if(head[0]!=='Дата тренування'||head[4]!=='Вага (кг)')throw Error()
    const sessions=new Map()
    let skipped=0
    for(const [stamp,type,name,,kg,reps] of rows){
      const date=stamp?.slice(0,10).split('.').reverse().join('-')
      if(!name||type==='Кардіо'||!kg||!(+kg>=0&&+kg<=9999)||!Number.isInteger(+reps)||+reps<1||+reps>9999||!/^\d{4}-\d\d-\d\d$/.test(date)||date>today()||data.log.some(w=>w.source===stamp)){skipped++;continue}
      if(!sessions.has(stamp))sessions.set(stamp,{date,name:'Архів NextSet',source:stamp,sport:sport(),list:[]})
      const {list}=sessions.get(stamp)
      let x=list.find(x=>x.name===name)
      if(!x){x={name,sets:[]};list.push(x)}
      x.sets.push([+kg,+reps])
    }
    if(!sessions.size)return alert('Нових силових записів немає')
    if(confirm('Додати тренувань: '+sessions.size+'? Пропущено рядків: '+skipped))
      await save({...data,log:[...data.log,...sessions.values()]},1)
  }catch{alert('Перевір формат CSV NextSet')}
}
function theme(light){
  document.documentElement.dataset.theme=light?'light':'dark'
  $('#theme').textContent=light?'☾':'☼'
  $('#theme').ariaLabel=light?'Темна тема':'Світла тема'
  if(tg?.isVersionAtLeast?.('6.9')&&cloud){
    tg.setHeaderColor(light?'#faf6ee':'#0c0a0b')
    tg.setBackgroundColor(light?'#faf6ee':'#0c0a0b')
  }
}
function toggleTheme(){
  const light=document.documentElement.dataset.theme!=='light'
  localStorage.setItem('olympus-theme',light?'light':'dark')
  theme(light)
}
boot()
