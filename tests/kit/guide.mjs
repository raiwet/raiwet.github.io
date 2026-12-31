// Tests every guide with lessons shares, for the ones built with learn-parts.js. A guide's own test file calls
//   const made = await load(['lessons', …], 'Lessons, Practice, …')   its scripts, run without a page
//   guideTests({ name, made, tools, examples })                         and then its own checks
// In the guides repo, both are also told the guide's folder: load(names, wanted, DOCS) and guideTests({ docs: DOCS, … })
// tools is the ids of its tools, in order. examples is the ones with "Fill in an example".
import fs from 'node:fs/promises';
import vm from 'node:vm';
import { DOCS, test, expect, toolTests } from './common.mjs';

const RELEASE = '2026-12-23', BROKEN = /NaN|undefined|Infinity|\[object/;
const dice = seed => () => (seed = seed * 48271 % 2147483647) / 2147483647;

export async function load(names, wanted, docs = DOCS) {
	const files = [`.site/docs/projects/assets/js/${RELEASE}/learn-parts.js`, ...names.map(name => `${docs}/assets/js/${name}.js`)];
	return vm.runInNewContext(`${(await Promise.all(files.map(file => fs.readFile(file, 'utf8')))).join('\n')}; ({ Draw, Problems, ${wanted} })`);
}

export const tab = (page, name) => page.click(`label:has([name="view"][value="${name}"])`);
export const tool = async (page, name) => { await tab(page, 'tools'); await page.selectOption('#tool-names', name); };
export const type = async (page, values) => { for (const [id, value] of Object.entries(values)) await page.fill(`#box-${id}`, String(value)); };
export const pick = (page, id, value) => page.click(`label:has([name="pick-${id}"][value="${value}"])`);

export function guideTests({ name, docs = DOCS, made: { Practice, Lessons, Explorers, Figures }, tools, examples }) {
	toolTests({ name, docs });
	const drawn = figure => { const [kind] = Object.keys(figure); if (!Figures[kind]) throw new Error(`no drawing called ${kind}`); return Figures[kind](figure[kind]); };

	test('every problem has one right answer, different wrong ones, and a reason for each', () => {
		const random = dice(5), wrong = new Set();  // one check at the end: thousands of small ones are slow
		for (const kind of Practice.KINDS) {
			const check = (good, what) => { if (!good) wrong.add(`${kind.id}: ${what}`); };
			check(Lessons.find(kind.lesson)?.practice?.includes(kind.id), 'its lesson doesn’t offer it');
			for (let i = 0; i < 300; i++) {
				const { ask, choices, worked, figure, after } = kind.make(random);
				check(choices.filter(({ right }) => right).length === 1, `one right answer. ${ask}`);
				check(choices.length > 2, `too few answers. ${ask}`);
				check(new Set(choices.map(({ text }) => text)).size === choices.length, `the same answer twice. ${ask}`);
				check(choices.every(({ right, why }) => right || why.length > 8), `a wrong answer with no reason. ${ask}`);
				check([figure, after].filter(Boolean).every(drawing => !BROKEN.test(drawn(drawing))), `a broken drawing. ${ask}`);
				check(!/NaN|undefined|null|Infinity|<\w/.test(ask + worked + JSON.stringify(choices)), `broken words. ${ask}`);
			}
		}
		expect([...wrong].slice(0, 20)).toEqual([]);
	});

	test('every lesson is complete, and what you play with never breaks', () => {
		expect(new Set(Lessons.LIST.map(({ id }) => id)).size).toBe(Lessons.LIST.length);
		for (const { id, parts, check, practice = [], tool } of Lessons.LIST) {
			expect(check.choices.filter(([, right]) => right).length, id).toBe(1);
			expect(check.choices.every(([, , why]) => why), id).toBe(true);
			for (const kind of practice) expect(Practice.KINDS.some(({ id }) => id === kind), `${id}: ${kind}`).toBe(true);
			if (tool) expect(tools, id).toContain(tool);
			for (const { explore, start } of parts.filter(part => part.explore)) {
				expect(Explorers[explore], `${id}: ${explore}`).toBeTruthy();
				const { controls, show } = Explorers[explore];
				for (const key of Object.keys(start)) expect(controls.some(({ id }) => id === key), `${explore}: ${key}`).toBe(true);
				const ends = controls.map(({ options, from, to, step }) => options ? options.map(([value]) => value) : [0, 1, 2, 3, 4].map(part => Number((from + Math.round((to - from) / step * part / 4) * step).toFixed(6))));
				for (const values of ends.reduce((all, list, i) => all.flatMap(values => list.map(value => ({ ...values, [controls[i].id]: value }))), [start])) {
					const { figures, words } = show(values), where = `${id} ${JSON.stringify(values)}`;
					expect(words, where).not.toMatch(BROKEN);
					for (const drawing of figures) expect(drawn(drawing), where).not.toMatch(BROKEN);
				}
			}
		}
	});

	test('a lesson’s right answer is written first, and the page moves it', async ({ page }) => {
		for (const { id, check } of Lessons.LIST) expect(check.choices[0][1], id).toBe(true);
		const seen = new Set(), some = Lessons.LIST.slice(0, 15); await page.goto('./'); await page.locator('.lesson-row').first().click();
		for (const { id, title, check } of some) {
			await expect(page.locator('.lesson-title')).toHaveText(title);
			const shown = await page.locator('#lesson .answer-choice').allTextContents(); expect([...shown].sort(), id).toEqual(check.choices.map(([text]) => text).sort()); seen.add(shown.indexOf(check.choices[0][0]));
			if (id !== Lessons.LIST.at(-1).id) await page.click('#lesson-next');
		}
		expect(seen.size).toBeGreaterThan(1);
	});

	test('Previous and Next go through the lessons', async ({ page }) => {
		const [first, second] = Lessons.LIST, title = page.locator('.lesson-title');
		await page.goto('./'); await page.locator('.lesson-row').first().click();
		await expect(page.locator('#lesson-previous')).toHaveCount(0);
		await page.click('#lesson-next'); await expect(title).toHaveText(second.title);
		await expect(page.locator('#lesson-previous')).toHaveText(`Previous: ${first.title}`);
		await page.click('#lesson-previous'); await expect(title).toHaveText(first.title);
		await page.click('text=All lessons'); await page.locator('.lesson-row').last().click();
		await expect(page.locator('#lesson-previous')).toHaveText(`Previous: ${Lessons.LIST.at(-2).title}`); await expect(page.locator('#lesson-next')).toHaveCount(0);
	});

	test('each tab, and the list of lessons, is where you left it', async ({ page }) => {
		const at = () => page.evaluate(() => Math.round(scrollY)), down = y => page.evaluate(y => scrollTo(0, y), y), near = async y => expect.poll(async () => Math.abs(await at() - y)).toBeLessThan(3);
		const tap = async name => { const { x, y, width, height } = await page.locator(`label:has([name="view"][value="${name}"])`).boundingBox(); await page.mouse.click(x + width / 2, y + height / 2); };  // page.click would scroll first, since the tabs are pinned
		await page.setViewportSize({ width: 375, height: 500 }); await page.goto('./');
		const middle = Lessons.LIST[Math.floor(Lessons.LIST.length / 2)], row = page.locator(`#lesson-row-${middle.id}`);
		await row.evaluate(one => one.scrollIntoView({ block: 'center' })); const list = await at(); expect(list).toBeGreaterThan(100);
		await tap('tools'); await near(0); await down(60); const tools = await at();
		await tap('learn'); await near(list);
		await row.click(); await near(0); await down(90);
		await tap('tools'); await near(tools); await tap('learn'); await near(90); await expect(page.locator('.lesson-title')).toHaveText(middle.title);
		await page.reload(); await near(90); await tap('tools'); await near(tools); await tap('learn'); await near(90);
		await page.click('text=All lessons'); await near(list);
		// After Next has gone past what was in sight, the list shows the lesson you were on
		await row.click(); const last = Lessons.LIST.at(-1); for (let at = Lessons.LIST.indexOf(middle); at < Lessons.LIST.length - 1; at++) await page.click('#lesson-next');
		await page.click('text=All lessons'); await expect(page.locator(`#lesson-row-${last.id}`)).toBeInViewport({ ratio: 1 });
	});

	test('in a glossary, each term sits with its own meaning, apart from the next', async ({ page }) => {
		await page.goto('./'); await tab(page, 'tools');
		const id = await page.locator('#tool-names option', { hasText: /^Glossary$/ }).evaluateAll(all => all[0]?.value);
		test.skip(!id, 'no glossary');
		await page.selectOption('#tool-names', id);
		const gaps = await page.locator('#tool-answer').evaluate(answer => [...answer.querySelectorAll('h3')].slice(0, 6).map((name, i, all) => { const words = name.nextElementSibling?.getBoundingClientRect(), next = all[i + 1], last = next && [...answer.querySelectorAll('p')].filter(one => one.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING).at(-1); return next && words ? { own: words.top - name.getBoundingClientRect().bottom, next: next.getBoundingClientRect().top - last.getBoundingClientRect().bottom } : null; }).filter(Boolean));
		expect(gaps.length).toBeGreaterThan(1);
		for (const { own, next } of gaps) expect(next, JSON.stringify(gaps)).toBeGreaterThan(own * 2);
	});

	test('a lesson is remembered, and practice keeps score', async ({ page }) => {
		await page.goto('./');
		const first = Lessons.LIST[0], right = first.check.choices.find(([, right]) => right)[0], kind = Practice.KINDS[0];
		await page.locator('.lesson-row').first().click();
		await page.locator('#lesson .answer-choice').getByText(right, { exact: true }).click();
		await expect(page.locator('#lesson .answer')).toContainText('Yes.');
		await page.reload();
		await expect(page.locator('.lesson-title')).toHaveText(first.title);
		await page.click('text=All lessons');
		await expect(page.locator('.lesson-done')).toHaveCount(1);
		await tab(page, 'practice');
		await page.selectOption('#practice-kind', kind.id);
		await page.locator('#problem .answer-choice').first().click();
		await expect(page.locator('#practice-kind option:checked')).toHaveText(/\([01] of 1\)/);
		await page.click('text=Read the lesson');
		await expect(page.locator('.lesson-title')).toHaveText(Lessons.find(kind.lesson).title);
	});

	test('the tools are all there, and every example works', async ({ page }) => {
		await page.goto('./');
		await tab(page, 'tools');
		expect(await page.locator('#tool-names option').evaluateAll(all => all.map(({ value }) => value))).toEqual(tools);
		for (const name of examples) { await tool(page, name); await page.click('#tool-fields .example'); await expect(page.locator('#tool-answer .result').first(), name).toBeVisible(); expect(await page.locator('#tool-answer').innerHTML(), name).not.toMatch(BROKEN); }
	});

	test('on a phone, nothing is wider than the screen', async ({ page }) => {
		await page.setViewportSize({ width: 360, height: 740 });
		await page.goto('./');
		const wide = () => page.evaluate(() => document.documentElement.scrollWidth);
		for (let i = 0; i < Lessons.LIST.length; i++) {
			await page.locator('.lesson-row').nth(i).click();
			expect(await wide(), Lessons.LIST[i].title).toBeLessThanOrEqual(360);
			await page.click('text=All lessons');
		}
		await tab(page, 'practice');
		for (const { id } of Practice.KINDS) { await page.selectOption('#practice-kind', id); await page.locator('#problem .answer-choice').first().click(); expect(await wide(), id).toBeLessThanOrEqual(360); }
		for (const name of tools) { await tool(page, name); if (examples.includes(name)) await page.click('#tool-fields .example'); expect(await wide(), name).toBeLessThanOrEqual(360); }
	});
}
