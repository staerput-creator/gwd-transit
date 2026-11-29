use crate::config::{
    delete_project_config, detect_project_profile_for_dir, expand_tilde, find_project_by_id,
    get_projects_file, load_or_init_projects, prepare_project_workspace_files, save_project_config,
};
use crate::gdrive::{
    check_gdrive_connection_impl, connect_gdrive_oauth_impl, create_gdrive_dir_impl,
    ensure_buffer_subfolders_impl, list_gdrive_dirs_impl,
};
use crate::models::{
    DetectedProjectInfo, DriveFolder, DriveStatus, GitDiffResult, GitStatusResult,
    PrepareWorkspaceOptions, ProjectConfig, SyncProgressEvent, ZipExportResult,
};
use crate::process::{
    emit_log, emit_progress, run_capture, run_rclone_with_progress, run_streaming_command,
};
use crate::snapshot::{build_snapshot_and_map, export_project_to_zip, import_project_from_zip};
use std::path::PathBuf;
use tauri::AppHandle;
use tauri_plugin_opener::OpenerExt;
use walkdir::WalkDir;

#[tauri::command]
pub fn get_projects() -> Result<Vec<ProjectConfig>, String> {
    load_or_init_projects()
}

#[tauri::command]
pub fn save_project(project: ProjectConfig) -> Result<Vec<ProjectConfig>, String> {
    save_project_config(project)
}

#[tauri::command]
pub fn delete_project(app: AppHandle, project_id: String) -> Result<Vec<ProjectConfig>, String> {
    let updated = delete_project_config(&project_id)?;
    emit_log(
        &app,
        "info",
        format!(
            "Профиль '{}' удалён из списка (исходные файлы на диске не затронуты).",
            project_id
        ),
    );
    Ok(updated)
}

#[tauri::command]
pub fn detect_project_profile(dir_path: String) -> Result<DetectedProjectInfo, String> {
    detect_project_profile_for_dir(&dir_path)
}

#[tauri::command]
pub async fn prepare_project_workspace(
    app: AppHandle,
    project: ProjectConfig,
    options: PrepareWorkspaceOptions,
) -> Result<Vec<String>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        prepare_project_workspace_files(&project, &options, &app)
    })
    .await
    .map_err(|e| format!("Внутренняя ошибка потока: {e}"))?
}

#[tauri::command]
pub async fn check_gdrive_connection() -> Result<DriveStatus, String> {
    tauri::async_runtime::spawn_blocking(check_gdrive_connection_impl)
        .await
        .map_err(|e| format!("Внутренняя ошибка потока: {e}"))?
}

#[tauri::command]
pub async fn connect_gdrive_oauth(
    app: AppHandle,
    remote_name: String,
) -> Result<DriveStatus, String> {
    tauri::async_runtime::spawn_blocking(move || connect_gdrive_oauth_impl(&app, &remote_name))
        .await
        .map_err(|e| format!("Внутренняя ошибка потока: {e}"))?
}

#[tauri::command]
pub async fn list_gdrive_dirs(
    remote: String,
    path: String,
) -> Result<Vec<DriveFolder>, String> {
    tauri::async_runtime::spawn_blocking(move || list_gdrive_dirs_impl(&remote, &path))
        .await
        .map_err(|e| format!("Внутренняя ошибка потока: {e}"))?
}

#[tauri::command]
pub async fn create_gdrive_dir(
    app: AppHandle,
    remote: String,
    path: String,
    folder_name: String,
) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let created = create_gdrive_dir_impl(&remote, &path, &folder_name)?;
        emit_log(
            &app,
            "success",
            format!("Создана папка на Google Диске: {}", created),
        );
        Ok(created)
    })
    .await
    .map_err(|e| format!("Внутренняя ошибка потока: {e}"))?
}

#[tauri::command]
pub async fn bind_gdrive_folder(
    app: AppHandle,
    project_id: String,
    remote_base: String,
) -> Result<Vec<ProjectConfig>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        ensure_buffer_subfolders_impl(&remote_base)?;
        let mut project = find_project_by_id(&project_id)?;
        project.remote_base = remote_base.clone();
        let updated = save_project_config(project)?;
        emit_log(
            &app,
            "success",
            format!(
                "Папка {} привязана к проекту (подпапки current/ и incoming/ готовы).",
                remote_base
            ),
        );
        Ok(updated)
    })
    .await
    .map_err(|e| format!("Внутренняя ошибка потока: {e}"))?
}

