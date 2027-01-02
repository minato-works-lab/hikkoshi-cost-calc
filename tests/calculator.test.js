'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const C = require('../assets/js/constants.js');
const Calc = require('../assets/js/calculator.js');

describe('normalizeAmountInput', () => {
  it('normalizes full-width digits, commas, spaces, and yen suffix', () => {
    assert.deepEqual(Calc.normalizeAmountInput('２２０，０００円'), {
      ok: true,
      value: 220000,
      empty: false,
    });
    assert.deepEqual(Calc.normalizeAmountInput('  70,000 '), {
      ok: true,
      value: 70000,
      empty: false,
    });
  });

  it('interprets man unit and small numbers (<1000) when allowManUnit is enabled', () => {
    assert.equal(Calc.normalizeAmountInput('22万', { allowManUnit: true }).value, 220000);
    assert.equal(Calc.normalizeAmountInput('7.5万', { allowManUnit: true }).value, 75000);
    assert.equal(Calc.normalizeAmountInput('25', { allowManUnit: true }).value, 250000);
    assert.equal(Calc.normalizeAmountInput('250000', { allowManUnit: true }).value, 250000);
  });

  it('rejects negative, scientific notation, invalid strings, overly long inputs, and out-of-range values', () => {
    assert.equal(Calc.normalizeAmountInput('-1000').ok, false);
    assert.equal(Calc.normalizeAmountInput('1e5').ok, false);
    assert.equal(Calc.normalizeAmountInput('abc').ok, false);
    assert.equal(Calc.normalizeAmountInput('0'.repeat(33) + '1').ok, false);
    assert.equal(Calc.normalizeAmountInput('999999999', { max: 2000000 }).ok, false);
  });

  it('supports allowEmpty for optional savings field', () => {
    assert.deepEqual(Calc.normalizeAmountInput('', { allowEmpty: true }), {
      ok: true,
      value: null,
      empty: true,
    });
  });
});

describe('rent lines & prorated rent', () => {
  it('calculates 25%, 30%, 33% rent lines from take-home pay', () => {
    const lines = Calc.calcRentLines(200000);
    assert.equal(lines.length, 3);
    assert.equal(lines[0].amount, 50000);
    assert.equal(lines[0].shortLabel, '余裕');
    assert.equal(lines[1].amount, 60000);
    assert.equal(lines[1].shortLabel, '標準');
    assert.equal(lines[2].amount, 66000);
    assert.equal(lines[2].shortLabel, '上限');
  });

  it('calculates prorated rent for day 1, day 15, and day 31', () => {
    const d1 = Calc.calcProratedRent(70000, 5000, 1);
    assert.equal(d1.daysCharged, 0);
    assert.equal(d1.proratedRent, 0);
    assert.equal(d1.advanceRent, 75000);

    const d15 = Calc.calcProratedRent(70000, 5000, 15);
    assert.equal(d15.daysCharged, 17);
    assert.equal(d15.proratedRent, Math.round((75000 * 17) / 31));
    assert.equal(d15.advanceRent, 75000);

    const d31 = Calc.calcProratedRent(70000, 5000, 31);
    assert.equal(d31.daysCharged, 1);
    assert.equal(d31.proratedRent, Math.round((75000 * 1) / 31));
  });
});

describe('brokerage fee & optional savings diff', () => {
  it('calculates brokerage strictly from rent excluding management fee', () => {
    assert.equal(Calc.calcBrokerageFee(70000, 1.1), 77000);
    assert.equal(Calc.calcBrokerageFee(70000, 0.55), 38500);
    assert.equal(Calc.calcBrokerageFee(70000, 0), 0);

    const resWithMgmt = Calc.calculateAll({ rent: 70000, mgmtFee: 15000, brokerageMonths: 1.1 });
    assert.equal(resWithMgmt.items.brokerage, 77000);
  });

  it('computes default standard model and full 5-item review saving accurately', () => {
    const std = Calc.calculateAll(C.DEFAULTS);
    assert.equal(std.contractTotal, 410000);
    assert.equal(std.movingCost, 50000);
    assert.equal(std.furnitureCost, 150000);
    assert.equal(std.grandTotal, 610000);
    assert.equal(std.contractSavings, 0);
    assert.equal(std.reviewedItems.length, 0);

    const reviewed = Calc.calculateAll({
      brokerageMonths: 0.55,
      disinfection: false,
      support24: false,
      pestFire: false,
      fireInsurance: 'self',
    });
    assert.equal(reviewed.reviewedItems.length, 5);
    assert.equal(reviewed.contractSavings, 38500 + 16500 + 16500 + 11000 + 10000);
    assert.equal(reviewed.contractTotal, 410000 - 92500);
  });
});

