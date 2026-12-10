package za.co.docheng.coursecompass.login;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.widget.Button;
import android.widget.TextView;

/** Browser fallback only. Opening or returning from a browser never authenticates the APK. */
public final class LoginActivity extends Activity {
    private static final String OPENED_BROWSER = "opened_browser";
    private boolean hasOpenedBrowser;
    private boolean launchInFlight;
    private boolean leftForBrowser;

    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        hasOpenedBrowser = savedInstanceState != null && savedInstanceState.getBoolean(OPENED_BROWSER);
        setContentView(R.layout.activity_login);
        androidx.core.view.ViewCompat.setAccessibilityHeading(findViewById(R.id.headline), true);
        androidx.core.view.ViewCompat.setAccessibilityHeading(findViewById(R.id.account_title), true);
        if (Build.VERSION.SDK_INT >= 30) {
            View root = findViewById(R.id.page);
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets safe = insets.getInsets(WindowInsets.Type.systemBars());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return insets;
            });
            root.requestApplyInsets();
        }
        findViewById(R.id.sign_in).setOnClickListener(view -> open(BrowserDestination.SIGN_IN));
        findViewById(R.id.dashboard).setOnClickListener(view -> open(BrowserDestination.DASHBOARD));
        findViewById(R.id.sign_out).setOnClickListener(view -> open(BrowserDestination.SIGN_OUT));
        findViewById(R.id.copy_link).setOnClickListener(view -> {
            ClipboardManager clipboard = getSystemService(ClipboardManager.class);
            if (clipboard != null) {
                clipboard.setPrimaryClip(ClipData.newPlainText(getString(R.string.app_name), BrowserDestination.SIGN_IN.url()));
                ((TextView) findViewById(R.id.error_message)).setText(R.string.link_copied);
            }
        });
        updateStatus();
        // Ignore all incoming Intent data/extras. There is no native auth callback in this build.
    }

    private void open(BrowserDestination destination) {
        if (launchInFlight) return;
        launchInFlight = true;
        setButtonsEnabled(false);
        boolean opened = new SystemBrowserLauncher(this).open(destination);
        if (opened) {
            hasOpenedBrowser = true;
            findViewById(R.id.browser_error).setVisibility(View.GONE);
        } else {
            launchInFlight = false;
            setButtonsEnabled(true);
            ((TextView) findViewById(R.id.error_message)).setText(R.string.browser_unavailable);
            findViewById(R.id.browser_error).setVisibility(View.VISIBLE);
        }
        updateStatus();
    }

    @Override protected void onPause() {
        super.onPause();
        if (launchInFlight) leftForBrowser = true;
    }

    @Override protected void onResume() {
        super.onResume();
        if (leftForBrowser) {
            leftForBrowser = false;
            launchInFlight = false;
            setButtonsEnabled(true);
        }
    }

    @Override public void onSaveInstanceState(Bundle state) {
        // This is presentation state, not a signed-in flag or a stored identity.
        state.putBoolean(OPENED_BROWSER, hasOpenedBrowser);
        super.onSaveInstanceState(state);
    }

    private void updateStatus() {
        ((TextView) findViewById(R.id.browser_status)).setText(
                hasOpenedBrowser ? R.string.browser_opened : R.string.browser_initial);
    }

    private void setButtonsEnabled(boolean enabled) {
        for (int id : new int[]{R.id.sign_in, R.id.dashboard, R.id.sign_out}) {
            ((Button) findViewById(id)).setEnabled(enabled);
        }
    }
}