#[tauri::command]
pub fn open_config_file(app: AppHandle) -> Result<(), String> {
    let _ = load_or_init_projects()?;
    let path = get_projects_file()?;
    app.opener()
        .open_path(path.to_string_lossy().to_string(), None::<&str>)
        .map_err(|e| format!("Не удалось открыть файл конфигурации: {e}"))
}

#[tauri::command]
pub fn reveal_in_folder(app: AppHandle, path: String) -> Result<(), String> {
    let expanded = expand_tilde(&path);
    app.opener()
        .reveal_item_in_dir(expanded)
        .map_err(|e| format!("Не удалось открыть папку с файлом: {e}"))
}

#[tauri::command]
pub async fn export_project_zip(
    app: AppHandle,
    project_id: String,
    output_zip_path: String,
) -> Result<ZipExportResult, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let project = find_project_by_id(&project_id)?;
        let dir = expand_tilde(&project.project_dir);
        if !dir.is_dir() {
            return Err(format!("Папка проекта не найдена: {}", dir.display()));
        }

        let out_path = expand_tilde(&output_zip_path);
        emit_log(
            &app,
            "info",
            format!(
                "=== ZIP EXPORT: {} -> {} ===",
                project.name,
                out_path.display()
            ),
        );

        let res = export_project_to_zip(&project, &dir, &out_path, &app);
        if let Err(ref e) = res {
            emit_log(&app, "error", e);
            emit_progress(&app, SyncProgressEvent::idle("Ошибка упаковки ZIP"));
        }
        res
    })
    .await
    .map_err(|e| format!("Внутренняя ошибка потока: {e}"))?
}

#[tauri::command]
pub async fn import_project_zip(
    app: AppHandle,
    zip_path: String,
    target_parent_dir: String,
) -> Result<ProjectConfig, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let zip_file = expand_tilde(&zip_path);
        let parent_dir = expand_tilde(&target_parent_dir);

        emit_log(
            &app,
            "info",
            format!(
                "=== ZIP IMPORT: {} -> {} ===",
                zip_file.display(),
                parent_dir.display()
            ),
        );

        let extracted_dir = match import_project_from_zip(&zip_file, &parent_dir, &app) {
            Ok(p) => p,
            Err(e) => {
                emit_log(&app, "error", &e);
                emit_progress(&app, SyncProgressEvent::idle("Ошибка импорта ZIP"));
                return Err(e);
            }
        };

        let local_project_dir = extracted_dir.to_string_lossy().to_string();
        let detected = detect_project_profile_for_dir(&local_project_dir)?;
        let mut profile = detected.profile.clone();
        profile.project_dir = local_project_dir;
        save_project_config(profile.clone())?;

        emit_log(
            &app,
            "success",
            format!(
                "Проект «{}» ({}) автоматически зарегистрирован в projects.json.",
                profile.name, detected.stack_label
            ),
        );

        Ok(profile)
    })
    .await
    .map_err(|e| format!("Внутренняя ошибка потока: {e}"))?
}

#[tauri::command]
pub fn get_git_status(project_id: String) -> Result<GitStatusResult, String> {
    let project = find_project_by_id(&project_id)?;
    let dir = expand_tilde(&project.project_dir);

    if !dir.exists() {
        return Ok(GitStatusResult {
            exists: false,
            is_repo: false,
            clean: true,
            changed_count: 0,
            branch: String::new(),
            summary: format!("Папка не найдена: {}", dir.display()),
            lines: Vec::new(),
        });
    }

    let (ok_repo, branch_out, _) =
        run_capture("git", &["rev-parse", "--abbrev-ref", "HEAD"], &dir)?;
    if !ok_repo {
        return Ok(GitStatusResult {
            exists: true,
            is_repo: false,
            clean: true,
            changed_count: 0,
            branch: String::new(),
            summary: "Не Git-репозиторий".to_string(),
            lines: Vec::new(),
        });
    }

    let branch = branch_out.trim().to_string();
    let (ok_status, status_out, err_out) = run_capture("git", &["status", "--porcelain"], &dir)?;
    if !ok_status {
        return Err(format!("Ошибка git status: {}", err_out.trim()));
    }

    let lines: Vec<String> = status_out
        .lines()
        .map(str::trim_end)
        .filter(|l| !l.is_empty())
        .map(String::from)
        .collect();
    let changed_count = lines.len();
    let clean = changed_count == 0;
    let summary = if clean {
        "Чисто".to_string()
    } else {
        format!("{} изм.", changed_count)
    };

    Ok(GitStatusResult {
        exists: true,
        is_repo: true,
        clean,
        changed_count,
        branch,
        summary,
        lines,
    })
}

