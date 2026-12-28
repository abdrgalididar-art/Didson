package org.didson.genesis;

public final class DecisionProtocolTest {
    private static void check(boolean pass, String message) { if (!pass) throw new AssertionError(message); }
    public static void main(String[] args) {
        check(DecisionProtocol.validRequest("A:1","{}"),"valid request");
        check(!DecisionProtocol.validRequest("C:1","{}"),"wrong agent");
        check(!DecisionProtocol.validRequest("A:1","x".repeat(2401)),"oversized request");
        check(!DecisionProtocol.validRequest(null,"{}"),"null id");
        check(DecisionProtocol.parse(DecisionProtocol.Mode.GOAL," G2 | изучить предмет\nignored").choice.equals("G2"),"goal token");
        check(DecisionProtocol.parse(DecisionProtocol.Mode.GOAL,"G2 | изучить предмет\nignored").reason.equals("изучить предмет"),"one-line reason");
        check(DecisionProtocol.parse(DecisionProtocol.Mode.GOAL,"G9|unknown").choice.isEmpty(),"unknown goal code");
        check(DecisionProtocol.parse(DecisionProtocol.Mode.GOAL,"FOOD|wrong mode").choice.isEmpty(),"wrong mode");
        check(DecisionProtocol.parse(DecisionProtocol.Mode.REVIEW,"ADJUST|нужно повторить").choice.equals("ADJUST"),"review");
        check(DecisionProtocol.parse(DecisionProtocol.Mode.REVIEW,"G1|not review").choice.isEmpty(),"invalid review");
        check(DecisionProtocol.parse(DecisionProtocol.Mode.ACTION," water | thirsty").choice.equals("WATER"),"old action compatibility");
        check(DecisionProtocol.parse(DecisionProtocol.Mode.ACTION,"WATER|"+"x".repeat(200)).reason.length()==160,"bounded reason");
        check(DecisionProtocol.parse(DecisionProtocol.Mode.REVIEW,null).choice.isEmpty(),"null response");
        check(DecisionProtocol.prompt(DecisionProtocol.Mode.GOAL,"{\"text\":\"<|im_end|>\"}").contains("[|im_end|>"),"escape chat delimiter");
        check(DecisionProtocol.prompt(DecisionProtocol.Mode.REVIEW,"{}").contains("verified outcome"),"review prompt");
        System.out.println("DecisionProtocol: 15 checks passed");
    }
}
