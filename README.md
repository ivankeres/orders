# CraftBook — учёт заказов мастера

PWA для мастеров-ремесленников: товары, клиенты, заказы со скидками, чеки (PDF/share/печать), дашборд продаж. Всё хранится локально (IndexedDB), работает оффлайн.

**Стек:** React 18 + TS, Vite, CSS Modules, React Router 6, Zustand, idb, Chart.js, jsPDF + html2canvas, react-hook-form + zod, date-fns, vite-plugin-pwa, Vitest, Playwright.

## Команды
| Команда | Что делает |
|---|---|
| `npm run dev` | dev-сервер (+ демо-данные при первом запуске, песочница UI: `/_sandbox`) |
| `npm run lint` / `npx tsc --noEmit` | ESLint (в т.ч. границы слоёв) / типы |
| `npm test` | юнит- и компонентные тесты (Vitest, fake-indexeddb) |
| `npm run e2e` | E2E (Playwright, против production-сборки). Нужен браузер: `npx playwright install chromium` или `PW_CHANNEL=chrome npm run e2e` |
| `npm run build` / `npm run preview` | сборка (tsc + vite + service worker) / просмотр dist |

## Структура
`src/shared` (ui, lib, hooks, i18n, types) → `src/store` (IndexedDB-репозитории, Zustand) → `entities` → `features` → `widgets` → `pages` → `app`. Слой импортирует только нижние — проверяет ESLint (`no-restricted-imports`).

## Решения и отклонения от ТЗ
См. [SPEC.md](SPEC.md).

## Ручная проверка оффлайна
1. `npm run build && npm run preview`, открыть в Chrome, дождаться установки SW.
2. DevTools → Network → Offline, перезагрузить: приложение и данные на месте; заказ создаётся.

## Не проверено автоматически
Lighthouse (PWA/A11y/Performance), адаптив 360–1440 px, установка PWA на устройство — проверить вручную.
