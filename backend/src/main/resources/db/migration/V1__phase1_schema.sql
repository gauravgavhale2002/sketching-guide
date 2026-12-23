CREATE TABLE user_account (
    id UUID PRIMARY KEY,
    email VARCHAR(320) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'USER',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_profile (
    user_id UUID PRIMARY KEY REFERENCES user_account(id) ON DELETE CASCADE,
    display_name VARCHAR(80) NOT NULL,
    country_code VARCHAR(2) NOT NULL,
    locale VARCHAR(16) NOT NULL DEFAULT 'en',
    independent_account_confirmed BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE artwork (
    id UUID PRIMARY KEY,
    owner_id UUID NOT NULL REFERENCES user_account(id) ON DELETE CASCADE,
    title VARCHAR(120) NOT NULL,
    canvas_width INTEGER NOT NULL CHECK (canvas_width BETWEEN 1 AND 4096),
    canvas_height INTEGER NOT NULL CHECK (canvas_height BETWEEN 1 AND 4096),
    document JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    version BIGINT NOT NULL DEFAULT 0
);

CREATE INDEX idx_artwork_owner_updated ON artwork(owner_id, updated_at DESC);
