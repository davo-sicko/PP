CREATE INDEX idx_follows_following ON follows(following_id);
CREATE INDEX idx_chat_members_user ON chat_members(user_id,chat_id);
CREATE INDEX idx_comments_post ON post_comments(post_id,id);
CREATE INDEX idx_video_comments_video ON video_comments(video_id,id);
CREATE INDEX idx_playlists_user ON playlists(user_id);
CREATE INDEX idx_boards_user ON boards(user_id);
CREATE INDEX idx_refresh_user ON refresh_tokens(user_id);
ALTER TABLE tracks ADD CONSTRAINT tracks_duration_nonnegative CHECK (duration_seconds >= 0);
ALTER TABLE videos ADD CONSTRAINT videos_views_nonnegative CHECK (views_count >= 0);
