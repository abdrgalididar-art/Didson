package org.didson.genesis.phone;

import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.zip.Deflater;

/** Per-build feedforward predictor. Compare the best two proposed rewrites with
 *  unoptimized source. Backpropagate the measured DEFLATE savings after each trial.
 *  Only AST spans belonging to the verified distribution are eligible. */
final class CodeLearner {
    private final double[][] a=new double[8][9];
    private final double[] b=new double[9];
    private final Random rng;
    int files,edits,bytes,experiments;
    CodeLearner(long seed){
        rng=new Random(seed);
        for(double[] w:a)for(int j=0;j<w.length;j++)w[j]=(rng.nextDouble()-.5)*.6;
        for(int j=0;j<b.length;j++)b[j]=(rng.nextDouble()-.5)*.6;
    }
    static double dot(double[] w,double[] x){
        double n=w[0];for(int i=0;i<x.length;i++)n+=w[i+1]*x[i];return n;
    }
    static void add(double[] w,double[] x,double f){
        w[0]+=f;for(int i=0;i<x.length;i++)w[i+1]+=f*x[i];
    }
    private double predict(double[] x,double target){
        double[] h=new double[a.length];
        for(int i=0;i<h.length;i++)h[i]=Math.tanh(dot(a[i],x));
        double out=dot(b,h);
        if(!Double.isNaN(target)){
            double step=.055*Math.tanh(target-out);
            for(int i=0;i<a.length;i++)add(a[i],x,step*b[i+1]*(1-h[i]*h[i]));
            add(b,h,step);
            experiments++;
        }
        return out;
    }
    static int cost(String text){
        Deflater d=new Deflater(Deflater.DEFAULT_COMPRESSION,true);
        try{
            d.setInput(text.getBytes(StandardCharsets.UTF_8));d.finish();
            int n=0;byte[] buf=new byte[8192];
            while(!d.finished())n+=d.deflate(buf);
            return n;
        }finally{d.end();}
    }
    static String part(String s,int[] r,int i){return s.substring(r[i],r[i+1]);}
    static String replace(String s,int[] r){
        switch(r[2]){
            case 0:return "return ("+part(s,r,3)+")?("+part(s,r,5)+"):("+part(s,r,7)+");";
            case 1:return ";("+part(s,r,3)+")&&("+part(s,r,5)+");";
            case 2:return "("+part(s,r,3)+")";
            case 3:
                String word=part(s,r,0);
                if(!word.equals("true")&&!word.equals("false"))throw new IllegalArgumentException();
                return word.equals("true")?"!0":"!1";
            case 4:return part(s,r,3);
            case 5:return "";
            default:throw new IllegalArgumentException();
        }
    }
    static int group(int[] r){return r[2]==5?8:r[2]==0?1:r[2]==1?2:4;}
    // Apply non-overlapping edits in source order and merge independent profiler insertions.
    static String apply(String src,List<int[]> ops,SortedMap<Integer,String> marks,int mask,int[] count){
        StringBuilder out=new StringBuilder(src.length()+512);
        int cursor=0;count[0]=0;
        Iterator<Map.Entry<Integer,String>> it=marks.entrySet().iterator();
        Map.Entry<Integer,String> mark=it.hasNext()?it.next():null;
        for(int[] r:ops){
            if((mask&group(r))==0||r[0]<cursor)continue;
            while(mark!=null&&mark.getKey()<=r[0]){
                int p=mark.getKey();out.append(src,cursor,p).append(mark.getValue());cursor=p;
                mark=it.hasNext()?it.next():null;
            }
            if(mark!=null&&mark.getKey()<r[1])continue;
            out.append(src,cursor,r[0]).append(replace(src,r));cursor=r[1];count[0]++;
        }
        while(mark!=null){
            int p=mark.getKey();out.append(src,cursor,p).append(mark.getValue());cursor=p;
            mark=it.hasNext()?it.next():null;
        }
        return out.append(src,cursor,src.length()).toString();
    }
    String rewrite(String src,List<int[]> ops,SortedMap<Integer,String> marks){
        int[] count={0};
        String original=apply(src,ops,marks,0,count);
        if(ops.isEmpty())return original;
        int[] counts=new int[3];int available=0;boolean comments=false;
        for(int[] r:ops){int k=group(r);if(k==8){comments=true;continue;}available|=k;counts[k>>1]++;}
        double[][] xs=new double[8][8];double[] estimates=new double[8];
        ArrayList<Integer> masks=new ArrayList<>();
        for(int mask=comments?0:1;mask<=7;mask++){
            if((mask&available)!=mask)continue;
            double[] x=xs[mask];
            x[0]=Math.log1p(src.length())/13;
            x[1]=Math.tanh(ops.size()/60.0);
            for(int j=0;j<3;j++){
                x[2+j]=(double)counts[j]/ops.size();
                x[5+j]=(mask>>j)&1;
            }
            estimates[mask]=predict(x,Double.NaN)+.015*rng.nextDouble();
            masks.add(mask);
        }
        masks.sort((i,j)->Double.compare(estimates[j],estimates[i]));
        int base=cost(original),best=base,total=0;String winner=original;
        int baseText=original.getBytes(StandardCharsets.UTF_8).length,bestText=baseText;
        int baseline=comments?cost(apply(src,ops,marks,8,count)):base;
        for(int j=0;j<Math.min(2,masks.size());j++){
            int mask=masks.get(j);
            String option=apply(src,ops,marks,comments?mask|8:mask,count);
            int size=cost(option);
            int text=option.getBytes(StandardCharsets.UTF_8).length;
            double gain=baseline-size+.10*(baseText-text);
            predict(xs[mask],Math.tanh(gain/Math.sqrt(1.0+count[0])));
            if(size<base&&text<=baseText&&(size+.10*text<best+.10*bestText)){
                best=size;bestText=text;winner=option;total=count[0];
            }
        }
        if(best<base){bytes+=base-best;edits+=total;files++;}
        return winner;
    }
}
