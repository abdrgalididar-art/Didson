package org.didson.genesis;
import java.util.*;
public class EgoRecallTest {
    static void ok(boolean b) { if(!b)throw new AssertionError(); }
    public static void main(String[] args) {
        EgoRecall e=new EgoRecall();
        List<String> facts=Arrays.asList("еда","вода","лес","дерево");
        int[] calls={0};
        java.util.function.Function<String,float[]> embed = x -> {
            calls[0]++;return x.equals("искать")||x.equals("вода")?new float[]{1,0}:new float[]{0,1};
        };
        EgoRecall.Result r=e.retrieve("A","искать",facts,embed);
        ok(r.text.equals("вода\n")&&r.mode.equals("vector")&&calls[0]==5);
        e.retrieve("A","искать",facts,embed);ok(calls[0]==6);
        e.retrieve("B","искать",facts,embed);ok(calls[0]==11);
        ok(e.retrieve("A","где еда",facts,x->null).text.startsWith("еда"));
        ok(e.retrieve("A","",Collections.emptyList(),embed).mode.equals("empty"));
        ok(EgoRecall.reply("d<|im_end|>",false).equals("D"));
        ok(EgoRecall.reply("VSM+-",true).equals("VSM+-"));
        for(String s:new String[]{"B text","VV","V++","<script>","Valert","__proto__","VM+X", "A\nB"}) {
            ok(EgoRecall.reply(s,true).isEmpty()&&EgoRecall.reply(s,false).isEmpty());
        }
        System.out.println("EGO_MEMORY_OK vectors, lexical fallback, isolation, bounded grammar");
    }
}
