use crate::config::get_tmp_dir;
use crate::models::{ProjectConfig, SyncProgressEvent, ZipExportResult};
use crate::process::{emit_log, emit_progress, run_capture};
use regex::Regex;
use std::collections::HashSet;
use std::fs::{self, File};
use std::io::{self, Write};
use std::path::{Component, Path, PathBuf};
use std::sync::OnceLock;
use tauri::AppHandle;
use walkdir::{DirEntry, WalkDir};
use zip::write::SimpleFileOptions;
use zip::{CompressionMethod, ZipArchive, ZipWriter};

const MAX_FILE_SIZE_BYTES: u64 = 300 * 1024;

fn ts_symbol_regex() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| {
        Regex::new(
            r"(?m)^\s*export\s+(?:default\s+)?(?:async\s+)?(function|const|class|interface|type)\s+([A-Za-z0-9_]+)",
        )
        .expect("valid TS_SYMBOL_RE")
    })
}

fn rust_symbol_regex() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| {
        Regex::new(
            r"(?m)^\s*(?:#\[tauri::command\]\s*)?(?:pub(?:\([^)]*\))?\s+)?(?:async\s+)?(fn|struct|enum|trait)\s+([A-Za-z0-9_]+)",
        )
        .expect("valid RUST_SYMBOL_RE")
    })
}

fn py_class_regex() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| Regex::new(r"^class\s+([A-Za-z_][A-Za-z0-9_]*)").expect("valid py class re"))
}

fn py_top_def_regex() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| {
        Regex::new(r"^(async\s+)?def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)")
            .expect("valid py top def re")
    })
}

fn py_method_def_regex() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| {
        Regex::new(r"^\s+(?:async\s+)?def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(")
            .expect("valid py method re")
    })
}

fn py_decorator_regex() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| {
        Regex::new(
            r#"^@[A-Za-z_][A-Za-z0-9_]*\.([A-Za-z_][A-Za-z0-9_]*)\s*\(\s*(?:["']([^"']*)["'])?"#,
        )
        .expect("valid py decorator re")
    })
}

/// Extracts top-level classes (with up to 8 methods) and top-level functions (with route decorators)
/// from Python source, matching the reference `extract_python_symbols` format.
pub fn extract_python_symbols(source: &str) -> Vec<String> {
    let mut symbols: Vec<String> = Vec::new();
    let mut pending_decorators: Vec<String> = Vec::new();
    let mut current_class: Option<(String, Vec<String>)> = None;

    let flush_class = |cls: &mut Option<(String, Vec<String>)>, out: &mut Vec<String>| {
        if let Some((name, methods)) = cls.take() {
            if methods.is_empty() {
                out.push(format!("class {}", name));
            } else {
                let shown: Vec<&str> = methods.iter().take(8).map(String::as_str).collect();
                let suffix = if methods.len() > 8 { "..." } else { "" };
                out.push(format!("class {} ({}{})", name, shown.join(", "), suffix));
            }
        }
    };

    for raw_line in source.lines() {
        let trimmed = raw_line.trim();
        if trimmed.is_empty() || trimmed.starts_with('#') {
            continue;
        }

        let is_top_level = !raw_line.starts_with(' ') && !raw_line.starts_with('\t');

        if is_top_level {
            if trimmed.starts_with('@') {
                flush_class(&mut current_class, &mut symbols);
                if let Some(caps) = py_decorator_regex().captures(trimmed) {
                    let attr = caps.get(1).map(|m| m.as_str()).unwrap_or("");
                    let route = caps
                        .get(2)
                        .map(|m| format!("(\"{}\")", m.as_str()))
                        .unwrap_or_default();
                    pending_decorators.push(format!("@{}{}", attr, route));
                }
                continue;
            }

            if let Some(caps) = py_class_regex().captures(raw_line) {
                flush_class(&mut current_class, &mut symbols);
                pending_decorators.clear();
                let class_name = caps.get(1).map(|m| m.as_str()).unwrap_or("").to_string();
                current_class = Some((class_name, Vec::new()));
                continue;
            }

            if let Some(caps) = py_top_def_regex().captures(raw_line) {
                flush_class(&mut current_class, &mut symbols);
                let prefix = if caps.get(1).is_some() {
                    "async def"
                } else {
                    "def"
                };
                let fn_name = caps.get(2).map(|m| m.as_str()).unwrap_or("");
                let raw_args = caps.get(3).map(|m| m.as_str()).unwrap_or("");
                let args: Vec<String> = raw_args
                    .split(',')
                    .filter_map(|part| {
                        let clean = part
                            .trim()
                            .split(':')
                            .next()
                            .unwrap_or("")
                            .split('=')
                            .next()
                            .unwrap_or("")
                            .trim();
                        if clean.is_empty() || clean == "self" || clean == "cls" {
                            None
                        } else {
                            Some(clean.to_string())
                        }
                    })
                    .collect();

                let dec_prefix = if pending_decorators.is_empty() {
                    String::new()
                } else {
                    format!("[{}] ", pending_decorators.join(" "))
                };
                pending_decorators.clear();
                symbols.push(format!(
                    "{}{} {}({})",
                    dec_prefix,
                    prefix,
                    fn_name,
                    args.join(", ")
                ));
                continue;
            }

            flush_class(&mut current_class, &mut symbols);
            pending_decorators.clear();
        } else if let Some((_, ref mut methods)) = current_class {
            if let Some(caps) = py_method_def_regex().captures(raw_line) {
                if let Some(m) = caps.get(1) {
                    methods.push(m.as_str().to_string());
                }
            }
        }
    }

    flush_class(&mut current_class, &mut symbols);
    symbols
}

