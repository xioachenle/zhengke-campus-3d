using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("灭建国游郑科")]
[assembly: AssemblyProduct("灭建国游郑科")]
[assembly: AssemblyVersion("3.2.0.0")]

static class Program
{
    public const string Title = "灭建国游郑科";
#if TEST
    public static readonly string Data = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "test-data");
    public static readonly string Pictures = Path.Combine(Data, "Photos");
#else
    public static readonly string Data = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "ZITCampus");
    public static readonly string Pictures = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.MyPictures), "灭建国游郑科");
#endif

    // The managed SDK and the game are read from the executable. Only the
    // native Microsoft loader needs a file path, local to this Windows user.
    public static Stream Resource(string name)
    {
        return Assembly.GetExecutingAssembly().GetManifestResourceStream(name);
    }
    static byte[] Bytes(string name)
    {
        using (var source = Resource(name))
        using (var copy = new MemoryStream())
        {
            source.CopyTo(copy);
            return copy.ToArray();
        }
    }
    static Assembly ResolveSdk(object sender, ResolveEventArgs e)
    {
        string id = new AssemblyName(e.Name).Name;
        if (id == "Microsoft.Web.WebView2.Core" || id == "Microsoft.Web.WebView2.WinForms")
            return Assembly.Load(Bytes(id + ".dll"));
        return null;
    }
    static string InstallLoader()
    {
        string dir = Path.Combine(Data, "sdk-1.0.4314.35");
        Directory.CreateDirectory(dir);
        foreach (string name in new[] { "WebView2Loader.dll", "LICENSE.txt", "NOTICE.txt" })
        {
            string target = Path.Combine(dir, name);
            byte[] bytes = Bytes(name);
            if (File.Exists(target) && System.Linq.Enumerable.SequenceEqual(File.ReadAllBytes(target), bytes))
                continue;
            File.WriteAllBytes(target, bytes);
        }
        return dir;
    }

    [STAThread]
    static void Main()
    {
        AppDomain.CurrentDomain.AssemblyResolve += ResolveSdk;
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try { Run(InstallLoader()); }
        catch (Exception ex) { Fail(ex); }
    }
    [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.NoInlining)]
    static void Run(string path)
    {
        CoreWebView2Environment.SetLoaderDllFolderPath(path);
        using (var window = new GameWindow()) Application.Run(window);
    }
    public static void Fail(Exception ex)
    {
        Environment.ExitCode = 1;
#if TEST
        File.WriteAllText("result.log", ex.ToString());
#else
        MessageBox.Show("启动失败。请检查是否已安装 Microsoft Edge WebView2 运行时，且用户文件夹可写。\n\n" +
                        ex.Message, Title, MessageBoxButtons.OK, MessageBoxIcon.Error);
#endif
    }
}

sealed partial class GameWindow : Form
{
    const string GameUri = "https://campus.example/index.html";
    readonly WebView2 view = new WebView2();
    FormWindowState priorState;
    Rectangle priorBounds;
    bool fullscreen;

