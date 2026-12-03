# План: переписать минимальный `cave` с C на TypeScript (2×45 мин)

Учебный план для самостоятельного порта. Цель — собрать минимальную карту этажа подземелья (`Chunk`, `Square`, доступ по `Loc`) в `src/game/cave/` в стиле уже сделанного `src/game/z/`.

**Upstream:** `vendor/angband/src/cave.h`, `vendor/angband/src/cave.c`, `vendor/angband/src/cave-square.c`, `vendor/angband/src/list-terrain.h` (тег 4.2.5)  
**Цель:** `src/game/cave/types.ts`, `src/game/cave/chunk.ts`, `src/game/cave/index.ts`, `src/game/cave/chunk.test.ts`  
**Что уже сделано:** в `src/game/cave/types.ts` уже есть `FEAT_FLOOR`, `FEAT_WALL`, `FEAT_LESS`, `FEAT_MORE`, `Feat` и `Square`.

---

## 0. Что ты переносишь одной фразой

**Карту одного этажа** — таблицу клеток `squares[y][x]`, как лист Excel:
- `y` — номер строки (сверху вниз, `0 .. height - 1`)
- `x` — номер колонки (слева направо, `0 .. width - 1`)
- внутри ячейки лежит `Square` — сейчас только `{ feat }` (пол, стена или лестница).

На этом этапе **не делаем**: монстров, предметы, свет, ловушки, битовые флаги (`bitflag`), генерацию комнат.

---

## 1. Словарь: C ↔ TypeScript

| Идея | C | TypeScript |
|---|---|---|
| Структура | `struct chunk { ... }` | `type Chunk = { ... }` |
| 2D-массив клеток | `struct square **squares` + `mem_zalloc` | `Square[][]` |
| Координата | `struct loc grid` | `Loc` из `@/game/z` |
| Проверка инварианта | `assert(square_in_bounds(c, grid))` | `if (!squareInBounds(c, grid)) throw new Error(...)` |
| Код типа клетки | `uint8_t feat` (`FEAT_*` из `list-terrain.h`) | `Feat` (`FEAT_FLOOR`, `FEAT_WALL`, …) |
| Освободить память | `cave_free(c)` | **не нужно** — сборщик мусора |

---

## 2. Как устроена таблица `squares[y][x]`

```
        x=0   x=1   x=2   x=3
y=0   [ # ] [ # ] [ # ] [ # ]
y=1   [ # ] [ . ] [ . ] [ # ]
y=2   [ # ] [ . ] [ > ] [ # ]
y=3   [ # ] [ # ] [ # ] [ # ]
```

- Сначала индекс **строки** (`y`), потом **колонки** (`x`): `c.squares[grid.y][grid.x]`.
- В `Loc` порядок полей `(x, y)` — не перепутай при обращении к массиву!
- `Square` и `Chunk` — **мутабельные** (как `Queue`), в отличие от readonly `Loc`. Менять `sq.feat` на месте — нормально.

---

## 3. Слот 1 (45 мин) — Каркас данных (`Chunk` + `caveNew`)

**Цель слота:** описать тип `Chunk` и уметь создавать пустую карту нужного размера.

### Шаг 1.1 — Добавить тип `Chunk` в `src/game/cave/types.ts` (10 мин)

Посмотри `struct chunk` в `vendor/angband/src/cave.h:181`. Из всех полей берём пока только 4:

```ts
export type Chunk = {
  height: number
  width: number
  depth: number
  squares: Square[][]
}
```

### Шаг 1.2 — Написать `caveNew` в `src/game/cave/chunk.ts` (25 мин)

В C: `cave_new(int height, int width)` в `vendor/angband/src/cave.c:344`.  
В TS добавляем `depth` (по умолчанию `1`), чтобы сразу знать номер этажа.

Псевдокод:

```
caveNew(height, width, depth = 1):
  проверить: если height <= 0 или width <= 0 -> throw Error(...)
  squares = []
  для y от 0 до height - 1:
    row = []
    для x от 0 до width - 1:
      положить в row новый объект { feat: FEAT_WALL }
    положить row в squares
  вернуть { height, width, depth, squares }
```

В начало файла не забудь комментарий:
```ts
// port of src/cave.c & src/cave-square.c — minimal chunk and square accessors
```

### Шаг 1.3 — Проверка типов (10 мин)

Запусти:
```bash
npm run typecheck
```
Ошибок нет — Слот 1 готов.

---

## 4. Слот 2 (45 мин) — Доступ к клеткам + тесты

**Цель слота:** читать и менять клетки через функции с проверкой границ (как в `vendor/angband/src/cave-square.c`), а не лазить напрямую в `c.squares[y][x]`.

### Шаг 2.1 — Функции доступа в `src/game/cave/chunk.ts` (20 мин)

Импортируй `type Loc` из `@/game/z` (или `../z`).

#### 1) `squareInBounds(c, grid)` — `cave-square.c:881`
```
вернуть grid.x >= 0 && grid.x < c.width && grid.y >= 0 && grid.y < c.height
```

