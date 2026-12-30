import { expect, test, type Page } from '@playwright/test';
import type { State } from '../src/sim';
const state = (p: Page) => p.evaluate(() => structuredClone((window as unknown as { spiel: () => State }).spiel()));
const patch = (p: Page, code: string) => p.evaluate(c => { new Function('s', c)((window as unknown as { spiel: () => State }).spiel()); }, code);
let errors: string[];
test.beforeEach(async ({ page }) => { errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); });
test.afterEach(() => { expect(errors).toEqual([]); });
const open = async (page: Page) => { await page.goto('/?test&seed=5'); await expect(page.locator('#karte')).toBeVisible(); };

test('Brief lesen, laufen, roden und säen', async ({ page }, info) => {
  await open(page); await page.screenshot({ path: info.outputPath('brief.png') });
  await page.keyboard.press('Enter'); await expect(page.locator('#schleier')).toBeHidden();
  const x = (await state(page)).player.x;
  await page.keyboard.down('ArrowLeft'); await expect.poll(async () => (await state(page)).player.x).toBeLessThan(x - 0.5); await page.keyboard.up('ArrowLeft');
  await patch(page, 'Object.assign(s.player,{x:14.5,y:9.3,fx:0,fy:-1})');
  await page.keyboard.down('KeyE'); await expect.poll(async () => (await state(page)).cells.filter(c => c.ground === 'beet').length, { timeout: 10000 }).toBe(7); await page.keyboard.up('KeyE');
  await page.keyboard.press('3'); await page.keyboard.down('Space'); await expect.poll(async () => (await state(page)).cells.filter(c => c.plant).length).toBe(1); await page.keyboard.up('Space');
  await page.screenshot({ path: info.outputPath('garten.png') });
});
test('gehaltene Leertaste klickt keinen Brief weg', async ({ page }) => {
  await open(page); await page.keyboard.press('Enter');
  await page.keyboard.down('Space'); await patch(page, 's.minute=1199.9'); await expect(page.locator('#karte h2')).toHaveText('Feierabend');
  for (let i = 0; i < 5; i++) await page.keyboard.down('Space');
  await page.keyboard.up('Space'); await page.waitForTimeout(200); await expect(page.locator('#karte h2')).toHaveText('Feierabend');
});
test('Spielstand übersteht das Neuladen, ein beschädigter nicht', async ({ page }) => {
  await open(page); await page.keyboard.press('Enter'); await patch(page, 's.money=77;s.minute=1199.9');
  await expect(page.locator('#karte h2')).toHaveText('Feierabend'); await page.reload(); await expect(page.locator('#karte')).toBeVisible();
  expect(await state(page)).toMatchObject({ day: 2, money: 77 });
  await page.evaluate(() => localStorage.setItem('p17-spielstand', '{kaputt')); await page.reload();
  await expect(page.locator('#karte')).toBeVisible(); expect((await state(page)).day).toBe(1);
});
test('Fensterwechsel hält Uhr und Figur an', async ({ page }) => {
  await open(page); await page.keyboard.press('Enter'); await page.keyboard.down('ArrowLeft');
  await page.evaluate(() => dispatchEvent(new Event('blur'))); await expect(page.locator('#karte h2')).toHaveText('Pause');
  const a = await state(page); await page.waitForTimeout(400); expect((await state(page)).minute).toBe(a.minute);
  await page.keyboard.up('ArrowLeft'); await page.keyboard.press('Escape'); await expect(page.locator('#schleier')).toBeHidden();
});
test('Horst sieht den Lärm und mahnt ab, danach Schlussbild', async ({ page }, info) => {
  await open(page); await page.keyboard.press('Enter');
  await patch(page, "s.day=3;s.minute=800;s.tool='schere';s.motor=true;s.hedge=s.hedge.map((h,i)=>i===6?0:i>6?118:131);s.hedge[8]=125;Object.assign(s.horst,{x:12.5,y:13.6});Object.assign(s.player,{x:14.5,y:11.5,fx:0,fy:1});window.k=setInterval(()=>{s.hedge[8]=125},20)");
  await page.keyboard.down('KeyE'); await expect.poll(async () => (await state(page)).suspicion).toBeGreaterThan(0.5); await page.screenshot({ path: info.outputPath('horst.png') });
  await expect(page.locator('#karte h2')).toHaveText('Aktenvermerk', { timeout: 15000 }); await page.keyboard.up('KeyE'); await page.screenshot({ path: info.outputPath('abmahnung.png') });
  await page.keyboard.press('Enter'); await patch(page, 's.day=32;s.inspections=2;s.minute=1199.9');
  await expect(page.locator('#karte h2')).toHaveText('Kündigung'); await page.screenshot({ path: info.outputPath('ende.png') });
});
test('Bauen mit Taste und Maus bei laufender Uhr', async ({ page }, info) => {
  await open(page); await page.keyboard.press('Enter'); await patch(page, 'Object.assign(s.player,{x:15.5,y:9.2,fx:0,fy:-1})'); await page.keyboard.press('b'); const before = await state(page);
  const box = (await page.locator('#spiel canvas').boundingBox())!, at = (x: number, y: number) => [box.x + ((x + 0.5) / 26) * box.width, box.y + ((y + 0.5) / 16) * box.height] as const;
  const bar = (await page.locator('#werkzeuge').boundingBox())!; expect(box.y + box.height).toBeLessThanOrEqual(bar.y + 1); // Spielfläche verdeckt die Leiste nicht
  await expect(page.locator('#untermenue')).toBeVisible(); await page.screenshot({ path: info.outputPath('menue-bauen.png') }); await page.keyboard.press('2'); await expect(page.locator('#untermenue')).toBeHidden(); await page.keyboard.down('e'); await expect.poll(async () => (await state(page)).cells[7 * 14 + 9].ground).toBe('weg'); await page.keyboard.up('e');
  await page.mouse.move(...at(7, 8)); await page.mouse.down(); await page.mouse.move(...at(11, 8), { steps: 2 }); await page.mouse.up();
  await expect.poll(async () => (await state(page)).cells.filter(c => c.plan === 'weg').length).toBe(5);
  expect((await state(page)).minute).toBeGreaterThan(before.minute); await page.screenshot({ path: info.outputPath('bauen.png') });
  await page.keyboard.press('b'); await page.locator('#untermenue').getByRole('button', { name: '2 × 2' }).click(); await page.mouse.click(...at(14, 5)); await expect(page.locator('#karte h2')).toHaveText('Formular 12b'); await page.keyboard.press('1');
  expect((await state(page)).permit).toBe(4);
});
test('Lagerfeuer am Abend', async ({ page }, info) => {
  await open(page); await page.keyboard.press('Enter');
  await patch(page, "s.day=14;s.weather.fill('mild');s.minute=1190;s.tool='korb';s.cells[6*14+9].ground='feuer';const F=['ringelblume','lavendel','sonnenblume','kresse','stiefmuetterchen'];for(let i=0;i<5;i++){const c=s.cells[5*14+i+3];c.ground='beet';c.plant=F[i];c.age=20}Object.assign(s.player,{x:15.5,y:8.3,fx:0,fy:-1})");
  await page.keyboard.press('f', { delay: 80 }); await expect(page.locator('#karte h2')).toHaveText('Ein Feuer?'); await page.keyboard.press('1'); await expect(page.locator('#karte h2')).toHaveText('Es knistert'); await page.keyboard.press('Enter');
  await patch(page, "Object.assign(s.horst,{x:14,y:8});s.guests[0].x=16.7;s.guests[0].y=8;s.guests[1].x=15.6;s.guests[1].y=6.7;s.minute=1250"); await page.waitForTimeout(300);
  expect((await state(page)).day).toBe(14); await page.screenshot({ path: info.outputPath('feuer.png') });
});
test('Gartenkalender wählt Saatgut', async ({ page }, info) => {
  await open(page); await page.keyboard.press('Enter'); await page.keyboard.press('k'); await expect(page.locator('#karte h2')).toHaveText('Gartenkalender');
  await page.screenshot({ path: info.outputPath('kalender.png') }); await page.getByRole('button', { name: 'Möhren' }).click();
  await expect(page.locator('#schleier')).toBeHidden(); expect(await state(page)).toMatchObject({ seedKind: 'moehre', tool: 'saat' });
});
test('Sommergarten zeichnen', async ({ page }, info) => {
  await open(page); await page.keyboard.press('Enter');
  await patch(page, "const P=['radieschen','salat','spinat','moehre','zwiebel','erbse','kartoffel','tomate','gurke','zucchini','bohne','kuerbis'];s.day=18;s.minute=700;s.houses.push({x:15,y:4,size:3,built:true});s.hedge=s.hedge.map(h=>h?118:0);s.owned=['schlauch','akku'];s.akku=true;s.cells[14+5].ground='feuer';s.cells[14+4].ground='grill';s.cells.forEach((c,i)=>{const x=i%14,y=Math.floor(i/14)-3;if(y<2&&x<6||y<0&&x<7)return;if(y===3||y===6||x===6)c.ground='weg';else if(x===13)c.ground='blumen';else if(x===0)c.ground=y===4?'kompost':y===5?'tonne':'gras';else{c.ground='beet';c.plant=P[(x+(y>3?5:0))%12];c.age=y%3===0?3:30;c.wet=x>8}})");
  await page.waitForTimeout(300); await page.screenshot({ path: info.outputPath('sommer.png') });
});
test('Untermenüs: Werkzeuge, Saatgut mit Reitern, Motorschere ab Tag 3, Schließen', async ({ page }, info) => {
  await open(page); await page.keyboard.press('Enter'); const sub = page.locator('#untermenue');
  await page.keyboard.press('3'); await expect(sub).toBeHidden(); await page.keyboard.press('3'); await expect(sub).toBeVisible(); await page.screenshot({ path: info.outputPath('menue-saat.png') });
  await page.keyboard.press('4'); await expect(sub).toBeHidden(); expect(await state(page)).toMatchObject({ tool: 'saat', seedKind: 'moehre' });
  await page.keyboard.press('q'); await page.keyboard.press('q'); await sub.getByRole('button', { name: 'Stiefmütterchen' }).click(); expect((await state(page)).seedKind).toBe('stiefmuetterchen');
  await page.keyboard.press('2'); await page.keyboard.press('2'); await expect(sub).toBeHidden(); expect((await state(page)).tool).toBe('korb');
  await page.keyboard.press('1'); await expect(sub).toBeHidden(); await page.keyboard.press('1'); await expect(sub.getByRole('button', { name: 'Heckenschere' })).toBeVisible(); await expect(sub.getByRole('button', { name: 'Motorschere' })).toHaveCount(0); await page.keyboard.press('2'); expect((await state(page)).tool).toBe('kanne');
  await patch(page, 's.day=3'); await page.locator('#werkzeuge').getByRole('button', { name: 'Gießen' }).first().click(); await page.screenshot({ path: info.outputPath('menue-werkzeug.png') }); await page.keyboard.press('4'); expect(await state(page)).toMatchObject({ tool: 'schere', motor: true });
  await page.keyboard.press('b'); await page.keyboard.press('Escape'); await expect(sub).toBeHidden(); await expect(page.locator('#schleier')).toBeHidden();
  const x = (await state(page)).player.x; await page.keyboard.press('b'); await page.keyboard.down('ArrowRight'); await expect.poll(async () => (await state(page)).player.x).toBeGreaterThan(x + 0.3); await page.keyboard.up('ArrowRight'); await expect(sub).toBeVisible();
});
test('Werkbank im Hof', async ({ page }, info) => {
  await open(page); await page.keyboard.press('Enter'); await patch(page, "s.money=70;s.tool='korb';Object.assign(s.player,{x:8.5,y:5.3,fx:0,fy:-1})");
  await page.keyboard.press('f', { delay: 80 }); await expect(page.locator('#karte h2')).toHaveText('Werkzeug bestellen'); await page.screenshot({ path: info.outputPath('werkbank.png') });
  await expect(page.locator('.stufe')).toHaveCount(16); await page.locator('.stufe', { hasText: 'Gartenschlauch' }).click({ force: true }); expect((await state(page)).owned).toEqual([]);
  await page.keyboard.press('2'); await expect(page.locator('.stufe.hat')).toHaveText(/Große Kanne/); await page.locator('.stufe', { hasText: 'Gute Hacke' }).click(); await expect(page.locator('.stufe.hat')).toHaveCount(2);
  expect(await state(page)).toMatchObject({ owned: ['kanne', 'hacke'], money: 15 }); await page.keyboard.press('Escape'); await expect(page.locator('#schleier')).toBeHidden();
});
test('Favoriten: vorbelegt, belegen, benutzen, leeren, nach dem Neuladen noch da', async ({ page }, info) => {
  await open(page); await page.keyboard.press('Enter'); const bar = page.locator('#werkzeuge'), hint = page.locator('#hinweis');
  await page.keyboard.press('6'); expect((await state(page)).tool).toBe('kanne'); await page.keyboard.press('5'); expect((await state(page)).tool).toBe('hacke');
  await page.keyboard.press('3'); await page.keyboard.press('q'); await page.keyboard.press('4'); await page.keyboard.press('Shift+Digit7'); await expect(hint).toHaveText('Auf Taste 7 gelegt: Möhren');
  await page.keyboard.press('b'); await page.keyboard.press('2'); await bar.getByRole('button', { name: 'Favorit 8 belegen' }).click(); await expect(hint).toHaveText('Auf Taste 8 gelegt: Plattenweg');
  await page.keyboard.press('5'); await page.keyboard.press('7'); expect(await state(page)).toMatchObject({ tool: 'saat', seedKind: 'moehre' }); await page.keyboard.press('8'); expect(await state(page)).toMatchObject({ tool: 'bauen', build: 'weg' });
  await page.keyboard.press('9'); await expect(hint).toContainText('noch frei'); expect((await state(page)).tool).toBe('bauen'); await page.screenshot({ path: info.outputPath('favoriten.png') });
  await page.keyboard.press('Shift+Digit8'); await expect(bar.getByRole('button', { name: 'Favorit 8 belegen' })).toBeVisible();
  await page.reload(); await expect(page.locator('#karte')).toBeVisible(); await expect(bar.locator('.favorit').nth(2)).toContainText('Möhren'); await expect(bar.locator('.favorit').nth(3)).toContainText('+');
});
