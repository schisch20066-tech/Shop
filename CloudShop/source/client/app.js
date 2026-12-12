const byId = id => document.getElementById(id);
const money = amount => amount.toLocaleString('ru-RU') + ' ₽';
const storageKey = 'practice-shop-cart-v1';
const category = byId('category');
const minimum = byId('minimum');
const maximum = byId('maximum');
const form = byId('order');
const cart = new Map();
let products = previewProducts;
let preview = true;
let sending = false;

function element(tag, text, className = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function photo(product) {
  const img = document.createElement('img');
  img.src = 'images/' + product.id + '.webp';
  img.alt = product.name;
  return img;
}

function button(label, action, className = '', description = label) {
  const node = element('button', label, className);
  node.type = 'button';
  node.setAttribute('aria-label', description);
  node.onclick = action;
  return node;
}

function buildCatalog() {
  for (const name of new Set(products.map(product => product.category))) {
    category.add(new Option(name, name));
  }
  for (const product of products) {
    const card = document.createElement('article');
    const buy = element('div', '', 'buy');
    const add = button('В корзину', () => changeQuantity(product.id, 1));
    buy.append(element('strong', money(product.price)), add);
    card.append(photo(product), element('h2', product.name), element('p', product.details), buy);
    byId('grid').append(card);
    product.card = card;
    product.add = add;
  }
}

function matchesCategory(product) {
  return !category.value || product.category === category.value;
}

function filterCatalog() {
  const lower = minimum.value === '' ? 0 : Number(minimum.value);
  const upper = maximum.value === '' ? Infinity : Number(maximum.value);
  const invalid = !minimum.validity.valid || !maximum.validity.valid || lower > upper;
  let count = 0;
  for (const product of products) {
    product.card.hidden = invalid || !matchesCategory(product) || product.price < lower || product.price > upper;
    if (!product.card.hidden) count++;
  }
  let message = count ? 'Найдено товаров: ' + count : 'Нет товаров в этом диапазоне цен.';
  if (invalid) message = 'Укажите целые суммы. Минимальная цена должна быть не выше максимальной.';
  byId('results').textContent = message;
}

function resetPrices() {
  const prices = products.filter(matchesCategory).map(product => product.price);
  minimum.value = maximum.value = '';
  minimum.placeholder = prices.length ? 'от ' + Math.min(...prices).toLocaleString('ru-RU') : 'от';
  maximum.placeholder = prices.length ? 'до ' + Math.max(...prices).toLocaleString('ru-RU') : 'до';
  filterCatalog();
}

function saveCart() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(cart)));
  } catch {
    // Без доступа к хранилищу корзина работает до закрытия страницы.
  }
}

function changeQuantity(id, delta) {
  if (sending) return;
  const quantity = (cart.get(id) || 0) + delta;
  if (quantity > 0) cart.set(id, quantity);
  else cart.delete(id);
  saveCart();
  renderCart();
}

function renderCart() {
  const items = byId('items');
  items.replaceChildren();
  byId('summary').replaceChildren();
  let total = 0;
  let count = 0;
  for (const product of products) {
    const { id, name, price } = product;
    const quantity = cart.get(id);
    product.add.textContent = quantity ? 'В корзине: ' + quantity + ' +' : 'В корзину';
    product.add.setAttribute('aria-label', 'Добавить в корзину: ' + name);
    if (!quantity) continue;
    const subtotal = price * quantity;
    total += subtotal;
    count += quantity;
    const line = element('div', '', 'line');
    const controls = element('div', '', 'controls');
    controls.append(
      button('−', () => changeQuantity(id, -1), 'light', 'Уменьшить количество: ' + name),
      element('b', quantity),
      button('+', () => changeQuantity(id, 1), 'light', 'Увеличить количество: ' + name)
    );
    line.append(photo(product), element('h2', name), controls, element('strong', money(subtotal)),
      button('×', () => changeQuantity(id, -quantity), 'light', 'Удалить: ' + name));
    items.append(line);
    byId('summary').append(element('p', name + ' · ' + quantity + ' × ' + money(price)));
  }
  byId('count').textContent = count;
  byId('units').textContent = 'Количество: ' + count + ' шт.';
  byId('empty').hidden = count > 0;
  byId('basket').hidden = !count;
  byId('total').textContent = byId('due').textContent = money(total);
}

function showPage() {
  const pages = ['catalog', 'cart', 'checkout', 'success'];
  let page = location.hash.slice(1);
  if (!pages.includes(page)) page = 'catalog';
  if (page === 'checkout' && !cart.size) page = 'cart';
  if (page === 'success' && !byId('receipt').textContent) page = 'catalog';
  for (const id of pages) byId(id).hidden = id !== page;
  document.title = 'Точка ввода · ' + byId(page).querySelector('h1').textContent;
  window.scrollTo(0, 0);
}

async function submitOrder(event) {
  event.preventDefault();
  if (sending || preview || !cart.size) return;
  const customer = form.elements.customer.value.trim();
  const phone = form.elements.phone.value.trim();
  const digits = phone.replace(/\D/g, '');
  if (!customer || !/^\+?[0-9 ()-]+$/.test(phone) || digits.length < 10 || digits.length > 15) {
    byId('error').textContent = 'Укажите имя и телефон из 10–15 цифр.';
    return;
  }
  sending = true;
  byId('submit').disabled = true;
  byId('error').textContent = 'Сохраняем заказ…';
  try {
    const items = Array.from(cart, ([id, quantity]) => ({ id, quantity }));
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, pickup: { customer, phone } })
    });
    const result = await response.json();
    if (!response.ok) {
      byId('error').textContent = result.error;
      return;
    }
    byId('receipt').textContent = 'Заказ №' + result.id + ' принят';
    byId('payment').textContent = 'К оплате при самовывозе ' + money(result.total) + '. Сохраните номер заказа.';
    byId('error').textContent = '';
    cart.clear();
    saveCart();
    renderCart();
    form.reset();
    location.hash = 'success';
  } catch {
    byId('error').textContent = 'Подтверждение не получено. Перед повтором проверьте заказ в базе.';
  } finally {
    sending = false;
    byId('submit').disabled = false;
  }
}

async function start() {
  if (location.protocol !== 'file:') {
    try {
      const response = await fetch('/api/products', { cache: 'no-store' });
      const rows = await response.json();
      if (response.ok && Array.isArray(rows)) {
        products = rows;
        preview = false;
      }
    } catch {
      // Статический сервер может отдавать только файлы витрины.
    }
  }
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey)) || {};
    for (const { id } of products) {
      if (Number.isSafeInteger(saved[id]) && saved[id] > 0) cart.set(id, saved[id]);
    }
  } catch {
    cart.clear();
  }
  byId('preview').hidden = !preview;
  byId('submit').hidden = preview;
  buildCatalog();
  resetPrices();
  renderCart();
  showPage();
  window.addEventListener('hashchange', showPage);
  category.onchange = resetPrices;
  minimum.oninput = maximum.oninput = filterCatalog;
  byId('filters').onsubmit = event => event.preventDefault();
  byId('filters').onreset = event => {
    event.preventDefault();
    category.value = '';
    resetPrices();
  };
  form.onsubmit = submitOrder;
}

start();
