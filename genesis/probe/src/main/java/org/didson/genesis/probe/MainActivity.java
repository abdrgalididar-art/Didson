package org.didson.genesis.probe;
import android.app.Activity;
import android.os.Bundle;
import android.util.Log;
import org.didson.genesis.phone.BranchBuilder;
public final class MainActivity extends Activity {
 @Override public void onCreate(Bundle s){
  super.onCreate(s);
  new Thread(()->{
   try{
    String a=BranchBuilder.build(this,1,new int[]{2,4,25});
    String b=BranchBuilder.build(this,2,new int[]{1,5,24,3,27});
    if(a.equals(b))throw new AssertionError();
    try{BranchBuilder.build(this,3,new int[]{0,99});throw new AssertionError();}catch(IllegalArgumentException ok){}
    if(!b.equals(BranchBuilder.hash(BranchBuilder.last(this))))throw new AssertionError();
    Log.i("GenesisCheck","PHONE_REBUILD_OK "+b);
   }catch(Throwable t){Log.e("GenesisCheck","PHONE_FAILED",t);}
  }).start();
 }
}
