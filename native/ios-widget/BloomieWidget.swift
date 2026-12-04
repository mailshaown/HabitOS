import WidgetKit
import SwiftUI

struct BloomieEntry: TimelineEntry {
    let date: Date
    let completedCount: Int
    let totalCount: Int
    let nextHabitTitle: String
}

struct BloomieProvider: TimelineProvider {
    func placeholder(in context: Context) -> BloomieEntry {
        BloomieEntry(date: Date(), completedCount: 2, totalCount: 4, nextHabitTitle: "Read 10 pages")
    }

    func getSnapshot(in context: Context, completion: @escaping (BloomieEntry) -> Void) {
        completion(placeholder(in: context))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<BloomieEntry>) -> Void) {
        let entry = BloomieEntry(date: Date(), completedCount: 2, totalCount: 4, nextHabitTitle: "Read 10 pages")
        let nextUpdate = Calendar.current.date(byAdding: .minute, value: 30, to: Date()) ?? Date()
        completion(Timeline(entries: [entry], policy: .after(nextUpdate)))
    }
}

struct BloomieWidgetView: View {
    var entry: BloomieProvider.Entry

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("bloomie.")
                .font(.headline)
                .foregroundColor(Color(red: 0.21, green: 0.35, blue: 0.29))
            Text("\(entry.completedCount)/\(entry.totalCount) Daily Blooms")
                .font(.subheadline.bold())
            Text("Next: \(entry.nextHabitTitle)")
                .font(.caption)
                .foregroundColor(.secondary)
        }
        .padding()
        .containerBackground(Color(red: 0.98, green: 0.97, blue: 0.95), for: .widget)
    }
}
