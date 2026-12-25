using System.IO;
using System.Reflection;
using System.Windows;
using System.Windows.Input;
using Microsoft.Web.WebView2.Core;

namespace CrossFlowLab.Desktop;

public partial class MainWindow : Window
{
    private bool _isFullScreen;
    private WindowStyle _savedStyle;
    private WindowState _savedState;

    public MainWindow()
    {
        InitializeComponent();
        Loaded += MainWindow_Loaded;
    }

    private async void MainWindow_Loaded(object sender, RoutedEventArgs e)
    {
        try
        {
            var appDataRoot = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "CrossFlowLab");
            var wwwDir = Path.Combine(appDataRoot, "www");
            var userDataDir = Path.Combine(appDataRoot, "WebView2Data");
            Directory.CreateDirectory(wwwDir);
            Directory.CreateDirectory(userDataDir);

            var indexPath = Path.Combine(wwwDir, "index.html");
            using (var stream = Assembly.GetExecutingAssembly()
                .GetManifestResourceStream("CrossFlowLab.dist.index.html"))
            {
                if (stream is null)
                {
                    throw new InvalidOperationException(
                        "Embedded offline bundle CrossFlowLab.dist.index.html not found.");
                }

                using var fs = File.Create(indexPath);
                await stream.CopyToAsync(fs);
            }

            var env = await CoreWebView2Environment.CreateAsync(userDataFolder: userDataDir);
            await StudioWebView.EnsureCoreWebView2Async(env);

            StudioWebView.CoreWebView2.Settings.IsStatusBarEnabled = false;
            StudioWebView.CoreWebView2.Settings.AreDefaultContextMenusEnabled = true;
            StudioWebView.CoreWebView2.Settings.IsZoomControlEnabled = true;

            StudioWebView.CoreWebView2.SetVirtualHostNameToFolderMapping(
                "crossflow.local",
                wwwDir,
                CoreWebView2HostResourceAccessKind.Allow);

            StudioWebView.Source = new Uri("https://crossflow.local/index.html");
        }
        catch (Exception ex)
        {
            MessageBox.Show(
                $"Failed to initialize CrossFlow Lab desktop host:\n\n{ex.Message}",
                "CrossFlow Lab Error",
                MessageBoxButton.OK,
                MessageBoxImage.Error);
            Close();
        }
    }

    private void Window_KeyDown(object sender, KeyEventArgs e)
    {
        if (e.Key == Key.F11)
        {
            ToggleFullScreen();
            e.Handled = true;
        }
        else if (e.Key == Key.Escape && _isFullScreen)
        {
            ToggleFullScreen();
            e.Handled = true;
        }
    }

    private void ToggleFullScreen()
    {
        if (!_isFullScreen)
        {
            _savedStyle = WindowStyle;
            _savedState = WindowState;
            WindowStyle = WindowStyle.None;
            WindowState = WindowState.Maximized;
            _isFullScreen = true;
        }
        else
        {
            WindowStyle = _savedStyle;
            WindowState = _savedState;
            _isFullScreen = false;
        }
    }
}
