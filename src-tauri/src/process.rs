use crate::models::{SyncLogEvent, SyncProgressEvent};
use chrono::Local;
use serde_json::Value;
use std::io::{BufRead, BufReader};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::thread;
use tauri::{AppHandle, Emitter};

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x08000000;

/// Resolves `rclone` binary from app-managed `<config_dir>/gwd-transit/bin/`,
/// common package manager paths (`winget`, `scoop`, `choco`, `~/.local/bin`), or system `PATH`.
pub fn resolve_rclone_binary() -> PathBuf {
    #[cfg(target_os = "windows")]
    let bin_name = "rclone.exe";
    #[cfg(not(target_os = "windows"))]
    let bin_name = "rclone";

    // 1. App-managed binary directory
    if let Some(cfg) = dirs::config_dir() {
        let local_bin = cfg.join("gwd-transit").join("bin").join(bin_name);
        if local_bin.is_file() {
            return local_bin;
        }
    }

    // 2. Common Windows install locations
    #[cfg(target_os = "windows")]
    {
        if let Some(local_app) = dirs::data_local_dir() {
            let winget_link = local_app
                .join("Microsoft")
                .join("WinGet")
                .join("Links")
                .join("rclone.exe");
            if winget_link.is_file() {
                return winget_link;
            }
        }
        if let Some(home) = dirs::home_dir() {
            let scoop_shim = home.join("scoop").join("shims").join("rclone.exe");
            if scoop_shim.is_file() {
                return scoop_shim;
            }
        }
        for candidate in [
            r"C:\ProgramData\chocolatey\bin\rclone.exe",
            r"C:\rclone\rclone.exe",
        ] {
            let p = PathBuf::from(candidate);
            if p.is_file() {
                return p;
            }
        }
    }

    // 3. Common Linux / macOS install locations
    #[cfg(not(target_os = "windows"))]
    {
        if let Some(home) = dirs::home_dir() {
            let user_bin = home.join(".local").join("bin").join("rclone");
            if user_bin.is_file() {
                return user_bin;
            }
        }
        for candidate in ["/usr/local/bin/rclone", "/usr/bin/rclone"] {
            let p = PathBuf::from(candidate);
            if p.is_file() {
                return p;
            }
        }
    }

    // 4. Fallback to system PATH
    PathBuf::from(bin_name)
}

/// Checks whether `rclone` can be executed on this machine.
pub fn is_rclone_available() -> bool {
    let bin = resolve_rclone_binary();
    if bin.is_file() {
        return true;
    }
    new_command("rclone")
        .arg("version")
        .output()
        .map(|o| o.status.success())
        .unwrap_or(false)
}

/// Creates a cross-platform `Command` with `CREATE_NO_WINDOW` on Windows,
/// automatic `rclone` binary discovery, and `.cmd` resolution for Node-based CLIs on Windows.
pub fn new_command(program: &str) -> Command {
    if program == "rclone" {
        let rclone_bin = resolve_rclone_binary();
        #[cfg(target_os = "windows")]
        {
            let mut cmd = Command::new(rclone_bin);
            cmd.creation_flags(CREATE_NO_WINDOW);
            return cmd;
        }
        #[cfg(not(target_os = "windows"))]
        {
            return Command::new(rclone_bin);
        }
    }

    #[cfg(target_os = "windows")]
    {
        let resolved = match program {
            "npm" => "npm.cmd",
            "npx" => "npx.cmd",
            "yarn" => "yarn.cmd",
            "pnpm" => "pnpm.cmd",
            other => other,
        };
        let mut cmd = Command::new(resolved);
        cmd.creation_flags(CREATE_NO_WINDOW);
        cmd
    }

    #[cfg(not(target_os = "windows"))]
    {
        Command::new(program)
    }
}

pub fn emit_log(app: &AppHandle, level: &str, message: impl Into<String>) {
    let payload = SyncLogEvent {
        level: level.to_string(),
        message: message.into(),
        timestamp: Local::now().format("%H:%M:%S").to_string(),
    };
    let _ = app.emit("sync-log", payload);
}

