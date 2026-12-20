package com.joaosouzd.financeapp;

import android.os.Bundle;
import android.view.View;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        View decorView = getWindow().getDecorView();
        View contentView = findViewById(android.R.id.content);
        int baseLeft = contentView.getPaddingLeft();
        int baseTop = contentView.getPaddingTop();
        int baseRight = contentView.getPaddingRight();
        int baseBottom = contentView.getPaddingBottom();
        int systemBarsAndCutout = WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout();

        ViewCompat.setOnApplyWindowInsetsListener(decorView, (view, windowInsets) -> {
            Insets safeInsets = windowInsets.getInsets(systemBarsAndCutout);
            Insets keyboardInsets = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
            int bottomInset = windowInsets.isVisible(WindowInsetsCompat.Type.ime())
                ? Math.max(safeInsets.bottom, keyboardInsets.bottom)
                : safeInsets.bottom;

            contentView.setPadding(
                baseLeft + safeInsets.left,
                baseTop + safeInsets.top,
                baseRight + safeInsets.right,
                baseBottom + bottomInset
            );

            return new WindowInsetsCompat.Builder(windowInsets)
                .setInsets(systemBarsAndCutout, Insets.NONE)
                .build();
        });

        decorView.post(() -> ViewCompat.requestApplyInsets(decorView));
    }
}
