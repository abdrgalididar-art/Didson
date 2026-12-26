package org.didson.ego;
import android.app.Activity;
import android.os.Bundle;
import android.widget.*;
import android.graphics.Color;
public class MainActivity extends Activity {
 private native String nativeProbe();
 private native String nativeInspect(String path);
 private TextView modelStatus;
 private Button importModel;
 @Override protected void onActivityResult(int request,int result,android.content.Intent data){
 super.onActivityResult(request,result,data);
 if(request!=22||result!=RESULT_OK||data==null||data.getData()==null)return;
 importModel.setEnabled(false);modelStatus.setText("Копирование и проверка GGUF...");
 final android.net.Uri uri=data.getData();
 new Thread(()->{
 String output;
 java.io.File tmp=new java.io.File(getFilesDir(),"model.tmp"),dest=new java.io.File(getFilesDir(),"model.gguf");
 try{
 try(java.io.InputStream in=getContentResolver().openInputStream(uri);java.io.FileOutputStream out=new java.io.FileOutputStream(tmp)){
 if(in==null)throw new java.io.IOException("Файл недоступен");
 byte[] header=new byte[4];new java.io.DataInputStream(in).readFully(header);
 if(!java.util.Arrays.equals(header,new byte[]{71,71,85,70}))throw new java.io.IOException("Не GGUF");
 out.write(header);byte[] buf=new byte[1024*1024];int n;long total=4;
 while((n=in.read(buf))!=-1){if(n==0)continue;if(total+n>8L*1024*1024*1024)throw new java.io.IOException("Лимит 8 ГиБ");out.write(buf,0,n);total+=n;}
 }
 System.loadLibrary("ego_native");
 output=nativeInspect(tmp.getAbsolutePath());
 if(output==null||output.startsWith("Не удалось"))throw new java.io.IOException("Модель не загрузилась");
 if(!tmp.renameTo(dest))throw new java.io.IOException("Не удалось сохранить модель");
 output="Модель сохранена: "+output+"\nРазмер: "+dest.length()/1048576+" МиБ";
 }catch(Throwable e){output="Ошибка: "+e;}finally{tmp.delete();}
 final String msg=output;runOnUiThread(()->{modelStatus.setText(msg);importModel.setEnabled(true);});
 }).start();
 }

 @Override public void onCreate(Bundle b){super.onCreate(b);
 LinearLayout l=new LinearLayout(this);l.setOrientation(1);l.setPadding(32,64,32,32);l.setBackgroundColor(Color.rgb(15,23,30));
 TextView title=new TextView(this);title.setText("EGO 2.2 GGUF");title.setTextSize(28);title.setTextColor(Color.WHITE);l.addView(title);
 TextView status=new TextView(this);status.setText("Нативное приложение Android. Проверка локального движка llama.cpp.");status.setTextColor(Color.WHITE);status.setTextSize(18);l.addView(status);
 Button test=new Button(this);test.setText("Диагностика устройства");l.addView(test);test.setOnClickListener(v->{android.app.ActivityManager am=(android.app.ActivityManager)getSystemService(ACTIVITY_SERVICE);android.app.ActivityManager.MemoryInfo m=new android.app.ActivityManager.MemoryInfo();am.getMemoryInfo(m);status.setText("Android "+android.os.Build.VERSION.RELEASE+"\nRAM: "+m.totalMem/1048576+" МБ\nABI: "+String.join(", ",android.os.Build.SUPPORTED_ABIS)+"\nСвободное место: "+getFilesDir().getUsableSpace()/1048576+" МБ");});Button engine=new Button(this);engine.setText("Проверить llama.cpp");l.addView(engine);engine.setOnClickListener(v->{engine.setEnabled(false);new Thread(()->{String result;try{System.loadLibrary("ego_native");result=nativeProbe();}catch(Throwable e){result="Ошибка: "+e;}final String output=result;runOnUiThread(()->{status.setText(output);engine.setEnabled(true);});}).start();});modelStatus=new TextView(this);modelStatus.setTextColor(Color.WHITE);modelStatus.setText("Выберите локальный GGUF-файл");l.addView(modelStatus);
 importModel=new Button(this);importModel.setText("Импорт GGUF");l.addView(importModel);importModel.setOnClickListener(v->{android.content.Intent i=new android.content.Intent(android.content.Intent.ACTION_OPEN_DOCUMENT);i.setType("*/*");i.addCategory(android.content.Intent.CATEGORY_OPENABLE);startActivityForResult(i,22);});setContentView(l);
 }
}