pub fn extract_ts_symbols(source: &str) -> Vec<String> {
    ts_symbol_regex()
        .captures_iter(source)
        .map(|caps| {
            let kind = caps.get(1).map(|m| m.as_str()).unwrap_or("");
            let name = caps.get(2).map(|m| m.as_str()).unwrap_or("");
            format!("export {} {}", kind, name)
        })
        .collect()
}

pub fn extract_rust_symbols(source: &str) -> Vec<String> {
    rust_symbol_regex()
        .captures_iter(source)
        .filter_map(|caps| {
            let full = caps.get(0)?.as_str();
            let kind = caps.get(1)?.as_str();
            let name = caps.get(2)?.as_str();
            let is_cmd = full.contains("#[tauri::command]");
            let is_pub = full.contains("pub");
            if is_cmd {
                Some(format!("#[tauri::command] {} {}", kind, name))
            } else if is_pub {
                Some(format!("pub {} {}", kind, name))
            } else {
                None
            }
        })
        .collect()
}

fn is_allowed_dir(entry: &DirEntry, root: &Path, exclude_dirs: &HashSet<String>) -> bool {
    if entry.path() == root {
        return true;
    }
    if entry.file_type().is_dir() {
        let name = entry.file_name().to_string_lossy();
        if name.starts_with('.') || exclude_dirs.contains(name.as_ref()) {
            return false;
        }
    }
    true
}

/// Recursively collects source files respecting hidden-dir, exclude-dir, `.env*`,
/// exclude-file, extension, and 300 KB size filters.
pub fn collect_source_files(project: &ProjectConfig, project_dir: &Path) -> Vec<PathBuf> {
    let exclude_dirs: HashSet<String> = project.snapshot_exclude_dirs.iter().cloned().collect();
    let exclude_files: HashSet<String> = project.snapshot_exclude_files.iter().cloned().collect();
    let extensions: HashSet<String> = project
        .snapshot_extensions
        .iter()
        .map(|e| e.to_lowercase())
        .collect();

    let mut files: Vec<PathBuf> = Vec::new();

    for entry in WalkDir::new(project_dir)
        .sort_by_file_name()
        .into_iter()
        .filter_entry(|e| is_allowed_dir(e, project_dir, &exclude_dirs))
        .filter_map(Result::ok)
    {
        if !entry.file_type().is_file() {
            continue;
        }
        let path = entry.path();
        let file_name = entry.file_name().to_string_lossy();

        if file_name.starts_with(".env") || exclude_files.contains(file_name.as_ref()) {
            continue;
        }

        let ext = path
            .extension()
            .map(|e| format!(".{}", e.to_string_lossy().to_lowercase()))
            .unwrap_or_default();

        if !extensions.contains(&ext) {
            continue;
        }

        if let Ok(meta) = fs::metadata(path) {
            if meta.len() > MAX_FILE_SIZE_BYTES {
                continue;
            }
        }

        files.push(path.to_path_buf());
    }

    files
}

