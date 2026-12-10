package za.co.docheng.coursecompass.login;

import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.view.View;
import android.widget.TextView;
import java.util.Arrays;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.Shadows;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;

@RunWith(org.robolectric.RobolectricTestRunner.class)
@Config(sdk = {28, 35}, qualifiers = "w360dp-h760dp")
public class LoginActivityTest {
    private TextView status(LoginActivity activity) { return activity.findViewById(R.id.browser_status); }

    @Test public void openingTheAppDoesNotOpenTheBrowserOrClaimIdentity() {
        try (ActivityController<LoginActivity> c = Robolectric.buildActivity(LoginActivity.class).setup()) {
            assertNull(Shadows.shadowOf(c.get()).getNextStartedActivity());
            assertEquals(c.get().getString(R.string.browser_initial), status(c.get()).getText().toString());
            assertEquals(View.GONE, c.get().findViewById(R.id.browser_error).getVisibility());
        }
    }

    @Test public void signInOpensTheExistingPlatformRouteOnce() {
        try (ActivityController<LoginActivity> c = Robolectric.buildActivity(LoginActivity.class).setup()) {
            BrowserTestSupport.installBrowser(c.get());
            c.get().findViewById(R.id.sign_in).performClick();
            c.get().findViewById(R.id.sign_in).performClick();
            Intent launched = Shadows.shadowOf(c.get()).getNextStartedActivity();
            assertEquals("https://coursecompass-sa.thletsholo2.chatgpt.site/signin-with-chatgpt?return_to=%2Flogin", launched.getDataString());
            assertEquals("test.browser", launched.getPackage());
            assertNull(Shadows.shadowOf(c.get()).getNextStartedActivity());
        }
    }

    @Test public void returningOrCancellingDoesNotAuthenticateOrRelaunch() {
        try (ActivityController<LoginActivity> c = Robolectric.buildActivity(LoginActivity.class).setup()) {
            BrowserTestSupport.installBrowser(c.get());
            c.get().findViewById(R.id.sign_in).performClick();
            Shadows.shadowOf(c.get()).getNextStartedActivity();
            c.pause().resume();
            assertNull(Shadows.shadowOf(c.get()).getNextStartedActivity());
            assertEquals(c.get().getString(R.string.browser_opened), status(c.get()).getText().toString());
            assertTrue(c.get().findViewById(R.id.sign_in).isEnabled());
        }
    }

    @Test public void dashboardAndSignOutRemainExplicitBrowserActions() {
        try (ActivityController<LoginActivity> c = Robolectric.buildActivity(LoginActivity.class).setup()) {
            BrowserTestSupport.installBrowser(c.get());
            c.get().findViewById(R.id.dashboard).performClick();
            assertEquals(BrowserDestination.DASHBOARD.url(), Shadows.shadowOf(c.get()).getNextStartedActivity().getDataString());
            c.pause().resume();
            assertNull(Shadows.shadowOf(c.get()).getNextStartedActivity());
            c.get().findViewById(R.id.sign_out).performClick();
            assertEquals(BrowserDestination.SIGN_OUT.url(), Shadows.shadowOf(c.get()).getNextStartedActivity().getDataString());
        }
    }

    @Test public void recreationKeepsPresentationStateWithoutOpeningOrSigningIn() {
        try (ActivityController<LoginActivity> c = Robolectric.buildActivity(LoginActivity.class).setup()) {
            BrowserTestSupport.installBrowser(c.get());
            c.get().findViewById(R.id.sign_in).performClick();
            Shadows.shadowOf(c.get()).getNextStartedActivity();
            c.recreate();
            assertEquals(c.get().getString(R.string.browser_opened), status(c.get()).getText().toString());
            assertNull(Shadows.shadowOf(c.get()).getNextStartedActivity());
            assertTrue(c.get().findViewById(R.id.sign_in).isEnabled());
        }
    }

