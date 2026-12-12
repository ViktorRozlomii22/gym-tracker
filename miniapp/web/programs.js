const templates = [
  ['5 × 5','Базові рухи · три дні',6,[
    ['Присідання та жим','Присідання:5:5','Жим лежачи:5:5','Тяга штанги в нахилі:3:8'],
    ['Станова тяга','Станова тяга:3:5','Жим стоячи:3:5','Підтягування:3:6'],
    ['Жим та присідання','Жим лежачи:5:5','Присідання:5:5','Тяга блока:3:8']]],
  ['Силове триборство','Присідання / жим / тяга',4,[
    ['Присідання','Присідання:4:4','Жим лежачи:3:6','Випади:3:8'],
    ['Жим лежачи','Жим лежачи:5:3','Жим вузьким хватом:3:6','Тяга блока:3:10'],
    ['Станова тяга','Станова тяга:4:3','Присідання з паузою:3:4','Підтягування:3:8']]],
  ['Верх / низ · сила','Два дні на кожну частину тіла',8,[
    ['Важкий жим','Жим лежачи:5:3','Жим стоячи:3:5','Тяга блока:3:8'],
    ['Присідання','Присідання:5:3','Румунська тяга:3:6'],
    ['Об’ємний жим','Жим лежачи:4:6','Підтягування:3:8'],
    ['Станова тяга','Станова тяга:3:3','Присідання:3:6']]],
  ['Full Body','Усе тіло · базові рухи',6,[
    ['Усе тіло A','Присідання:3:8','Жим лежачи:3:8','Тяга блока:3:10'],
    ['Усе тіло Б','Румунська тяга:3:8','Жим стоячи:3:8','Підтягування:3:6'],
    ['Усе тіло В','Жим ногами:3:10','Жим гантелей:3:10','Тяга гантелі:3:10']]],
  ['Upper / Lower','Верх / низ · чотири дні',8,[
    ['Верх A','Жим лежачи:4:6','Тяга блока:4:8','Жим стоячи:3:8'],
    ['Низ A','Присідання:4:6','Румунська тяга:3:8','Випади:3:10'],
    ['Верх Б','Підтягування:3:6','Жим гантелей:3:10','Згинання рук:3:10'],
    ['Низ Б','Станова тяга:3:5','Жим ногами:3:10','Згинання ніг:3:12']]],
  ['Push / Pull / Legs','Жим / тяга / ноги',4,[
    ['Жим','Жим лежачи:3:8','Жим стоячи:3:10','Розгинання рук:3:12'],
    ['Тяга','Підтягування:3:6','Тяга гантелі:3:8','Згинання рук:3:10'],
    ['Ноги','Присідання:3:8','Румунська тяга:3:8','Випади:3:10']]],
  ['З власною вагою','Вдома · без обладнання',4,[
    ['Усе тіло A','Присідання без ваги:3:12','Віджимання:3:8','Сідничний міст:3:12'],
    ['Усе тіло Б','Випади:3:8','Віджимання від опори:3:10','Скручування:3:10']]]
].map(([title,description,weeks,days],i)=>({sport:i<3?0:1,title,description,weeks,plan:days.map(([name,...items])=>{
  const list=[],targets=[]
  for(const item of items){
    const [exercise,sets,reps]=item.split(':')
    list.push(exercise)
    targets.push({sets:+sets,reps:+reps,kg:''})
  }
  return {name,list,targets}
})}))
const goal=()=>({sets:3,reps:8,kg:''})
function legacy(d){
  if(d.programs)return d
  const p={title:'Моя програма',weeks:4,plan:d.plan.map(day=>({...day,targets:day.list.map(goal)}))}
  return {...d,programs:[p],active:0,plan:p.plan}
}
const sports=['Пауерліфтинг','Бодібілдинг']
const sport=()=>current().sport
const journal=()=>data.log.filter(w=>w.sport===sport())
function upgrade(row){
  if(!row)return {programs:[templates[0],templates[3]],active:0,log:[],plan:templates[0].plan,chosen:[0,1]}
  if(row.chosen)return row
  const d=legacy(row)
  const programs=d.programs.map(p=>{
    const i=['Атлас','Геліос','Арес','Гермес'].indexOf(p.title)
    return {...p,title:i<0?p.title:templates[i+3].title,sport:1}
  })
  programs.push(templates[0])
  return {...d,programs,chosen:[programs.length-1,d.active],log:d.log.map(w=>({...w,sport:1}))}
}
function switchSport(id){
  if(id===sport())return
  selected='';weekFocus=-1;offset=0
  const active=data.chosen[id]
  save({...data,active,plan:data.programs[active].plan},tab)
}
const current=()=>data.programs[data.active]
const checkedIn=()=>data.log.filter(w=>w.planned&&(w.program??0)===data.active).length
function home(){
  if(!data.started?.[sport()])return firstScreen()
  const p=current(),{title,weeks,config}=p,n=p.plan.length,size=n*weeks
  if(config&&checkedIn()>=size)return `<h1>Цикл завершено</h1><p>${esc(title)} · ${size} занять</p><button onclick="showSchedule()">Переглянути цикл</button><button class="primary" onclick="setupCycle(${config.id})">Оновити максимуми</button><button onclick="programList()">Інші програми</button>`
  const plan=weekPlan(p,Math.floor(checkedIn()%size/n))
  const done=checkedIn()%size, index=done%n, week=Math.floor(done/n)+1, day=plan[index]
  return `<div class="row"><h1>${esc(title)}</h1><button aria-label="Редагувати план" onclick="editPlan()">${icon(4)}</button></div>
  <p>Цикл ${1+Math.floor(checkedIn()/size)} · Тиждень ${week} із ${weeks}</p>
  ${config?`<div class="row"><b class="accent">${cycles[config.id].phases[week-1]}</b><button onclick="showSchedule()">Весь цикл</button></div>`:''}
  <section class="hero"><div class="tag">ДЕНЬ 0${index+1}　/　${n}</div><h2>${esc(day.name)}</h2>
  <p>Вправи · ${day.list.length}　Підходи · ${day.targets.reduce((v,t)=>v+t.sets,0)}</p>
  <button onclick="start()">Почати　→</button></section>
  ${config?goalReport(p):''}<div class="row"><h3>Прогрес циклу</h3><b class="accent">${done} / ${size}</b></div>
  <div class="track">${plan.map((_,i)=>`<span class="${i<index?'filled':i===index?'next':''}"></span>`).join('')}</div>
  <p>Тренування цього тижня · ${index} із ${n}</p>
  <button class="primary" onclick="programList()">Усі програми　→</button>
  <section>${plan.map((d,i)=>`<details ${i===index?'open':''}><summary>${esc(d.name)} <small>${i<index?'Виконано':i===index?'Наступне':'День '+(i+1)}</small></summary>${d.list.map((name,j)=>{
    const t=d.targets[j]
    return `<div class="item"><span>${esc(name)}</span><b>${targetText(t)}</b></div>`
  }).join('')}</details>`).join('')}</section>`
}
function programList(){
  const cards=(list,preset)=>list.map((p,i)=>p.sport!==sport()?'':`<section><div class="row"><h3>${esc(p.title)}</h3><small>${!preset&&data.active===i?'Активна':''}</small></div>
  <p>${esc(p.description||p.plan.map(d=>d.name).join(' · '))}</p>
  <p>Днів на тиждень · ${p.plan.length}　Тижнів · ${p.weeks}</p>
  <div class="row"><button onclick="editPlan(${preset?'templates':'data.programs'}[${i}],${preset?-1:i})">${preset?'Налаштувати копію':p.config?(i===data.active?'Перерахувати':'Ручна копія'):'Редагувати'}</button>
  ${preset?'':`${p.config&&data.active!==i?'':'<button onclick="editPlan(data.programs['+i+'],-1)">Копія</button>'}${i===data.active?'':`<button onclick="activate(${i})">Обрати</button>`}`}</div></section>`).join('')
  modal('<h2>Цикли</h2>'+cycleCards()+'<h2>Мої системи</h2><button class="primary" onclick="editPlan(blank(),-1)">＋ Створити з нуля</button>'+cards(data.programs,false)+'<h2>Шаблони без прогресії</h2>'+cards(templates,true))
}
function activate(active,programs=data.programs,profile=data.profile){
  const chosen=[...data.chosen]
  chosen[sport()]=active
  save({...data,profile:profile?{...profile,maxes:{...data.profile?.maxes,...profile.maxes}}:undefined,started:{...data.started,[sport()]:true},active,programs,chosen,plan:programs[active].plan},0)
}
const newDay=()=>({name:'',list:[''],targets:[goal()]})
const blank=()=>({sport:sport(),title:'',weeks:4,plan:[newDay()]})
let working,slot
function editPlan(p=current(),i=data.active){
  if(p.config){
    if(i>=0&&i===data.active){showSchedule();return}
    const week=0
    p={...p,plan:weekPlan(p,week),title:p.title+' · ручна копія'}
    delete p.config
    p.plan.forEach(d=>d.targets.forEach(t=>{if(t.series){t.kg=t.series[0].kg;delete t.series}}))
    i=-1
  }
  working=structuredClone(p)
  slot=i
  drawPlan()
}
function drawPlan(){
  const scroll=dialog.scrollTop
  modal(`<button onclick="programList()">‹ Системи</button>
  <form onsubmit="storePlan(event)">
  <label>Назва системи<input required maxlength="45" value="${esc(working.title)}" oninput="working.title=this.value"></label>
  <label>Тижнів у циклі<input type="number" required min="1" max="52" value="${working.weeks}" oninput="working.weeks=this.valueAsNumber"></label>
  <datalist id="moves">${allNames().map(n=>`<option value="${esc(n)}">`).join('')}</datalist>
  ${working.plan.map((d,i)=>`<section><div class="row"><b>День ${i+1}</b>${i?'<button type="button" aria-label="Перемістити день вище" onclick="moveUp('+i+')">↑</button>':''}
  ${working.plan.length>1?`<button type="button" onclick="working.plan.splice(${i},1);drawPlan()">Вилучити день</button>`:''}</div>
  <input required maxlength="45" placeholder="Назва дня" value="${esc(d.name)}" oninput="working.plan[${i}].name=this.value">
  ${d.list.map((n,j)=>`<div class="row">${j?'<button type="button" aria-label="Перемістити вправу вище" onclick="moveUp('+i+','+j+')">↑</button>':''}<input required maxlength="70"  list="moves" placeholder="Вправа" value="${esc(n)}" oninput="working.plan[${i}].list[${j}]=this.value">
  ${d.list.length>1?`<button type="button" onclick="removeMove(${i},${j})">×</button>`:''}</div>
  <div class="row">${['sets','reps','kg'].map((key,k)=>`<label>${['Підходи','Повтори','Кг'][k]}<input type="number" ${k===2?'min="0" step=".01"':'min="1" required'} max="${k===0?30:9999}" value="${d.targets[j][key]}" oninput="working.plan[${i}].targets[${j}].${key}=this.value===''?'':this.valueAsNumber"></label>`).join('')}</div>`).join('')}
  <button type="button" onclick="addMove(${i})">＋ Вправа</button></section>`).join('')}
  ${working.plan.length<7?'<button type="button" onclick="working.plan.push(newDay());drawPlan()">＋ День</button>':''}
  <p>Дні повторюються щотижня. Зміна кількості днів перераховує позицію в циклі. Записані результати зберігаються.</p>
  <button class="primary">Зберегти й обрати</button></form>`)
  dialog.scrollTop=scroll
}
function addMove(i){
  working.plan[i].list.push('')
  working.plan[i].targets.push(goal())
  drawPlan()
}
function removeMove(i,j){
  working.plan[i].list.splice(j,1)
  working.plan[i].targets.splice(j,1)
  drawPlan()
}
function storePlan(e){
  e.preventDefault()
  working.title=working.title.trim()
  for(const d of working.plan){
    d.name=d.name.trim()
    d.list=d.list.map(n=>n.trim())
    if(!working.title||!d.name||d.list.includes('')||new Set(d.list).size!==d.list.length)
      return alert('Заповни назви й прибери дублікати вправ у межах дня')
  }
  const programs=data.programs.slice()
  const i=slot<0?programs.length:slot
  programs[i]=working
  activate(i,programs)
}

function moveUp(day,index){
  const swap=(arr,i)=>{[arr[i-1],arr[i]]=[arr[i],arr[i-1]]}
  if(index===undefined)swap(working.plan,day)
  else {
    swap(working.plan[day].list,index)
    swap(working.plan[day].targets,index)
  }
  drawPlan()
}
