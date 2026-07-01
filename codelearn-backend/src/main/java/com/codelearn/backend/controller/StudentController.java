package com.codelearn.backend.controller;

import com.codelearn.backend.model.Note;
import com.codelearn.backend.model.User;
import com.codelearn.backend.repository.NoteRepository;
import com.codelearn.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/student")
@CrossOrigin(origins = "*")
public class StudentController {

    @Autowired
    private NoteRepository noteRepository;

    @Autowired
    private UserRepository userRepository;

    // NOTES REST API
    @GetMapping("/notes")
    public List<Note> getNotesByUsername(@RequestParam String username) {
        return noteRepository.findByUsername(username);
    }

    @PostMapping("/notes")
    public Note saveNote(@RequestBody Note note) {
        return noteRepository.save(note);
    }

    @DeleteMapping("/notes/{id}")
    public ResponseEntity<?> deleteNote(@PathVariable Long id) {
        noteRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }

    // STUDENT PROGRESS REST API
    @PostMapping("/progress")
    public ResponseEntity<?> updateProgress(@RequestBody Map<String, Object> progressData) {
        String username = (String) progressData.get("username");
        if (username == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Username is required"));
        }

        Optional<User> userOpt = userRepository.findByUsername(username);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            
            if (progressData.containsKey("xp")) {
                user.setXp((Integer) progressData.get("xp"));
            }
            if (progressData.containsKey("streak")) {
                user.setStreak((Integer) progressData.get("streak"));
            }
            if (progressData.containsKey("quizzesTaken")) {
                user.setQuizzesTaken((Integer) progressData.get("quizzesTaken"));
            }
            if (progressData.containsKey("lastActiveDay")) {
                user.setLastActiveDay((String) progressData.get("lastActiveDay"));
            }

            User updated = userRepository.save(user);
            return ResponseEntity.ok(updated);
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "User not found"));
    }
}
