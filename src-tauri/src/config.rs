use crate::models::{DeployStep, DetectedProjectInfo, PrepareWorkspaceOptions, ProjectConfig};
use crate::process::{emit_log, run_capture};
use serde_json::Value;
use std::fs;
use std::path::{Path, PathBuf};
use tauri::AppHandle;

/// Returns `<config_dir>/gwd-transit` (Linux: `~/.config/gwd-transit`, Windows: `%APPDATA%\gwd-transit`).
pub fn get_config_dir() -> Result<PathBuf, String> {
    let base = dirs::config_dir()
        .ok_or_else(|| "Не удалось определить системную директорию конфигурации".to_string())?;
    Ok(base.join("gwd-transit"))
}

pub fn get_projects_file() -> Result<PathBuf, String> {
    Ok(get_config_dir()?.join("projects.json"))
}

pub fn get_tmp_dir(project_id: &str) -> Result<PathBuf, String> {
    let safe_id: String = project_id
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '-' || c == '_' {
                c
            } else {
                '_'
            }
        })
        .collect();
    Ok(get_config_dir()?.join("tmp").join(safe_id))
}

/// Cross-platform tilde expansion (`~`, `~/...`, `~\...`) using `dirs::home_dir()`.
pub fn expand_tilde(raw: &str) -> PathBuf {
    let trimmed = raw.trim();
    if trimmed == "~" {
        if let Some(home) = dirs::home_dir() {
            return home;
        }
    } else if let Some(rest) = trimmed
        .strip_prefix("~/")
        .or_else(|| trimmed.strip_prefix("~\\"))
    {
        if let Some(home) = dirs::home_dir() {
            let mut result = home;
            for part in rest.split(['/', '\\']).filter(|p| !p.is_empty()) {
                result.push(part);
            }
            return result;
        }
    }
    PathBuf::from(trimmed)
}

pub fn slugify_folder_name(name: &str) -> String {
    let mut out = String::new();
    let mut prev_dash = false;
    for ch in name.to_lowercase().chars() {
        if ch.is_ascii_alphanumeric() {
            out.push(ch);
            prev_dash = false;
        } else if !prev_dash && !out.is_empty() {
            out.push('-');
            prev_dash = true;
        }
    }
    let trimmed = out.trim_matches('-').to_string();
    if trimmed.is_empty() {
        "project".to_string()
    } else {
        trimmed
    }
}

/// Zero Hardcode: always returns an empty Vec so no demo projects are seeded.
pub fn default_projects() -> Vec<ProjectConfig> {
    Vec::new()
}

/// Loads `projects.json` from `<config_dir>/gwd-transit/projects.json`.
/// Starts cleanly with `[]` if the file does not exist yet (zero hardcode, no forced legacy import).
pub fn load_or_init_projects() -> Result<Vec<ProjectConfig>, String> {
    let config_dir = get_config_dir()?;
    fs::create_dir_all(&config_dir)
        .map_err(|e| format!("Не удалось создать папку конфигурации: {e}"))?;

    let projects_file = config_dir.join("projects.json");

    if !projects_file.exists() {
        let defaults = default_projects();
        let serialized = serde_json::to_string_pretty(&defaults)
            .map_err(|e| format!("Ошибка сериализации projects.json: {e}"))?;
        fs::write(&projects_file, serialized)
            .map_err(|e| format!("Не удалось записать projects.json: {e}"))?;
        return Ok(defaults);
    }

    let content = fs::read_to_string(&projects_file)
        .map_err(|e| format!("Не удалось прочитать {}: {e}", projects_file.display()))?;
    let projects: Vec<ProjectConfig> = serde_json::from_str(&content)
        .map_err(|e| format!("Некорректный JSON в {}: {e}", projects_file.display()))?;

    Ok(projects)
}

