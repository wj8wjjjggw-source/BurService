const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('app.js','utf8');
const src=code.slice(0,code.indexOf('async function offlineStatus()'));
function boot(saved='{}'){
  const elements={},storage={mudlab:saved};
  const input=(value,zero,label,tagName='INPUT')=>({value:String(value),dataset:{zero:String(zero)},tagName,removeAttribute(){},setAttribute(){},closest(){return {firstChild:{textContent:label}}}});
  function row(html){
    let label=(html.match(/<label>([^<]*)/)||[])[1]||'';
    const list=[];
    for(const m of html.matchAll(/<input [^>]*data-zero="([^"]*)" value="([^"]*)"/g))list.push(input(m[2],m[1],label));
    for(const m of html.matchAll(/<select[^>]*>(.*?)<\/select>/g)){
      const opt=[...m[1].matchAll(/<option value="([^"]*)"([^>]*)>/g)].find(x=>x[2].includes('selected'));
      list.push(input(opt?.[1]||'',true,label,'SELECT'));
    }
    return {querySelectorAll(){return list},append(){}}
  }
  function section(html=''){let rows=[];const a={hidden:false,
    set innerHTML(h){rows=[...h.matchAll(/<div class="row">([\s\S]*?)<\/div>/g)].map(x=>row(x[1]))},
    querySelectorAll(){return rows},insertAdjacentHTML(_,h){rows.push(row(h))},
    get lastChild(){return rows.at(-1)},append(){}};
    a.innerHTML=html;return a
  }
  const main={children:[],get firstElementChild(){return this.children[0]},
    set innerHTML(h){this.children=[section(h)]},append(s){this.children.push(s)},
    querySelectorAll(){return this.children.flatMap(s=>s.querySelectorAll().flatMap(r=>r.querySelectorAll()))}};
  const document={querySelector(q){return q==='main'?main:elements[q]??=(q==='#mode'?{append(){}}:{innerHTML:'',textContent:'',hidden:false})},
    createElement(t){return t==='section'?section():{append(){}}}};
  const context=vm.createContext({document,localStorage:storage,Option:function(){}, console});
  vm.runInContext(src,context);
  const run=s=>vm.runInContext(s,context);
  function mode(i){elements['#mode'].value=String(i);elements['#mode'].onchange()}
  function fill(i,v){main.querySelectorAll()[i].value=String(v);main.oninput()}
  // Mock has separate text/html slots; each assertion queries appropriate one.
  return {elements,storage,main,run,mode,fill,out:()=>elements['#out'].innerHTML}
}
let n=0;function ok(x,msg){assert.ok(x,msg);n++}
let a=boot();
for(let i=0;i<33;i++){
 a.mode(i);
 ok(a.main.querySelectorAll().length>0,'editable input '+i);
 ok(a.main.querySelectorAll().every(x=>x.value===''),'initial blank '+i);
 ok(a.out().includes('Введите исходные данные'),'blank message '+i);
 a.elements['#demo'].onclick();
 ok(a.out().includes('Пример · не используйте для работы'),'example marked '+i);
 ok(a.out().includes('<strong>'),'sample calculated '+i);
 a.elements['#clear'].onclick();
 ok(a.main.querySelectorAll().every(x=>x.value===''),'clear blank '+i);
 ok(!a.out().includes('Пример · не используйте для работы'),'clear label '+i);
}
for(let i=33;i<37;i++){
 a.mode(i);ok(a.elements['#demo'].hidden&&a.elements['#clear'].hidden,'reference buttons hidden '+i);
 ok(a.out().includes('<strong>'),'reference displayed '+i);
}
a.mode(10);a.elements['#demo'].onclick();a.fill(1,110);
ok(a.out().includes('Пример · не используйте для работы'),'kept warning on partial edit');
ok(a.main.querySelectorAll()[0].value==='1000','other sample field unchanged');
let b=boot(a.storage.mudlab);
ok(b.out().includes('Пример · не используйте для работы'),'warning on reload');
ok(b.main.querySelectorAll()[1].value==='110','edited field restored');
b.elements['#clear'].onclick();b.fill(0,2000);b.fill(1,180);
ok(!b.out().includes('Пример · не используйте для работы'),'no warning for new calculation');
ok(b.out().includes('0,9 г/см³'),'expected fresh result');
let c=boot(b.storage.mudlab);
ok(!c.out().includes('Пример · не используйте для работы')&&c.out().includes('0,9 г/см³'),'clean data restored');
let old=boot(JSON.stringify({last:10,10:[[1234,87]]}));
ok(old.out().includes('Данные из прошлой версии'),'legacy warning');
ok(old.main.querySelectorAll()[0].value==='1234','legacy data retained');
old.elements['#clear'].onclick();ok(!old.out().includes('Данные из прошлой версии'),'clear legacy warning');
console.log('UI STATE PASS:',n,'assertions, all 37 modes and reload migration');