/// Builds `PROJECT_SNAPSHOT.txt` and `PROJECT_MAP.md` strictly inside `<config_dir>/gwd-transit/tmp/<project_id>/`.
pub fn build_snapshot_and_map(
    project: &ProjectConfig,
    project_dir: &Path,
    app: &AppHandle,
) -> Result<(PathBuf, PathBuf, usize), String> {
    emit_progress(
        app,
        SyncProgressEvent::indeterminate("Сборка PROJECT_SNAPSHOT.txt и PROJECT_MAP.md..."),
    );

    let tmp_dir = get_tmp_dir(&project.id)?;
    fs::create_dir_all(&tmp_dir).map_err(|e| {
        format!(
            "Не удалось создать временную папку {}: {e}",
            tmp_dir.display()
        )
    })?;

    let files = collect_source_files(project, project_dir);
    let total = files.len();

    emit_log(
        app,
        "info",
        format!(
            "Найдено {} исходных файлов для снапшота (временная папка: {})",
            total,
            tmp_dir.display()
        ),
    );

    let mut snapshot_buf = String::with_capacity(256 * 1024);
    let mut map_buf = String::with_capacity(32 * 1024);

    map_buf.push_str(&format!("# Project Map: {}\n\n", project.name));
    map_buf.push_str(&format!("- **ID:** `{}`\n", project.id));
    map_buf.push_str(&format!("- **Путь:** `{}`\n", project_dir.display()));
    map_buf.push_str(&format!("- **Файлов в снапшоте:** {}\n\n", total));
    map_buf.push_str("## Структура и символы\n\n");

    for (idx, file_path) in files.iter().enumerate() {
        let rel = file_path
            .strip_prefix(project_dir)
            .unwrap_or(file_path)
            .to_string_lossy()
            .replace('\\', "/");

        let content = match fs::read_to_string(file_path) {
            Ok(c) => c,
            Err(_) => continue,
        };

        snapshot_buf.push_str(&format!("\n===== FILE: {} =====\n{}", rel, content));

        let ext = file_path
            .extension()
            .map(|e| format!(".{}", e.to_string_lossy().to_lowercase()))
            .unwrap_or_default();

        let symbols = match ext.as_str() {
            ".py" => extract_python_symbols(&content),
            ".ts" | ".tsx" | ".js" | ".jsx" => extract_ts_symbols(&content),
            ".rs" => extract_rust_symbols(&content),
            _ => Vec::new(),
        };

        map_buf.push_str(&format!("### `{}`\n", rel));
        if symbols.is_empty() {
            map_buf.push_str("- _(нет экспортируемых символов)_\n\n");
        } else {
            for sym in symbols {
                map_buf.push_str(&format!("- `{}`\n", sym));
            }
            map_buf.push('\n');
        }

        if total > 0 && (idx % 15 == 0 || idx + 1 == total) {
            let pct = (((idx + 1) as f64 / total as f64) * 100.0).clamp(0.0, 100.0);
            emit_progress(
                app,
                SyncProgressEvent {
                    stage: "Сборка PROJECT_SNAPSHOT.txt и PROJECT_MAP.md".to_string(),
                    percent: Some(pct),
                    indeterminate: false,
                    transfers: (idx + 1) as u64,
                    total_transfers: total as u64,
                    bytes: snapshot_buf.len() as u64,
                    total_bytes: snapshot_buf.len() as u64,
                    speed_bps: 0.0,
                    speed_text: "локально".to_string(),
                    eta_seconds: None,
                    eta_text: "—".to_string(),
                    active: true,
                },
            );
        }
    }

    map_buf.push_str("## Последние 10 коммитов (`git log -n 10 --oneline`)\n\n");
    match run_capture("git", &["log", "-n", "10", "--oneline"], project_dir) {
        Ok((true, stdout, _)) if !stdout.trim().is_empty() => {
            map_buf.push_str("```text\n");
            map_buf.push_str(stdout.trim());
            map_buf.push_str("\n```\n");
        }
        _ => {
            map_buf.push_str("_Git-история недоступна или репозиторий не инициализирован._\n");
        }
    }

    let snapshot_path = tmp_dir.join("PROJECT_SNAPSHOT.txt");
    let map_path = tmp_dir.join("PROJECT_MAP.md");

    fs::write(&snapshot_path, snapshot_buf)
        .map_err(|e| format!("Не удалось записать PROJECT_SNAPSHOT.txt: {e}"))?;
    fs::write(&map_path, map_buf)
        .map_err(|e| format!("Не удалось записать PROJECT_MAP.md: {e}"))?;

    emit_log(
        app,
        "success",
        format!(
            "Снапшот и карта собраны ({} файлов) без изменения рабочей копии репозитория.",
            total
        ),
    );

    Ok((snapshot_path, map_path, total))
}

