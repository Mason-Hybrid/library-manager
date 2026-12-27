package vn.edu.library.modules.assistant.service;

import java.util.List;
import vn.edu.library.modules.assistant.domain.AssistantReply;
import vn.edu.library.modules.assistant.domain.AssistantStatus;
import vn.edu.library.modules.assistant.domain.ChatTurn;
import vn.edu.library.modules.assistant.domain.TitleSuggestion;
import vn.edu.library.modules.auth.domain.Principal;

/** Giao dien dich vu cong khai cua thanh phan Tro ly AI (chi doc du lieu qua cac cong I...Service hien co). */
public interface ILibraryAssistantService {
    AssistantStatus status();

    AssistantReply ask(String question, List<ChatTurn> history, Principal user);

    TitleSuggestion suggestCatalogMetadata(String title, String authors, String publisher, Integer publishYear);
}
