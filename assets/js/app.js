/* Minato Works — 引越し・新生活 初期費用＆家賃ライン逆算シミュレーター UI Controller */
(function () {
  'use strict';

  const C = window.HIKKOSHI_CONSTANTS;
  const Calc = window.HIKKOSHI_CALC;
  if (!C || !Calc) return;

  // --- State ---
  let state = Object.assign({}, C.DEFAULTS);
  let isExampleMode = true;
  let hasUserEdited = false;
  let rentTouched = false;
  let takehomeTouched = false;
  let anyOtherTouched = false;
  let saveEnabled = false;
  let isUrlTempMode = false;
  let savedPrefsBackup = null;
  let isConfirmExpanded = false;
  let currentConfirmText = '';
  let lastSnapshot = null;
  let toastTimer = null;
  let summaryVisible = true;
  let summaryAboveViewport = false;
  let lastCalcBand = null;

  // --- Elements ---
  const elSummaryCard = document.getElementById('summary-card');
  const elSummaryHeading = document.getElementById('summary-heading');
  const elExampleBadge = document.getElementById('example-badge');
  const elUrlOverrideBar = document.getElementById('url-override-bar');
  const elUrlOverrideText = document.getElementById('url-override-text');
  const elBtnRestoreSaved = document.getElementById('btn-restore-saved');
  const elBtnShareSummary = document.getElementById('btn-share-summary');
  const elGrandTotalMan = document.getElementById('grand-total-man');
  const elGrandTotalYen = document.getElementById('grand-total-yen');
  const elBreakdownLine = document.getElementById('summary-breakdown-line');
  const elSavingDiffChip = document.getElementById('saving-diff-chip');
  const elSummarySavingsRow = document.getElementById('summary-savings-row');
  const elSummarySavingsValue = document.getElementById('summary-savings-value');
  const elSavingsStatusSlot = document.getElementById('savings-status-slot');
  const elBreakdownList = document.getElementById('breakdown-list');

  const elInputTakehome = document.getElementById('input-takehome');
  const elTakehomeExampleTag = document.getElementById('takehome-example-tag');
  const elErrorTakehome = document.getElementById('error-takehome');
  const elRentLineList = document.getElementById('rent-line-list');

  const elInputRent = document.getElementById('input-rent');
  const elRentExampleTag = document.getElementById('rent-example-tag');
  const elErrorRent = document.getElementById('error-rent');
  const elInputMgmt = document.getElementById('input-mgmt');
  const elErrorMgmt = document.getElementById('error-mgmt');
  const elSelectMoveInDay = document.getElementById('select-movein-day');
  const elMoveInNote = document.getElementById('movein-note');
  const elInputKeyExchange = document.getElementById('input-key-exchange');
  const elErrorKeyExchange = document.getElementById('error-key-exchange');

  const elBrokerageFeeDisplay = document.getElementById('brokerage-fee-display');
  const elBrokerageCalcNote = document.getElementById('brokerage-calc-note');
  const elToggleDisinfection = document.getElementById('toggle-disinfection');
  const elInputDisinfectionFee = document.getElementById('input-disinfection-fee');
  const elToggleSupport24 = document.getElementById('toggle-support24');
  const elInputSupport24Fee = document.getElementById('input-support24-fee');
  const elTogglePestFire = document.getElementById('toggle-pestfire');
  const elInputPestFireFee = document.getElementById('input-pestfire-fee');
  const elFireInsDiff = document.getElementById('fire-ins-diff');
  const elInputFireAgencyFee = document.getElementById('input-fire-agency-fee');
  const elInputFireSelfFee = document.getElementById('input-fire-self-fee');

  const elConfirmCountBadge = document.getElementById('confirm-count-badge');
  const elConfirmEmptyNote = document.getElementById('confirm-empty-note');
  const elConfirmActiveArea = document.getElementById('confirm-active-area');
  const elConfirmPreviewWrap = document.getElementById('confirm-preview-wrap');
  const elConfirmMessageText = document.getElementById('confirm-message-text');
  const elBtnToggleConfirmFull = document.getElementById('btn-toggle-confirm-full');
  const elBtnCopyConfirm = document.getElementById('btn-copy-confirm');
  const elBtnClearSavings = document.getElementById('btn-clear-savings');
  const elReviewDiagnosticAnchor = document.getElementById('review-diagnostic-anchor');
  const elConfirmMessageSection = document.getElementById('confirm-message-section');

  const elPeakDiffBadge = document.getElementById('peak-diff-badge');
  const elInputPeakMult = document.getElementById('input-peak-mult');
  const elPeakMultValue = document.getElementById('peak-mult-value');
  const elInputFurniture = document.getElementById('input-furniture');
  const elErrorFurniture = document.getElementById('error-furniture');
  const elInputSavings = document.getElementById('input-savings');
  const elErrorSavings = document.getElementById('error-savings');

  const elToggleSavePrefs = document.getElementById('toggle-save-prefs');
  const elSavedRestoredBadge = document.getElementById('saved-restored-badge');
  const elBtnResetAll = document.getElementById('btn-reset-all');

  const elStickyBar = document.getElementById('mobile-sticky-bar');
  const elStickyLabel = document.getElementById('sticky-bar-label');
  const elStickyDiff = document.getElementById('sticky-bar-diff');
  const elStickyAmount = document.getElementById('sticky-bar-amount');
  const elStickyJump = document.getElementById('sticky-bar-jump');

  const elToast = document.getElementById('toast');
  const elToastMessage = document.getElementById('toast-message');
  const elToastUndoBtn = document.getElementById('toast-undo-btn');

  // --- Analytics helper ---
  function pushEvent(name, params) {
    if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push(Object.assign({ event: name }, params || {}));
    }
  }

  // --- Safe DOM helpers ---
  function clearChildren(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function showToast(message, undoHandler) {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    elToastMessage.textContent = message;
    if (typeof undoHandler === 'function') {
      elToastUndoBtn.hidden = false;
      elToastUndoBtn.onclick = function () {
        undoHandler();
        hideToast();
      };
    } else {
      elToastUndoBtn.hidden = true;
      elToastUndoBtn.onclick = null;
    }
    elToast.hidden = false;
    toastTimer = setTimeout(hideToast, undoHandler ? 4500 : 2400);
  }

  function hideToast() {
    elToast.hidden = true;
    elToastUndoBtn.hidden = true;
    elToastUndoBtn.onclick = null;
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
  }

  function copyText(text, successMsg, copyType) {
    if (!text) return;
    function done() {
      showToast(successMsg);
      pushEvent('template_copy', { copy_type: copyType });
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text, done);
      });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, onDone) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.className = 'sr-only';
    document.body.appendChild(ta);
    ta.select();
    try {
      const copied = document.execCommand('copy');
      if (copied) {
        onDone();
      } else {
        showToast('コピーに失敗しました。テキストを選択してコピーしてください。');
      }
    } catch (_err) {
      showToast('コピーに失敗しました。テキストを選択してコピーしてください。');
    }
    document.body.removeChild(ta);
  }

  function formatInputValue(num) {
    if (num === null || num === undefined || !Number.isFinite(num)) return '';
    return Math.round(num).toLocaleString('ja-JP');
  }

  function setFieldError(inputEl, errorEl, msg) {
    if (!errorEl) return;
    if (msg) {
      errorEl.textContent = msg;
      errorEl.hidden = false;
      inputEl.classList.add('is-invalid');
    } else {
      errorEl.textContent = '';
      errorEl.hidden = true;
      inputEl.classList.remove('is-invalid');
    }
  }

  // --- Storage (opt-in only, never store takehome or savings) ---
  function loadSavedPrefs() {
    try {
      const raw = window.localStorage.getItem(C.STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      const sanitized = Calc.sanitizeState(parsed);
      sanitized.savings = null; // Never restore/store savings
      sanitized.takehome = C.DEFAULTS.takehome; // Never restore/store takehome income
      return sanitized;
    } catch (_err) {
      return null;
    }
  }

  function persistPrefs() {
    if (!saveEnabled || isUrlTempMode) return;
    try {
      const payload = Object.assign({}, state, {
        savings: null,
        takehome: C.DEFAULTS.takehome,
      });
      window.localStorage.setItem(C.STORAGE_KEY, JSON.stringify(payload));
    } catch (_err) {
      // Ignore storage quota / disabled errors
    }
  }

  function clearSavedPrefs() {
    try {
      window.localStorage.removeItem(C.STORAGE_KEY);
    } catch (_err) {
      // Ignore
    }
  }

  // --- Select all on focus (iOS Safari safe with mouseup guard) ---
  function attachNumericInput(inputEl, options) {
    const opts = options || {};
    let justFocused = false;
    inputEl.addEventListener('focus', function () {
      justFocused = true;
      const raw = inputEl.value.replace(/[,\s]/g, '');
      inputEl.value = raw;
      setTimeout(function () {
        if (document.activeElement === inputEl && typeof inputEl.select === 'function') {
          inputEl.select();
        }
      }, 0);
    });

    inputEl.addEventListener('mouseup', function (e) {
      if (justFocused) {
        e.preventDefault();
        justFocused = false;
      }
    });

    inputEl.addEventListener('input', function () {
      if (opts.errorEl) {
        setFieldError(inputEl, opts.errorEl, '');
      }
      const res = Calc.normalizeAmountInput(inputEl.value, {
        allowEmpty: opts.allowEmpty,
        allowManUnit: opts.allowManUnit,
        max: opts.max,
      });
      if (res.ok) {
        isExampleMode = false;
        hasUserEdited = true;
        if (opts.key === 'rent') {
          rentTouched = true;
        } else if (opts.key === 'takehome') {
          takehomeTouched = true;
        } else {
          anyOtherTouched = true;
        }
        state[opts.key] = res.value;
        persistPrefs();
        render();
      }
    });

    inputEl.addEventListener('blur', function () {
      const res = Calc.normalizeAmountInput(inputEl.value, {
        allowEmpty: opts.allowEmpty,
        allowManUnit: opts.allowManUnit,
        max: opts.max,
      });
      if (!res.ok) {
        if (res.reason === 'max') {
          setFieldError(inputEl, opts.errorEl, Calc.formatYen(res.max) + '以内で入力してください。');
        } else {
          setFieldError(inputEl, opts.errorEl, '有効な金額（半角・全角数字）を入力してください。');
        }
        inputEl.value = formatInputValue(state[opts.key]);
        return;
      }
      setFieldError(inputEl, opts.errorEl, '');
      state[opts.key] = res.value;
      inputEl.value = res.value === null ? '' : formatInputValue(res.value);
      persistPrefs();
      render();
    });
  }

  // --- Renderers ---
  function populateMoveInSelect() {
    clearChildren(elSelectMoveInDay);
    for (let d = 1; d <= 31; d += 1) {
      const opt = document.createElement('option');
      opt.value = String(d);
      opt.textContent = d + '日入居';
      elSelectMoveInDay.appendChild(opt);
    }
    elSelectMoveInDay.value = String(state.moveInDay);
  }

  function renderRentLines(result) {
    clearChildren(elRentLineList);
    result.rentLines.forEach(function (line) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rent-line-btn';
      btn.dataset.rentRatio = line.key;
      if (state.rent === line.roundedThousand) {
        btn.classList.add('is-active');
      }

      const amtSpan = document.createElement('span');
      amtSpan.className = 'rent-line-amount';
      amtSpan.textContent = Calc.formatYen(line.roundedThousand);

      const ratioSpan = document.createElement('span');
      ratioSpan.className = 'rent-line-ratio';

      const shortSpan = document.createElement('span');
      shortSpan.className = 'rent-line-short';
      shortSpan.textContent = line.percentLabel + ' ' + line.shortLabel;

      const fullSpan = document.createElement('span');
      fullSpan.className = 'rent-line-full';
      fullSpan.textContent = line.percentLabel + ' ' + line.label;

      ratioSpan.appendChild(shortSpan);
      ratioSpan.appendChild(fullSpan);

      const applySpan = document.createElement('span');
      applySpan.className = 'rent-line-apply';
      applySpan.textContent = state.rent === line.roundedThousand ? '反映中' : '家賃へ反映';

      btn.appendChild(amtSpan);
      btn.appendChild(ratioSpan);
      btn.appendChild(applySpan);

      btn.addEventListener('click', function () {
        isExampleMode = false;
        hasUserEdited = true;
        rentTouched = true;
        state.rent = line.roundedThousand;
        elInputRent.value = formatInputValue(state.rent);
        setFieldError(elInputRent, elErrorRent, '');
        persistPrefs();
        render();
        showToast('家賃を ' + Calc.formatYen(state.rent) + ' に反映しました');
      });

      elRentLineList.appendChild(btn);
    });
  }

  function renderBreakdown(result) {
    clearChildren(elBreakdownList);
    const items = result.items;
    const rows = [
      { label: '日割り家賃（' + result.prorated.daysCharged + '日分）', val: items.proratedRent },
      { label: '来月分の家賃（前払い・管理費込）', val: items.advanceRent },
      { label: '敷金（' + state.depositMonths + 'ヶ月）', val: items.deposit },
      { label: '礼金（' + state.keyMoneyMonths + 'ヶ月）', val: items.keyMoney },
      { label: '初回保証料（' + Math.round(state.guaranteeRate * 100) + '%）', val: items.guaranteeFee },
      { label: '鍵交換代', val: items.keyExchange },
      { label: '仲介手数料（' + state.brokerageMonths + 'ヶ月）', val: items.brokerage },
      { label: '室内消毒・抗菌施工', val: items.disinfection },
      { label: '24時間安心サポート', val: items.support24 },
      { label: '害虫駆除・簡易消火器等', val: items.pestFire },
      { label: '火災保険', val: items.fireInsurance },
      { label: '契約初期費用 小計', val: result.contractTotal, subtotal: true },
      {
        label:
          '引越し代（' +
          (state.season === 'peak' ? '繁忙期×' + state.peakMultiplier.toFixed(1) : '通常期') +
          '・' +
          result.movingVolumeLabel +
          '）',
        val: result.movingCost,
      },
      { label: '家具家電・新生活費', val: result.furnitureCost },
    ];

    rows.forEach(function (r) {
      const div = document.createElement('div');
      div.className = 'breakdown-row' + (r.subtotal ? ' is-subtotal' : '');
      const dt = document.createElement('dt');
      dt.textContent = r.label;
      const dd = document.createElement('dd');
      dd.textContent = Calc.formatYen(r.val);
      div.appendChild(dt);
      div.appendChild(dd);
      elBreakdownList.appendChild(div);
    });
  }

  function renderSavingsStatus(result) {
    clearChildren(elSavingsStatusSlot);
    if (result.savingsStatus === 'unset' || result.savingsStatus === 'safe') {
      elSavingsStatusSlot.className = 'status-slot is-empty';
      return;
    }

    elSavingsStatusSlot.className = 'status-slot';
    const banner = document.createElement('div');
    banner.className =
      'status-banner ' + (result.savingsStatus === 'deficit' ? 'is-deficit' : 'is-caution');

    const title = document.createElement('p');
    title.className = 'status-banner-title';

    const text = document.createElement('p');
    text.className = 'status-banner-text';

    if (result.savingsStatus === 'deficit') {
      title.textContent = '予算を ' + Calc.formatYen(result.deficitAmount) + ' 下回っています';
      text.textContent =
        '初期費用に対して手元貯金が不足する見込みです。オプションの見直し、時期の調整、または不用品の整理もご検討ください。';
    } else {
      title.textContent =
        '一般的な生活防衛費の目安（手取り3ヶ月分：約' + Calc.formatMan(result.livingDefenseThreshold) + '）をやや下回ります';
      text.textContent =
        '目安まであと ' + Calc.formatYen(result.defenseGap) + '。無理のない範囲で家賃ラインや家具予算の調整をおすすめします。';
    }

    const linksWrap = document.createElement('div');
    linksWrap.className = 'status-banner-links';

    const profitLink = document.createElement('a');
    profitLink.href = C.URLS.profitCalc;
    profitLink.target = '_blank';
    profitLink.rel = 'noopener noreferrer';
    profitLink.className = 'status-banner-link';
    profitLink.textContent = '不用品の売却利益を試算（フリマ利益計算）→';

    const shippingLink = document.createElement('a');
    shippingLink.href = C.URLS.shippingCalc;
    shippingLink.target = '_blank';
    shippingLink.rel = 'noopener noreferrer';
    shippingLink.className = 'status-banner-link';
    shippingLink.textContent = '最安の発送方法を確認（フリマ送料計算）→';

    linksWrap.appendChild(profitLink);
    linksWrap.appendChild(shippingLink);

    banner.appendChild(title);
    banner.appendChild(text);
    banner.appendChild(linksWrap);
    elSavingsStatusSlot.appendChild(banner);
  }

  function syncButtonGroup(selector, dataAttr, currentValue) {
    const buttons = document.querySelectorAll(selector);
    buttons.forEach(function (btn) {
      const val = btn.getAttribute(dataAttr);
      const isMatch = String(val) === String(currentValue);
      btn.classList.toggle('is-selected', isMatch);
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    });
  }

  function syncSwitch(btnEl, isOn, onLabel, offLabel, reviewedStyle) {
    btnEl.setAttribute('aria-checked', isOn ? 'true' : 'false');
    btnEl.textContent = isOn ? onLabel : offLabel;
    btnEl.classList.toggle('is-on', isOn);
    btnEl.classList.toggle('is-reviewed', !isOn && Boolean(reviewedStyle));
  }

  function updateStickyBar(result) {
    if (!elStickyBar) return;
    const isDeficit = result.savingsStatus === 'deficit';
    elStickyBar.classList.toggle('is-deficit', isDeficit);
    elStickyAmount.textContent = Calc.formatMan(result.grandTotal);
    elStickyLabel.textContent = isDeficit ? '合計目安（予算不足あり）' : '合計目安';
    if (result.contractSavings > 0) {
      elStickyDiff.textContent = '（見直し −' + Calc.formatMan(result.contractSavings) + '）';
    } else {
      elStickyDiff.textContent = '';
    }
    elStickyJump.textContent = summaryAboveViewport ? '内訳 ↑' : '内訳 ↓';

    const shouldHide = summaryVisible;
    elStickyBar.classList.toggle('is-hidden', shouldHide);
    elStickyBar.setAttribute('aria-hidden', shouldHide ? 'true' : 'false');
    elStickyJump.tabIndex = shouldHide ? -1 : 0;
  }

  function render() {
    const result = Calc.calculateAll(state);

    // Per-field example tags
    if (elTakehomeExampleTag) elTakehomeExampleTag.hidden = takehomeTouched;
    if (elRentExampleTag) elRentExampleTag.hidden = rentTouched;

    // Hero example badge (keep visible until rent itself is changed/restored)
    if (!rentTouched && !takehomeTouched && !anyOtherTouched && !isUrlTempMode) {
      elExampleBadge.hidden = false;
      elExampleBadge.textContent = '入力例';
    } else if (!rentTouched) {
      elExampleBadge.hidden = false;
      elExampleBadge.textContent = '家賃などは入力例';
    } else if (isUrlTempMode && !savedPrefsBackup && !hasUserEdited) {
      elExampleBadge.hidden = false;
      elExampleBadge.textContent = '一部入力例';
    } else {
      elExampleBadge.hidden = true;
    }

    // Summary hero
    elGrandTotalMan.textContent = Calc.formatMan(result.grandTotal);
    elGrandTotalYen.textContent = Calc.formatYen(result.grandTotal);
    elBreakdownLine.textContent =
      '契約 ' +
      (result.contractTotal / 10000).toFixed(1) +
      '万 / 引越し ' +
      (result.movingCost / 10000).toFixed(1) +
      '万 / 家具家電 ' +
      (result.furnitureCost / 10000).toFixed(1) +
      '万';

    clearChildren(elSavingDiffChip);
    const diffLabel = document.createElement('span');
    diffLabel.className = 'saving-diff-label';
    const diffCta = document.createElement('span');
    diffCta.className = 'saving-diff-cta';

    if (result.contractSavings > 0) {
      elSavingDiffChip.className = 'saving-diff-chip is-saving';
      diffLabel.textContent = '見直し可能額 ';
      const diffAmt = document.createElement('span');
      diffAmt.className = 'nowrap';
      diffAmt.textContent = '−' + Calc.formatMan(result.contractSavings);
      diffLabel.appendChild(diffAmt);
      diffCta.textContent = '確認文へ →';
    } else {
      elSavingDiffChip.className = 'saving-diff-chip is-neutral';
      diffLabel.textContent = '標準見積もり（0件）';
      diffCta.textContent = '見直す →';
    }
    elSavingDiffChip.appendChild(diffLabel);
    elSavingDiffChip.appendChild(diffCta);

    if (result.remainingSavings !== null) {
      elSummarySavingsRow.hidden = false;
      elSummarySavingsValue.textContent = Calc.formatMan(result.remainingSavings);
      elSummarySavingsValue.className =
        'summary-savings-value' +
        (result.savingsStatus === 'deficit'
          ? ' is-deficit'
          : result.savingsStatus === 'caution'
            ? ' is-caution'
            : '');
    } else {
      elSummarySavingsRow.hidden = true;
    }

    renderSavingsStatus(result);
    renderBreakdown(result);
    renderRentLines(result);

    // Step 2 dynamic notes
    if (result.prorated.daysCharged === 0) {
      elMoveInNote.textContent =
        '1日入居：日割り 0円 ＋ 来月分の家賃（前払い） ' +
        Calc.formatYen(result.prorated.advanceRent);
    } else {
      elMoveInNote.textContent =
        state.moveInDay +
        '日入居：日割り ' +
        Calc.formatYen(result.prorated.proratedRent) +
        '（' +
        result.prorated.daysCharged +
        '日分）＋ 来月分の家賃（前払い）';
    }

    elBrokerageFeeDisplay.textContent = Calc.formatYen(result.items.brokerage);
    elBrokerageCalcNote.textContent =
      '算出式：家賃 ' +
      Calc.formatYen(state.rent) +
      ' × ' +
      state.brokerageMonths +
      ' ＝ ' +
      Calc.formatYen(result.items.brokerage);
    elFireInsDiff.textContent = Calc.formatYen(result.items.fireInsurance);

    // Sync selection buttons
    syncButtonGroup('[data-takehome-preset]', 'data-takehome-preset', state.takehome);
    syncButtonGroup(
      '[data-savings-preset]',
      'data-savings-preset',
      state.savings === null ? '' : state.savings
    );
    if (elBtnClearSavings) {
      elBtnClearSavings.hidden = state.savings === null;
    }
    syncButtonGroup('[data-deposit-months]', 'data-deposit-months', state.depositMonths);
    syncButtonGroup('[data-keymoney-months]', 'data-keymoney-months', state.keyMoneyMonths);
    syncButtonGroup('[data-guarantee-rate]', 'data-guarantee-rate', state.guaranteeRate);
    syncButtonGroup('[data-brokerage-months]', 'data-brokerage-months', state.brokerageMonths);
    syncButtonGroup('[data-fire-ins]', 'data-fire-ins', state.fireInsurance);
    syncButtonGroup('[data-season]', 'data-season', state.season);
    syncButtonGroup('[data-volume]', 'data-volume', state.volume);
    syncButtonGroup('[data-furniture-preset]', 'data-furniture-preset', state.furnitureCost);

    syncSwitch(elToggleDisinfection, state.disinfection, 'あり', '外す', true);
    syncSwitch(elToggleSupport24, state.support24, 'あり', '外す', true);
    syncSwitch(elTogglePestFire, state.pestFire, 'あり', '外す', true);
    syncSwitch(elToggleSavePrefs, saveEnabled, 'ON', 'OFF', false);

    // Confirm message
    const reviewCount = result.reviewedItems.length;
    elConfirmCountBadge.textContent = '見直し ' + reviewCount + '件';
    if (reviewCount === 0) {
      elConfirmEmptyNote.hidden = false;
      elConfirmActiveArea.hidden = true;
      currentConfirmText = '';
      elConfirmMessageText.textContent = '';
      if (elBtnToggleConfirmFull) elBtnToggleConfirmFull.hidden = true;
    } else {
      elConfirmEmptyNote.hidden = true;
      elConfirmActiveArea.hidden = false;
      currentConfirmText = Calc.generateConfirmMessage(state, result);
      elConfirmMessageText.textContent = currentConfirmText;
      if (elConfirmPreviewWrap) {
        elConfirmPreviewWrap.classList.toggle('is-collapsed', !isConfirmExpanded);
      }
      if (elBtnToggleConfirmFull) {
        elBtnToggleConfirmFull.hidden = false;
        elBtnToggleConfirmFull.setAttribute('aria-expanded', isConfirmExpanded ? 'true' : 'false');
        elBtnToggleConfirmFull.textContent = isConfirmExpanded ? '折りたたむ' : '全文を表示';
      }
    }

    // Moving peak badge
    elPeakMultValue.textContent = state.peakMultiplier.toFixed(1) + '倍';
    elInputPeakMult.value = String(state.peakMultiplier);
    if (state.season === 'peak') {
      elPeakDiffBadge.textContent =
        '通常期との差額：+' +
        Calc.formatYen(result.movingPeakDiff) +
        '（×' +
        state.peakMultiplier.toFixed(1) +
        '倍）';
    } else {
      elPeakDiffBadge.textContent =
        '繁忙期（2〜4月）だと通常期比 +' +
        Calc.formatYen(result.movingPeakDiff) +
        '（×' +
        state.peakMultiplier.toFixed(1) +
        '倍目安）';
    }

    updateStickyBar(result);

    const calcKey = state.season + ':' + result.rentBand;
    if (lastCalcBand !== null && lastCalcBand !== calcKey) {
      pushEvent('cost_calculate', { season_type: state.season, rent_band: result.rentBand });
    }
    lastCalcBand = calcKey;
  }

  function syncInputsFromState() {
    elInputTakehome.value = formatInputValue(state.takehome);
    elInputRent.value = formatInputValue(state.rent);
    elInputMgmt.value = formatInputValue(state.mgmtFee);
    elSelectMoveInDay.value = String(state.moveInDay);
    elInputKeyExchange.value = formatInputValue(state.keyExchangeFee);
    elInputDisinfectionFee.value = formatInputValue(state.disinfectionFee);
    elInputSupport24Fee.value = formatInputValue(state.support24Fee);
    elInputPestFireFee.value = formatInputValue(state.pestFireFee);
    elInputFireAgencyFee.value = formatInputValue(state.fireInsuranceAgencyFee);
    elInputFireSelfFee.value = formatInputValue(state.fireInsuranceSelfFee);
    elInputPeakMult.value = String(state.peakMultiplier);
    elInputFurniture.value = formatInputValue(state.furnitureCost);
    elInputSavings.value = state.savings === null ? '' : formatInputValue(state.savings);
  }

  // --- Bind Events ---
  function bindChipGroup(selector, dataAttr, stateKey, parseFn, afterFn) {
    document.querySelectorAll(selector).forEach(function (btn) {
      btn.addEventListener('click', function () {
        isExampleMode = false;
        hasUserEdited = true;
        if (stateKey === 'takehome') {
          takehomeTouched = true;
        } else if (stateKey === 'rent') {
          rentTouched = true;
        } else {
          anyOtherTouched = true;
        }
        const raw = btn.getAttribute(dataAttr);
        state[stateKey] = parseFn ? parseFn(raw) : raw;
        if (afterFn) afterFn(state[stateKey]);
        persistPrefs();
        render();
      });
    });
  }

  function bindEvents() {
    const elForm = document.getElementById('hikkoshi-form');
    if (elForm) {
      elForm.addEventListener('submit', function (e) {
        e.preventDefault();
      });
    }

    if (elBtnRestoreSaved) {
      elBtnRestoreSaved.addEventListener('click', function () {
        if (!savedPrefsBackup) return;
        state = Object.assign({}, savedPrefsBackup, {
          takehome: state.takehome,
          savings: state.savings,
        });
        isUrlTempMode = false;
        isExampleMode = false;
        rentTouched = true;
        elUrlOverrideBar.hidden = true;
        elSavedRestoredBadge.hidden = false;
        syncInputsFromState();
        render();
        showToast('保存していた条件に戻しました');
      });
    }

    attachNumericInput(elInputTakehome, {
      key: 'takehome',
      allowManUnit: true,
      max: C.LIMITS.takehomeMax,
      errorEl: elErrorTakehome,
    });
    attachNumericInput(elInputRent, {
      key: 'rent',
      max: C.LIMITS.rentMax,
      errorEl: elErrorRent,
    });
    attachNumericInput(elInputMgmt, {
      key: 'mgmtFee',
      max: C.LIMITS.mgmtFeeMax,
      errorEl: elErrorMgmt,
    });
    attachNumericInput(elInputKeyExchange, {
      key: 'keyExchangeFee',
      max: C.LIMITS.feeMax,
      errorEl: elErrorKeyExchange,
    });
    attachNumericInput(elInputDisinfectionFee, {
      key: 'disinfectionFee',
      max: C.LIMITS.feeMax,
    });
    attachNumericInput(elInputSupport24Fee, {
      key: 'support24Fee',
      max: C.LIMITS.feeMax,
    });
    attachNumericInput(elInputPestFireFee, {
      key: 'pestFireFee',
      max: C.LIMITS.feeMax,
    });
    attachNumericInput(elInputFireAgencyFee, {
      key: 'fireInsuranceAgencyFee',
      max: C.LIMITS.feeMax,
    });
    attachNumericInput(elInputFireSelfFee, {
      key: 'fireInsuranceSelfFee',
      max: C.LIMITS.feeMax,
    });
    attachNumericInput(elInputFurniture, {
      key: 'furnitureCost',
      max: C.LIMITS.furnitureMax,
      errorEl: elErrorFurniture,
    });
    attachNumericInput(elInputSavings, {
      key: 'savings',
      allowEmpty: true,
      allowManUnit: true,
      max: C.LIMITS.savingsMax,
      errorEl: elErrorSavings,
    });

    elSelectMoveInDay.addEventListener('change', function () {
      isExampleMode = false;
      hasUserEdited = true;
      anyOtherTouched = true;
      state.moveInDay = Number(elSelectMoveInDay.value) || 1;
      persistPrefs();
      render();
    });

    bindChipGroup('[data-takehome-preset]', 'data-takehome-preset', 'takehome', Number, function (v) {
      elInputTakehome.value = formatInputValue(v);
      setFieldError(elInputTakehome, elErrorTakehome, '');
    });
    bindChipGroup('[data-deposit-months]', 'data-deposit-months', 'depositMonths', Number);
    bindChipGroup('[data-keymoney-months]', 'data-keymoney-months', 'keyMoneyMonths', Number);
    bindChipGroup('[data-guarantee-rate]', 'data-guarantee-rate', 'guaranteeRate', Number);
    bindChipGroup(
      '[data-brokerage-months]',
      'data-brokerage-months',
      'brokerageMonths',
      Number,
      function (v) {
        pushEvent('option_toggle', { option_name: 'brokerage', enabled: v >= 1.1 });
      }
    );
    bindChipGroup('[data-fire-ins]', 'data-fire-ins', 'fireInsurance', String, function (v) {
      pushEvent('option_toggle', { option_name: 'fire_insurance_agency', enabled: v === 'agency' });
    });
    bindChipGroup('[data-season]', 'data-season', 'season', String);
    bindChipGroup('[data-volume]', 'data-volume', 'volume', String);
    bindChipGroup('[data-furniture-preset]', 'data-furniture-preset', 'furnitureCost', Number, function (v) {
      elInputFurniture.value = formatInputValue(v);
      setFieldError(elInputFurniture, elErrorFurniture, '');
    });

    [elToggleDisinfection, elToggleSupport24, elTogglePestFire].forEach(function (btn) {
      btn.addEventListener('click', function () {
        const key = btn.getAttribute('data-option');
        isExampleMode = false;
        hasUserEdited = true;
        anyOtherTouched = true;
        state[key] = !state[key];
        pushEvent('option_toggle', { option_name: key, enabled: state[key] });
        persistPrefs();
        render();
      });
    });

    elInputPeakMult.addEventListener('input', function () {
      isExampleMode = false;
      hasUserEdited = true;
      anyOtherTouched = true;
      state.peakMultiplier = Math.round(Number(elInputPeakMult.value) * 10) / 10;
      if (state.season !== 'peak') {
        state.season = 'peak';
      }
      persistPrefs();
      render();
    });

    elToggleSavePrefs.addEventListener('click', function () {
      if (isUrlTempMode) {
        isUrlTempMode = false;
        elUrlOverrideBar.hidden = true;
        if (!saveEnabled) {
          saveEnabled = true;
          savedPrefsBackup = Object.assign({}, state, {
            savings: null,
            takehome: C.DEFAULTS.takehome,
          });
          persistPrefs();
          elSavedRestoredBadge.hidden = false;
          showToast('この端末内に物件・引越し条件を保存しました（手取り・貯金額は保存対象外）');
        } else {
          savedPrefsBackup = Object.assign({}, state, {
            savings: null,
            takehome: C.DEFAULTS.takehome,
          });
          persistPrefs();
          elSavedRestoredBadge.hidden = false;
          showToast('現在の表示条件で保存内容を更新しました');
        }
        render();
        return;
      }

      saveEnabled = !saveEnabled;
      if (saveEnabled) {
        savedPrefsBackup = Object.assign({}, state, {
          savings: null,
          takehome: C.DEFAULTS.takehome,
        });
        persistPrefs();
        showToast('この端末内に物件・引越し条件を保存しました（手取り・貯金額は保存対象外）');
      } else {
        savedPrefsBackup = null;
        clearSavedPrefs();
        elSavedRestoredBadge.hidden = true;
        showToast('保存した条件を削除しました');
      }
      render();
    });

    elBtnShareSummary.addEventListener('click', function () {
      const result = Calc.calculateAll(state);
      const summaryText = Calc.generateShareSummary(state, result);
      copyText(summaryText, '試算サマリーをコピーしました', 'share_summary');
    });

    elBtnCopyConfirm.addEventListener('click', function () {
      copyText(currentConfirmText, '確認メッセージをコピーしました', 'confirm_message');
    });

    if (elBtnToggleConfirmFull) {
      elBtnToggleConfirmFull.addEventListener('click', function () {
        isConfirmExpanded = !isConfirmExpanded;
        render();
      });
    }

    elSavingDiffChip.addEventListener('click', function () {
      const result = Calc.calculateAll(state);
      const target =
        result.reviewedItems.length > 0 ? elConfirmMessageSection : elReviewDiagnosticAnchor;
      if (!target) return;
      const reduceMotion =
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      target.focus({ preventScroll: true });
    });

    document.querySelectorAll('[data-savings-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const val = Number(btn.getAttribute('data-savings-preset'));
        isExampleMode = false;
        hasUserEdited = true;
        anyOtherTouched = true;
        if (state.savings === val) {
          state.savings = null;
          elInputSavings.value = '';
        } else {
          state.savings = val;
          elInputSavings.value = formatInputValue(val);
        }
        setFieldError(elInputSavings, elErrorSavings, '');
        render();
      });
    });

    if (elBtnClearSavings) {
      elBtnClearSavings.addEventListener('click', function () {
        state.savings = null;
        elInputSavings.value = '';
        setFieldError(elInputSavings, elErrorSavings, '');
        render();
      });
    }

    elBtnResetAll.addEventListener('click', function () {
      lastSnapshot = {
        state: Object.assign({}, state),
        isExampleMode: isExampleMode,
        hasUserEdited: hasUserEdited,
        rentTouched: rentTouched,
        takehomeTouched: takehomeTouched,
        anyOtherTouched: anyOtherTouched,
      };
      state = Object.assign({}, C.DEFAULTS);
      isExampleMode = true;
      hasUserEdited = false;
      rentTouched = false;
      takehomeTouched = false;
      anyOtherTouched = false;
      isConfirmExpanded = false;
      isUrlTempMode = false;
      elUrlOverrideBar.hidden = true;
      elSavedRestoredBadge.hidden = true;
      syncInputsFromState();
      persistPrefs();
      render();
      showToast('条件を初期値に戻しました', function () {
        if (lastSnapshot) {
          state = lastSnapshot.state;
          isExampleMode = lastSnapshot.isExampleMode;
          hasUserEdited = lastSnapshot.hasUserEdited;
          rentTouched = lastSnapshot.rentTouched;
          takehomeTouched = lastSnapshot.takehomeTouched;
          anyOtherTouched = lastSnapshot.anyOtherTouched;
          lastSnapshot = null;
          syncInputsFromState();
          persistPrefs();
          render();
          showToast('元に戻しました');
        }
      });
    });

    elStickyJump.addEventListener('click', function () {
      const reduceMotion =
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      elSummaryCard.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      elSummaryHeading.focus({ preventScroll: true });
    });

    // Accessible FAQ accordion
    document.querySelectorAll('.faq-trigger').forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        const panelId = trigger.getAttribute('aria-controls');
        const panel = document.getElementById(panelId);
        if (!panel) return;
        const expanded = trigger.getAttribute('aria-expanded') === 'true';
        trigger.setAttribute('aria-expanded', expanded ? 'false' : 'true');
        if (expanded) {
          panel.setAttribute('hidden', 'until-found');
        } else {
          panel.removeAttribute('hidden');
        }
      });
    });

    // Outbound PR click tracking
    document.querySelectorAll('[data-pr-item]').forEach(function (link) {
      link.addEventListener('click', function () {
        pushEvent('outbound_pr_click', {
          pr_item: link.getAttribute('data-pr-item'),
          pr_store: link.getAttribute('data-pr-store'),
        });
      });
    });
  }

  function observeSummaryCard() {
    if (!elStickyBar || !elSummaryCard || typeof IntersectionObserver !== 'function') return;
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          summaryVisible = Boolean(entry.isIntersecting);
          summaryAboveViewport =
            !entry.isIntersecting &&
            Boolean(entry.boundingClientRect && entry.boundingClientRect.top < 0);
          const result = Calc.calculateAll(state);
          updateStickyBar(result);
        });
      },
      { threshold: 0.05 }
    );
    observer.observe(elSummaryCard);
  }

  function init() {
    populateMoveInSelect();

    const saved = loadSavedPrefs();
    if (saved) {
      state = saved;
      saveEnabled = true;
      isExampleMode = false;
      rentTouched = true;
      takehomeTouched = false; // takehome is intentionally never persisted
      savedPrefsBackup = Object.assign({}, saved);
    }

    const urlResult = Calc.parseUrlParams(window.location.search);
    if (urlResult.applied) {
      state = Calc.sanitizeState(Object.assign({}, state, urlResult.overrides));
      isExampleMode = false;
      isUrlTempMode = true;
      if (Object.prototype.hasOwnProperty.call(urlResult.overrides, 'rent')) {
        rentTouched = true;
      } else {
        anyOtherTouched = true;
      }
      elSavedRestoredBadge.hidden = true;
      if (elUrlOverrideBar) {
        elUrlOverrideBar.hidden = false;
        if (savedPrefsBackup) {
          elUrlOverrideText.textContent = 'URLの条件を一時反映中（保存条件は未変更）';
          elBtnRestoreSaved.hidden = false;
        } else {
          elUrlOverrideText.textContent = 'URLの条件を反映中';
          elBtnRestoreSaved.hidden = true;
        }
      }
      try {
        if (window.history && typeof window.history.replaceState === 'function') {
          window.history.replaceState(null, '', window.location.pathname + window.location.hash);
        }
      } catch (_err) {
        // Ignore history restrictions
      }
    } else if (saved) {
      elSavedRestoredBadge.hidden = false;
    }

    syncInputsFromState();
    bindEvents();
    render();
    observeSummaryCard();
  }

  init();
})();
