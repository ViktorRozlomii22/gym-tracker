const $ = s => document.querySelector(s)
const tg = window.Telegram?.WebApp
const cloud = location.hostname.endsWith('.tgcloud.ai') || !!tg?.initData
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
const catalog = ['Жим лежачи','Жим гантелей','Віджимання','Тяга блока','Підтягування','Згинання рук','Присідання','Румунська тяга','Випади','Станова тяга','Жим ногами','Жим стоячи']
const initial = {log:[],plan:['Груди й трицепс','Спина й біцепс','Ноги й сідниці'].map((name,i)=>({name,list:catalog.slice(i*3,i*3+3)}))}
let data, version, tab=0, draft, selected='', busy=false
const paths=['Програма','Прогрес','Каталог','Ще']
const call = input => new Promise((resolve,reject)=>{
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
    data=row.data||initial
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
const count = ()=>data.log.filter(x=>x.planned).length
const allNames=()=>[...new Set([...catalog,...data.plan.flatMap(p=>p.list),...data.log.flatMap(w=>w.list.map(x=>x.name))])]
function render(i=tab){
  tab=i
  $('#status').textContent=cloud?'Telegram Cloud':'Локальний перегляд'
  $('nav').innerHTML=paths.map((s,j)=>`<button class="${i===j?'active':''}" onclick="render(${j})">${icon(j)}${s}</button>`).join('')
  $('main').innerHTML=[home,progressPage,library,more][i]()
  window.scrollTo(0,0)
}
function home(){
  const n=data.plan.length, done=count()%(4*n), p=data.plan[done%n], week=Math.floor(done/n)+1
  return `<div class="row"><h1>Силова програма</h1><button aria-label="Редагувати план" onclick="editPlan()">${icon(4)}</button></div>
  <p>Цикл ${1+Math.floor(count()/(4*n))} · Тиждень ${week} із 4 · ${n} дні на тиждень</p>
  <section class="hero"><div class="tag">НАСТУПНЕ · ДЕНЬ ${1+done%n}</div><h2>${esc(p.name)}</h2>
  <span class="chip">${icon(0)} Вправи · ${p.list.length}</span><span class="chip">Тиждень ${week}</span>
  <button onclick="start()">Почати　›</button></section>
  <section><div class="stats"><div><b>${done}</b> / ${4*n}<small>Виконано тренувань</small></div><div><b>${week}</b> / 4<small>Тиждень циклу</small></div></div><progress value="${done}" max="${4*n}"></progress></section>
  <section>${[0,1,2,3].map(w=>`<details ${week===w+1?'open':''}><summary>Тиждень ${w+1}　<small>${Math.min(n,Math.max(0,done-n*w))}/${n}</small></summary>${data.plan.map((d,i)=>`<div class="item"><span>${esc(d.name)}<small>${d.list.map(esc).join(' · ')}</small></span><b class="accent">${w*n+i<done?'✓':w*n+i===done?'Далі':''}</b></div>`).join('')}</details>`).join('')}</section>`
}
function modal(html){
  dialog.innerHTML='<div class="row"><strong>NextSet UA</strong><button aria-label="Закрити" onclick="dialog.close()">✕</button></div>'+html
  dialog.showModal()
  dialog.scrollTop=0
}
function editPlan(){
  modal('<h2>Моя програма</h2><p>Введи вправи через кому. Зміни діятимуть для всіх тижнів.</p><form onsubmit="updatePlan(event)">'+data.plan.map((p,i)=>`<label>День ${i+1}<input required maxlength="45" value="${esc(p.name)}"></label><label>Вправи<input required maxlength="500" value="${esc(p.list.join(', '))}"></label>`).join('')+'<button class="primary">Зберегти план</button></form>')
}
function updatePlan(e){
  e.preventDefault()
  const v=[...dialog.querySelectorAll('input')].map(x=>x.value.trim())
  const plan=data.plan.map((_,i)=>({name:v[2*i],list:v[2*i+1].split(',').map(s=>s.trim()).filter(Boolean)}))
  if(plan.some(p=>!p.name||!p.list.length))return alert('Заповни всі дні')
  save({...data,plan})
}
function start(name){
  const p=data.plan[count()%data.plan.length]
  draft={name:name||p.name,date:today(),planned:!name,list:(name?[name]:p.list).map(name=>({name,sets:[['','']]}))}
  editor()
}
function editor(){
  modal(`<h2>${esc(draft.name)}</h2><form onsubmit="finish(event)"><input aria-label="Дата" required type="date" max="${today()}" value="${draft.date}" oninput="draft.date=this.value">
  ${draft.list.map((x,i)=>`<section><div class="row"><h3>${esc(x.name)}</h3><button type="button" aria-label="Прибрати вправу" onclick="draft.list.splice(${i},1);editor()">−</button></div>
  <div class="set"><small>№</small><small>Вага, кг</small><small>Повтори</small></div>
  ${x.sets.map((s,j)=>`<div class="set">${j+1}${s.map((v,k)=>`<input aria-label="${k?'Повтори':'Вага'}" type="number" inputmode="${k?'numeric':'decimal'}" min="${k}" max="9999" step="${k?1:0.01}" value="${v}" placeholder="${k?'8':'0'}" oninput="draft.list[${i}].sets[${j}][${k}]=this.value">`).join('')}<button type="button" onclick="draft.list[${i}].sets.splice(${j},1);editor()">×</button></div>`).join('')}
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
  selected=''
  save({...data,log:[...data.log,w]},1)
}
function progressPage(){
  const names=[...new Set(data.log.flatMap(w=>w.list.map(x=>x.name)))]
  const rows=data.log.map(w=>({...w,list:w.list.filter(x=>!selected||x.name===selected)})).filter(w=>w.list.length).sort((a,b)=>b.date.localeCompare(a.date))
  const weeks=Array.from({length:6},(_,i)=>{
    const d=new Date(today()+'T12:00Z')
    d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7-7*(5-i))
    return d.toISOString().slice(0,10)
  })
  function chart(title,field){
    const values=weeks.map((date,i)=>rows.filter(w=>w.date>=date&&w.date<(weeks[i+1]||'9999')).reduce((n,w)=>n+total(w,field),0))
    return `<section><h3>${title}</h3><div class="chart">${values.map((v,i)=>`<div class="bar" style="height:${v/Math.max(1,...values)*100}%"><b>${fmt(v)}</b><small>${weeks[i].slice(5).split('-').reverse().join('.')}</small></div>`).join('')}</div></section>`
  }
  return `<h1>Прогрес</h1><p>Останні 6 тижнів · від понеділка</p><select aria-label="Вправа" onchange="selected=this.value;render()"><option value="">Усі вправи</option>${names.map(n=>`<option value="${esc(n)}" ${selected===n?'selected':''}>${esc(n)}</option>`).join('')}</select>
  ${chart('Тоннаж, кг','kg')}${chart('Кількість повторів','reps')}
  <h3>Історія тренувань</h3>${rows.map(w=>`<details><summary>${esc(w.name)} · ${fmt(total(w))} кг<small>${w.date}</small></summary>${w.list.map(x=>`<p>${esc(x.name)} · ${x.sets.map(([k,r])=>fmt(k)+' кг × '+r).join(', ')}</p>`).join('')}</details>`).join('')||'<p>Збережи перше тренування, щоб побачити результати.</p>'}`
}
function library(){
  return '<h1>Каталог вправ</h1><p>Запис поза програмою</p><section>'+allNames().map((n,i)=>`<div class="item">${icon(0)}<span>${esc(n)}</span><button aria-label="Записати ${esc(n)}" onclick="start(allNames()[${i}])">＋</button></div>`).join('')+'</section>'
}
function more(){
  return `<h1>Ще</h1><section><h3>Моя програма</h3><button onclick="editPlan()">Редагувати вправи</button></section>
  <section><h3>Імпорт із NextSet UA</h3><p>Вибери nextset_details.csv зі старого бота. Переносимо дату, назву, вагу та повтори. Кардіо й нотатки залишаються у файлі.</p><input type="file" accept=".csv" onchange="importLog(this.files[0])"></section>
  <section><h3>Дані</h3><p>${cloud?'Щоденник у Telegram Serverless прив’язано до твого акаунта.':'Локальна версія зберігає записи лише у цьому браузері.'}</p><button onclick="backup()">Завантажити JSON</button></section>`
}
function backup(){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
  a.download='NextSet-'+today()+'.json'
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
      if(!sessions.has(stamp))sessions.set(stamp,{date,name:'Архів NextSet',source:stamp,list:[]})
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
boot()
