<div align="center">

<img src="src-tauri/icons/128x128@2x.png" alt="GWD Transit Logo" width="96" height="96" />

# GWD Transit

**Локальный транспортный мост и генератор контекста для работы с ИИ-агентами и распределёнными рабочими станциями**

[![Version](https://img.shields.io/badge/version-2.0.0-0A3222?style=for-the-badge&labelColor=1C1C1E)](https://github.com/staerput-creator/gwd-transit/releases)
[![Tauri v2](https://img.shields.io/badge/Tauri-v2-B89047?style=for-the-badge&logo=tauri&logoColor=white&labelColor=1C1C1E)](https://v2.tauri.app/)
[![Rust](https://img.shields.io/badge/Backend-Rust-dea584?style=for-the-badge&logo=rust&logoColor=white&labelColor=1C1C1E)](https://www.rust-lang.org/)
[![React](https://img.shields.io/badge/Frontend-React_18-61DAFB?style=for-the-badge&logo=react&logoColor=black&labelColor=1C1C1E)](https://react.dev/)
[![Platforms](https://img.shields.io/badge/OS-Windows_%7C_Linux_(Zorin_/_Ubuntu)-0A3222?style=for-the-badge&labelColor=1C1C1E)](https://github.com/staerput-creator/gwd-transit/releases)

</div>

---

## О проекте

**GWD Transit** (`com.gwd.transit`) — нативное десктопное приложение в эстетике *Emerald & Dark Glass*, созданное для разработчиков и инженеров, которым нужно быстро, безопасно и без рутины передавать чистый исходный код между локальным ПК, облачным хранилищем (Google Диск) и облачными ИИ-ассистентами.

> **Главная идея:** вы работаете только с кодом и логикой — всё рутинное сканирование файлов, фильтрацию системного мусора, упаковку контекста для нейросети и синхронизацию между машинами приложение берёт на себя в один клик.

---

## Скриншоты интерфейса

> *Чтобы отобразить живые скриншоты после пуша, поместите изображения в папку `docs/screenshots/`.*

<div align="center">
  <img src="docs/screenshots/main-workspace.png" alt="Главное рабочее пространство GWD Transit" width="100%" />
  <p><em>Главное рабочее пространство: стеклянный сайдбар профилей, пайплайн Push / Pull / Deploy и сворачиваемый терминал</em></p>
</div>

<br />

| Встроенный проводник Google Диска | Просмотр Git Diff и контроль изменений |
| :---: | :---: |
| <img src="docs/screenshots/drive-explorer.png" alt="Проводник Google Диска" width="100%" /> | <img src="docs/screenshots/git-diff.png" alt="Git Diff Viewer" width="100%" /> |
| *Авторизация Google OAuth во встроенном окне, навигация и создание папок* | *Цветной просмотр изменений перед коммитом или откатом* |

---

## Какие проблемы решает GWD Transit

```mermaid
flowchart LR
    A[Локальный проект<br/>Windows / Zorin OS] -->|1. AST-карта + Строгий фильтр| B[Чистый исходный код<br/>+ PROJECT_MAP.md<br/>+ PROJECT_SNAPSHOT.txt]
    B -->|2a. rclone Cloud Sync| C[(Google Диск<br/>current/ & incoming/)]
    B -->|2b. Офлайн ZIP-архив| D[Архив для чата / почты]
    C --> E[Облачный ИИ-агент<br/>или вторая рабочая станция]
    D --> E
    E -->|Готовые правки| F[Безопасный Pull + Git Diff]
    F --> A
```

1. **Безопасный мост для изолированных ИИ-чатов и закрытых контуров**
   Облачные веб-агенты не имеют прямого доступа к локальной файловой системе и терминалу, а корпоративные или сетевые ограничения часто мешают прямому доступу к Git-серверам с рабочей машины. GWD Transit превращает Google Диск или чистый ZIP-архив в надёжный двусторонний буфер обмена (`current/` → на диск, `incoming/` → в проект).
2. **Нулевой риск утечки секретов и гигабайтов зависимостей**
   Встроенный генератор `.buffer_filter` (режим *Strict Source*) на уровне белых и чёрных списков отсекает системные каталоги всех популярных языков (`node_modules`, `.venv`, `venv`, `__pycache__`, `target`, `dist`, `build`, `.next`, `.git`), ключи и переменные окружения (`.env*`, `*.pem`, `*.key`), а также локальные базы данных (`*.db`, `*.sqlite*`).
3. **Умное сжатие контекста для LLM без засорения Git**
   При каждой синхронизации или упаковке в ZIP Rust-движок автоматически строит структурную карту проекта (`PROJECT_MAP.md` с сигнатурами функций, классов и последними коммитами) и единый снимок кода (`PROJECT_SNAPSHOT.txt`) в системном кэше (`<config_dir>/gwd-transit/tmp/`), оставляя рабочий репозиторий абсолютно чистым.
4. **Бесшовная работа между Windows и Linux (Zorin OS / Ubuntu)**
   Профили хранятся в нативной директории ОС (`~/.config/gwd-transit/projects.json` на Linux и `%APPDATA%\gwd-transit\projects.json` на Windows), тильда `~` и пути виртуальных окружений определяются автоматически, а импорт из ZIP перепривязывает путь проекта под текущую операционную систему.

---

## Ключевые возможности

### Встроенный браузер и проводник Google Диска
- **OAuth-авторизация без ручной возни с консолью:** запуск `rclone config create` с автоматическим открытием окна входа Google прямо внутри приложения (`gdrive-auth`).
- **Визуальный менеджер папок:** навигация по Google Диску, «хлебные крошки», создание целевых папок и мгновенная привязка буфера к проекту.
- **Живая телеметрия:** парсинг JSON-логов `rclone` в реальном времени (прогресс в %, скорость МБ/с, счётчик файлов и ETA).

### Офлайн-транспорт через чистые ZIP-архивы
- **Упаковать в ZIP:** нативная многопоточная упаковка чистого кода (крейт `zip`) со свежими `PROJECT_MAP.md` и `PROJECT_SNAPSHOT.txt` в корне архива — удобно закинуть одним файлом в нейросеть или переслать по почте.
- **Импорт из ZIP:** распаковка с защитой от *Zip Slip*, автоопределение стека и автоматическое добавление проекта в сайдбар.

### Авто-онбординг и безопасный Git
- **Автоопределение стека:** распознаёт **Tauri / Rust**, **Fullstack (Python + React)**, **Node / Frontend**, **Python** и **Universal**, сам подбирает шаги сборки (`cargo check`, `npm run build`, `py_compile`).
- **Защита рабочего дерева:** блокировка `Pull` при наличии незафиксированных локальных изменений; безопасный откат строго через `git reset --hard HEAD` + `git clean -fd` (**без флага `-x`**, чтобы не затронуть `.env` и `.venv`).
- **Нулевой хардкод:** чистый старт без демо-проектов и безопасное удаление профилей из приложения без удаления файлов на диске.

---

## Скачивание и установка

Готовые релизные сборки для **Windows** и **Linux (Ubuntu / Debian / Zorin OS)** собираются автоматически в GitHub Actions и доступны на странице **[Releases](https://github.com/staerput-creator/gwd-transit/releases)**.

### Linux / Zorin OS / Ubuntu
- **Установка через `.deb` пакет (рекомендуется):**
  ```bash
  sudo apt install ./gwd-transit_*_amd64.deb
  ```
- **Запуск портативного `.AppImage` без установки:**
  ```bash
  chmod +x gwd-transit_*_amd64.AppImage
  ./gwd-transit_*_amd64.AppImage
  ```

### Windows 10 / 11
- Скачайте **`GWD Transit_*_x64-setup.exe`** (установщик для текущего пользователя, не требует прав администратора) или **`.msi`** пакет со страницы релизов и запустите установку.

> **Системные требования для работы:** установленный `git` в `PATH`, а для облачной синхронизации с Google Диском — `rclone` (для режима ZIP-пакетов `rclone` не требуется).

---

## Сборка из исходников

### 1. Системные зависимости (только для Linux / Zorin OS)
```bash
sudo apt-get update
sudo apt-get install -y \
  libwebkit2gtk-4.1-dev \
  build-essential \
  curl wget file \
  libxdo-dev \
  libssl-dev \
  libayatana-appindicator3-dev \
  librsvg2-dev \
  patchelf
```

### 2. Установка пакетов и запуск
```bash
# Установка фронтенд-зависимостей
npm install

# Запуск в режиме разработки
npm run tauri dev

# Сборка релизного бинарника под текущую ОС
npm run tauri build
```

---

## Архитектура проекта

```text
gwd-transit/
├── .github/workflows/build.yml   # CI/CD сборка под Windows и Linux (.deb, .AppImage, .exe, .msi)
├── src/                          # React 18 + TypeScript + Tailwind CSS (Emerald & Dark Glass UI)
│   ├── components/
│   │   ├── Sidebar.tsx           # Навигация по проектам и статус подключения Google Диска
│   │   ├── EmptyState.tsx        # Экран первого запуска без зашитых проектов
│   │   ├── DriveExplorerModal.tsx# Встроенный проводник и OAuth-авторизация Google Диска
│   │   ├── AddProjectModal.tsx   # Мастер авто-онбординга локальных папок
│   │   ├── WorkspaceToolbar.tsx  # Панель действий Push / Pull / Deploy / ZIP
│   │   ├── GitDiffModal.tsx      # Просмотр цветного Git Diff
│   │   └── ConsoleLog.tsx        # Сворачиваемый терминал операций
│   └── lib/tauri.ts              # Типизированные вызовы Tauri IPC
└── src-tauri/src/                # Нативный бэкенд на Rust
    ├── config.rs                 # Управление projects.json, автодетект стека, генерация .buffer_filter
    ├── gdrive.rs                 # Интеграция с rclone, OAuth WebView, навигация по папкам Drive
    ├── snapshot.rs               # Сборщик AST-карты PROJECT_MAP.md и PROJECT_SNAPSHOT.txt
    ├── commands.rs               # Push, Pull, ZIP export/import, Git-операции и пайплайны сборки
    └── process.rs                # Потоковый раннер процессов с JSON-телеметрией прогресса
```

---

## Лицензия

Проект распространяется под лицензией **MIT**. Разработано для ускорения локальной и облачной разработки с ИИ-ассистентами.