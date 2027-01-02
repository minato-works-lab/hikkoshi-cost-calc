/* Minato Works — 引越し・新生活 初期費用＆家賃ライン逆算シミュレーター Constants */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.HIKKOSHI_CONSTANTS = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const STORAGE_KEY = 'minato_hikkoshi_prefs_v1';
  const DAYS_IN_MONTH_BASE = 31;
  const RATE_CHECKED_DATE = '2026/12/29';

  const DEFAULTS = Object.freeze({
    takehome: 220000,
    rent: 70000,
    mgmtFee: 5000,
    moveInDay: 1,
    depositMonths: 1,
    keyMoneyMonths: 1,
    guaranteeRate: 0.5,
    keyExchangeFee: 16500,
    brokerageMonths: 1.1,
    disinfection: true,
    disinfectionFee: 16500,
    support24: true,
    support24Fee: 16500,
    pestFire: true,
    pestFireFee: 11000,
    fireInsurance: 'agency', // 'agency' | 'self'
    fireInsuranceAgencyFee: 20000,
    fireInsuranceSelfFee: 10000,
    season: 'normal', // 'normal' | 'peak'
    peakMultiplier: 1.5,
    volume: 'single_std', // 'single_light' | 'single_std' | 'family'
    furnitureCost: 150000,
    savings: null,
  });

  const LIMITS = Object.freeze({
    takehomeMax: 5000000,
    rentMax: 2000000,
    mgmtFeeMax: 500000,
    feeMax: 500000,
    furnitureMax: 5000000,
    savingsMax: 100000000,
    peakMultiplierMin: 1.2,
    peakMultiplierMax: 2.0,
    moveInDayMin: 1,
    moveInDayMax: 31,
  });

  const TAKEHOME_PRESETS = Object.freeze([
    Object.freeze({ label: '18万円', value: 180000 }),
    Object.freeze({ label: '20万円', value: 200000 }),
    Object.freeze({ label: '25万円', value: 250000 }),
    Object.freeze({ label: '30万円', value: 300000 }),
  ]);

  const SAVINGS_PRESETS = Object.freeze([
    Object.freeze({ label: '50万円', value: 500000 }),
    Object.freeze({ label: '80万円', value: 800000 }),
    Object.freeze({ label: '100万円', value: 1000000 }),
    Object.freeze({ label: '150万円', value: 1500000 }),
  ]);

  const RENT_RATIOS = Object.freeze([
    Object.freeze({ key: 'comfort', label: '余裕ライン', shortLabel: '余裕', rate: 0.25 }),
    Object.freeze({ key: 'standard', label: '標準目安', shortLabel: '標準', rate: 0.3 }),
    Object.freeze({ key: 'upper', label: '上限目安', shortLabel: '上限', rate: 0.33 }),
  ]);

  const MONTH_OPTIONS = Object.freeze([0, 0.5, 1, 2]);

  const GUARANTEE_OPTIONS = Object.freeze([
    Object.freeze({ label: '50%', value: 0.5 }),
    Object.freeze({ label: '100%', value: 1 }),
    Object.freeze({ label: 'なし', value: 0 }),
  ]);

  const BROKERAGE_OPTIONS = Object.freeze([
    Object.freeze({ label: '1.1ヶ月', sub: '承諾あり上限', value: 1.1 }),
    Object.freeze({ label: '0.55ヶ月', sub: '原則上限', value: 0.55 }),
    Object.freeze({ label: '0円', sub: '無料物件等', value: 0 }),
  ]);

  const MOVING_VOLUMES = Object.freeze({
    single_light: Object.freeze({
      id: 'single_light',
      label: '単身・少なめ',
      sub: '段ボール中心・家電なし〜小',
      normalCost: 35000,
    }),
    single_std: Object.freeze({
      id: 'single_std',
      label: '単身・標準',
      sub: '基本家電・家具あり',
      normalCost: 50000,
    }),
    family: Object.freeze({
      id: 'family',
      label: '2人以上',
      sub: 'ファミリー向け荷物量',
      normalCost: 90000,
    }),
  });

  const FURNITURE_PRESETS = Object.freeze([
    Object.freeze({ label: '持ち込み', sub: '0円', value: 0 }),
    Object.freeze({ label: '最低限', sub: '10万円', value: 100000 }),
    Object.freeze({ label: '標準', sub: '15万円', value: 150000 }),
    Object.freeze({ label: '充実', sub: '25万円', value: 250000 }),
  ]);

  const URLS = Object.freeze({
    portal: 'https://minato-works-lab.github.io/',
    privacy: 'https://minato-works-lab.github.io/privacy.html',
    x: 'https://x.com/minato_work_lab',
    email: 'mailto:minato.works.lab@gmail.com',
    mlit: 'https://www.mlit.go.jp/totikensangyo/const/1_6_bf_000013.html',
    profitCalc: 'https://minato-works-lab.github.io/furima-profit-calc/',
    shippingCalc: 'https://minato-works-lab.github.io/furima-shipping-calc/',
    templateMaker: 'https://minato-works-lab.github.io/furima-template-maker/',
  });

  return Object.freeze({
    STORAGE_KEY,
    DAYS_IN_MONTH_BASE,
    RATE_CHECKED_DATE,
    DEFAULTS,
    LIMITS,
    TAKEHOME_PRESETS,
    SAVINGS_PRESETS,
    RENT_RATIOS,
    MONTH_OPTIONS,
    GUARANTEE_OPTIONS,
    BROKERAGE_OPTIONS,
    MOVING_VOLUMES,
    FURNITURE_PRESETS,
    URLS,
  });
});