#[tauri::command]
pub fn get_git_diff(project_id: String) -> Result<GitDiffResult, String> {
    let project = find_project_by_id(&project_id)?;
    let dir = expand_tilde(&project.project_dir);
    if !dir.exists() {
        return Err(format!("Папка проекта не найдена: {}", dir.display()));
    }

    let (_, status_short, _) = run_capture("git", &["status", "-s"], &dir)?;
    let (_, diff_text, _) = run_capture("git", &["diff"], &dir)?;

    let changed_count = status_short
        .lines()
        .filter(|l| !l.trim().is_empty())
        .count();

    Ok(GitDiffResult {
        status_short: status_short.trim_end().to_string(),
        diff_text,
        changed_count,
    })
}

#[tauri::command]
pub async fn git_commit(
    app: AppHandle,
    project_id: String,
    message: String,
) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let msg = message.trim().to_string();
        if msg.is_empty() {
            return Err("Сообщение коммита не может быть пустым".to_string());
        }

        let project = find_project_by_id(&project_id)?;
        let dir = expand_tilde(&project.project_dir);
        if !dir.exists() {
            return Err(format!("Папка проекта не найдена: {}", dir.display()));
        }

        emit_progress(
            &app,
            SyncProgressEvent::indeterminate("Сохранение изменений в Git..."),
        );
        emit_log(&app, "cmd", "$ git add -A");
        let (ok_add, _, err_add) = run_capture("git", &["add", "-A"], &dir)?;
        if !ok_add {
            emit_progress(&app, SyncProgressEvent::idle("Ошибка git add"));
            return Err(format!("Ошибка git add -A: {}", err_add.trim()));
        }

        emit_log(&app, "cmd", format!("$ git commit -m \"{}\"", msg));
        let (ok_commit, out_commit, err_commit) =
            run_capture("git", &["commit", "-m", &msg], &dir)?;
        if !ok_commit {
            let combined = format!("{}\n{}", out_commit.trim(), err_commit.trim());
            emit_log(&app, "warn", combined.trim());
            emit_progress(&app, SyncProgressEvent::idle("Коммит не выполнен"));
            return Err(combined.trim().to_string());
        }

        for line in out_commit.lines().filter(|l| !l.trim().is_empty()) {
            emit_log(&app, "success", line);
        }
        emit_progress(&app, SyncProgressEvent::done("Изменения сохранены в Git"));
        Ok(out_commit)
    })
    .await
    .map_err(|e| format!("Внутренняя ошибка потока: {e}"))?
}

#[tauri::command]
pub async fn git_undo(app: AppHandle, project_id: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let project = find_project_by_id(&project_id)?;
        let dir = expand_tilde(&project.project_dir);
        if !dir.exists() {
            return Err(format!("Папка проекта не найдена: {}", dir.display()));
        }

        emit_progress(
            &app,
            SyncProgressEvent::indeterminate("Безопасный откат Git..."),
        );

        emit_log(&app, "cmd", "$ git reset --hard HEAD");
        let (ok_reset, out_reset, err_reset) =
            run_capture("git", &["reset", "--hard", "HEAD"], &dir)?;
        if !ok_reset {
            emit_progress(&app, SyncProgressEvent::idle("Ошибка отката"));
            return Err(format!("Ошибка git reset --hard HEAD: {}", err_reset.trim()));
        }
        if !out_reset.trim().is_empty() {
            emit_log(&app, "info", out_reset.trim());
        }

        // STRICTLY `git clean -fd` WITHOUT `-x`
        emit_log(&app, "cmd", "$ git clean -fd");
        let (ok_clean, out_clean, err_clean) = run_capture("git", &["clean", "-fd"], &dir)?;
        if !ok_clean {
            emit_progress(&app, SyncProgressEvent::idle("Ошибка очистки"));
            return Err(format!("Ошибка git clean -fd: {}", err_clean.trim()));
        }
        for line in out_clean.lines().filter(|l| !l.trim().is_empty()) {
            emit_log(&app, "warn", line);
        }

        emit_log(
            &app,
            "success",
            "Откат завершён (git reset --hard HEAD + git clean -fd без -x).",
        );
        emit_progress(&app, SyncProgressEvent::done("Правки откачены"));
        Ok("ok".to_string())
    })
    .await
    .map_err(|e| format!("Внутренняя ошибка потока: {e}"))?
}

