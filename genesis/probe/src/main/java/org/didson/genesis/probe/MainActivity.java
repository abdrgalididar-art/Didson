package org.didson.genesis.probe;
import android.app.Activity;
import android.os.Bundle;
import android.util.Log;
import java.util.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.didson.genesis.phone.*;
public class MainActivity extends Activity {
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  new Thread(()->{
   try{
    String digest="";
    for(int number=1;number<=2;number++){
     File dir=new File(getFilesDir(),"probe"+number);
     String html="<!doctype html><html><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><body><h1 id=\"r\"></h1><script>let v=localStorage.getItem('seen')||'START';document.getElementById('r').textContent='GENESIS "+number+" AFTER '+v;localStorage.setItem('seen','"+number+"');</script></body></html>";
     PhoneCompiler.assemble(this,dir,number,number+34,number,number,Collections.singletonMap("index.html",html.getBytes(StandardCharsets.UTF_8)));
     String d=BranchBuilder.hash(new File(dir,"classes.dex"));
     if(digest.equals(d))throw new AssertionError();digest=d;
     Log.i("GenesisCheck","PHONE_DEX "+number+" "+d);
    }
    Log.i("GenesisCheck","PHONE_REBUILD_OK");
   }catch(Throwable t){Log.e("GenesisCheck","PHONE_FAILED",t);}
  }).start();
 }
}
