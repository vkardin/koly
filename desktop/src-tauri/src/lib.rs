use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;

use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, Runtime, WebviewUrl, WebviewWindow, WebviewWindowBuilder, Window, WindowEvent};

const MAIN: &str = "main";
const SETTINGS: &str = "settings";
const TRAY_ID: &str = "koly-tray";
/// The shadow may hang over the edge of the screen: a window pushed to its side stays there (10 px at 200%).
const SHADOW: i32 = 20;
const PLACE_FILE: &str = "settings-window.json";

/// Where the settings window was, in the pixels of the screen, with the shadow it draws around itself.
#[derive(Clone, Copy, Debug, PartialEq, serde::Serialize, serde::Deserialize)]
struct Place {
    x: i32,
    y: i32,
    w: u32,
    h: u32,
    max: bool,
}

#[derive(Default)]
struct LastPlace(Mutex<Option<Place>>);

/// The saved place on one of the screens (x, y, width, height), no larger than it; None when the
/// title bar would be out of reach because that screen is gone.
fn on_screen(p: Place, screens: &[(i32, i32, u32, u32)]) -> Option<Place> {
    if p.w < 300 || p.h < 200 {
        return None;
    }
    let (cx, cy) = (p.x + p.w as i32 / 2, p.y + 20);
    let &(sx, sy, sw, sh) = screens
        .iter()
        .find(|s| cx >= s.0 && cx < s.0 + s.2 as i32 && cy >= s.1 && cy < s.1 + s.3 as i32)?;
    let (w, h) = (p.w.min(sw), p.h.min(sh));
    let x = p.x.min(sx + (sw - w) as i32 + SHADOW).max(sx - SHADOW);
    let y = p.y.min(sy + (sh - h) as i32 + SHADOW).max(sy - SHADOW);
    Some(Place { x, y, w, h, max: p.max })
}

fn remember_place<R: Runtime>(window: &Window<R>) {
    let state = window.state::<LastPlace>();
    let Ok(mut last) = state.0.lock() else { return };
    if window.is_minimized().unwrap_or(false) {
        return;
    }
    if window.is_maximized().unwrap_or(false) {
        // The size to come back to stays as it was.
        if let Some(p) = last.as_mut() {
            p.max = true;
        }
        return;
    }
    if let (Ok(pos), Ok(size)) = (window.outer_position(), window.inner_size()) {
        *last = Some(Place { x: pos.x, y: pos.y, w: size.width, h: size.height, max: false });
    }
}

fn save_place<R: Runtime>(app: &AppHandle<R>) {
    let place = app.state::<LastPlace>().0.lock().ok().and_then(|p| *p);
    if let (Some(place), Ok(dir)) = (place, data_dir(app)) {
        if let Ok(json) = serde_json::to_string(&place) {
            let _ = fs::write(dir.join(PLACE_FILE), json);
        }
    }
}

fn restore_place<R: Runtime>(app: &AppHandle<R>, window: &WebviewWindow<R>) {
    let saved = data_dir(app)
        .ok()
        .and_then(|d| fs::read_to_string(d.join(PLACE_FILE)).ok())
        .and_then(|s| serde_json::from_str::<Place>(&s).ok());
    let screens: Vec<_> = window
        .available_monitors()
        .unwrap_or_default()
        .iter()
        .map(|m| (m.position().x, m.position().y, m.size().width, m.size().height))
        .collect();
    if let Some(p) = saved.and_then(|p| on_screen(p, &screens)) {
        // The position first: a screen with another scale changes the size.
        let _ = window.set_position(PhysicalPosition::new(p.x, p.y));
        let _ = window.set_size(PhysicalSize::new(p.w, p.h));
        if p.max {
            let _ = window.maximize();
        }
    }
}

fn data_dir<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

fn safe_name(name: &str) -> Result<&str, String> {
    let ok = !name.is_empty()
        && name.len() <= 64
        && name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_' || c == '.')
        && !name.starts_with('.');
    if ok {
        Ok(name)
    } else {
        Err("invalid file name".into())
    }
}

