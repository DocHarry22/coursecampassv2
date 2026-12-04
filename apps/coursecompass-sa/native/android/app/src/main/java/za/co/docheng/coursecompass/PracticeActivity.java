package za.co.docheng.coursecompass;
import android.app.Activity;
import android.os.Bundle;
import android.widget.*;
import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;
public class PracticeActivity extends Activity {
 @Override public void onCreate(Bundle state){super.onCreate(state);LinearLayout box=new LinearLayout(this);box.setOrientation(LinearLayout.VERTICAL);box.setPadding(32,32,32,32);setContentView(box);
 TextView title=new TextView(this);title.setText("CourseCompass native practice — fictional data only. This prototype does not support university websites or submit applications.");title.setTextSize(18);box.addView(title);
 Button enable=new Button(this);enable.setText("Choose autofill service in Android settings");enable.setOnClickListener(v->{Intent i=new Intent(Settings.ACTION_REQUEST_SET_AUTOFILL_SERVICE);i.setData(Uri.parse("package:"+getPackageName()));startActivity(i);});box.addView(enable);
 for(String key:new String[]{"givenNames","surname","contactEmail"}){EditText field=new EditText(this);field.setId(key.hashCode()&0x00ffffff);field.setHint(key);field.setAutofillHints(key);field.setImportantForAutofill(android.view.View.IMPORTANT_FOR_AUTOFILL_YES);box.addView(field);}
 TextView note=new TextView(this);note.setText("Select the fictional dataset from Android's autofill suggestion. It contains Demo / Learner / demo@example.test. Review each value. No network or personal profile access is included.");box.addView(note);
 }
}