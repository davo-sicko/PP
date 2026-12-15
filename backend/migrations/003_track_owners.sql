ALTER TABLE tracks ADD COLUMN owner_id BIGINT REFERENCES users(id) ON DELETE CASCADE;

-- Backfill only tracks whose playlist association proves the account owner.
UPDATE tracks t
SET owner_id = p.user_id
FROM (
    SELECT pt.track_id, MIN(p.user_id) AS user_id
    FROM playlist_tracks pt
    JOIN playlists p ON p.id = pt.playlist_id
    GROUP BY pt.track_id
    HAVING COUNT(DISTINCT p.user_id) = 1
) p
WHERE p.track_id = t.id;

CREATE INDEX idx_tracks_owner_created ON tracks(owner_id, created_at DESC);
