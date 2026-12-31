package org.didson.genesis.phone;

import android.content.Context;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.zip.*;
import org.jf.smali.Smali;
import org.jf.smali.SmaliOptions;

// All source is created in app-private storage. No imported code or user paths.
public final class PhoneCompiler {
    private static final String CLS="Lorg/didson/genesis/orbit/MainActivity;";
    static String activity(int edition,int accent,int density,int order){
        if(edition<1||edition>900000||accent<0||accent>255||density<0||density>2||order<0||order>5)throw new IllegalArgumentException();
        String web="Landroid/webkit/WebView;",settings="Landroid/webkit/WebSettings;",act="Landroid/app/Activity;";
        StringBuilder s=new StringBuilder(".class public final "+CLS+"\n.super "+act+"\n.source \"MainActivity.smali\"\n\n"+
            ".field private page:"+web+"\n\n"+
            ".method public constructor <init>()V\n .locals 0\n invoke-direct {p0}, "+act+"-><init>()V\n return-void\n.end method\n\n"+
            ".method protected onCreate(Landroid/os/Bundle;)V\n .locals 5\n"+
            " invoke-super {p0,p1}, "+act+"->onCreate(Landroid/os/Bundle;)V\n"+
            " new-instance v0, "+web+"\n invoke-direct {v0,p0}, "+web+"-><init>(Landroid/content/Context;)V\n"+
            " iput-object v0,p0,"+CLS+"->page:"+web+"\n"+
            " invoke-virtual {v0}, "+web+"->getSettings()"+settings+"\n move-result-object v1\n"+
            " const/4 v2, 0x0\n const/4 v3, 0x1\n");
        for(String k:new String[]{"AllowContentAccess","AllowFileAccess","AllowFileAccessFromFileURLs","AllowUniversalAccessFromFileURLs"})
            s.append(" invoke-virtual {v1,v2}, "+settings+"->set"+k+"(Z)V\n");
        for(String k:new String[]{"BlockNetworkLoads","JavaScriptEnabled","DomStorageEnabled"})
            s.append(" invoke-virtual {v1,v3}, "+settings+"->set"+k+"(Z)V\n");
        if(density!=1)s.append(" const/16 v4, "+(density==0?98:104)+"\n invoke-virtual {v1,v4}, "+settings+"->setTextZoom(I)V\n");
        if(order%2==0)s.append(" invoke-virtual {v0,v2}, "+web+"->setVerticalScrollBarEnabled(Z)V\n");
        s.append(" const v4, "+(0xff102123+(accent<<8))+"\n invoke-virtual {v0,v4}, "+web+"->setBackgroundColor(I)V\n"+
            " new-instance v1, Landroid/webkit/WebViewClient;\n invoke-direct {v1}, Landroid/webkit/WebViewClient;-><init>()V\n"+
            " invoke-virtual {v0,v1}, "+web+"->setWebViewClient(Landroid/webkit/WebViewClient;)V\n"+
            " new-instance v1, Landroid/webkit/WebChromeClient;\n invoke-direct {v1}, Landroid/webkit/WebChromeClient;-><init>()V\n"+
            " invoke-virtual {v0,v1}, "+web+"->setWebChromeClient(Landroid/webkit/WebChromeClient;)V\n"+
            " invoke-virtual {p0,v0}, "+act+"->setContentView(Landroid/view/View;)V\n"+
            " const-string v1, \"file:///android_asset/index.html?edition="+edition+"&order="+order+"#branch\"\n"+
            " invoke-virtual {v0,v1}, "+web+"->loadUrl(Ljava/lang/String;)V\n return-void\n.end method\n\n");
        for(String method:new String[]{"onPause","onResume","onDestroy"}){
            s.append(".method protected "+method+"()V\n .locals 1\n");
            if(method.equals("onResume"))s.append(" invoke-super {p0}, "+act+"->onResume()V\n");
            s.append(" iget-object v0,p0,"+CLS+"->page:"+web+"\n invoke-virtual {v0}, "+web+"->"+(method.equals("onDestroy")?"destroy":method)+"()V\n");
            if(!method.equals("onResume"))s.append(" invoke-super {p0}, "+act+"->"+method+"()V\n");
            s.append(" return-void\n.end method\n\n");
        }
        return s.toString();
    }
    static void write(ZipOutputStream z,String name,byte[] b)throws Exception{
        if(!name.matches("[A-Za-z0-9._/-]+")||name.contains("..")||name.startsWith("/"))throw new IOException("Path");
        z.putNextEntry(new ZipEntry(name));z.write(b);z.closeEntry();
    }
    public static synchronized void assemble(Context context,File dir,int edition,int accent,int density,int order,Map<String,byte[]> assets)throws Exception{
        if(!dir.mkdir())throw new IOException("Build directory exists");
        File raw=new File(dir,"unsigned.zip"),signed=new File(dir,"world.apk"),src=new File(dir,"MainActivity.smali");
        String xml=ManifestWriter.source(edition,accent);
        Files.write(new File(dir,"AndroidManifest.xml").toPath(),xml.getBytes(StandardCharsets.UTF_8));
        byte[] binary=new ManifestWriter().compile(xml);
        Files.write(src.toPath(),activity(edition,accent,density,order).getBytes(StandardCharsets.UTF_8));
        File dex=new File(dir,"classes.dex");
        SmaliOptions options=new SmaliOptions();options.outputDexFile=dex.getAbsolutePath();options.apiLevel=26;options.jobs=1;
        if(!Smali.assemble(options,Collections.singletonList(src.getAbsolutePath()))||dex.length()<256)throw new IOException("DEX");
        byte[] classes=Files.readAllBytes(dex.toPath());
        try(ZipOutputStream out=new ZipOutputStream(new BufferedOutputStream(new FileOutputStream(raw)))){
            write(out,"AndroidManifest.xml",binary);write(out,"classes.dex",classes);
            for(Map.Entry<String,byte[]> e:assets.entrySet())write(out,"assets/"+e.getKey(),e.getValue());
        }
        try(ZipOutputStream out=new ZipOutputStream(new BufferedOutputStream(new FileOutputStream(new File(dir,"source.zip"))))){
            write(out,"AndroidManifest.xml",xml.getBytes(StandardCharsets.UTF_8));write(out,src.getName(),Files.readAllBytes(src.toPath()));
            for(Map.Entry<String,byte[]> e:assets.entrySet())write(out,"assets/"+e.getKey(),e.getValue());
        }
        BranchBuilder.sign(context,raw,signed);
        try(ZipFile check=new ZipFile(signed)){
            if(check.size()!=assets.size()+2)throw new IOException("Unexpected entries");
            verify(check,"classes.dex",classes);verify(check,"AndroidManifest.xml",binary);
            for(Map.Entry<String,byte[]> e:assets.entrySet())verify(check,"assets/"+e.getKey(),e.getValue());
        }
        Files.delete(raw.toPath());
    }
    static void verify(ZipFile z,String n,byte[] expected)throws IOException{
        try(InputStream in=z.getInputStream(z.getEntry(n))){
            byte[] buf=new byte[16384];int p=0,count;
            while((count=in.read(buf))!=-1)for(int i=0;i<count;i++)if(p>=expected.length||buf[i]!=expected[p++])throw new IOException("Mismatch "+n);
            if(p!=expected.length)throw new IOException("Size "+n);
        }
    }
}
