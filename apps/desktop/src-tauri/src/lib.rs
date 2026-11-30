//! نور لأمي — Windows: one window that runs the extension's interface and scheduler, kept alive in the tray.
//! Closing the window hides it; «خروج» in the tray menu quits. A second launch shows the running window.
//! Starting with Windows is enabled only when the user agrees (ui/desktop.js), and then starts hidden (--hidden).
//! Nothing is sent anywhere: settings live in one JSON file in the app's own data folder.
//!
//! Phase 2 (the adhan):
//! - a native clock thread wakes the page at the exact alarm time and every 30 s, so a hidden window is never late,
//!   and tells it when Windows wakes from sleep (the extension then skips an adhan more than 10 minutes late);
//! - Windows notifications of our own (toast.rs): the adhan's stays on screen with «⏹ إيقاف الأذان», and is removed
//!   when the adhan ends;
//! - the tray menu: next prayer, stop the adhan (while it plays), mute 30/60/90 minutes; its tooltip shows the next prayer.
//!
//! Phase 4 (listening): play/pause of what is playing and a sleep timer in the tray menu. The media keys and Windows'
//! media controls are the page's Media Session (ui/desktop.js).
//!
//! Phase 5: the site in a «library» window and the optional search shortcut (library.rs).

use std::collections::HashMap;
use std::fs;
use std::sync::atomic::{AtomicI64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use serde::Serialize;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, Wry, WindowEvent};

#[cfg(windows)]
mod toast;
#[cfg(windows)]
mod msix;
mod library;

fn packaged() -> bool {
    #[cfg(windows)]
    return msix::packaged();
    #[cfg(not(windows))]
    false
}

// ---- starting with Windows: the Run key (NSIS build) or the package's StartupTask (MSIX build) ----
/// Async: the StartupTask calls wait on Windows and must not run on the window's thread.
#[tauri::command]
async fn autostart_get(app: AppHandle) -> Result<bool, String> {
    #[cfg(windows)]
    if packaged() { return msix::startup_enabled(); }
    run_key(&app)?.is_enabled().map_err(|e| e.to_string())
}

/// The Run key entry: the current user only (HKCU), under the product name, started with `--hidden` (the same entry
/// tauri-plugin-autostart wrote in 0.1–0.5, which wrote to HKLM when run as administrator).
fn run_key(app: &AppHandle) -> Result<auto_launch::AutoLaunch, String> {
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    let name = app.config().product_name.clone().unwrap_or_else(|| "Noor Li Ummi".into());
    let mut b = auto_launch::AutoLaunchBuilder::new();
    b.set_app_name(&name).set_app_path(&exe.display().to_string()).set_args(&["--hidden"]);
    #[cfg(windows)]
    b.set_windows_enable_mode(auto_launch::WindowsEnableMode::CurrentUser);
    b.build().map_err(|e| e.to_string())
}

/// Returns whether it is on afterwards (in the MSIX build Windows may refuse: the user turned it off in Settings).
#[tauri::command]
async fn autostart_set(app: AppHandle, on: bool) -> Result<bool, String> {
    #[cfg(windows)]
    if packaged() { return msix::set_startup(on); }
    let m = run_key(&app)?;
    if on { m.enable() } else { m.disable() }.map_err(|e| e.to_string())?;
    m.is_enabled().map_err(|e| e.to_string())
}

/// Started by Windows at sign-in (either build): stay in the tray.
fn started_hidden() -> bool {
    #[cfg(windows)]
    if msix::started_by_windows() { return true; }
    std::env::args().any(|a| a == "--hidden")
}

const TRAY: &str = "main";

fn now_ms() -> i64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as i64).unwrap_or(0)
}

fn show(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}

fn store_path(app: &AppHandle) -> Result<std::path::PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("storage.json"))
}

/// chrome.storage.local for the extension's code (ui/platform.js): the whole store, read once at start.
#[tauri::command]
fn kv_load(app: AppHandle) -> Result<serde_json::Value, String> {
    let p = store_path(&app)?;
    match fs::read_to_string(&p) {
        Ok(s) => Ok(serde_json::from_str(&s).unwrap_or_else(|_| serde_json::json!({}))),
        Err(_) => Ok(serde_json::json!({})),
    }
}

