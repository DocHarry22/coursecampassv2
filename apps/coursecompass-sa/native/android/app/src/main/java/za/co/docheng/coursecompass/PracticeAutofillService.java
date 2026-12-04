package za.co.docheng.coursecompass;
import android.app.assist.AssistStructure;
import android.os.CancellationSignal;
import android.service.autofill.*;
import android.view.autofill.AutofillValue;
import android.widget.RemoteViews;
import java.util.*;
public class PracticeAutofillService extends AutofillService {
 @Override public void onFillRequest(FillRequest request,CancellationSignal signal,FillCallback callback){List<FillContext> contexts=request.getFillContexts();if(contexts.isEmpty()||signal.isCanceled()){callback.onSuccess(null);return;}AssistStructure s=contexts.get(contexts.size()-1).getStructure();
 // Never trust an arbitrary browser's web-domain claim. This prototype allows only its own activity.
 if(s.getActivityComponent()==null||!PracticePolicy.allowedActivity(getPackageName(),s.getActivityComponent().getPackageName(),s.getActivityComponent().getClassName())){callback.onSuccess(null);return;}
 RemoteViews presentation=new RemoteViews(getPackageName(),android.R.layout.simple_list_item_1);presentation.setTextViewText(android.R.id.text1,"Fill fictional Demo Learner details");Dataset.Builder dataset=new Dataset.Builder(presentation);int[] count={0};for(int i=0;i<s.getWindowNodeCount();i++)collect(s.getWindowNodeAt(i).getRootViewNode(),dataset,count);if(count[0]==0)callback.onSuccess(null);else callback.onSuccess(new FillResponse.Builder().addDataset(dataset.build()).build());}
 private void collect(AssistStructure.ViewNode n,Dataset.Builder b,int[] count){String[] hints=n.getAutofillHints();if(hints!=null&&n.getAutofillId()!=null && (n.getAutofillValue()==null || !n.getAutofillValue().isText() || n.getAutofillValue().getTextValue().length()==0))for(String h:hints){String v=PracticePolicy.value(h);if(v!=null){b.setValue(n.getAutofillId(),AutofillValue.forText(v));count[0]++;break;}}for(int i=0;i<n.getChildCount();i++)collect(n.getChildAt(i),b,count);}
 @Override public void onSaveRequest(SaveRequest request,SaveCallback callback){callback.onSuccess();}
}