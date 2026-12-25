package vn.edu.library.shared.common;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

public final class Codes {
    private Codes() {}

    public static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy");
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    public static String reservation(long id) { return String.format("PD%04d", id); }
    public static String loan(long id) { return String.format("PM%04d", id); }
    public static String dateTime(OffsetDateTime t) { return t.atZoneSameInstant(ZONE).format(DATE_TIME); }
    public static String date(OffsetDateTime t) { return t.atZoneSameInstant(ZONE).format(DATE); }
}
