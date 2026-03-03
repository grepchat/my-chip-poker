// Данные игроков: name, chips (финальные фишки), rebuy (докуп в фишках)
let players = [
  { name: 'Игрок 1', chips: 1000, rebuy: 0 },
  { name: 'Игрок 2', chips: 1000, rebuy: 0 },
  { name: 'Игрок 3', chips: 1000, rebuy: 0 },
  { name: 'Игрок 4', chips: 1000, rebuy: 0 }
];
const playersList = document.getElementById('playersList');
const addPlayerBtn = document.getElementById('addPlayerBtn');
const playersCountInput = document.getElementById('playersCount');
const startChipsInput = document.getElementById('startChips');
const startMoneyInput = document.getElementById('startMoney');
const computeBtnEl = document.getElementById('computeBtn');
const resetBtnEl = document.getElementById('resetBtn');
const STORAGE_KEY = 'chip_calculator_state_v2';

function getStartChips() {
  return parseInt(startChipsInput.value, 10) || 1000;
}

function addRebuy(idx, amount) {
  if (!amount || amount < 1) return;
  const p = players[idx];
  if (!p) return;
  p.rebuy = (p.rebuy || 0) + amount;
  p.chips = (parseInt(p.chips, 10) || 0) + amount;
  renderPlayers();
  saveState();
}

function renderPlayers() {
  const startChipsVal = getStartChips();
  playersList.innerHTML = '';
  players.forEach((player, idx) => {
    const card = document.createElement('div');
    card.className = 'player-card';
    card.innerHTML = `
      <div class="player-avatar">${(player.name || '').trim()[0] || '?'}</div>
      <input class="player-name" value="${player.name}" data-idx="${idx}" maxlength="20" placeholder="Имя игрока">
      <input class="player-chips" type="number" inputmode="numeric" min="0" value="${player.chips}" data-idx="${idx}">
      <div class="player-rebuy">
        <span class="player-rebuy-custom">
          <input type="number" inputmode="numeric" class="player-rebuy-input" data-idx="${idx}" placeholder="докуп" min="1" aria-label="Докуп в фишках">
          <button type="button" class="player-rebuy-add" data-idx="${idx}" title="Добавить докуп">+</button>
        </span>
      </div>
      <button type="button" class="player-remove" title="Удалить" data-idx="${idx}">&times;</button>
    `;
    playersList.appendChild(card);
  });
}

function saveState() {
  try {
    const state = {
      players,
      startMoney: startMoneyInput.value || '',
      startChips: startChipsInput.value || '',
      playersCount: playersCountInput.value || '',
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      playersCountInput.value = players.length;
      renderPlayers();
      return;
    }
    const data = JSON.parse(raw);
    if (Array.isArray(data.players) && data.players.length) {
      players = data.players.map((p, idx) => ({
        name: (p && typeof p.name === 'string' && p.name.trim()) || `Игрок ${idx + 1}`,
        chips: Number.isFinite(parseInt(p && p.chips)) ? parseInt(p.chips) : 0,
        rebuy: Number.isFinite(parseInt(p && p.rebuy)) && p.rebuy >= 0 ? parseInt(p.rebuy) : 0,
      }));
    }
    if (typeof data.startMoney === 'string') startMoneyInput.value = data.startMoney;
    if (typeof data.startChips === 'string') startChipsInput.value = data.startChips;
    if (data.playersCount != null) {
      playersCountInput.value = String(data.playersCount);
    } else {
      playersCountInput.value = players.length;
    }
    renderPlayers();
  } catch {
    playersCountInput.value = players.length;
    renderPlayers();
  }
}

// События для динамического списка игроков
playersList.addEventListener('input', e => {
  const idx = e.target.dataset.idx;
  if (e.target.classList.contains('player-name')) {
    players[idx].name = e.target.value;
    // Обновляем букву аватара без полной перерисовки и без потери фокуса
    const card = e.target.closest('.player-card');
    if (card) {
      const avatar = card.querySelector('.player-avatar');
      if (avatar) avatar.textContent = (e.target.value || '?').trim().charAt(0) || '?';
    }
    return;
  }
  if (e.target.classList.contains('player-chips')) {
    players[idx].chips = parseInt(e.target.value) || 0;
  }
  saveState();
});

