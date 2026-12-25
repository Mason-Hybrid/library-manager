package vn.edu.library.modules.auth.security;

import jakarta.servlet.http.HttpServletRequest;
import vn.edu.library.modules.auth.domain.Principal;

public final class CurrentUser {
    static final String ATTR = "library.principal";
    private CurrentUser() {}

    public static Principal of(HttpServletRequest req) {
        return (Principal) req.getAttribute(ATTR);
    }
}
