const $=id=>document.getElementById(id)
let report
function el(tag,text,cls){
  const n=document.createElement(tag)
  n.textContent=text
  if(cls)n.className=cls
  return n
}
function reset(){
  report=null
  $('export').disabled=true
  $('error').textContent=''
  $('results').replaceChildren(el('div','Run an audit to see verdicts, source passages and tool calls here.','empty'))
}
async function status(){
  try{
    const data=await (await fetch('/status')).json()
    $('status').textContent='● '+data.mode+' ↻'
    $('status').title=data.names?.join('\n')||'Refresh connection'
    $('notice').textContent=data.mode==='Local checks'?'Offline · Exact lines, selected guide rules and basic equations. No AI calls.':'Live mode sends claims and retrieved passages to Gemini. Use public or non-sensitive text only. Free-tier inputs may be used for product improvement. Paid projects may incur charges.'
    if(data.error)$('error').textContent=data.error
    else $('error').textContent=''
  }catch{$('status').textContent='Retry connection ↻'}
}
function example(){
  $('source').selectedIndex=0
  $('doc').hidden=true
  $('claims').value='A private GitHub repository is allowed.\nPS21 requires at least two backend services.\n(120 + 30) * 2 = 320\nThe prize is ₹50,000.'
  reset()
}
function render(){
  const box=$('results')
  box.replaceChildren(el('p',report.results.length+' claims · '+report.mode))
  for(const r of report.results){
    const card=el('div','','card')
    card.append(el('span',r.status,'badge '+r.status),el('h3',r.claim),el('p',r.reason))
    if(r.evidence)card.append(el('blockquote',r.evidence.quote),el('small',r.evidence.source))
    if(r.trace.length){
      const detail=el('details','')
      detail.append(el('summary','Tool trace ('+r.trace.length+')'))
      for(const t of r.trace){
        detail.append(el('h4',t.name+' · '+t.rows.length+' results'))
        for(const row of t.rows)detail.append(el('p',row.source+' — '+row.quote))
      }
      card.append(detail)
    }
    box.append(card)
  }
  $('export').disabled=false
}
$('run').onclick=async()=>{
  reset()
  const doc=$('source').selectedIndex?$('doc').value.trim():''
  if($('source').selectedIndex&&!doc){$('error').textContent='Paste reference text first.';return}
  const controls=['claims','doc','source','example','run']
  controls.forEach(id=>$(id).disabled=true)
  $('results').replaceChildren(el('div','Checking claims and collecting evidence…','empty'))
  try{
    const response=await fetch('/audit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({doc,text:$('claims').value})})
    const data=await response.json()
    if(!response.ok)throw Error(data.error||'Check your input and try again.')
    report=data;render()
  }catch(e){reset();$('error').textContent=e.message}
  finally{controls.forEach(id=>$(id).disabled=false)}
}
$('export').onclick=()=>{
  const a=el('a','')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}))
  a.download='HalluciTrace-report.json';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$('status').onclick=status
$('example').onclick=example
$('source').onchange=()=>{$('doc').hidden=!$('source').selectedIndex;reset()}
$('doc').oninput=$('claims').oninput=reset
example();status()
