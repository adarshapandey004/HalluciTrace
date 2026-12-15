const http=require('node:http'), fs=require('node:fs')
const {local,connect,audit}=require('./agent')
const live=!!process.env.MCP_URL
let busy=false
const server=http.createServer(async(req,res)=>{
  res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'")
  res.setHeader('Cache-Control','no-store')
  const send=(value,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(value))}
  if(!['localhost','127.0.0.1'].some(host=>req.headers.host===host+':'+req.socket.localPort))return send({},403)
  let session
  try{
    if(req.method==='GET'){
      if(req.url==='/status'){
        if(!live)return send({mode:'Local checks'})
        session=await connect()
        return send({mode:'Graftcode MCP',names:session.tools.map(t=>t.name)})
      }
      const file=new Map([['/',['index.html','text/html']],['/app.js',['app.js','text/javascript']],['/style.css',['style.css','text/css']]]).get(req.url)
      if(!file)return send({},404)
      res.setHeader('Content-Type',file[1]+'; charset=utf-8')
      return res.end(fs.readFileSync('./public/'+file[0]))
    }
    if(req.method!=='POST'||req.url!=='/audit'||req.headers['content-type']!=='application/json'||req.headers.origin!=='http://'+req.headers.host)return send({},403)
    let body=''
    req.setEncoding('utf8')
    for await(const s of req){body+=s;if(body.length>40000)return send({},413)}
    let data
    try{data=JSON.parse(body)}catch{return send({},400)}
    if(typeof data?.text!=='string'||typeof data.doc!=='string'||data.doc.length>8000)return send({},400)
    const claims=data.text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
    if(!claims.length||claims.length>6||claims.some(c=>c.length>500))return send({error:'Enter 1–6 claims, up to 500 characters per line.'},400)
    if(busy)return send({error:'Another audit is running.'},429)
    busy=true
    try{
      if(live)session=await connect()
      const results=[]
      for(let i=0;i<claims.length;i+=2){
        results.push(...await Promise.all(claims.slice(i,i+2).map(c=>live?audit(c,data.doc.trim(),session):local(c,data.doc.trim()))))
      }
      send({mode:live?'Graftcode MCP':'Local checks',time:new Date().toISOString(),results})
    }finally{busy=false}
  }catch{send({mode:'Gateway unavailable',error:'Gateway unavailable. Check Docker logs and retry.'},503)}
  finally{if(session)await session.client.close().catch(()=>{})}
})
if(require.main===module)server.listen(4311,live?'0.0.0.0':'127.0.0.1',()=>console.log('HalluciTrace at http://127.0.0.1:4311'))
module.exports=server
