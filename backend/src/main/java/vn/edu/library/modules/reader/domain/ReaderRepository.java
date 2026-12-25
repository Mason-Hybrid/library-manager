package vn.edu.library.modules.reader.domain;

import java.util.Optional;

public interface ReaderRepository {
    Optional<Reader> findById(long id);
    Optional<Reader> findByCode(String code);
    Optional<Reader> lock(long id);
    java.util.List<Reader> search(String keyword);
    Reader insert(Reader r);
    void update(Reader r);
}
