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
    static void sign(Context context,File raw,File signed) throws Exception {
            KeyStore.PrivateKeyEntry entry=identity();
            X509Certificate cert=(X509Certificate)entry.getCertificate();
            ApkSigner.SignerConfig config=new ApkSigner.SignerConfig.Builder("EGO",entry.getPrivateKey(),Collections.singletonList(cert)).build();
            new ApkSigner.Builder(Collections.singletonList(config))
                .setInputApk(raw).setOutputApk(signed).setMinSdkVersion(26)
                .setV1SigningEnabled(false).setV2SigningEnabled(true).setV3SigningEnabled(false).setV4SigningEnabled(false)
                .build().sign();
            ApkVerifier.Result check=new ApkVerifier.Builder(signed).setMinCheckedPlatformVersion(26).build().verify();
            if(!check.isVerified()||!check.isVerifiedUsingV2Scheme()||!check.getSignerCertificates().contains(cert))throw new IOException("Signature check failed");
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
