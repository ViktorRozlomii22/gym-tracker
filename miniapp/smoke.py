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
 assert p.evaluate('templates[1].title')=='Геліос'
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
 print('passed')
