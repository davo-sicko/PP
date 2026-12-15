CREATE INDEX IF NOT EXISTS idx_follows_following ON follows(following_id);
CREATE INDEX IF NOT EXISTS idx_chat_members_user ON chat_members(user_id,chat_id);
CREATE INDEX IF NOT EXISTS idx_comments_post ON post_comments(post_id,id);
CREATE INDEX IF NOT EXISTS idx_video_comments_video ON video_comments(video_id,id);
CREATE INDEX IF NOT EXISTS idx_playlists_user ON playlists(user_id);
CREATE INDEX IF NOT EXISTS idx_boards_user ON boards(user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_user ON refresh_tokens(user_id);
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tracks_duration_nonnegative') THEN
        ALTER TABLE tracks ADD CONSTRAINT tracks_duration_nonnegative CHECK (duration_seconds >= 0);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'videos_views_nonnegative') THEN
        ALTER TABLE videos ADD CONSTRAINT videos_views_nonnegative CHECK (views_count >= 0);
    END IF;
END $$;
