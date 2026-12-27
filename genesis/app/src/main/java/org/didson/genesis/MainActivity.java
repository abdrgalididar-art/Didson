package org.didson.genesis;
import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.atomic.AtomicBoolean;
public class MainActivity extends Activity {
 static {System.loadLibrary("ego_native");}
 private native byte[] nativeGenerate(String path,byte[] prompt,int threads);
 private native void nativeStop();
 public void onNativeProgress(byte[] ignored){}
 private WebView web; private TextView status; private Button pick;
 private final ExecutorService worker=Executors.newSingleThreadExecutor();
 private final AtomicBoolean busy=new AtomicBoolean();
 private volatile boolean closed=false;
 private File model(){return new File(getFilesDir(),"model.gguf");}
 private void status(String s){runOnUiThread(()->{if(!closed)status.setText(s);});}
 @Override public void onCreate(Bundle state){super.onCreate(state);
 LinearLayout root=new LinearLayout(this);root.setOrientation(1);pick=new Button(this);pick.setText("Импорт GGUF");root.addView(pick);status=new TextView(this);status.setText(model().exists()?"GGUF сохранена":"Алгоритмический режим");root.addView(status); LinearLayout backup=new LinearLayout(this); Button exp=new Button(this),imp=new Button(this);exp.setText("Экспорт мира");imp.setText("Импорт мира");backup.addView(exp,new LinearLayout.LayoutParams(0,-2,1));backup.addView(imp,new LinearLayout.LayoutParams(0,-2,1));root.addView(backup);exp.setOnClickListener(v->{Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.setType("application/json");i.addCategory(Intent.CATEGORY_OPENABLE);i.putExtra(Intent.EXTRA_TITLE,"genesis-world.json");startActivityForResult(i,42);});imp.setOnClickListener(v->new android.app.AlertDialog.Builder(this).setMessage("Заменить текущий мир резервной копией?").setNegativeButton("Отмена",null).setPositiveButton("Выбрать",(d,w)->{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.setType("application/json");i.addCategory(Intent.CATEGORY_OPENABLE);startActivityForResult(i,43);}).show());
 pick.setOnClickListener(v->{if(busy.get())return;Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.setType("*/*");i.addCategory(Intent.CATEGORY_OPENABLE);startActivityForResult(i,41);});
 web=new WebView(this);web.getSettings().setJavaScriptEnabled(true);web.getSettings().setDomStorageEnabled(true);web.getSettings().setAllowContentAccess(false);web.getSettings().setAllowFileAccess(false);web.setWebViewClient(new WebViewClient(){@Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest q){return true;}});web.setWebChromeClient(new WebChromeClient());web.addJavascriptInterface(new Bridge(),"GenesisAI");root.addView(web,new LinearLayout.LayoutParams(-1,0,1));setContentView(root);web.loadUrl("file:///android_asset/index.html");}
 @Override protected void onActivityResult(int req,int res,Intent data){super.onActivityResult(req,res,data);if((req==42||req==43)&&res==RESULT_OK&&data!=null&&data.getData()!=null){backupFile(req,data.getData());return;}if(req!=41||res!=RESULT_OK||data==null||data.getData()==null||!busy.compareAndSet(false,true))return;worker.execute(()->{File tmp=new File(getFilesDir(),"model.tmp");try(InputStream in=getContentResolver().openInputStream(data.getData());FileOutputStream out=new FileOutputStream(tmp)){if(in==null)throw new IOException();byte[] h=new byte[4];new DataInputStream(in).readFully(h);if(!java.util.Arrays.equals(h,new byte[]{71,71,85,70}))throw new IOException("Не GGUF");out.write(h);byte[] b=new byte[262144];long total=4;int n;while((n=in.read(b))!=-1){if(closed|| (total+=n)>8L*1024*1024*1024)throw new IOException("Прервано или файл слишком большой");out.write(b,0,n);}out.getFD().sync();if(!tmp.renameTo(model()))throw new IOException("Не удалось сохранить");status("GGUF импортирована; загрузка при первом решении");}catch(Exception e){status("Ошибка импорта: "+e.getMessage());}finally{tmp.delete();busy.set(false);}});}
 private void backupFile(int req,android.net.Uri uri){
 if(req==42){web.evaluateJavascript("window.exportWorld()",value->{try{Object decoded=new org.json.JSONTokener(value).nextValue();if(!(decoded instanceof String))throw new IOException("Мир не готов");byte[] bytes=((String)decoded).getBytes(StandardCharsets.UTF_8);if(bytes.length>524288)throw new IOException("Слишком большой мир");try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){if(out==null)throw new IOException();out.write(bytes);}status("Мир экспортирован");}catch(Exception e){status("Ошибка экспорта");}});}
 else{try(InputStream in=getContentResolver().openInputStream(uri);ByteArrayOutputStream out=new ByteArrayOutputStream()){if(in==null)throw new IOException();byte[] b=new byte[8192];int n;while((n=in.read(b))!=-1){if(out.size()+n>524288)throw new IOException();out.write(b,0,n);}String raw=new String(out.toByteArray(),StandardCharsets.UTF_8);web.evaluateJavascript("window.importWorld("+org.json.JSONObject.quote(raw)+")",v->status("true".equals(v)?"Мир восстановлен":"Копия отклонена"));}catch(Exception e){status("Ошибка импорта мира");}}
 }
 public class Bridge {
 @JavascriptInterface public boolean ready(){return model().isFile()&&!closed;}
 @JavascriptInterface public boolean decide(String id,String snapshot){if(closed||!model().isFile()||snapshot==null||snapshot.length()>2400||!id.matches("[AB]:[0-9]{1,12}")||!busy.compareAndSet(false,true))return false;worker.execute(()->{String choice="",reason="";try{status("Нейросеть анализирует "+id);String prompt="<|im_start|>system\nReturn one line: ACTION|brief reason in Russian. ACTION must be FOOD, WATER, REST or EXPLORE. If urgent is not null choose that need. Otherwise choose an available action based on needs and experience. Reason maximum 12 words.<|im_end|>\n<|im_start|>user\n"+snapshot.replace("<|","[|")+"<|im_end|>\n<|im_start|>assistant\n";byte[] raw=nativeGenerate(model().getAbsolutePath(),prompt.getBytes(StandardCharsets.UTF_8),4);if(raw!=null){String t=new String(raw,StandardCharsets.UTF_8).trim();String[] parts=t.split(java.util.regex.Pattern.quote("|"),2);String action=parts[0].trim();if(action.matches("FOOD|WATER|REST|EXPLORE")){choice=action;if(parts.length==2){reason=parts[1].trim();if(reason.length()>160)reason=reason.substring(0,160);}}}status(choice.isEmpty()?"Решение отклонено; алгоритмический режим":"Стратегия "+id+": "+choice);}catch(Exception e){status("Ошибка модели");}finally{busy.set(false);String js="window.applyAI("+org.json.JSONObject.quote(id)+","+org.json.JSONObject.quote(choice)+","+org.json.JSONObject.quote(reason)+")";runOnUiThread(()->{if(!closed)web.evaluateJavascript(js,null);});}});return true;}
 }
 @Override protected void onPause(){super.onPause();web.onPause();web.pauseTimers();}
 @Override protected void onResume(){super.onResume();web.onResume();web.resumeTimers();}
 @Override protected void onDestroy(){closed=true;nativeStop();worker.shutdown();web.destroy();super.onDestroy();}
}