pub fn format_size(bytes: u64) -> String {
    if bytes < 1024 {
        format!("{} Б", bytes)
    } else if bytes < 1024 * 1024 {
        format!("{:.1} КБ", bytes as f64 / 1024.0)
    } else {
        format!("{:.2} МБ", bytes as f64 / (1024.0 * 1024.0))
    }
}

/// Collects all clean project files for ZIP export (skips hidden dirs, exclude dirs, `.env*`, and exclude files).
fn collect_clean_zip_files(project: &ProjectConfig, project_dir: &Path) -> Vec<PathBuf> {
    let exclude_dirs: HashSet<String> = project.snapshot_exclude_dirs.iter().cloned().collect();
    let exclude_files: HashSet<String> = project.snapshot_exclude_files.iter().cloned().collect();

    let mut files = Vec::new();
    for entry in WalkDir::new(project_dir)
        .sort_by_file_name()
        .into_iter()
        .filter_entry(|e| is_allowed_dir(e, project_dir, &exclude_dirs))
        .filter_map(Result::ok)
    {
        if !entry.file_type().is_file() {
            continue;
        }
        let file_name = entry.file_name().to_string_lossy();
        if file_name.starts_with(".env") || exclude_files.contains(file_name.as_ref()) {
            continue;
        }
        files.push(entry.path().to_path_buf());
    }
    files
}

