package com.synergia.platform.challenge.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "challenge_tags")
@IdClass(ChallengeTag.Key.class)
public class ChallengeTag {

    @Id
    @Column(name = "challenge_id")
    private UUID challengeId;

    @Id
    @Column(length = 64)
    private String tag;

    protected ChallengeTag() {}

    public ChallengeTag(UUID challengeId, String tag) {
        this.challengeId = challengeId;
        this.tag = tag;
    }

    public UUID getChallengeId() { return challengeId; }
    public String getTag() { return tag; }

    public static class Key implements Serializable {
        private static final long serialVersionUID = 1L;
        private UUID challengeId;
        private String tag;

        public Key() {}
        public Key(UUID challengeId, String tag) {
            this.challengeId = challengeId;
            this.tag = tag;
        }

        @Override
        public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof Key key)) return false;
            return Objects.equals(challengeId, key.challengeId) && Objects.equals(tag, key.tag);
        }

        @Override
        public int hashCode() {
            return Objects.hash(challengeId, tag);
        }
    }
}
