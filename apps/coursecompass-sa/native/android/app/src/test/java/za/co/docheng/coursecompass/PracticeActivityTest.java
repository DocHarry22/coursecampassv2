package za.co.docheng.coursecompass;
import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.widget.*;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;
import org.robolectric.Shadows;
import static org.junit.Assert.*;
@RunWith(RobolectricTestRunner.class)
@Config(sdk={28,35},qualifiers="w360dp-h760dp")
public class PracticeActivityTest {
 private View find(View v,String text){if(v instanceof TextView&&((TextView)v).getText().toString().equals(text))return v;if(v instanceof ViewGroup){ViewGroup g=(ViewGroup)v;for(int i=0;i<g.getChildCount();i++){View found=find(g.getChildAt(i),text);if(found!=null)return found;}}return null;}
 private View find(Activity a,String text){View v=find(a.findViewById(android.R.id.content),text);assertNotNull("Missing visible control: "+text,v);return v;}
 private EditText field(Activity a,String hint){return a.findViewById(hint.hashCode()&0x00ffffff);}
 private void next(Activity a){((CheckBox)find(a,"I reviewed my answers myself.")).setChecked(true);find(a,"Continue to page 2").performClick();}
 @Test public void consentGatesFrameworkAutofill(){try(ActivityController<PracticeActivity> c=Robolectric.buildActivity(PracticeActivity.class).setup()){PracticeActivity a=c.get();assertEquals(View.IMPORTANT_FOR_AUTOFILL_NO,field(a,"givenNames").getImportantForAutofill());CheckBox consent=(CheckBox)find(a,"I approve the fictional values displayed for this page.");consent.setChecked(true);assertEquals(View.IMPORTANT_FOR_AUTOFILL_YES,field(a,"givenNames").getImportantForAutofill());consent.setChecked(false);assertEquals(View.IMPORTANT_FOR_AUTOFILL_NO,field(a,"givenNames").getImportantForAutofill());}}
 @Test public void courseAndFundingChoicesHaveDifferentSecondPages(){try(ActivityController<PracticeActivity> c=Robolectric.buildActivity(PracticeActivity.class).setup()){next(c.get());assertNotNull(field(c.get(),"programmeCode"));assertNull(field(c.get(),"householdIncome"));}try(ActivityController<PracticeActivity> c=Robolectric.buildActivity(PracticeActivity.class).setup()){((Switch)find(c.get(),"Practise a funding application")).setChecked(true);next(c.get());assertNotNull(field(c.get(),"householdIncome"));assertNull(field(c.get(),"programmeCode"));}}
 @Test public void changingPageRequiresFreshReview(){try(ActivityController<PracticeActivity> c=Robolectric.buildActivity(PracticeActivity.class).setup()){PracticeActivity a=c.get();find(a,"Continue to page 2").performClick();assertNotNull(field(a,"givenNames"));next(a);assertFalse(((CheckBox)find(a,"I reviewed my answers myself.")).isChecked());find(a,"Finish fictional practice").performClick();assertNull(find(a.findViewById(android.R.id.content),"Practice completed"));}}
 @Test public void guidanceOpensOnlyTheFirstPartyCompanion(){try(ActivityController<PracticeActivity> c=Robolectric.buildActivity(PracticeActivity.class).setup()){find(c.get(),"Open CourseCompass for real application guidance").performClick();Intent i=Shadows.shadowOf(c.get()).getNextStartedActivity();assertEquals("https://coursecompass-sa.thletsholo2.chatgpt.site/applications/assistant",i.getDataString());}}
 @Test public void recreationRetainsPageAndEnteredAnswer(){try(ActivityController<PracticeActivity> c=Robolectric.buildActivity(PracticeActivity.class).setup()){next(c.get());field(c.get(),"programmeCode").setText("MY-MANUAL-CHOICE");c.recreate();assertNotNull(field(c.get(),"programmeCode"));assertEquals("MY-MANUAL-CHOICE",field(c.get(),"programmeCode").getText().toString());assertFalse(((CheckBox)find(c.get(),"I approve the fictional values displayed for this page.")).isChecked());}}
 @Test public void backNavigationRetainsManualDetails(){try(ActivityController<PracticeActivity> c=Robolectric.buildActivity(PracticeActivity.class).setup()){field(c.get(),"givenNames").setText("Manual Demo");next(c.get());field(c.get(),"programmeCode").setText("MY-CHOICE");find(c.get(),"Back to personal details").performClick();assertEquals("Manual Demo",field(c.get(),"givenNames").getText().toString());next(c.get());assertEquals("MY-CHOICE",field(c.get(),"programmeCode").getText().toString());}}
 @Test public void finalReviewProducesOnlyAFictionalReceipt(){try(ActivityController<PracticeActivity> c=Robolectric.buildActivity(PracticeActivity.class).setup()){next(c.get());((CheckBox)find(c.get(),"I reviewed my answers myself.")).setChecked(true);find(c.get(),"Finish fictional practice").performClick();assertNotNull(find(c.get(),"Practice completed"));c.recreate();assertNotNull(find(c.get(),"Practice completed"));find(c.get(),"Start another practice").performClick();assertEquals("",field(c.get(),"givenNames").getText().toString());}}
 @Test public void noNetworkOrDocumentPermissionsAreRequested() throws Exception {try(ActivityController<PracticeActivity> c=Robolectric.buildActivity(PracticeActivity.class).setup()){String[] permissions=c.get().getPackageManager().getPackageInfo(c.get().getPackageName(),android.content.pm.PackageManager.GET_PERMISSIONS).requestedPermissions;assertTrue(permissions==null||permissions.length==0);}}
}
