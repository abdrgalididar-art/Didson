package org.didson.genesis.phone;

import java.io.IOException;
import java.util.HashSet;
import java.util.Set;
import java.util.Arrays;
import org.json.JSONArray;

// Compile only well-typed, bounded instructions. No paths, method names, labels,
// raw strings, world data or JS supplied across the bridge enter the output.
final class Devices {
    final JSONArray program=new JSONArray();
    final int[][] rows;
    private static final String[] events={"event===0","event===1","event<2","event===2"};
    private static final String[] verbs={"forage","collectWater","rest","repair","teach","gather","treat"};
    Devices(JSONArray input)throws Exception{
        if(input.length()<1||input.length()>4)throw new IOException("Device count");
        rows=new int[input.length()][];
        Set<String> ids=new HashSet<>();
        boolean independent=false;
        for(int i=0;i<rows.length;i++){
            JSONArray v=input.getJSONArray(i);
            if(v.length()<6||v.length()>8)throw new IOException("Device program size");
            int[] t=new int[v.length()];
            Set<Integer> unique=new HashSet<>();
            int[] bound={3,5,3,4,6,6,6,6};
            for(int k=0;k<t.length;k++){
                t[k]=WorldProject.integer(v.get(k),bound[k]);
                if(k>=4&&!unique.add(t[k]))throw new IOException("Duplicate effect");
            }
            if(t[2]<1||t[3]<1||!ids.add(Arrays.toString(t)))throw new IOException("Device cycle");
            if(t[0]!=3)independent=true;
            rows[i]=t;
            program.put(new JSONArray(t));
        }
        if(!independent)throw new IOException("No trigger");
    }
    String source(){
        StringBuilder out=new StringBuilder("'use strict';\n"),names=new StringBuilder();
        for(int j=0;j<rows.length;j++){
            int[] r=rows[j];
            if(j>0){out.append("\n\n");names.append(',');}
            String name="device"+(j+1);names.append(name);
            out.append("function ").append(name).append("(event, cell, tools) {\n")
               .append("  if (!(").append(events[r[0]]).append(") || !cell.charge(").append(r[2]).append(")) return false;\n")
               .append("  if (!cell.material(").append(r[1]).append(")) return false;\n");
            for(int i=4;i<r.length;i++){
                int k=r[i];
                out.append("  if (tools.").append(verbs[k]).append("()) return cell.commit(")
                   .append(r[3]).append(", ").append(k).append(");\n");
            }
            out.append("  return false;\n}");
        }
        return out.append("\nglobalThis.Devices900=[").append(names).append("];\n").toString();
    }
}
