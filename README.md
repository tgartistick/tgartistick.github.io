# artistick — переходник

Мрачный персональный сайт-переходник для **artistick**: двери в Telegram, короткий манифест с терминалом и один трек на репите.

> HATE PEOPLE ♥ LOVE LARP

## Что внутри

- **Сразу открывается сайт** — без экрана входа и кнопки «войти». Музыка пробует запуститься сразу; если браузер запрещает автоплей, трек стартует сам при первом клике / тапе / нажатии клавиши (об этом на пару секунд сообщает подсказка внизу).
- **Музыка** — `Ascend, decaying — Tuesday (Sinister Larp – Sped Up)`, зациклена, играет на фоне. Сжатый mp3 (192 kbps) лежит в `assets/audio/`.
- **Плеер** — мини-плеер внизу экрана + большой плеер в секции с якорем `#track`: play/pause, перемотка, громкость, mute, рестарт, крутящаяся пластинка и живой визуализатор на Web Audio.
- **01 // Переходник** — карточки [t.me/artistickperehod](https://t.me/artistickperehod) и [t.me/artlstlck](https://t.me/artlstlck).
- **02 // Манифест** — заголовок с восьмиконечной звездой (инлайн-SVG в цвет сайта), полароид с твоим скриншотом (`HATE PEOPLE / LOVE LARP`), короткий текст «Без лишних слов.» и **терминал**: `whoami`, `ls`, `stats`, `mood`.
- **Плеер-секция** (без заголовка) — большой плеер с треком.
- **Картинки по сайту** (без отдельных стен): жуткие пиксельные глаза — тапа-фотка в hero (на десктопе слева, на узких экранах под статусом), «ВАС ЗАМЕТИЛИ» — мерцающая надпись в подвале над большим ARTISTICK.
- **Мелочи** — кликабельный статус-чип, бегущие строки, шум/сканлайны/виньетка, пепел на фоне, кастомный курсор, счётчик твоих заходов (локально, без аналитики).
- **Клавиатура** — `Space` — play/pause, `M` — mute.
- **Адаптив** — проверено на 1440, 1024, 768, 420, 390, 360 и 320 px; уважает `prefers-reduced-motion`.
- **Без сборки и зависимостей** — чистые HTML/CSS/JS, все пути относительные (работает и в `user.github.io`, и в `user.github.io/repo/`).

## Структура

```
index.html                  разметка и весь текст
css/style.css               стили и анимации
js/main.js                  звук, визуализатор, эффекты
assets/
  audio/tuesday-sinister-larp-sped-up.mp3
  img/avatar.jpg                       аватарка artistick (жёлтый смайл)
  img/artistick-logo-bright.jpg        аватарка переходника (осветлённая)
  img/hate-people-love-larp.png        полароид из манифеста
  img/eyes.jpg                         пиксельные глаза в hero
  img/vas-zametili.jpg                 «ВАС ЗАМЕТИЛИ» в подвале
  gifs/grunge_smiley.gif               маленький стикер в hero
.nojekyll                   чтобы GitHub Pages ничего не фильтровал
```

## Локальный просмотр

```powershell
cd путь\к\папке\сайта
python -m http.server 8080
# открыть http://localhost:8080
```

> Перемотка аудио работает на хостинге с поддержкой HTTP Range (GitHub Pages поддерживает). Встроенный `python -m http.server` Range не умеет, поэтому локально перемотка может не срабатывать — это ограничение сервера, а не сайта.

## Как выложить на GitHub Pages

1. Создай на GitHub репозиторий **`<твой-ник>.github.io`** (тогда сайт откроется по адресу `https://<твой-ник>.github.io/`) или любой другой, например `artistick` (тогда адрес будет `https://<твой-ник>.github.io/artistick/`).
2. Запушь содержимое этой папки в ветку `main`:
   ```powershell
   git remote add origin https://github.com/<твой-ник>/<репозиторий>.git
   git push -u origin main
   ```
3. В репозитории: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `/ (root)` → Save**.
4. Через минуту-две сайт будет доступен. Если меняешь контент — просто коммить и пушь, Pages обновится сам.

## Что легко поменять

- **Ссылки и тексты** — в `index.html` (ссылки `https://t.me/...` встречаются в hero, карточках и подвале).
- **Цвета и шрифты** — CSS-переменные в начале `css/style.css` (`--red`, `--ink`, `--bg`, `--display`, `--mono`, `--hand`).
- **Статусы в чипе** — массив `statuses` в `js/main.js`.
- **Стикер в hero** — файл `assets/gifs/grunge_smiley.gif`.
- **Автозапуск музыки** — функции `startAudio`, `onFirstGesture` в `js/main.js`.

## Кредиты

- Музыка: **Ascend, decaying — Tuesday (Sinister Larp – Sped Up)** (файл предоставлен владельцем сайта).
- Стикер: [GIPHY](https://giphy.com).
- Шрифты: Google Fonts — Unbounded, JetBrains Mono, Caveat.

---

© 2026 artistick
