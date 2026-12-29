const $=s=>document.querySelector(s),N=x=>{if(!Number.isFinite(x))throw Error('Значения выходят за пределы расчёта');return x!==0&&Math.abs(x)<.0001?x.toExponential(3).replace('.',','):x.toLocaleString('ru-RU',{maximumFractionDigits:4})},V=x=>N(x)+' м³',T=x=>N(x)+' мин',D=x=>N(x)+' г/см³'
function check(ok,msg='Проверьте исходные значения'){if(!ok)throw Error(msg)}
function tankTotal(rows=[]){
return rows.reduce((sum,[h,g,k,m])=>{
check(g<=h,'Расстояние до уровня превышает высоту ёмкости');
check(m===0||h===0&&g===0&&k===0,'Введите ручной объём или высоту, зазор и калибровку, не оба варианта');
check(m>0||h===0&&g===0&&k===0||h>0&&k>0,'Для расчёта ёмкости укажите высоту и калибровку');
return sum+(m>0?m:(h-g)*k)
},0)
}
function cycle([q,a],holes,pipes,active=[],reserve=[]){
check(q>0&&a>=0&&holes.length>0&&pipes.length>0,'Укажите расход, интервалы ствола и инструмент');
let extra=tankTotal(active),rsv=tankTotal(reserve);a+=extra;
let depth=0,bit=0,hole=0,inner=0,ann=0,metal=0,k=Math.PI/4e6
let intervals=holes.map(([d,l])=>{let start=depth;depth+=l;hole+=k*d*d*l;return [start,depth,d]})
for(let [o,i,l] of pipes){
check(i>0&&i<o,'Для расчёта циркуляции внутренний диаметр должен быть больше нуля и меньше наружного. Сплошной металл считайте отдельно.');
let last=bit;bit+=l;inner+=k*i*i*l;metal+=k*(o-i)*(o+i)*l
for(let [u,v,d] of intervals){
let z=Math.min(bit,v)-Math.max(last,u)
if(z>0){check(o<d,'Нет кольцевого зазора на участке '+N(u)+'–'+N(v)+' м');ann+=k*(d-o)*(d+o)*z}
}}
check(bit<=depth+1e-8,'Колонна длиннее скважины')
let below=intervals.reduce((s,[u,v,d])=>s+k*d*d*Math.max(0,v-Math.max(bit,u)),0),t=v=>T(v*1000/q/60)
return [['Выход пачки от долота до устья',t(ann)],['Долото / забой, м',N(bit)+' / '+N(depth)],['Подъём над забоем',N(Math.max(0,depth-bit))+' м'],['Затруб до долота',V(ann)],['Под долотом',V(below)],['Внутри колонны',V(inner)],['До долота по трубам',t(inner)],['Цикл по скважине',t(inner+ann)],['Цикл с ёмкостями',t(inner+ann+a)],['Всего с объёмом под долотом',V(inner+ann+a+below)],['Ствол без колонны',V(hole)],['Объём металла',V(metal)],['Объём раствора в скважине',V(ann+inner+below)],['Активные ёмкости',V(a)],['Резервные ёмкости',V(rsv)],['Всего на поверхности',V(a+rsv)],['Весь активный объём (включая под долотом)',V(ann+inner+below+a)],['Общий объём раствора',V(ann+inner+below+a+rsv)]]}
function weight([v,r,b,t]){check(t>=r&&b>t,'Требуется исходная ≤ цель < плотность утяжелителя');let x=v*(t-r)/(b-t);return [['Масса утяжелителя',N(x*b*1000)+' кг'],['Конечный объём',V(v+x)],['На исходный объём',N(x*b*1000/v)+' кг/м³']]}
const forms=[
['Объёмы и время цикла — выход пачки','Расход, л/с|Дополнительный активный объём, м³*',[10,0],cycle],
['Смешение','Объём 1, м³|Плотность 1, г/см³|Объём 2, м³|Плотность 2, г/см³',[50,1.3,50,1.31],([v,r,w,b])=>[['Плотность смеси',D((v*r+w*b)/(v+w))],['Объём',V(v+w)]]],
['Смешивание — объём добавки до цели','Объём, м³|Исходная плотность, г/см³|Плотность добавки, г/см³|Целевая плотность, г/см³',[50,1.32,1,1.3],([v,r,b,t])=>{let x=t===r?0:v*(r-t)/(t-b);check(x>=0&&isFinite(x),'Цель недостижима');return [['Добавить',V(x)],['Итого',V(v+x)]]}],
['Утяжеление','Объём, м³|Исходная плотность, г/см³|Утяжелитель, г/см³|Целевая плотность, г/см³',[45,1.2,2.7,1.32],weight],
['Изменение плотности после добавления масла и утяжеление','Объём, м³|Плотность РУО, г/см³|Масло, м³*|Плотность масла, г/см³|Утяжелитель, г/см³|Целевая плотность, г/см³',[45,1.2,5,.85,2.7,1.2],([v,r,w,b,m,t])=>{let s=(v*r+w*b)/(v+w);return [...weight([v+w,s,m,t]),['После масла',D(s)],['Объём до утяжеления',V(v+w)]]}],
['Гидростатика','TVD, м|Плотность',[1000,1.20],([h,r])=>[['Давление',N(h*r*.00980665)+' МПа'],['Физические атм',N(h*r*.00980665/.101325)]]],
['Эквивалентная плотность','TVD, м|Давление, МПа',[1000,11.76798],([h,p])=>[['Плотность',D(p/h/.00980665)]]],
['OWR и корректировка','Масло, об.%*|Вода, об.%*|Объём, м³|Цель масла в жидкости, %*',[56,26,140,71],([o,w,v,t])=>{let r=retort(o,w),up=t>r,amount=owrAmount(o,w,v,t);return [['OWR',ow(r)],[up?'Добавить масла':'Добавить воды',V(amount)],['Целевой OWR',ow(t)],['Итого',V(v+amount)]]}],
['Щёлочность Pf / Mf','Pf, мл*|Mf суммарно, мл*',[1,3],([p,m])=>{check(m>=p,'Mf меньше Pf');return [['OH⁻',N(340*Math.max(0,2*p-m))+' мг/л'],['CO₃²⁻',N(1200*Math.min(p,m-p))+' мг/л'],['HCO₃⁻',N(1220*Math.max(0,m-2*p))+' мг/л']]}]]

