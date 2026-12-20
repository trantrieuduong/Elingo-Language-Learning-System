# Thiết kế CSDL MySQL — Elingo

Quy ước chung: khóa chính `BIGINT UNSIGNED AUTO_INCREMENT`, timestamp `created_at`/`updated_at` (`DATETIME DEFAULT CURRENT_TIMESTAMP` / `ON UPDATE CURRENT_TIMESTAMP`), charset `utf8mb4`, engine `InnoDB` để dùng được FK + transaction.

---

## 1. Users

```sql
CREATE TABLE users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  username VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255),
  full_name VARCHAR(150) NOT NULL,
  google_provider_id VARCHAR(255) NULL UNIQUE,
  avatar_url VARCHAR(500),
  role ENUM('USER','ADMIN') NOT NULL DEFAULT 'USER',
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  ban_reason VARCHAR(500),
  password_changed_at DATETIME,
  username_changed_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE refresh_tokens (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  token_id VARCHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  revoked BOOLEAN NOT NULL DEFAULT FALSE,
  revoked_at DATETIME,
  revoked_reason VARCHAR(100),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_refresh_token_id (token_id),
  INDEX idx_refresh_token_user_revoked (user_id, revoked),
  INDEX idx_refresh_token_expires_at (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
-- Token hết hạn (expires_at < now) được xoá định kỳ mỗi ngày lúc 03:00 bởi RefreshTokenCleanupScheduler
```

---

## 2. Vocabulary (Deck / Topic / Card)

