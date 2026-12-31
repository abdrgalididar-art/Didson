package org.didson.genesis;

import java.util.*;
import java.util.function.Function;

/** EGO 3.2 retrieval, scoped to one resident's supplied events. No access to
 * the assistant's account, chat history or encrypted EGO fact store. */
final class EgoRecall {
    static final class Result {
        final String text, mode;
        Result(String text, String mode) { this.text = text; this.mode = mode; }
    }
    private final Map<String,float[]> vectors = new HashMap<>();
    private String subject = "";
    void reset() { vectors.clear(); subject = ""; }

    static double similarity(float[] a, float[] b) {
        if (a == null || b == null || a.length != b.length) return -2;
        double dot = 0, aa = 0, bb = 0;
        for (int i=0; i<a.length; i++) {
            dot += (double)a[i]*b[i]; aa += (double)a[i]*a[i]; bb += (double)b[i]*b[i];
        }
        return aa > 0 && bb > 0 ? dot / Math.sqrt(aa*bb) : -2;
    }
    Result retrieve(String id, String query, List<String> facts, Function<String,float[]> embed) {
        if (!subject.equals(id)) { reset(); subject = id; }
        vectors.keySet().retainAll(facts);
        if (facts.isEmpty()) return new Result("", "empty");
        Map<String,Double> scores = new LinkedHashMap<>();
        try {
            float[] q = embed.apply(query);
            if (q != null) for (String fact : facts) {
                float[] v = vectors.get(fact);
                if (v == null) { v = embed.apply(fact); if (v != null) vectors.put(fact, v); }
                double score = similarity(q,v);
                if (Double.isFinite(score) && score > 0) scores.put(fact, score);
            }
        } catch (RuntimeException unavailable) { scores.clear(); }
        boolean semantic = !scores.isEmpty();
        if (!semantic) {
            String[] words = query.toLowerCase(Locale.ROOT).split("[^\\p{L}\\p{N}]+");
            for (String fact : facts) {
                String line = fact.toLowerCase(Locale.ROOT);
                int hits = 0;
                for (String word : words) if (word.length() >= 3 && line.contains(word)) hits++;
                scores.put(fact,(double)hits);
            }
        }
        List<String> ranked = new ArrayList<>(scores.keySet());
        ranked.sort((a,b) -> Double.compare(scores.get(b),scores.get(a)));
        StringBuilder out = new StringBuilder();
        int count=0;
        for (String event : ranked) {
            if (count >= 3) break;
            if (out.length() + event.length() + 1 > 520) continue;
            out.append(event).append('\n');count++;
        }
        return new Result(out.toString(),semantic ? "vector" : "words");
    }
    static String instruction(boolean code) {
        if (code) return "Write one short postfix ranking formula for the next game tool. " +
            "Single-letter variables V volume B strength S seal M mass T travel delay D demand R grip, all 0..1. " +
            "Use binary + - * only. Max 17 characters. Higher score wins. Increase real cargo per time. " +
            "Example VB+M-. Output ONLY the formula. Do not include a label or explanation.";
        return "Ты житель мира Genesis. Выбери цель и способ следующего опыта по памяти. " +
            "A еда с обвязкой, B еда с вкладышем, C еда на полозьях, D вода с обвязкой, E вода с вкладышем, F вода на полозьях. " +
            "Избегай неудачных повторов. Ответь одной латинской буквой от A до F без пояснений.";
    }
    static String reply(String raw, boolean code) {
        if (raw == null || raw.length()>500) return "";
        String s = raw.replace("<|im_end|>", "").replace("<end_of_turn>", "").trim().toUpperCase(Locale.ROOT);
        if (!code) return s.matches("[A-F]") ? s : "";
        if (s.isEmpty() || s.length()>17) return "";
        int depth=0;
        for (char c : s.toCharArray()) {
            if ("VBSMTDR".indexOf(c)>=0) depth++;
            else if ("+-*<>".indexOf(c)>=0 && depth>=2) depth--;
            else return "";
        }
        return depth==1 ? s : "";
    }
}
