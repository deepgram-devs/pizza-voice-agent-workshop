// DOM manipulation for Pizza Palace UI

const menuContainer = document.getElementById('menuContainer');
const orderContainer = document.getElementById('orderContainer');
const orderTotalEl = document.getElementById('orderTotal');
const totalAmountEl = document.getElementById('totalAmount');
const debugLog = document.getElementById('debugLog');
const statusDot = document.getElementById('statusIndicator');
const statusText = document.getElementById('statusText');
const primaryBtn = document.getElementById('primaryBtn');
const primaryBtnLabel = primaryBtn.querySelector('.primary-btn-label');

// Render the menu from MENU data
export function renderMenu(menu) {
  menuContainer.innerHTML = '';

  const categories = [
    { key: 'pizzas', label: 'Pizzas' },
    { key: 'sides', label: 'Sides' },
    { key: 'drinks', label: 'Drinks' },
  ];

  for (const { key, label } of categories) {
    const items = menu[key];
    if (!items || items.length === 0) continue;

    const catEl = document.createElement('div');
    catEl.className = 'menu-category';
    catEl.innerHTML = `<h3>${label}</h3>`;

    for (const item of items) {
      const itemEl = document.createElement('div');
      itemEl.className = 'menu-item';
      itemEl.innerHTML = `
        <div>
          <div class="menu-item-name">${item.name}</div>
          ${item.description ? `<div class="menu-item-desc">${item.description}</div>` : ''}
        </div>
        <div class="menu-item-price">$${item.price.toFixed(2)}</div>
      `;
      catEl.appendChild(itemEl);
    }

    menuContainer.appendChild(catEl);
  }
}

// Update the order display
export function updateOrderUI(orderItems, total) {
  if (orderItems.length === 0) {
    orderContainer.innerHTML = '<p class="empty-order">Your order is empty. Start talking to order!</p>';
    orderTotalEl.style.display = 'none';
    return;
  }

  orderContainer.innerHTML = '';
  for (const item of orderItems) {
    const el = document.createElement('div');
    el.className = 'order-item';
    el.innerHTML = `
      <div class="order-item-info">
        <span class="order-item-qty">${item.quantity}x</span>
        <span>${item.name}</span>
      </div>
      <span class="order-item-price">$${(item.price * item.quantity).toFixed(2)}</span>
    `;
    orderContainer.appendChild(el);
  }

  totalAmountEl.textContent = `$${total.toFixed(2)}`;
  orderTotalEl.style.display = 'flex';
}

// Update connection status indicator
const STATUS_CONFIG = {
  disconnected: { label: 'Disconnected', css: 'disconnected' },
  connecting: { label: 'Connecting...', css: 'connecting' },
  configuring: { label: 'Configuring...', css: 'connecting' },
  connected: { label: 'Connected', css: 'connected' },
  error: { label: 'Error', css: 'error' },
};

export function updateStatus(state) {
  const config = STATUS_CONFIG[state] || STATUS_CONFIG.disconnected;
  statusDot.className = `status-dot ${config.css}`;
  statusDot.title = config.label;
  statusText.textContent = config.label;
}

// Add a message to the debug/event log
export function addDebugMessage(tag, text) {
  const entry = document.createElement('div');
  entry.className = 'debug-entry';
  entry.innerHTML = `<span class="tag ${tag}">[${tag}]</span>${escapeHtml(text)}`;
  debugLog.appendChild(entry);
  debugLog.scrollTop = debugLog.scrollHeight;
}

// --- Primary button state management ---
// States: disconnected, connecting, listening, muted

export function setPrimaryButtonState(btnState) {
  // Remove all state classes
  primaryBtn.className = 'primary-btn';

  switch (btnState) {
    case 'disconnected':
      primaryBtn.classList.add('state-disconnected');
      primaryBtnLabel.textContent = 'Connect';
      break;
    case 'connecting':
      primaryBtn.classList.add('state-connecting');
      primaryBtnLabel.textContent = 'Connecting...';
      break;
    case 'listening':
      primaryBtn.classList.add('state-listening');
      primaryBtnLabel.textContent = 'Listening';
      break;
    case 'muted':
      primaryBtn.classList.add('state-muted');
      primaryBtnLabel.textContent = 'Muted';
      break;
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