#[tauri::command]
fn store_read(app: AppHandle, name: String) -> Result<Option<String>, String> {
    let path = data_dir(&app)?.join(safe_name(&name)?);
    match fs::read_to_string(path) {
        Ok(s) => Ok(Some(s)),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(e) => Err(e.to_string()),
    }
}

#[tauri::command]
fn store_write(app: AppHandle, name: String, contents: String) -> Result<(), String> {
    let dir = data_dir(&app)?;
    let name = safe_name(&name)?;
    let tmp = dir.join(format!("{name}.tmp"));
    fs::write(&tmp, contents).map_err(|e| e.to_string())?;
    fs::rename(&tmp, dir.join(name)).map_err(|e| e.to_string())
}

fn show_settings<R: Runtime>(app: &AppHandle<R>, section: Option<String>) -> Result<(), String> {
    let section = section.filter(|s| s.chars().all(|c| c.is_ascii_lowercase()));
    if let Some(w) = app.get_webview_window(SETTINGS) {
        if let Some(s) = &section {
            let _ = app.emit_to(SETTINGS, "settings-section", s.clone());
        }
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
        return Ok(());
    }
    let url = match &section {
        Some(s) => format!("settings.html?section={s}"),
        None => "settings.html".to_string(),
    };
    let w = WebviewWindowBuilder::new(app, SETTINGS, WebviewUrl::App(url.into()))
        .title("Коли Є")
        // The page draws the title bar, the rounded corners and the shadow (src/frame.ts).
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .inner_size(1020.0, 720.0)
        .min_inner_size(580.0, 440.0)
        .center()
        .visible(false)
        .build()
        .map_err(|e| e.to_string())?;
    restore_place(app, &w);
    let _ = w.show();
    let _ = w.set_focus();
    Ok(())
}

// Must be async: creating a webview window from a synchronous command
// deadlocks the event loop on Windows.
#[tauri::command]
async fn open_settings(app: AppHandle, section: Option<String>) -> Result<(), String> {
    show_settings(&app, section)
}

fn toggle_main<R: Runtime>(app: &AppHandle<R>) {
    if let Some(w) = app.get_webview_window(MAIN) {
        if w.is_visible().unwrap_or(false) {
            let _ = w.hide();
        } else {
            let _ = w.show();
        }
    }
}

fn label<'a>(labels: &'a HashMap<String, String>, key: &str, fallback: &'a str) -> &'a str {
    labels.get(key).map(String::as_str).unwrap_or(fallback)
}