/// Exports clean project sources under `<project_id>/...` plus fresh root `PROJECT_SNAPSHOT.txt` and `PROJECT_MAP.md`.
pub fn export_project_to_zip(
    project: &ProjectConfig,
    project_dir: &Path,
    output_zip_path: &Path,
    app: &AppHandle,
) -> Result<ZipExportResult, String> {
    // 1. Rebuild fresh snapshot & map in tmp dir
    let (snapshot_path, map_path, _) = build_snapshot_and_map(project, project_dir, app)?;

    // 2. Collect clean project files
    let files = collect_clean_zip_files(project, project_dir);
    let total = files.len() + 2;

    if let Some(parent) = output_zip_path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Не удалось создать папку для архива: {e}"))?;
    }

    let zip_file = File::create(output_zip_path)
        .map_err(|e| format!("Не удалось создать ZIP-файл {}: {e}", output_zip_path.display()))?;
    let mut writer = ZipWriter::new(zip_file);
    let options = SimpleFileOptions::default().compression_method(CompressionMethod::Deflated);

    let canonical_out = fs::canonicalize(output_zip_path).ok();

    let mut packed_count: usize = 0;
    for (idx, file_path) in files.iter().enumerate() {
        // Avoid recursively packing the output zip if saved inside project_dir
        if let (Some(ref out_c), Ok(src_c)) = (&canonical_out, fs::canonicalize(file_path)) {
            if out_c == &src_c {
                continue;
            }
        }

        let rel = file_path
            .strip_prefix(project_dir)
            .unwrap_or(file_path)
            .to_string_lossy()
            .replace('\\', "/");
        let zip_entry_name = format!("{}/{}", project.id, rel);

        writer
            .start_file(&zip_entry_name, options)
            .map_err(|e| format!("Ошибка записи записи '{}' в ZIP: {e}", zip_entry_name))?;
        let mut src = File::open(file_path)
            .map_err(|e| format!("Не удалось открыть {}: {e}", file_path.display()))?;
        io::copy(&mut src, &mut writer)
            .map_err(|e| format!("Ошибка сжатия {}: {e}", file_path.display()))?;
        packed_count += 1;

        if idx % 10 == 0 || idx + 1 == files.len() {
            let pct = ((packed_count as f64 / total.max(1) as f64) * 100.0).clamp(0.0, 99.0);
            emit_progress(
                app,
                SyncProgressEvent {
                    stage: format!("Упаковка ZIP ({}/{})", packed_count, total),
                    percent: Some(pct),
                    indeterminate: false,
                    transfers: packed_count as u64,
                    total_transfers: total as u64,
                    bytes: 0,
                    total_bytes: 0,
                    speed_bps: 0.0,
                    speed_text: "deflate".to_string(),
                    eta_seconds: None,
                    eta_text: "—".to_string(),
                    active: true,
                },
            );
        }
    }

    // 3. Add PROJECT_SNAPSHOT.txt and PROJECT_MAP.md to archive root
    for (name, path) in [
        ("PROJECT_SNAPSHOT.txt", &snapshot_path),
        ("PROJECT_MAP.md", &map_path),
    ] {
        writer
            .start_file(name, options)
            .map_err(|e| format!("Ошибка добавления {} в ZIP: {e}", name))?;
        let data = fs::read(path)
            .map_err(|e| format!("Не удалось прочитать {}: {e}", path.display()))?;
        writer
            .write_all(&data)
            .map_err(|e| format!("Ошибка записи {} в ZIP: {e}", name))?;
        packed_count += 1;
    }

    writer
        .finish()
        .map_err(|e| format!("Ошибка финализации ZIP-архива: {e}"))?;

    let size_bytes = fs::metadata(output_zip_path).map(|m| m.len()).unwrap_or(0);
    let size_text = format_size(size_bytes);

    emit_log(
        app,
        "success",
        format!(
            "ZIP-архив готов: {} ({}, {} файлов)",
            output_zip_path.display(),
            size_text,
            packed_count
        ),
    );
    emit_progress(app, SyncProgressEvent::done("ZIP-архив успешно создан"));

    Ok(ZipExportResult {
        output_path: output_zip_path.to_string_lossy().to_string(),
        size_bytes,
        size_text,
        file_count: packed_count,
    })
}

