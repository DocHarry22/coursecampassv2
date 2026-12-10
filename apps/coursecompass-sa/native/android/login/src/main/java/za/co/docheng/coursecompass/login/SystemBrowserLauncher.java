package za.co.docheng.coursecompass.login;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Parcelable;
import androidx.browser.customtabs.CustomTabColorSchemeParams;
import androidx.browser.customtabs.CustomTabsIntent;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/** Opens a browser without receiving cookies, user identity or authentication results. */
final class SystemBrowserLauncher {
    private final Activity activity;

    SystemBrowserLauncher(Activity activity) { this.activity = activity; }

    static Intent browserProbe() {
        // A host-less HTTPS probe excludes apps that only handle a specific website.
        return new Intent(Intent.ACTION_VIEW, Uri.parse("https://"))
                .addCategory(Intent.CATEGORY_BROWSABLE);
    }

    @SuppressWarnings("deprecation") // These overloads also support API 26-32.
    boolean open(BrowserDestination destination) {
        PackageManager manager = activity.getPackageManager();
        Set<String> available = new LinkedHashSet<>();
        for (ResolveInfo candidate : manager.queryIntentActivities(browserProbe(), PackageManager.MATCH_DEFAULT_ONLY)) {
            if (isBrowser(candidate)) available.add(candidate.activityInfo.packageName);
        }
        ResolveInfo preferred = manager.resolveActivity(browserProbe(), PackageManager.MATCH_DEFAULT_ONLY);
        if (isBrowser(preferred)) available.add(preferred.activityInfo.packageName);
        if (available.isEmpty()) return false;

        List<String> packages = new ArrayList<>();
        if (isBrowser(preferred) && available.contains(preferred.activityInfo.packageName)) {
            packages.add(preferred.activityInfo.packageName);
        } else {
            packages.addAll(available);
        }

        try {
            activity.startActivity(browserIntent(packages, destination, true));
            return true;
        } catch (ActivityNotFoundException | SecurityException unavailableCustomTab) {
            try {
                // Same browser candidates; plain ACTION_VIEW if Custom Tabs cannot launch.
                activity.startActivity(browserIntent(packages, destination, false));
                return true;
            } catch (ActivityNotFoundException | SecurityException unavailableBrowser) {
                return false;
            }
        }
    }

    private boolean isBrowser(ResolveInfo candidate) {
        if (candidate == null) return false;
        ActivityInfo info = candidate.activityInfo;
        return info != null && info.enabled && info.exported && info.packageName != null
                && !info.packageName.equals("android")
                && !info.packageName.equals(activity.getPackageName());
    }

    private Intent browserIntent(List<String> packages, BrowserDestination destination, boolean customTab) {
        List<Intent> targets = new ArrayList<>();
        for (String packageName : packages) {
            Intent target;
            if (customTab) {
                target = new CustomTabsIntent.Builder()
                        .setShowTitle(true)
                        .setShareState(CustomTabsIntent.SHARE_STATE_OFF)
                        .setColorScheme(CustomTabsIntent.COLOR_SCHEME_SYSTEM)
                        .setDefaultColorSchemeParams(new CustomTabColorSchemeParams.Builder()
                                .setToolbarColor(activity.getColor(R.color.surface)).build())
                        .build().intent;
            } else {
                target = new Intent(Intent.ACTION_VIEW);
            }
            target.setData(Uri.parse(destination.url()));
            target.setPackage(packageName);
            target.addCategory(Intent.CATEGORY_BROWSABLE);
            targets.add(target);
        }
        if (targets.size() == 1) return targets.get(0);
        Intent chooser = Intent.createChooser(targets.get(0), activity.getString(R.string.choose_browser));
        chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS,
                targets.subList(1, targets.size()).toArray(new Parcelable[0]));
        return chooser;
    }
}
