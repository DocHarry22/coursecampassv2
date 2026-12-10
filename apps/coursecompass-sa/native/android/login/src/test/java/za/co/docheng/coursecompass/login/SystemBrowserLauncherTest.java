package za.co.docheng.coursecompass.login;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ResolveInfo;
import android.os.Bundle;
import java.util.ArrayList;
import java.util.List;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.Shadows;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;

@RunWith(org.robolectric.RobolectricTestRunner.class)
@Config(sdk = {28, 35})
public class SystemBrowserLauncherTest {
    public static class RecordingActivity extends Activity {
        int failuresRemaining;
        boolean securityFailure;
        final List<Intent> attempts = new ArrayList<>();
        @Override public void startActivity(Intent intent) {
            attempts.add(intent);
            if (securityFailure) throw new SecurityException("test browser blocked");
            if (failuresRemaining-- > 0) throw new ActivityNotFoundException("test browser unavailable");
            super.startActivity(intent);
        }
    }

    @Test public void opensPinnedHttpsDestinationInAnExplicitBrowser() {
        try (ActivityController<RecordingActivity> c = Robolectric.buildActivity(RecordingActivity.class).setup()) {
            BrowserTestSupport.installBrowser(c.get());
            assertTrue(new SystemBrowserLauncher(c.get()).open(BrowserDestination.SIGN_IN));
            Intent intent = c.get().attempts.get(0);
            assertEquals(Intent.ACTION_VIEW, intent.getAction());
            assertEquals("test.browser", intent.getPackage());
            assertEquals(BrowserDestination.SIGN_IN.url(), intent.getDataString());
            assertTrue(intent.hasExtra("android.support.customtabs.extra.SESSION"));
            // AndroidX may add Accept-Language. It must never carry identity or credentials.
            Bundle headers = intent.getBundleExtra("com.android.browser.headers");
            if (headers != null) for (String key : headers.keySet()) {
                assertFalse(key, key.equalsIgnoreCase("Authorization") || key.equalsIgnoreCase("Cookie")
                        || key.equalsIgnoreCase("OAI-Sites-Authorization")
                        || key.toLowerCase(java.util.Locale.ROOT).startsWith("oai-authenticated-user-"));
            }
            assertNull(intent.getStringExtra("Authorization"));
        }
    }

    @Test public void plainBrowserFallbackUsesTheSameTrustedDestination() {
        try (ActivityController<RecordingActivity> c = Robolectric.buildActivity(RecordingActivity.class).setup()) {
            BrowserTestSupport.installBrowser(c.get());
            c.get().failuresRemaining = 1;
            assertTrue(new SystemBrowserLauncher(c.get()).open(BrowserDestination.DASHBOARD));
            assertEquals(2, c.get().attempts.size());
            Intent fallback = c.get().attempts.get(1);
            assertEquals("test.browser", fallback.getPackage());
            assertEquals(BrowserDestination.DASHBOARD.url(), fallback.getDataString());
            assertFalse(fallback.hasExtra("android.support.customtabs.extra.SESSION"));
        }
    }

    @Test public void noBrowserFailsWithoutLaunchingAnotherApp() {
        try (ActivityController<RecordingActivity> c = Robolectric.buildActivity(RecordingActivity.class).setup()) {
            assertFalse(new SystemBrowserLauncher(c.get()).open(BrowserDestination.SIGN_IN));
            assertTrue(c.get().attempts.isEmpty());
        }
    }

    @Test public void disappearingBrowserFailsCleanlyAfterBothAttempts() {
        try (ActivityController<RecordingActivity> c = Robolectric.buildActivity(RecordingActivity.class).setup()) {
            BrowserTestSupport.installBrowser(c.get());
            c.get().failuresRemaining = 2;
            assertFalse(new SystemBrowserLauncher(c.get()).open(BrowserDestination.SIGN_IN));
            assertEquals(2, c.get().attempts.size());
        }
    }

    @Test public void browserSecurityDenialIsHandledWithoutBypassingIt() {
        try (ActivityController<RecordingActivity> c = Robolectric.buildActivity(RecordingActivity.class).setup()) {
            BrowserTestSupport.installBrowser(c.get());
            c.get().securityFailure = true;
            assertFalse(new SystemBrowserLauncher(c.get()).open(BrowserDestination.SIGN_IN));
            assertEquals(2, c.get().attempts.size());
        }
    }

    @Test public void nonExportedAndOwnActivitiesCannotReceiveSignIn() {
        try (ActivityController<RecordingActivity> c = Robolectric.buildActivity(RecordingActivity.class).setup()) {
            ResolveInfo privateActivity = BrowserTestSupport.browser("private.browser");
            privateActivity.activityInfo.exported = false;
            Shadows.shadowOf(c.get().getPackageManager()).addResolveInfoForIntent(SystemBrowserLauncher.browserProbe(), privateActivity);
            Shadows.shadowOf(c.get().getPackageManager()).addResolveInfoForIntent(SystemBrowserLauncher.browserProbe(), BrowserTestSupport.browser(c.get().getPackageName()));
            assertFalse(new SystemBrowserLauncher(c.get()).open(BrowserDestination.SIGN_IN));
            assertTrue(c.get().attempts.isEmpty());
        }
    }

    @Test public void resolverSelectionOffersOnlyExplicitBrowserTargets() {
        try (ActivityController<RecordingActivity> c = Robolectric.buildActivity(RecordingActivity.class).setup()) {
            // Android's chooser is not a browser package; only the two generic handlers qualify.
            Shadows.shadowOf(c.get().getPackageManager()).addResolveInfoForIntent(SystemBrowserLauncher.browserProbe(), BrowserTestSupport.browser("android"));
            BrowserTestSupport.installBrowser(c.get());
            Shadows.shadowOf(c.get().getPackageManager()).addResolveInfoForIntent(SystemBrowserLauncher.browserProbe(), BrowserTestSupport.browser("second.browser"));
            assertTrue(new SystemBrowserLauncher(c.get()).open(BrowserDestination.SIGN_OUT));
            Intent chooser = c.get().attempts.get(0);
            assertEquals(Intent.ACTION_CHOOSER, chooser.getAction());
            Intent first = chooser.getParcelableExtra(Intent.EXTRA_INTENT);
            assertEquals("test.browser", first.getPackage());
            assertEquals(BrowserDestination.SIGN_OUT.url(), first.getDataString());
            Intent other = (Intent) chooser.getParcelableArrayExtra(Intent.EXTRA_INITIAL_INTENTS)[0];
            assertEquals("second.browser", other.getPackage());
        }
    }
}
