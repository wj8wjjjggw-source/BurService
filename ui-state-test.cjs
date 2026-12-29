const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('app.js','utf8');
const src=code.slice(0,code.indexOf('async function offlineStatus()'));
function boot(saved='{}'){
  const elements={},storage={mudlab:saved};
  const input=(value,zero,label,tagName='INPUT',optional=false)=>({value:String(value),dataset:{zero:String(zero),optional:String(optional)},tagName,removeAttribute(){},setAttribute(){},closest(){return {firstChild:{textContent:label}}}});
  function row(html){
    let label=(html.match(/<label>([^<]*)/)||[])[1]||'';
    const list=[];
    for(const m of html.matchAll(/<input [^>]*data-optional="([^"]*)" data-zero="([^"]*)" value="([^"]*)"/g))list.push(input(m[3],m[2],label,'INPUT',m[1]));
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
  const document={querySelector(q){return q==='main'?main:elements[q]??=(['#mode','#sectionMode','#legacyRestore'].includes(q)?{children:[],set innerHTML(x){this.children=[]},append(x){this.children.push(x)}}:{innerHTML:'',textContent:'',hidden:false})},
    createElement(t){return t==='section'?section():{append(){}}}};
  const context=vm.createContext({document,localStorage:storage,Option:function(){}, console});
  vm.runInContext(src,context);
  const run=s=>vm.runInContext(s,context);
  function mode(i){elements['#sectionMode'].value=String(run('groupFor('+i+')'));elements['#sectionMode'].onchange();elements['#mode'].value=String(i);elements['#mode'].onchange()}
  function fill(i,v){main.querySelectorAll()[i].value=String(v);main.oninput()}
  // Mock has separate text/html slots; each assertion queries appropriate one.
  return {elements,storage,main,run,mode,fill,out:()=>elements['#out'].innerHTML}
}
let n=0;function ok(x,msg){assert.ok(x,msg);n++}
let a=boot();
const visible=a.run("visibleGroups.flatMap(g=>g[1])");
ok(visible.length===32&&new Set(visible).size===32,"32 unique visible modes");
ok(JSON.stringify(a.run("visibleGroups.slice(0,9).map(g=>g[0])"))===JSON.stringify(["Смешивание растворов","Утяжеление раствора","Объёмы и время цикла","Расчет OWR","Корректировка OWR","Титрование РВО и Загрязнения","Титрование РУО","Гидростатическое давление","Прихваты и кислотные ванны"]),"exact EXE navigation");
for(let i of visible.filter(i=>i<33)){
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
for(let i of visible.filter(i=>i>=33)){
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
a.mode(27);a.elements['#demo'].onclick();
ok(a.out().includes('Плотность смеси'),'merged OWR density result');
a.fill(6,'');a.fill(7,'');ok(a.out().includes('Итоговый OWR')&&!a.out().includes('Плотность смеси'),'OWR without densities');
let merged=boot(JSON.stringify({last:12,12:[[10,1.3,50,30,20,1.15,40,40]],flags:{}}));
ok(merged.run('idx')===27,'old OWR-density mode routed to merged mode');
ok(merged.out().includes('1,2 г/см³'),'legacy density result retained');
ok(merged.run('data[12][0].length')===8,'original data retained');
let prior=boot(JSON.stringify({last:27,27:[[60,8,12,20,10,5]],flags:{}}));
ok(prior.main.querySelectorAll().length===8,'6-field OWR migrated');
ok(prior.out().includes('Итоговый OWR')&&!prior.out().includes('Плотность смеси'),'original OWR works after migration');
let generic=boot(JSON.stringify({last:7,7:[[56,26,140,60]],flags:{}}));
ok(generic.run('idx')===26&&generic.out().includes('Добавить воды'),'generic OWR routes to reduction');
let dup=boot(JSON.stringify({last:1,1:[[5,1.2,5,1.4]],23:[[10,1.1,10,1.3]],flags:{}}));
ok(dup.run('idx')===23&&dup.run('data[1][0][0]')===5,'duplicate data available when canonical exists');
ok(!dup.elements['#legacyRestore'].hidden,'old-record restore button shown');
dup.elements['#legacyRestore'].children[0].onclick();
ok(dup.out().includes('1,3 г/см³'),'restoring prior calculation works');
console.log('UI STATE PASS:',n,'assertions, 32 unique modes, examples, migration and combined OWR');
