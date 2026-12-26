const $=s=>document.querySelector(s),N=x=>x.toLocaleString('ru-RU',{maximumFractionDigits:4}),V=x=>N(x)+' м³',T=x=>N(x)+' мин',D=x=>N(x)+' г/см³'
function check(ok,msg='Проверьте исходные значения'){if(!ok)throw Error(msg)}
function cycle([q,a],holes,pipes){
let depth=0,bit=0,hole=0,inner=0,ann=0,k=Math.PI/4e6
let intervals=holes.map(([d,l])=>{let start=depth;depth+=l;hole+=k*d*d*l;return [start,depth,d]})
for(let [o,i,l] of pipes){
check(i<o,'Внутренний диаметр должен быть меньше наружного')
let last=bit;bit+=l;inner+=k*i*i*l
for(let [u,v,d] of intervals){
let z=Math.min(bit,v)-Math.max(last,u)
if(z>1e-8){check(o<d,'Нет кольцевого зазора на участке '+N(u)+'–'+N(v)+' м');ann+=k*(d*d-o*o)*z}
}}
check(bit<=depth+1e-8,'Колонна длиннее скважины')
let below=intervals.reduce((s,[u,v,d])=>s+k*d*d*Math.max(0,v-Math.max(bit,u)),0),t=v=>T(v*1000/q/60)
return [['Выход от долота до устья',t(ann)],['Долото / забой, м',N(bit)+' / '+N(depth)],['Подъём над забоем',N(depth-bit)+' м'],['Затруб до долота',V(ann)],['Под долотом',V(below)],['Внутри колонны',V(inner)],['До долота по трубам',t(inner)],['Цикл по скважине',t(inner+ann)],['Цикл с ёмкостями',t(inner+ann+a)],['Всего с объёмом под долотом',V(inner+ann+a+below)],['Ствол без колонны',V(hole)],['Объём металла',V(hole-below-ann-inner)],['Объём раствора в скважине',V(ann+inner+below)]]}
function weight([v,r,b,t]){check(t>=r&&b>t,'Требуется исходная ≤ цель < плотность утяжелителя');let x=v*(t-r)/(b-t);return [['Масса утяжелителя',N(x*b*1000)+' кг'],['Конечный объём',V(v+x)],['На исходный объём',N(x*b*1000/v)+' кг/м³']]}
const forms=[
['Выход пачки и цикл','Расход, л/с|Активные ёмкости, м³*',[10,0],cycle],
['Смешение','Объём 1, м³|Плотность 1|Объём 2, м³|Плотность 2',[50,1.3,50,1.31],([v,r,w,b])=>[['Плотность смеси',D((v*r+w*b)/(v+w))],['Объём',V(v+w)]]],
['Разбавление до цели','Объём, м³|Исходная плотность|Плотность добавки|Цель',[50,1.32,1,1.3],([v,r,b,t])=>{let x=t===r?0:v*(r-t)/(t-b);check(x>=0&&isFinite(x),'Цель недостижима');return [['Добавить',V(x)],['Итого',V(v+x)]]}],
['Утяжеление','Объём, м³|Исходная плотность|Утяжелитель, г/см³|Цель',[45,1.2,2.7,1.32],weight],
['Масло и утяжеление','Объём, м³|Плотность РУО|Масло, м³|Плотность масла|Утяжелитель|Цель',[45,1.2,5,.85,2.7,1.2],([v,r,w,b,m,t])=>{let s=(v*r+w*b)/(v+w);return [...weight([v+w,s,m,t]),['После масла',D(s)],['Объём до утяжеления',V(v+w)]]}],
['Гидростатика','TVD, м|Плотность',[1765,1.32],([h,r])=>[['Давление',N(h*r*.00980665)+' МПа'],['Физические атм',N(h*r*.00980665/.101325)]]],
['Эквивалентная плотность','TVD, м|Давление, МПа',[1765,16.110675],([h,p])=>[['Плотность',D(p/h/.00980665)]]],
['OWR и корректировка','Масло, об.%*|Вода, об.%*|Объём, м³|Цель масла в жидкости, %',[56,26,140,71],([o,w,v,t])=>{check(o+w>0&&o+w<=100&&t<100);let r=100*o/(o+w),up=t>r,x=v*((up?w/(100-t):o/t)-(o+w)/100);return [['OWR',N(r)+' / '+N(100-r)],[up?'Добавить масла':'Добавить воды',V(Math.max(0,x))],['Итого',V(v+Math.max(0,x))]]}],
['Щёлочность Pf / Mf','Pf, мл*|Mf суммарно, мл*',[1,3],([p,m])=>{check(m>=p,'Mf меньше Pf');return [['OH⁻',N(340*Math.max(0,2*p-m))+' мг/л'],['CO₃²⁻',N(1200*Math.min(p,m-p))+' мг/л'],['HCO₃⁻',N(1220*Math.max(0,m-2*p))+' мг/л']]}]]