    public GameWindow()
    {
        Text = Program.Title;
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.CenterScreen;
        BackColor = Color.FromArgb(24, 49, 64);
        var area = Screen.PrimaryScreen.WorkingArea;
        ClientSize = new Size(Math.Min(1440, area.Width - 70), Math.Min(900, area.Height - 88));
        MinimumSize = new Size(770, 480);
#if TEST
        ClientSize = new Size(1280, 720);
#endif
        view.Dock = DockStyle.Fill;
        view.DefaultBackgroundColor = BackColor;
        Controls.Add(view);
        Shown += Start;
    }
    async void Start(object sender, EventArgs e)
    {
        try
        {
            var env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Program.Data, "Profile"));
            if (IsDisposed) return;
            await view.EnsureCoreWebView2Async(env);
            if (IsDisposed) return;
            CoreWebView2 core = view.CoreWebView2;
            var cfg = core.Settings;
            cfg.AreDefaultContextMenusEnabled = false;
            cfg.AreBrowserAcceleratorKeysEnabled = false;
            cfg.IsStatusBarEnabled = false;
            cfg.IsZoomControlEnabled = false;
            cfg.IsPinchZoomEnabled = false;
            cfg.IsSwipeNavigationEnabled = false;
            cfg.AreDevToolsEnabled = false;
            cfg.AreHostObjectsAllowed = false;
            cfg.IsWebMessageEnabled = false;
            core.PermissionRequested += (s, args) => { args.State = CoreWebView2PermissionState.Deny; };
            core.NavigationStarting += (s, args) => { args.Cancel = args.Uri != GameUri; };
            core.NewWindowRequested += OpenPanorama;
            core.DownloadStarting += SavePhoto;
            core.ContainsFullScreenElementChanged += (s, args) => SetFullscreen(core.ContainsFullScreenElement);
            // Serve one HTML resource and reject external page fetches. Data and
            // blob URLs stay local for Three.js textures, models and snapshots.
            core.AddWebResourceRequestedFilter("https://*", CoreWebView2WebResourceContext.All);
            core.AddWebResourceRequestedFilter("http://*", CoreWebView2WebResourceContext.All);
            core.WebResourceRequested += (s, args) =>
            {
                args.Response = args.Request.Uri == GameUri
                    ? env.CreateWebResourceResponse(Program.Resource("game.html"), 200, "OK",
                        "Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store")
                    : env.CreateWebResourceResponse(null, 404, "Not Found", "");
            };
#if TEST
            HookTest(core);
#endif
            core.Navigate(GameUri);
            view.Focus();
        }
        catch (Exception ex) { if (!IsDisposed) { Program.Fail(ex); Close(); } }
    }
    static void OpenPanorama(object sender, CoreWebView2NewWindowRequestedEventArgs args)
    {
        args.Handled = true;
        Uri link;
        if (args.IsUserInitiated && Uri.TryCreate(args.Uri, UriKind.Absolute, out link) &&
            link.Scheme == "https" && (link.Host == "www.720yun.com" || link.Host == "720yun.com"))
            Process.Start(new ProcessStartInfo(link.AbsoluteUri) { UseShellExecute = true });
    }
    static void SavePhoto(object sender, CoreWebView2DownloadStartingEventArgs args)
    {
        // WebView2 may return an empty URI for large canvas data URLs.
        // Network fetches are already denied by the resource handler above.
        string uri = args.DownloadOperation.Uri;
        if (args.DownloadOperation.MimeType != "image/png" ||
            !(String.IsNullOrEmpty(uri) ||
              uri.StartsWith("data:image/png", StringComparison.OrdinalIgnoreCase) ||
              uri.StartsWith("blob:https://campus.example/", StringComparison.Ordinal)))
        {
            args.Cancel = true;
            return;
        }
        try
        {
            Directory.CreateDirectory(Program.Pictures);
            var file = "郑科-" + DateTime.Now.ToString("yyyyMMdd-HHmmss-fff") + ".png";
            args.ResultFilePath = Path.Combine(Program.Pictures, file);
            args.Handled = true;
        }
        catch (IOException) { /* Let the standard download dialog choose a location. */ }
        catch (UnauthorizedAccessException) { }
    }
    void SetFullscreen(bool next)
    {
        if (next == fullscreen) return;
        fullscreen = next;
        if (next)
        {
            Rectangle monitor = Screen.FromControl(this).Bounds;
            priorState = WindowState;
            priorBounds = priorState == FormWindowState.Normal ? Bounds : RestoreBounds;
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.None;
            Bounds = monitor;
        }
        else
        {
            FormBorderStyle = FormBorderStyle.Sizable;
            Bounds = priorBounds;
            WindowState = priorState;
        }
        view.Focus();
    }
}
