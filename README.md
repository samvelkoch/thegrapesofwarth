# Гроздья гнева — дневник чтения

Читательский спутник к роману Джона Стейнбека «Гроздья гнева» (1939, рус. перевод Н. Волжиной): главы, цитаты, контекст эпохи, смыслы, герои и сюжет. Дневник доведён до конца романа: все 30 глав.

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
| `tools/maps/build.mjs` | Рисует карты `img/map-ok.svg`, `img/map-66.svg`, `img/map-ca.svg` из `data.json → maps` |

## data.json

- `book` — всего глав (`total: 30`), подписи типов глав (`kinds`), классы групп героев и линий хронологии.
- `current` — граница спойлеров (`ch`, `note`, `pct`).
- `chapters` — `n`, `kind` (`inter` — интерлюдия, `joad` — глава о Джоудах), `title`, `summary`.
- `quotes` — `ch`, `themes`, `text` (дословно), `context`, `comment`, `ord` (позиция в тексте).
- `context`, `meanings`, `cast`, `profiles`, `storylines`, `timeline`, `history`, `world`, `maps`, `ideas`, `debates`, `questions`, `journal`, `log`.
- Картинки: `world[].items[].img = {url? | file?, q, cap, credit}`. Если ни `url`, ни `file` не заданы или файл не скачался, скрипт ищет на Commons по `q` и берёт самый релевантный результат ≥ 600 px. Проверяйте картинки глазами и вписывайте лучший `file`/`url`.

## Деплой

Как в «Эдеме»: GitHub Pages → **Deploy from a branch → `main` / (root)**. Сайт — статические файлы, сборки нет.

Картинки лежат в репозитории (`img/w` — ч/б превью, `img/w/full` — для просмотра). Их качает `.github/workflows/images.yml` (`tools/fetch_images.py`) при каждом изменении `data.json` в `main` или в ветке `site-*` и коммитит в ту же ветку. Принцип: **качество важнее лицензии** (проект личный). Источник: `img.url` (любой сайт), `img.file` (Commons) или поиск по `img.q`; кандидаты поиска печатаются в лог.

Локально: `python3 -m http.server` и http://localhost:8000.

После правок `app.js` / `style.css` увеличивай `?v=N` в `index.html`.

## Как обновлять

Читатель говорит «дочитал главу N» → прочитать только новые главы → обновить все разделы `data.json`, сдвинуть `current` → проверить старые записи на «пока не сказано» → запись в `log` → PR.
