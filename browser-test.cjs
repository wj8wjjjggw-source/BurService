const {chromium}=require('playwright');const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox']});try{
const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const page=await context.newPage();let errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:8765/');await page.getByText('● Офлайн готов',{exact:true}).waitFor({timeout:10000});
assert.equal(await page.locator('#sectionMode option').count(),10);
const expectedGroups=[[2,23],[3],[0],[11,22],[25,26,4,27],[35,8,28,29,30],[36],[5,6,9,10],[32,34,31,33],[13,14,15,16,24,17,20,21]];
const visible=expectedGroups.flat();
async function mode(i){let g=expectedGroups.findIndex(x=>x.includes(i));await page.selectOption('#sectionMode',String(g));if(expectedGroups[g].length>1)await page.selectOption('#mode',String(i));}
await mode(0);
assert.ok(await page.locator('main input').evaluateAll(x=>x.every(i=>i.value==='')));
assert.match(await page.locator('#out').innerText(),/Введите исходные данные/);
await page.locator('#demo').click();
await page.getByRole('button',{name:'+ Ёмкость',exact:true}).first().click();let row=page.locator('main section').nth(3).locator('.row');await row.locator('input').nth(3).fill('12');assert.match(await page.locator('#out').innerText(),/Активные ёмкости\s+12 м³/);await row.getByRole('button',{name:'Удалить строку'}).click();assert.equal(await page.locator('main section').nth(3).locator('.row').count(),0);
for(let i of visible){await mode(i);if(i<33)await page.locator('#demo').click();assert.ok(await page.locator('#out strong').count(),'mode '+i);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true,'overflow '+i);}
await mode(5);assert.equal(await page.locator('#hydrograph svg').count(),1);
await mode(32);await page.locator('main select').first().selectOption('0');assert.ok(await page.locator('#out strong').count());await mode(33);assert.equal(await page.locator('#chart tbody tr').count(),63);await mode(22);await page.locator('main input').first().fill('29');
assert.match(await page.locator('#out').innerText(),/Пример · не используйте для работы/);
await context.setOffline(true);await page.reload();assert.equal(await page.locator('#mode').inputValue(),'22');assert.equal(await page.locator('main input').first().inputValue(),'29');assert.ok(await page.locator('#out strong').count());
assert.match(await page.locator('#out').innerText(),/Пример · не используйте для работы/);
await mode(10);await page.locator('#clear').click();
assert.ok(await page.locator('main input').evaluateAll(x=>x.every(i=>i.value==='')));
await page.locator('main input').nth(0).fill('2000');await page.locator('main input').nth(1).fill('180');
assert.match(await page.locator('#out').innerText(),/0,9 г\/см³/);
assert.equal(await page.locator('.example-label').count(),0);
await page.reload();assert.match(await page.locator('#out').innerText(),/0,9 г\/см³/);
assert.equal(await page.locator('.example-label').count(),0);
assert.deepEqual(errors,[]);console.log('BROWSER PASS: 32 unique modes, tank add/remove, chart, persistence, offline, mobile viewport')
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)})
