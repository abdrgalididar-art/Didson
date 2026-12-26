package org.didson.ego;
import android.app.Activity;
import android.os.Bundle;
import android.widget.*;
import android.graphics.Color;
public class MainActivity extends Activity {
 @Override public void onCreate(Bundle b){super.onCreate(b);
 LinearLayout l=new LinearLayout(this);l.setOrientation(1);l.setPadding(32,64,32,32);l.setBackgroundColor(Color.rgb(15,23,30));
 TextView title=new TextView(this);title.setText("EGO 2.0 Alpha");title.setTextSize(28);title.setTextColor(Color.WHITE);l.addView(title);
 TextView status=new TextView(this);status.setText("Нативное приложение Android. Локальный движок нейросети пока не подключен.");status.setTextColor(Color.WHITE);status.setTextSize(18);l.addView(status);
 Button test=new Button(this);test.setText("Диагностика устройства");l.addView(test);test.setOnClickListener(v->{android.app.ActivityManager am=(android.app.ActivityManager)getSystemService(ACTIVITY_SERVICE);android.app.ActivityManager.MemoryInfo m=new android.app.ActivityManager.MemoryInfo();am.getMemoryInfo(m);status.setText("Android "+android.os.Build.VERSION.RELEASE+"\nRAM: "+m.totalMem/1048576+" МБ\nABI: "+String.join(", ",android.os.Build.SUPPORTED_ABIS)+"\nСвободное место: "+getFilesDir().getUsableSpace()/1048576+" МБ");});setContentView(l);
 }
}