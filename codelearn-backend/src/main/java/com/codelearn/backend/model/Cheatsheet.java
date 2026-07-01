package com.codelearn.backend.model;

import jakarta.persistence.*;

@Entity
@Table(name = "cheatsheets")
public class Cheatsheet {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String topic;

    @Column(nullable = false)
    private String title;

    @Lob
    @Column(nullable = false, columnDefinition = "TEXT")
    private String code;

    // Constructors
    public Cheatsheet() {}

    public Cheatsheet(String topic, String title, String code) {
        this.topic = topic;
        this.title = title;
        this.code = code;
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getTopic() { return topic; }
    public void setTopic(String topic) { this.topic = topic; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
}
