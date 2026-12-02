mod disk;

use std::path::PathBuf;
use tauri::{AppHandle, Manager};
use tauri_plugin_dialog::DialogExt;

/// The record's file name, in the app's data folder
const RECORD_FILE: &str = "record.json";
/// The folder beside the record that holds its daily copies
const COPIES_FOLDER: &str = "copies";
/// How many daily copies are kept: a month back, so a fault noticed at the month's report can still be undone
const KEEP_COPIES: usize = 31;
/// The machine's own settings, such as the theme, beside the record; never exported
const SETTINGS_FILE: &str = "settings.json";

// ======================================
//                 Init
// ======================================

/// Builds the app: the updater plugin (a newer release, checked against the signing key's public half in
/// tauri.conf.json), the process plugin (the app started again once an update is installed), the dialog plugin (the
/// handover's save and open dialogs), the log plugin in debug builds, the commands the interface may invoke, then the
/// window from tauri.conf.json. Used once, by `main`, when the app starts.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            load_record,
            save_record,
            copy_record,
            copy_record_now,
            newest_copy,
            export_record,
            pick_handover,
            load_settings,
            save_settings
        ])
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}

// ======================================
//                 API
// ======================================

/// Reads the record as text for the TypeScript half, or `None` when there is no record yet. Invoked by `loadRecord`
/// once, when the app starts.
#[tauri::command]
fn load_record(app: AppHandle) -> Result<Option<String>, String> {
    let folder = data_folder(&app)?;
    disk::read_text(&folder.join(RECORD_FILE)).map_err(|e| e.to_string())
}

/// Saves the record's text safely. Invoked by `saveRecord` after every change, such as a stop.
#[tauri::command]
fn save_record(app: AppHandle, json: String) -> Result<(), String> {
    let folder = data_folder(&app)?;
    disk::save_safely(&folder.join(RECORD_FILE), &json).map_err(|e| e.to_string())
}

/// Keeps the day's copy of the record, unless `today` (`YYYY-MM-DD`, the machine's local date, given by the
/// TypeScript half) has one or it is the same as the newest. Invoked by `copyRecord` when the app starts, once the
/// record has passed the check.
#[tauri::command]
fn copy_record(app: AppHandle, today: String) -> Result<(), String> {
    let folder = data_folder(&app)?;
    disk::copy_once_a_day(
        &folder.join(RECORD_FILE),
        &folder.join(COPIES_FOLDER),
        &today,
        KEEP_COPIES,
    )
    .map_err(|e| e.to_string())
}

/// Copies the record into the copies folder now, named by `stamp` (`YYYY-MM-DD_HHMM`, the machine's local day and time,
/// given by the TypeScript half), whatever copies the day has. Invoked by `copyRecordNow` before an import replaces the
/// record ("Handover between machines").
#[tauri::command]
fn copy_record_now(app: AppHandle, stamp: String) -> Result<(), String> {
    let folder = data_folder(&app)?;
    disk::copy_now(
        &folder.join(RECORD_FILE),
        &folder.join(COPIES_FOLDER),
        &stamp,
        KEEP_COPIES,
    )
    .map_err(|e| e.to_string())
}

/// Opens the system's save dialog in Downloads, suggesting `name`, and saves the handover file's text `json` safely
/// where the owner chose. Returns whether it was saved; `false` when the dialog was cancelled. Invoked by `exportRecord`
/// from "Exportera". Async, so the dialog waits off the window's own thread.
#[tauri::command]
async fn export_record(app: AppHandle, json: String, name: String) -> Result<bool, String> {
    let mut dialog = app
        .dialog()
        .file()
        .set_file_name(&name)
        .add_filter("TimeFold", &["json"]);
    if let Ok(downloads) = app.path().download_dir() {
        dialog = dialog.set_directory(downloads);
    }
    let Some(chosen) = dialog.blocking_save_file() else {
        return Ok(false);
    };
    let path = chosen.into_path().map_err(|e| e.to_string())?;
    disk::save_safely(&path, &json).map_err(|e| e.to_string())?;
    Ok(true)
}

/// Opens the system's open dialog, showing `.json` files, and reads the file chosen as text, or `None` when the dialog
/// was cancelled. Invoked by `pickHandover` from "Importera". Async, so the dialog waits off the window's own thread.
#[tauri::command]
async fn pick_handover(app: AppHandle) -> Result<Option<String>, String> {
    let Some(chosen) = app
        .dialog()
        .file()
        .add_filter("TimeFold", &["json"])
        .blocking_pick_file()
    else {
        return Ok(None);
    };
    let path = chosen.into_path().map_err(|e| e.to_string())?;
    disk::read_text(&path).map_err(|e| e.to_string())
}

/// The newest daily copy as its day (`YYYY-MM-DD`, from its name) and its text, or `None` when there is none.
/// Invoked by `newestCopy` when the record cannot be read.
#[tauri::command]
fn newest_copy(app: AppHandle) -> Result<Option<(String, String)>, String> {
    let folder = data_folder(&app)?.join(COPIES_FOLDER);
    let Some(newest) = disk::list_copies(&folder)
        .map_err(|e| e.to_string())?
        .into_iter()
        .next()
    else {
        return Ok(None);
    };
    let day = disk::copy_day(&newest);
    let text = disk::read_text(&newest).map_err(|e| e.to_string())?;
    Ok(text.map(|text| (day, text)))
}

/// Reads this machine's settings as text, or `None` when there are none yet. Invoked by `loadSettings` once, when the
/// app starts.
#[tauri::command]
fn load_settings(app: AppHandle) -> Result<Option<String>, String> {
    let folder = data_folder(&app)?;
    disk::read_text(&folder.join(SETTINGS_FILE)).map_err(|e| e.to_string())
}

/// Saves this machine's settings safely; no daily copies, since they only hold the theme. Invoked by `saveSettings`
/// after each change, such as a click on the theme button.
#[tauri::command]
fn save_settings(app: AppHandle, json: String) -> Result<(), String> {
    let folder = data_folder(&app)?;
    disk::save_safely(&folder.join(SETTINGS_FILE), &json).map_err(|e| e.to_string())
}

// ======================================
//               Helpers
// ======================================

/// The app's data folder (named by the identifier in tauri.conf.json), made if it does not exist yet. Used by every
/// command: on Linux, `~/.local/share/io.github.j-manlans.timefold`.
fn data_folder(app: &AppHandle) -> Result<PathBuf, String> {
    let folder = app.path().app_data_dir().map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&folder).map_err(|e| e.to_string())?;
    Ok(folder)
}