const pressureRows=p=>[['Давление',N(p)+' МПа'],['Физические атм (atm)',N(p/.101325)+' атм'],['Технические ат (кгс/см²)',N(p/.0980665)+' ат']]
function densityPressure(h,p){return [['Эквивалентная плотность',D(p/h/.00980665)],...pressureRows(p)]}
function retort(o,w){check(o+w>0&&o+w<=100,'Сумма долей жидкости должна быть от 0 до 100%');return 100*o/(o+w)}
const ow=r=>N(r)+' / '+N(100-r)
function chemicalMass([c,target,fw,v,k,purity]){check(c>=target&&fw<=100&&purity<=100,'Проверьте концентрации, долю воды и чистоту');let mass=(c-target)*fw/100*v*k/1000/(purity/100);return [['Расчётная масса реагента',N(mass)+' кг'],['На объём раствора',N(mass/v)+' кг/м³'],['Избыток в водной фазе',N(c-target)+' мг/л']]}
const chemFields='Концентрация в фильтрате, мг/л*|Целевая концентрация, мг/л*|Доля воды в растворе, %|Объём раствора, м³|Массовый коэффициент, кг/кг|Чистота реагента, %'
const chemNote='Теоретический баланс массы по введённому коэффициенту. Коэффициент должен соответствовать реакции, форме и гидратации реагента; рабочую дозировку устанавливают по лабораторной пробе и программе обработки.'
forms[5]=['Гидростатика — давление по плотности','Вертикальная глубина TVD, м|Плотность, г/см³',[1765,1.32],([h,r])=>pressureRows(h*r*.00980665)]
forms[6]=['Гидростатика — плотность по МПа','Вертикальная глубина TVD, м|Давление, МПа*',[1765,16.110675],([h,p])=>densityPressure(h,p)]
forms[7][0]='OWR — повышение / снижение'
forms.push(
['Гидростатика — плотность по атм','Вертикальная глубина TVD, м|Давление, физ. атм*',[1765,159],([h,p])=>densityPressure(h,p*.101325)],
['Гидростатика — плотность по кгс/см²','Вертикальная глубина TVD, м|Давление, техн. ат*',[1765,159],([h,p])=>densityPressure(h,p*.0980665)],
['OWR по реторте','Масло, об.%*|Вода, об.%*',[56,26],([o,w])=>[['OWR',ow(retort(o,w))],['Твёрдая фаза по реторте',N(100-o-w)+' %']]],
['Смешение двух РУО','Объём 1, м³|Плотность 1, г/см³|Масло 1, об.%*|Вода 1, об.%*|Объём 2, м³|Плотность 2, г/см³|Масло 2, об.%*|Вода 2, об.%*',[50,1.3,56,26,30,1.2,45,40],([v,r,o,w,u,s,p,q])=>{retort(o,w);retort(p,q);let a=(v*o+u*p)/(v+u),b=(v*w+u*q)/(v+u);return [['OWR смеси',ow(retort(a,b))],['Плотность смеси',D((v*r+u*s)/(v+u))],['Объём',V(v+u)],['Масло',N(a)+' %'],['Вода',N(b)+' %'],['Твёрдая фаза по реторте',N(100-a-b)+' %']]}],
['Объём ствола','Диаметр ствола, мм|Длина по стволу, м',[200,1000],([d,l])=>[['Объём',V(Math.PI*d*d*l/4e6)],['На метр',N(Math.PI*d*d/4000)+' л/м']]],
['Объём металла / КНБК','Наружный диаметр, мм|Внутренний диаметр, мм*|Длина, м',[100,80,900],([o,i,l])=>{check(o>i,'Внутренний диаметр должен быть меньше наружного');let k=Math.PI*l/4e6;return [['Объём металла',V(k*(o*o-i*i))],['Внутри колонны',V(k*i*i)],['Наружный объём',V(k*o*o)]]}],
['Поверхностные ёмкости — прямоугольная','Длина, м|Ширина, м|Высота ёмкости, м|Уровень жидкости, м*',[6,2.4,2,1.5],([l,w,h,z])=>{check(z<=h,'Уровень превышает высоту');return [['Фактический объём',V(l*w*z)],['Полная вместимость',V(l*w*h)],['Свободный объём',V(l*w*(h-z))]]}],
['Поверхностные ёмкости — цилиндрическая вертикальная','Диаметр, м|Высота ёмкости, м|Уровень жидкости, м*',[2.4,3,2],([d,h,z])=>{check(z<=h,'Уровень превышает высоту');let k=Math.PI*d*d/4;return [['Фактический объём',V(k*z)],['Полная вместимость',V(k*h)],['Свободный объём',V(k*(h-z))]]}],
['Карбонатное загрязнение — баланс массы',chemFields,[1000,100,80,50,172.17/60.01,100],chemicalMass,chemNote+' Пример для CaSO₄·2H₂O и CO₃²⁻ (1:1).'],
['Бикарбонатное загрязнение — баланс массы',chemFields,[1000,100,80,50,74.09/61.02,100],chemicalMass,chemNote+' Пример для Ca(OH)₂ и HCO₃⁻ (1:1).'],
['Кальциевое загрязнение — баланс массы',chemFields,[500,100,80,50,105.99/40.08,100],chemicalMass,chemNote+' Пример для безводного Na₂CO₃ и Ca²⁺ (1:1).'],
['Известковое / цементное загрязнение — баланс массы','Избыток извести, кг/м³*|Объём раствора, м³|Коэффициент реагента, кг/кг|Чистота реагента, %',[1,50,1.134,100],([c,v,k,p])=>{check(p<=100);return [['Теоретическая масса',N(c*v*k/(p/100))+' кг'],['Теоретическая дозировка',N(c*k/(p/100))+' кг/м³']]},chemNote+' Коэффициенты оригинала ранее вызвали сомнения. Пример 1,134 относится к реакции 1:1 бикарбоната натрия и Ca(OH)₂; это не рабочая дозировка.'],
['Кислотная ванна — массовая концентрация','Объём 1, м³|Плотность 1, г/см³|Массовая концентрация 1, %*|Объём 2, м³|Плотность 2, г/см³|Массовая концентрация 2, %*',[1,1.1,10,1,1,0],([v,r,c,w,s,d])=>{check(c<=100&&d<=100,'Концентрация не превышает 100%');let m=v*r+w*s;return [['Массовая концентрация смеси',N((v*r*c+w*s*d)/m)+' %'],['Общая масса',N(m*1000)+' кг'],['Масса растворённого вещества',N((v*r*c+w*s*d)*10)+' кг']]},'Математический баланс одного растворённого вещества без реакции; конечный объём нельзя считать точно аддитивным. Не является инструкцией по приготовлению или закачке кислоты.']
)

