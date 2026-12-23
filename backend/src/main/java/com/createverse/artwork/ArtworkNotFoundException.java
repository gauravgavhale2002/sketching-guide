package com.createverse.artwork;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.NOT_FOUND)
public class ArtworkNotFoundException extends RuntimeException {
    public ArtworkNotFoundException() {
        super("Artwork was not found");
    }
}