pub fn save_project_config(project: ProjectConfig) -> Result<Vec<ProjectConfig>, String> {
    if project.id.trim().is_empty() {
        return Err("ID проекта не может быть пустым".to_string());
    }
    if project.name.trim().is_empty() {
        return Err("Название проекта не может быть пустым".to_string());
    }
    if project.project_dir.trim().is_empty() {
        return Err("Локальный путь проекта не может быть пустым".to_string());
    }
    if project.remote_base.trim().is_empty() {
        return Err("Удалённый путь rclone (remote_base) не может быть пустым".to_string());
    }

    let mut projects = load_or_init_projects()?;
    if let Some(existing) = projects.iter_mut().find(|p| p.id == project.id) {
        *existing = project;
    } else {
        projects.push(project);
    }

    let projects_file = get_projects_file()?;
    let serialized = serde_json::to_string_pretty(&projects)
        .map_err(|e| format!("Ошибка сериализации projects.json: {e}"))?;
    fs::write(&projects_file, serialized)
        .map_err(|e| format!("Не удалось сохранить {}: {e}", projects_file.display()))?;

    Ok(projects)
}

/// Removes a project profile from `projects.json` and deletes its tmp snapshot cache,
/// without touching any user source files on disk.
pub fn delete_project_config(project_id: &str) -> Result<Vec<ProjectConfig>, String> {
    let mut projects = load_or_init_projects()?;
    let before = projects.len();
    projects.retain(|p| p.id != project_id);

    if projects.len() == before {
        return Err(format!("Профиль проекта '{}' не найден", project_id));
    }

    let projects_file = get_projects_file()?;
    let serialized = serde_json::to_string_pretty(&projects)
        .map_err(|e| format!("Ошибка сериализации projects.json: {e}"))?;
    fs::write(&projects_file, serialized)
        .map_err(|e| format!("Не удалось обновить {}: {e}", projects_file.display()))?;

    if let Ok(tmp_dir) = get_tmp_dir(project_id) {
        if tmp_dir.exists() {
            let _ = fs::remove_dir_all(&tmp_dir);
        }
    }

    Ok(projects)
}

pub fn find_project_by_id(project_id: &str) -> Result<ProjectConfig, String> {
    let projects = load_or_init_projects()?;
    projects
        .into_iter()
        .find(|p| p.id == project_id)
        .ok_or_else(|| format!("Профиль проекта '{}' не найден", project_id))
}

fn package_json_has_build_script(pkg_path: &Path) -> bool {
    let Ok(raw) = fs::read_to_string(pkg_path) else {
        return false;
    };
    let Ok(val) = serde_json::from_str::<Value>(&raw) else {
        return false;
    };
    val.get("scripts")
        .and_then(|s| s.get("build"))
        .and_then(Value::as_str)
        .map(|s| !s.trim().is_empty())
        .unwrap_or(false)
}

fn has_root_py_files(dir: &Path) -> bool {
    let Ok(entries) = fs::read_dir(dir) else {
        return false;
    };
    for entry in entries.flatten() {
        let p = entry.path();
        if p.is_file() {
            if let Some(ext) = p.extension() {
                if ext.eq_ignore_ascii_case("py") {
                    return true;
                }
            }
        }
    }
    false
}

fn detect_venv_bin(project_dir: &Path, prefix: &str) -> String {
    let candidates = if prefix.is_empty() {
        vec![
            ".venv/bin/python3",
            ".venv/Scripts/python.exe",
            "venv/bin/python3",
            "venv/Scripts/python.exe",
        ]
    } else {
        vec![
            "server/.venv/bin/python3",
            "server/.venv/Scripts/python.exe",
            "server/venv/bin/python3",
            "server/venv/Scripts/python.exe",
        ]
    };

    for rel in candidates {
        let mut full = project_dir.to_path_buf();
        for part in rel.split('/') {
            full.push(part);
        }
        if full.is_file() {
            return rel.to_string();
        }
    }
    String::new()
}