/// Saves the store atomically (temp file, then rename), so a crash never leaves half a file.
#[tauri::command]
fn kv_save(app: AppHandle, data: serde_json::Value) -> Result<(), String> {
    let p = store_path(&app)?;
    let tmp = p.with_extension("json.tmp");
    fs::write(&tmp, serde_json::to_vec(&data).map_err(|e| e.to_string())?).map_err(|e| e.to_string())?;
    fs::rename(&tmp, &p).map_err(|e| e.to_string())
}

// ---- the clock: exact wake-ups for chrome.alarms, and waking from sleep ----
struct Wake(Arc<AtomicI64>);

/// The time (ms since 1970) of the nearest alarm; 0 = none. The clock thread emits `noor://tick` then.
#[tauri::command]
fn wake_at(state: tauri::State<'_, Wake>, at: f64) {
    state.0.store(at.max(0.0) as i64, Ordering::SeqCst);
}

fn start_clock(app: AppHandle, wake: Arc<AtomicI64>) {
    std::thread::spawn(move || {
        let mut last = now_ms();
        let mut last_tick = last;
        loop {
            std::thread::sleep(Duration::from_secs(1));
            let n = now_ms();
            // The thread did not run for a while: Windows slept (or the clock was changed).
            if n - last > 15_000 || n < last {
                let _ = app.emit("noor://resume", n - last);
            }
            let due = wake.load(Ordering::SeqCst);
            if (due > 0 && n >= due) || n - last_tick >= 30_000 || n < last_tick {
                if due > 0 && n >= due {
                    let _ = wake.compare_exchange(due, 0, Ordering::SeqCst, Ordering::SeqCst);
                }
                last_tick = n;
                let _ = app.emit("noor://tick", n);
            }
            last = n;
        }
    });
}

// ---- notifications ----
#[tauri::command]
fn toast_show(app: AppHandle, id: String, title: String, body: String, button: Option<String>, sticky: bool, silent: bool) -> Result<(), String> {
    #[cfg(windows)]
    return toast::show(&app, &id, &title, &body, button.as_deref(), sticky, silent);
    #[cfg(not(windows))]
    { let _ = (app, id, title, body, button, sticky, silent); Ok(()) }
}

#[tauri::command]
fn toast_clear(app: AppHandle, id: String) {
    #[cfg(windows)]
    toast::clear(&app, &id);
    #[cfg(not(windows))]
    let _ = (app, id);
}

// ---- the tray ----
/// The menu, by id. Its words and which items are enabled come from the page, in the user's language (set_tray).
struct Tray {
    items: HashMap<&'static str, MenuItem<Wry>>,
    subs: HashMap<&'static str, Submenu<Wry>>,
}
struct TrayState(Mutex<Option<Tray>>);

/// `text`: id → words (items and submenus); `enabled`: id → on/off, for the items that depend on the moment.
#[tauri::command]
fn set_tray(app: AppHandle, state: tauri::State<'_, TrayState>, tooltip: String, text: HashMap<String, String>, enabled: HashMap<String, bool>) {
    if let Some(t) = app.tray_by_id(TRAY) {
        let _ = t.set_tooltip(Some(tooltip.as_str()));
    }
    if let Some(m) = state.0.lock().unwrap().as_ref() {
        for (id, words) in &text {
            if let Some(i) = m.items.get(id.as_str()) { let _ = i.set_text(words); }
            if let Some(s) = m.subs.get(id.as_str()) { let _ = s.set_text(words); }
        }
        for (id, on) in &enabled {
            if let Some(i) = m.items.get(id.as_str()) { let _ = i.set_enabled(*on); }
        }
    }
}

