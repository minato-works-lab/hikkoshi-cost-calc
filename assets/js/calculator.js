/* Minato Works — 引越し・新生活 初期費用＆家賃ライン逆算シミュレーター Pure Calculator */
(function (root, factory) {
  const constants =
    typeof module === 'object' && module.exports
      ? require('./constants.js')
      : root.HIKKOSHI_CONSTANTS;
  const api = factory(constants);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.HIKKOSHI_CALC = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function (C) {
  'use strict';

  function toHalfWidth(str) {
    return String(str).replace(/[０-９．－，]/g, function (ch) {
      if (ch === '．') return '.';
      if (ch === '－') return '-';
      if (ch === '，') return ',';
      return String.fromCharCode(ch.charCodeAt(0) - 0xfee0);
    });
  }

  function normalizeAmountInput(raw, options) {
    const opts = options || {};
    const allowEmpty = Boolean(opts.allowEmpty);
    const allowManUnit = Boolean(opts.allowManUnit);
    const max = typeof opts.max === 'number' ? opts.max : 99999999;

    if (raw === null || raw === undefined) {
      return allowEmpty
        ? { ok: true, value: null, empty: true }
        : { ok: false, value: null, reason: 'empty' };
    }

    if (String(raw).length > 32) {
      return { ok: false, value: null, reason: 'invalid' };
    }

    const cleaned = toHalfWidth(raw)
      .replace(/[,\s\u3000]/g, '')
      .replace(/円$/g, '');

    if (cleaned === '') {
      return allowEmpty
        ? { ok: true, value: null, empty: true }
        : { ok: false, value: null, reason: 'empty' };
    }

    if (/[eE]/.test(cleaned) || cleaned.startsWith('-')) {
      return { ok: false, value: null, reason: 'invalid' };
    }

    let hasMan = false;
    let numericPart = cleaned;
    if (allowManUnit && numericPart.endsWith('万')) {
      hasMan = true;
      numericPart = numericPart.slice(0, -1);
    }

    if (!/^\d+(\.\d+)?$/.test(numericPart)) {
      return { ok: false, value: null, reason: 'invalid' };
    }

    const parsed = Number(numericPart);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return { ok: false, value: null, reason: 'invalid' };
    }

    let yen;
    if (hasMan) {
      yen = Math.round(parsed * 10000);
    } else if (allowManUnit && parsed > 0 && parsed < 1000) {
      yen = Math.round(parsed * 10000);
    } else {
      yen = Math.round(parsed);
    }

    if (yen > max) {
      return { ok: false, value: null, reason: 'max', max: max };
    }

    return { ok: true, value: yen, empty: false };
  }

  function clampNumber(value, min, max, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function sanitizeState(raw) {
    const d = C.DEFAULTS;
    const src = raw && typeof raw === 'object' ? raw : {};

    const takehome =
      typeof src.takehome === 'number' && Number.isFinite(src.takehome) && src.takehome >= 0
        ? Math.min(C.LIMITS.takehomeMax, Math.round(src.takehome))
        : d.takehome;

    const rent =
      typeof src.rent === 'number' && Number.isFinite(src.rent) && src.rent >= 0
        ? Math.min(C.LIMITS.rentMax, Math.round(src.rent))
        : d.rent;

    const mgmtFee =
      typeof src.mgmtFee === 'number' && Number.isFinite(src.mgmtFee) && src.mgmtFee >= 0
        ? Math.min(C.LIMITS.mgmtFeeMax, Math.round(src.mgmtFee))
        : d.mgmtFee;

    const moveInDay = Math.round(
      clampNumber(src.moveInDay, C.LIMITS.moveInDayMin, C.LIMITS.moveInDayMax, d.moveInDay)
    );

    const depositMonths =
      typeof src.depositMonths === 'number' &&
      Number.isFinite(src.depositMonths) &&
      C.MONTH_OPTIONS.includes(src.depositMonths)
        ? src.depositMonths
        : d.depositMonths;

    const keyMoneyMonths =
      typeof src.keyMoneyMonths === 'number' &&
      Number.isFinite(src.keyMoneyMonths) &&
      C.MONTH_OPTIONS.includes(src.keyMoneyMonths)
        ? src.keyMoneyMonths
        : d.keyMoneyMonths;

    const validGuarantee = C.GUARANTEE_OPTIONS.map((o) => o.value);
    const guaranteeRate =
      typeof src.guaranteeRate === 'number' &&
      Number.isFinite(src.guaranteeRate) &&
      validGuarantee.includes(src.guaranteeRate)
        ? src.guaranteeRate
        : d.guaranteeRate;

    const validBrokerage = C.BROKERAGE_OPTIONS.map((o) => o.value);
    const brokerageMonths =
      typeof src.brokerageMonths === 'number' &&
      Number.isFinite(src.brokerageMonths) &&
      validBrokerage.includes(src.brokerageMonths)
        ? src.brokerageMonths
        : d.brokerageMonths;

    const keyExchangeFee =
      typeof src.keyExchangeFee === 'number' &&
      Number.isFinite(src.keyExchangeFee) &&
      src.keyExchangeFee >= 0
        ? Math.min(C.LIMITS.feeMax, Math.round(src.keyExchangeFee))
        : d.keyExchangeFee;

    const disinfectionFee =
      typeof src.disinfectionFee === 'number' &&
      Number.isFinite(src.disinfectionFee) &&
      src.disinfectionFee >= 0
        ? Math.min(C.LIMITS.feeMax, Math.round(src.disinfectionFee))
        : d.disinfectionFee;

    const support24Fee =
      typeof src.support24Fee === 'number' &&
      Number.isFinite(src.support24Fee) &&
      src.support24Fee >= 0
        ? Math.min(C.LIMITS.feeMax, Math.round(src.support24Fee))
        : d.support24Fee;

    const pestFireFee =
      typeof src.pestFireFee === 'number' &&
      Number.isFinite(src.pestFireFee) &&
      src.pestFireFee >= 0
        ? Math.min(C.LIMITS.feeMax, Math.round(src.pestFireFee))
        : d.pestFireFee;

    const fireInsuranceAgencyFee =
      typeof src.fireInsuranceAgencyFee === 'number' &&
      Number.isFinite(src.fireInsuranceAgencyFee) &&
      src.fireInsuranceAgencyFee >= 0
        ? Math.min(C.LIMITS.feeMax, Math.round(src.fireInsuranceAgencyFee))
        : d.fireInsuranceAgencyFee;

    const fireInsuranceSelfFee =
      typeof src.fireInsuranceSelfFee === 'number' &&
      Number.isFinite(src.fireInsuranceSelfFee) &&
      src.fireInsuranceSelfFee >= 0
        ? Math.min(C.LIMITS.feeMax, Math.round(src.fireInsuranceSelfFee))
        : d.fireInsuranceSelfFee;

    const fireInsurance = src.fireInsurance === 'self' ? 'self' : 'agency';
    const season = src.season === 'peak' ? 'peak' : 'normal';
    const peakMultiplier = Math.round(
      clampNumber(
        src.peakMultiplier,
        C.LIMITS.peakMultiplierMin,
        C.LIMITS.peakMultiplierMax,
        d.peakMultiplier
      ) * 10
    ) / 10;

    const volume = Object.prototype.hasOwnProperty.call(C.MOVING_VOLUMES, src.volume)
      ? src.volume
      : d.volume;

    const furnitureCost =
      typeof src.furnitureCost === 'number' &&
      Number.isFinite(src.furnitureCost) &&
      src.furnitureCost >= 0
        ? Math.min(C.LIMITS.furnitureMax, Math.round(src.furnitureCost))
        : d.furnitureCost;

    let savings = null;
    if (src.savings !== null && src.savings !== undefined && src.savings !== '') {
      const sNum = Number(src.savings);
      if (Number.isFinite(sNum) && sNum >= 0) {
        savings = Math.min(C.LIMITS.savingsMax, Math.round(sNum));
      }
    }

    return {
      takehome,
      rent,
      mgmtFee,
      moveInDay,
      depositMonths,
      keyMoneyMonths,
      guaranteeRate,
      keyExchangeFee,
      brokerageMonths,
      disinfection: typeof src.disinfection === 'boolean' ? src.disinfection : d.disinfection,
      disinfectionFee,
      support24: typeof src.support24 === 'boolean' ? src.support24 : d.support24,
      support24Fee,
      pestFire: typeof src.pestFire === 'boolean' ? src.pestFire : d.pestFire,
      pestFireFee,
      fireInsurance,
      fireInsuranceAgencyFee,
      fireInsuranceSelfFee,
      season,
      peakMultiplier,
      volume,
      furnitureCost,
      savings,
    };
  }

  function calcRentLines(takehomeYen) {
    const base =
      typeof takehomeYen === 'number' && Number.isFinite(takehomeYen) && takehomeYen > 0
        ? Math.round(takehomeYen)
        : 0;
    return C.RENT_RATIOS.map(function (r) {
      const raw = base * r.rate;
      return {
        key: r.key,
        label: r.label,
        shortLabel: r.shortLabel,
        rate: r.rate,
        percentLabel: Math.round(r.rate * 100) + '%',
        amount: Math.round(raw),
        roundedThousand: Math.floor(raw / 1000) * 1000,
      };
    });
  }

  function calcProratedRent(rent, mgmtFee, moveInDay, daysInMonth) {
    const totalRent = Math.max(0, Math.round(rent)) + Math.max(0, Math.round(mgmtFee));
    const dim =
      typeof daysInMonth === 'number' && daysInMonth >= 28 && daysInMonth <= 31
        ? Math.round(daysInMonth)
        : C.DAYS_IN_MONTH_BASE;
    const day = Math.round(clampNumber(moveInDay, 1, dim, 1));
    if (day === 1) {
      return {
        totalRent,
        daysCharged: 0,
        daysInMonth: dim,
        proratedRent: 0,
        advanceRent: totalRent,
      };
    }
    const daysCharged = dim - day + 1;
    return {
      totalRent,
      daysCharged,
      daysInMonth: dim,
      proratedRent: Math.round((totalRent * daysCharged) / dim),
      advanceRent: totalRent,
    };
  }

  // Brokerage fee is strictly based on monthly rent (excluding management fee).
  function calcBrokerageFee(rent, months) {
    const baseRent = Math.max(0, Math.round(rent));
    const m = clampNumber(months, 0, 1.1, 1.1);
    return Math.round(baseRent * m);
  }

  function getRentBand(rent) {
    if (rent < 50000) return 'under_50k';
    if (rent < 70000) return '50k_to_69k';
    if (rent < 90000) return '70k_to_89k';
    if (rent < 120000) return '90k_to_119k';
    return '120k_plus';
  }

  function formatYen(amount) {
    const n = Math.round(Number(amount) || 0);
    return n.toLocaleString('ja-JP') + '円';
  }

  function formatMan(amount) {
    const n = Number(amount) || 0;
    const absMan = Math.abs(n) / 10000;
    const rounded = Math.round(absMan * 10) / 10;
    const text = Number.isInteger(rounded) ? rounded.toFixed(1) : rounded.toFixed(1);
    return (n < 0 ? '−' : '') + text + '万円';
  }

  function formatManShort(amount) {
    const n = Number(amount) || 0;
    const man = Math.round((n / 10000) * 10) / 10;
    if (Number.isInteger(man)) return man.toFixed(0) + '万円';
    return man.toFixed(1) + '万円';
  }

  function calculateAll(rawState) {
    const state = sanitizeState(rawState);
    const rentLines = calcRentLines(state.takehome);
    const proratedInfo = calcProratedRent(state.rent, state.mgmtFee, state.moveInDay);

    const deposit = Math.round(state.rent * state.depositMonths);
    const keyMoney = Math.round(state.rent * state.keyMoneyMonths);
    const guaranteeFee = Math.round(proratedInfo.totalRent * state.guaranteeRate);
    const keyExchange = state.keyExchangeFee;

    const standardBrokerage = calcBrokerageFee(state.rent, 1.1);
    const currentBrokerage = calcBrokerageFee(state.rent, state.brokerageMonths);

    const standardDisinfection = state.disinfectionFee;
    const currentDisinfection = state.disinfection ? state.disinfectionFee : 0;

    const standardSupport24 = state.support24Fee;
    const currentSupport24 = state.support24 ? state.support24Fee : 0;

    const standardPestFire = state.pestFireFee;
    const currentPestFire = state.pestFire ? state.pestFireFee : 0;

    const standardFireInsurance = state.fireInsuranceAgencyFee;
    const effectiveFireInsurance =
      state.fireInsurance === 'self' ? state.fireInsuranceSelfFee : state.fireInsuranceAgencyFee;

    const baseContractTotal =
      proratedInfo.proratedRent +
      proratedInfo.advanceRent +
      deposit +
      keyMoney +
      guaranteeFee +
      keyExchange;

    const standardContractTotal =
      baseContractTotal +
      standardBrokerage +
      standardDisinfection +
      standardSupport24 +
      standardPestFire +
      standardFireInsurance;

    const contractTotal =
      baseContractTotal +
      currentBrokerage +
      currentDisinfection +
      currentSupport24 +
      currentPestFire +
      effectiveFireInsurance;

    const contractSavings = standardContractTotal - contractTotal;

    const reviewedItems = [];
    if (state.brokerageMonths < 1.1) {
      reviewedItems.push({
        key: 'brokerage',
        label: state.brokerageMonths === 0 ? '仲介手数料（0円設定）' : '仲介手数料（0.55ヶ月）',
        saving: standardBrokerage - currentBrokerage,
        detail:
          state.brokerageMonths === 0
            ? '仲介手数料の減額・無料適用が可能か'
            : '仲介手数料が0.55ヶ月（原則上限）となるか、事前承諾のうえ1.1ヶ月となる条件か',
      });
    }
    if (!state.disinfection) {
      reviewedItems.push({
        key: 'disinfection',
        label: '室内消毒・抗菌施工',
        saving: state.disinfectionFee,
        detail: '室内消毒・抗菌施工が任意項目として外せるか',
      });
    }
    if (!state.support24) {
      reviewedItems.push({
        key: 'support24',
        label: '24時間安心サポート',
        saving: state.support24Fee,
        detail: '24時間安心サポートの加入が任意か（外した場合の対応範囲を含む）',
      });
    }
    if (!state.pestFire) {
      reviewedItems.push({
        key: 'pestFire',
        label: '害虫駆除・簡易消火器等',
        saving: state.pestFireFee,
        detail: '害虫駆除や簡易消火器等の付帯商品を外せるか',
      });
    }
    if (state.fireInsurance === 'self') {
      reviewedItems.push({
        key: 'fireInsurance',
        label: '火災保険の見直し',
        saving: Math.max(0, state.fireInsuranceAgencyFee - effectiveFireInsurance),
        detail: '指定保険の加入が必須か、同等の補償条件で自身で手配する保険を利用可能か',
      });
    }

    const volumeInfo = C.MOVING_VOLUMES[state.volume];
    const movingNormalCost = volumeInfo.normalCost;
    const movingPeakCost = Math.round(movingNormalCost * state.peakMultiplier);
    const movingCost = state.season === 'peak' ? movingPeakCost : movingNormalCost;
    const movingPeakDiff = movingPeakCost - movingNormalCost;

    const furnitureCost = state.furnitureCost;
    const standardGrandTotal = standardContractTotal + movingCost + furnitureCost;
    const grandTotal = contractTotal + movingCost + furnitureCost;

    const livingDefenseThreshold =
      state.takehome > 0 ? Math.round(state.takehome * 3) : 300000;

    let savingsStatus = 'unset';
    let remainingSavings = null;
    let deficitAmount = 0;
    let defenseGap = 0;

    if (state.savings !== null) {
      remainingSavings = state.savings - grandTotal;
      if (remainingSavings < 0) {
        savingsStatus = 'deficit';
        deficitAmount = Math.abs(remainingSavings);
      } else if (remainingSavings < livingDefenseThreshold) {
        savingsStatus = 'caution';
        defenseGap = livingDefenseThreshold - remainingSavings;
      } else {
        savingsStatus = 'safe';
      }
    }

    return {
      state,
      rentLines,
      prorated: proratedInfo,
      items: {
        proratedRent: proratedInfo.proratedRent,
        advanceRent: proratedInfo.advanceRent,
        deposit,
        keyMoney,
        guaranteeFee,
        keyExchange,
        brokerage: currentBrokerage,
        disinfection: currentDisinfection,
        support24: currentSupport24,
        pestFire: currentPestFire,
        fireInsurance: effectiveFireInsurance,
      },
      standardContractTotal,
      contractTotal,
      contractSavings,
      reviewedItems,
      movingNormalCost,
      movingPeakCost,
      movingCost,
      movingPeakDiff,
      movingVolumeLabel: volumeInfo.label,
      furnitureCost,
      standardGrandTotal,
      grandTotal,
      livingDefenseThreshold,
      savingsStatus,
      remainingSavings,
      deficitAmount,
      defenseGap,
      rentBand: getRentBand(state.rent),
    };
  }

  function generateConfirmMessage(rawState, calcResult) {
    const result = calcResult || calculateAll(rawState);
    if (!result.reviewedItems || result.reviewedItems.length === 0) {
      return '';
    }

    const lines = [
      'お世話になっております。お見積りのご共有ありがとうございます。',
      '内容を確認いたしました。前向きに検討しており、契約前に以下の点について念のためご相談させていただけますでしょうか。',
      '',
    ];

    result.reviewedItems.forEach(function (item, idx) {
      lines.push(idx + 1 + '. ' + item.label + '：' + item.detail);
    });

    lines.push('');
    lines.push(
      '管理会社様の規定や事前承諾に基づく必須項目でしたら、その旨をご教示いただけますと幸いです。'
    );
    lines.push('お忙しいところ恐れ入りますが、ご確認のほどよろしくお願いいたします。');

    return lines.join('\n');
  }

  function generateShareSummary(rawState, calcResult) {
    const result = calcResult || calculateAll(rawState);
    const s = result.state;
    const seasonLabel = s.season === 'peak' ? '繁忙期（2〜4月）引越し' : '通常期引越し';
    const rentLabel = '家賃' + formatManShort(s.rent);
    const totalLabel = '約' + formatMan(result.grandTotal);
    const savingPart =
      result.contractSavings > 0
        ? '（見直し余地 −' + formatMan(result.contractSavings) + '）'
        : '';

    return [
      rentLabel + '・' + seasonLabel + 'の初期費用目安：' + totalLabel + savingPart,
      'https://minato-works-lab.github.io/hikkoshi-cost-calc/',
    ].join('\n');
  }

  // NOTE: `takehome` (手取り月収) is intentionally NOT accepted as a URL query parameter.
  // Passing personal income in query strings exposes it to GTM/GA4 page_location,
  // AdSense ad request URLs, Referer headers on same-origin navigation, and browser history.
  // Only non-identifying preset hints (`rent`, `season`) are accepted.
  function parseUrlParams(search) {
    if (!search || typeof search !== 'string') {
      return { overrides: {}, applied: false };
    }
    const qs = search.startsWith('?') ? search.slice(1) : search;
    if (!qs || qs.length > 256) {
      return { overrides: {}, applied: false };
    }

    const params = new URLSearchParams(qs);
    const overrides = {};
    let applied = false;

    const rentParam = params.get('rent');
    if (rentParam !== null) {
      const rentNormalized = toHalfWidth(rentParam).replace(/[,\s\u3000]/g, '').replace(/円$/g, '');
      if (rentNormalized.length <= 16 && /^\d+$/.test(rentNormalized)) {
        const rentValue = Number(rentNormalized);
        if (
          Number.isSafeInteger(rentValue) &&
          rentValue >= 10000 &&
          rentValue <= C.LIMITS.rentMax
        ) {
          overrides.rent = rentValue;
          applied = true;
        }
      }
    }

    const seasonParam = params.get('season');
    if (seasonParam === 'peak' || seasonParam === 'normal') {
      overrides.season = seasonParam;
      applied = true;
    }

    return { overrides, applied };
  }

  return Object.freeze({
    toHalfWidth,
    normalizeAmountInput,
    sanitizeState,
    calcRentLines,
    calcProratedRent,
    calcBrokerageFee,
    getRentBand,
    formatYen,
    formatMan,
    formatManShort,
    calculateAll,
    generateConfirmMessage,
    generateShareSummary,
    parseUrlParams,
  });
});