/// Comprehensive cross-language system directory blocklist.
pub fn universal_exclude_dirs() -> Vec<String> {
    vec![
        ".git",
        ".svn",
        ".hg",
        ".idea",
        ".vscode",
        "node_modules",
        ".next",
        ".nuxt",
        ".svelte-kit",
        ".astro",
        ".turbo",
        ".parcel-cache",
        ".vite",
        "coverage",
        ".nyc_output",
        "dist",
        "build",
        "out",
        ".venv",
        "venv",
        "env",
        ".env",
        "__pycache__",
        ".pytest_cache",
        ".mypy_cache",
        ".ruff_cache",
        ".tox",
        ".eggs",
        "site-packages",
        "wheels",
        "target",
        "gen",
        "obj",
        "bin",
        "vendor",
        ".gradle",
        ".mvn",
        "backups",
        "media",
        "logs",
        "tmp",
        "temp",
    ]
    .into_iter()
    .map(String::from)
    .collect()
}

/// Automatically detects stack, snapshot rules, remote_base, deploy_steps, and workspace markers.
pub fn detect_project_profile_for_dir(dir_path: &str) -> Result<DetectedProjectInfo, String> {
    let expanded = expand_tilde(dir_path);
    if !expanded.is_dir() {
        return Err(format!("Папка не найдена: {}", expanded.display()));
    }

    let folder_name = expanded
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| "project".to_string());

    let id = slugify_folder_name(&folder_name);
    let remote_base = format!("gdrive:{}-buffer", id);

    let has_git = expanded.join(".git").exists();
    let has_buffer_filter = expanded.join(".buffer_filter").is_file();
    let has_agents_md = expanded.join("AGENTS.md").is_file();

    let is_tauri = expanded.join("src-tauri").join("Cargo.toml").is_file();
    let is_fullstack = expanded.join("server").is_dir() && expanded.join("client").is_dir();
    let is_node = expanded.join("package.json").is_file();
    let is_python = expanded.join("requirements.txt").is_file()
        || expanded.join("pyproject.toml").is_file()
        || has_root_py_files(&expanded);

    let exclude_dirs = universal_exclude_dirs();

    let (
        stack_label,
        snapshot_extensions,
        snapshot_exclude_files,
        py_check_dir,
        py_venv_bin,
        deploy_steps,
    ) = if is_tauri {
        (
            "Tauri / Rust".to_string(),
            vec![
                ".rs", ".ts", ".tsx", ".js", ".jsx", ".css", ".html", ".json", ".toml", ".md",
            ],
            vec![
                "package-lock.json",
                "yarn.lock",
                "pnpm-lock.yaml",
                "Cargo.lock",
                "PROJECT_SNAPSHOT.txt",
                "PROJECT_MAP.md",
            ],
            String::new(),
            String::new(),
            vec![
                DeployStep {
                    label: "Проверка Rust (cargo check)".to_string(),
                    cmd: vec!["cargo".into(), "check".into()],
                    cwd: "src-tauri".to_string(),
                },
                DeployStep {
                    label: "Сборка фронтенда (npm run build)".to_string(),
                    cmd: vec!["npm".into(), "run".into(), "build".into()],
                    cwd: ".".to_string(),
                },
            ],
        )
    } else if is_fullstack {
        let py_dir = if expanded.join("server").join("app").is_dir() {
            "server/app".to_string()
        } else {
            String::new()
        };
        let venv = detect_venv_bin(&expanded, "server");
        let mut steps = Vec::new();
        if package_json_has_build_script(&expanded.join("client").join("package.json"))
            || expanded.join("client").join("package.json").is_file()
        {
            steps.push(DeployStep {
                label: "Сборка фронтенда (npm run build)".to_string(),
                cmd: vec!["npm".into(), "run".into(), "build".into()],
                cwd: "client".to_string(),
            });
        }
        (
            "Fullstack (Python + React)".to_string(),
            vec![
                ".py", ".ts", ".tsx", ".js", ".jsx", ".css", ".html", ".json", ".toml", ".yml",
                ".yaml", ".md",
            ],
            vec![
                "package-lock.json",
                "yarn.lock",
                "pnpm-lock.yaml",
                "PROJECT_SNAPSHOT.txt",
                "PROJECT_MAP.md",
            ],
            py_dir,
            venv,
            steps,
        )
    } else if is_node {
        let mut steps = Vec::new();
        if package_json_has_build_script(&expanded.join("package.json")) {
            steps.push(DeployStep {
                label: "Сборка проекта (npm run build)".to_string(),
                cmd: vec!["npm".into(), "run".into(), "build".into()],
                cwd: ".".to_string(),
            });
        }
        (
            "Node / Frontend".to_string(),
            vec![
                ".ts", ".tsx", ".js", ".jsx", ".css", ".html", ".json", ".svg", ".md",
            ],
            vec![
                "package-lock.json",
                "yarn.lock",
                "pnpm-lock.yaml",
                "PROJECT_SNAPSHOT.txt",
                "PROJECT_MAP.md",
            ],
            String::new(),
            String::new(),
            steps,
        )
    } else if is_python {
        let venv = detect_venv_bin(&expanded, "");
        (
            "Python".to_string(),
            vec![".py", ".json", ".toml", ".yml", ".yaml", ".md", ".txt"],
            vec!["PROJECT_SNAPSHOT.txt", "PROJECT_MAP.md"],
            ".".to_string(),
            venv,
            Vec::new(),
        )
    } else {
        (
            "Universal".to_string(),
            vec![
                ".py", ".ts", ".tsx", ".js", ".jsx", ".rs", ".go", ".html", ".css", ".json", ".md",
                ".txt",
            ],
            vec![
                "package-lock.json",
                "yarn.lock",
                "pnpm-lock.yaml",
                "Cargo.lock",
                "PROJECT_SNAPSHOT.txt",
                "PROJECT_MAP.md",
            ],
            String::new(),
            String::new(),
            Vec::new(),
        )
    };

    let profile = ProjectConfig {
        id,
        name: format!("{} · {}", folder_name, stack_label),
        project_dir: dir_path.trim().to_string(),
        remote_base,
        filter_file: ".buffer_filter".to_string(),
        strict_source_only: true,
        snapshot_extensions: snapshot_extensions.into_iter().map(String::from).collect(),
        snapshot_exclude_dirs: exclude_dirs,
        snapshot_exclude_files: snapshot_exclude_files.into_iter().map(String::from).collect(),
        py_check_dir,
        py_venv_bin,
        deploy_steps,
    };

    Ok(DetectedProjectInfo {
        stack_label,
        profile,
        has_git,
        has_buffer_filter,
        has_agents_md,
    })
}

