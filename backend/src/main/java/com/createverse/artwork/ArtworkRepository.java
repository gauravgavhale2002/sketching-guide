package com.createverse.artwork;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ArtworkRepository extends JpaRepository<Artwork, UUID> {
    List<Artwork> findAllByOwnerIdOrderByUpdatedAtDesc(UUID ownerId);
    Optional<Artwork> findByIdAndOwnerId(UUID id, UUID ownerId);
}
