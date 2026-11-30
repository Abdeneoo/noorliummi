//! Phase 6: what differs when the app runs from its MSIX package (the Microsoft Store build).
//! - Starting with Windows: a packaged app cannot use the Run key (its registry writes are the package's own), so it
//!   uses the StartupTask declared in msix/AppxManifest.xml («NoorStartup»). Windows decides, and the user can turn it
//!   off in Settings → Apps → Startup; the app only asks.
//! - Started by that task (not by the user): stay hidden in the tray, as `--hidden` does for the NSIS build.
//! - Notifications come from the package's own identity (toast.rs).

use windows::ApplicationModel::Activation::ActivationKind;
use windows::ApplicationModel::{AppInstance, StartupTask, StartupTaskState};
use windows::core::HSTRING;
use windows::Win32::Foundation::APPMODEL_ERROR_NO_PACKAGE;
use windows::Win32::Storage::Packaging::Appx::GetCurrentPackageFullName;

pub const STARTUP_TASK: &str = "NoorStartup";

/// Running from an installed MSIX package.
pub fn packaged() -> bool {
    let mut len = 0u32;
    unsafe { GetCurrentPackageFullName(&mut len, None) != APPMODEL_ERROR_NO_PACKAGE }
}

/// Launched by the package's StartupTask at sign-in.
pub fn started_by_windows() -> bool {
    packaged()
        && AppInstance::GetActivatedEventArgs()
            .and_then(|a| a.Kind())
            .map(|k| k == ActivationKind::StartupTask)
            .unwrap_or(false)
}

fn task() -> Result<StartupTask, String> {
    StartupTask::GetAsync(&HSTRING::from(STARTUP_TASK)).and_then(|op| op.join()).map_err(|e| e.to_string())
}

pub fn startup_enabled() -> Result<bool, String> {
    let s = task()?.State().map_err(|e| e.to_string())?;
    Ok(matches!(s, StartupTaskState::Enabled | StartupTaskState::EnabledByPolicy))
}

/// Asks Windows to turn the task on or off; returns whether it is on now (the user or a policy may have said no).
pub fn set_startup(on: bool) -> Result<bool, String> {
    let t = task()?;
    if on {
        let s = t.RequestEnableAsync().and_then(|op| op.join()).map_err(|e| e.to_string())?;
        Ok(matches!(s, StartupTaskState::Enabled | StartupTaskState::EnabledByPolicy))
    } else {
        t.Disable().map_err(|e| e.to_string())?;
        Ok(false)
    }
}