/// Generates `.buffer_filter` with strict cross-language system directory blocklist
/// and optional strict source-code whitelist (`strict_source_only = true` by default).
pub fn build_buffer_filter(strict_source_only: bool) -> String {
    let blocklist = r#"# GWD Transit — Strict Source-Code Filter for rclone
# === 1. System directories & language caches (always excluded) ===
# JS / TS / Web
- node_modules/**
- .next/**
- .nuxt/**
- .svelte-kit/**
- .astro/**
- .turbo/**
- .parcel-cache/**
- .vite/**
- coverage/**
- .nyc_output/**
- dist/**
- build/**
- out/**

# Python
- .venv/**
- venv/**
- env/**
- .env/**
- __pycache__/**
- .pytest_cache/**
- .mypy_cache/**
- .ruff_cache/**
- .tox/**
- *.egg-info/**
- .eggs/**
- site-packages/**
- wheels/**

# Rust / C / C++ / Go / Java / .NET
- target/**
- cmake-build-*/**
- obj/**
- bin/**
- vendor/**
- .gradle/**
- .mvn/**

# IDE, VCS, OS, Secrets & Databases
- .git/**
- .svn/**
- .hg/**
- .idea/**
- .vscode/**
- .DS_Store
- Thumbs.db
- .env
- .env.*
- *.pem
- *.key
- *.sqlite
- *.sqlite3
- *.sqlite*
- *.db
- backups/**
- media/**
- logs/**
- tmp/**
- temp/**
"#;

    if strict_source_only {
        format!(
            r#"{}
# === 2. Strict Source-Code Whitelist (source, configs & docs only) ===
+ *.py
+ *.ts
+ *.tsx
+ *.js
+ *.jsx
+ *.rs
+ *.go
+ *.java
+ *.kt
+ *.cpp
+ *.c
+ *.h
+ *.cs
+ *.php
+ *.rb
+ *.swift
+ *.html
+ *.css
+ *.scss
+ *.sql
+ *.json
+ *.toml
+ *.yaml
+ *.yml
+ *.md
+ Dockerfile
+ docker-compose*.yml
+ .gitignore
+ .buffer_filter
+ */
- *
"#,
            blocklist
        )
    } else {
        format!("{}\n# === 2. Allow all remaining non-system files ===\n+ **\n", blocklist)
    }
}

