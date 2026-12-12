// Telegram CloudStorage allows 1024 keys and 4096 characters per value.
// Publish the pointer last, so an interrupted upload leaves the old log readable.
async function telegramJournal(api, input){
  const key='olympus_journal_v1'
  function request(method,...args){
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Storage timeout')),15000)
      api[method](...args,(err,value)=>{
        clearTimeout(timer)
        if(err||value===false) reject(Error('Storage unavailable'))
        else resolve(value)
      })
    })
  }
  const pointer=async()=>JSON.parse((await request('getItem',key))||'null')
  const keys=m=>Array.from({length:m?.count||0},(_,i)=>'olympus_'+m.id+'_'+i)
  const old=await pointer()
  const version=old?.id||0
  if(!input.data){
    if(!old)return {version}
    const names=keys(old)
    const parts=await request('getItems',names)
    if(names.some(k=>!parts[k]))throw Error('Missing journal data')
    const body=names.map(k=>parts[k]).join('')
    if(body.length!==old.length)throw Error('Incomplete journal')
    return {version,data:JSON.parse(body)}
  }
  if(input.version!==version)throw Error('Stale journal')
  const body=JSON.stringify(input.data)
  const chunks=body.match(/[\s\S]{1,2000}/gu)
  if(chunks.length>480)throw Error('Journal too large')
  const id=Array.from(crypto.getRandomValues(new Uint32Array(3))).join('-')
  const next={id,count:chunks.length,length:body.length}
  const names=keys(next)
  try {
    for(const [i,name] of names.entries())await request('setItem',name,chunks[i])
    if(((await pointer())?.id||0)!==version)throw Error('Concurrent update')
  }catch(error){
    await request('removeItems',names).catch(()=>{})
    throw error
  }
  await request('setItem',key,JSON.stringify(next))
  if(old)await request('removeItems',keys(old)).catch(()=>{})
  return {version:id}
}
