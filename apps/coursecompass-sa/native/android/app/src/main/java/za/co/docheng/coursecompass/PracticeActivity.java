package za.co.docheng.coursecompass;
import android.app.Activity;
import android.os.Bundle;
import android.widget.*;
import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;
import android.view.View;
import android.view.autofill.AutofillManager;
public class PracticeActivity extends Activity {
 private boolean funding=false;
 private int currentStep=1;
 private final java.util.Map<String,String> answers=new java.util.HashMap<>();
 private final java.util.List<EditText> visibleFields=new java.util.ArrayList<>();
 private void rememberAnswers(){for(EditText field:visibleFields){String[] hints=field.getAutofillHints();if(hints!=null&&hints.length>0&&PracticePolicy.value(hints[0])!=null){String value=field.getText().toString();answers.put(hints[0],value.substring(0,Math.min(240,value.length())));}}}
 @Override public void onCreate(Bundle state){super.onCreate(state);if(state!=null){funding=state.getBoolean("funding");currentStep=state.getInt("step",1);Bundle saved=state.getBundle("answers");if(saved!=null)for(String key:saved.keySet())if(PracticePolicy.value(key)!=null)answers.put(key,saved.getString(key,""));}show(currentStep);}
 @Override public void onSaveInstanceState(Bundle b){rememberAnswers();b.putBoolean("funding",funding);b.putInt("step",currentStep);Bundle saved=new Bundle();for(java.util.Map.Entry<String,String> entry:answers.entrySet())saved.putString(entry.getKey(),entry.getValue());b.putBundle("answers",saved);super.onSaveInstanceState(b);}
 private TextView text(LinearLayout box,String value){TextView v=new TextView(this);v.setText(value);v.setTextSize(17);v.setPadding(0,16,0,16);box.addView(v);return v;}
 private void button(LinearLayout box,String label,View.OnClickListener action){Button b=new Button(this);b.setText(label);b.setOnClickListener(action);box.addView(b);}
 private void show(int step){rememberAnswers();visibleFields.clear();currentStep=step;ScrollView scroll=new ScrollView(this);LinearLayout box=new LinearLayout(this);box.setOrientation(LinearLayout.VERTICAL);int p=(int)(20*getResources().getDisplayMetrics().density);box.setPadding(p,p,p,p);scroll.addView(box);setContentView(scroll);if(android.os.Build.VERSION.SDK_INT>=30){scroll.setOnApplyWindowInsetsListener((view,insets)->{android.graphics.Insets safe=insets.getInsets(android.view.WindowInsets.Type.systemBars());box.setPadding(p+safe.left,p+safe.top,p+safe.right,p+safe.bottom);return insets;});}
 text(box,"CourseCompass native practice").setTextSize(25);text(box,"FICTIONAL DATA ONLY — no real application is created. This offline test app fills only its own practice fields. It does not fill university websites or access your CourseCompass profile.");
 button(box,"Open CourseCompass for real application guidance",v->startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse("https://coursecompass-sa.thletsholo2.chatgpt.site/applications/assistant"))));
 if(step==3){text(box,"Practice completed");text(box,"Fictional reference: DEMO-ONLY-001. Nothing was submitted to an institution or funder.");button(box,"Start another practice",v->{visibleFields.clear();answers.clear();funding=false;show(1);});return;}
 if(step==1){button(box,"Choose Android autofill service",v->{try{Intent i=new Intent(Settings.ACTION_REQUEST_SET_AUTOFILL_SERVICE);i.setData(Uri.parse("package:"+getPackageName()));startActivity(i);}catch(android.content.ActivityNotFoundException e){text(box,"Open Android Settings and choose your preferred autofill service manually.");}});text(box,"Selecting this test service changes your autofill preference. You can restore your usual password manager in Android settings after testing.");Switch kind=new Switch(this);kind.setText(R.string.funding_practice);kind.setChecked(funding);kind.setOnCheckedChangeListener((v,on)->funding=on);box.addView(kind);}
 text(box,(funding?"Fictional bursary":"Fictional institute")+" · page "+step+" of 2");
 String[] hints=step==1?new String[]{"givenNames","surname","contactEmail"}:funding?new String[]{"householdIncome"}:new String[]{"programmeCode","campus","intake"};
 if(step==2&&funding)text(box,"The fictional income is R120000 annual gross household income for the fictional learner and guardian. It is not an eligibility assessment.");
 java.util.List<EditText> fields=new java.util.ArrayList<>();EditText first=null;
 for(String hint:hints){text(box,PracticePolicy.label(hint)+" — proposed: "+PracticePolicy.value(hint));EditText field=new EditText(this);field.setId(hint.hashCode()&0x00ffffff);field.setHint(PracticePolicy.label(hint));field.setAutofillHints(hint);field.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);fields.add(field);visibleFields.add(field);field.setText(answers.containsKey(hint)?answers.get(hint):"");field.setInputType(hint.equals("contactEmail")?android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS:hint.equals("householdIncome")?android.text.InputType.TYPE_CLASS_NUMBER:android.text.InputType.TYPE_CLASS_TEXT);box.addView(field);if(first==null)first=field;}
 final EditText initial=first;CheckBox consent=new CheckBox(this);consent.setText(R.string.approve_fictional);box.addView(consent);consent.setOnCheckedChangeListener((v,on)->{for(EditText field:fields)field.setImportantForAutofill(on?View.IMPORTANT_FOR_AUTOFILL_YES:View.IMPORTANT_FOR_AUTOFILL_NO);if(!on){AutofillManager manager=getSystemService(AutofillManager.class);if(manager!=null)manager.cancel();}});button(box,"Show Android filling suggestion",v->{if(!consent.isChecked()){text(box,"Review and approve the proposed fictional values first.");return;}AutofillManager manager=getSystemService(AutofillManager.class);if(manager!=null&&initial!=null){initial.requestFocus();manager.requestAutofill(initial);}else text(box,"Android autofill is unavailable; continue manually.");});
 if(step==2)button(box,"Back to personal details",v->show(1));
 CheckBox reviewed=new CheckBox(this);reviewed.setText(R.string.review_answers);box.addView(reviewed);button(box,step==1?"Continue to page 2":"Finish fictional practice",v->{if(!reviewed.isChecked()){text(box,"Review your answers before continuing.");return;}if(step==1){AutofillManager m=getSystemService(AutofillManager.class);if(m!=null)m.cancel();show(2);}else {show(3);}});
 }
}
