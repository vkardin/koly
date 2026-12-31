// The settings window draws its own title bar, rounded corners and shadow. This is a script of its own,
// so the buttons work even when the page itself failed to load.
import "./styles/frame.css";
import { getCurrentWindow } from "@tauri-apps/api/window";

type Edge = "North" | "South" | "East" | "West" | "NorthEast" | "NorthWest" | "SouthEast" | "SouthWest";
const win = getCurrentWindow();
const root = document.documentElement;

document.querySelector(".win-bar")!.addEventListener("click", (e) => {
  const button = (e.target as HTMLElement).closest<HTMLElement>("[data-win]")?.dataset.win;
  if (button === "min") void win.minimize();
  else if (button === "max") void win.toggleMaximize();
  else if (button === "close") void win.close();
});

/** The shadow around the window and a few pixels of its edge are the place to take it by. */
for (const edge of ["North", "South", "East", "West", "NorthEast", "NorthWest", "SouthEast", "SouthWest"] as Edge[]) {
  const grip = document.createElement("div");
  grip.className = `grip-edge ${edge.replace(/([a-z])([A-Z])/, "$1 $2").toLowerCase()}`;
  grip.addEventListener("mousedown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    void win.startResizeDragging(edge);
  });
  document.body.append(grip);
}

/** A maximized window fills the screen: no corners, no shadow, nothing to take it by. */
async function fit() {
  root.classList.toggle("is-max", await win.isMaximized());
}
void fit();
void win.onResized(() => void fit());
