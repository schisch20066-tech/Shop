function dashboard(status, orders) {
  const rows = orders.map(order => `
    <tr>
      <td>№ ${order.id}</td>
      <td>${new Date(order.created_at.replace(' ', 'T') + 'Z').toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' })}</td>
      <td>${order.quantity}</td>
      <td>${order.total.toLocaleString('ru-RU')} ₽</td>
    </tr>`).join('');

  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Точка ввода · Бэкенд</title>
  <link rel="stylesheet" href="/style.css">
  <style>
    .panel { margin-bottom: 20px; overflow-x: auto; }
    table { border-collapse: collapse; width: 100%; margin-top: 16px; }
    th, td { padding: 12px 8px; border-bottom: 1px solid #ddd; text-align: left; }
    .links { display: flex; flex-wrap: wrap; gap: 16px; }
  </style>
</head>
<body>
  <header><nav><a href="/" class="brand">Точка ввода<span>.</span></a><a href="/">В магазин</a></nav></header>
  <main>
    <h1>Панель сервера</h1>
    <section class="panel">
      <h2>Cloudflare Workers и D1 работают</h2>
      <p>Товаров в базе · ${status.products} &nbsp; Заказов · ${status.orders}</p>
      <div class="links">
        <a href="/api/health">Состояние сервера</a>
        <a href="/api/products">Товары в JSON</a>
        <a href="/api/orders">Последние заказы в JSON</a>
      </div>
    </section>
    <section class="panel">
      <div class="buy"><h2>Последние 20 заказов</h2><a href="/backend">Обновить</a></div>
      ${rows ? '<table><thead><tr><th>Заказ</th><th>Дата и время (МСК)</th><th>Шт.</th><th>Сумма</th></tr></thead><tbody>' + rows + '</tbody></table>' : '<p>Здесь появится первый оформленный заказ.</p>'}
    </section>
  </main>
</body>
</html>`;
}

