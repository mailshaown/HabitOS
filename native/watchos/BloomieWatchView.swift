import SwiftUI
import WatchConnectivity

struct BloomieWatchView: View {
    @State private var completedCount: Int = 1
    @State private var totalCount: Int = 3

    var body: some View {
        ScrollView {
            VStack(spacing: 8) {
                Text("bloomie.")
                    .font(.headline)
                    .foregroundColor(Color(red: 0.66, green: 0.77, blue: 0.64))
                Text("\(completedCount)/\(totalCount) Blooms")
                    .font(.title3.bold())
                Button("Log Water (+250ml)") {
                    sendIdempotentEvent(type: "water", amount: 250)
                }
                Button("Quick Check-in") {
                    sendIdempotentEvent(type: "checkin", amount: 1)
                }
            }
            .padding()
        }
    }

    private func sendIdempotentEvent(type: String, amount: Int) {
        guard WCSession.default.isReachable else { return }
        let key = "watch:\(type):\(Int(Date().timeIntervalSince1970 / 60))"
        WCSession.default.sendMessage([
            "idempotencyKey": key,
            "type": type,
            "amount": amount
        ], replyHandler: nil)
    }
}
