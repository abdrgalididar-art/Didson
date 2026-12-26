package org.didson.ego;
import android.app.Activity;
import android.os.Bundle;
import android.widget.*;
import android.graphics.Color;
public class MainActivity extends Activity {
 private native String nativeProbe();
 private native byte[] nativeGenerate(String path,byte[] prompt,int threads);
 private native void nativeStop();
 private Button send,stop;
 private TextView answer;
 private void onNativeProgress(byte[] data){String text=new String(data,java.nio.charset.StandardCharsets.UTF_8);runOnUiThread(()->answer.setText(text));}

 private native String nativeInspect(String path);
 private TextView modelStatus;
 private Button importModel;
 @Override protected void onActivityResult(int request,int result,android.content.Intent data){
 super.onActivityResult(request,result,data);
 if(request!=22||result!=RESULT_OK||data==null||data.getData()==null)return;
 importModel.setEnabled(false);send.setEnabled(false);modelStatus.setText("Копирование и проверка GGUF...");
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
 final String msg=output;runOnUiThread(()->{modelStatus.setText(msg);importModel.setEnabled(true);send.setEnabled(true);});
 }).start();
 }

 @Override public void onCreate(Bundle b){super.onCreate(b);
 LinearLayout l=new LinearLayout(this);l.setOrientation(1);l.setPadding(32,64,32,32);l.setBackgroundColor(Color.rgb(15,23,30));
 TextView title=new TextView(this);title.setText("EGO 2.3.1 Performance");title.setTextSize(28);title.setTextColor(Color.WHITE);l.addView(title);
 TextView status=new TextView(this);status.setText("Нативное приложение Android. Проверка локального движка llama.cpp.");status.setTextColor(Color.WHITE);status.setTextSize(18);l.addView(status);
 Button test=new Button(this);test.setText("Диагностика устройства");l.addView(test);test.setOnClickListener(v->{android.app.ActivityManager am=(android.app.ActivityManager)getSystemService(ACTIVITY_SERVICE);android.app.ActivityManager.MemoryInfo m=new android.app.ActivityManager.MemoryInfo();am.getMemoryInfo(m);status.setText("Android "+android.os.Build.VERSION.RELEASE+"\nRAM: "+m.totalMem/1048576+" МБ\nABI: "+String.join(", ",android.os.Build.SUPPORTED_ABIS)+"\nСвободное место: "+getFilesDir().getUsableSpace()/1048576+" МБ");});Button engine=new Button(this);engine.setText("Проверить llama.cpp");l.addView(engine);engine.setOnClickListener(v->{engine.setEnabled(false);new Thread(()->{String result;try{System.loadLibrary("ego_native");result=nativeProbe();}catch(Throwable e){result="Ошибка: "+e;}final String output=result;runOnUiThread(()->{status.setText(output);engine.setEnabled(true);});}).start();});modelStatus=new TextView(this);modelStatus.setTextColor(Color.WHITE);modelStatus.setText(new java.io.File(getFilesDir(),"model.gguf").exists()?"Модель сохранена":"Выберите локальный GGUF-файл");l.addView(modelStatus);
 importModel=new Button(this);importModel.setText("Импорт GGUF");l.addView(importModel);importModel.setOnClickListener(v->{android.content.Intent i=new android.content.Intent(android.content.Intent.ACTION_OPEN_DOCUMENT);i.setType("*/*");i.addCategory(android.content.Intent.CATEGORY_OPENABLE);startActivityForResult(i,22);});EditText question=new EditText(this);question.setTextColor(Color.WHITE);question.setHintTextColor(Color.LTGRAY);question.setHint("Сообщение EGO");l.addView(question);
 answer=new TextView(this);answer.setTextColor(Color.WHITE);answer.setTextIsSelectable(true);answer.setTextSize(18);l.addView(answer);
 Spinner threads=new Spinner(this);threads.setAdapter(new ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{"4 потока","6 потоков","8 потоков"}));l.addView(threads);
 send=new Button(this);send.setText("Отправить");l.addView(send);
 stop=new Button(this);stop.setText("Остановить");stop.setEnabled(false);l.addView(stop);
 stop.setOnClickListener(v->{try{nativeStop();}catch(Throwable ignored){}});
 send.setOnClickListener(v->{String q=question.getText().toString().trim();if(q.isEmpty())return;java.io.File model=new java.io.File(getFilesDir(),"model.gguf");if(!model.exists()){answer.setText("Сначала импортируйте GGUF");return;}send.setEnabled(false);importModel.setEnabled(false);engine.setEnabled(false);stop.setEnabled(true);answer.setText("EGO думает...");
 final int threadCount=4+2*threads.getSelectedItemPosition();
 String prompt="<|im_start|>system\nТы EGO, локальный AI. Отвечай по-русски, ясно и критически. Не утверждай наличие сознания.<|im_end|>\n<|im_start|>user\n"+q.replace("<|im_","[im_")+"<|im_end|>\n<|im_start|>assistant\n";
 new Thread(()->{String result;long start=System.currentTimeMillis();try{System.loadLibrary("ego_native");byte[] bytes=nativeGenerate(model.getAbsolutePath(),prompt.getBytes(java.nio.charset.StandardCharsets.UTF_8),threadCount);result=bytes==null?"Ошибка":new String(bytes,java.nio.charset.StandardCharsets.UTF_8);}catch(Throwable e){result="Ошибка: "+e;}final String output=result+"\n\nВремя: "+(System.currentTimeMillis()-start)/1000.0+" с";runOnUiThread(()->{answer.setText(output);send.setEnabled(true);importModel.setEnabled(true);engine.setEnabled(true);stop.setEnabled(false);});}).start();});
 ScrollView scroll=new ScrollView(this);scroll.addView(l);setContentView(scroll);
 }
}