let mode=$('#mode'),main=$('main'),data={},idx=0
try{data=JSON.parse(localStorage.mudlab||'{}');idx=Number.isInteger(+data.last)&&forms[+data.last]?+data.last:0}catch{}
const groups=[['Геометрия и циркуляция',[0,13,14,15,16]],['Приготовление раствора',[1,2,3,4]],['Гидростатика',[5,6,9,10]],['РУО и реторта',[11,12,7]],['Химические расчёты',[8,17,18,19,20,21]]]
for(const [label,indices] of groups){const group=document.createElement('optgroup');group.label=label;for(const i of indices)group.append(new Option(forms[i][0],i));mode.append(group)}
mode.value=idx
const fields=(names,values)=>'<div class="row">'+names.split('|').map((n,j)=>'<label>'+n.replace('*','')+'<input inputmode="decimal" data-zero="'+n.endsWith('*')+'" value="'+String(values[j]??'').replace(/[^0-9.,]/g,'')+'"></label>').join('')+'</div>'
function draw(){
let [,names,def]=forms[idx], [v,h,p]=data[idx]||[def,[[200,1000]],[[100,80,900]]]
main.innerHTML='<section><h3>Исходные данные</h3>'+names.split('|').map((n,j)=>fields(n,[v[j]])).join('')+'</section>'
if(!idx) [h,p].forEach((group,g)=>{
let s=document.createElement('section');s.innerHTML='<h3>'+(g?'Колонна и КНБК':'Интервалы ствола')+'</h3><small>От устья вниз · длины по стволу</small>'
group.forEach((r,j)=>{s.insertAdjacentHTML('beforeend',fields(g?'Нар. Ø, мм|Вн. Ø, мм|Длина, м':'Вн. Ø, мм|Длина, м',r));if(group.length>1){let b=document.createElement('button');b.textContent='×';b.ariaLabel='Удалить строку';b.onclick=()=>{group.splice(j,1);data[idx]=[v,h,p];draw();calc()};s.lastChild.append(b)}})
let b=document.createElement('button');b.textContent=g?'+ Элемент':'+ Интервал';b.onclick=()=>{group.push([]);data[idx]=[v,h,p];draw();calc()};s.append(b);main.append(s)})
$('#note').textContent=(!data[idx]?'Загружен пример. ':'')+(!idx?'Модель вытеснения без потерь и смешения. Глубина долота равна сумме длин колонны. Объём ниже него исключён из обоих циклов. Замки вводите отдельно. Без наземных линий.':forms[idx][4]?forms[idx][4]:idx===8?'Оценка для 1 мл фильтрата и кислоты 0,02 н.':idx===7?'Объёмные проценты от всей пробы. Добавляется чистая фаза.':'Плотности в г/см³. Объёмы считаются аддитивными.')
calc(false)}
function calc(save=true){
let raw=[...main.children].map(s=>[...s.querySelectorAll('.row')].map(r=>[...r.querySelectorAll('input')].map(i=>i.value)))
raw[0]=raw[0].flat()
if(save){data[idx]=raw;data.last=idx;try{localStorage.mudlab=JSON.stringify(data)}catch{$('#note').textContent='Локальное сохранение недоступно'}$('#note').textContent=$('#note').textContent.replace('Загружен пример. ','')}
try{
let inputs=[...main.querySelectorAll('input')],j=0
let parse=x=>{if(Array.isArray(x))return x.map(parse);let n=Number(x.replace(',','.')),z=inputs[j++].dataset.zero==='true';check(x.trim()&&!/[^0-9.,]/.test(x)&&isFinite(n)&&(n>0||z&&n===0),'Заполните поля допустимыми числами');return n}
let [[title,value],...rows]=forms[idx][3](...parse(raw))
$('#out').innerHTML=title+'<strong>'+value+'</strong>'+rows.map(([t,v])=>'<div class="line"><span>'+t+'</span><b>'+v+'</b></div>').join('')
}catch(e){$('#out').textContent=e.message}}
mode.onchange=()=>{idx=+mode.value;draw();calc()}
main.oninput=()=>calc()
$('#demo').onclick=()=>{delete data[idx];draw();calc();$('#note').textContent='Загружен пример. '+$('#note').textContent}
$('#clear').onclick=()=>{main.querySelectorAll('input').forEach(i=>i.value='');calc()}
draw()
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(async()=>{if(await (await caches.open('mudlab-3')).match('./index.html'))$('#state').textContent='● Офлайн готов'}).catch(()=>$('#state').textContent='Кэш недоступен')
else $('#state').textContent='Только онлайн'
if('serviceWorker' in navigator){let wasControlled=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(wasControlled)location.reload();wasControlled=true})}
