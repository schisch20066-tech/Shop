Фронтенд : https://practice-shop.web-lab-7426.workers.dev/
Бэкенд : https://practice-shop.web-lab-7426.workers.dev/backend
База данных : https://practice-shop.web-lab-7426.workers.dev/database

исходный код:
| Путь | Назначение |
| `source/client/index.html`, `style.css`, `app.js` | Разметка, оформление, фильтры, корзина и отправка заказа |
| `source/client/images/`, `source/client/products.js` | Изображения и каталог для локального предпросмотра |
| `source/server/worker.js` | Обработка HTTP-запросов, расчёт стоимости и сохранение заказа в D1 |
| `source/server/dashboard.js`, `source/server/viewer.js` | Панель сервера и интерфейс просмотра таблиц |
| `source/server/schema.sql`, `source/server/products.json` | Структура базы, ключи и начальные данные каталога |
| `source/build.mjs`, `Cloudflare.txt` | Скрипт сборки и готовый код для публикации в Cloudflare Workers |
