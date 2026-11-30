//! Windows notifications (toasts) for chrome.notifications, written directly on the WinRT API so that:
//! - the adhan's notification has the «⏹ إيقاف الأذان» button and stays on screen until the user acts (scenario
//!   "reminder"), silent itself because the app plays the adhan;
//! - pressing the button, clicking the notification or closing it is reported to the page (`noor://toast`);
//! - the app can remove it when the adhan ends (chrome.notifications.clear → history, by tag).
//! Each notification keeps its id as its tag (the last 64 characters), in the group "noor".

use std::collections::HashMap;
use std::sync::{Mutex, OnceLock};
use serde::Serialize;
use tauri::{AppHandle, Emitter};
use windows::core::{Interface, HSTRING, IInspectable};
use windows::Data::Xml::Dom::XmlDocument;
use windows::Foundation::TypedEventHandler;
use windows::UI::Notifications::{
    ToastActivatedEventArgs, ToastDismissalReason, ToastDismissedEventArgs, ToastNotification, ToastNotificationManager,
};

const GROUP: &str = "noor";
/// Shown toasts, kept alive so their events still arrive.
fn live() -> &'static Mutex<HashMap<String, ToastNotification>> {
    static M: OnceLock<Mutex<HashMap<String, ToastNotification>>> = OnceLock::new();
    M.get_or_init(|| Mutex::new(HashMap::new()))
}

#[derive(Clone, Serialize)]
struct ToastEvent {
    id: String,
    kind: &'static str, // "button" | "click" | "closed"
}

/// The installed app has a Start-menu shortcut carrying the identifier (written by the NSIS installer); a build run
/// from target\ has none, so it borrows PowerShell's id, as tauri-plugin-notification does.
fn app_id(app: &AppHandle) -> String {
    let exe = std::env::current_exe().ok();
    let dir = exe.as_ref().and_then(|e| e.parent()).map(|d| d.display().to_string()).unwrap_or_default();
    if dir.ends_with("\\target\\release") || dir.ends_with("\\target\\debug") {
        "{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\\WindowsPowerShell\\v1.0\\powershell.exe".to_string()
    } else {
        app.config().identifier.clone()
    }
}

fn tag(id: &str) -> String {
    let c: Vec<char> = id.chars().collect();
    c[c.len().saturating_sub(64)..].iter().collect()
}

fn esc(s: &str) -> String {
    s.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;").replace('"', "&quot;").replace('\'', "&apos;")
}

pub fn show(app: &AppHandle, id: &str, title: &str, body: &str, button: Option<&str>, sticky: bool, silent: bool) -> Result<(), String> {
    run(app, id, title, body, button, sticky, silent).map_err(|e| e.to_string())
}

fn run(app: &AppHandle, id: &str, title: &str, body: &str, button: Option<&str>, sticky: bool, silent: bool) -> windows::core::Result<()> {
    let scenario = if sticky && button.is_some() { r#" scenario="reminder""# } else { "" };
    let actions = button
        .map(|b| format!(r#"<actions><action content="{}" arguments="button" activationType="foreground"/></actions>"#, esc(b)))
        .unwrap_or_default();
    let audio = if silent { r#"<audio silent="true"/>"# } else { "" };
    let xml = format!(
        r#"<toast launch="click"{scenario}><visual><binding template="ToastGeneric"><text>{}</text><text>{}</text></binding></visual>{actions}{audio}</toast>"#,
        esc(title),
        esc(body)
    );
    let doc = XmlDocument::new()?;
    doc.LoadXml(&HSTRING::from(xml))?;
    let toast = ToastNotification::CreateToastNotification(&doc)?;
    toast.SetTag(&HSTRING::from(tag(id)))?;
    toast.SetGroup(&HSTRING::from(GROUP))?;

    let (a1, id1) = (app.clone(), id.to_string());
    toast.Activated(&TypedEventHandler::<ToastNotification, IInspectable>::new(move |_, args| {
        let button = args
            .as_ref()
            .and_then(|i| i.cast::<ToastActivatedEventArgs>().ok())
            .and_then(|a| a.Arguments().ok())
            .map(|s| s.to_string() == "button")
            .unwrap_or(false);
        live().lock().unwrap().remove(&id1);
        let _ = a1.emit("noor://toast", ToastEvent { id: id1.clone(), kind: if button { "button" } else { "click" } });
        Ok(())
    }))?;
    let (a2, id2) = (app.clone(), id.to_string());
    toast.Dismissed(&TypedEventHandler::<ToastNotification, ToastDismissedEventArgs>::new(move |_, args| {
        let by_user = args.as_ref().and_then(|a| a.Reason().ok()) == Some(ToastDismissalReason::UserCanceled);
        // Timed out into the Action Center: still there, still clickable; only the user's ✕ counts as closing.
        if by_user {
            live().lock().unwrap().remove(&id2);
            let _ = a2.emit("noor://toast", ToastEvent { id: id2.clone(), kind: "closed" });
        }
        Ok(())
    }))?;

    // From the MSIX package, Windows knows the app by the package itself.
    let notifier = if crate::msix::packaged() { ToastNotificationManager::CreateToastNotifier()? } else { ToastNotificationManager::CreateToastNotifierWithId(&HSTRING::from(app_id(app)))? };
    notifier.Show(&toast)?;
    live().lock().unwrap().insert(id.to_string(), toast);
    Ok(())
}

/// Removes the notification from the screen and the Action Center (the adhan ended or was stopped).
pub fn clear(app: &AppHandle, id: &str) {
    live().lock().unwrap().remove(id);
    if let Ok(h) = ToastNotificationManager::History() {
        let _ = if crate::msix::packaged() {
            h.RemoveGroupedTag(&HSTRING::from(tag(id)), &HSTRING::from(GROUP))
        } else {
            h.RemoveGroupedTagWithId(&HSTRING::from(tag(id)), &HSTRING::from(GROUP), &HSTRING::from(app_id(app)))
        };
    }
}
