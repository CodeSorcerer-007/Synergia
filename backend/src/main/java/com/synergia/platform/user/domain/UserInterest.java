package com.synergia.platform.user.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "user_interests")
@IdClass(UserInterest.Key.class)
public class UserInterest {

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Id
    @Column(length = 80)
    private String interest;

    protected UserInterest() {}

    public UserInterest(UUID userId, String interest) {
        this.userId = userId;
        this.interest = interest;
    }

    public UUID getUserId() { return userId; }
    public String getInterest() { return interest; }

    public static class Key implements Serializable {
        private static final long serialVersionUID = 1L;
        private UUID userId;
        private String interest;

        public Key() {}
        public Key(UUID userId, String interest) {
            this.userId = userId;
            this.interest = interest;
        }

        @Override
        public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof Key key)) return false;
            return Objects.equals(userId, key.userId) && Objects.equals(interest, key.interest);
        }

        @Override
        public int hashCode() {
            return Objects.hash(userId, interest);
        }
    }
}
