package cn.enstudy.english201;

final class VoiceText {
    // LJSpeech 单读弱读词时可能只生成很短的轻音，补句末标点让模型按独立话语合成。
    static String standalone(String text) {
        if ("of".equalsIgnoreCase(text)) return "Of.";
        if ("the".equalsIgnoreCase(text)) return "The.";
        if ("is".equalsIgnoreCase(text)) return "is!";
        return text;
    }

    // 长句优先在标点后分段，控制单次合成和取消等待时间。
    static int end(String text, int start) {
        int limit = start + 240;
        if (text.length() <= limit) return text.length();
        int boundary = -1;
        for (int i = limit; i > start; i--) {
            if (!Character.isWhitespace(text.charAt(i))) continue;
            if (boundary < 0) boundary = i;
            if (i >= start + 80 && ",;:.!?".indexOf(text.charAt(i - 1)) >= 0) return i;
        }
        if (boundary >= 0) return boundary;
        return Character.isHighSurrogate(text.charAt(limit - 1)) ? limit - 1 : limit;
    }
}
