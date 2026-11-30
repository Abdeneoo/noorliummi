//! Phase 5: the site inside the app (WINDOWS_HANDOFF §5 «المكتبة»), and the optional search shortcut.
//! - Links to noorliummi.io open in one «library» window; any other link opens in the default browser.
//! - The library window shows the public site only: it has no access to the app (no capability lists it), and leaving
//!   noorliummi.io from inside it opens the default browser instead.
//! - The main window never navigates away from the app's own pages.
//! - Ctrl+Alt+N (off until the user turns it on in the settings) opens the site's search for the copied text.

use std::sync::Mutex;
use tauri::webview::NewWindowResponse;
use tauri::{AppHandle, Manager, Url, WebviewUrl, WebviewWindowBuilder, Wry};
use tauri_plugin_clipboard_manager::ClipboardExt;
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};
use tauri_plugin_opener::OpenerExt;

pub const LIBRARY: &str = "library";
pub const SHORTCUT: &str = "ctrl+alt+n";

/// The site itself (not a look-alike such as noorliummi.io.example.com).
pub fn is_site(u: &Url) -> bool {
    u.scheme() == "https" && matches!(u.host_str(), Some("noorliummi.io") | Some("www.noorliummi.io"))
}

/// The app's own pages (the extension's interface, served by Tauri).
pub fn is_app(u: &Url) -> bool {
    matches!(u.scheme(), "tauri" | "about" | "data") || (u.scheme() == "http" && u.host_str() == Some("tauri.localhost"))
        || (u.scheme() == "https" && u.host_str() == Some("tauri.localhost"))
}

/// Where a link goes: the library window for the site, the default browser for any other https page, nowhere otherwise.
pub fn route(app: &AppHandle, u: &Url) {
    if is_site(u) {
        let _ = open(app, u.clone());
    } else if u.scheme() == "https" {
        let _ = app.opener().open_url(u.as_str(), None::<&str>);
    }
}

/// The same browser arguments as the main window: WebView2 shares one browser process only between equal arguments.
fn browser_args(app: &AppHandle) -> Option<String> {
    app.config().app.windows.iter().find(|w| w.label == "main").and_then(|w| w.additional_browser_args.clone())
}

pub fn open(app: &AppHandle, url: Url) -> Result<(), String> {
    if !is_site(&url) {
        return Err("not noorliummi.io".into());
    }
    if let Some(w) = app.get_webview_window(LIBRARY) {
        w.navigate(url).map_err(|e| e.to_string())?;
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
        return Ok(());
    }
    // Built off the main thread: WebView2 needs the event loop free while it starts (a window made from a synchronous
    // command or a webview callback never shows its page on Windows; Tauri's docs, wry#583).
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        if let Err(e) = build(&app, url) { eprintln!("library window: {e}"); }
    });
    Ok(())
}

fn build(app: &AppHandle, url: Url) -> Result<(), String> {
    if app.get_webview_window(LIBRARY).is_some() { return Ok(()); }
    let (a1, a2) = (app.clone(), app.clone());
    let mut b = WebviewWindowBuilder::new(app, LIBRARY, WebviewUrl::External(url))
        .title("نور لأمي — Noor Li Ummi")
        .inner_size(1100.0, 800.0)
        .min_inner_size(480.0, 480.0)
        .center()
        .on_navigation(move |u| {
            if is_site(u) || matches!(u.scheme(), "about" | "data" | "blob") {
                return true;
            }
            route(&a1, u);
            false
        })
        .on_new_window(move |u, _| {
            route(&a2, &u);
            NewWindowResponse::<Wry>::Deny
        });
    if let Some(args) = browser_args(app) {
        b = b.additional_browser_args(&args);
    }
    b.build().map(|_| ()).map_err(|e| e.to_string())
}

/// Opens a noorliummi.io page in the library window (chrome.tabs.create and the links of the interface).
#[tauri::command]
pub async fn open_library(app: AppHandle, url: String) -> Result<(), String> {
    let u = Url::parse(&url).map_err(|e| e.to_string())?;
    if is_site(&u) { open(&app, u) } else { route(&app, &u); Ok(()) }
}

/// The site's search page in the user's language, for the shortcut (set by the page).
pub struct SearchBase(pub Mutex<String>);

/// Turns the search shortcut on or off. `base` is the search page in the user's language (https://noorliummi.io/…/search).
#[tauri::command]
pub fn set_search_shortcut(app: AppHandle, state: tauri::State<'_, SearchBase>, on: bool, base: String) -> Result<bool, String> {
    let b = Url::parse(&base).map_err(|e| e.to_string())?;
    if !is_site(&b) {
        return Err("not noorliummi.io".into());
    }
    *state.0.lock().unwrap() = base;
    let gs = app.global_shortcut();
    let registered = gs.is_registered(SHORTCUT);
    if on && !registered {
        // Another program may already use it: report that instead of failing silently.
        gs.on_shortcut(SHORTCUT, |app, _s, e| {
            if e.state == ShortcutState::Pressed {
                search_clipboard(app);
            }
        })
        .map_err(|e| e.to_string())?;
    } else if !on && registered {
        gs.unregister(SHORTCUT).map_err(|e| e.to_string())?;
    }
    Ok(gs.is_registered(SHORTCUT))
}

/// The copied text (trimmed to 100 characters, as the extension does with a selection) as a search on the site.
fn search_clipboard(app: &AppHandle) {
    let base = app.state::<SearchBase>().0.lock().unwrap().clone();
    let text: String = app.clipboard().read_text().unwrap_or_default().trim().chars().take(100).collect();
    let url = if text.is_empty() { Url::parse(&base) } else { Url::parse_with_params(&base, &[("q", text.as_str())]) };
    if let Ok(u) = url {
        let _ = open(app, u);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_the_site_opens_inside() {
        assert!(is_site(&Url::parse("https://noorliummi.io/quran/18").unwrap()));
        assert!(is_site(&Url::parse("https://www.noorliummi.io/").unwrap()));
        assert!(!is_site(&Url::parse("http://noorliummi.io/").unwrap()));
        assert!(!is_site(&Url::parse("https://noorliummi.io.example.com/").unwrap()));
        assert!(!is_site(&Url::parse("https://example.com/?u=https://noorliummi.io").unwrap()));
        assert!(is_app(&Url::parse("http://tauri.localhost/popup/index.html").unwrap()));
        assert!(!is_app(&Url::parse("https://noorliummi.io/").unwrap()));
    }
}