describe('moving peak multiplier & savings boundaries', () => {
  it('computes peak moving cost and diff against normal season', () => {
    const peak = Calc.calculateAll({ season: 'peak', peakMultiplier: 1.5, volume: 'single_std' });
    assert.equal(peak.movingNormalCost, 50000);
    assert.equal(peak.movingPeakCost, 75000);
    assert.equal(peak.movingCost, 75000);
    assert.equal(peak.movingPeakDiff, 25000);

    const peak2 = Calc.calculateAll({ season: 'peak', peakMultiplier: 2.0, volume: 'family' });
    assert.equal(peak2.movingCost, 180000);
    assert.equal(peak2.movingPeakDiff, 90000);
  });

  it('classifies savings status as unset, deficit, caution, or safe', () => {
    assert.equal(Calc.calculateAll({ savings: null }).savingsStatus, 'unset');
    assert.equal(Calc.calculateAll({ savings: 500000 }).savingsStatus, 'deficit');
    assert.equal(Calc.calculateAll({ savings: 500000 }).deficitAmount, 110000);
    assert.equal(
      Calc.calculateAll({ takehome: 220000, savings: 1000000 }).savingsStatus,
      'caution'
    );
    assert.equal(
      Calc.calculateAll({ takehome: 220000, savings: 1500000 }).savingsStatus,
      'safe'
    );
  });
});

describe('confirm message & share summary safety', () => {
  it('returns empty string when 0 options are reviewed and polite text otherwise', () => {
    assert.equal(Calc.generateConfirmMessage(C.DEFAULTS), '');

    const msg = Calc.generateConfirmMessage({
      brokerageMonths: 0.55,
      disinfection: false,
      fireInsurance: 'self',
    });
    assert.ok(msg.length > 40);
    assert.ok(msg.includes('仲介手数料'));
    assert.ok(msg.includes('室内消毒・抗菌施工'));
    assert.ok(msg.includes('火災保険の見直し'));
    assert.equal(msg.includes('前向きに検討しており'), false);
    assert.equal(/\[[^\]]+\]|◯◯|○○/.test(msg), false);
    assert.equal(/違法|ぼったくり|詐欺/.test(msg), false);
  });

  it('omits personal savings and take-home pay from SNS share summary', () => {
    const summary = Calc.generateShareSummary({
      takehome: 275000,
      rent: 70000,
      savings: 1234567,
      season: 'peak',
      disinfection: false,
    });
    assert.ok(summary.includes('家賃7万円'));
    assert.ok(summary.includes('繁忙期（2〜4月）引越し'));
    assert.ok(summary.includes('見直し余地'));
    assert.equal(summary.includes('123'), false);
    assert.equal(summary.includes('275'), false);
  });
});

