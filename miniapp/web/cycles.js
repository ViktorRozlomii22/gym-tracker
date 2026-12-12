const squat='Присідання', bench='Жим лежачи', dead='Станова тяга', press='Жим стоячи'
const cycles=[
 {sport:0,title:'5/3/1',goal:'Сила',who:'Для тих, хто впевнено виконує чотири базові рухи та має чотири дні на тиждень.',
 benefit:'Один основний рух за заняття. Три хвилі інтенсивності й легкий тиждень. Останній підхід зі знаком + допускає додаткові чисті повтори.',
 avoid:'Не підійде для першого знайомства зі штангою або підготовки до старту з фіксованою датою.',
 days:[[press,'Підтягування'],[dead,'Згинання ніг'],[bench,'Тяга гантелі'],[squat,'Випади']],
 phases:['П’ятірки','Трійки','5 / 3 / 1','Розвантаження'],
 waves:[[[65,5],[75,5],[85,5]],[[70,3],[80,3],[90,3]],[[75,5],[85,3],[95,1]],[[40,5],[50,5],[60,5]]]},
 {sport:0,title:'Блокова періодизація',goal:'Сила',who:'Для атлетів із досвідом триборства, яким зручно тренуватися тричі на тиждень.',
 benefit:'Шість тижнів від об’ємної роботи до важких двійок. Додатковий легкий жим і присідання підтримують техніку.',
 avoid:'Не для тих, хто відновлюється після травми або потребує індивідуального піка до змагань.',
 days:[[squat,bench,'Випади'],[bench,'Тяга блока','Розгинання рук'],[dead,squat,'Згинання ніг']],
 phases:['Обсяг','Обсяг','Інтенсивність','Розвантаження','Сила','Важкі двійки'],
 waves:[[4,6,65],[4,5,70],[4,4,75],[2,5,55],[4,3,80],[3,2,85]]},
 {sport:1,title:'Full Body',goal:'Набір м’язів',who:'Для початківців із засвоєною технікою. Три заняття через день.',
 benefit:'Кожне заняття охоплює верх і низ тіла. Обсяг поступово зростає, шостий тиждень легкий.',
 avoid:'Не підійде, якщо доступні лише три дні поспіль або потрібна спеціалізація на одній групі.',
 days:[[squat,bench,'Тяга блока'],[dead,press,'Підтягування'],[bench,squat,'Згинання рук']],
 phases:['Адаптація','Обсяг','Обсяг','Збільшення ваги','Інтенсивність','Розвантаження'],
 waves:[[2,10,55],[3,10,55],[3,12,55],[3,10,60],[3,8,65],[2,8,50]]},
 {sport:1,title:'Upper / Lower',goal:'Набір м’язів',who:'Для тих, хто вже звик до чотирьох занять. Після перших двох днів заплануй відпочинок.',
 benefit:'Два стимули на кожну частину тіла щотижня. Спочатку росте обсяг, далі вага.',
 avoid:'Не підійде за нестабільного графіка або якщо не встигаєш відновитися між заняттями.',
 days:[[bench,'Тяга блока','Згинання рук'],[squat,'Згинання ніг','Випади'],[press,'Підтягування','Розгинання рук'],[dead,'Жим ногами','Сідничний міст']],
 phases:['Обсяг','Обсяг','Накопичення','Розвантаження','Інтенсивність','Інтенсивність','Важкий тиждень','Відновлення'],
 waves:[[3,10,55],[3,12,55],[4,10,60],[2,8,50],[3,10,62.5],[4,8,65],[3,8,70],[2,8,50]]}
]
const movements=c=>[...new Set(c.days.flat())].filter(n=>[bench,squat,dead,press].includes(n))
const cycleInfo=c=>`<p class="accent">${c.goal} · ${c.phases.length} тиж. · ${c.days.length} дн./тиж.</p>
<p>${c.who}</p><p><b>Переваги.</b> ${c.benefit}</p><p><b>Обмеження.</b> ${c.avoid}</p>`
function cycleCards(){
 return cycles.map((c,id)=>c.sport!==sport()?'':`<section><h2>${c.title}</h2>${cycleInfo(c)}
 <details><summary>Структура циклу</summary>${c.phases.map((phase,w)=>`<p>${w+1}. ${phase} · ${id===0?c.waves[w].map(([pct,r])=>r+' × '+pct+'%').join(' / ')+' ТМ':c.waves[w][0]+' × '+c.waves[w][1]+' · '+c.waves[w][2]+'% 1ПМ'}</p>`).join('')}</details>
 <button class="primary" onclick="setupCycle(${id})">Розрахувати цикл →</button></section>`).join('')
}
function firstScreen(){
 return `<h1>Обери програму</h1><p>Порівняй навантаження й підбери цикл під свій графік.</p>
 <button onclick="keepPlan()">${checkedIn()?'Продовжити':'Відкрити'} · ${esc(current().title)}</button>
 ${cycleCards()}<button onclick="programList()">Мої програми та ручні шаблони</button>`
}
function keepPlan(){
 save({...data,started:{...data.started,[sport()]:true}})
}
function setupCycle(id,prior){
 const c=cycles[id],profile=prior||data.profile||{},names=movements(c)
 modal(`<h2>${c.title}</h2><form id="setup" onsubmit="calculate(event,${id})">
 <label>Моя ціль<select name="aim"><option>${c.goal}</option><option>Підтримка форми</option><option>Повернення після перерви</option></select></label>
 <p>Підтримка знижує базу розрахунку на 5%, повернення — на 10%.</p>
 <label>Вага тіла, кг<input required name="body" type="number" step=".01" min="1" max="600" inputmode="decimal" value="${profile.body||''}"></label>
 <div class="row"><label>Цільова вправа<select name="lift">${names.map(n=>`<option ${profile.lift===n?'selected':''}>${n}</option>`).join('')}</select></label>
 <label>Бажаний 1ПМ, кг<input type="number" step=".01" min="1" max="1500" name="target" inputmode="decimal" placeholder="Необов’язково" value="${names.includes(profile.lift)&&profile.target||''}"></label></div>
 <p>Бажаний результат — орієнтир для прогресу. Робочі ваги залежать від поточної сили.</p>
 <label>Крок ваги на штанзі, кг<select name="step">${[2.5,1.25,1,0.5,5].map(k=>`<option ${profile.step===k?'selected':''}>${k}</option>`).join('')}</select></label>
 <h3>Максимуми у вправах</h3><p>Введи вагу одного чистого повтору або вагу й кількість повторів у нещодавньому важкому підході. Перевіряти максимум зараз не потрібно.</p>
 ${names.map((n,i)=>`<label>${n}</label><div class="row"><input aria-label="${n}, кг" required type="number" min="1" step=".01" max="1000" inputmode="decimal" name="kg${i}" placeholder="кг" value="${profile.maxes?.[n]||''}"><select aria-label="${n}, повтори" style="width:48%" name="rep${i}">${Array.from({length:10},(_,k)=>`<option value="${k+1}">${k+1} повт.</option>`).join('')}</select></div>`).join('')}
 <p>За 2–10 повторів оцінюємо 1ПМ за Еплі. Вага тіла потрібна для відносної сили, навантаження рахуємо з максимумів.</p>
 <button class="primary">Показати план</button></form>`)
 if(profile.aim&&[...$("#setup select").options].some(o=>o.value===profile.aim))$("#setup select").value=profile.aim
}
function calculate(e,id){
 e.preventDefault()
 const form=new FormData(e.target),c=cycles[id],maxes={}
 movements(c).forEach((n,i)=>{
   const reps=+form.get('rep'+i)
   maxes[n]=Math.round(+form.get('kg'+i)*(reps===1?1:1+reps/30)*100)/100
 })
 const config={id,lift:form.get('lift'),target:+form.get('target'),body:+form.get('body'),step:+form.get('step'),aim:form.get('aim'),maxes}
 const plan=c.days.map(list=>({name:list[0],list:[...list],targets:list.map(()=>({sets:2,reps:10,kg:''}))}))
 preview={sport:c.sport,title:c.title,weeks:c.phases.length,plan,config}
 modal(`<h2>${c.title}</h2>${summaryCycle(preview)}${schedule(preview,0)}
 <button class="primary" onclick="beginCycle()">Почати новий цикл</button><button onclick="setupCycle(${id},preview.config)">Змінити дані</button>`)
}
let preview
function beginCycle(){
 const programs=[...data.programs,preview]
 activate(programs.length-1,programs,preview.config)
}
function weekPlan(p,w){
 if(!p.config)return p.plan
 const {id,maxes,step,aim}=p.config,c=cycles[id]
 const factor=aim===c.goal?1:aim==='Підтримка форми'?.95:.90
 return p.plan.map(day=>({...day,targets:day.list.map((name,j)=>{
   const base=maxes[name]*factor
   const load=pct=>Math.round(Math.floor((base*pct/100+1e-8)/step)*step*100)/100||''
   if(!base){
     const t=day.targets[j]
     return {...t,sets:/Розвантаження|Відновлення/.test(c.phases[w])?Math.ceil(t.sets/2):t.sets}
   }
   if(id===0){
     const series=c.waves[w].map(([pct,reps],i)=>({reps,kg:load(pct*.9),plus:i===2&&w<3}))
     return {sets:3,series,...series[2]}
   }
   let [sets,reps,pct]=c.waves[w]
   if(id===1&&j>0){sets=2;reps=5;pct-=10}
   if(name===dead&&id>=2){sets=Math.min(sets,3);reps=Math.min(reps,8)}
   return {sets,reps,kg:load(pct)}
 })}))
}
function targetText(t){
 return t.series?t.series.map(s=>s.reps+(s.plus?'+':'')+' × '+(s.kg===''?'легкий снаряд':fmt(s.kg)+' кг')).join(' · '):
   t.sets+' × '+t.reps+(t.kg!==''?' · '+fmt(t.kg)+' кг':' · за відчуттями')
}
function summaryCycle(p){
 const {id,aim,body,maxes,step}=p.config
 return `<section><h3>${esc(aim)} · ${fmt(body)} кг</h3>
 ${Object.entries(maxes).map(([name,kg])=>`<div class="item"><span>${esc(name)}</span>${fmt(kg)} кг · ${fmt(kg/body)}×</div>`).join('')}
 ${goalReport(p)}<p>1ПМ та його відношення до ваги тіла. ${id===0?'Тренувальний максимум (ТМ) — 90% від скоригованого 1ПМ. Останній підхід зі знаком + заверши із запасом 1–2 повтори.':'Ваги від скоригованого 1ПМ.'} Округлення вниз до ${step} кг.</p>
 <p>Розминка окремо. У допоміжних вправах залишай 2–3 повтори в запасі. Якщо вага менша за гриф, використай легший снаряд. Не продовжуй через біль.</p></section>`
}
function schedule(p,activeWeek){
 return cycles[p.config.id].phases.map((phase,w)=>`<details ${activeWeek===w?'open':''}><summary>Тиждень ${w+1} · ${phase}</summary>
 ${weekPlan(p,w).map((d,i)=>`<section><h3>${i+1}. ${esc(d.name)}</h3>${d.list.map((name,j)=>`<p>${esc(name)}<br><b class="accent">${targetText(d.targets[j])}</b></p>`).join('')}</section>`).join('')}</details>`).join('')
}
function showSchedule(){
 const p=current()
 modal(`<h2>${esc(p.title)}</h2>${summaryCycle(p)}${schedule(p,Math.floor(checkedIn()/p.plan.length))}<button class="primary" onclick="setupCycle(${p.config.id})">Перерахувати як новий цикл</button>`)
}

function goalReport(p){
 const {target,lift,maxes}=p.config
 if(!target)return ''
 const id=data.programs.indexOf(p)
 const sets=data.log.filter(w=>w.planned&&w.program===id).flatMap(w=>w.list.filter(x=>x.name===lift).flatMap(x=>x.sets))
 const best=sets.reduce((v,[kg,r])=>r>10?v:Math.max(v,r===1?kg:kg*(1+r/30)),maxes[lift])
 return `<p class="accent">${esc(lift)} · ціль ${fmt(target)} кг<br>Найкращий 1ПМ з урахуванням оцінок · ${fmt(best)} кг</p><progress value="${Math.min(best,target)}" max="${target}"></progress>`
}
