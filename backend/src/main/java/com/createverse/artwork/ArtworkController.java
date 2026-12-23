package com.createverse.artwork;

import com.createverse.user.UserAccountRepository;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/artwork")
public class ArtworkController {
    private static final int MAX_DOCUMENT_BYTES = 1_000_000;

    private final ArtworkRepository artworks;
    private final UserAccountRepository users;
    private final com.fasterxml.jackson.databind.ObjectMapper objectMapper;

    public ArtworkController(ArtworkRepository artworks, UserAccountRepository users,
                             com.fasterxml.jackson.databind.ObjectMapper objectMapper) {
        this.artworks = artworks;
        this.users = users;
        this.objectMapper = objectMapper;
    }

    @GetMapping
    public List<ArtworkResponse> list(Authentication authentication) {
        return artworks.findAllByOwnerIdOrderByUpdatedAtDesc(userId(authentication)).stream()
                .map(ArtworkResponse::from)
                .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ArtworkResponse create(Authentication authentication, @Valid @RequestBody ArtworkRequest request) {
        validateDocument(request.document());
        var owner = users.findById(userId(authentication)).orElseThrow();
        return ArtworkResponse.from(artworks.save(new Artwork(owner, request.title().trim(),
                request.canvasWidth(), request.canvasHeight(), request.document())));
    }

    @GetMapping("/{id}")
    public ArtworkResponse get(Authentication authentication, @PathVariable UUID id) {
        return ArtworkResponse.from(findOwned(id, userId(authentication)));
    }

    @PutMapping("/{id}")
    @Transactional
    public ArtworkResponse update(Authentication authentication, @PathVariable UUID id,
                                  @Valid @RequestBody ArtworkRequest request) {
        validateDocument(request.document());
        var artwork = findOwned(id, userId(authentication));
        artwork.update(request.title().trim(), request.canvasWidth(), request.canvasHeight(),
                request.document());
        return ArtworkResponse.from(artworks.save(artwork));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void delete(Authentication authentication, @PathVariable UUID id) {
        artworks.delete(findOwned(id, userId(authentication)));
    }

    private Artwork findOwned(UUID id, UUID ownerId) {
        return artworks.findByIdAndOwnerId(id, ownerId)
                .orElseThrow(() -> new ArtworkNotFoundException());
    }

    private UUID userId(Authentication authentication) {
        return (UUID) authentication.getPrincipal();
    }

    private void validateDocument(JsonNode document) {
        try {
            if (!document.isObject()) {
                throw new IllegalArgumentException("Artwork document must be a JSON object");
            }
            if (objectMapper.writeValueAsBytes(document).length > MAX_DOCUMENT_BYTES) {
                throw new IllegalArgumentException("Artwork document exceeds the 1 MB limit");
            }
        } catch (com.fasterxml.jackson.core.JsonProcessingException exception) {
            throw new IllegalArgumentException("Artwork document is invalid");
        }
    }

    public record ArtworkRequest(
            @NotBlank @Size(max = 120) String title,
            @Min(1) @Max(4096) int canvasWidth,
            @Min(1) @Max(4096) int canvasHeight,
            @NotNull JsonNode document) {
    }

    public record ArtworkResponse(UUID id, String title, int canvasWidth, int canvasHeight,
                                  JsonNode document, java.time.Instant createdAt,
                                  java.time.Instant updatedAt) {
        static ArtworkResponse from(Artwork artwork) {
            return new ArtworkResponse(artwork.getId(), artwork.getTitle(), artwork.getCanvasWidth(),
                    artwork.getCanvasHeight(), artwork.getDocument(), artwork.getCreatedAt(),
                    artwork.getUpdatedAt());
        }
    }
}
