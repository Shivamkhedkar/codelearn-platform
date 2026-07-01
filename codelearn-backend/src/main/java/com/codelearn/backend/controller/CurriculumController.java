package com.codelearn.backend.controller;

import com.codelearn.backend.model.Cheatsheet;
import com.codelearn.backend.model.Lesson;
import com.codelearn.backend.repository.CheatsheetRepository;
import com.codelearn.backend.repository.LessonRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/curriculum")
@CrossOrigin(origins = "*")
public class CurriculumController {

    @Autowired
    private LessonRepository lessonRepository;

    @Autowired
    private CheatsheetRepository cheatsheetRepository;

    // LESSONS REST API
    @GetMapping("/lessons")
    public List<Lesson> getAllLessons() {
        return lessonRepository.findAll();
    }

    @PostMapping("/lessons")
    public Lesson saveLesson(@RequestBody Lesson lesson) {
        return lessonRepository.save(lesson);
    }

    @DeleteMapping("/lessons/{id}")
    public ResponseEntity<?> deleteLesson(@PathVariable Long id) {
        lessonRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }

    // CHEATSHEETS REST API
    @GetMapping("/cheatsheets")
    public List<Cheatsheet> getAllCheatsheets() {
        return cheatsheetRepository.findAll();
    }

    @PostMapping("/cheatsheets")
    public Cheatsheet saveCheatsheet(@RequestBody Cheatsheet cheatsheet) {
        return cheatsheetRepository.save(cheatsheet);
    }

    @DeleteMapping("/cheatsheets/{id}")
    public ResponseEntity<?> deleteCheatsheet(@PathVariable Long id) {
        cheatsheetRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }
}
