param($Exe,$Out)
$ErrorActionPreference='Continue'; New-Item -ItemType Directory -Force $Out|Out-Null
Add-Type -AssemblyName System.Windows.Forms,System.Drawing
Add-Type @"
using System;using System.Text;using System.Collections.Generic;using System.Runtime.InteropServices;
public class W{
 public struct R{public int L,T,Rt,B;}
 delegate bool E(IntPtr h,IntPtr l);
 [DllImport("user32.dll")]static extern bool EnumWindows(E e,IntPtr l);
 [DllImport("user32.dll")]static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);
 [DllImport("user32.dll")]public static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll")]public static extern bool IsIconic(IntPtr h);
 [DllImport("user32.dll")]public static extern bool IsZoomed(IntPtr h);
 [DllImport("user32.dll")]public static extern bool ShowWindow(IntPtr h,int c);
 [DllImport("user32.dll")]public static extern bool SetForegroundWindow(IntPtr h);
 [DllImport("user32.dll")]static extern bool GetWindowRect(IntPtr h,out R r);
 [DllImport("user32.dll")]public static extern bool SetCursorPos(int x,int y);
 [DllImport("user32.dll")]static extern void mouse_event(uint f,int x,int y,uint d,UIntPtr e);
 public static R Rect(IntPtr h){R r;GetWindowRect(h,out r);return r;}
 public static IntPtr Big(uint pid){IntPtr best=IntPtr.Zero;int a=0;EnumWindows((h,l)=>{uint p;GetWindowThreadProcessId(h,out p);if(p==pid&&IsWindowVisible(h)){R r=Rect(h);int s=(r.Rt-r.L)*(r.B-r.T);if((r.Rt-r.L>=500||IsIconic(h))&&s>=a){a=s;best=h;}}return true;},IntPtr.Zero);return best;}
 static void S(int m){System.Threading.Thread.Sleep(m);}
 public static void Click(int x,int y){SetCursorPos(x,y);S(150);mouse_event(2,0,0,0,UIntPtr.Zero);S(60);mouse_event(4,0,0,0,UIntPtr.Zero);S(900);}
 public static void Double(int x,int y){SetCursorPos(x,y);S(150);for(int i=0;i<2;i++){mouse_event(2,0,0,0,UIntPtr.Zero);S(30);mouse_event(4,0,0,0,UIntPtr.Zero);S(60);}S(900);}
 public static void Drag(int x,int y,int dx,int dy){SetCursorPos(x,y);S(200);mouse_event(2,0,0,0,UIntPtr.Zero);S(300);for(int i=1;i<=10;i++){SetCursorPos(x+dx*i/10,y+dy*i/10);S(40);}S(200);mouse_event(4,0,0,0,UIntPtr.Zero);S(900);}
}
"@
$log="$Out/report.txt"
function Say($s){$s|Tee-Object -FilePath $log -Append}
function Ok($n,$c,$x=''){Say ("{0} {1} {2}" -f $(if($c){'ok  '}else{'FAIL'}),$n,$x)}
function Shot($n){$b=[Windows.Forms.Screen]::PrimaryScreen.Bounds;$i=New-Object Drawing.Bitmap $b.Width,$b.Height;$g=[Drawing.Graphics]::FromImage($i);$g.CopyFromScreen(0,0,0,0,$i.Size);$i.Save("$Out/$n.png")}
function Size($r){"$($r.L),$($r.T) $($r.Rt-$r.L)x$($r.B-$r.T)"}
function Wait-Win($p){for($i=0;$i -lt 40;$i++){$h=[W]::Big($p.Id);if($h -ne [IntPtr]::Zero){Start-Sleep 5;return $h};Start-Sleep 1};[IntPtr]::Zero}
try{Set-DisplayResolution -Width 1920 -Height 1080 -Force -EA Stop}catch{"$_"};Start-Sleep 3
$data="$env:APPDATA\io.github.vkardin.koly.widget"
Say "screen $([Windows.Forms.Screen]::PrimaryScreen.Bounds)"
(New-Object -ComObject Shell.Application).MinimizeAll(); Start-Sleep 2
# a plain light ground behind the window shows the corners
$f=New-Object Windows.Forms.Form;$f.FormBorderStyle='None';$f.WindowState='Maximized';$f.BackColor='SlateGray';$f.ShowInTaskbar=$false;$f.Show();[Windows.Forms.Application]::DoEvents()
$p=Start-Process $Exe -PassThru
$h=Wait-Win $p; Ok 'the window opens' ($h -ne [IntPtr]::Zero); [W]::SetForegroundWindow($h)|Out-Null
$r=[W]::Rect($h); Say (Size $r); Shot '1-open'
[W]::Drag($r.L+200,$r.T+26,-20,-10); $n=[W]::Rect($h); Ok 'moves by the title bar' ($n.L -ne $r.L) (Size $n); $r=$n
[W]::Drag($r.Rt-6,$r.B-6,-160,-120); $n=[W]::Rect($h); Ok 'resizes by the corner' ([math]::Abs(($r.Rt-$n.Rt)-160) -lt 25 -and [math]::Abs(($r.B-$n.B)-120) -lt 25) (Size $n); Shot '2-smaller'; $r=$n
[W]::Drag($r.L+6,$r.T+300,-30,0); $n=[W]::Rect($h); Ok 'resizes by the left edge' ($n.L -lt $r.L -and $n.Rt -eq $r.Rt) (Size $n); $r=$n
[W]::Click($r.Rt-10-69,$r.T+27); Ok 'maximize' ([W]::IsZoomed($h)) (Size ([W]::Rect($h))); Shot '3-max'
$m=[W]::Rect($h); [W]::Click($m.Rt-69,$m.T+17); Ok 'back from maximized' (-not [W]::IsZoomed($h)) (Size ([W]::Rect($h)))
$b=[W]::Rect($h); Ok 'the size came back' ((Size $b) -eq (Size $r))
[W]::Double($b.L+300,$b.T+26); Ok 'double click maximizes' ([W]::IsZoomed($h)); $m=[W]::Rect($h); [W]::Double($m.L+300,$m.T+17); Ok 'double click restores' (-not [W]::IsZoomed($h))
$b=[W]::Rect($h); [W]::Click($b.Rt-10-115,$b.T+27); Ok 'minimize' ([W]::IsIconic($h)); [W]::ShowWindow($h,9)|Out-Null; Start-Sleep 1; [W]::SetForegroundWindow($h)|Out-Null
$b=[W]::Rect($h); [W]::Click($b.L+90,$b.T+10+34+160); Start-Sleep 4; Shot '4-map'
[W]::Drag($b.Rt-6,$b.B-6,-2000,-2000); $n=[W]::Rect($h); Ok 'the smallest size' ($n.Rt-$n.L -ge 560) (Size $n); Shot '5-smallest'
[W]::Drag($n.Rt-6,$n.B-6,300,200); $last=[W]::Rect($h); Say "last $(Size $last)"
[W]::Click($last.Rt-10-23,$last.T+27); Start-Sleep 1; Ok 'close' ([W]::Big($p.Id) -eq [IntPtr]::Zero); Ok 'the widget goes on' (-not $p.HasExited)
Say (Get-Content "$data\settings-window.json" -Raw -EA SilentlyContinue)
Stop-Process $p; Start-Sleep 2; Remove-Item "$data\settings.json" -EA SilentlyContinue
$p=Start-Process $Exe -PassThru; $h=Wait-Win $p; $n=[W]::Rect($h); Ok 'opens where it was closed' ((Size $n) -eq (Size $last)) (Size $n); Shot '6-again'
Get-ChildItem $data|%{Say $_.Name}; Stop-Process $p
