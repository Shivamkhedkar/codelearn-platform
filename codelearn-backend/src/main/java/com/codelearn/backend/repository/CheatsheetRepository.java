package com.codelearn.backend.repository;

import com.codelearn.backend.model.Cheatsheet;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CheatsheetRepository extends JpaRepository<Cheatsheet, Long> {
    List<Cheatsheet> findByTopic(String topic);
}
