package vn.edu.library.modules.assistant.domain;

import java.util.List;

/** Trang thai cau hinh Tro ly AI cho giao dien hien thi. */
public record AssistantStatus(
    boolean geminiConfigured,
    String provider,
    String model,
    List<String> samplePrompts
) {}