#[tauri::command]
pub async fn push_project(app: AppHandle, project_id: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let project = find_project_by_id(&project_id)?;
        let dir = expand_tilde(&project.project_dir);
        if !dir.exists() {
            return Err(format!("Папка проекта не найдена: {}", dir.display()));
        }

        emit_log(
            &app,
            "info",
            format!("=== PUSH: {} ({}) ===", project.name, project.remote_base),
        );

        let (snapshot_path, map_path, file_count) = build_snapshot_and_map(&project, &dir, &app)?;

        let remote_base = project.remote_base.trim_end_matches('/');
        let incoming_remote = format!("{}/incoming", remote_base);
        let current_remote = format!("{}/current", remote_base);

        emit_log(&app, "cmd", format!("$ rclone mkdir {}", incoming_remote));
        let (ok_mkdir, _, err_mkdir) =
            run_capture("rclone", &["mkdir", &incoming_remote], &dir)?;
        if !ok_mkdir {
            emit_progress(&app, SyncProgressEvent::idle("Ошибка rclone mkdir"));
            return Err(format!("Ошибка rclone mkdir: {}", err_mkdir.trim()));
        }

        let mut sync_args: Vec<String> = vec![
            "sync".into(),
            dir.to_string_lossy().to_string(),
            current_remote.clone(),
            "--create-empty-src-dirs=false".into(),
            "--exclude".into(),
            "PROJECT_SNAPSHOT.txt".into(),
            "--exclude".into(),
            "PROJECT_MAP.md".into(),
        ];

        if !project.filter_file.trim().is_empty() {
            let filter_path = dir.join(&project.filter_file);
            if filter_path.is_file() {
                sync_args.push("--filter-from".into());
                sync_args.push(filter_path.to_string_lossy().to_string());
                emit_log(
                    &app,
                    "info",
                    format!("Применён файл фильтра: {}", project.filter_file),
                );
            }
        }

        if let Err(e) = run_rclone_with_progress(
            &app,
            "Синхронизация кода с Google Drive (rclone sync)",
            &sync_args,
            Some(&dir),
        ) {
            emit_log(&app, "error", &e);
            emit_progress(&app, SyncProgressEvent::idle("Ошибка Push"));
            return Err(e);
        }

        let snap_args = vec![
            "copyto".into(),
            snapshot_path.to_string_lossy().to_string(),
            format!("{}/PROJECT_SNAPSHOT.txt", current_remote),
        ];
        if let Err(e) = run_rclone_with_progress(
            &app,
            "Загрузка PROJECT_SNAPSHOT.txt",
            &snap_args,
            Some(&dir),
        ) {
            emit_log(&app, "error", &e);
            emit_progress(&app, SyncProgressEvent::idle("Ошибка загрузки снапшота"));
            return Err(e);
        }

        let map_args = vec![
            "copyto".into(),
            map_path.to_string_lossy().to_string(),
            format!("{}/PROJECT_MAP.md", current_remote),
        ];
        if let Err(e) =
            run_rclone_with_progress(&app, "Загрузка PROJECT_MAP.md", &map_args, Some(&dir))
        {
            emit_log(&app, "error", &e);
            emit_progress(&app, SyncProgressEvent::idle("Ошибка загрузки карты"));
            return Err(e);
        }

        emit_log(
            &app,
            "success",
            format!(
                "Push успешно завершён! Отправлен проект и снапшот из {} файлов.",
                file_count
            ),
        );
        emit_progress(&app, SyncProgressEvent::done("Push успешно завершён"));
        Ok("ok".to_string())
    })
    .await
    .map_err(|e| format!("Внутренняя ошибка потока: {e}"))?
}

