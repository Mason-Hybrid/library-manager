package vn.edu.library.modules.reader.domain;

import java.time.LocalDate;

public record Reader(long readerId, String readerCode, String fullName, String email,
                     ReaderGroup readerGroup, CardStatus cardStatus, LocalDate cardExpiry) {}
