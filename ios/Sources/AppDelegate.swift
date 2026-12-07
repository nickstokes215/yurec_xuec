import UIKit

// Точка входа IPA «Жизнь Юрца».
// Зачем: поднять одно окно и сразу отдать его веб-оболочке двора.
// Когда: iOS запускает @main при старте. Сборку IPA делает «Сборка IPA», не тег.
// Нельзя сломать: корень — WebViewController. Цвет фона совпадает с #0B0B0C двора.
@main
class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    // Создаёт окно на весь экран. Версию и www этот класс не читает — это делает WebView.
    func application(
        _ application: UIApplication,
        didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
    ) -> Bool {
        let win = UIWindow(frame: UIScreen.main.bounds)
        win.backgroundColor = UIColor(red: 11 / 255, green: 11 / 255, blue: 12 / 255, alpha: 1)
        win.rootViewController = WebViewController()
        win.makeKeyAndVisible()
        window = win
        return true
    }
}
