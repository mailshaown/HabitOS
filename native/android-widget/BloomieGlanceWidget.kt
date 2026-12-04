package com.habitos.bloomie.widget

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.Column
import androidx.glance.layout.padding
import androidx.glance.text.Text

class BloomieGlanceWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        provideContent {
            BloomieWidgetContent(completed = 2, total = 4, nextHabit = "Read 10 pages")
        }
    }
}

@Composable
fun BloomieWidgetContent(completed: Int, total: Int, nextHabit: String) {
    Column(
        modifier = GlanceModifier
            .background(0xFFFAF7F2.toInt())
            .padding(12.dp)
    ) {
        Text(text = "bloomie.")
        Text(text = "$completed/$total Daily Blooms")
        Text(text = "Next: $nextHabit")
    }
}
