// PocketFold for Windows: one window, without installation.
// The page runs in WebView2 (the Edge engine that is part of Windows) and gets its files from Server.cs.
// Games and saves go to the folder Data next to the program.
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Runtime.Versioning;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: TargetFramework(".NETFramework,Version=v4.8")]
[assembly: AssemblyTitle("PocketFold")]
[assembly: AssemblyProduct("PocketFold")]

static class Program
{
    public static readonly string Folder = AppDomain.CurrentDomain.BaseDirectory;
    public static readonly string AppFolder = Path.Combine(Folder, "app");
    public static readonly string Data = Path.Combine(Folder, "Data");
    public static EventWaitHandle ShowWindow;
    public static bool Again;

    [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr value);
    [DllImport("user32.dll")] static extern bool AllowSetForegroundWindow(int process);

    [STAThread]
    static int Main()
    {
        try { SetProcessDpiAwarenessContext(new IntPtr(-4)); } catch (EntryPointNotFoundException) { }
        Application.EnableVisualStyles();
        if (!File.Exists(Path.Combine(AppFolder, "local.json")))
            return Stop("Unzip the whole PocketFold folder first, then start PocketFold from that folder.");
        try
        {
            Directory.CreateDirectory(Data);
            string probe = Path.Combine(Data, "write-check");
            File.WriteAllText(probe, "");
            File.Delete(probe);
        }
        catch (Exception e)
        {
            if (!(e is IOException) && !(e is UnauthorizedAccessException)) throw;
            return Stop("PocketFold cannot save in this folder:\n" + Folder + "\n\nMove the PocketFold folder to another place, for example your documents or a USB stick.");
        }
        AppDomain.CurrentDomain.AssemblyResolve += delegate(object sender, ResolveEventArgs a)
        {
            string file = Path.Combine(AppFolder, new AssemblyName(a.Name).Name + ".dll");
            // Windows marks files from a downloaded zip as "from the internet"; the plain LoadFrom refuses those.
            return File.Exists(file) ? Assembly.UnsafeLoadFrom(file) : null;
        };
        // One window per folder: a second start brings the first window to the front.
        string id;
        using (var sha = SHA256.Create()) id = BitConverter.ToString(sha.ComputeHash(Encoding.UTF8.GetBytes(Folder.ToLowerInvariant())), 0, 8);
        bool first;
        ShowWindow = new EventWaitHandle(false, EventResetMode.AutoReset, "PocketFold-" + id, out first);
        if (!first) { AllowSetForegroundWindow(-1); ShowWindow.Set(); return 0; }
        Run();
        ShowWindow.Close();
        // Started again while the last save was being written
        if (Again) Process.Start(new ProcessStartInfo(Application.ExecutablePath) { UseShellExecute = false });
        return 0;
    }

    // Apart from Main, so that the WebView2 files in app\ are only looked up after AssemblyResolve is set.
    [MethodImpl(MethodImplOptions.NoInlining)]
    static void Run() { Application.Run(new Window()); }

    public static int Stop(string text)
    {
        MessageBox.Show(text, "PocketFold", MessageBoxButtons.OK, MessageBoxIcon.Information);
        return 1;
    }
}

class Window : Form
{
    // Games and saves belong to this address, so it must never change.
    const string Address = "http://" + Server.Host;
    const string RuntimeDownload = "https://developer.microsoft.com/microsoft-edge/webview2/";

    const string HidePage = "for (const [k, v] of [['hidden', true], ['visibilityState', 'hidden']]) Object.defineProperty(document, k, { value: v, configurable: true });"
        + "document.dispatchEvent(new Event('visibilitychange', { bubbles: true }))";

    readonly WebView2 web = new WebView2();
    readonly string stateFile = Path.Combine(Program.Data, "window.txt");
    readonly Server server = new Server(Program.AppFolder);
    bool closing, fullScreen, ready;
    FormWindowState before;

    public Window()
    {
        Text = "PocketFold";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor = Color.FromArgb(9, 11, 18);
        MinimumSize = new Size(360, 480);
        RestoreWindow();
        web.Dock = DockStyle.Fill;
        web.DefaultBackgroundColor = BackColor;
        Controls.Add(web);
        Load += async delegate { await Start(); };
        ThreadPool.RegisterWaitForSingleObject(Program.ShowWindow, delegate
        {
            try { BeginInvoke((Action)delegate { if (closing) { Program.Again = true; return; } if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal; Activate(); }); }
            catch (InvalidOperationException) { }
        }, null, -1, false);
    }

