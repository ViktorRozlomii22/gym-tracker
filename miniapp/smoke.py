from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':390,'height':844})
 p.set_default_timeout(2500)
 p.on('pageerror',lambda e: print(e))
 p.route("https://telegram.org/**",lambda r:r.abort())
 import http.server, threading
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),__import__('functools').partial(http.server.SimpleHTTPRequestHandler,directory='web'))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 p.goto('http://127.0.0.1:%s/'%server.server_port)
 p.locator('main button').first.click()
 p.screenshot(path='preview.png')
 p.locator('.hero button').click()
 for i,v in enumerate(['60','8']):p.locator('.set input').nth(i).fill(v)
 p.locator('dialog .primary').click()
 assert '480' in p.inner_text('main')
 p.reload()
 p.get_by_text('Прогрес',exact=True).click()
 assert '480' in p.inner_text('main')
 for j in range(2):
  p.locator('nav button').last.click()
  p.on('dialog',lambda d:d.accept()) if not j else None
  p.locator('input').set_input_files({'name':'test.csv','mimeType':'text/csv','buffer':'Дата тренування,Тип вправи,Назва вправи,№ підходу,Вага (кг),Повторення\r\n12.01.2025 15:00,Силова,"Жим, лежачи",1,50,5\r\n'.encode()})
  p.wait_for_timeout(150)
  assert p.evaluate('data.log.length')==2
 p.locator('nav button').first.click()
 p.locator('main .primary').click()
 p.get_by_text('Налаштувати копію').nth(1).click()
 p.locator('dialog form input').first.fill('Мій верх')
 p.locator('dialog .primary').click()
 assert p.evaluate('current().title')=='Мій верх'
 assert p.evaluate('templates[1].title')=='Силове триборство'
 p.locator('main .primary').click()
 p.get_by_text('Створити з нуля').click()
 for i,v in [(0,'Власна'),(2,'День А'),(3,'Жим')]:
  p.locator('dialog form input').nth(i).fill(v)
 p.locator('dialog .primary').click()
 p.reload()
 assert p.evaluate('current().title')=='Власна'
 p.locator('.hero button').click()
 for i,v in enumerate(['75','8']):p.locator('.set input').nth(i).fill(v)
 p.locator('dialog .primary').click()
 p.locator('main select').first.select_option(label='Жим')
 assert '1 із 3' in p.inner_text('main')
 assert '600' in p.inner_text('main')
 p.locator('.column').nth(5).click()
 p.screenshot(path='progress.png')
 assert p.evaluate('weekFocus')==5

 p.locator('#sports button').last.click()
 assert p.evaluate('journal().length')==0
 p.locator('#theme').click()
 p.locator('nav button').first.click()
 assert p.evaluate('current().title')=='Full Body'
 p.locator('main button').first.click()
 p.screenshot(path='light.png')
 p.locator('.hero button').click()
 for i,v in enumerate(['30','10']):p.locator('.set input').nth(i).fill(v)
 p.locator('dialog .primary').click()
 assert 'Ноги та сідниці' in p.inner_text('main')
 p.reload()
 assert p.evaluate('sport()')==1
 assert p.locator('html').get_attribute('data-theme')=='light'
 p.locator('#sports button').first.click()
 assert p.evaluate('current().title')=='Власна'
 p.locator('nav button').nth(1).click()
 p.locator('main details summary').first.click()
 p.get_by_text('Перенести в інший розділ').first.click()
 assert p.evaluate('journal().length')==2
 assert p.evaluate("upgrade({plan:[{name:'A',list:['B']}],log:[{}]}).log[0].sport")==1
 p.add_init_script("""window.Telegram={WebApp:{
   initData:'mock',ready(){},expand(){},CloudStorage:{
    getItem(k,cb){cb(null,sessionStorage[k]||'')},
    setItem(k,v,cb){if(v.length>4096)throw Error('size');sessionStorage[k]=v;cb(null,true)},
    getItems(keys,cb){cb(null,Object.fromEntries(keys.map(k=>[k,sessionStorage[k]])))},
    removeItems(keys,cb){keys.forEach(k=>sessionStorage.removeItem(k));cb(null,true)}
 }}}""")
 p.reload()
 p.locator('#sports button').last.click()
 p.reload()
 p.wait_for_selector('main button')
 assert p.evaluate('cloud && !!version && sport()===1')
 for width in [320,390,540]:
  p.set_viewport_size({'width':width,'height':800})
  for i in range(4):
   p.locator('nav button').nth(i).click()
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,i)
 assert p.evaluate("""async()=>{
  const api=Telegram.WebApp.CloudStorage
  const body={text:'Присідання 🏋️'.repeat(500)}
  const next=await telegramJournal(api,{version,data:body})
  try{await telegramJournal(api,{version,data:{}});return false}catch{}
  const broken={...api,setItem:(k,v,cb)=>cb('error')}
  try{await telegramJournal(broken,{version:next.version,data:body});return false}catch{}
  return (await telegramJournal(api,{})).data.text===body.text
 }""")
 p=b.new_page(viewport={'width':390,'height':844})
 p.on('pageerror',lambda e: print(e))
 p.route("https://telegram.org/**",lambda r:r.abort())
 p.set_default_timeout(3000)
 for idx in range(4):
  p.goto('http://127.0.0.1:%s/'%server.server_port)
  p.evaluate('localStorage.clear()')
  p.reload()
  if idx>=2:p.locator('#sports button').last.click()
  p.locator('main .primary').nth(idx%2).click()
  p.locator('[name=body]').fill('80')
  p.locator('[name=target]').fill('120')
  for field in p.locator('input[name^=kg]').all():field.fill('100')
  p.locator('#setup button').click()
  p.locator('dialog .primary').click()
  p.reload()
  assert p.evaluate('current().config.id')==idx
  assert p.evaluate("current().config.target")==120
  assert p.evaluate('weekPlan(current(),0)[0].targets[0].kg!==weekPlan(current(),current().weeks-1)[0].targets[0].kg')
  if idx==0:
   assert p.evaluate('weekPlan(current(),0)[0].targets[0].series.map(t=>t.kg)')==[57.5,67.5,75]
   p.locator('.hero button').click()
   for i,v in enumerate(['57.5','5','67.5','5','75','6']):p.locator('.set input').nth(i).fill(v)
   p.locator('dialog .primary').click()
   assert p.evaluate('stats(data.log).covered')==3
   assert p.evaluate('stats(data.log).expected')==35
   p.evaluate('data.log=Array(4).fill(data.log[0]);render(0)')
   assert 'Трійки' in p.inner_text('main')
   p.evaluate('data.log=Array(16).fill(data.log[0]);render(0)')
   assert 'Цикл завершено' in p.inner_text('main')
 print('passed')