#[tauri::command]
pub async fn pull_project(app: AppHandle, project_id: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let project = find_project_by_id(&project_id)?;
        let dir = expand_tilde(&project.project_dir);
        if !dir.exists() {
            return Err(format!("Папка проекта не найдена: {}", dir.display()));
        }

        emit_log(
            &app,
            "info",
            format!(
                "=== PULL: {} ({}/incoming) ===",
                project.name, project.remote_base
            ),
        );

        let (ok_status, status_out, _) = run_capture("git", &["status", "--porcelain"], &dir)?;
        if ok_status && !status_out.trim().is_empty() {
            let msg = "Pull заблокирован: в локальном репозитории есть незафиксированные изменения. Сначала сохраните их в Git или откатите правки.";
            emit_log(&app, "error", msg);
            emit_progress(&app, SyncProgressEvent::idle("Pull заблокирован (грязный Git)"));
            return Err(msg.to_string());
        }

        let remote_base = project.remote_base.trim_end_matches('/');
        let incoming_remote = format!("{}/incoming", remote_base);

        let mut copy_args: Vec<String> = vec![
            "copy".into(),
            incoming_remote,
            dir.to_string_lossy().to_string(),
            "--create-empty-src-dirs=false".into(),
        ];

        if !project.filter_file.trim().is_empty() {
            let filter_path = dir.join(&project.filter_file);
            if filter_path.is_file() {
                copy_args.push("--filter-from".into());
                copy_args.push(filter_path.to_string_lossy().to_string());
            }
        }

        if let Err(e) = run_rclone_with_progress(
            &app,
            "Загрузка правок из incoming (rclone copy)",
            &copy_args,
            Some(&dir),
        ) {
            emit_log(&app, "error", &e);
            emit_progress(&app, SyncProgressEvent::idle("Ошибка Pull"));
            return Err(e);
        }

        if let Ok((true, status_s, _)) = run_capture("git", &["status", "-s"], &dir) {
            if status_s.trim().is_empty() {
                emit_log(&app, "info", "Локальных отличий после Pull не обнаружено.");
            } else {
                emit_log(&app, "info", "--- git status -s ---");
                for line in status_s.lines().filter(|l| !l.trim().is_empty()) {
                    emit_log(&app, "info", line);
                }
            }
        }

        if let Ok((true, diff_stat, _)) = run_capture("git", &["diff", "--stat"], &dir) {
            if !diff_stat.trim().is_empty() {
                emit_log(&app, "info", "--- git diff --stat ---");
                for line in diff_stat.lines().filter(|l| !l.trim().is_empty()) {
                    emit_log(&app, "dim", line);
                }
            }
        }

        emit_log(&app, "success", "Pull правок успешно завершён.");
        emit_progress(&app, SyncProgressEvent::done("Pull завершён"));
        Ok("ok".to_string())
    })
    .await
    .map_err(|e| format!("Внутренняя ошибка потока: {e}"))?
}

#[tauri::command]
pub async fn clear_incoming(app: AppHandle, project_id: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let project = find_project_by_id(&project_id)?;
        let remote_base = project.remote_base.trim_end_matches('/');
        let incoming_remote = format!("{}/incoming", remote_base);

        emit_log(
            &app,
            "warn",
            format!("=== CLEAR INCOMING: {} ===", incoming_remote),
        );

        let args = vec!["delete".into(), incoming_remote];
        if let Err(e) =
            run_rclone_with_progress(&app, "Очистка incoming на Google Drive", &args, None)
        {
            emit_log(&app, "error", &e);
            emit_progress(&app, SyncProgressEvent::idle("Ошибка очистки incoming"));
            return Err(e);
        }

        emit_log(&app, "success", "Папка incoming успешно очищена.");
        emit_progress(&app, SyncProgressEvent::done("Incoming очищен"));
        Ok("ok".to_string())
    })
    .await
    .map_err(|e| format!("Внутренняя ошибка потока: {e}"))?
}