const pressureRows=p=>[['Давление',N(p)+' МПа'],['Физические атм (atm)',N(p/.101325)+' атм'],['Технические ат (кгс/см²)',N(p/.0980665)+' ат']]
function densityPressure(h,p){return [['Эквивалентная плотность',D(p/h/.00980665)],...pressureRows(p)]}
function retort(o,w){check(o>=0&&w>=0&&o+w>0&&o+w<=100+1e-10,'Сумма долей жидкости должна быть больше 0 и не выше 100%');return 100*o/(o+w)}
const ow=r=>N(r)+' / '+N(100-r)
function chemicalMass([c,target,fw,v,k,purity]){check(c>=target&&fw<=100&&purity<=100,'Проверьте концентрации, долю воды и чистоту');let mass=(c-target)*fw/100*v*k/1000/(purity/100);return [['Расчётная масса реагента',N(mass)+' кг'],['На объём раствора',N(mass/v)+' кг/м³'],['Избыток в водной фазе',N(c-target)+' мг/л']]}
const chemFields='Концентрация в фильтрате, мг/л*|Целевая концентрация, мг/л*|Доля воды в растворе, %|Объём раствора, м³|Массовый коэффициент, кг/кг|Чистота реагента, %'
const chemNote='Теоретический баланс массы по введённому коэффициенту. Коэффициент должен соответствовать реакции, форме и гидратации реагента; рабочую дозировку устанавливают по лабораторной пробе и программе обработки.'
forms[5]=['Гидростатика — давление по плотности','Вертикальная глубина TVD, м*|Плотность, г/см³',[1000,1.20],([h,r])=>pressureRows(h*r*.00980665)]
forms[6]=['Гидростатика — плотность по МПа','Вертикальная глубина TVD, м|Давление, МПа*',[1000,11.76798],([h,p])=>densityPressure(h,p)]
forms[7][0]='OWR — повышение / снижение'
forms.push(
['Гидростатика — плотность по атм','Вертикальная глубина TVD, м|Давление, физ. атм*',[1000,100],([h,p])=>densityPressure(h,p*.101325)],
['Гидростатика — плотность по кгс/см²','Вертикальная глубина TVD, м|Давление, техн. ат*',[1000,100],([h,p])=>densityPressure(h,p*.0980665)],
['OWR по реторте','Масло, об.%*|Вода, об.%*',[56,26],([o,w])=>[['OWR',ow(retort(o,w))],['Твёрдая фаза по реторте',N(Math.max(0,100-o-w))+' %'],['Масло в жидкой фазе',N(retort(o,w))+' %'],['Вода в жидкой фазе',N(100-retort(o,w))+' %']]],
['Смешение двух РУО','Объём 1, м³|Плотность 1, г/см³|Масло 1, об.%*|Вода 1, об.%*|Объём 2, м³|Плотность 2, г/см³|Масло 2, об.%*|Вода 2, об.%*',[50,1.3,56,26,30,1.2,45,40],([v,r,o,w,u,s,p,q])=>{retort(o,w);retort(p,q);let a=(v*o+u*p)/(v+u),b=(v*w+u*q)/(v+u);return [['OWR смеси',ow(retort(a,b))],['Плотность смеси',D((v*r+u*s)/(v+u))],['Объём',V(v+u)],['Масло',N(a)+' %'],['Вода',N(b)+' %'],['Твёрдая фаза по реторте',N(Math.max(0,100-a-b))+' %'],['Объём твёрдой фазы по реторте',V((v+u)*Math.max(0,100-a-b)/100)]]}],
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

// Additional reference-confirmed calculation modes; existing indices remain stable.
function owrAmount(o,w,v,t){
const r=retort(o,w);check(t>=0&&t<=100,'Цель масла должна быть от 0 до 100%');
if(Math.abs(t-r)<1e-10)return 0;
check(t>0&&t<100,'Чистую фазу нельзя получить конечным добавлением при наличии второй фазы');
const liquid=v*(o+w)/100;
return t>r?liquid*(t-r)/(100-t):liquid*(r-t)/t;
}
function adjustOWR([o,w,v,t,u],increase){
let ratio=retort(o,w);check(t>=0&&u>=0&&Math.abs(t+u-100)<1e-8,'Сумма целевых долей должна быть 100%');
check(increase?t>=ratio-1e-10:t<=ratio+1e-10,'Цель не соответствует выбранному направлению');
let amount=owrAmount(o,w,v,t);
return [[increase?'Добавить масла':'Добавить воды',V(amount)],['Исходный OWR',ow(ratio)],['Целевой OWR',ow(t)],['Дозировка',N(amount/v)+' м³/м³'],['Итоговый объём',V(v+amount)]]
}
forms.push(
['OWR по реторте — показания в мл','Масло, мл*|Вода, мл*|Объём пробы, мл',[28,13,50],([o,w,v])=>{check(o+w<=v&&o+w>0,'Объём жидкости должен быть больше нуля и не превышать объём пробы');return [['OWR',ow(100*o/(o+w))],['Масло в пробе',N(100*o/v)+' %'],['Вода в пробе',N(100*w/v)+' %'],['Твёрдая фаза по реторте',N(100*(v-o-w)/v)+' %'],['Масло в жидкой фазе',N(100*o/(o+w))+' %'],['Вода в жидкой фазе',N(100*w/(o+w))+' %']]},'Объёмные показания реторты; нормировка OWR по жидкой фазе.'],
['Плотность после добавления жидкости','Исходный объём, м³|Исходная плотность, г/см³|Объём добавки, м³*|Плотность добавки, г/см³',[50,1.32,5,1.0],([v,r,w,b])=>[['Конечная плотность',D((v*r+w*b)/(v+w))],['Конечный объём',V(v+w)]]],
['Необходимая плотность добавляемого раствора','Исходный объём, м³|Исходная плотность, г/см³|Объём добавляемого раствора, м³|Необходимая конечная плотность, г/см³',[50,1.3,20,1.32],([v,r,w,t])=>{let b=((v+w)*t-v*r)/w;check(b>0,'Необходимая плотность добавки физически недостижима');return [['Плотность добавляемого раствора',D(b)],['Конечный объём',V(v+w)]]}],
['OWR — увеличение','Масло, об.% пробы*|Вода, об.% пробы*|Объём РУО, м³|Целевая доля масла, %*|Целевая доля воды, %*',[56,26,140,75,25],v=>adjustOWR(v,true),'Добавление чистого масла без учёта изменения объёма при смешении.'],
['OWR — снижение','Масло, об.% пробы*|Вода, об.% пробы*|Объём РУО, м³|Целевая доля масла, %*|Целевая доля воды, %*',[56,26,140,60,40],v=>adjustOWR(v,false),'Добавление водной фазы. Доли вводятся в процентах жидкой фазы.']
)

// Values recovered from the original .NET assembly (BurService version 2).
const stuckQuestions=[
['Движение непосредственно перед прихватом',['Вверх','Вниз','Без движения']],
['Движение вниз после прихвата',['Вниз свободно','Вниз с трудом','Не идёт вниз']],
['Вращение после прихвата',['Свободное вращение','Затруднено вращение','Вращение невозможно']],
['Циркуляция после прихвата',['Свободная циркуляция','Неполная циркуляция','Циркуляция отсутствует']]
];
const stuckMechanisms=['Прихват шламом или обвалившейся породой','Дифференциальный прихват','Заклинивание на участке со сложной геометрией'];
const stuckScores=[[[2, 0, 2], [1, 0, 2], [2, 2, 0]], [[0, 0, 2], [1, 0, 2], [0, 0, 0]], [[0, 0, 2], [2, 0, 2], [0, 0, 0]], [[0, 2, 2], [2, 0, 0], [2, 0, 0]]];
// Original matrix stored as int32[4,3,3] in FieldRVA 0x62.
function stuckMatrix(values){
check(values.length===4&&values.every(v=>Number.isInteger(v)&&v>=0&&v<=2),'Выберите один вариант для каждого признака');
const totals=[0,0,0];values.forEach((v,i)=>stuckScores[i][v].forEach((n,j)=>totals[j]+=n));
const max=Math.max(...totals), winners=stuckMechanisms.filter((_,i)=>totals[i]===max);
return [[winners.length>1?'Равная максимальная сумма баллов':'Наибольшая сумма баллов',winners.join(' / ')],...stuckMechanisms.map((m,i)=>[m,String(totals[i])+' балл.'])];
}
const originalChemicalNote='Коэффициенты дословно восстановлены из вычислительного кода оригинала v2. Не подтверждены независимой методикой. Не применять как фактическое назначение реагента без согласования и лабораторной пробы.';
const dose=x=>N(x)+' кг/м³';
function waterFraction(f){check(f>=0&&f<=1,'Доля воды Fw вводится от 0 до 1');}
const acidTableHCl=[[1025.0, 5.15], [1030.0, 6.15], [1035.0, 7.15], [1040.0, 8.16], [1045.0, 9.16], [1050.0, 10.17], [1055.0, 11.18], [1060.0, 12.19], [1065.0, 13.19], [1070.0, 14.17], [1075.0, 15.16], [1080.0, 16.15], [1085.0, 17.13], [1090.0, 18.11], [1095.0, 19.06], [1100.0, 20.01], [1105.0, 20.97], [1110.0, 21.92], [1115.0, 22.86], [1120.0, 23.82], [1125.0, 24.78], [1130.0, 25.75], [1135.0, 26.7], [1140.0, 27.66], [1145.0, 28.61], [1150.0, 29.57], [1155.0, 30.55], [1160.0, 31.52], [1165.0, 32.49], [1170.0, 33.46], [1175.0, 34.42], [1180.0, 35.39]];
const acidTableHF=[[1006.9, 2.32], [1013.9, 4.04], [1021.1, 5.76], [1028.3, 7.48], [1035.6, 9.2], [1043.1, 10.92], [1050.6, 12.48], [1058.3, 14.04], [1066.1, 15.59], [1074.0, 17.15], [1082.0, 18.86], [1090.1, 21.64], [1098.3, 24.42], [1106.7, 27.2], [1115.2, 29.98], [1123.9, 32.78], [1132.6, 35.15], [1141.5, 37.53], [1150.6, 39.91], [1159.8, 42.29], [1169.1, 44.67], [1178.6, 47.04], [1188.3, 49.42], [1198.1, 51.57], [1208.0, 53.72], [1218.2, 55.87], [1228.5, 58.02], [1239.0, 60.17], [1249.7, 62.32], [1260.5, 64.47]];
const stuckTypes=['Дифференциальный прихват','Механический — обвал пород','Механический — заклинивание','Механический — сужение ствола','Механический — сальник','Механический — шлам'];
const stuckGoals=['Оценка перепада давления и контакта с фильтрационной коркой','Восстановление циркуляции, оценка обвала','Оценка механического зацепления КНБК','Оценка сужения ствола или фильтрационной корки','Оценка образования сальника','Оценка накопления шлама'];
const stuckOptions=['Нефтяная или композитная ванна; нефтяно-кислотная как резерв','Восстановление циркуляции; кислотная ванна как резерв','Нефтяно-кислотная; кислотно-лубрикационная как резерв','Нефтяно-кислотная; нефтяная как резерв','Кислотная; нефтяная или композитная как резерв','Нефтяно-кислотная; нефтяная как резерв'];
forms.push(
['Смешение по OWR (без плотности)','Объём раствора 1, м³|Масло 1, об.% пробы*|Вода 1, об.% пробы*|Объём раствора 2, м³|Масло 2, об.% пробы*|Вода 2, об.% пробы*',[60,8,12,20,10,5],([v,o,w,u,p,q])=>{check(o+w<=100&&p+q<=100,'Сумма долей по каждой пробе не выше 100%');let a=(v*o+u*p)/(v+u),b=(v*w+u*q)/(v+u),r=retort(a,b);return [['Итоговый OWR',ow(r)],['Масло в жидкой фазе',N(r)+' %'],['Вода в жидкой фазе',N(100-r)+' %'],['Объём смеси',V(v+u)],['Твёрдая фаза',N(Math.max(0,100-a-b))+' %'],['Объём твёрдой фазы',V((v+u)*Math.max(0,100-a-b)/100)]]}],
['Карбонаты и бикарбонаты — обработка (оригинал)','CO₃²⁻ в фильтрате, мг/л*|HCO₃⁻ в фильтрате, мг/л*|Доля воды Fw (0–1)*',[1200,1220,.8],([c,h,f])=>{waterFraction(f);return [['Гипс для сохранения pH',dose(c*f*.00285)],['Известь для повышения pH',dose(h*f*.00121)]]},originalChemicalNote],
['Кальций — обработка (оригинал)','Ca²⁺ в фильтрате, мг/л*|Доля воды Fw (0–1)*',[400,.8],([c,f])=>{waterFraction(f);return [['Кальцинированная сода',dose(c*f*.00265)],['Фосфорнокислый натрий',dose(c*f*.00277)],['Бикарбонат натрия',dose(c*f*.002097)]]},originalChemicalNote],
['Известь или цемент — обработка (оригинал)','Избыток извести, кг/м³*',[1],([c])=>[['Бикарбонат натрия (архивный коэффициент)',dose(c*3.23)],['Фосфорнокислый натрий (архивный коэффициент)',dose(c*3.281)]],originalChemicalNote+' Коэффициенты 3,23 и 3,281 не подтверждены как фактическая дозировка. Для чистого Ca(OH)₂ простая реакция 1:1 с NaHCO₃ даёт другую массу. Используйте архивный результат только для сравнения с исходником.'],
['Расчёт кислотной ванны — объёмный баланс оригинала','Объём пачки, м³|Кислота 1, исходная концентрация %*|Объём раствора кислоты 1, м³*|Кислота 2, исходная концентрация %*|Объём раствора кислоты 2, м³*',[10,20,2,8,2],([v,c,a,d,b])=>{check(c<=100&&d<=100,'Концентрация не выше 100%');check(a+b<=v+v*1e-12,'Исходные объёмы превышают объём пачки');return [['Кислота 1 — условная концентрация',N(c*a/v)+' %'],['Кислота 2 — условная концентрация',N(d*b/v)+' %'],['Расчётный остаток объёма воды',V(Math.max(0,v-a-b))]]},'Объёмное приближение из AcidBathResults оригинала. Не массовая концентрация: плотности и изменение объёма при смешении не учтены. Не использовать как рецепт приготовления кислотной ванны.'],
['Матрица прихвата КНБК','',[2,2,2,0],stuckMatrix,'Баллы из StuckScores оригинала. Это вспомогательная качественная оценка, а не диагностика или разрешение на операцию.'],
['Концентрация по плотности — справочные таблицы HCl / HF','',[],()=>[['Табличные данные','Справочно']],'Сверены с опубликованными историческими таблицами при 15 °C; исправлены ошибочные строки оригинала. Не заменяют паспорт конкретного продукта, температуру измерения и лабораторный анализ.'],
['Состав ванны по типу прихвата — справка','',[],()=>[['Справка оригинала','6 типов']],'Краткая сводка раздела оригинала без рецептур, операций, дозировок и времён. Выбор состава — только по утверждённому плану и оценке совместимости.'],
['Титрование РВО и загрязнения — справочные материалы','',[],()=>[['Оригинал содержит','3 страницы']],'В исходном EXE присутствуют внутренние лабораторные документы. Для публикации самих страниц на открытом сайте требуется разрешение правообладателя. Калькулятор Pf/Mf и режимы обработки доступны отдельно.'],
['Титрование РУО — справочные материалы','',[],()=>[['Оригинал содержит','2 страницы']],'Встроенные внутренние документы оригинала не опубликованы. Для полного переноса страниц требуется разрешение правообладателя.']
);
function refTable(headers,rows){return '<div class="table-scroll"><table><thead><tr>'+headers.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function renderReference(i){
if(i===33)return '<section><h3>Концентрация по плотности</h3><small>Справочные значения для HCl, HF и смеси; проверяйте состав и температуру по паспорту продукта.</small><h3>Соляная кислота HCl</h3>'+refTable(['Плотность при 15 °C, кг/м³','HCl, мас.%'],acidTableHCl.map(r=>r.map(N)))+'<h3>Плавиковая кислота HF</h3>'+refTable(['Плотность при 15 °C, кг/м³','HF, мас.%'],acidTableHF.map(r=>r.map(N)))+'<h3>Грязевая кислота</h3>'+refTable(['Плотность, кг/м³','HCl, мас.%','HF, мас.%'],[[1075,12,3]].map(r=>r.map(N)))+'<small>Одна строка смеси из оригинала, независимо не проверена. Плотность смеси не определяет доли двух кислот однозначно. Источники сверки: Lunge &amp; Marchlewski (HCl), таблица 17.2 справочника (HF). Не заменяет паспорт и лабораторный анализ.</small></section>';
if(i===34)return '<section><h3>Типы и цели обработки</h3>'+stuckTypes.map((t,j)=>'<details><summary>'+t+'</summary><p>'+stuckGoals[j]+'</p><p>Варианты в оригинале: '+stuckOptions[j]+'.</p></details>').join('')+'<small>Не руководство по ликвидации прихвата.</small></section>';
if(i===35)return '<section><h3>Разделы оригинала</h3><ul><li>Pf и Mf</li><li>Щёлочность раствора</li><li>Хлориды</li><li>Модифицированные методы определения кальция</li><li>Таблица загрязнений и обработка</li></ul></section>';
if(i===36)return '<section><h3>Разделы оригинала</h3><ul><li>Щёлочность РУО</li><li>Хлориды</li><li>Известь и кальций</li></ul></section>';
return '';
}

function hydroGraph(h,p){
if(h===0)return '<section id="hydrograph"><h3>Гидростатика по глубине</h3><small>Нулевая вертикальная глубина: интервал для графика отсутствует.</small></section>';
const w=340,H=258,x=66,y=35,r=316,b=226;
let grid='';for(let i=0;i<=4;i++){let px=x+(r-x)*i/4,py=y+(b-y)*i/4;grid+='<path d="M'+px+' '+y+' V'+b+' M'+x+' '+py+' H'+r+'" stroke="#e5dadd"/><text x="'+px+'" y="24" text-anchor="middle">'+N((p||1)*i/4)+'</text><text x="58" y="'+(py+4)+'" text-anchor="end">'+N(h*i/4)+'</text>'}
const endpoint=p===0?x:r;
return '<section id="hydrograph"><h3>Гидростатика по глубине</h3><svg viewBox="0 0 '+w+' '+H+'" role="img" aria-label="График давления от вертикальной глубины" style="width:100%;font-size:10px;fill:#645955">'+grid+'<path d="M'+x+' '+y+' L'+endpoint+' '+b+'" stroke="#CE0E2D" stroke-width="3" fill="none"/><circle cx="'+endpoint+'" cy="'+b+'" r="4" fill="#CE0E2D"/><text x="190" y="12" text-anchor="middle">Давление, МПа</text><text x="2" y="251">TVD, м (вниз)</text></svg><small>Постоянная плотность столба; давление от уровня жидкости, без динамических потерь.</small></section>'
}


// Original v2 section titles and submodes recovered from MainWindow .cctor / panel methods.
// Added calculations stay in a separate section, and identical algorithms share a visible form.
const visibleGroups=[
 ['Смешивание растворов',[2,23]],
 ['Утяжеление раствора',[3]],
 ['Объёмы и время цикла',[0]],
 ['Расчет OWR',[11,22]],
 ['Корректировка OWR',[25,26,4,27]],
 ['Титрование РВО и Загрязнения',[35,8,28,29,30]],
 ['Титрование РУО',[36]],
 ['Гидростатическое давление',[5,6,9,10]],
 ['Прихваты и кислотные ванны',[32,34,31,33]],
 ['Дополнительные расчёты (не из EXE)',[13,14,15,16,24,17,20,21]]
];
const modeNames={
 0:'Объёмы и время цикла',2:'Необходимая плотность при смешивании растворов',23:'Изменение плотности при добавлении раствора',3:'Утяжеление раствора',
 11:'По объёмным долям',22:'По показаниям в мл',25:'Увеличение OWR',26:'Снижение OWR',4:'Изменение плотности после добавления масла',27:'Смешение по OWR',
 35:'Методика титрования',8:'По Pf и Mf',28:'Карбонаты и бикарбонаты',29:'Кальций',30:'Известь или цемент',36:'Методика титрования',
 5:'По плотности',6:'По давлению в МПа',9:'По давлению в атм',10:'По давлению в кгс/см² (доп.)',
 32:'Матрица прихвата КНБК',34:'Состав кислотной ванны по типу прихвата',31:'Расчет кислотной ванны',33:'Справка по кислотам',
 17:'Баланс массы реагента по концентрации',20:'Баланс массы реагента по избытку извести / цемента'
};
const groupFor=i=>visibleGroups.findIndex(([,m])=>m.includes(i));
const oldOWR= forms[27][3];
forms[27][1]+='|Плотность 1, г/см³ (необязательно)?|Плотность 2, г/см³ (необязательно)?';
forms[27][2].push(1.25,1.10);
forms[27][3]=v=>{
 const rows=oldOWR(v),[a,,,b,,,r,s]=v;
 check((r==null)===(s==null),'Введите обе плотности или оставьте обе пустыми');
 if(r!=null){check(r>0&&s>0,'Плотности должны быть положительными');rows.push(['Плотность смеси',D((a*r+b*s)/(a+b))])}
 return rows;
};
forms[27][4]='Объёмные показания реторты. Плотности вводятся только для дополнительного расчёта плотности смеси; для OWR они не требуются.';
forms[2][4]='Определяет объём добавляемой жидкости для достижения необходимой конечной плотности при известной плотности добавки.';
forms[17][4]=chemNote+' Введите массовый коэффициент соответствующей реакции; режим объединяет одинаковую формулу баланса для карбонатов, бикарбонатов и кальция.';
forms[17][2]=[500,100,80,50,2,100];
function legacyTarget(i,entry){
 if(i===1)return 23;
 if(i===12)return 27;
 if(i===18||i===19)return 17;
 if(i===7){
   const [o,w,,t]=(entry?.[0]||[]).map(x=>Number(String(x).replace(',','.')));
   return Number.isFinite(t)&&o+w>0&&t<100*o/(o+w)?26:25;
 }
 return i;
}
function legacyValues(i,entry){
 const v=entry[0];
 if(i===12){const [a,r,o,w,b,s,p,q]=v;return [[a,o,w,b,p,q,r,s]];}
 if(i===7){const t=Number(String(v[3]).replace(',','.'));return [[...v, String(v[3]).trim()&&Number.isFinite(t)&&t>=0&&t<=100?String(100-t):'']];}
 return [v.slice()];
}
function copyLegacy(d,i){
 const target=legacyTarget(i,d[i]);d[target]=legacyValues(i,d[i]);d.flags??={};
 d.flags[target]=d.flags[i]==='example'?'example':'legacy';return target;
}

let mode=$('#mode'),sectionMode=$('#sectionMode'),main=$('main'),data={},idx=0
function restoredData(raw){
const parsed=JSON.parse(raw||'{}');if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))return {};
const out={};for(let i=0;i<forms.length;i++){
const entry=parsed[i];if(!Array.isArray(entry)||!Array.isArray(entry[0])||(entry[0].length!==forms[i][2].length&&!(i===27&&entry[0].length===6))||!entry[0].every(v=>typeof v==='string'||typeof v==='number'))continue;
if(i===0&&(![1,2].every(j=>Array.isArray(entry[j])&&entry[j].length>0)||![1,2,3,4].every((j)=>entry[j]===undefined&&j>=3||Array.isArray(entry[j])&&entry[j].every(r=>Array.isArray(r)&&r.every(v=>typeof v==='string'||typeof v==='number')&&r.length<=(j===1?2:j===2?3:4)))))continue;
out[i]=i===27&&entry[0].length===6?[[...entry[0],'','']]:entry;
}
const flags={};
const modern=parsed.flags&&typeof parsed.flags==='object'&&!Array.isArray(parsed.flags);
for(let i=0;i<33;i++)if(out[i]){
 const flag=modern?parsed.flags[i]:'legacy';
 if(flag==='example'||flag==='legacy')flags[i]=flag;
}
if(modern||Object.keys(flags).length)out.flags=flags;
for(const i of [1,7,12,18,19])if(out[i]&&!out[legacyTarget(i,out[i])])copyLegacy(out,i);
if(Number.isInteger(+parsed.last)&&forms[+parsed.last])out.last=legacyTarget(+parsed.last,out[+parsed.last]);return out;
}
try{data=restoredData(localStorage.mudlab);idx=Number.isInteger(data.last)?data.last:0}catch{}
function populateModes(g,selected){
 mode.innerHTML='';for(const i of visibleGroups[g][1])mode.append(new Option(modeNames[i]||forms[i][0],i));
 idx=visibleGroups[g][1].includes(selected)?selected:visibleGroups[g][1][0];mode.value=idx;
 mode.hidden=visibleGroups[g][1].length===1;$('#modeLabel').hidden=mode.hidden;
}
for(let g=0;g<visibleGroups.length;g++)sectionMode.append(new Option(visibleGroups[g][0],g));
let group=groupFor(idx);if(group<0){group=groupFor(0);idx=0}
sectionMode.value=group;populateModes(group,idx);
const exampleFlag=()=>data.flags?.[idx];
const exampleLabel=()=>exampleFlag()==='example'?'Пример · не используйте для работы. Очистите поля для нового расчёта.':exampleFlag()==='legacy'?'Данные из прошлой версии · проверьте все поля перед использованием.':'';
function blankData(i){const v=forms[i][2].map(()=> '');return i===0?[v,[['','']],[['','','']],[],[]]:[v]}
function demoData(i){const v=[...forms[i][2]];return i===0?[v,[[200,1000]],[[100,80,900]],[],[]]:[v]}
function saveData(){data.flags??={};data.last=idx;try{localStorage.mudlab=JSON.stringify(data);return true}catch{return false}}
const escapeAttr=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fields=(names,values)=>'<div class="row">'+names.split('|').map((n,j)=>'<label>'+n.replace(/[?*]$/,'')+'<input inputmode="decimal" data-optional="'+n.endsWith('?')+'" data-zero="'+n.endsWith('*')+'" value="'+escapeAttr(values[j])+'"></label>').join('')+'</div>'
function draw(){
let [,names]=forms[idx], [v,h,p,act=[],res=[]]=data[idx]||blankData(idx)
main.innerHTML='<section><h3>Исходные данные</h3>'+names.split('|').filter(Boolean).map((n,j)=>fields(n,[v[j]])).join('')+'</section>'
if(idx===32)main.innerHTML='<section><h3>Признаки прихвата</h3>'+stuckQuestions.map(([q,opts],j)=>'<div class="row"><label>'+q+'<select data-zero="true" aria-label="'+q+'"><option value="">Не выбрано</option>'+opts.map((a,k)=>'<option value="'+k+'" '+(String(v[j])===String(k)?'selected':'')+'>'+a+'</option>').join('')+'</select></label></div>').join('')+'</section>';
if(idx>=33){main.firstElementChild.hidden=true;$('#demo').hidden=true;$('#clear').hidden=true}else{$('#demo').hidden=false;$('#clear').hidden=false}
if(!idx) [h,p,act,res].forEach((group,g)=>{
let titles=['Интервалы ствола','Колонна и КНБК','Активные ёмкости','Резервные ёмкости'],names=['Вн. Ø, мм|Длина, м','Нар. Ø, мм|Вн. Ø, мм|Длина, м','Высота, см*|До уровня, см*|м³/см*|Ручной объём, м³*','Высота, см*|До уровня, см*|м³/см*|Ручной объём, м³*'];
let section=document.createElement('section');section.innerHTML='<h3>'+titles[g]+'</h3><small>'+(g<2?'От устья вниз · длины по стволу':'Укажите либо ручной объём (остальные поля 0), либо высоту, зазор и калибровку (ручной объём 0).')+'</small>';
group.forEach((r,j)=>{section.insertAdjacentHTML('beforeend',fields(names[g],r));if(g>1||group.length>1){let b=document.createElement('button');b.textContent='×';b.ariaLabel='Удалить строку';b.onclick=()=>{calc();data[idx][g+1].splice(j,1);draw();calc()};section.lastChild.append(b)}});
let add=document.createElement('button');add.textContent=g<2?(g?'+ Элемент':'+ Интервал'):'+ Ёмкость';add.onclick=()=>{calc();data[idx][g+1].push(g<2?[]:[0,0,0,0]);draw();calc()};section.append(add);main.append(section)
});
$('#note').textContent=(exampleLabel()?exampleLabel()+' ':'')+(!idx?'Дополнительный активный объём суммируется с активными ёмкостями ниже. Резерв не входит в цикл. Модель вытеснения без потерь и смешения. Глубина долота равна сумме длин колонны. Объём ниже него исключён из обоих циклов. Мёртвый объём под долотом не промывается в модели; возможны обмен и смешение. Время от начала закачки на устье до выхода при идеальном вытеснении равно циклу по скважине. Замки вводите отдельно. Без наземных линий.':forms[idx][4]?forms[idx][4]:idx===8?'Ориентировочная оценка для 1 мл фильтрата и кислоты 0,02 н.; другие щелочные вещества и слабые кислоты могут искажать результат.':idx===7?'Объёмные проценты от всей пробы. Добавляется чистая фаза.':[5,6,9,10].includes(idx)?'Введите вертикальную глубину TVD от уровня жидкости (не MD). Давление — перепад статического столба, не абсолютное давление. Атм и кгс/см² различаются.':'Плотности в г/см³. Объёмы считаются аддитивными.')
const earlier=[1,7,12,18,19].filter(i=>data[i]&&legacyTarget(i,data[i])===idx);
 const restore=$('#legacyRestore');restore.innerHTML='';restore.hidden=!earlier.length;
 for(const i of earlier){const b=document.createElement('button');b.textContent='Восстановить прежние данные: '+forms[i][0];b.onclick=()=>{copyLegacy(data,i);draw();saveData()};restore.append(b)}
 calc(false)}
