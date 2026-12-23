package com.createverse.artwork;

import com.createverse.user.UserAccount;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "artwork")
public class Artwork {
    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private UserAccount owner;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(name = "canvas_width", nullable = false)
    private int canvasWidth;

    @Column(name = "canvas_height", nullable = false)
    private int canvasHeight;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private JsonNode document;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Version
    private long version;

    protected Artwork() {
    }

    public Artwork(UserAccount owner, String title, int canvasWidth, int canvasHeight, JsonNode document) {
        this.id = UUID.randomUUID();
        this.owner = owner;
        this.title = title;
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
        this.document = document.deepCopy();
        this.createdAt = Instant.now();
        this.updatedAt = this.createdAt;
    }

    public void update(String title, int canvasWidth, int canvasHeight, JsonNode document) {
        this.title = title;
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
        this.document = document.deepCopy();
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public String getTitle() { return title; }
    public int getCanvasWidth() { return canvasWidth; }
    public int getCanvasHeight() { return canvasHeight; }
    public JsonNode getDocument() { return document; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
