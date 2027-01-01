package org.didson.genesis.phone;

import android.content.Context;
import android.content.res.AssetManager;
import org.json.*;
import java.io.*;
import java.util.*;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;

final class WorldProject {
    static final String[] paths={"united.js","horizons.js","commons.js","artels.js","ego-city.js"};
    final int edition,accent,density,order;
    final int[][] rules=new int[5][];
    final int[] route;
    final int[][] school=new int[2][];
    final JSONObject plan;
    final Devices devices;
    final CodeLearner optimizer;
    int sources=0,sites=0,conditions=0;
    final List<String> names=new ArrayList<>();
    final Map<String,byte[]> files=new TreeMap<>();
    static int integer(Object x,int max){
        if(!(x instanceof Integer)||(int)x<0||(int)x>max)throw new IllegalArgumentException("Invalid expression token");
        return (int)x;
    }
    static int[] tape(JSONArray v)throws Exception{
        if(v.length()<1||v.length()>67)throw new IOException("Size");
        int[] a=new int[v.length()];for(int i=0;i<a.length;i++)a[i]=integer(v.get(i),28);
        BranchBuilder.source(1,a);return a;
    }
    WorldProject(String raw)throws Exception{
        if(raw==null||raw.length()>3000)throw new IOException("Project");
        JSONObject p=new JSONObject(raw);edition=integer(p.get("edition"),900000);
        if(edition==0)throw new IOException("Edition");
        JSONArray look=p.getJSONArray("look"),decisions=p.getJSONArray("rules");
        if(look.length()!=3||decisions.length()!=5)throw new IOException("Program count");
        accent=integer(look.get(0),255);density=integer(look.get(1),2);order=integer(look.get(2),5);
        optimizer=new CodeLearner(edition*10001L+accent*121+order*9+density);
        JSONArray out=new JSONArray();
        for(int j=0;j<5;j++){rules[j]=tape(decisions.getJSONArray(j));out.put(new JSONArray(rules[j]));}
        route=tape(p.getJSONArray("route"));
        JSONArray lessons=p.getJSONArray("school");
        if(lessons.length()!=2)throw new IOException("School rule count");
        JSONArray curriculum=new JSONArray();
        for(int j=0;j<2;j++){school[j]=tape(lessons.getJSONArray(j));curriculum.put(new JSONArray(school[j]));}
        devices=new Devices(p.getJSONArray("crafts"));
        plan=new JSONObject().put("edition",edition).put("rules",out).put("route",new JSONArray(route))
          .put("school",curriculum).put("crafts",devices.program).put("look",new JSONArray(new int[]{accent,density,order}));
    }
    static byte[] bytes(AssetManager a,String path)throws IOException{
        try(InputStream in=a.open(path);ByteArrayOutputStream data=new ByteArrayOutputStream()){
            byte[] b=new byte[32768];int n;
            while((n=in.read(b))!=-1){if(data.size()+n>4194304)throw new IOException("Asset size");data.write(b,0,n);}
            return data.toByteArray();
        }
    }
    static String str(byte[] b){return new String(b,StandardCharsets.UTF_8);}
    static String sha(byte[] b)throws Exception{
        byte[] v=MessageDigest.getInstance("SHA-256").digest(b);
        StringBuilder s=new StringBuilder();for(byte n:v)s.append(String.format(Locale.ROOT,"%02x",n&255));return s.toString();
    }
    String lessons()throws Exception{
        StringBuilder js=new StringBuilder("'use strict';\n");
        for(int j=0;j<2;j++){
            String part=BranchBuilder.source(edition,school[j]);
            js.append(part.substring(part.indexOf("function score"),part.indexOf("\nconst program"))
                .replace("function score",j==0?"function ordinary":"function shortage")).append("\n\n");
        }
        js.setLength(js.length()-1);
        return js.append("globalThis.SchoolRules1000=[ordinary,shortage];\n").toString();
    }
    String score(int domain){
        String js=BranchBuilder.source(edition,rules[domain]);
        String body=js.substring(js.indexOf("  const v0"),js.indexOf("\n}\nconst program"));
        return "function rank800(raw){\n  const [a,b,c,d,e,f]=raw.map(n=>Math.max(-50,Math.min(50,Number(n)||0)));\n"+
          "  const x=[a,b,c,d,e,f,Math.min(b,c),Math.min(c,e),Math.max(d,e),Math.min(b,d),c+f,b-e,d+f,e+f,b+c,Math.min(e,f)];\n"+
          body+"\n}";
    }
    // Choose source sites from real AST offsets. Track which decisions the new world actually reaches.
    String rewrite(String path,String source,JSONObject map,int index)throws Exception{
        JSONObject pos=map.getJSONObject(path);
        if(!pos.getString("sha").equals(sha(source.getBytes(StandardCharsets.UTF_8))))throw new IOException("Outdated source index "+path);
        if(path.equals("ui/ego-dispatch.js"))return BranchBuilder.source(2+edition,route);
        int key=accent*101+order*71+density*23+index*17+edition*13;
        JSONArray a=pos.getJSONArray("points"),b=pos.getJSONArray("branches");
        TreeMap<Integer,String> inserts=new TreeMap<>();
        // A per-module session profile, without resident data or I/O.
        for(int j=0;j<Math.min(a.length(),1+order%3);j++){
            int at=a.getJSONArray((key+j)%a.length()).getInt(0);
            inserts.put(at,"globalThis.World800?.hit("+index+");");sites++;
        }
        int left=-1,right=-1;
        if(b.length()>0){
            JSONArray branch=b.getJSONArray((key/3)%b.length());
            int begin=branch.getInt(0),end=branch.getInt(1);
            left=begin;right=end;
            // Return precisely the same test value on both paths, including short circuiting.
            inserts.put(begin,"(globalThis.World800?globalThis.World800.test("+index+",(");
            inserts.put(end,")):("+source.substring(begin,end)+"))");conditions++;
        }
        ArrayList<int[]> ops=new ArrayList<>();
        JSONArray edits=pos.getJSONArray("edits");
        for(int i=0;i<edits.length();i++){
            JSONArray row=edits.getJSONArray(i);
            if(row.getInt(0)<right&&row.getInt(1)>left)continue;
            int[] values=new int[row.length()];
            for(int j=0;j<values.length;j++)values[j]=row.getInt(j);
            ops.add(values);
        }
        String next=optimizer.rewrite(source,ops,inserts);
        if(path.equals("index.html")){
            next=next.replace("<title>EGO Genesis 1200.3</title>","<title>Genesis · Мир "+edition+"</title>\n<script src=\"ui/world800.js\"></script>\n<script src=\"ui/devices900.js\"></script>\n<script src=\"ui/school1000.js\"></script>")
                .replace("<small class=\"build\">1200.3</small>","<small class=\"build\">Мир №"+edition+"</small>");
        }else{
            if(a.length()==0)next+="\n;globalThis.World800?.hit("+index+");\n";
            for(int i=0;i<paths.length;i++)if(path.equals("ui/"+paths[i])){
                int begin=next.indexOf("/*<gene:"+i+">*/"),end=next.indexOf("/*</gene>*/");
                if(begin<0||end<=begin)throw new IOException("Missing rule");
                next=next.substring(0,begin)+score(i)+next.substring(end+"/*</gene>*/".length());
            }
        }
        return next;
    }
    void create(Context ctx)throws Exception{
        AssetManager a=ctx.getAssets();
        JSONObject map=new JSONObject(str(bytes(a,"compiler/sites.json")));
        List<String> assets=new ArrayList<>();assets.add("index.html");
        for(String name:Objects.requireNonNull(a.list("ui"))){
            if(!name.matches("[A-Za-z0-9._-]+"))throw new IOException("Asset path");
            assets.add("ui/"+name);
        }
        Collections.sort(assets);
        int hue=135+accent%162;
        for(String path:assets){
            byte[] raw=bytes(a,path);
            if(path.endsWith(".ogg")){files.put(path,raw);continue;}
            String prev=str(raw),s;
            if(path.endsWith(".css")){
                s=prev+(path.endsWith("united.css")?
                  "\n#union80 .uTabs button.on,#union80 .uBar button.on{background:hsl("+hue+" 48% 74%)!important;color:#092523!important}#union80 .uTabs button{order:"+((order+1)%3)+"}#union80 .uTabs button[data-pane=map]{order:-2}#union80 .uTabs button[data-pane="+new String[]{"people","craft","homes","history","people","craft"}[order]+"]{order:-1}":
                  "\n:root{--world-tone:hsl("+hue+" 56% 75%)}.brand .build{color:var(--world-tone)!important}button{touch-action:manipulation}");
            }else{
                s=rewrite(path,prev,map,names.size());names.add(path);
            }
            if(s.equals(prev))throw new IOException("Unchanged source "+path);
            files.put(path,s.getBytes(StandardCharsets.UTF_8));sources++;
        }
        if(names.size()!=map.length())throw new IOException("Incomplete program");
        String js="'use strict';\n(function(){\nconst modules="+new JSONArray(names)+",log=modules.map(()=>[0,0,0]);\n"+
            "const plan="+plan+";\n"+
            "globalThis.World800={plan,modules,log,hit(i){log[i][0]++},test(i,value){log[i][value?1:2]++;return value}};\n"+
            "document.documentElement.style.setProperty('--world-tone','hsl("+hue+" 56% 75%)');\n})();\n";
        files.put("ui/world800.js",js.getBytes(StandardCharsets.UTF_8));sources++;
        files.put("ui/school1000.js",lessons().getBytes(StandardCharsets.UTF_8));sources++;
        files.put("ui/devices900.js",devices.source().getBytes(StandardCharsets.UTF_8));sources++;
    }
}
