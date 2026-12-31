package org.didson.genesis.phone;

import android.content.Context;
import android.content.res.AssetManager;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;

import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.*;
import java.security.cert.X509Certificate;
import java.util.*;
import java.util.zip.*;

// Build only our fixed, offline Genesis shell. Inputs are bounded expression tokens.
// No filenames, Java, JavaScript, manifests, certificates or archives from callers.
public final class BranchBuilder {
    private static final String KEY = "genesis.simulation.fork.1";
    private static final String TARGET = "ui/ego-dispatch.js";
    private static final String SCRIPT = "assets/" + TARGET;
    public static File last(Context context) { return new File(context.getFilesDir(),"branch.apk"); }

    public static String source(int revision, int[] tape) {
        if (revision<1 || revision>999999 || tape.length>67 || tape.length==0) throw new IllegalArgumentException();
        ArrayList<String> stack=new ArrayList<>();
        StringBuilder text=new StringBuilder();
        text.append("(function(g){\n'use strict';\nfunction score(x){\n");
        StringJoiner tokens=new StringJoiner(",");
        for(int i=0;i<tape.length;i++){
            int op=tape[i];tokens.add(Integer.toString(op));
            String expr;
            if(op>=0&&op<16)expr="x["+op+"]";
            else if(op>=16&&op<=23)expr=Integer.toString(op-16);
            else if(op>=24&&op<=28){
                int required=(op==28?3:2);
                if(stack.size()<required)throw new IllegalArgumentException();
                String c=op==28?stack.remove(stack.size()-1):"";
                String b=stack.remove(stack.size()-1),a=stack.remove(stack.size()-1);
                if(op==24)expr=a+" + "+b;
                else if(op==25)expr=a+" - "+b;
                else if(op==26)expr="Math.min("+a+", "+b+")";
                else if(op==27)expr="Math.max("+a+", "+b+")";
                else expr=a+" > 0 ? "+b+" : "+c;
            }else throw new IllegalArgumentException();
            stack.add("v"+i);
            text.append("  const v").append(i).append(" = ").append(expr).append(";\n");
        }
        if(stack.size()!=1)throw new IllegalArgumentException();
        return text.append("  return ").append(stack.get(0)).append(";\n}\n")
            .append("const program={revision:").append(revision).append(",tape:[").append(tokens)
            .append("],score};\ng.GenesisDispatch=program;\nif(typeof module!=='undefined')module.exports=program;\n})(globalThis);\n").toString();
    }