pub fn emit_progress(app: &AppHandle, progress: SyncProgressEvent) {
    let _ = app.emit("sync-progress", progress);
}

pub fn format_eta(seconds: Option<f64>) -> String {
    let Some(val) = seconds else {
        return "расчёт...".to_string();
    };
    if !val.is_finite() {
        return "расчёт...".to_string();
    }
    let sec = val as i64;
    if sec <= 0 {
        return "< 1 сек".to_string();
    }
    if sec < 60 {
        return format!("~{} сек", sec);
    }
    let mins = sec / 60;
    let rem = sec % 60;
    format!("~{} мин {} сек", mins, rem)
}

pub fn format_speed(bps: f64) -> String {
    if !bps.is_finite() || bps <= 0.0 {
        return "—".to_string();
    }
    if bps < 1024.0 {
        return format!("{:.0} Б/с", bps);
    }
    if bps < 1024.0 * 1024.0 {
        return format!("{:.1} КБ/с", bps / 1024.0);
    }
    format!("{:.2} МБ/с", bps / (1024.0 * 1024.0))
}

/// Runs `rclone` with `--use-json-log --stats 0.5s --stats-log-level NOTICE`,
/// streaming real-time progress metrics to `sync-progress` and log messages to `sync-log`.
pub fn run_rclone_with_progress(
    app: &AppHandle,
    stage_label: &str,
    args: &[String],
    cwd: Option<&Path>,
) -> Result<(), String> {
    let mut full_args = args.to_vec();
    if !full_args.iter().any(|a| a == "--use-json-log") {
        full_args.push("--use-json-log".to_string());
    }
    if !full_args.iter().any(|a| a == "--stats") {
        full_args.push("--stats".to_string());
        full_args.push("0.5s".to_string());
    }
    if !full_args.iter().any(|a| a == "--stats-log-level") {
        full_args.push("--stats-log-level".to_string());
        full_args.push("NOTICE".to_string());
    }

    emit_log(app, "cmd", format!("$ rclone {}", full_args.join(" ")));
    emit_progress(app, SyncProgressEvent::indeterminate(stage_label));

    let mut cmd = new_command("rclone");
    cmd.args(&full_args)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    if let Some(dir) = cwd {
        cmd.current_dir(dir);
    }

    let mut child = cmd.spawn().map_err(|e| {
        format!("Не удалось запустить rclone (установите rclone через окно Google Диска): {e}")
    })?;

    let stdout = child.stdout.take();
    let stderr = child.stderr.take();

    let app_out = app.clone();
    let stage_out = stage_label.to_string();
    let out_handle = thread::spawn(move || {
        if let Some(pipe) = stdout {
            let reader = BufReader::new(pipe);
            for line in reader.lines().map_while(Result::ok) {
                handle_rclone_line(&app_out, &stage_out, &line);
            }
        }
    });

    let app_err = app.clone();
    let stage_err = stage_label.to_string();
    let err_handle = thread::spawn(move || {
        if let Some(pipe) = stderr {
            let reader = BufReader::new(pipe);
            for line in reader.lines().map_while(Result::ok) {
                handle_rclone_line(&app_err, &stage_err, &line);
            }
        }
    });

    let status = child
        .wait()
        .map_err(|e| format!("Ошибка ожидания процесса rclone: {e}"))?;
    let _ = out_handle.join();
    let _ = err_handle.join();

    if !status.success() {
        let code = status.code().unwrap_or(-1);
        return Err(format!("rclone завершился с кодом {}", code));
    }

    Ok(())
}