describe('URL parameter parsing & sanitization', () => {
  it('accepts valid rent and season parameters while ignoring deprecated takehome', () => {
    const res = Calc.parseUrlParams('?rent=65000&season=peak');
    assert.equal(res.applied, true);
    assert.deepEqual(res.overrides, {
      rent: 65000,
      season: 'peak',
    });

    const withTakehome = Calc.parseUrlParams('?rent=65000&takehome=250000&season=peak');
    assert.equal(withTakehome.applied, true);
    assert.deepEqual(withTakehome.overrides, {
      rent: 65000,
      season: 'peak',
    });
    assert.equal('takehome' in withTakehome.overrides, false);

    const onlyTakehome = Calc.parseUrlParams('?takehome=250000');
    assert.equal(onlyTakehome.applied, false);
    assert.deepEqual(onlyTakehome.overrides, {});
  });

  it('ignores invalid, out-of-range, fractional, prototype, or overly long URL parameters', () => {
    assert.deepEqual(Calc.parseUrlParams('?rent=-500&takehome=abc&season=invalid'), {
      overrides: {},
      applied: false,
    });
    assert.deepEqual(Calc.parseUrlParams('?rent=0.5'), { overrides: {}, applied: false });
    assert.deepEqual(Calc.parseUrlParams('?rent=9999'), { overrides: {}, applied: false });
    assert.deepEqual(Calc.parseUrlParams('?rent=0'), { overrides: {}, applied: false });
    assert.deepEqual(Calc.parseUrlParams('?rent=<script>alert(1)</script>'), {
      overrides: {},
      applied: false,
    });
    assert.deepEqual(Calc.parseUrlParams('?__proto__=1&constructor=2'), {
      overrides: {},
      applied: false,
    });
    assert.deepEqual(Calc.parseUrlParams('?rent=' + '0'.repeat(260) + '70000'), {
      overrides: {},
      applied: false,
    });
  });

  it('prevents null/empty/boolean coercion to 0 and prototype keys in sanitizeState', () => {
    const sanitized = Calc.sanitizeState({
      depositMonths: null,
      keyMoneyMonths: '',
      guaranteeRate: false,
      brokerageMonths: null,
      volume: '__proto__',
    });
    assert.equal(sanitized.depositMonths, 1);
    assert.equal(sanitized.keyMoneyMonths, 1);
    assert.equal(sanitized.guaranteeRate, 0.5);
    assert.equal(sanitized.brokerageMonths, 1.1);
    assert.equal(sanitized.volume, 'single_std');
  });
});

