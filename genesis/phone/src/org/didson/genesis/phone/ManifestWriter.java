package org.didson.genesis.phone;

import android.R;
import android.util.Xml;
import java.io.*;
import java.util.*;
import org.xmlpull.v1.XmlPullParser;

// Small XML compiler for the single-activity, permission-free generated application.
// Attribute IDs are taken from the Android SDK, never accepted from a world or model.
final class ManifestWriter {
    static final String NS="http://schemas.android.com/apk/res/android";
    static final String PKG="org.didson.genesis.orbit";
    static String source(int edition,int accent) {
        if(edition<1||edition>900000||accent<0||accent>255)throw new IllegalArgumentException();
        return "<manifest xmlns:android=\""+NS+"\" package=\""+PKG+"\" android:versionCode=\""+(80000+edition)+"\" android:versionName=\"800.0."+edition+"\">\n"+
            "  <uses-sdk android:minSdkVersion=\"26\" android:targetSdkVersion=\"34\"/>\n"+
            "  <application android:label=\"Genesis · Мир "+edition+"\" android:allowBackup=\"false\" android:usesCleartextTraffic=\"false\" android:icon=\"@"+(accent%2==0?R.drawable.ic_menu_compass:R.drawable.ic_menu_mapmode)+"\" android:theme=\"@"+R.style.Theme_Material_NoActionBar+"\">\n"+
            "    <activity android:name=\""+PKG+".MainActivity\" android:exported=\"true\">\n"+
            "      <intent-filter>\n        <action android:name=\"android.intent.action.MAIN\"/>\n"+
            "        <category android:name=\"android.intent.category.LAUNCHER\"/>\n      </intent-filter>\n"+
            "    </activity>\n  </application>\n</manifest>\n";
    }
    static final class Buf extends ByteArrayOutputStream {
        void u16(int v){write(v);write(v>>>8);}
        void u32(int v){u16(v);u16(v>>>16);}
        void header(int type,int length,int size){u16(type);u16(length);u32(size);}
        void node(int type,int size){header(type,16,size);u32(1);u32(-1);}
        void add(Buf b)throws IOException{b.writeTo(this);}
    }
    static final class Attr {
        int id,ns,name,value,type,data;
    }
    final TreeMap<Integer,String> ids=new TreeMap<>();
    final List<String> pool=new ArrayList<>();
    ManifestWriter(){
        ids.put(R.attr.label,"label");ids.put(R.attr.theme,"theme");ids.put(R.attr.name,"name");
        ids.put(R.attr.icon,"icon");ids.put(R.attr.exported,"exported");
        ids.put(R.attr.minSdkVersion,"minSdkVersion");ids.put(R.attr.targetSdkVersion,"targetSdkVersion");
        ids.put(R.attr.versionCode,"versionCode");ids.put(R.attr.versionName,"versionName");
        ids.put(R.attr.allowBackup,"allowBackup");ids.put(R.attr.usesCleartextTraffic,"usesCleartextTraffic");
        pool.addAll(ids.values());
    }
    int str(String s){if(s==null||s.isEmpty())return -1;int n=pool.indexOf(s);if(n<0){n=pool.size();pool.add(s);}return n;}
    byte[] compile(String xml)throws Exception{
        XmlPullParser p=Xml.newPullParser();p.setFeature(XmlPullParser.FEATURE_PROCESS_NAMESPACES,true);
        p.setInput(new StringReader(xml));
        Buf body=new Buf();body.node(0x100,24);body.u32(str("android"));body.u32(str(NS));
        int type;
        while((type=p.next())!=XmlPullParser.END_DOCUMENT){
            if(type==XmlPullParser.START_TAG){
                int n=p.getAttributeCount();body.node(0x102,36+20*n);body.u32(-1);body.u32(str(p.getName()));
                body.u16(20);body.u16(20);body.u16(n);body.u16(0);body.u32(0);
                List<Attr> attrs=new ArrayList<>();
                for(int i=0;i<n;i++){
                    String name=p.getAttributeName(i),v=p.getAttributeValue(i);
                    Attr a=new Attr();a.name=str(name);a.ns=str(p.getAttributeNamespace(i));a.value=str(v);a.id=a.name<ids.size()?a.name:100;
                    a.type=3;a.data=a.value;
                    if(v.startsWith("@")){a.type=1;a.data=Integer.parseInt(v.substring(1));a.value=-1;}
                    else if(v.equals("true")||v.equals("false")){a.type=18;a.data=v.equals("true")?-1:0;}
                    else if(v.matches("[0-9]+")){a.type=16;a.data=Integer.parseInt(v);}
                    attrs.add(a);
                }
                attrs.sort(Comparator.comparingInt(a->a.id));
                for(Attr a:attrs){body.u32(a.ns);body.u32(a.name);body.u32(a.value);body.u16(8);body.write(0);body.write(a.type);body.u32(a.data);}
            }else if(type==XmlPullParser.END_TAG){body.node(0x103,24);body.u32(-1);body.u32(str(p.getName()));}
        }
        body.node(0x101,24);body.u32(str("android"));body.u32(str(NS));
        Buf offsets=new Buf(),strings=new Buf(),chunks=new Buf();
        for(String s:pool){
            offsets.u32(strings.size());strings.u16(s.length());
            for(int i=0;i<s.length();i++)strings.u16(s.charAt(i));
            strings.u16(0);
        }
        while(strings.size()%4!=0)strings.write(0);
        chunks.header(1,28,28+offsets.size()+strings.size());chunks.u32(pool.size());chunks.u32(0);chunks.u32(0);
        chunks.u32(28+offsets.size());chunks.u32(0);chunks.add(offsets);chunks.add(strings);
        chunks.header(0x180,8,8+ids.size()*4);for(int id:ids.keySet())chunks.u32(id);
        chunks.add(body);Buf doc=new Buf();doc.header(3,8,8+chunks.size());doc.add(chunks);return doc.toByteArray();
    }
}
