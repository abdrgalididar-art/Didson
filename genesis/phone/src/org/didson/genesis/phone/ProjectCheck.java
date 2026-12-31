package org.didson.genesis.phone;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.webkit.*;
import java.util.*;
import java.util.concurrent.*;
import java.io.IOException;
import org.json.JSONObject;

// A disposable WebView has no Java bridge, network, file access or saved player data.
// Parse every new JS file, then run the actual generated simulation with a fixed seed.
final class ProjectCheck {
    private final Deque<String> tasks=new ArrayDeque<>();
    private final CountDownLatch complete=new CountDownLatch(1);
    private final Handler main=new Handler(Looper.getMainLooper());
    private WebView view;
    private volatile String failure="Check timed out";
    private boolean closed=false;
    private ProjectCheck(WorldProject project)throws Exception{
        StringBuilder group=new StringBuilder();
        for(Map.Entry<String,byte[]> item:project.files.entrySet()){
            String name=item.getKey();
            if(!name.endsWith(".js")&&!name.equals("index.html"))continue;
            String body=WorldProject.str(item.getValue());
            if(name.equals("index.html"))body=body.substring(body.indexOf("<script>")+8,body.lastIndexOf("</script>"));
            group.append("try{new Function(").append(JSONObject.quote(body)).append(")}catch(e){return ").append(JSONObject.quote(name)).append("+' '+e.message}\n");
            if(group.length()>128000){tasks.add("(function(){"+group+"return 1})()");group.setLength(0);}
        }
        if(group.length()>0)tasks.add("(function(){"+group+"return 1})()");
        for(String module:("world800 commons trails horizons artels ego-forecast ego-policy ego-kernel ego-sensor ego-route ego-synth "+
                           "ego-born ego-forge ego-city ego ego-dispatch ego-shipyard ego-genome ego-ferry united").split(" ")){
            byte[] b=project.files.get("ui/"+module+".js");
            if(b==null)throw new IOException("Missing game script");
            tasks.add(WorldProject.str(b)+"\n;1;");
        }
        tasks.add("(function(){try{const R=GenesisUnited,w=R.start700(81);for(let i=0;i<720;i++)R.step(w,true);"+
            "R.validateImport(w);return w.tick===720&&w.people.length>0&&World800.plan.edition==="+project.edition+
            "&&GenesisDispatch.revision==="+(2+project.edition)+"?1:0}catch(e){return String(e)}})()");
    }
    static void verify(Context c,WorldProject project)throws Exception{
        ProjectCheck p=new ProjectCheck(project);
        p.main.post(()->p.open(c.getApplicationContext()));
        try{
            if(!p.complete.await(50,TimeUnit.SECONDS)||p.failure!=null)throw new IOException("Generated code: "+p.failure);
        }finally{p.main.post(()->p.close("Stopped"));}
    }
    private void close(String reason){
        if(closed)return;
        closed=true;failure=reason;complete.countDown();
        if(view!=null){view.stopLoading();view.destroy();view=null;}
    }
    private void advance(){
        if(closed)return;
        if(tasks.isEmpty()){close(null);return;}
        try{
            view.evaluateJavascript(tasks.removeFirst(),answer->{
                if("1".equals(answer))main.post(this::advance);
                else close("Rejected "+tasks.size()+" / "+String.valueOf(answer));
            });
        }catch(RuntimeException e){close("Evaluation failed");}
    }
    private void open(Context c){
        try{
            view=new WebView(c);
            WebSettings settings=view.getSettings();
            settings.setBlockNetworkLoads(true);settings.setAllowFileAccess(false);
            settings.setAllowContentAccess(false);settings.setDomStorageEnabled(false);settings.setJavaScriptEnabled(true);
            view.setWebViewClient(new WebViewClient(){
                boolean done;
                @Override public void onPageFinished(WebView web,String url){if(!done){done=true;advance();}}
            });
            view.loadData("<!doctype html><html><body></body></html>","text/html","UTF-8");
        }catch(RuntimeException e){close("Test renderer unavailable");}
    }
}