/// Creates `.buffer_filter`, starter `AGENTS.md`, and initializes Git repository if requested.
pub fn prepare_project_workspace_files(
    project: &ProjectConfig,
    opts: &PrepareWorkspaceOptions,
    app: &AppHandle,
) -> Result<Vec<String>, String> {
    let dir = expand_tilde(&project.project_dir);
    if !dir.is_dir() {
        return Err(format!("Папка проекта не найдена: {}", dir.display()));
    }

    let mut actions: Vec<String> = Vec::new();

    if opts.create_filter {
        let filter_name = if project.filter_file.trim().is_empty() {
            ".buffer_filter"
        } else {
            project.filter_file.trim()
        };
        let filter_path = dir.join(filter_name);
        if !filter_path.exists() {
            let filter_content = build_buffer_filter(opts.strict_source_only);
            fs::write(&filter_path, filter_content)
                .map_err(|e| format!("Не удалось создать {}: {e}", filter_name))?;
            let mode = if opts.strict_source_only {
                "строгий whitelist исходного кода"
            } else {
                "все файлы кроме системных"
            };
            let msg = format!("Создан фильтр {} ({})", filter_name, mode);
            emit_log(app, "success", &msg);
            actions.push(msg);
        }
    }

    if opts.create_agents_md {
        let agents_path = dir.join("AGENTS.md");
        if !agents_path.exists() {
            let stack = if opts.stack_label.trim().is_empty() {
                "Auto-detected"
            } else {
                opts.stack_label.trim()
            };
            let content = format!(
                r#"# AGENTS.md — {}

## Стек проекта
- **Профиль:** `{}` ({})
- **Удалённый буфер:** `{}`

## Навигация для ИИ-агента
1. Начинайте анализ репозитория с файла `PROJECT_MAP.md` — в нём собрана структура файлов, экспортируемые символы и последние 10 коммитов.
2. Полный срез исходников доступен в `PROJECT_SNAPSHOT.txt` (генерируется автоматически без загрязнения Git).
3. Не включайте секреты (`.env*`), зависимости (`node_modules`, `.venv`, `target`) и базы данных в изменения.

## Правила передачи правок
- Готовые изменённые файлы складывайте в папку `incoming/` (с сохранением относительных путей от корня проекта), чтобы разработчик мог безопасно применить их через **GWD Transit -> Забрать правки (Pull)**.
"#,
                project.name, project.id, stack, project.remote_base
            );
            fs::write(&agents_path, content)
                .map_err(|e| format!("Не удалось создать AGENTS.md: {e}"))?;
            let msg = "Создан стартовый манифест AGENTS.md".to_string();
            emit_log(app, "success", &msg);
            actions.push(msg);
        }
    }

    if opts.init_git && !dir.join(".git").exists() {
        emit_log(app, "cmd", "$ git init");
        let (ok_init, _, err_init) = run_capture("git", &["init"], &dir)?;
        if !ok_init {
            return Err(format!("Ошибка git init: {}", err_init.trim()));
        }

        let _ = run_capture("git", &["add", "-A"], &dir);
        let (ok_commit, _, err_commit) =
            run_capture("git", &["commit", "-m", "Initial commit (GWD Transit)"], &dir)?;
        if ok_commit {
            let msg = "Инициализирован Git и создан Initial commit (GWD Transit)".to_string();
            emit_log(app, "success", &msg);
            actions.push(msg);
        } else {
            let msg = format!(
                "Git инициализирован (git init), но первый коммит пропущен: {}",
                err_commit.trim()
            );
            emit_log(app, "warn", &msg);
            actions.push(msg);
        }
    }

    Ok(actions)
}
