package vn.edu.library.modules.assistant.domain;

import java.util.List;

/** Phan hoi tu Tro ly AI (Google Gemini hoac che do du phong cuc bo). */
public record AssistantReply(
    String answer,
    List<RecommendedBook> recommendations,
    String provider,
    String model,
    boolean fallback,
    String notice,
    long latencyMs
) {}