#[tauri::command]
pub async fn deploy_project(app: AppHandle, project_id: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let project = find_project_by_id(&project_id)?;
        let dir = expand_tilde(&project.project_dir);
        if !dir.exists() {
            return Err(format!("Папка проекта не найдена: {}", dir.display()));
        }

        emit_log(&app, "info", format!("=== DEPLOY: {} ===", project.name));

        if !project.py_check_dir.trim().is_empty() {
            let check_dir = dir.join(&project.py_check_dir);
            if check_dir.is_dir() {
                emit_progress(
                    &app,
                    SyncProgressEvent::indeterminate("Проверка синтаксиса Python (py_compile)..."),
                );

                let py_files: Vec<String> = WalkDir::new(&check_dir)
                    .into_iter()
                    .filter_entry(|e| {
                        let name = e.file_name().to_string_lossy();
                        name != "__pycache__" && !name.starts_with('.')
                    })
                    .filter_map(Result::ok)
                    .filter(|e| {
                        e.file_type().is_file()
                            && e.path()
                                .extension()
                                .map(|ext| ext.eq_ignore_ascii_case("py"))
                                .unwrap_or(false)
                    })
                    .map(|e| e.path().to_string_lossy().to_string())
                    .collect();

                if !py_files.is_empty() {
                    let py_bin = resolve_python_bin(&dir, &project.py_venv_bin);
                    emit_log(
                        &app,
                        "info",
                        format!(
                            "Проверка {} Python-файлов через {}...",
                            py_files.len(),
                            py_bin
                        ),
                    );
                    let mut args = vec!["-m".to_string(), "py_compile".to_string()];
                    args.extend(py_files);

                    if let Err(e) = run_streaming_command(&app, &py_bin, &args, &dir) {
                        emit_log(&app, "error", format!("Ошибка py_compile: {e}"));
                        emit_progress(&app, SyncProgressEvent::idle("Ошибка py_compile"));
                        return Err(e);
                    }
                    emit_log(&app, "success", "Проверка py_compile пройдена без ошибок.");
                }
            }
        }

        let total_steps = project.deploy_steps.len();
        if total_steps == 0 {
            emit_log(&app, "info", "Шаги deploy_steps в профиле не заданы.");
        }

        for (i, step) in project.deploy_steps.iter().enumerate() {
            if step.cmd.is_empty() {
                continue;
            }
            let step_cwd = if step.cwd.trim().is_empty() || step.cwd.trim() == "." {
                dir.clone()
            } else {
                dir.join(&step.cwd)
            };

            let pct = ((i as f64 / total_steps.max(1) as f64) * 100.0).clamp(0.0, 99.0);
            emit_progress(
                &app,
                SyncProgressEvent {
                    stage: format!("Шаг {}/{}: {}", i + 1, total_steps, step.label),
                    percent: Some(pct),
                    indeterminate: false,
                    transfers: i as u64,
                    total_transfers: total_steps as u64,
                    bytes: 0,
                    total_bytes: 0,
                    speed_bps: 0.0,
                    speed_text: "выполняется".to_string(),
                    eta_seconds: None,
                    eta_text: "—".to_string(),
                    active: true,
                },
            );

            emit_log(
                &app,
                "info",
                format!("-> [{}/{}] {}", i + 1, total_steps, step.label),
            );

            let program = &step.cmd[0];
            let args: Vec<String> = step.cmd[1..].to_vec();

            if let Err(e) = run_streaming_command(&app, program, &args, &step_cwd) {
                emit_log(
                    &app,
                    "error",
                    format!("Шаг '{}' завершился ошибкой: {}", step.label, e),
                );
                emit_progress(&app, SyncProgressEvent::idle("Ошибка деплоя"));
                return Err(e);
            }
            emit_log(&app, "success", format!("Шаг '{}' выполнен.", step.label));
        }

        emit_log(&app, "success", "Сборка и деплой успешно завершены!");
        emit_progress(&app, SyncProgressEvent::done("Сборка и деплой завершены"));
        Ok("ok".to_string())
    })
    .await
    .map_err(|e| format!("Внутренняя ошибка потока: {e}"))?
}

fn resolve_python_bin(project_dir: &PathBuf, py_venv_bin: &str) -> String {
    if !py_venv_bin.trim().is_empty() {
        let candidate = project_dir.join(py_venv_bin);
        if candidate.is_file() {
            return candidate.to_string_lossy().to_string();
        }
        #[cfg(target_os = "windows")]
        {
            if let Some(venv_root) = candidate.parent().and_then(|p| p.parent()) {
                let win_candidate = venv_root.join("Scripts").join("python.exe");
                if win_candidate.is_file() {
                    return win_candidate.to_string_lossy().to_string();
                }
            }
        }
    }

    #[cfg(target_os = "windows")]
    {
        "python".to_string()
    }
    #[cfg(not(target_os = "windows"))]
    {
        "python3".to_string()
    }
}
