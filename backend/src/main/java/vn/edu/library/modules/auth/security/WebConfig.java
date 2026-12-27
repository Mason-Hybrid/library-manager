package vn.edu.library.modules.auth.security;

import java.io.IOException;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

@Configuration
class WebConfig implements WebMvcConfigurer {
    private final AuthInterceptor interceptor;

    WebConfig(AuthInterceptor interceptor) { this.interceptor = interceptor; }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(interceptor).addPathPatterns("/api/**");
    }

    /**
     * Phuc vu SPA React khi dong goi chung backend (trien khai Render.com 1 container).
     * Khong anh huong /api/** hay /actuator/** de giu nguyen ma loi JSON 404/401/403.
     */
    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        ClassPathResource index = new ClassPathResource("static/index.html");
        if (!index.exists()) {
            return;
        }
        registry.addResourceHandler("/**")
            .addResourceLocations("classpath:/static/")
            .resourceChain(true)
            .addResolver(new PathResourceResolver() {
                @Override
                protected Resource getResource(String resourcePath, Resource location) throws IOException {
                    if (resourcePath.startsWith("api/") || resourcePath.startsWith("actuator/")
                        || "api".equals(resourcePath) || "actuator".equals(resourcePath)) {
                        return null;
                    }
                    Resource requested = location.createRelative(resourcePath);
                    if (requested.exists() && requested.isReadable()) {
                        return requested;
                    }
                    return index;
                }
            });
    }
}
