package vn.edu.library.modules.assistant.controller;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.edu.library.modules.assistant.domain.AssistantReply;
import vn.edu.library.modules.assistant.domain.AssistantStatus;
import vn.edu.library.modules.assistant.domain.ChatTurn;
import vn.edu.library.modules.assistant.domain.TitleSuggestion;
import vn.edu.library.modules.assistant.service.ILibraryAssistantService;
import vn.edu.library.modules.auth.domain.Role;
import vn.edu.library.modules.auth.security.CurrentUser;
import vn.edu.library.modules.auth.security.RequireRole;

@RestController
@RequestMapping("/api/assistant")
class AssistantController {
    record ChatReq(String question, List<ChatTurn> history) {}
    record SuggestTitleReq(String title, String authors, String publisher, Integer publishYear) {}

    private final ILibraryAssistantService assistant;

    AssistantController(ILibraryAssistantService assistant) {
        this.assistant = assistant;
    }

    @GetMapping("/status")
    AssistantStatus status() {
        return assistant.status();
    }

    @PostMapping("/chat")
    AssistantReply chat(@RequestBody ChatReq body, HttpServletRequest req) {
        String question = body == null ? "" : body.question();
        List<ChatTurn> history = body == null ? List.of() : body.history();
        return assistant.ask(question, history, CurrentUser.of(req));
    }

    @PostMapping("/suggest-title")
    @RequireRole({Role.LIBRARIAN, Role.MANAGER, Role.ADMIN})
    TitleSuggestion suggestTitle(@RequestBody SuggestTitleReq body) {
        if (body == null) {
            return assistant.suggestCatalogMetadata("", null, null, null);
        }
        return assistant.suggestCatalogMetadata(body.title(), body.authors(), body.publisher(), body.publishYear());
    }
}
