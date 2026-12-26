package org.didson.ego;
import android.app.Activity;
import android.os.Bundle;
import android.widget.*;
import android.graphics.Color;
public class MainActivity extends Activity {
 private native String nativeProbe();
 @Override public void onCreate(Bundle b){super.onCreate(b);
 LinearLayout l=new LinearLayout(this);l.setOrientation(1);l.setPadding(32,64,32,32);l.setBackgroundColor(Color.rgb(15,23,30));
 TextView title=new TextView(this);title.setText("EGO 2.1 Engine");title.setTextSize(28);title.setTextColor(Color.WHITE);l.addView(title);
 TextView status=new TextView(this);status.setText("Нативное приложение Android. Проверка локального движка llama.cpp.");status.setTextColor(Color.WHITE);status.setTextSize(18);l.addView(status);
 Button test=new Button(this);test.setText("Диагностика устройства");l.addView(test);test.setOnClickListener(v->{android.app.ActivityManager am=(android.app.ActivityManager)getSystemService(ACTIVITY_SERVICE);android.app.ActivityManager.MemoryInfo m=new android.app.ActivityManager.MemoryInfo();am.getMemoryInfo(m);status.setText("Android "+android.os.Build.VERSION.RELEASE+"\nRAM: "+m.totalMem/1048576+" МБ\nABI: "+String.join(", ",android.os.Build.SUPPORTED_ABIS)+"\nСвободное место: "+getFilesDir().getUsableSpace()/1048576+" МБ");});Button engine=new Button(this);engine.setText("Проверить llama.cpp");l.addView(engine);engine.setOnClickListener(v->{engine.setEnabled(false);new Thread(()->{String result;try{System.loadLibrary("ego_native");result=nativeProbe();}catch(Throwable e){result="Ошибка: "+e;}final String output=result;runOnUiThread(()->{status.setText(output);engine.setEnabled(true);});}).start();});setContentView(l);
 }
}