#### 2) `square(c, grid)` — `cave-square.c:945`
```
если !squareInBounds(c, grid) -> throw new Error('Square out of bounds')
вернуть c.squares[grid.y]![grid.x]!
```
*(Восклицательный знак `!` подсказывает TS strict, что элемент точно существует, раз мы уже проверили границы.)*

#### 3) `squareSetFeat(c, grid, feat)` — `cave-square.c:1189`
```
const sq = square(c, grid)
sq.feat = feat
```
*(Вся побочная логика C про `feat_count`, свет и ловушки пока не нужна.)*

#### 4) Предикаты типа клетки:
- `squareIsFloor(c, grid)` → `square(c, grid).feat === FEAT_FLOOR`
- `squareIsWall(c, grid)` → `square(c, grid).feat === FEAT_WALL`
- `squareIsStairs(c, grid)` → `feat === FEAT_LESS || feat === FEAT_MORE`

### Шаг 2.2 — Экспорт `src/game/cave/index.ts` (5 мин)

Сделай barrel-файл по образцу `src/game/z/index.ts`: экспортируй все `FEAT_*`, типы `Feat`, `Square`, `Chunk` и все функции из `./chunk`.

### Шаг 2.3 — Тесты `src/game/cave/chunk.test.ts` (20 мин)

Импортируй из `@/game/cave` и `loc` из `@/game/z`. Проверь 5 кейсов:

1. `caveNew(5, 8, 1)` — `height === 5`, `width === 8`, `depth === 1`, любая клетка внутри — стена (`squareIsWall`).
2. **Независимость клеток** — меняем `loc(2, 2)` на `FEAT_FLOOR`, проверяем, что `loc(2, 2)` стал полом, а `loc(2, 3)` и `loc(3, 2)` остались стенами.
3. `squareInBounds` — `loc(0, 0)` и `loc(width - 1, height - 1)` дают `true`; `loc(-1, 0)`, `loc(0, -1)`, `loc(width, 0)`, `loc(0, height)` дают `false`.
4. Выход за границы — `square` и `squareSetFeat` с `loc(99, 99)` бросают ошибку (`expect(() => ...).toThrow()`).
5. Предикаты — ставим `FEAT_FLOOR`, `FEAT_WALL`, `FEAT_LESS`, `FEAT_MORE` и проверяем `squareIsFloor`, `squareIsWall`, `squareIsStairs`.

Запусти:
```bash
npm test
npm run typecheck
```

---

## 5. Частые ловушки

1. **`Array(width).fill({ feat: FEAT_WALL })`** — **НИКОГДА так не делай!** Все ячейки строки будут указывать на один объект; изменишь `(1, 0)` — поменяется вся строка. Всегда создавай `{ feat: FEAT_WALL }` внутри цикла.
2. **Перепутать `x` и `y`** — в массиве `squares[y][x]`, а в `loc(x, y)` сначала `x`. На неквадратной карте (например `height = 5, width = 8`) эта ошибка сразу всплывёт — поэтому в тесте бери разные `height` и `width`.
3. **Забыть `noUncheckedIndexedAccess` в TS** — при обращении `c.squares[grid.y][grid.x]` TypeScript может ругаться, что элемент `Square | undefined`. После `if (!squareInBounds(c, grid)) throw ...` используй `c.squares[grid.y]![grid.x]!`.
4. **Не пытаться перенести всё из `cave.h`** — никаких монстров, света и `bitflag` сегодня.

---

## 6. Чеклист «четверг закрыт»

- [ ] `src/game/cave/types.ts` — `FEAT_*`, `Feat`, `Square`, `Chunk`
- [ ] `src/game/cave/chunk.ts` — `caveNew`, `squareInBounds`, `square`, `squareSetFeat`, `squareIsFloor`, `squareIsWall`, `squareIsStairs`
- [ ] `src/game/cave/index.ts` — реэкспорт всего выше
- [ ] `src/game/cave/chunk.test.ts` — все 5 сценариев зелёные
- [ ] `npm test` и `npm run typecheck` без ошибок
- [ ] Коммит, например: `Add minimal cave chunk and square accessors`
- [ ] На сервере в `parity-board`: обновить статус `cave` → `partial` и заметку

---

## 7. Шпаргалка соответствия имён

| C (`cave.h` / `cave.c` / `cave-square.c`) | TypeScript |
|---|---|
| `struct square` | `type Square` |
| `struct chunk` | `type Chunk` |
| `FEAT_FLOOR` / `FEAT_LESS` / `FEAT_MORE` | те же имена (+ упрощённый `FEAT_WALL`) |
| `cave_new(h, w)` | `caveNew(height, width, depth?)` |
| `square_in_bounds(c, grid)` | `squareInBounds(c, grid)` |
| `square(c, grid)` | `square(c, grid)` |
| `square_set_feat(c, grid, feat)` | `squareSetFeat(c, grid, feat)` |
| `square_isfloor(c, grid)` | `squareIsFloor(c, grid)` |
| `square_isstairs(c, grid)` | `squareIsStairs(c, grid)` |
| `assert(...)` | `throw new Error(...)` |