    private static KeyStore.PrivateKeyEntry identity() throws Exception {
        KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);
        if(!ks.containsAlias(KEY)){
            KeyPairGenerator gen=KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_RSA,"AndroidKeyStore");
            gen.initialize(new KeyGenParameterSpec.Builder(KEY,KeyProperties.PURPOSE_SIGN | KeyProperties.PURPOSE_VERIFY)
                .setKeySize(2048)
                .setSignaturePaddings(KeyProperties.SIGNATURE_PADDING_RSA_PKCS1,KeyProperties.SIGNATURE_PADDING_RSA_PSS)
                .setDigests(KeyProperties.DIGEST_SHA256,KeyProperties.DIGEST_SHA512).build());
            gen.generateKeyPair();
        }
        return (KeyStore.PrivateKeyEntry)ks.getEntry(KEY,null);
    }
    private static byte[] read(InputStream in) throws IOException{
        ByteArrayOutputStream bytes=new ByteArrayOutputStream();
        byte[] buffer=new byte[16384];int n;
        while((n=in.read(buffer))!=-1){
            if(bytes.size()+n>8388608)throw new IOException("Large resource");
            bytes.write(buffer,0,n);
        }
        return bytes.toByteArray();
    }
    private static byte[] asset(AssetManager assets,String name) throws IOException{
        try(InputStream f=assets.open(name)){return read(f);}
    }
    private static void append(ZipOutputStream out,String name,byte[] data,long pos) throws IOException{
        ZipEntry e=new ZipEntry(name);
        if(name.equals("resources.arsc")){
            // Android requires an uncompressed, aligned resource table.
            CRC32 crc=new CRC32();crc.update(data);
            e.setMethod(ZipEntry.STORED);e.setSize(data.length);e.setCompressedSize(data.length);e.setCrc(crc.getValue());
            int pad=(int)((4-((pos+30+name.length())%4))%4);
            if(pad!=0){byte[] block=new byte[pad+4];block[0]=(byte)0xfe;block[1]=(byte)0xca;block[2]=(byte)pad;e.setExtra(block);}
        }
        out.putNextEntry(e);out.write(data);out.closeEntry();
    }
    private static void pack(File raw,AssetManager assets,byte[] script) throws IOException{
        try(FileOutputStream file=new FileOutputStream(raw);
            ZipOutputStream out=new ZipOutputStream(file);
            ZipInputStream shell=new ZipInputStream(assets.open("shell.bin"))){
            ZipEntry entry;boolean manifest=false,classes=false;
            while((entry=shell.getNextEntry())!=null){
                String name=entry.getName();
                if(entry.isDirectory()||name.startsWith("META-INF/"))continue;
                if(name.equals("AndroidManifest.xml"))manifest=true;
                else if(name.equals("classes.dex"))classes=true;
                else if(!name.equals("resources.arsc")&&!name.startsWith("res/"))continue;
                append(out,name,read(shell),file.getChannel().position());
            }
            if(!manifest||!classes)throw new IOException("Missing lab shell");
            append(out,"assets/index.html",asset(assets,"index.html"),0);
            boolean replaced=false;
            for(String name:assets.list("ui")){
                if(!name.matches("[A-Za-z0-9._-]+"))throw new IOException("Unexpected resource");
                String id="ui/"+name;
                if(id.equals(TARGET))replaced=true;
                append(out,"assets/"+id,id.equals(TARGET)?script:asset(assets,id),0);
            }
            if(!replaced)throw new IOException("Missing source");
        }
    }
    public static synchronized String build(Context context,int revision,int[] tape) throws Exception{
        byte[] code=source(revision,tape).getBytes(StandardCharsets.UTF_8);
        File raw=File.createTempFile("working",".zip",context.getFilesDir());
        File signed=File.createTempFile("checked",".apk",context.getFilesDir());
        try{
            pack(raw,context.getAssets(),code);
            KeyStore.PrivateKeyEntry entry=identity();
            X509Certificate cert=(X509Certificate)entry.getCertificate();
            ApkSigner.SignerConfig config=new ApkSigner.SignerConfig.Builder("EGO",entry.getPrivateKey(),Collections.singletonList(cert)).build();
            new ApkSigner.Builder(Collections.singletonList(config))
                .setInputApk(raw).setOutputApk(signed).setMinSdkVersion(26)
                .setV1SigningEnabled(false).setV2SigningEnabled(true).setV3SigningEnabled(false).setV4SigningEnabled(false)
                .build().sign();
            ApkVerifier.Result check=new ApkVerifier.Builder(signed).setMinCheckedPlatformVersion(26).build().verify();
            if(!check.isVerified()||!check.isVerifiedUsingV2Scheme()||!check.getSignerCertificates().contains(cert))throw new IOException("Signature check failed");
            try(ZipFile zip=new ZipFile(signed);InputStream data=zip.getInputStream(zip.getEntry(SCRIPT))){
                if(!Arrays.equals(read(data),code))throw new IOException("Wrong script");
            }
            String hash=hash(signed);
            Files.move(signed.toPath(),last(context).toPath(),StandardCopyOption.ATOMIC_MOVE,StandardCopyOption.REPLACE_EXISTING);
            return hash;
        }finally{raw.delete();signed.delete();}
    }
    public static String hash(File f) throws Exception{
        MessageDigest digest=MessageDigest.getInstance("SHA-256");
        try(InputStream input=new FileInputStream(f)){
            byte[] data=new byte[16384];int n;
            while((n=input.read(data))!=-1)digest.update(data,0,n);
        }
        StringBuilder out=new StringBuilder();
        for(byte b:digest.digest())out.append(String.format(Locale.ROOT,"%02x",b&255));
        return out.toString();
    }
}
