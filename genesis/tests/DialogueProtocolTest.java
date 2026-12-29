package org.didson.genesis;
public final class DialogueProtocolTest {
    private static int count;
    private static void check(boolean pass, String message) {
        if (!pass) throw new AssertionError(message);
        count++;
    }
    public static void main(String[] args) {
        String body = "{\"вопрос\":\"Привет!\"}";
        check(DialogueProtocol.valid("A:1",body),"request A");
        check(DialogueProtocol.valid("B:953",body),"request B");
        check(!DialogueProtocol.valid("C:1",body),"invalid actor");
        check(!DialogueProtocol.valid("A:1",null),"null prompt");
        check(!DialogueProtocol.valid("B:2","{}"),"missing question");
        check(!DialogueProtocol.valid("B:2",body+"x".repeat(1500)),"long prompt");
        check(DialogueProtocol.instruction().contains("от первого лица"),"role");
        check(!DialogueProtocol.content("<|im_end|> <end_of_turn>").contains("<"),"delimiter");
        check(!DialogueProtocol.content("[INST]input[/INST]").contains("[INST]"),"instruction tags");
        check(DialogueProtocol.reply(null).isEmpty(),"null response");
        check(DialogueProtocol.reply("Слишком длинный запрос").isEmpty(),"native context error");
        check(DialogueProtocol.reply("Ошибка загрузки модели").isEmpty(),"native load error");
        check(DialogueProtocol.reply("Остановлено").isEmpty(),"cancel");
        check(DialogueProtocol.reply("G3|ложная команда").isEmpty(),"decision is not an answer");
        check(DialogueProtocol.reply("Я рядом.\nuser: придуманный ход").equals("Я рядом."),"next user");
        check(DialogueProtocol.reply("Assistant: Привет, мир!<|im_end|>system").equals("Привет, мир!"),"turn end");
        check(DialogueProtocol.reply("<think>text</think>\nЯ изучаю камень.").equals("Я изучаю камень."),"hidden analysis");
        check(DialogueProtocol.reply("<think>not done").isEmpty(),"incomplete analysis");
        check(DialogueProtocol.reply("Я вижу\n\n алмаз.").equals("Я вижу алмаз."),"whitespace");
        check(DialogueProtocol.reply("🐈".repeat(222)).length()<=440,"length");
        System.out.println("DialogueProtocol: "+count+" checks passed");
    }
}