playersList.addEventListener('click', e => {
  const idx = e.target.dataset.idx;
  if (e.target.classList.contains('player-remove') && idx != null) {
    players.splice(parseInt(idx, 10), 1);
    renderPlayers();
    playersCountInput.value = players.length;
    saveState();
    return;
  }
  if (e.target.classList.contains('player-rebuy-add') && idx != null) {
    const card = e.target.closest('.player-card');
    const input = card && card.querySelector('.player-rebuy-input');
    const num = input ? parseInt(input.value, 10) : 0;
    if (num > 0) {
      addRebuy(parseInt(idx, 10), num);
      if (input) input.value = '';
    }
  }
});

playersList.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !e.target.classList.contains('player-rebuy-input')) return;
  const idx = e.target.dataset.idx;
  if (idx == null) return;
  const num = parseInt(e.target.value, 10);
  if (num > 0) {
    addRebuy(parseInt(idx, 10), num);
    e.target.value = '';
  }
});

// Добавить игрока
addPlayerBtn.onclick = () => {
  players.push({ name: `Игрок ${players.length+1}`, chips: getStartChips(), rebuy: 0 });
  renderPlayers();
  playersCountInput.value = players.length;
  saveState();
};

// Синхронизировать количество игроков
playersCountInput.oninput = () => {
  const raw = playersCountInput.value;
  // Разрешаем полностью очистить поле, чтобы ввести новое число
  if (!raw.trim()) {
    return;
  }
  let n = parseInt(raw, 10);
  if (!Number.isFinite(n)) return;
  if (n < 1) n = 1;
  if (n > 12) n = 12;
  playersCountInput.value = String(n);
  while (players.length < n) {
    players.push({
      name: `Игрок ${players.length + 1}`,
      chips: getStartChips(),
      rebuy: 0,
    });
  }
  while (players.length > n) players.pop();
  renderPlayers();
  saveState();
};

// Синхронизировать стартовые фишки (база; докуп сохраняем)
startChipsInput.oninput = () => {
  const base = getStartChips();
  players.forEach(p => {
    p.chips = base + (p.rebuy || 0);
  });
  renderPlayers();
  saveState();
};

// Ограничить поле "Стартовый взнос" только цифрами
startMoneyInput.addEventListener('input', () => {
  const digitsOnly = startMoneyInput.value.replace(/[^\d]/g, '');
  startMoneyInput.value = digitsOnly;
  saveState();
});

function showAlert(message, type) {
  const existing = document.querySelector('.chip-alert');
  if (existing) existing.remove();
  const isSuccess = type === 'success';
  const el = document.createElement('div');
  el.className = 'chip-alert' + (isSuccess ? ' chip-alert--success' : '');
  el.innerHTML = `
    <div class="chip-alert__icon">${isSuccess ? '✓' : '⚠️'}</div>
    <div class="chip-alert__text">${message}</div>
    <button class="chip-alert__close" aria-label="Закрыть">&times;</button>
  `;
  el.querySelector('.chip-alert__close').addEventListener('click', () => el.remove());
  document.body.appendChild(el);
  setTimeout(() => {
    if (el.isConnected) el.remove();
  }, 4000);
}

function buildShareText(items, startMoney, startChips, costPerChip, totalRebuys) {
  const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
  const lines = [];
  lines.push('Расчёт покерной сессии');
  lines.push('');
  items.forEach(i => {
    const deltaText =
      i.delta > 0 ? `(+${money.format(i.delta)} получает)` :
      i.delta < 0 ? `(${money.format(-i.delta)} платит)` :
      `(${money.format(0)})`;
    lines.push(`${i.name || 'Игрок'}: ${money.format(i.refund)} ${deltaText}`);
  });
  lines.push('');
  lines.push(`Стартовый взнос на игрока: ${money.format(startMoney)}`);
  lines.push(`Стартовые фишки: ${startChips}`);
  lines.push(`Стоимость фишки: ${costPerChip.toFixed(2)} ₽`);
  if (totalRebuys > 0) {
    lines.push(`Суммарный докуп в фишках: ${totalRebuys}`);
  }
  return lines.join('\n');
}

// Первичная загрузка состояния
if (playersList && playersCountInput && startChipsInput && startMoneyInput) {
  loadState();
}

