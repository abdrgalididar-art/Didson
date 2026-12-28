package org.didson.genesis;

import java.util.Locale;

/** Bounded one-line protocol used by the local GGUF model. */
public final class DecisionProtocol {
    public enum Mode { ACTION, GOAL, REVIEW }
    public static final class Result {
        public final String choice;
        public final String reason;
        private Result(String choice, String reason) { this.choice = choice; this.reason = reason; }
    }
    private DecisionProtocol() {}

    public static boolean validRequest(String id, String snapshot) {
        return id != null && id.matches("[AB]:[0-9]{1,12}") && snapshot != null
            && !snapshot.isEmpty() && snapshot.length() <= 2400;
    }
    public static String prompt(Mode mode, String snapshot) {
        String instruction;
        switch (mode) {
            case GOAL:
                instruction = "Choose the next goal from the supplied candidates. Return exactly G1|reason (or G2, G3, G4, G5 only if listed). Use current needs, memory and experience. Do not invent a new goal. Brief reason in Russian, maximum 10 words.";
                break;
            case REVIEW:
                instruction = "Evaluate the verified outcome; never change the recorded fact. Return KEEP|reason only if outcome is completed, AVOID|reason only if abandoned, or ADJUST|reason for either. Brief reason in Russian, maximum 10 words. Use only the evidence provided.";
                break;
            default:
                instruction = "Return one line: FOOD|reason, WATER|reason, REST|reason or EXPLORE|reason. If urgent is not null choose that need. Otherwise choose an available action based on needs and experience. Brief reason in Russian, maximum 10 words.";
        }
        return "<|im_start|>system\n"+instruction+"<|im_end|>\n<|im_start|>user\n"
            +snapshot.replace("<|","[|")+"<|im_end|>\n<|im_start|>assistant\n";
    }

    public static Result parse(Mode mode, String raw) {
        if (raw == null) return new Result("", "");
        String line = raw.trim().split("[\\r\\n]", 2)[0].trim();
        String[] parts = line.split("\\|", 2);
        String choice = parts[0].trim().toUpperCase(Locale.ROOT);
        boolean valid;
        switch (mode) {
            case GOAL: valid = choice.matches("G[1-5]"); break;
            case REVIEW: valid = choice.matches("KEEP|ADJUST|AVOID"); break;
            default: valid = choice.matches("FOOD|WATER|REST|EXPLORE");
        }
        if (!valid) return new Result("", "");
        String reason = parts.length == 2 ? parts[1].trim() : "";
        if (reason.length() > 160) reason = reason.substring(0, 160);
        return new Result(choice, reason);
    }
}
