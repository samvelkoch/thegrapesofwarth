# Гроздья гнева — дневник чтения

Читательский спутник к роману Джона Стейнбека «Гроздья гнева» (1939, рус. перевод Н. Волжиной): главы, цитаты, контекст эпохи, смыслы, герои и сюжет. Строго без спойлеров: только прочитанное (сейчас — главы 1–5).

Сайт: https://samvelkoch.github.io/thegrapesofwarth/

Сделан по методу и на движке дневника [«К востоку от Эдема»](https://github.com/samvelkoch/eastofeden) ([«Как это сделано»](https://samvelkoch.github.io/eastofeden/method.html)).

## Устройство

| Файл | Что внутри |
| --- | --- |
| `index.html` | Разметка: шапка, экраны, таб-бар, блок «Семья Джоудов» |
| `style.css`, `theme.js` | Монохромные темы (светлая, сепия, серая, тёмная, ночная сепия) |
| `app.js` | Рендер всех экранов из `data.json`, маршруты `#ch-N`, `#quotes`, `#meanings`, `#people`, `#p-id`, `#story`, `#journal`, `#world` |
| `data.json` | Весь контент дневника |
| `tools/fetch_images.py` | Скачивает картинки с Wikimedia Commons в `img/w` (запускается в Actions) |
| `tools/maps/build.mjs` | Рисует `img/map-ok.svg` из `data.json → maps` |

## data.json

- `book` — всего глав (`total: 30`), подписи типов глав (`kinds`), классы групп героев и линий хронологии.
- `current` — граница спойлеров (`ch`, `note`, `pct`).
- `chapters` — `n`, `kind` (`inter` — интерлюдия, `joad` — глава о Джоудах), `title`, `summary`.
- `quotes` — `ch`, `themes`, `text` (дословно), `context`, `comment`, `ord` (позиция в тексте).
- `context`, `meanings`, `cast`, `profiles`, `storylines`, `timeline`, `history`, `world`, `maps`, `ideas`, `debates`, `questions`, `journal`, `log`.
- Картинки: `world[].items[].img = {file?, q, cap, credit}`. Если `file` не задан или не скачался, скрипт ищет на Commons по `q` и берёт первый файл со свободной лицензией. Проверяйте лог workflow.

## Деплой

`.github/workflows/pages.yml`: на каждый push в `main` качает картинки, коммитит их и выкладывает сайт на GitHub Pages. В настройках репозитория: **Settings → Pages → Source: GitHub Actions**.

Локально: `python3 -m http.server` и http://localhost:8000.

После правок `app.js` / `style.css` увеличивай `?v=N` в `index.html`.

## Как обновлять

Читатель говорит «дочитал главу N» → прочитать только новые главы → обновить все разделы `data.json`, сдвинуть `current` → проверить старые записи на «пока не сказано» → запись в `log` → PR.
