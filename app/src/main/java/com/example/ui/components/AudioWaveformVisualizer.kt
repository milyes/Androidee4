package com.example.ui.components

import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp

@Composable
fun AudioWaveformVisualizer(
    amplitudes: List<Float>,
    isRecording: Boolean,
    isPaused: Boolean,
    modifier: Modifier = Modifier
) {
    val activeColor = when {
        isRecording && !isPaused -> MaterialTheme.colorScheme.secondary
        isPaused -> MaterialTheme.colorScheme.tertiary
        else -> MaterialTheme.colorScheme.primary
    }
    val glowAlpha by animateFloatAsState(
        targetValue = if (isRecording && !isPaused) 1f else 0.45f,
        animationSpec = spring(stiffness = Spring.StiffnessMediumLow),
        label = "waveformGlow"
    )

    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(148.dp)
            .clip(RoundedCornerShape(20.dp))
            .background(
                Brush.verticalGradient(
                    colors = listOf(
                        MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.7f),
                        MaterialTheme.colorScheme.background
                    )
                )
            )
            .testTag("audio_waveform_visualizer")
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val barCount = 48
            val horizontalPad = 16.dp.toPx()
            val usableWidth = (size.width - horizontalPad * 2f).coerceAtLeast(1f)
            val step = usableWidth / barCount
            val barWidth = (step * 0.56f).coerceAtLeast(3f)
            val centerY = size.height / 2f
            val maxBarHeight = size.height * 0.82f

            // Center baseline
            drawLine(
                color = activeColor.copy(alpha = 0.22f),
                start = Offset(horizontalPad, centerY),
                end = Offset(size.width - horizontalPad, centerY),
                strokeWidth = 1.5f
            )

            val samples = if (amplitudes.isEmpty()) {
                List(barCount) { 0.08f }
            } else {
                val tail = amplitudes.takeLast(barCount)
                List(barCount - tail.size) { 0.05f } + tail
            }

            for (i in 0 until barCount) {
                val amp = samples[i].coerceIn(0.04f, 1.0f)
                val barH = (amp * maxBarHeight).coerceAtLeast(6f)
                val x = horizontalPad + i * step + (step - barWidth) / 2f
                val topY = centerY - barH / 2f

                val barBrush = Brush.verticalGradient(
                    colors = listOf(
                        activeColor.copy(alpha = glowAlpha),
                        Color(0xFF38BDF8).copy(alpha = glowAlpha * 0.85f)
                    ),
                    startY = topY,
                    endY = topY + barH
                )

                drawRoundRect(
                    brush = barBrush,
                    topLeft = Offset(x, topY),
                    size = Size(barWidth, barH),
                    cornerRadius = CornerRadius(barWidth / 2f, barWidth / 2f)
                )
            }
        }
    }
}