fn build_menu<R: Runtime>(
    app: &AppHandle<R>,
    labels: &HashMap<String, String>,
    view: &str,
    mode: &str,
) -> tauri::Result<Menu<R>> {
    let show_hide = MenuItem::with_id(app, "show-hide", label(labels, "showHide", "Показати / сховати"), true, None::<&str>)?;
    let refresh = MenuItem::with_id(app, "refresh", label(labels, "refresh", "Оновити зараз"), true, None::<&str>)?;
    let mode_menu = Submenu::with_items(
        app,
        label(labels, "mode", "Режим вікна"),
        true,
        &[
            &CheckMenuItem::with_id(app, "mode-top", label(labels, "modeTop", "Поверх усіх вікон"), true, mode == "top", None::<&str>)?,
            &CheckMenuItem::with_id(app, "mode-desktop", label(labels, "modeDesktop", "На робочому столі"), true, mode == "desktop", None::<&str>)?,
        ],
    )?;
    let view_menu = Submenu::with_items(
        app,
        label(labels, "view", "Вид віджета"),
        true,
        &[
            &CheckMenuItem::with_id(app, "view-strip", label(labels, "viewStrip", "Смужка"), true, view == "strip", None::<&str>)?,
            &CheckMenuItem::with_id(app, "view-card", label(labels, "viewCard", "Картка"), true, view == "card", None::<&str>)?,
            &CheckMenuItem::with_id(app, "view-ring", label(labels, "viewRing", "Кільце"), true, view == "ring", None::<&str>)?,
            &CheckMenuItem::with_id(app, "view-details", label(labels, "viewDetails", "Докладно"), true, view == "details", None::<&str>)?,
            &CheckMenuItem::with_id(app, "view-agenda", label(labels, "viewAgenda", "Що далі"), true, view == "agenda", None::<&str>)?,
            &CheckMenuItem::with_id(app, "view-mini", label(labels, "viewMini", "Мінімал"), true, view == "mini", None::<&str>)?,
        ],
    )?;
    let map = MenuItem::with_id(app, "map", label(labels, "map", "Карта світла"), true, None::<&str>)?;
    let settings = MenuItem::with_id(app, "settings", label(labels, "settings", "Налаштування"), true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", label(labels, "quit", "Вийти"), true, None::<&str>)?;
    Menu::with_items(
        app,
        &[
            &show_hide,
            &refresh,
            &PredefinedMenuItem::separator(app)?,
            &mode_menu,
            &view_menu,
            &PredefinedMenuItem::separator(app)?,
            &map,
            &settings,
            &PredefinedMenuItem::separator(app)?,
            &quit,
        ],
    )
}

#[tauri::command]
fn update_tray(
    app: AppHandle,
    labels: HashMap<String, String>,
    view: String,
    mode: String,
    visible: bool,
) -> Result<(), String> {
    let tray = app.tray_by_id(TRAY_ID).ok_or("tray not found")?;
    let menu = build_menu(&app, &labels, &view, &mode).map_err(|e| e.to_string())?;
    tray.set_menu(Some(menu)).map_err(|e| e.to_string())?;
    tray.set_visible(visible).map_err(|e| e.to_string())
}

fn create_tray<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
    let menu = build_menu(app, &HashMap::new(), "card", "top")?;
    let mut builder = TrayIconBuilder::with_id(TRAY_ID)
        .tooltip("Коли Є")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id().as_ref() {
            "show-hide" => toggle_main(app),
            "settings" => {
                let _ = show_settings(app, None);
            }
            "map" => {
                let _ = show_settings(app, Some("map".to_string()));
            }
            "quit" => {
                if app.get_webview_window(SETTINGS).is_some() {
                    save_place(app);
                }
                app.exit(0)
            }
            other => {
                let _ = app.emit_to(MAIN, "tray-action", other.to_string());
            }
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                toggle_main(tray.app_handle());
            }
        });
    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }
    builder.build(app)?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(w) = app.get_webview_window(MAIN) {
                let _ = w.show();
                let _ = w.set_focus();
            }
        }))
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec!["--autostart"]),
        ))
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .invoke_handler(tauri::generate_handler![store_read, store_write, open_settings, update_tray])
        .manage(LastPlace::default())
        .setup(|app| {
            create_tray(app.handle())?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if window.label() == MAIN {
                if let WindowEvent::CloseRequested { api, .. } = event {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
            if window.label() == SETTINGS {
                match event {
                    WindowEvent::Resized(_) | WindowEvent::Moved(_) => remember_place(window),
                    WindowEvent::CloseRequested { .. } => save_place(window.app_handle()),
                    _ => {}
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running the application");
}

#[cfg(test)]
mod tests {
    use super::*;

    const ONE: [(i32, i32, u32, u32); 1] = [(0, 0, 1920, 1080)];

    fn place(x: i32, y: i32, w: u32, h: u32) -> Place {
        Place { x, y, w, h, max: false }
    }

    #[test]
    fn a_saved_window_comes_back_within_reach() {
        assert_eq!(on_screen(place(100, 80, 1000, 700), &ONE), Some(place(100, 80, 1000, 700)));
        assert_eq!(on_screen(place(-10, -10, 1000, 700), &ONE), Some(place(-10, -10, 1000, 700)));
        assert_eq!(on_screen(place(1300, 700, 1000, 700), &ONE), Some(place(940, 400, 1000, 700)));
        assert_eq!(on_screen(place(-50, 0, 3000, 2000), &ONE), Some(place(-20, 0, 1920, 1080)));
    }

    #[test]
    fn a_window_from_a_screen_that_is_gone_opens_in_the_middle() {
        assert_eq!(on_screen(place(2200, 100, 1000, 700), &ONE), None);
        assert_eq!(on_screen(place(0, 0, 10, 10), &ONE), None);
    }
}