fn handle_rclone_line(app: &AppHandle, stage_label: &str, raw_line: &str) {
    let trimmed = raw_line.trim();
    if trimmed.is_empty() {
        return;
    }

    if let Ok(json) = serde_json::from_str::<Value>(trimmed) {
        if let Some(stats) = json.get("stats") {
            let bytes = stats.get("bytes").and_then(Value::as_u64).unwrap_or(0);
            let total_bytes = stats.get("totalBytes").and_then(Value::as_u64).unwrap_or(0);
            let transfers = stats.get("transfers").and_then(Value::as_u64).unwrap_or(0);
            let total_transfers = stats
                .get("totalTransfers")
                .and_then(Value::as_u64)
                .unwrap_or(0);
            let speed_bps = stats.get("speed").and_then(Value::as_f64).unwrap_or(0.0);
            let eta_seconds = stats.get("eta").and_then(Value::as_f64);

            let (percent, indeterminate) = if total_bytes > 0 {
                let pct = ((bytes as f64 / total_bytes as f64) * 100.0).clamp(0.0, 100.0);
                (Some(pct), false)
            } else if total_transfers > 0 {
                let pct = ((transfers as f64 / total_transfers as f64) * 100.0).clamp(0.0, 100.0);
                (Some(pct), false)
            } else {
                (None, true)
            };

            emit_progress(
                app,
                SyncProgressEvent {
                    stage: stage_label.to_string(),
                    percent,
                    indeterminate,
                    transfers,
                    total_transfers,
                    bytes,
                    total_bytes,
                    speed_bps,
                    speed_text: format_speed(speed_bps),
                    eta_seconds,
                    eta_text: format_eta(eta_seconds),
                    active: true,
                },
            );
            return;
        }

        // Non-stats structured log line
        let rclone_level = json
            .get("level")
            .and_then(Value::as_str)
            .unwrap_or("info")
            .to_lowercase();
        let msg = json
            .get("msg")
            .and_then(Value::as_str)
            .unwrap_or("")
            .trim();
        let obj = json
            .get("object")
            .and_then(Value::as_str)
            .unwrap_or("")
            .trim();

        if !msg.is_empty() {
            let ui_level = match rclone_level.as_str() {
                "error" | "critical" => "error",
                "warning" => "warn",
                _ => "info",
            };
            let formatted = if obj.is_empty() {
                msg.to_string()
            } else {
                format!("{}: {}", obj, msg)
            };
            emit_log(app, ui_level, formatted);
        }
    } else {
        emit_log(app, "dim", trimmed);
    }
}

/// Runs an arbitrary CLI command, streaming stdout and stderr to `sync-log` in real time.
pub fn run_streaming_command(
    app: &AppHandle,
    program: &str,
    args: &[String],
    cwd: &Path,
) -> Result<(), String> {
    emit_log(
        app,
        "cmd",
        format!("$ {} {} (cwd: {})", program, args.join(" "), cwd.display()),
    );

    let mut cmd = new_command(program);
    cmd.args(args)
        .current_dir(cwd)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    let mut child = cmd
        .spawn()
        .map_err(|e| format!("Не удалось запустить '{}': {e}", program))?;

    let stdout = child.stdout.take();
    let stderr = child.stderr.take();

    let app_out = app.clone();
    let out_handle = thread::spawn(move || {
        if let Some(pipe) = stdout {
            let reader = BufReader::new(pipe);
            for line in reader.lines().map_while(Result::ok) {
                if !line.trim().is_empty() {
                    emit_log(&app_out, "info", line);
                }
            }
        }
    });

    let app_err = app.clone();
    let err_handle = thread::spawn(move || {
        if let Some(pipe) = stderr {
            let reader = BufReader::new(pipe);
            for line in reader.lines().map_while(Result::ok) {
                if !line.trim().is_empty() {
                    emit_log(&app_err, "warn", line);
                }
            }
        }
    });

    let status = child
        .wait()
        .map_err(|e| format!("Ошибка ожидания '{}': {e}", program))?;
    let _ = out_handle.join();
    let _ = err_handle.join();

    if !status.success() {
        let code = status.code().unwrap_or(-1);
        return Err(format!("Команда '{}' завершилась с кодом {}", program, code));
    }

    Ok(())
}

/// Runs a short synchronous command and captures its stdout/stderr.
pub fn run_capture(program: &str, args: &[&str], cwd: &Path) -> Result<(bool, String, String), String> {
    let output = new_command(program)
        .args(args)
        .current_dir(cwd)
        .output()
        .map_err(|e| format!("Не удалось запустить '{}': {e}", program))?;

    let stdout = String::from_utf8_lossy(&output.stdout).to_string();
    let stderr = String::from_utf8_lossy(&output.stderr).to_string();
    Ok((output.status.success(), stdout, stderr))
}