#[derive(Clone, Serialize)]
struct TrayAction {
    action: &'static str,
    minutes: u32,
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let wake = Arc::new(AtomicI64::new(0));
    tauri::Builder::default()
        // Must be the first plugin: a second launch only shows the window that is already running.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| show(app)))
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_clipboard_manager::init())
        .manage(Wake(wake.clone()))
        .manage(TrayState(Mutex::new(None)))
        .manage(library::SearchBase(Mutex::new("https://noorliummi.io/search".into())))
        .invoke_handler(tauri::generate_handler![kv_load, kv_save, wake_at, toast_show, toast_clear, set_tray, autostart_get, autostart_set, library::open_library, library::set_search_shortcut])
        .setup(move |app| {
            // The main window runs the app's own pages only: a link to the site opens the library window, any other
            // link the default browser (library.rs).
            let cfg = app.config().app.windows.iter().find(|w| w.label == "main").cloned().expect("main window config");
            let (h1, h2) = (app.handle().clone(), app.handle().clone());
            tauri::WebviewWindowBuilder::from_config(app.handle(), &cfg)?
                .on_navigation(move |u| {
                    if library::is_app(u) { return true; }
                    library::route(&h1, u);
                    false
                })
                .on_new_window(move |u, _| {
                    library::route(&h2, &u);
                    tauri::webview::NewWindowResponse::<Wry>::Deny
                })
                .build()?;
            // Arabic until the page sets the user's language (set_tray).
            let mut items: HashMap<&'static str, MenuItem<Wry>> = HashMap::new();
            let mut item = |id: &'static str, words: &str, on: bool| -> tauri::Result<MenuItem<Wry>> {
                let i = MenuItem::with_id(app, id, words, on, None::<&str>)?;
                items.insert(id, i.clone());
                Ok(i)
            };
            let next = item("next", "نور لأمي", false)?;
            let open = item("open", "فتح نور لأمي", true)?;
            let lib = item("library", "المكتبة", true)?;
            let play = item("play", "⏯", false)?;
            let stop = item("stop", "⏹ إيقاف الأذان", false)?;
            let (m30, m60, m90, unmute) = (item("m30", "٣٠ دقيقة", true)?, item("m60", "٦٠ دقيقة", true)?, item("m90", "٩٠ دقيقة", true)?, item("unmute", "إلغاء الكتم", false)?);
            let (s15, s30, s60, s90, s0) = (item("s15", "١٥ دقيقة", true)?, item("s30", "٣٠ دقيقة", true)?, item("s60", "٦٠ دقيقة", true)?, item("s90", "٩٠ دقيقة", true)?, item("s0", "إلغاء", false)?);
            let quit = item("quit", "خروج", true)?;
            let mute = Submenu::with_id_and_items(app, "mute", "كتم مؤقت", true, &[&m30, &m60, &m90, &unmute])?;
            let sleep = Submenu::with_id_and_items(app, "sleep", "مؤقت النوم", true, &[&s15, &s30, &s60, &s90, &s0])?;
            let subs = HashMap::from([("mute", mute.clone()), ("sleep", sleep.clone())]);
            let sep1 = PredefinedMenuItem::separator(app)?;
            let sep2 = PredefinedMenuItem::separator(app)?;
            let menu = Menu::with_items(app, &[&next, &sep1, &open, &lib, &play, &stop, &mute, &sleep, &sep2, &quit])?;
            TrayIconBuilder::with_id(TRAY)
                .icon(app.default_window_icon().cloned().expect("app icon"))
                .tooltip("نور لأمي")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, e| {
                    let act = |action, minutes| { let _ = app.emit("noor://tray", TrayAction { action, minutes }); };
                    match e.id.as_ref() {
                        "open" | "next" => show(app),
                        // The page knows the user's language, so it picks the address (ui/desktop.js).
                        "library" => act("library", 0),
                        "stop" => act("stop", 0),
                        "m30" => act("mute", 30),
                        "m60" => act("mute", 60),
                        "m90" => act("mute", 90),
                        "unmute" => act("mute", 0),
                        "play" => act("play", 0),
                        "s15" => act("sleep", 15),
                        "s30" => act("sleep", 30),
                        "s60" => act("sleep", 60),
                        "s90" => act("sleep", 90),
                        "s0" => act("sleep", 0),
                        "quit" => app.exit(0),
                        _ => {}
                    }
                })
                .on_tray_icon_event(|tray, e| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = e {
                        show(tray.app_handle());
                    }
                })
                .build(app)?;
            *app.state::<TrayState>().0.lock().unwrap() = Some(Tray { items, subs });
            start_clock(app.handle().clone(), wake.clone());
            // Started by Windows at sign-in: stay in the tray. Started by the user: show the window.
            if !started_hidden() {
                show(app.handle());
            }
            Ok(())
        })
        .on_window_event(|w, e| {
            // ✕ hides the main window; the adhan and reminders keep running from the tray. The library window closes.
            if let WindowEvent::CloseRequested { api, .. } = e {
                if w.label() == "main" {
                    api.prevent_close();
                    let _ = w.hide();
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running Noor Li Ummi");
}
