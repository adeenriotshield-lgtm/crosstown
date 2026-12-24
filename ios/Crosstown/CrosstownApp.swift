import SwiftUI

@main
struct CrosstownApp: App {
    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea()
                .background(Color(red: 0.078, green: 0.067, blue: 0.075).ignoresSafeArea())
        }
    }
}
