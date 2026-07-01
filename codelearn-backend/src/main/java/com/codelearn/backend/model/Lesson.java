package com.codelearn.backend.model;

import jakarta.persistence.*;

@Entity
@Table(name = "lessons")
public class Lesson {
    @Id
    private Long id;

    @Column(nullable = false)
    private String track;

    @Column(nullable = false)
    private String title;

    private String description;

    @Lob
    @Column(columnDefinition = "TEXT")
    private String content;

    private String tryPrompt;
    private String tryAnswer;

    // Constructors
    public Lesson() {}

    public Lesson(Long id, String track, String title, String description, String content, String tryPrompt, String tryAnswer) {
        this.id = id;
        this.track = track;
        this.title = title;
        this.description = description;
        this.content = content;
        this.tryPrompt = tryPrompt;
        this.tryAnswer = tryAnswer;
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getTrack() { return track; }
    public void setTrack(String track) { this.track = track; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public String getTryPrompt() { return tryPrompt; }
    public void setTryPrompt(String tryPrompt) { this.tryPrompt = tryPrompt; }

    public String getTryAnswer() { return tryAnswer; }
    public void setTryAnswer(String tryAnswer) { this.tryAnswer = tryAnswer; }
}
