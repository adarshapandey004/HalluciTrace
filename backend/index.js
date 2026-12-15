// Plain receiver. Graftcode discovers the exported static methods.
const guide = [
  ['1.4 · Track selection','Select one of the three Problem Statements below (PS11, PS21, or PS31) and build a working, functional application (concepts or slide decks alone are not accepted).'],
  ['1.3 · Project keys','Store your Graftcode Project Keys in a .env file and add .env to .gitignore immediately. Never commit or expose Project Keys in public repositories.'],
  ['2 · PS11','Build an AI-powered application or autonomous agent that interacts with backend services through Graftcode, exposing backend methods directly as MCP (Model Context Protocol) endpoints without writing custom tool wrappers or API glue code.'],
  ['2 · PS21','Create two or more independent backend services (e.g., Auth/User Service + Orders/Analytics Service) in any supported language.'],
  ['2 · PS31','Take an existing monolithic application or legacy architecture and refactor it into modular microservices using Graftcode—allowing modules to move from in-process execution to remote services through configuration rather than code rewrites.'],
  ['3 · Execution','Submit a functional, runnable application. Concepts, slides, or static mockups alone will not be evaluated.'],
  ['3 · Public GitHub repository','Provide a link to a public repository containing your full, uncompiled source code.'],
  ['3 · README.md','Must clearly detail your selected track (PS11, PS21, PS31), local setup steps, and how Graftcode is integrated into your architecture.'],
  ['3 · Showcase','Share build updates, video clips, or screenshots on social platforms using #BuildWithGraftCode.'],
  ['3 · Evaluation','Projects are judged on technical execution, innovation, practical utility, and effective use of Graftcode.']
]
function words(s) {
  // Gateway 1.5.2 rejects Unicode property escapes during CommonJS validation.
  const tokens = String(s).toLowerCase().match(/[a-z0-9#\u00c0-\u02af\u0900-\u097f]+/g) || []
  return new Set(tokens.filter(w=>w.length>1 && !'the is are in of to on for be and or can an with'.split(' ').includes(w)))
}
function rank(rows,query) {
  const terms=words(query)
  return JSON.stringify(rows.map(([source,quote])=>{
    const bag=words(source+' '+quote)
    return {source,quote,score:[...terms].filter(t=>bag.has(t)).length}
  }).filter(x=>x.score).sort((a,b)=>b.score-a.score).slice(0,4))
}
// Recursive descent with bounded input, no eval or dynamic code.
function arithmetic(input) {
  if(typeof input!=='string'||input.length>120) throw Error()
  const tokens=input.match(/\d+(?:\.\d+)?|[^\s]/g)||[]
  let i=0
  function atom(){
    const t=tokens[i++]
    if(t==='-') return -atom()
    if(t==='('){const v=sum(); if(tokens[i++]!==')') throw Error(); return v}
    if(!/^\d/.test(t)) throw Error()
    return Number(t)
  }
  function product(){
    let v=atom()
    while(['*','/'].includes(tokens[i])) v=tokens[i++]==='*'?v*atom():v/atom()
    return v
  }
  function sum(){
    let v=product()
    while(['+','-'].includes(tokens[i])) v=tokens[i++]==='+'?v+product():v-product()
    return v
  }
  const v=sum()
  if(i!==tokens.length||!Number.isFinite(v)||Math.abs(v)>1e12) throw Error()
  return Number(v.toPrecision(12))
}
class Evidence {
  static searchGuide(query){ return rank(guide,query) }
  static searchDocument(documentText,query){
    const rows=String(documentText).slice(0,8000).split(/\r?\n/).map((v,i)=>['Reference · line '+(i+1),v.trim()])
    return rank(rows,query)
  }
  static calculate(expression){
    try { return JSON.stringify([{source:'Calculator',quote:expression+' = '+arithmetic(expression)}]) }
    catch {return '[]'}
  }
}
module.exports={Evidence}
