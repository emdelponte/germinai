// Checks GerminAI2 on its own drawn example field: 24 spores, 14 with a long germ
// tube, 3 with a stub, 7 with none. Runs from file:// with the network blocked.
const { chromium } = require('playwright');
const path = require('path');

const PAGE = 'file://' + path.join(__dirname, '..', 'index.html');
let failed = 0;
const check = (name, ok, got) => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${got === undefined ? '' : `  (${got})`}`); if (!ok) failed++; };

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route(/^https?:/, (r) => r.abort());
  await page.goto(PAGE);
  await page.waitForTimeout(300);

  check('the panel is hidden before an image is loaded', await page.locator('.panel').isHidden());

  await page.click('#demo');
  await page.waitForTimeout(1200);

  const s = await page.evaluate(() => {
    const S = window.germinai;
    return { n: S.objs.length, clusters: S.objs.filter((o) => o.cluster).length, edge: S.objs.filter((o) => o.edge).length,
      long: S.objs.filter((o) => o.tubeLen * S.umpp >= 15).length, none: S.objs.filter((o) => o.tubeLen * S.umpp < 1).length };
  });
  check('finds the 24 spores', s.n === 24, s.n);
  check('none of them is taken for a clump or cut by the frame', s.clusters === 0 && s.edge === 0);
  check('finds the 14 long germ tubes', s.long === 14, s.long);
  check('finds no tube on the 7 ungerminated spores', s.none === 7, s.none);
  check('reports 58.3% germination', (await page.locator('#rPct').textContent()) === '58.3%');
  check('reports the counts', (await page.locator('#rCount').textContent()) === '14 germinated of 24 spores');

  // the rule
  await page.selectOption('#rule', 'um'); await page.fill('#ruleUm', '3'); await page.waitForTimeout(300);
  check('a 3 µm rule also counts the three stubs', (await page.locator('#rCount').textContent()) === '17 germinated of 24 spores',
    await page.locator('#rCount').textContent());
  await page.selectOption('#rule', 'body'); await page.waitForTimeout(200);

  // correcting one spore by tapping it
  const W = await page.evaluate(() => window.germinai.W), H = await page.evaluate(() => window.germinai.H);
  const o = await page.evaluate(() => { const g = window.germinai.objs.find((q) => q.tubeLen > 60); return { cx: (g.x0 + g.x1) / 2, cy: (g.y0 + g.y1) / 2, id: g.id }; });
  const tapIt = async () => {
    const b = await page.locator('#base').boundingBox();
    await page.mouse.click(b.x + b.width * o.cx / W, b.y + b.height * o.cy / H);
    await page.waitForTimeout(400);
    return page.evaluate((id) => window.germinai.objs.find((q) => q.id === id).state, o.id);
  };
  const states = [await tapIt(), await tapIt(), await tapIt(), await tapIt()];
  check('tapping cycles germinated, not germinated, left out, automatic', states.join(' ') === 'germ no out auto', states.join(' '));

  // calibration: two points 400 px apart, 200 µm
  await page.click('#calib'); await page.waitForTimeout(200);
  const atImg = async (x, y) => { const b = await page.locator('#base').boundingBox(); await page.mouse.click(b.x + b.width * x / W, b.y + b.height * y / H); await page.waitForTimeout(350); };
  await atImg(200, 400); await atImg(600, 400);
  await page.fill('#calUm', '200'); await page.click('#calApply'); await page.waitForTimeout(400);
  check('the micrometer calibration gives 0.5 µm per pixel', await page.evaluate(() => window.germinai.umpp) === 0.5);
  await page.fill('#umpp', '0.25'); await page.waitForTimeout(400);

  // saving a field and its CSV
  await page.evaluate(() => { document.getElementById('more').open = true; document.getElementById('saved').open = true; });
  for (const [id, v] of [['fLab', 'UFV-LEP'], ['fRater', 'EMD'], ['fPath', 'Fusarium graminearum'], ['fIso', 'FG-12'], ['fTrt', 'control'], ['fRep', '1'], ['fHours', '8']]) await page.fill('#' + id, v);
  await page.click('#save'); await page.waitForTimeout(400);
  check('the save button shows the seconds taken', /^Saved · [\d.]+ s$/.test((await page.locator('#save').textContent()).trim()),
    (await page.locator('#save').textContent()).trim());
  const csv = String(await page.evaluate(() => {
    const blobs = []; const orig = URL.createObjectURL; URL.createObjectURL = (b) => { blobs.push(b); return 'blob:x'; };
    document.getElementById('csv').click(); URL.createObjectURL = orig;
    return blobs.length ? blobs[0].text() : '';
  }));
  const lines = csv.trim().split('\n');
  check('the CSV carries the laboratory, rater and pathogen', lines[1].startsWith('"UFV-LEP","EMD","Fusarium graminearum"'));
  check('the CSV has one row per spore', lines.filter((l) => /^"example-field"/.test(l)).length === 24,
    lines.filter((l) => /^"example-field"/.test(l)).length);

  // the about page
  await page.click('#aboutLink'); await page.waitForTimeout(300);
  check('the about page opens at the top', await page.locator('#about').isVisible() && await page.evaluate(() => document.querySelector('#about .in').scrollTop) === 0);
  await page.click('#aboutClose'); await page.waitForTimeout(200);
  check('the about page closes', await page.locator('#about').isHidden());

  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
  console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
  process.exit(failed ? 1 : 0);
})();