    @Test public void forgedCallbacksAndIntentUrlsAreIgnored() {
        Intent forged = new Intent(Intent.ACTION_VIEW, Uri.parse("https://attacker.invalid/?code=forged&email=admin@example.test"))
                .putExtra("signed_in", true).putExtra("return_to", "https://attacker.invalid/")
                .putExtra("access_token", "forged-token");
        try (ActivityController<LoginActivity> c = Robolectric.buildActivity(LoginActivity.class, forged).setup()) {
            assertEquals(c.get().getString(R.string.browser_initial), status(c.get()).getText().toString());
            assertNull(Shadows.shadowOf(c.get()).getNextStartedActivity());
            BrowserTestSupport.installBrowser(c.get());
            c.get().findViewById(R.id.sign_in).performClick();
            assertEquals(BrowserDestination.SIGN_IN.url(), Shadows.shadowOf(c.get()).getNextStartedActivity().getDataString());
        }
    }

    @Test public void missingBrowserShowsRetryAndOnlyCopiesThePublicSignInLink() {
        try (ActivityController<LoginActivity> c = Robolectric.buildActivity(LoginActivity.class).setup()) {
            c.get().findViewById(R.id.sign_in).performClick();
            assertEquals(View.VISIBLE, c.get().findViewById(R.id.browser_error).getVisibility());
            assertTrue(c.get().findViewById(R.id.sign_in).isEnabled());
            assertEquals(c.get().getString(R.string.browser_initial), status(c.get()).getText().toString());
            c.get().findViewById(R.id.copy_link).performClick();
            ClipboardManager clipboard = c.get().getSystemService(ClipboardManager.class);
            assertEquals(BrowserDestination.SIGN_IN.url(), clipboard.getPrimaryClip().getItemAt(0).getText().toString());
            BrowserTestSupport.installBrowser(c.get());
            c.get().findViewById(R.id.sign_in).performClick();
            assertNotNull(Shadows.shadowOf(c.get()).getNextStartedActivity());
            assertEquals(View.GONE, c.get().findViewById(R.id.browser_error).getVisibility());
        }
    }

    @Test public void hasNoNetworkAccountOrDocumentPermissionsAndNoCallbackFilter() throws Exception {
        try (ActivityController<LoginActivity> c = Robolectric.buildActivity(LoginActivity.class).setup()) {
            PackageInfo info = c.get().getPackageManager().getPackageInfo(c.get().getPackageName(), PackageManager.GET_PERMISSIONS);
            if (info.requestedPermissions != null) {
                for (String permission : info.requestedPermissions) {
                    assertFalse(permission, Arrays.asList("android.permission.INTERNET", "android.permission.GET_ACCOUNTS",
                            "android.permission.READ_EXTERNAL_STORAGE", "android.permission.READ_MEDIA_IMAGES",
                            "android.permission.QUERY_ALL_PACKAGES").contains(permission));
                }
            }
            Intent callback = new Intent(Intent.ACTION_VIEW, Uri.parse(BrowserDestination.ORIGIN + "/android/auth/callback?code=forged"))
                    .addCategory(Intent.CATEGORY_BROWSABLE).setPackage(c.get().getPackageName());
            assertTrue(c.get().getPackageManager().queryIntentActivities(callback, PackageManager.MATCH_DEFAULT_ONLY).isEmpty());
        }
    }

    @Test @Config(qualifiers = "w320dp-h640dp-night") public void nightThemeKeepsPrimaryControlsAndExplanation() {
        try (ActivityController<LoginActivity> c = Robolectric.buildActivity(LoginActivity.class).setup()) {
            assertTrue(c.get().findViewById(R.id.sign_in).isShown());
            assertTrue(c.get().findViewById(R.id.dashboard).isShown());
            assertEquals(c.get().getString(R.string.browser_initial), status(c.get()).getText().toString());
        }
    }

    @Test @Config(sdk = 26) public void minimumSupportedAndroidVersionCanOpenSignIn() {
        try (ActivityController<LoginActivity> c = Robolectric.buildActivity(LoginActivity.class).setup()) {
            BrowserTestSupport.installBrowser(c.get());
            c.get().findViewById(R.id.sign_in).performClick();
            assertEquals(BrowserDestination.SIGN_IN.url(), Shadows.shadowOf(c.get()).getNextStartedActivity().getDataString());
        }
    }
}
