let offset=0, period=6, weekFocus=-1
function hint(name){
  const t=draft.targets.find(x=>x.name===name)
  const last=journal().filter(w=>w.list.some(x=>x.name===name)).sort((a,b)=>a.date.localeCompare(b.date)).at(-1)
  const sets=last?.list.find(x=>x.name===name).sets
  return (t?`<p class="accent">Ціль · ${targetText(t)}</p>`:'')+
    (last?`<p>Минулого разу · ${sets.map(([k,r])=>fmt(k)+' × '+r).join(', ')}</p>`:'')
}
function weekDate(i){
  const d=new Date(today()+'T12:00Z')
  d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7+7*i)
  return d.toISOString().slice(0,10)
}
const shortDate=d=>d.slice(5).split('-').reverse().join('.')
const sum=arr=>arr.reduce((a,b)=>a+b,0)
const max=arr=>arr.length?Math.max(...arr):null
function stats(rows){
  const sets=rows.flatMap(w=>w.list.flatMap(x=>x.sets))
  const reps=sum(sets.map(s=>s[1]))
  const volume=sum(rows.map(w=>total(w)))
  let planned=0,covered=0,expected=0,actual=0
  for(const w of rows){
    for(const t of w.targets){
      const recorded=w.list.filter(x=>x.name===t.name).flatMap(x=>x.sets)
      planned+=t.sets
      if(t.series){
        covered+=t.series.filter((s,i)=>recorded[i]&&recorded[i][0]>=s.kg&&recorded[i][1]>=s.reps).length
        expected+=sum(t.series.map(s=>s.reps))
      }else{
      covered+=Math.min(t.sets,recorded.filter(([kg,r])=>r>=t.reps&&(t.kg===''||kg>=t.kg)).length)
      expected+=t.sets*t.reps
      }
      actual+=sum(recorded.map(s=>s[1]))
    }
  }
  return {sessions:rows.filter(w=>w.list.length).length,sets:sets.length,reps,volume,
    average:reps?volume/reps:null,peak:max(sets.map(s=>s[0])),
    estimate:max(sets.filter(([k,r])=>k>0&&r<=10).map(([k,r])=>r===1?k:k*(1+r/30))),
    planned,covered,expected,actual,score:planned?100*covered/planned:null}
}
function switchRange(n){
  offset=Math.max(0,offset+n)
  weekFocus=-1
  render()
}
function progressPage(){
  const names=[...new Set(journal().flatMap(w=>[...w.list,...(w.targets||[])].map(x=>x.name)))]
  const match=x=>!selected||x.name===selected
  const rows=journal().map(w=>({...w,original:w,list:w.list.filter(match),targets:(w.targets||[]).filter(match)}))
    .filter(w=>w.list.length||w.targets.length).reverse().sort((a,b)=>b.date.localeCompare(a.date))
  const weeks=Array.from({length:period},(_,i)=>weekDate(i-period+1-offset))
  const groups=weeks.map((date,i)=>rows.filter(w=>w.date>=date&&w.date<(weeks[i+1]||weekDate(1-offset))))
  const points=groups.map(stats)
  const visible=weekFocus<0?groups.slice().reverse().flat():groups[weekFocus]
  const s=stats(visible)
  function chart(title,key,other){
    const ceiling=Math.max(1,...points.flatMap(p=>[p[key],p[other]||0]))
    return `<section><h3>${title}</h3>${other?'<p>Золото · факт　Сірий · план</p>':''}
    <div class="scroll"><div class="chart" style="min-width:${period*49}px">${points.map((p,i)=>{
      const value=p[key]
      const text=value===null?'—':fmt(Math.round(value*10)/10)
      return `<button aria-label="${weeks[i]} · ${text}" class="column ${weekFocus===i?'chosen':''}" onclick="weekFocus=${weekFocus===i?-1:i};renderCharts(this)">
      ${other?`<span class="target" style="height:${p[other]/ceiling*100}%"></span>`:''}
      <span class="bar" style="height:${value/ceiling*100}%"><b>${text}</b></span><small>${shortDate(weeks[i])}</small></button>`
    }).join('')}</div></div></section>`
  }
  const end=weekDate(1-offset)
  const prior=points.at(-2), before=points.at(-3)
  const notes=[]
  if(s.planned)notes.push(`Виконано ${s.covered} із ${s.planned} цільових підходів. ${s.planned-s.covered} не досягли цілі або пропущені.`)
  if(!offset&&weekFocus<0&&before.volume>0){
    const delta=Math.round(100*(prior.volume/before.volume-1))
    notes.push(`Тоннаж за останній завершений тиждень проти попереднього: ${delta>0?'+':''}${delta}%. Занять: ${before.sessions} → ${prior.sessions}.`)
  }
  if(selected&&s.estimate!==null)notes.push('Оцінка 1ПМ за Еплі для 2–10 повторів. Для одного повтору взято фактичну вагу.')
  return `<h1>Прогрес</h1><select aria-label="Вправа" onchange="selected=this.value;weekFocus=-1;render()"><option value="">Усі вправи</option>${names.map(n=>`<option value="${esc(n)}" ${selected===n?'selected':''}>${esc(n)}</option>`).join('')}</select>
  <div class="row"><button onclick="switchRange(period)">‹</button><select aria-label="Період" onchange="period=+this.value;switchRange(-offset)">${[4,6,12,26,52].map(n=>`<option value="${n}" ${period===n?'selected':''}>${n} тиж.</option>`).join('')}</select><button ${offset?'':'disabled'} onclick="switchRange(-period)">›</button></div>
  <p>Від ${weeks[0]} до ${offset?end+' (невключно)':today()}</p>
  <section><div class="row"><h3>${weekFocus<0?'За період':'Тиждень від '+weeks[weekFocus]}</h3>${weekFocus>=0?'<button onclick="weekFocus=-1;render()">Скинути</button>':''}</div>
  <div class="stats"><div><b>${fmt(s.volume)}</b><small>Кілограмів</small></div><div><b>${s.sets}</b><small>Підходів</small></div><div><b>${s.sessions}</b><small>Занять</small></div></div>
  ${notes.map(t=>'<p>'+t+'</p>').join('')}</section>
  ${breakdown(visible)}${gaps(visible)}<p>Натисни стовпчик для деталей тижня. Риска означає брак даних. План враховує лише записані заняття з цілями.</p>
  ${chart('Тоннаж, кг','volume')}${chart('Виконані цілі, підходи','covered','planned')}${chart('Повтори у планових вправах','actual','expected')}
  ${chart('Усі підходи','sets')}${chart('Усі повтори','reps')}${chart('Тренування','sessions')}${chart('Середня вага на повтор, кг','average')}${chart('Найбільша вага, кг','peak')}
  ${selected?chart('Оцінка 1ПМ, кг','estimate'):'<p>Обери вправу для графіка розрахункового максимуму.</p>'}
  <h3>Історія тренувань</h3>${visible.map(w=>`<details><summary>${esc(w.name)} · ${fmt(total(w))} кг<small>${w.date}</small></summary>${w.targets.map(t=>`<p>Ціль · ${esc(t.name)} · ${targetText(t)}</p>`).join('')}${w.list.map(x=>`<p>${esc(x.name)} · ${x.sets.map(([k,r])=>fmt(k)+' кг × '+r).join(', ')}</p>`).join('')}<button onclick="transfer(${data.log.indexOf(w.original)})">Перенести в інший розділ</button></details>`).join('')||'<p>За цей період записів немає.</p>'}`
}
function renderCharts(button){
  const scrolls=[...document.querySelectorAll('.scroll')].map(e=>e.scrollLeft)
  $('main').innerHTML=progressPage()
  document.querySelectorAll('.scroll').forEach((el,i)=>el.scrollLeft=scrolls[i])
  window.scrollTo(0,0)
}
function gaps(rows){
  const targets=[...new Set(rows.flatMap(w=>w.targets.map(t=>t.name)))]
  const issues=targets.map(name=>{
    const result=stats(rows.map(w=>({
      list:w.list.filter(x=>x.name===name),
      targets:w.targets.filter(t=>t.name===name)
    })))
    return {name,...result}
  }).filter(x=>x.score<100).sort((a,b)=>a.score-b.score)
  if(!issues.length)return ''
  return '<section><h3>Де не виконано план</h3><p>Підходи з потрібною кількістю повторів і вагою</p>'+
    issues.map(x=>`<div class="item"><span>${esc(x.name)}<small>Повтори · ${x.actual} із ${x.expected}</small></span><b class="accent">${x.covered} / ${x.planned}</b></div>`).join('')+'</section>'
}
function transfer(index){
  const to=1-sport()
  if(!confirm('Перенести все заняття у розділ «'+sports[to]+'»? Воно більше не просуватиме поточну програму.'))return
  const log=data.log.slice()
  log[index]={...log[index],sport:to,planned:false,program:null}
  selected=''
  save({...data,log})
}
function breakdown(rows){
  if(!rows.length||selected)return ''
  if(sport()===0){
    const lifts=['Присідання','Жим лежачи','Станова тяга']
    const records=lifts.map(name=>stats(rows.map(w=>({...w,list:w.list.filter(x=>x.name===name)}))))
    return '<section><h3>Силове триборство</h3><p>Найбільша вага за період · оцінка 1ПМ</p>'+
      records.map((r,i)=>`<div class="item"><span>${lifts[i]}</span><b>${r.peak===null?'—':fmt(r.peak)} / ${r.estimate===null?'—':fmt(r.estimate)} кг</b></div>`).join('')+
      (records.every(r=>r.estimate!==null)?'<p>Сума оцінок 1ПМ · '+fmt(sum(records.map(r=>r.estimate)))+' кг</p>':'')+
      '<small>1ПМ за Еплі для 2–10 повторів. Для одного повтору взято фактичну вагу.</small></section>'
  }
  const groups=new Map()
  for(const w of rows)for(const x of w.list){
    const key=[[/присідан|випади|жим ногами|згинання ніг|румунська|міст/i,'Ноги та сідниці'],[/жим лежачи|жим гантелей|віджиман/i,'Груди'],[/тяга|підтягування/i,'Спина'],[/жим стоячи/i,'Плечі'],[/рук|вузьким/i,'Руки']].find(([re])=>re.test(x.name))?.[1]||'Інші'
    groups.set(key,(groups.get(key)||0)+x.sets.length)
  }
  return '<section><h3>Підходи за групами м’язів</h3><p>Кожну вправу враховано один раз за основною групою. Невідомі назви входять до «Інші».</p>'+
    [...groups].sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="row">${k}<b>${v}</b></div><div class="meter"><div style="width:${100*v/Math.max(...groups.values())}%"></div></div>`).join('')+'</section>'
}