function calc(save=true){
let raw=[...main.children].map(s=>[...s.querySelectorAll('.row')].map(r=>[...r.querySelectorAll('input,select')].map(i=>i.value)))
raw[0]=raw[0].flat()
if(save){data[idx]=raw;if(!saveData())$('#note').textContent='Локальное сохранение недоступно. '+exampleLabel()}
try{
let inputs=[...main.querySelectorAll('input,select')],j=0;inputs.forEach(el=>el.removeAttribute('aria-invalid'))
const label=exampleLabel();
const banner=label?'<div class="example-label">'+label+'</div>':'';
if(inputs.length&&inputs.every(el=>!el.value.trim())){$('#chart').innerHTML='';$('#out').innerHTML=banner+'Введите исходные данные или загрузите пример.';return}
let parse=x=>{if(Array.isArray(x))return x.map(parse);let el=inputs[j++],n=Number(x.replace(',','.')),z=el.dataset.zero==='true';if(el.dataset.optional==='true'&&!x.trim())return null;let ok=/^(?:[0-9]+(?:[.,][0-9]*)?|[.,][0-9]+)$/.test(x.trim())&&Number.isFinite(n)&&(n>0||z&&n===0);if(!ok)el.setAttribute('aria-invalid','true');check(ok,'Проверьте поле: '+el.closest('label').firstChild.textContent.trim());return n}
let parsed=parse(raw);let [[title,value],...rows]=forms[idx][3](...parsed);check(![value,...rows.map(r=>r[1])].some(x=>/NaN|∞|Infinity/.test(String(x))),'Значения выходят за пределы расчёта');if([5,6,9,10].includes(idx)){let [h,v]=parsed[0],p=idx===5?h*v*.00980665:idx===6?v:idx===9?v*.101325:v*.0980665;$('#chart').innerHTML=hydroGraph(h,p)}else $('#chart').innerHTML=renderReference(idx)
$('#out').innerHTML=banner+([17,18,19,20,21,28,29,30,31,32,33,34].includes(idx)?'<div class="result-warning">'+(idx>=28&&idx<=31?'Архивная методика / приближение · не назначение реагента':idx===32?'Балльная оценка · не диагноз':idx===33||idx===34?'Справочная информация · не руководство к операции':'Теоретический баланс · не технологическая дозировка')+'</div>':'')+title+'<strong>'+value+'</strong>'+rows.map(([t,v])=>'<div class="line"><span>'+t+'</span><b>'+v+'</b></div>').join('')
}catch(e){$('#chart').innerHTML='';$('#out').textContent=(exampleLabel()?exampleLabel()+' ':'')+e.message}}
mode.onchange=()=>{idx=+mode.value;draw();saveData()}
sectionMode.onchange=()=>{populateModes(+sectionMode.value);draw();saveData()}
main.oninput=()=>calc()
main.onchange=e=>{if(e.target.tagName==='SELECT')calc()}
$('#demo').onclick=()=>{data[idx]=demoData(idx);(data.flags??={})[idx]='example';draw();saveData()}
$('#clear').onclick=()=>{data[idx]=blankData(idx);delete (data.flags??={})[idx];draw();saveData()}
draw()
async function offlineStatus(){
try{if(!('caches' in window)||!(await caches.has('mudlab-11'))){$('#state').textContent='Офлайн-кэш ещё не готов';return}
const cache=await caches.open('mudlab-11');const ready=(await Promise.all(['./index.html','./app.js?v=11','./app.webmanifest','./192.png','./512.png'].map(x=>cache.match(x)))).every(Boolean);
$('#state').textContent=ready?'● Офлайн готов':'Офлайн-кэш неполный';
}catch{$('#state').textContent='Кэш недоступен'}
}
if('serviceWorker'in navigator){
let wasControlled=!!navigator.serviceWorker.controller;
navigator.serviceWorker.addEventListener('controllerchange',()=>{if(wasControlled)location.reload();else offlineStatus();wasControlled=true});
navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(offlineStatus).catch(()=>$('#state').textContent='Кэш недоступен');
setTimeout(()=>{if($('#state').textContent==='Проверка офлайна')offlineStatus()},4000);
window.addEventListener('online',offlineStatus);window.addEventListener('focus',offlineStatus);
}else $('#state').textContent='Только онлайн';