/// Safely extracts a project ZIP archive with strict Zip Slip protection.
/// Returns the extracted `project_dir` path.
pub fn import_project_from_zip(
    zip_path: &Path,
    target_parent_dir: &Path,
    app: &AppHandle,
) -> Result<PathBuf, String> {
    if !zip_path.is_file() {
        return Err(format!("ZIP-файл не найден: {}", zip_path.display()));
    }
    fs::create_dir_all(target_parent_dir).map_err(|e| {
        format!(
            "Не удалось создать целевую папку {}: {e}",
            target_parent_dir.display()
        )
    })?;

    let file = File::open(zip_path)
        .map_err(|e| format!("Не удалось открыть ZIP {}: {e}", zip_path.display()))?;
    let mut archive = ZipArchive::new(file)
        .map_err(|e| format!("Повреждённый или некорректный ZIP-архив: {e}"))?;

    let total = archive.len();
    if total == 0 {
        return Err("ZIP-архив пуст".to_string());
    }

    // Determine whether all non-snapshot entries share a single root directory
    let mut top_dirs: HashSet<String> = HashSet::new();
    let mut has_non_snapshot_root_file = false;

    for i in 0..total {
        let entry = archive
            .by_index(i)
            .map_err(|e| format!("Ошибка чтения записи #{i} в ZIP: {e}"))?;
        let enclosed = entry
            .enclosed_name()
            .ok_or_else(|| format!("Обнаружен небезопасный путь в архиве (Zip Slip): {}", entry.name()))?;

        let mut comps = enclosed.components();
        let Some(Component::Normal(first)) = comps.next() else {
            continue;
        };
        let first_str = first.to_string_lossy().to_string();
        let has_more = comps.next().is_some();

        if !has_more && !entry.is_dir() {
            if first_str == "PROJECT_SNAPSHOT.txt" || first_str == "PROJECT_MAP.md" {
                continue;
            }
            has_non_snapshot_root_file = true;
        } else {
            top_dirs.insert(first_str);
        }
    }

    let (extract_root, project_dir) = if !has_non_snapshot_root_file && top_dirs.len() == 1 {
        let single_dir = top_dirs.into_iter().next().unwrap();
        (target_parent_dir.to_path_buf(), target_parent_dir.join(&single_dir))
    } else {
        let stem = zip_path
            .file_stem()
            .map(|s| s.to_string_lossy().to_string())
            .unwrap_or_else(|| "imported-project".to_string());
        let folder = target_parent_dir.join(stem);
        fs::create_dir_all(&folder)
            .map_err(|e| format!("Не удалось создать папку {}: {e}", folder.display()))?;
        (folder.clone(), folder)
    };

    let canonical_root = fs::canonicalize(&extract_root).unwrap_or_else(|_| extract_root.clone());

    emit_log(
        app,
        "info",
        format!(
            "Распаковка {} ({} записей) в {}...",
            zip_path.display(),
            total,
            project_dir.display()
        ),
    );

    for i in 0..total {
        let mut entry = archive
            .by_index(i)
            .map_err(|e| format!("Ошибка чтения записи #{i} в ZIP: {e}"))?;

        // Mandatory Zip Slip protection
        let enclosed = entry
            .enclosed_name()
            .ok_or_else(|| format!("Заблокирована попытка Zip Slip: {}", entry.name()))?
            .to_path_buf();

        // Skip root-level snapshot artifacts when extracting into target_parent_dir directly
        if extract_root != project_dir
            && enclosed.components().count() == 1
            && !entry.is_dir()
        {
            let name = enclosed.to_string_lossy();
            if name == "PROJECT_SNAPSHOT.txt" || name == "PROJECT_MAP.md" {
                continue;
            }
        }

        let out_path = extract_root.join(&enclosed);

        // Secondary canonical prefix check against path traversal
        if let Some(parent) = out_path.parent() {
            fs::create_dir_all(parent)
                .map_err(|e| format!("Не удалось создать папку {}: {e}", parent.display()))?;
            if let Ok(canon_parent) = fs::canonicalize(parent) {
                if !canon_parent.starts_with(&canonical_root) {
                    return Err(format!(
                        "Заблокирована попытка записи за пределы целевой директории (Zip Slip): {}",
                        entry.name()
                    ));
                }
            }
        }

        if entry.is_dir() {
            fs::create_dir_all(&out_path)
                .map_err(|e| format!("Не удалось создать папку {}: {e}", out_path.display()))?;
        } else {
            let mut outfile = File::create(&out_path)
                .map_err(|e| format!("Не удалось создать файл {}: {e}", out_path.display()))?;
            io::copy(&mut entry, &mut outfile)
                .map_err(|e| format!("Ошибка распаковки {}: {e}", out_path.display()))?;
        }

        if i % 15 == 0 || i + 1 == total {
            let pct = (((i + 1) as f64 / total as f64) * 100.0).clamp(0.0, 100.0);
            emit_progress(
                app,
                SyncProgressEvent {
                    stage: format!("Распаковка ZIP ({}/{})", i + 1, total),
                    percent: Some(pct),
                    indeterminate: false,
                    transfers: (i + 1) as u64,
                    total_transfers: total as u64,
                    bytes: 0,
                    total_bytes: 0,
                    speed_bps: 0.0,
                    speed_text: "распаковка".to_string(),
                    eta_seconds: None,
                    eta_text: "—".to_string(),
                    active: true,
                },
            );
        }
    }

    emit_log(
        app,
        "success",
        format!("Архив успешно распакован в {}", project_dir.display()),
    );
    emit_progress(app, SyncProgressEvent::done("Импорт из ZIP завершён"));

    Ok(project_dir)
}
