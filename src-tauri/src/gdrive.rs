use crate::config::get_config_dir;
use crate::models::{DriveFolder, DriveStatus};
use crate::process::{emit_log, is_rclone_available, new_command};
use regex::Regex;
use serde_json::Value;
use std::fs::{self, File};
use std::io::{self, BufRead, BufReader};
use std::process::Stdio;
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc, OnceLock,
};
use std::thread;
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};
use zip::ZipArchive;

fn oauth_url_regex() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| {
        Regex::new(r"https?://(?:127\.0\.0\.1|localhost):\d+/[^\s]+").expect("valid oauth url re")
    })
}

fn format_gb(bytes: u64) -> String {
    let gb = bytes as f64 / (1024.0 * 1024.0 * 1024.0);
    if gb >= 1.0 {
        format!("{:.1} ГБ", gb)
    } else {
        let mb = bytes as f64 / (1024.0 * 1024.0);
        format!("{:.0} МБ", mb)
    }
}

pub fn check_rclone_installed_impl() -> bool {
    is_rclone_available()
}

/// Downloads the official `rclone` archive for the current OS/arch and extracts the binary
/// into `<config_dir>/gwd-transit/bin/rclone(.exe)`.
pub fn install_rclone_impl(app: &AppHandle) -> Result<String, String> {
    let bin_dir = get_config_dir()?.join("bin");
    fs::create_dir_all(&bin_dir)
        .map_err(|e| format!("Не удалось создать папку {}: {e}", bin_dir.display()))?;

    let (url, target_bin_name) = match (std::env::consts::OS, std::env::consts::ARCH) {
        ("windows", "x86_64") => (
            "https://downloads.rclone.org/rclone-current-windows-amd64.zip",
            "rclone.exe",
        ),
        ("windows", "aarch64") => (
            "https://downloads.rclone.org/rclone-current-windows-arm64.zip",
            "rclone.exe",
        ),
        ("linux", "x86_64") => (
            "https://downloads.rclone.org/rclone-current-linux-amd64.zip",
            "rclone",
        ),
        ("linux", "aarch64") => (
            "https://downloads.rclone.org/rclone-current-linux-arm64.zip",
            "rclone",
        ),
        ("macos", "aarch64") => (
            "https://downloads.rclone.org/rclone-current-osx-arm64.zip",
            "rclone",
        ),
        ("macos", "x86_64") => (
            "https://downloads.rclone.org/rclone-current-osx-amd64.zip",
            "rclone",
        ),
        (os, arch) => {
            return Err(format!(
                "Автоустановка rclone не поддерживается для платформы {os}/{arch}"
            ))
        }
    };

    let zip_path = bin_dir.join("rclone-download.zip");
    if zip_path.exists() {
        let _ = fs::remove_file(&zip_path);
    }

    emit_log(app, "info", format!("Скачивание официального rclone ({url})..."));

    let zip_str = zip_path.to_string_lossy().to_string();
    let dl_out = new_command("curl")
        .args(["-fSL", "--retry", "2", "-o", &zip_str, url])
        .output()
        .map_err(|e| format!("Не удалось запустить curl для загрузки rclone: {e}"))?;

    if !dl_out.status.success() {
        let _ = fs::remove_file(&zip_path);
        let stderr = String::from_utf8_lossy(&dl_out.stderr);
        return Err(format!(
            "Ошибка скачивания rclone (проверьте интернет-соединение): {}",
            stderr.trim()
        ));
    }

    emit_log(app, "info", "Распаковка rclone...");

    let file = File::open(&zip_path)
        .map_err(|e| format!("Не удалось открыть скачанный архив rclone: {e}"))?;
    let mut archive = ZipArchive::new(file)
        .map_err(|e| format!("Повреждённый ZIP-архив rclone: {e}"))?;

    let dest_bin = bin_dir.join(target_bin_name);
    let mut extracted = false;

    for i in 0..archive.len() {
        let mut entry = archive
            .by_index(i)
            .map_err(|e| format!("Ошибка чтения записи в архиве: {e}"))?;
        if entry.is_dir() {
            continue;
        }
        let entry_name = entry.name().replace('\\', "/");
        let file_only = entry_name.rsplit('/').next().unwrap_or("");
        if file_only == target_bin_name {
            let mut out_file = File::create(&dest_bin)
                .map_err(|e| format!("Не удалось создать {}: {e}", dest_bin.display()))?;
            io::copy(&mut entry, &mut out_file)
                .map_err(|e| format!("Ошибка распаковки бинарника rclone: {e}"))?;
            extracted = true;
            break;
        }
    }

    let _ = fs::remove_file(&zip_path);

    if !extracted {
        return Err("В скачанном архиве не найден исполняемый файл rclone".to_string());
    }

    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let perms = fs::Permissions::from_mode(0o755);
        fs::set_permissions(&dest_bin, perms)
            .map_err(|e| format!("Не удалось выдать права +x на rclone: {e}"))?;
    }

    let ver_out = new_command("rclone")
        .arg("version")
        .output()
        .map_err(|e| format!("rclone распакован, но не запускается: {e}"))?;

    if !ver_out.status.success() {
        return Err("Проверка rclone version завершилась с ошибкой".to_string());
    }

    let ver_line = String::from_utf8_lossy(&ver_out.stdout)
        .lines()
        .next()
        .unwrap_or("rclone установлен")
        .trim()
        .to_string();

    emit_log(
        app,
        "success",
        format!("Успешно установлен {} в {}", ver_line, dest_bin.display()),
    );

    Ok(ver_line)
}