    async Task Start()
    {
        try
        {
            CoreWebView2Environment.SetLoaderDllFolderPath(Path.Combine(Program.AppFolder, Architecture()));
            // The port differs every time. The first rule hides that, so the address and the saves stay the same.
            var options = new CoreWebView2EnvironmentOptions("--host-resolver-rules=\"MAP " + Server.Host + ":80 127.0.0.1:" + server.Port + "\" --autoplay-policy=no-user-gesture-required");
            var environment = await CoreWebView2Environment.CreateAsync(null, Program.Data, options);
            await web.EnsureCoreWebView2Async(environment);
        }
        catch (WebView2RuntimeNotFoundException)
        {
            if (MessageBox.Show("PocketFold needs Microsoft Edge WebView2, a free part of Windows that is missing on this computer.\n\nOpen the Microsoft download page? Choose \"Evergreen Bootstrapper\" there, and start PocketFold again after that.", "PocketFold", MessageBoxButtons.YesNo, MessageBoxIcon.Information) == DialogResult.Yes)
                Process.Start(RuntimeDownload);
            closing = true; Close();
            return;
        }
        catch (Exception e)
        {
            Program.Stop("PocketFold could not start.\n\n" + e.Message);
            closing = true; Close();
            return;
        }
        var core = web.CoreWebView2;
        core.Settings.AreBrowserAcceleratorKeysEnabled = false;
        core.Settings.AreDevToolsEnabled = false;
        core.Settings.IsStatusBarEnabled = false;
        core.Settings.IsGeneralAutofillEnabled = false;
        core.Settings.IsPasswordAutosaveEnabled = false;
        core.NavigationStarting += delegate(object s, CoreWebView2NavigationStartingEventArgs a)
        {
            if (closing || a.Uri.StartsWith(Address + "/", StringComparison.Ordinal)) return;
            a.Cancel = true; OpenOutside(a.Uri);
        };
        core.NewWindowRequested += delegate(object s, CoreWebView2NewWindowRequestedEventArgs a) { a.Handled = true; OpenOutside(a.Uri); };
        core.ContainsFullScreenElementChanged += delegate { SetFullScreen(core.ContainsFullScreenElement); };
        core.ProcessFailed += delegate(object s, CoreWebView2ProcessFailedEventArgs a)
        {
            if (closing || a.ProcessFailedKind != CoreWebView2ProcessFailedKind.BrowserProcessExited) return;
            closing = true;
            Program.Stop("PocketFold stopped unexpectedly. Start it again.");
            Close();
        };
        // The page can offer to install itself as an app. Here it already is one.
        await core.AddScriptToExecuteOnDocumentCreatedAsync("addEventListener('DOMContentLoaded',()=>document.getElementById('install-app')?.remove(),{capture:true})");
        ready = true;
        core.Navigate(Address + server.Home);
    }

    static string Architecture()
    {
        if (IntPtr.Size == 4) return "x86";
        return RuntimeInformation.ProcessArchitecture == System.Runtime.InteropServices.Architecture.Arm64 ? "arm64" : "x64";
    }

    static void OpenOutside(string address)
    {
        Uri uri;
        if (Uri.TryCreate(address, UriKind.Absolute, out uri) && (uri.Scheme == "https" || uri.Scheme == "http")) Process.Start(uri.AbsoluteUri);
    }

    void SetFullScreen(bool on)
    {
        if (on == fullScreen) return;
        if (on)
        {
            before = WindowState;
            // Windows only covers the taskbar when the border goes before the window is maximized.
            WindowState = FormWindowState.Normal;
            fullScreen = true;
            FormBorderStyle = FormBorderStyle.None;
            WindowState = FormWindowState.Maximized;
        }
        else
        {
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.Sizable;
            WindowState = before;
            fullScreen = false;
        }
    }

    // First tell the page that it is hidden: that is when every game writes its save. Then leave the page and close.
    protected override async void OnFormClosing(FormClosingEventArgs e)
    {
        base.OnFormClosing(e);
        if (closing) return;
        SaveWindow();
        if (!ready || e.CloseReason == CloseReason.WindowsShutDown) return;
        e.Cancel = true;
        closing = true;
        Hide();
        var left = new TaskCompletionSource<bool>();
        web.CoreWebView2.NavigationCompleted += delegate { left.TrySetResult(true); };
        await Task.WhenAny(web.CoreWebView2.ExecuteScriptAsync(HidePage), Task.Delay(3000));
        await Task.Delay(1500);
        web.CoreWebView2.Navigate("about:blank");
        await Task.WhenAny(left.Task, Task.Delay(3000));
        Close();
    }

    void SaveWindow()
    {
        if (fullScreen) return;
        var r = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
        try { File.WriteAllText(stateFile, r.X + " " + r.Y + " " + r.Width + " " + r.Height + " " + (WindowState == FormWindowState.Maximized ? 1 : 0)); }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
    }

    void RestoreWindow()
    {
        var area = Screen.PrimaryScreen.WorkingArea;
        StartPosition = FormStartPosition.Manual;
        int width = Math.Min(area.Width, Math.Max(1280, area.Width * 2 / 3)), height = Math.Min(area.Height, Math.Max(860, area.Height * 4 / 5));
        Bounds = new Rectangle(area.X + (area.Width - width) / 2, area.Y + (area.Height - height) / 2, width, height);
        if (!File.Exists(stateFile)) return;
        var n = new int[5];
        string[] parts = File.ReadAllText(stateFile).Split(' ');
        if (parts.Length != 5) return;
        for (int i = 0; i < 5; i++) if (!int.TryParse(parts[i], out n[i])) return;
        var saved = new Rectangle(n[0], n[1], n[2], n[3]);
        // The folder may have moved to a computer with another screen.
        if (Screen.FromRectangle(saved).WorkingArea.Contains(new Point(saved.X + saved.Width / 2, saved.Y + 20))) Bounds = saved;
        if (n[4] == 1) WindowState = FormWindowState.Maximized;
    }
}