```sql
CREATE TABLE tags (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  label VARCHAR(150) NOT NULL UNIQUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE cefr_levels (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  label VARCHAR(100) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE decks (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  is_premium BOOLEAN NOT NULL DEFAULT FALSE,
  cover_image_url VARCHAR(500),
  status ENUM('DRAFT','PUBLISHED','ARCHIVED') NOT NULL DEFAULT 'DRAFT',
  owner_type ENUM('SYSTEM','USER') NOT NULL DEFAULT 'SYSTEM',
  owner_id BIGINT UNSIGNED NULL,        -- NULL nếu owner_type = SYSTEM
  topic_count INT UNSIGNED NOT NULL DEFAULT 0,
  card_count INT UNSIGNED NOT NULL DEFAULT 0,
  published_at DATETIME NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_deck_owner (owner_type, owner_id),
  INDEX idx_deck_status_published (status, published_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
-- User deck xoá cứng, card của deck đó thành mồ côi, state không bị ảnh hưởng. Card mồ côi không có state nào bị job định kỳ xoá, kèm sự kiện xoá file image_url

-- Bảng junction thay cho mảng tagIds[] / cefrLevelIds[] nhúng trong deck
CREATE TABLE deck_tags (
  deck_id BIGINT UNSIGNED NOT NULL,
  tag_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (deck_id, tag_id),
  FOREIGN KEY (deck_id) REFERENCES decks(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE deck_cefr_levels (
  deck_id BIGINT UNSIGNED NOT NULL,
  cefr_level_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (deck_id, cefr_level_id),
  FOREIGN KEY (deck_id) REFERENCES decks(id) ON DELETE CASCADE,
  FOREIGN KEY (cefr_level_id) REFERENCES cefr_levels(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE topics (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  deck_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  `order` INT UNSIGNED NOT NULL DEFAULT 0,
  card_count INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (deck_id) REFERENCES decks(id) ON DELETE CASCADE,
  UNIQUE KEY uk_topic_slug_per_deck (deck_id, slug),
  INDEX idx_topic_deck_order (deck_id, `order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE cards (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  deck_id BIGINT UNSIGNED NULL, 
  topic_id BIGINT UNSIGNED NULL, -- NULL = card mồ côi (deck/topic gốc đã bị xoá)
  `order` INT UNSIGNED NOT NULL DEFAULT 0,
  term VARCHAR(255) NOT NULL,
  pos VARCHAR(50),                       -- part of speech
  translation VARCHAR(500),
  explanation_vi TEXT,
  explanation_en TEXT,
  examples_vi TEXT,
  examples_en TEXT,
  image_url VARCHAR(500),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (deck_id) REFERENCES decks(id) ON DELETE SET NULL,
  FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE SET NULL,
  INDEX idx_card_topic_order (topic_id, `order`),
  INDEX idx_card_deck (deck_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tách mảng nhúng phonetics[] thành bảng con
CREATE TABLE card_phonetics (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  card_id BIGINT UNSIGNED NOT NULL,
  text VARCHAR(255) NOT NULL,
  audio_url VARCHAR(500),
  locale VARCHAR(10) NOT NULL DEFAULT 'en-US',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE user_card_states (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  card_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  srs_ease_factor DECIMAL(4,2) NOT NULL DEFAULT 2.50,
  srs_interval INT UNSIGNED NOT NULL DEFAULT 0,
  srs_last_grade TINYINT UNSIGNED NULL,   -- 0..3 (Again/Hard/Good/Easy)
  srs_next_review_at DATETIME NULL,
  flags_starred BOOLEAN NOT NULL DEFAULT FALSE,
  flags_hidden BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE, -- chủ đích xoá cứng card là xoá state.
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uk_user_card (user_id, card_id),
  INDEX idx_due_review (user_id, flags_hidden, srs_next_review_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

---

## 3. Learning — Lesson (video, dictation, shadowing)

```sql
CREATE TABLE lessons (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  is_premium BOOLEAN NOT NULL DEFAULT FALSE,
  status ENUM('DRAFT','PUBLISHED','ARCHIVED') NOT NULL DEFAULT 'DRAFT',
  published_at DATETIME NULL,
  duration_ms INT UNSIGNED,
  source_url VARCHAR(500) NOT NULL,      -- link YouTube
  thumbnail_url VARCHAR(500),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE lesson_tags (
  lesson_id BIGINT UNSIGNED NOT NULL,
  tag_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (lesson_id, tag_id),
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE lesson_cefr_levels (
  lesson_id BIGINT UNSIGNED NOT NULL,
  cefr_level_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (lesson_id, cefr_level_id),
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
  FOREIGN KEY (cefr_level_id) REFERENCES cefr_levels(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE lesson_segments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  lesson_id BIGINT UNSIGNED NOT NULL,
  start_ms INT UNSIGNED NOT NULL,
  end_ms INT UNSIGNED NOT NULL,
  transcript_original TEXT NOT NULL,
  transcript_normalized TEXT NOT NULL,   -- dùng để so khớp dictation, đã bỏ dấu câu/chuẩn hoá
  translation TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
  INDEX idx_segment_lesson (lesson_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE user_lesson_progress (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  lesson_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  dictation_status ENUM('NOT_STARTED','IN_PROGRESS','COMPLETED') NOT NULL DEFAULT 'NOT_STARTED',
  dictation_progress_pct DECIMAL(5,2) NOT NULL DEFAULT 0,
  dictation_last_start_ms INT UNSIGNED,
  shadowing_status ENUM('NOT_STARTED','IN_PROGRESS','COMPLETED') NOT NULL DEFAULT 'NOT_STARTED',
  shadowing_progress_pct DECIMAL(5,2) NOT NULL DEFAULT 0,
  shadowing_last_start_ms INT UNSIGNED,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uk_user_lesson (user_id, lesson_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE user_segment_progress (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  lesson_id BIGINT UNSIGNED NOT NULL,
  segment_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  dictation_attempt_count INT UNSIGNED NOT NULL DEFAULT 0,
  dictation_best_score DECIMAL(5,2) NOT NULL DEFAULT 0,
  dictation_hint_used_count INT UNSIGNED NOT NULL DEFAULT 0,
  shadowing_attempt_count INT UNSIGNED NOT NULL DEFAULT 0,
  shadowing_best_score DECIMAL(5,2) NOT NULL DEFAULT 0,
  shadowing_latest_audio_url VARCHAR(500),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
  FOREIGN KEY (segment_id) REFERENCES lesson_segments(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uk_user_segment (user_id, segment_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE segment_word_accuracy (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_segment_progress_id BIGINT UNSIGNED NOT NULL,
  word VARCHAR(100) NOT NULL,
  accuracy DECIMAL(5,2) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_segment_progress_id) REFERENCES user_segment_progress(id) ON DELETE CASCADE,
  INDEX idx_word (user_segment_progress_id, word)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

---

## 4. Battle

```sql
CREATE TABLE battle_matches (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  mode ENUM('MULTIPLE_CHOICE','TYPING') NOT NULL,
  match_type ENUM('RANDOM','ROOM') NOT NULL,
  room_code VARCHAR(20) NULL UNIQUE,
  status ENUM('WAITING','IN_PROGRESS','FINISHED','CANCELLED') NOT NULL DEFAULT 'WAITING',
  winner_id BIGINT UNSIGNED NULL,
  total_rounds TINYINT UNSIGNED NOT NULL DEFAULT 10,
  started_at DATETIME NULL,
  finished_at DATETIME NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (winner_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tách players[] nhúng thành bảng con
CREATE TABLE battle_participants (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  match_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  score INT UNSIGNED NOT NULL DEFAULT 0,
  correct_count INT UNSIGNED NOT NULL DEFAULT 0,
  is_winner BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (match_id) REFERENCES battle_matches(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uk_match_user (match_id, user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tách questions[] nhúng thành bảng con
CREATE TABLE battle_questions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  match_id BIGINT UNSIGNED NOT NULL,
  card_id BIGINT UNSIGNED NULL,          -- câu hỏi sinh từ card nào (để thống kê độ khó theo từ vựng)
  round_no TINYINT UNSIGNED NOT NULL,
  term VARCHAR(255) NOT NULL,
  correct_answer VARCHAR(255) NOT NULL,
  time_limit_ms INT UNSIGNED NOT NULL DEFAULT 15000,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (match_id) REFERENCES battle_matches(id) ON DELETE CASCADE,
  FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE SET NULL,
  UNIQUE KEY uk_match_round (match_id, round_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Mới: tách options[] của câu hỏi trắc nghiệm thành bảng riêng thay vì JSON string[]
CREATE TABLE battle_question_options (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  question_id BIGINT UNSIGNED NOT NULL,
  option_text VARCHAR(255) NOT NULL,
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (question_id) REFERENCES battle_questions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Mới: bảng hoàn toàn chưa có ở thiết kế cũ — lưu lịch sử trả lời từng câu của từng người chơi
CREATE TABLE battle_answers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  question_id BIGINT UNSIGNED NOT NULL,
  participant_id BIGINT UNSIGNED NOT NULL,
  selected_option_id BIGINT UNSIGNED NULL,   -- dùng khi mode = MULTIPLE_CHOICE
  typed_answer VARCHAR(255) NULL,            -- dùng khi mode = TYPING
  is_correct BOOLEAN NOT NULL,
  response_time_ms INT UNSIGNED NOT NULL,
  answered_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (question_id) REFERENCES battle_questions(id) ON DELETE CASCADE,
  FOREIGN KEY (participant_id) REFERENCES battle_participants(id) ON DELETE CASCADE,
  FOREIGN KEY (selected_option_id) REFERENCES battle_question_options(id) ON DELETE SET NULL,
  UNIQUE KEY uk_question_participant (question_id, participant_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

---

## 5. Gamification

```sql
-- Bảng cấu hình mốc XP cho từng cấp — admin chỉnh được, không hardcode trong code
CREATE TABLE levels (
  level_no TINYINT UNSIGNED PRIMARY KEY,
  required_xp INT UNSIGNED NOT NULL,
  title VARCHAR(100),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE user_xp (
  user_id BIGINT UNSIGNED PRIMARY KEY,
  total_xp INT UNSIGNED NOT NULL DEFAULT 0,
  level_no TINYINT UNSIGNED NOT NULL DEFAULT 1,
  last_xp_at DATETIME NULL,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (level_no) REFERENCES levels(level_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE xp_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  source ENUM('FLASHCARD_REVIEW','SEGMENT_DICTATION','SEGMENT_SHADOWING',
              'BATTLE_WIN','BATTLE_LOSE','DAILY_CHECKIN','ADMIN_ADJUST') NOT NULL,
  ref_id BIGINT UNSIGNED,
  amount INT NOT NULL,       -- cho phép âm nếu admin trừ XP
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_xp_user_time (user_id, created_at),
  INDEX idx_xp_created_source_user (created_at, source, user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tách streak ra riêng khỏi user_gamification
CREATE TABLE learning_streaks (
  user_id BIGINT UNSIGNED PRIMARY KEY,
  current_streak INT UNSIGNED NOT NULL DEFAULT 0,
  longest_streak INT UNSIGNED NOT NULL DEFAULT 0,
  last_active_date DATE NULL,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Mới: điểm danh hằng ngày (chưa có ở thiết kế cũ)
CREATE TABLE daily_checkins (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  checkin_date DATE NOT NULL,
  streak_day_no INT UNSIGNED NOT NULL,
  xp_rewarded INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uk_user_checkin_date (user_id, checkin_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Mới: hệ thống huy hiệu/thành tựu (chưa có ở thiết kế cũ)
CREATE TABLE badges (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  description VARCHAR(500),
  icon_url VARCHAR(500),
  condition_type ENUM('STREAK_DAYS','TOTAL_XP','BATTLE_WINS','SEGMENT_COMPLETED', 'WORDS_LEARNED') NOT NULL,
  condition_value INT UNSIGNED NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE user_badges (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  badge_id BIGINT UNSIGNED NOT NULL,
  earned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (badge_id) REFERENCES badges(id) ON DELETE CASCADE,
  UNIQUE KEY uk_user_badge (user_id, badge_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Mới: cache bảng xếp hạng theo chu kỳ, tránh tính lại từ xp_events mỗi lần xem
CREATE TABLE leaderboard_snapshots (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  period_type ENUM('WEEKLY','MONTHLY') NOT NULL,
  period_key VARCHAR(20) NOT NULL,      -- ví dụ '2026-W35' hoặc '2026-08'
  user_id BIGINT UNSIGNED NOT NULL,
  `rank` INT UNSIGNED NOT NULL,
  total_xp INT UNSIGNED NOT NULL,
  generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uk_period_user (period_type, period_key, user_id),
  INDEX idx_period_rank (period_type, period_key, `rank`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

**Tóm tắt tối ưu gamification:**
- Tách `learning_streaks` khỏi bảng XP/level — 2 khái niệm độc lập, dễ audit riêng.
- Thêm `levels` (bảng cấu hình) thay vì hardcode ngưỡng XP trong code → admin điều chỉnh độ khó lên cấp mà không cần deploy lại.
- Thêm `daily_checkins`, `badges`, `user_badges`, `leaderboard_snapshots` — đúng theo các tính năng XP/streak/check-in đã thống nhất ở phần kiến trúc backend, nhưng ERD cũ hoàn toàn chưa có.
- `leaderboard_snapshots` là **cache**, không phải nguồn sự thật — sinh định kỳ bằng scheduled job (`@Scheduled` trong `gamification/`) từ `xp_events`, giúp tránh aggregate nặng mỗi lần người dùng mở bảng xếp hạng.

---

## 6. Community / Social (mới)

```sql
CREATE TABLE post_groups (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  group_name VARCHAR(255) NOT NULL,
  description VARCHAR(500),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE posts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  group_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  status ENUM('PENDING','NEEDS_REVIEW','PUBLISHED','REJECTED','DELETED') NOT NULL DEFAULT 'PENDING',
  like_count INT UNSIGNED NOT NULL DEFAULT 0,
  comment_count INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (group_id) REFERENCES post_groups(id) ON DELETE RESTRICT,
  INDEX idx_post_status_time (status, created_at),
  INDEX idx_post_group_status_time (group_id, status, created_at),
  INDEX idx_post_user_status_time (user_id, status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
-- Bài viết áp dụng xóa mềm (soft delete) bằng cách cập nhật status = 'DELETED'. Khi xóa mềm bài viết, tệp đính kèm trên R2 không bị xóa để bảo toàn lịch sử phục vụ kiểm toán.

CREATE TABLE post_moderation_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  post_id BIGINT UNSIGNED NOT NULL,
  actor_type ENUM('AI','ADMIN') NOT NULL,
  actor_id BIGINT UNSIGNED NULL,              -- id admin nếu actor_type = ADMIN, NULL nếu AI
  action ENUM('AUTO_APPROVE','AUTO_REJECT','FLAG_FOR_REVIEW',
              'MANUAL_APPROVE','MANUAL_REJECT') NOT NULL,
  ai_label VARCHAR(100) NULL,                 -- ví dụ 'SPAM', 'HATE_SPEECH', 'CLEAN' (chỉ có khi actor_type = AI)
  ai_score DECIMAL(5,4) NULL,                 -- độ tin cậy AI trả về (chỉ có khi actor_type = AI)
  note VARCHAR(500) NULL,                     -- ghi chú của admin khi duyệt tay
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_log_post (post_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE post_media (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  post_id BIGINT UNSIGNED NOT NULL,
  media_type ENUM('IMAGE','VIDEO') NOT NULL,
  media_url VARCHAR(500) NOT NULL,
  `order` INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE comments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  post_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  parent_comment_id BIGINT UNSIGNED NULL,   -- hỗ trợ reply lồng 1 cấp
  content TEXT NOT NULL,
  image_url VARCHAR(500) NULL,
  like_count INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (parent_comment_id) REFERENCES comments(id) ON DELETE CASCADE,
  INDEX idx_comment_post_parent_time (post_id, parent_comment_id, created_at),
  INDEX idx_comment_parent_time (parent_comment_id, created_at),
  INDEX idx_comment_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
-- Bình luận áp dụng xóa cứng (hard delete). Khi xóa bình luận, tệp đính kèm trên R2 sẽ bị xóa theo.

-- Like cho comment
CREATE TABLE comment_likes (
  comment_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (comment_id, user_id),
  FOREIGN KEY (comment_id) REFERENCES comments(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_comment_like_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE post_likes (
  post_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (post_id, user_id),
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_post_like_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

---

## 7. Report (mới)

```sql
CREATE TABLE reports (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reporter_id BIGINT UNSIGNED NOT NULL,
  target_type ENUM('POST','COMMENT','USER','DECK', 'LESSON') NOT NULL,
  target_id BIGINT UNSIGNED NOT NULL,    -- validate ở tầng service
  description VARCHAR(1000),
  status ENUM('PENDING','RESOLVED','REJECTED') NOT NULL DEFAULT 'PENDING',
  resolved_by BIGINT UNSIGNED NULL,
  resolved_at DATETIME NULL,
  resolution_note VARCHAR(500),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (resolved_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_report_reporter (reporter_id, created_at),
  INDEX idx_report_status (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE report_images (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  report_id BIGINT UNSIGNED NOT NULL,
  image_url VARCHAR(500) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

---

## 8. Premium & Payment

```sql
CREATE TABLE payment_providers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(50) NOT NULL UNIQUE,     -- 'SEPAY', 'GPMPAY', 'VNPAY', 'MOMO'...
  name VARCHAR(150) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE premium_plans (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  price DECIMAL(12,2) NOT NULL,
  currency VARCHAR(10) NOT NULL DEFAULT 'VND',
  duration_days INT UNSIGNED NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE user_subscriptions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  plan_id BIGINT UNSIGNED NOT NULL,
  status ENUM('ACTIVE','EXPIRED','CANCELLED') NOT NULL DEFAULT 'ACTIVE',
  start_at DATETIME NOT NULL,
  end_at DATETIME NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (plan_id) REFERENCES premium_plans(id),
  INDEX idx_active_sub (user_id, status, end_at),
  INDEX idx_sub_status_end_at (status, end_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE payment_transactions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  subscription_id BIGINT UNSIGNED NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  plan_id BIGINT UNSIGNED NOT NULL,
  provider_id BIGINT UNSIGNED NULL,                -- NULL khi checkout, cập nhật khi nhận webhook thành công
  amount DECIMAL(12,2) NOT NULL,
  currency VARCHAR(10) NOT NULL DEFAULT 'VND',
  provider_ref_code VARCHAR(100) NOT NULL UNIQUE,  -- mã đối soát: transfer_content (SePay, GpmPay)...
  metadata JSON NULL,                              -- field đặc thù riêng của từng cổng (số TK, note đối soát, underpaid, v.v.)
  status ENUM('PENDING','SUCCESS','FAILED','REFUNDED') NOT NULL DEFAULT 'PENDING',
  paid_at DATETIME NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (subscription_id) REFERENCES user_subscriptions(id) ON DELETE SET NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (plan_id) REFERENCES premium_plans(id),
  FOREIGN KEY (provider_id) REFERENCES payment_providers(id),
  INDEX idx_tx_user_created (user_id, created_at),
  INDEX idx_tx_status_created (status, created_at),
  INDEX idx_tx_status_paid_plan_amount (status, paid_at, plan_id, amount),
  INDEX idx_tx_created_at (created_at),
  INDEX idx_tx_plan_created (plan_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Log kỹ thuật: lưu MỌI lần webhook gọi tới, kể cả trùng lặp/lỗi — phục vụ tra soát, không phải nguồn tính tiền
CREATE TABLE payment_webhook_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  provider_id BIGINT UNSIGNED NOT NULL,
  transaction_id BIGINT UNSIGNED NULL,    -- khớp được với giao dịch nào (NULL nếu không match được provider_ref_code)
  event_id VARCHAR(150) NULL,              -- id sự kiện phía cổng gửi (nếu có) — dùng để chống xử lý trùng (idempotency)
  payload JSON NOT NULL,                   -- nguyên văn body webhook nhận được
  signature_valid BOOLEAN NULL,            -- có xác thực chữ ký/token webhook hợp lệ không
  status ENUM('RECEIVED','PROCESSED','IGNORED','FAILED') NOT NULL DEFAULT 'RECEIVED',
  received_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  processed_at DATETIME NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (provider_id) REFERENCES payment_providers(id),
  FOREIGN KEY (transaction_id) REFERENCES payment_transactions(id) ON DELETE SET NULL,
  UNIQUE KEY uk_webhook_log_provider_event (provider_id, event_id),
  INDEX idx_webhook_transaction (transaction_id),
  INDEX idx_webhook_status_received (status, received_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

---

## 9. Speaking Room (mới)

```sql
CREATE TABLE speaking_rooms (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  room_code VARCHAR(20) NOT NULL UNIQUE,
  host_id BIGINT UNSIGNED NOT NULL,
  topic VARCHAR(255),
  max_participants TINYINT UNSIGNED NOT NULL DEFAULT 4,
  status ENUM('WAITING','ACTIVE','CLOSED') NOT NULL DEFAULT 'WAITING',
  started_at DATETIME NULL,
  ended_at DATETIME NULL,
  is_private BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (host_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_room_status_created (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE speaking_participants (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  room_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  role ENUM('HOST','GUEST') NOT NULL DEFAULT 'GUEST',
  joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  left_at DATETIME NULL,
  kicked_at DATETIME NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (room_id) REFERENCES speaking_rooms(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_room_active (room_id, left_at),
  INDEX idx_room_user (room_id, user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

**Lưu ý:** không đặt `UNIQUE(room_id, user_id)` vì 1 người có thể rời rồi vào lại cùng 1 phòng (mỗi lần vào là 1 dòng mới, `left_at IS NULL` xác định đang có mặt hay không) — phù hợp để tính thời lượng luyện nói tích lũy sau này.

---

## 10. Notification

```sql
CREATE TABLE notifications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  type ENUM('POST_LIKED','POST_COMMENTED','COMMENT_REPLIED','BADGE_EARNED','SUBSCRIPTION_ACTIVATED','SUBSCRIPTION_EXPIRING','REPORT_RESOLVED') NOT NULL,
  title VARCHAR(255) NOT NULL,
  params JSON,
  ref_type ENUM('POST','COMMENT','BADGE','SUBSCRIPTION','REPORT'),
  ref_id BIGINT UNSIGNED,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notification_user (user_id, is_read, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

---

## 11. Admin Audit Log

Bảng nhật ký hoạt động của quản trị viên (Admin Audit Log), phục vụ giám sát bảo mật, tra soát vi phạm và đối soát thay đổi dữ liệu hệ thống.

Đặc tính kỹ thuật:
- **Chỉ ghi thêm (Append-only / Immutable)**: Bản ghi chỉ được thêm mới (`INSERT`), không sửa đổi (`UPDATE`) hay xóa (`DELETE`). Không có trường `updated_at`.
- **Lưu trữ chuỗi linh hoạt**: Cột `action` và `target_type` được lưu trữ dưới dạng `VARCHAR(50)` thay vì kiểu `ENUM` cứng, giúp dễ dàng mở rộng thêm thao tác mới mà không cần `ALTER TABLE`.
- **Độ dài an toàn**: Giới hạn `target_id` tối đa 64 ký tự, `detail` tối đa 1000 ký tự và `ip_address` tối đa 45 ký tự (đáp ứng cả định dạng IPv4 và IPv6).

```sql
CREATE TABLE admin_audit_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  admin_id BIGINT UNSIGNED NOT NULL,
  action VARCHAR(50) NOT NULL,
  target_type VARCHAR(50) NOT NULL,
  target_id VARCHAR(64) NULL,
  detail VARCHAR(1000) NULL,
  ip_address VARCHAR(45) NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_target (target_type, target_id),
  INDEX idx_audit_admin_created (admin_id, created_at),
  INDEX idx_audit_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

### Danh mục giá trị tham chiếu

- **AdminAuditAction**:
  - Người dùng: `USER_LOCK`, `USER_UNLOCK`, `USER_ROLE_CHANGE`, `USER_PASSWORD_RESET`
  - Nội dung học tập: `SYSTEM_DECK_PUBLISH`, `SYSTEM_DECK_ARCHIVE`, `SYSTEM_DECK_CREATE`, `SYSTEM_DECK_UPDATE`, `USER_DECK_DELETE`, `TOPIC_CREATE`, `TOPIC_UPDATE`, `TOPIC_DELETE`, `CARD_CREATE`, `CARD_UPDATE`, `CARD_DELETE`, `TAG_CREATE`, `TAG_UPDATE`, `TAG_DELETE`, `ORPHANED_CARDS_CLEANUP`, `LESSON_CREATE`, `LESSON_UPDATE`, `LESSON_DELETE`, `LESSON_PUBLISH`, `LESSON_UNPUBLISH`, `LESSON_ARCHIVE`, `SEGMENT_CREATE`, `SEGMENT_UPDATE`, `SEGMENT_DELETE`
  - Cộng đồng: `POST_APPROVE`, `POST_REJECT`, `POST_GROUP_CREATE`, `POST_GROUP_UPDATE`, `POST_GROUP_DELETE`, `COMMENT_DELETE`
  - Báo cáo vi phạm: `REPORT_RESOLVE`, `REPORT_REJECT`
  - Gói & Thanh toán: `PLAN_CREATE`, `PLAN_UPDATE`, `PLAN_DISABLE`, `PLAN_ENABLE`, `TRANSACTION_MANUAL_CONFIRM`, `TRANSACTION_REFUND`, `SUBSCRIPTION_GRANT`, `SUBSCRIPTION_REVOKE`
  - Cấu hình hệ thống: `SYSTEM_CONFIG_UPDATE`
  - Gamification: `LEVEL_CREATE`, `LEVEL_UPDATE`, `LEVEL_DELETE`, `BADGE_CREATE`, `BADGE_UPDATE`, `BADGE_DELETE`, `USER_XP_ADJUST`
- **AdminAuditTargetType**:
  - `USER`, `DECK`, `TOPIC`, `CARD`, `LESSON`, `LESSON_SEGMENT`, `CEFR_LEVEL`, `TAG`, `LEVEL`, `BADGE`, `POST`, `POST_GROUP`, `COMMENT`, `REPORT`, `PREMIUM_PLAN`, `SUBSCRIPTION`, `TRANSACTION`, `SYSTEM_CONFIG`

---

## 12. System Config

Bảng lưu trữ cấu hình vận hành hệ thống dạng khóa-giá trị động, cho phép quản trị viên điều chỉnh tham số theo từng phân hệ mà không cần triển khai lại ứng dụng.

```sql
CREATE TABLE system_configs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  config_key VARCHAR(150) NOT NULL UNIQUE,
  config_value TEXT NOT NULL,
  value_type VARCHAR(20) NOT NULL,         -- 'STRING', 'INT', 'LONG', 'BOOLEAN', 'DECIMAL'
  is_secret BOOLEAN NOT NULL DEFAULT FALSE,
  module VARCHAR(50) NOT NULL,             -- 'PREMIUM', 'COMMUNITY', 'GAMIFICATION'
  description TEXT NULL,
  updated_by BIGINT UNSIGNED NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```
