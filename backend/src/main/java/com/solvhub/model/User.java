package com.solvhub.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

import com.solvhub.enums.Role;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer idUsers;

    @Column(nullable = false, unique = true, length = 50)
    private String username;

    @Column(nullable = false, unique = true, length = 255)
    private String email;

    @Column(nullable = true)
    private String passwordHash;

    @Column(nullable = false)
    private boolean checked = false;

    @Column(length = 255)
    private String verificationToken;

    @Column
    private Instant verificationTokenExpiry;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role = Role.USER;

    @Column(name = "badge")
    private String badge;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = Instant.now();
    }

    @Column(name = "email_notifications_enabled", nullable = false)
    private Boolean emailNotificationsEnabled = true;

    @Transient
    public boolean isGoogleAccount() {
        return this.passwordHash == null || this.passwordHash.trim().isEmpty();
    }
}