package org.didson.genesis.phone;

import android.content.*;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.MessageDigest;

// The pointer changes only after both the new APK and its source have passed verification.
public final class BuildStore {
    static final String PREF="foundry800";
    static SharedPreferences prefs(Context c){return c.getSharedPreferences(PREF,Context.MODE_PRIVATE);}
    static File root(Context c){return new File(c.getFilesDir(),"forge800");}
    static File slot(Context c,int id){return new File(root(c),"g"+id);}
    public static int current(Context c){return prefs(c).getInt("active",0);}
    public static File output(Context c,boolean source){return new File(slot(c,current(c)),source?"source.zip":"world.apk");}
    static String record(File f)throws Exception{
        return new String(Files.readAllBytes(new File(f,"receipt.json").toPath()),StandardCharsets.UTF_8);
    }
    public static synchronized String receipt(Context context){
        try{return current(context)>0?record(slot(context,current(context))):"";}catch(Exception e){return "";}
    }
    static void discard(File slot)throws IOException{
        File[] stale=slot.listFiles();
        if(stale!=null)for(File f:stale){
            if(!f.isFile())throw new IOException("Unexpected build entry");
            Files.delete(f.toPath());
        }
        Files.deleteIfExists(slot.toPath());
    }
    public static synchronized String develop(Context c,String raw)throws Exception{
        WorldProject project=new WorldProject(raw);
        int previous=current(c),id=project.edition;
        if(id!=previous+1)throw new IOException("Edition changed");
        File base=root(c);
        if(!base.exists()&&!base.mkdirs())throw new IOException("Storage");
        if(base.getUsableSpace()<33554432L)throw new IOException("Capacity");
        File slot=slot(c,id);
        discard(slot);
        project.create(c);
        ProjectCheck.verify(c,project);
        PhoneCompiler.assemble(c,slot,id,project.accent,project.density,project.order,project.files);
        File apk=new File(slot,"world.apk"),src=new File(slot,"source.zip");
        String sha=BranchBuilder.hash(apk),srcSha=BranchBuilder.hash(src),dex=BranchBuilder.hash(new File(slot,"classes.dex"));
        if(previous>0&&dex.equals(new JSONObject(record(slot(c,previous))).getString("dex")))throw new IOException("DEX unchanged");
        JSONObject result=new JSONObject().put("plan",project.plan).put("dex",dex).put("sha",sha).put("source",srcSha)
             .put("size",apk.length()).put("sources",project.sources+2).put("sites",project.sites).put("conditions",project.conditions)
             .put("tuned",project.optimizer.files).put("edits",project.optimizer.edits).put("bytes",project.optimizer.bytes)
             .put("variants",project.optimizer.experiments).put("checked",true).put("saved",false).put("zip",false);
        File info=new File(slot,"receipt.json");
        Files.write(info.toPath(),result.toString().getBytes(StandardCharsets.UTF_8));
        if(!prefs(c).edit().putInt("active",id).commit())throw new IOException("Could not commit");
        try{
            if(Build.VERSION.SDK_INT>=29){
                result.put("saved",publish(c,apk,sha,false));result.put("zip",publish(c,src,srcSha,true));
                File newer=new File(slot,"receipt.tmp");
                Files.write(newer.toPath(),result.toString().getBytes(StandardCharsets.UTF_8));
                Files.move(newer.toPath(),info.toPath(),java.nio.file.StandardCopyOption.ATOMIC_MOVE,java.nio.file.StandardCopyOption.REPLACE_EXISTING);
            }
            if(id>2)discard(slot(c,id-2));
        }catch(Exception e){android.util.Log.w("GenesisBuild","Private build retained",e);}
        return result.toString();
    }
    private static String digest(ContentResolver cr,Uri u)throws Exception{
        MessageDigest hash=MessageDigest.getInstance("SHA-256");
        try(InputStream in=cr.openInputStream(u)){
            byte[] b=new byte[16384];int n;long total=0;
            while((n=in.read(b))!=-1){total+=n;if(total>16777216)return "";hash.update(b,0,n);}
        }
        StringBuilder s=new StringBuilder();for(byte b:hash.digest())s.append(String.format(java.util.Locale.ROOT,"%02x",b&255));return s.toString();
    }
    // Only the last unmodified entries created by this app can be refreshed. No storage permission.
    @android.annotation.TargetApi(29)
    static boolean publish(Context context,File file,String sha,boolean source){
        ContentResolver resolver=context.getContentResolver();SharedPreferences sp=prefs(context);
        String key=source?"src1100":"apk1100";Uri uri=null;
        try{
            String last=sp.getString(key,"");
            if(last.startsWith(MediaStore.Downloads.EXTERNAL_CONTENT_URI.toString()+"/")){
                try{
                    Uri own=Uri.parse(last);
                    if(digest(resolver,own).equals(sp.getString(key+"Hash","-")))uri=own;
                }catch(Exception ignored){}
            }
            ContentValues values=new ContentValues();
            values.put(MediaStore.Downloads.IS_PENDING,1);
            if(uri==null){
                values.put(MediaStore.Downloads.DISPLAY_NAME,source?"Genesis-1100-source.zip":"Genesis-1100-world.apk");
                values.put(MediaStore.Downloads.MIME_TYPE,source?"application/zip":"application/vnd.android.package-archive");
                values.put(MediaStore.Downloads.RELATIVE_PATH,"Download/Genesis");
                uri=resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI,values);
            }else if(resolver.update(uri,values,null,null)!=1)return false;
            if(uri==null)return false;
            try(OutputStream out=resolver.openOutputStream(uri,"wt")){
                if(out==null)throw new IOException("No output");
                Files.copy(file.toPath(),out);
            }
            if(!digest(resolver,uri).equals(sha))throw new IOException("Export verification");
            values.clear();values.put(MediaStore.Downloads.IS_PENDING,0);
            if(resolver.update(uri,values,null,null)!=1)return false;
            sp.edit().putString(key,uri.toString()).putString(key+"Hash",sha).apply();return true;
        }catch(Exception e){android.util.Log.w("GenesisBuild","Export unavailable",e);return false;}
    }
}