/// Checks whether a Google Drive remote (`gdrive:` or any drive remote) is configured in `rclone`.
pub fn check_gdrive_connection_impl() -> Result<DriveStatus, String> {
    if !is_rclone_available() {
        return Ok(DriveStatus {
            connected: false,
            remote_name: "gdrive".to_string(),
            used_space: "—".to_string(),
            total_space: "—".to_string(),
            message: "rclone не установлен".to_string(),
        });
    }

    let output = new_command("rclone")
        .arg("listremotes")
        .output()
        .map_err(|e| format!("Не удалось запустить rclone: {e}"))?;

    if !output.status.success() {
        return Ok(DriveStatus {
            connected: false,
            remote_name: "gdrive".to_string(),
            used_space: "—".to_string(),
            total_space: "—".to_string(),
            message: "rclone не настроен".to_string(),
        });
    }

    let remotes_raw = String::from_utf8_lossy(&output.stdout);
    let remotes: Vec<String> = remotes_raw
        .lines()
        .map(|l| l.trim().trim_end_matches(':').to_string())
        .filter(|l| !l.is_empty())
        .collect();

    let remote_name = if remotes.iter().any(|r| r == "gdrive") {
        "gdrive".to_string()
    } else if let Some(first) = remotes.first() {
        first.clone()
    } else {
        return Ok(DriveStatus {
            connected: false,
            remote_name: "gdrive".to_string(),
            used_space: "—".to_string(),
            total_space: "—".to_string(),
            message: "Google Диск не подключён".to_string(),
        });
    };

    let remote_spec = format!("{}:", remote_name);
    let about = new_command("rclone")
        .args(["about", &remote_spec, "--json"])
        .output();

    match about {
        Ok(out) if out.status.success() => {
            let text = String::from_utf8_lossy(&out.stdout);
            let json = serde_json::from_str::<Value>(&text).unwrap_or(Value::Null);
            let used = json.get("used").and_then(Value::as_u64);
            let total = json.get("total").and_then(Value::as_u64);

            Ok(DriveStatus {
                connected: true,
                remote_name: remote_name.clone(),
                used_space: used.map(format_gb).unwrap_or_else(|| "—".to_string()),
                total_space: total.map(format_gb).unwrap_or_else(|| "—".to_string()),
                message: format!("Подключён ({}:)", remote_name),
            })
        }
        _ => Ok(DriveStatus {
            connected: false,
            remote_name: remote_name.clone(),
            used_space: "—".to_string(),
            total_space: "—".to_string(),
            message: format!("Токен {}: требует повторной авторизации", remote_name),
        }),
    }
}

