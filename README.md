# Infernum: Boss Rush

Браузерная 2D bullet-hell игра в формате **Boss Rush + прогрессия**, вдохновлённая **Terraria Calamity Infernum Mode**.

> **Дисклеймер:** Неофициальный фан-проект. Весь код, процедурная векторно-неоновая графика и синтезированный WebAudio-звук созданы с нуля. Проект не связан с Re-Logic, Calamity Mod Team или Infernum Team.
>
> **Disclaimer:** Unofficial fan project. All code, procedural graphics, and synthesized WebAudio are original. Not affiliated with Re-Logic, Calamity Mod Team, or Infernum Team.

## Особенности
- **15 ключевых боссов Infernum** по порядку прогрессии (Pre-Hardmode → Hardmode → Post-Moon Lord): Desert Scourge, Eye of Cthulhu, Skeletron, Wall of Flesh, The Destroyer, The Twins, Skeletron Prime, Calamitas Clone, Lunatic Cultist, Moon Lord, Providence, Devourer of Gods, Yharon, Exo Mechs (с выбором первого меха Дрейдона) и Supreme Calamitas.
- **Механики Calamity & Infernum:** фазы по порогам HP, телеграфы атак, лучи-deathray, сегментированные черви, портальные рывки DoG, возрождение Yharon, коробка-арена и Desperation-фазы, Адреналин, Ярость, крылья и рывки с кадрами неуязвимости.
- **Прогрессия:** победы открывают следующих боссов, новое оружие 4 классов и 24 аксессуара (до 6 слотов); сохранения в `localStorage` (статистика попыток, лучшее время, No-Hit).
- **RU / EN** интерфейс, **сенсорное управление** (виртуальный стик + кнопки действий), настройки хитбокса и снижения вспышек.
- **Стек:** TypeScript, Vite, PixiJS v8 (WebGL), WebAudio API, Vitest.

## Управление
- `W A S D` / Стрелки — движение
- `Space` / `W` — прыжок и полёт (полёт открывается при экипировке крыльев)
- `Shift` / двойное `A`/`D` / `ПКМ` — рывок с i-frames (открывается при экипировке щита)
- `ЛКМ` — огонь в сторону курсора
- `Q` / `B` — Адреналин · `E` / `V` — Ярость · `H` — Зелье лечения
- `Esc` — пауза · `R` — мгновенный рестарт · `F3` — debug-панель (хитбоксы, текущая атака, переход по фазам)

## Запуск локально
```bash
npm install
npm run dev
```

## Тесты и сборка
```bash
npm run typecheck
npm test
npm run build
```