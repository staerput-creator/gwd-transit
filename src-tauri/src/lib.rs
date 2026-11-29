mod commands;
mod config;
mod gdrive;
mod models;
mod process;
mod snapshot;

#[tauri::command]
fn check_rclone_installed() -> bool {
    gdrive::check_rclone_installed_impl()
}

#[tauri::command]
async fn install_rclone(app: tauri::AppHandle) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || gdrive::install_rclone_impl(&app))
        .await
        .map_err(|e| format!("Ошибка потока установки rclone: {e}"))?
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            commands::get_projects,
            commands::save_project,
            commands::delete_project,
            commands::detect_project_profile,
            commands::prepare_project_workspace,
            check_rclone_installed,
            install_rclone,
            commands::check_gdrive_connection,
            commands::connect_gdrive_oauth,
            commands::list_gdrive_dirs,
            commands::create_gdrive_dir,
            commands::bind_gdrive_folder,
            commands::open_config_file,
            commands::reveal_in_folder,
            commands::export_project_zip,
            commands::import_project_zip,
            commands::get_git_status,
            commands::get_git_diff,
            commands::git_commit,
            commands::git_undo,
            commands::push_project,
            commands::pull_project,
            commands::clear_incoming,
            commands::deploy_project,
        ])
        .run(tauri::generate_context!())
        .expect("error while running GWD Transit");
}