fn open_embedded_oauth_window(app: &AppHandle, auth_url: &str) {
    if let Some(existing) = app.get_webview_window("gdrive-auth") {
        let _ = existing.close();
    }
    match tauri::Url::parse(auth_url) {
        Ok(parsed) => {
            match WebviewWindowBuilder::new(app, "gdrive-auth", WebviewUrl::External(parsed))
                .title("GWD Transit · Подключение Google Диска")
                .inner_size(560.0, 720.0)
                .center()
                .build()
            {
                Ok(_) => {
                    emit_log(
                        app,
                        "info",
                        "Открыто встроенное окно авторизации Google Диска.",
                    );
                }
                Err(e) => {
                    emit_log(
                        app,
                        "warn",
                        format!("Не удалось открыть встроенное окно авторизации: {e}"),
                    );
                }
            }
        }
        Err(e) => {
            emit_log(app, "warn", format!("Некорректный URL авторизации: {e}"));
        }
    }
}

/// Launches `rclone config create <remote> drive`, intercepts the local OAuth URL,
/// opens it inside an embedded Tauri WebviewWindow, and closes the window upon completion.
pub fn connect_gdrive_oauth_impl(
    app: &AppHandle,
    remote_name: &str,
) -> Result<DriveStatus, String> {
    if !is_rclone_available() {
        return Err("rclone не установлен. Нажмите «Установить rclone автоматически».".to_string());
    }

    let clean_remote = remote_name.trim().trim_end_matches(':');
    let target_remote = if clean_remote.is_empty() {
        "gdrive"
    } else {
        clean_remote
    };

    emit_log(
        app,
        "cmd",
        format!("$ rclone config create {} drive", target_remote),
    );

    let mut cmd = new_command("rclone");
    cmd.args(["config", "create", target_remote, "drive"])
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    #[cfg(not(target_os = "windows"))]
    {
        cmd.env("BROWSER", "true");
    }

    let mut child = cmd
        .spawn()
        .map_err(|e| format!("Не удалось запустить rclone: {e}"))?;

    let stdout = child.stdout.take();
    let stderr = child.stderr.take();
    let opened = Arc::new(AtomicBool::new(false));

    let app_out = app.clone();
    let opened_out = Arc::clone(&opened);
    let out_handle = thread::spawn(move || {
        if let Some(pipe) = stdout {
            for line in BufReader::new(pipe).lines().map_while(Result::ok) {
                if !opened_out.load(Ordering::SeqCst) {
                    if let Some(m) = oauth_url_regex().find(&line) {
                        opened_out.store(true, Ordering::SeqCst);
                        open_embedded_oauth_window(&app_out, m.as_str());
                    }
                }
                if !line.trim().is_empty() {
                    emit_log(&app_out, "dim", line);
                }
            }
        }
    });

    let app_err = app.clone();
    let opened_err = Arc::clone(&opened);
    let err_handle = thread::spawn(move || {
        if let Some(pipe) = stderr {
            for line in BufReader::new(pipe).lines().map_while(Result::ok) {
                if !opened_err.load(Ordering::SeqCst) {
                    if let Some(m) = oauth_url_regex().find(&line) {
                        opened_err.store(true, Ordering::SeqCst);
                        open_embedded_oauth_window(&app_err, m.as_str());
                    }
                }
                if !line.trim().is_empty() {
                    emit_log(&app_err, "dim", line);
                }
            }
        }
    });

    let status = child
        .wait()
        .map_err(|e| format!("Ошибка ожидания rclone OAuth: {e}"))?;
    let _ = out_handle.join();
    let _ = err_handle.join();

    if let Some(win) = app.get_webview_window("gdrive-auth") {
        let _ = win.close();
    }

    if !status.success() {
        return Err(format!(
            "Авторизация Google Диска не завершена (код {})",
            status.code().unwrap_or(-1)
        ));
    }

    emit_log(
        app,
        "success",
        format!("Google Диск ({}:) успешно подключён!", target_remote),
    );
    check_gdrive_connection_impl()
}

