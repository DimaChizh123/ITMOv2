# Sudoku Run Log — Frontend

Фронтенд на **React + TypeScript + Vite** с библиотекой компонентов **Material UI (MUI)** для журнала сыгранных партий судоку.

## Стек и дизайн-система
- **UI-библиотека:** Material UI (`@mui/material`) — переиспользуются готовые `AppBar`, `Paper`, `Card`, `TextField`, `Button`, `Chip`, `Alert`, `Dialog`, `Snackbar`, `CircularProgress`.
- **Единая тема:** цвета, типографика, отступы (`spacing: 8`), скругления и видимый индикатор фокуса (`focus-visible`) заданы в `src/theme.ts`.
- **Тесты:** Vitest + React Testing Library + `@testing-library/user-event` + MSW.

## Установка и запуск

1. Запустите бэкенд (в первом терминале):
```bash
cd ../backend
npm start
```
API доступен по адресу `http://127.0.0.1:3001`.

2. Установите зависимости и запустите фронтенд (во втором терминале):
```bash
cd ../frontend
npm install
npm run dev
```
Приложение откроется на `http://localhost:5173` (запросы на `/api` проксируются на `http://127.0.0.1:3001`).

## Скрипты
- `npm run dev` — локальный запуск приложения
- `npm run build` — проверка типов (`tsc --noEmit`) и production-сборка
- `npm run preview` — предпросмотр собранного приложения
- `npm test` — запуск всех клиентских тестов (Vitest)
