const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('app.js','utf8'),ctx=vm.createContext({});vm.runInContext(code.split("let mode=$('#mode')")[0]+';globalThis.f=forms',ctx);const f=ctx.f;
let total=0;const ok=(b,msg)=>{assert.ok(b,msg);total++},eq=(a,b,msg)=>{assert.equal(a,b,msg);total++};
function n(s){return +String(s).replace(/[\s\u00a0\u202f]/g,'').replace(',','.').match(/^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/i)[0]}
function near(a,b,t=.00011){ok(Math.abs(n(a)-b)<=t,a+' expected '+b)}
function fails(fn){assert.throws(fn);total++}
const call=(i,x,...args)=>f[i][3](x,...args),row=(r,label)=>r.find(x=>x[0]===label)[1];
for(let i=0;i<37;i++){const r=i===0?call(i,f[i][2],[[200,1000]],[[100,80,900]]):call(i,f[i][2]);ok(r.length&&r.every(x=>Array.isArray(x)&&x.length===2&&!/NaN|Infinity|∞/.test(x[1])),f[i][0])}
near(call(1,[50,1.30,50,1.31])[0][1],1.305);
near(call(2,[50,1.32,1,1.3])[0][1],10/3);
near(call(2,[50,1.2,1.5,1.3])[0][1],25);
near(call(2,[50,1.2,1.2,1.2])[0][1],0);
fails(()=>call(2,[50,1.2,1.5,1.5]));fails(()=>call(2,[50,1.2,1.5,1]));
near(call(3,[45,1.2,2.7,1.32])[0][1],10565.21739130434);
near(call(3,[45,1.2,2.7,1.2])[0][1],0);
fails(()=>call(3,[45,1.2,2.7,2.7]));fails(()=>call(3,[45,1.2,1,1.1]));
near(call(4,[45,1.2,5,.85,2.7,1.2])[0][1],3150);
near(call(4,[45,1.2,0,.85,2.7,1.2])[0][1],0);
const p=call(5,[1765,1.32]);near(p[0][1],22.84753257);near(p[1][1],225.487615);near(p[2][1],232.98);
near(call(5,[0,1.32])[0][1],0);
near(call(6,[1765,16.110675])[0][1],.930815);near(call(9,[1765,159])[0][1],.930815);near(call(10,[1765,159])[0][1],.9008499);
near(call(7,[56,26,140,71])[1][1],10.717241379);
near(call(7,[100,0,50,100])[1][1],0);near(call(7,[0,100,50,0])[1][1],0);
fails(()=>call(7,[56,26,140,100]));fails(()=>call(7,[56,26,140,0]));
near(call(11,[56,26])[1][1],18);fails(()=>call(11,[80,21]));fails(()=>call(11,[0,0]));
near(call(12,[50,1.3,56,26,30,1.2,45,40])[1][1],1.2625);
near(call(12,[50,1.3,56,26,30,1.2,45,40])[6][1],13.5);
near(call(13,[200,1000])[0][1],31.4159265359);near(call(13,[200,1000])[1][1],31.4159265359);
near(call(14,[100,80,900])[0][1],2.544690049);near(call(14,[100,0,900])[0][1],7.06858347);
fails(()=>call(14,[100,120,900]));
near(call(15,[6,2.4,2,1.5])[0][1],21.6);near(call(15,[6,2.4,2,0])[0][1],0);fails(()=>call(15,[6,2.4,2,2.1]));
near(call(16,[2.4,3,2])[0][1],9.047786842);near(call(16,[2.4,3,3])[2][1],0);fails(()=>call(16,[2.4,3,4]));
for(let i=17;i<=19;i++){near(call(i,[500,100,80,50,2,80])[0][1],40);fails(()=>call(i,[100,500,80,50,2,80]));fails(()=>call(i,[500,100,101,50,2,80]));fails(()=>call(i,[500,100,80,50,2,101]));}
near(call(20,[1,50,1.134,100])[0][1],56.7);near(call(21,[1,1.1,10,1,1,0])[0][1],5.238095238);near(call(21,[1,1.1,10,1,1,0])[2][1],110);
near(call(22,[28,13,50])[2][1],26);fails(()=>call(22,[30,25,50]));
near(call(23,[50,1.32,5,1])[0][1],1.29090909);near(call(24,[50,1.3,20,1.32])[0][1],1.37);
near(call(25,[56,26,140,75,25])[0][1],30.8);near(call(26,[56,26,140,60,40])[0][1],15.86666667);
near(call(27,[60,8,12,20,10,5])[4][1],81.25);
near(call(28,[1200,1220,.8])[0][1],2.736);near(call(29,[400,.8])[2][1],.67104);near(call(30,[1])[0][1],3.23);
near(call(31,[10,20,4,8,2])[2][1],4);fails(()=>call(31,[5,20,4,8,2]));
eq(vm.runInContext('acidTableHCl.find(r=>r[0]===1030)[1]',ctx),6.15);
eq(vm.runInContext('acidTableHF.find(r=>r[0]===1198.1)[1]',ctx),51.57);
eq(vm.runInContext('acidTableHF.find(r=>r[0]===1208)[1]',ctx),53.72);
eq(vm.runInContext('acidTableHF.find(r=>r[0]===1218.2)[1]',ctx),55.87);
eq(vm.runInContext('acidTableHF.find(r=>r[0]===1228.5)[1]',ctx),58.02);
eq(vm.runInContext('acidTableHF.find(r=>r[0]===1239)[1]',ctx),60.17);
eq(vm.runInContext('acidTableHF.find(r=>r[0]===1249.7)[1]',ctx),62.32);
eq(vm.runInContext('acidTableHCl.length+acidTableHF.length+1',ctx),63);
for(let i=33;i<=36;i++)ok(vm.runInContext('renderReference('+i+')',ctx).length>100);
fails(()=>call(0,[10,0],[[200,1000]],[[100,0,900]]));fails(()=>call(0,[10,0],[[200,1000]],[[100,80,1001]]));fails(()=>call(0,[10,0],[[200,1000]],[[201,80,900]]));
let c=call(0,[10,5],[[200,500],[150,500]],[[100,80,600],[120,90,300]],[[200,50,.12,0],[0,0,0,12]],[[0,0,0,10]]);
const k=Math.PI/4e6;let ann=k*(500*(200**2-100**2)+100*(150**2-100**2)+300*(150**2-120**2));
let inner=k*(600*80**2+300*90**2),below=k*100*150**2,metal=k*(600*(100**2-80**2)+300*(120**2-90**2));
near(row(c,'Затруб до долота'),ann);near(row(c,'Под долотом'),below);near(row(c,'Внутри колонны'),inner);near(row(c,'Объём металла'),metal);near(row(c,'Активные ёмкости'),35);near(row(c,'Общий объём раствора'),ann+inner+below+45);
near(row(c,'Выход пачки от долота до устья'),ann/0.6);near(row(c,'Цикл по скважине'),(ann+inner)/0.6);near(row(c,'Цикл с ёмкостями'),(ann+inner+35)/0.6);
let seed=731;const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
for(let j=0;j<250;j++){
 let v=20+rand()*200,r=1+rand()*.5,b=2.5+rand()*2,t=r+(b-r)*(.05+rand()*.7),a=call(3,[v,r,b,t]),m=n(a[0][1])/1000;
 near((v*r+m)/(v+m/b),t,.000001);
 let o=10+rand()*40,w=10+rand()*35,initial=o/(o+w),target=.15+rand()*.7;
 let amount=n(call(target>initial?25:26,[o,w,v,target*100,(1-target)*100])[0][1]);
 let oil=v*o/100+(target>initial?amount:0),water=v*w/100+(target<=initial?amount:0);
 ok(Math.abs(oil/(oil+water)-target)<.00001,'OWR balance');
 let q=1+rand()*25,d=180+rand()*100,od=80+rand()*50,id=od*.7,depth=1000+rand()*3000,bit=depth*(.2+rand()*.8);
 let x=call(0,[q,0],[[d,depth]],[[od,id,bit]]);
 near(row(x,'Объём раствора в скважине'),k*(d*d*depth-(od*od-id*id)*bit));
 near(row(x,'Выход пачки от долота до устья'),k*(d*d-od*od)*bit*1000/(q*60));
 let h=100+rand()*5000,sg=1+rand()*1.5,pr=h*sg*9.80665/1000;near(call(6,[h,pr])[0][1],sg);
}
vm.runInContext(code.slice(code.indexOf('function restoredData('),code.indexOf('try{data=restoredData'))+code.slice(code.indexOf('const escapeAttr='),code.indexOf('const fields=')),ctx);
eq(vm.runInContext("Object.keys(restoredData('null')).length",ctx),0);
eq(vm.runInContext("Object.keys(restoredData('{\"0\":[null]}')).length",ctx),0);
eq(vm.runInContext("restoredData('{\"1\":[[\"-12\",\"1.3\",\"2\",\"1.2\"]]}')[1][0][0]",ctx),'-12');
eq(vm.runInContext("escapeAttr('<\\\"&>')",ctx),'&lt;&quot;&amp;&gt;');
ok(vm.runInContext('hydroGraph(0,0)',ctx).includes('интервал для графика отсутствует'));ok(vm.runInContext('hydroGraph(1000,0)',ctx).includes('L66 226'));console.log('AUDIT PASS:',total,'independent assertions, 37 defaults, 250 randomized conservation scenarios');