fn format_remote_target(remote: &str, path: &str) -> String {
    let clean_remote = remote.trim().trim_end_matches(':');
    let clean_path = path.trim().trim_matches('/');
    if clean_path.is_empty() {
        format!("{}:", clean_remote)
    } else {
        format!("{}:{}", clean_remote, clean_path)
    }
}

/// Lists subdirectories at `<remote>:<path>` using `rclone lsjson --dirs-only`.
pub fn list_gdrive_dirs_impl(remote: &str, path: &str) -> Result<Vec<DriveFolder>, String> {
    let target = format_remote_target(remote, path);
    let output = new_command("rclone")
        .args(["lsjson", "--dirs-only", "--no-mimetype", &target])
        .output()
        .map_err(|e| format!("Не удалось выполнить rclone lsjson: {e}"))?;

    if !output.status.success() {
        let err = String::from_utf8_lossy(&output.stderr);
        return Err(format!("Ошибка чтения Google Диска ({}): {}", target, err.trim()));
    }

    let raw = String::from_utf8_lossy(&output.stdout);
    let items: Vec<Value> =
        serde_json::from_str(&raw).map_err(|e| format!("Некорректный JSON от rclone: {e}"))?;

    let base_prefix = path.trim().trim_matches('/');
    let mut folders: Vec<DriveFolder> = items
        .into_iter()
        .filter_map(|v| {
            let name = v.get("Name").and_then(Value::as_str)?.to_string();
            let id = v
                .get("ID")
                .and_then(Value::as_str)
                .unwrap_or("")
                .to_string();
            let mod_time = v
                .get("ModTime")
                .and_then(Value::as_str)
                .unwrap_or("")
                .to_string();
            let full_path = if base_prefix.is_empty() {
                name.clone()
            } else {
                format!("{}/{}", base_prefix, name)
            };
            Some(DriveFolder {
                name,
                path: full_path,
                id,
                mod_time,
            })
        })
        .collect();

    folders.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    Ok(folders)
}

/// Creates a new folder `<remote>:<path>/<folder_name>` on Google Drive.
pub fn create_gdrive_dir_impl(
    remote: &str,
    path: &str,
    folder_name: &str,
) -> Result<String, String> {
    let clean_name = folder_name.trim().trim_matches('/');
    if clean_name.is_empty() || clean_name.contains('/') || clean_name.contains('\\') {
        return Err("Некорректное имя папки".to_string());
    }

    let clean_path = path.trim().trim_matches('/');
    let rel_new = if clean_path.is_empty() {
        clean_name.to_string()
    } else {
        format!("{}/{}", clean_path, clean_name)
    };
    let full_target = format_remote_target(remote, &rel_new);

    let output = new_command("rclone")
        .args(["mkdir", &full_target])
        .output()
        .map_err(|e| format!("Не удалось выполнить rclone mkdir: {e}"))?;

    if !output.status.success() {
        let err = String::from_utf8_lossy(&output.stderr);
        return Err(format!("Ошибка создания папки {}: {}", full_target, err.trim()));
    }

    Ok(full_target)
}

/// Ensures `<remote_base>/current` and `<remote_base>/incoming` exist when binding a Drive folder.
pub fn ensure_buffer_subfolders_impl(remote_base: &str) -> Result<(), String> {
    let base = remote_base.trim().trim_end_matches('/');
    for sub in ["current", "incoming"] {
        let target = format!("{}/{}", base, sub);
        let output = new_command("rclone")
            .args(["mkdir", &target])
            .output()
            .map_err(|e| format!("Не удалось создать {}: {e}", target))?;
        if !output.status.success() {
            let err = String::from_utf8_lossy(&output.stderr);
            return Err(format!("Ошибка rclone mkdir {}: {}", target, err.trim()));
        }
    }
    Ok(())
}