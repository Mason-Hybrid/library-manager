package vn.edu.library;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;

/** Chạy trên PostgreSQL 16 thật (Testcontainers); mỗi ca bắt đầu từ dữ liệu mẫu sạch. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
public abstract class AbstractIT {
    static final PostgreSQLContainer<?> PG = new PostgreSQLContainer<>("postgres:16");
    static { PG.start(); }

    @DynamicPropertySource
    static void props(DynamicPropertyRegistry r) {
        r.add("spring.datasource.url", PG::getJdbcUrl);
        r.add("spring.datasource.username", PG::getUsername);
        r.add("spring.datasource.password", PG::getPassword);
        r.add("spring.datasource.hikari.maximum-pool-size", () -> "30");
    }

    @Autowired protected Flyway flyway;
    @Autowired protected JdbcTemplate jdbc;

    @BeforeEach
    void resetDatabase() {
        flyway.clean();
        flyway.migrate();
    }

    protected long readerId(String code) {
        return jdbc.queryForObject("SELECT reader_id FROM reader WHERE reader_code = ?", Long.class, code);
    }

    protected long copyId(String barcode) {
        return jdbc.queryForObject("SELECT copy_id FROM book_copy WHERE barcode = ?", Long.class, barcode);
    }

    protected String copyStatus(String barcode) {
        return jdbc.queryForObject("SELECT status FROM book_copy WHERE barcode = ?", String.class, barcode);
    }

    protected int count(String sql, Object... args) {
        return jdbc.queryForObject(sql, Integer.class, args);
    }
}
