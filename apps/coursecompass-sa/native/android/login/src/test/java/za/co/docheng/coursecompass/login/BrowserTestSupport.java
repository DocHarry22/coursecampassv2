package za.co.docheng.coursecompass.login;

import android.app.Activity;
import android.content.pm.ActivityInfo;
import android.content.pm.ResolveInfo;
import org.robolectric.Shadows;

final class BrowserTestSupport {
    static ResolveInfo browser(String packageName) {
        ResolveInfo resolve = new ResolveInfo();
        resolve.isDefault = true;
        resolve.activityInfo = new ActivityInfo();
        resolve.activityInfo.packageName = packageName;
        resolve.activityInfo.name = packageName + ".BrowserActivity";
        resolve.activityInfo.enabled = true;
        resolve.activityInfo.exported = true;
        return resolve;
    }

    static void installBrowser(Activity activity) {
        Shadows.shadowOf(activity.getPackageManager()).addResolveInfoForIntent(
                SystemBrowserLauncher.browserProbe(), browser("test.browser"));
    }
}