if (resetBtnEl) {
  resetBtnEl.addEventListener('click', () => {
    players = [
      { name: 'Игрок 1', chips: getStartChips(), rebuy: 0 },
      { name: 'Игрок 2', chips: getStartChips(), rebuy: 0 },
      { name: 'Игрок 3', chips: getStartChips(), rebuy: 0 },
      { name: 'Игрок 4', chips: getStartChips(), rebuy: 0 },
    ];
    playersCountInput.value = players.length;
    const startMoneyDefault = startMoneyInput.defaultValue || '1000';
    const startChipsDefault = startChipsInput.defaultValue || '1000';
    startMoneyInput.value = startMoneyDefault;
    startChipsInput.value = startChipsDefault;
    // очистить сохранение
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    renderPlayers();
    const resultsEl = document.getElementById('results');
    if (resultsEl) {
      resultsEl.style.display = 'none';
      resultsEl.innerHTML = '';
    }
  });
}

// Кнопка "Рассчитать"
computeBtnEl.onclick = () => {
  const startMoney = parseFloat(startMoneyInput.value || '0');
  const startChips = getStartChips();
  if (!startMoney || !startChips) {
    showAlert('Заполните стартовый взнос и стартовые фишки.');
    return;
  }
  const totalRebuys = players.reduce((s, p) => s + (parseInt(p.rebuy, 10) || 0), 0);
  const totalChipsInPlay = (players.length || 0) * startChips + totalRebuys;
  const totalFinalChips = players.reduce((s, p) => s + (parseInt(p.chips, 10) || 0), 0);
  if (totalFinalChips !== totalChipsInPlay) {
    showAlert(`Сумма фишек (${totalFinalChips}) должна быть равна начальному количеству с учётом докупов (${totalChipsInPlay}).`);
    return;
  }
  const costPerChip = startMoney / startChips;
  const resultsEl = document.getElementById('results');
  resultsEl.style.display = 'block';
  const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
  const items = players.map(p => {
    const chips = parseInt(p.chips, 10) || 0;
    const rebuy = parseInt(p.rebuy, 10) || 0;
    const refund = Math.round(chips * costPerChip);
    const rebuyMoney = Math.round(rebuy * costPerChip);
    const delta = refund - startMoney - rebuyMoney; // + получает, - платит (с учётом докупа)
    return { name: p.name, refund, delta };
  });
  const totalRefund = items.reduce((s, i) => s + i.refund, 0);
  const shareText = buildShareText(items, startMoney, startChips, costPerChip, totalRebuys);
  resultsEl.innerHTML = `
    <h2 class="section-title" style="margin:8px 0 8px; font-size:20px;">Итоговое распределение</h2>
    <div class="result-list">
      ${items.map(i => `
        <div class="result-row">
          <span>${i.name}</span>
          <div>
            <strong>${money.format(i.refund)}</strong>
            <span class="delta ${i.delta>0?'profit':i.delta<0?'loss':'neutral'}">
              ${i.delta>0?`+${money.format(i.delta)} получает`: i.delta<0?`${money.format(-i.delta)} платит` : money.format(0)}
            </span>
          </div>
        </div>
      `).join('')}
    </div>
    <div class="result-total" style="margin-top:8px; opacity:0.9;">Суммарный возврат: <strong>${money.format(totalRefund)}</strong></div>
    <div class="result-meta" style="margin-top:4px; font-size:13px; opacity:0.8;">Стоимость фишки: ${(costPerChip).toFixed(2)} ₽</div>
    <button type="button" class="share-btn" id="shareResultBtn">Поделиться расчётом</button>
  `;
  const shareBtn = document.getElementById('shareResultBtn');
  if (shareBtn) {
    shareBtn.onclick = async () => {
      try {
        if (navigator.share) {
          await navigator.share({ title: 'Расчёт покерной сессии', text: shareText });
          return;
        }
      } catch {
        // если пользователь отменил — просто выходим
        return;
      }
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(shareText);
          showAlert('Текст расчёта скопирован в буфер обмена.', 'success');
        } else {
          throw new Error('no clipboard');
        }
      } catch {
        // самый простой фолбэк
        window.prompt('Скопируйте расчёт:', shareText);
      }
    };
  }
};

