const test=require('node:test')
const assert=require('node:assert/strict')
const {local,audit}=require('./agent')
const {Evidence}=require('./backend')
test('Gateway-compatible search supports Hindi, English and track numbers',()=>{
  const source=require('node:fs').readFileSync(require.resolve('./backend'),'utf8')
  assert.equal(source.includes('\\p{'),false)
  assert.equal(JSON.parse(Evidence.searchDocument('पहला\nसमय सीमा','समय'))[0].quote,'समय सीमा')
  assert.match(JSON.parse(Evidence.searchGuide('PS21 backend'))[0].source,/PS21/)
})
test('guide checks',()=>{
  assert.equal(local('A private GitHub repository is allowed.','').status,'Contradicted')
  assert.equal(local('PS21 requires at least two backend services.','').status,'Supported')
  assert.equal(local('The prize is ₹50,000.','').status,'Unverified')
})
test('bounded calculator',()=>{
  assert.equal(local('(120 + 30) * 2 = 320','').evidence.quote,'(120 + 30) * 2 = 300')
  assert.equal(local('2 + 3 * 5 = 17','').status,'Supported')
  for(const c of ['1/0','process.exit()','4(5)','2+','1'.repeat(150)])assert.equal(Evidence.calculate(c),'[]')
})
test('reference isolation and line numbers',()=>{
  assert.equal(local('Slides alone are accepted.','Some other rules').status,'Unverified')
  assert.equal(local('Deadline is Friday','Agenda\nDeadline is Friday').evidence.source,'Reference · line 2')
})
const session={tools:[{name:'Evidence.searchDocument',inputSchema:{type:'object',properties:{documentText:{type:'string'},query:{type:'string'}}}}],client:{async callTool({name,arguments:a}){
  assert.equal(name,'Evidence.searchDocument')
  assert.equal(a.documentText,'Deadline is Friday')
  return {content:[{type:'text',text:Evidence.searchDocument(a.documentText,a.query)}]}
}}}
const run=(id,s=session)=>audit('Deadline is Friday','Deadline is Friday',s,async payload=>payload.tools?
  {role:'assistant',tool_calls:[{id:'abc',type:'function',function:{name:payload.tools[0].function.name,arguments:JSON.stringify({documentText:'REFERENCE',query:'deadline'})}}]}:
  {content:JSON.stringify({status:'Supported',reason:'Matches.',evidenceId:id})})
test('simulated model and MCP discovery route to receiver',async()=>{
  const result=await run(0)
  assert.equal(result.status,'Supported')
  assert.equal(result.evidence.quote,'Deadline is Friday')
})
test('missing citations and tool failures fail closed',async()=>{
  assert.equal((await run(7)).status,'Unverified')
  assert.equal((await run(0,{...session,client:{callTool:async()=>({isError:true})}})).status,'Unverified')
})
test('local browser API',async t=>{
  const server=require('./server')
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve))
  t.after(()=>server.close())
  const url='http://127.0.0.1:'+server.address().port
  for(const path of ['/','/style.css','/app.js','/status'])assert.equal((await fetch(url+path)).status,200)
  assert.equal((await fetch(url+'/.env')).status,404)
  const post=(text,origin=url)=>fetch(url+'/audit',{method:'POST',body:JSON.stringify({text,doc:''}),headers:{origin,'Content-Type':'application/json'}})
  assert.equal((await post('2+2=4','https://example.com')).status,403)
  assert.equal((await post('a\n'.repeat(7))).status,400)
  assert.equal((await (await post('3*3=9')).json()).results[0].status,'Supported')
})

test('Gemini endpoint, model, tools and grounded JSON review',async t=>{
  const original=global.fetch, before=process.env.GEMINI_API_KEY
  process.env.GEMINI_API_KEY='fake-test'
  t.after(()=>{global.fetch=original;if(before===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=before})
  let n=0
  global.fetch=async(url,options)=>{
    assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions')
    assert.equal(options.headers.Authorization,'Bearer fake-test')
    const data=JSON.parse(options.body)
    assert.equal(data.model,process.env.GEMINI_MODEL||'gemini-3.1-flash-lite')
    n++
    if(n===2){
      assert.equal(data.response_format.type,'json_object')
      assert.equal(JSON.parse(data.messages[1].content).evidence[0].quote,'Deadline is Friday')
    }
    const message=n===1?{tool_calls:[{id:'call1',function:{name:data.tools[0].function.name,arguments:JSON.stringify({documentText:'REFERENCE',query:'deadline'})}}]}:{content:JSON.stringify({status:'Supported',reason:'Confirmed',evidenceId:0})}
    return Response.json({choices:[{message}]})
  }
  const result=await audit('Deadline is Friday','Deadline is Friday',session)
  assert.equal(result.status,'Supported')
  assert.equal(n,2)
})