describe('HTML, assets, security & forbidden words integrity', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'assets/css/style.css'), 'utf8');
  const appJs = fs.readFileSync(path.join(ROOT, 'assets/js/app.js'), 'utf8');
  const calcJs = fs.readFileSync(path.join(ROOT, 'assets/js/calculator.js'), 'utf8');
  const constJs = fs.readFileSync(path.join(ROOT, 'assets/js/constants.js'), 'utf8');
  const robots = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');

  it('includes required GTM, GSC, AdSense, CSP, canonical, and JSON-LD FAQPage (6 items)', () => {
    assert.ok(html.includes('GTM-KCWZ9M5N'));
    assert.ok(html.includes('https://www.googletagmanager.com/ns.html?id=GTM-KCWZ9M5N'));
    assert.ok(html.includes('q5-9e9ZIeL9qII5chOtDqOf5WzGTGsuzAVTVW-B_Khg'));
    assert.ok(html.includes('ca-pub-8892239425269161'));
    assert.ok(html.includes('Content-Security-Policy'));
    assert.ok(html.includes('https://pagead2.googlesyndication.com'));
    assert.ok(html.includes('https://minato-works-lab.github.io/hikkoshi-cost-calc/'));
    assert.ok(html.includes('https://www.mlit.go.jp/totikensangyo/const/1_6_bf_000013.html'));

    const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(ldMatch, 'JSON-LD block must exist');
    const ld = JSON.parse(ldMatch[1]);
    const faq = ld['@graph'].find((g) => g['@type'] === 'FAQPage');
    assert.ok(faq);
    assert.equal(faq.mainEntity.length, 6);
  });

  it('links to portal, privacy, X, email, all 3 furima tools, and proper sponsored PR links', () => {
    assert.ok(html.includes('https://minato-works-lab.github.io/privacy.html'));
    assert.ok(html.includes('https://x.com/minato_work_lab'));
    assert.ok(html.includes('minato.works.lab@gmail.com'));
    assert.ok(html.includes('https://minato-works-lab.github.io/furima-profit-calc/'));
    assert.ok(html.includes('https://minato-works-lab.github.io/furima-shipping-calc/'));
    assert.ok(html.includes('https://minato-works-lab.github.io/furima-template-maker/'));
    assert.ok(html.includes('rel="noopener noreferrer sponsored"'));
    assert.ok(html.includes('tag=minatofurimas-22'));
    assert.ok(robots.includes('https://minato-works-lab.github.io/sitemap.xml'));
  });

  it('uses zero innerHTML, eval, new Function, inline style attrs, or forbidden words', () => {
    const jsAll = appJs + '\n' + calcJs + '\n' + constJs;
    assert.equal(/\binnerHTML\b|\bouterHTML\b|\beval\s*\(|new\s+Function/.test(jsAll), false);
    assert.equal(/\sstyle="/.test(html), false);
    assert.equal(/違法|ぼったくり|詐欺/.test(html + '\n' + jsAll + '\n' + css), false);
    assert.ok(css.includes('[hidden]:not([hidden="until-found"])'));
  });

  it('places CSP and strict-origin referrer before all scripts and enforces link/form hardening', () => {
    const cspIdx = html.indexOf('<meta http-equiv="Content-Security-Policy"');
    const refIdx = html.indexOf('<meta name="referrer" content="strict-origin"');
    const firstScriptIdx = html.indexOf('<script');
    assert.ok(cspIdx > 0 && cspIdx < firstScriptIdx, 'CSP meta must precede first script');
    assert.ok(refIdx > 0 && refIdx < firstScriptIdx, 'referrer meta must precede first script');
    assert.ok(html.includes("script-src-attr 'none'"));
    assert.equal(html.includes('hbb.afl.rakuten.co.jp'), false);
    assert.equal(html.includes('thumbnail.image.rakuten.co.jp'), false);

    const blankLinks = html.match(/<a\s[^>]*target="_blank"[^>]*>/g) || [];
    assert.ok(blankLinks.length > 0);
    blankLinks.forEach((tag) => {
      const relMatch = tag.match(/rel="([^"]*)"/);
      assert.ok(relMatch, 'target=_blank link must have rel: ' + tag);
      const relTokens = relMatch[1].split(/\s+/);
      assert.ok(relTokens.includes('noopener'), 'missing noopener: ' + tag);
      assert.ok(relTokens.includes('noreferrer'), 'missing noreferrer: ' + tag);
    });

    assert.ok(appJs.includes('e.preventDefault()'));
    assert.ok(appJs.includes('window.history.replaceState'));
    assert.ok(appJs.includes('const copied = document.execCommand'));
  });

  it('includes v1 design review UX improvements across HTML, constants, and JS', () => {
    assert.equal(C.SAVINGS_PRESETS.length, 4);
    assert.ok(html.includes('id="saving-diff-chip"') && html.includes('<button type="button" id="saving-diff-chip"'));
    assert.ok(html.includes('id="btn-toggle-confirm-full"'));
    assert.ok(html.includes('来月分の家賃（前払い）'));
    assert.ok(html.includes('繁忙期（2〜4月）'));
    assert.equal(html.includes('3月繁忙期'), false);
    assert.equal(html.includes('翌月前家賃'), false);
    assert.ok(html.includes('遮光カーテン・LED照明'));
    assert.ok(appJs.includes('一部入力例'));
    assert.ok(appJs.includes('家賃などは入力例'));
    assert.ok(html.includes('id="takehome-example-tag"'));
    assert.ok(html.includes('id="rent-example-tag"'));
    assert.ok(appJs.includes('一般的な生活防衛費の目安'));
    assert.ok(appJs.includes('C.URLS.profitCalc'));
    assert.ok(appJs.includes('C.URLS.shippingCalc'));
    assert.ok(appJs.includes('takehome: C.DEFAULTS.takehome'));
    assert.ok(appJs.includes("addEventListener('mouseup'"));
    assert.ok(appJs.includes('来月分の家賃（前払い）'));
  });

  it('includes valid favicon.svg and 1200x630 ogp.png', () => {
    const svg = fs.readFileSync(path.join(ROOT, 'assets/img/favicon.svg'), 'utf8');
    assert.ok(svg.includes('#1e3a5f'));
    assert.equal(/<script/i.test(svg), false);

    const pngBuf = fs.readFileSync(path.join(ROOT, 'assets/img/ogp.png'));
    assert.equal(pngBuf.readUInt32BE(0), 0x89504e47);
    assert.equal(pngBuf.readUInt32BE(16), 1200);
    assert.equal(pngBuf.readUInt32BE(20), 630);
  });
});
