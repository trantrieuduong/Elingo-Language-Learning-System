# Mô tả chi tiết các bảng CSDL MySQL — Elingo

Tài liệu đặc tả chi tiết cấu trúc 50 bảng dữ liệu của hệ thống Elingo (bao gồm 46 bảng thực thể và 4 bảng liên kết), tham chiếu trực tiếp từ thiết kế tại [database-schema.md](./database-schema.md).

Quy ước chung:
- Hệ quản trị CSDL: MySQL, engine `InnoDB`, bảng mã `utf8mb4`.
- Khóa chính mặc định: `BIGINT UNSIGNED`, `AUTO_INCREMENT` (trừ các bảng dùng khóa chính tự nhiên hoặc khóa chính kép).
- Dấu thời gian: `created_at` và `updated_at` kiểu `DATETIME`.

---

## 1. Users

### 1.1 Bảng users

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh duy nhất của người dùng |
| 2 | email | VARCHAR(255) | NOT NULL, UNIQUE | Địa chỉ email đăng nhập và liên hệ của người dùng |
| 3 | username | VARCHAR(255) | NOT NULL, UNIQUE | Tên đăng nhập duy nhất của người dùng |
| 4 | password_hash | VARCHAR(255) | NULL | Chuỗi mật khẩu đã mã hóa (có thể NULL nếu đăng nhập qua Google) |
| 5 | full_name | VARCHAR(150) | NOT NULL | Họ và tên hiển thị của người dùng |
| 6 | google_provider_id | VARCHAR(255) | NULL, UNIQUE | Mã định danh tài khoản Google OAuth2 |
| 7 | avatar_url | VARCHAR(500) | NULL | Đường dẫn ảnh đại diện của người dùng |
| 8 | role | ENUM('USER', 'ADMIN') | NOT NULL, DEFAULT = 'USER' | Vai trò của người dùng trong hệ thống |
| 9 | is_verified | BOOLEAN | NOT NULL, DEFAULT = FALSE | Trạng thái đã xác thực email hay chưa |
| 10 | is_active | BOOLEAN | NOT NULL, DEFAULT = TRUE | Trạng thái hoạt động của tài khoản (FALSE nếu bị khóa) |
| 11 | ban_reason | VARCHAR(500) | NULL | Lý do khóa tài khoản (nếu bị quản trị viên khóa) |
| 12 | password_changed_at | DATETIME | NULL | Thời điểm thay đổi mật khẩu gần nhất |
| 13 | username_changed_at | DATETIME | NULL | Thời điểm thay đổi tên đăng nhập gần nhất |
| 14 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo tài khoản |
| 15 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật thông tin tài khoản gần nhất |

### 1.2 Bảng refresh_tokens

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh duy nhất của bản ghi refresh token |
| 2 | user_id | BIGINT UNSIGNED | NOT NULL, INDEX | Mã định danh người dùng sở hữu token |
| 3 | token_id | VARCHAR(64) | NOT NULL, UNIQUE | Mã định danh duy nhất (JTI) của refresh token |
| 4 | expires_at | DATETIME | NOT NULL, INDEX | Thời điểm hết hạn của refresh token |
| 5 | revoked | BOOLEAN | NOT NULL, DEFAULT = FALSE | Trạng thái token đã bị thu hồi hay chưa |
| 6 | revoked_at | DATETIME | NULL | Thời điểm token bị thu hồi |
| 7 | revoked_reason | VARCHAR(100) | NULL | Lý do thu hồi token (đăng xuất, đổi mật khẩu, xoay vòng token...) |
| 8 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm phát hành refresh token |
| 9 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất |

---

## 2. Vocabulary (Deck / Topic / Card)

### 2.1 Bảng tags

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh duy nhất của thẻ gắn nhãn |
| 2 | label | VARCHAR(150) | NOT NULL, UNIQUE | Tên nhãn phân loại nội dung (bộ từ vựng, bài học) |
| 3 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo nhãn |
| 4 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật nhãn gần nhất |

### 2.2 Bảng cefr_levels

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh duy nhất của cấp độ CEFR |
| 2 | label | VARCHAR(100) | NOT NULL | Tên cấp độ theo khung tham chiếu châu Âu (A1, A2, B1, B2, C1, C2) |
| 3 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo cấp độ |
| 4 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật cấp độ gần nhất |

### 2.3 Bảng decks

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh duy nhất của bộ từ vựng |
| 2 | title | VARCHAR(255) | NOT NULL | Tiêu đề bộ từ vựng |
| 3 | slug | VARCHAR(255) | NOT NULL, UNIQUE | Đường dẫn tĩnh duy nhất dùng cho URL |
| 4 | description | TEXT | NULL | Mô tả chi tiết nội dung bộ từ vựng |
| 5 | is_premium | BOOLEAN | NOT NULL, DEFAULT = FALSE | Đánh dấu bộ từ vựng chỉ dành cho tài khoản Premium |
| 6 | cover_image_url | VARCHAR(500) | NULL | Đường dẫn ảnh bìa của bộ từ vựng |
| 7 | status | ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') | NOT NULL, DEFAULT = 'DRAFT', INDEX | Trạng thái xuất bản của bộ từ vựng |
| 8 | owner_type | ENUM('SYSTEM', 'USER') | NOT NULL, DEFAULT = 'SYSTEM', INDEX | Loại chủ sở hữu bộ từ vựng (hệ thống hoặc người dùng tạo) |
| 9 | owner_id | BIGINT UNSIGNED | NULL, FOREIGN KEY -> users(id) ON DELETE SET NULL, INDEX | Tham chiếu người dùng sở hữu (NULL nếu thuộc hệ thống) |
| 10 | topic_count | INT UNSIGNED | NOT NULL, DEFAULT = 0 | Tổng số chủ đề con trong bộ từ vựng |
| 11 | card_count | INT UNSIGNED | NOT NULL, DEFAULT = 0 | Tổng số thẻ từ vựng trong bộ từ vựng |
| 12 | published_at | DATETIME | NULL, INDEX | Thời điểm xuất bản bộ từ vựng |
| 13 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo bộ từ vựng |
| 14 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật bộ từ vựng gần nhất |

### 2.4 Bảng deck_tags

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | deck_id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, FOREIGN KEY -> decks(id) ON DELETE CASCADE | Tham chiếu đến bộ từ vựng |
| 2 | tag_id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, FOREIGN KEY -> tags(id) ON DELETE CASCADE | Tham chiếu đến nhãn gắn cho bộ từ vựng |

### 2.5 Bảng deck_cefr_levels

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | deck_id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, FOREIGN KEY -> decks(id) ON DELETE CASCADE | Tham chiếu đến bộ từ vựng |
| 2 | cefr_level_id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, FOREIGN KEY -> cefr_levels(id) ON DELETE CASCADE | Tham chiếu đến cấp độ CEFR của bộ từ vựng |

### 2.6 Bảng topics

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh duy nhất của chủ đề |
| 2 | deck_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> decks(id) ON DELETE CASCADE, INDEX | Tham chiếu đến bộ từ vựng chứa chủ đề |
| 3 | name | VARCHAR(255) | NOT NULL | Tên chủ đề |
| 4 | slug | VARCHAR(255) | NOT NULL, UNIQUE (cùng deck_id) | Đường dẫn tĩnh duy nhất trong phạm vi một bộ từ vựng |
| 5 | order | INT UNSIGNED | NOT NULL, DEFAULT = 0, INDEX | Thứ tự sắp xếp của chủ đề trong bộ từ vựng |
| 6 | card_count | INT UNSIGNED | NOT NULL, DEFAULT = 0 | Số lượng thẻ từ vựng thuộc chủ đề |
| 7 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo chủ đề |
| 8 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật chủ đề gần nhất |

### 2.7 Bảng cards

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh duy nhất của thẻ từ vựng |
| 2 | deck_id | BIGINT UNSIGNED | NULL, FOREIGN KEY -> decks(id) ON DELETE SET NULL, INDEX | Tham chiếu đến bộ từ vựng (NULL nếu bộ gốc đã bị xóa) |
| 3 | topic_id | BIGINT UNSIGNED | NULL, FOREIGN KEY -> topics(id) ON DELETE SET NULL, INDEX | Tham chiếu đến chủ đề (NULL nếu chủ đề gốc đã bị xóa) |
| 4 | order | INT UNSIGNED | NOT NULL, DEFAULT = 0, INDEX | Thứ tự hiển thị thẻ trong chủ đề |
| 5 | term | VARCHAR(255) | NOT NULL | Từ hoặc cụm từ tiếng Anh cần học |
| 6 | pos | VARCHAR(50) | NULL | Từ loại (Part of Speech: noun, verb, adj...) |
| 7 | translation | VARCHAR(500) | NULL | Nghĩa tiếng Việt ngắn gọn của từ |
| 8 | explanation_vi | TEXT | NULL | Giải thích chi tiết bằng tiếng Việt |
| 9 | explanation_en | TEXT | NULL | Giải thích chi tiết bằng tiếng Anh |
| 10 | examples_vi | TEXT | NULL | Câu ví dụ minh họa bằng tiếng Việt |
| 11 | examples_en | TEXT | NULL | Câu ví dụ minh họa bằng tiếng Anh |
| 12 | image_url | VARCHAR(500) | NULL | Đường dẫn ảnh minh họa cho thẻ từ vựng |
| 13 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo thẻ từ vựng |
| 14 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật thẻ từ vựng gần nhất |

### 2.8 Bảng card_phonetics

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh duy nhất của bản ghi phiên âm |
| 2 | card_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> cards(id) ON DELETE CASCADE | Tham chiếu đến thẻ từ vựng tương ứng |
| 3 | text | VARCHAR(255) | NOT NULL | Ký tự phiên âm IPA của từ |
| 4 | audio_url | VARCHAR(500) | NULL | Đường dẫn tệp âm thanh phát âm |
| 5 | locale | VARCHAR(10) | NOT NULL, DEFAULT = 'en-US' | Mã vùng giọng đọc (en-US, en-GB...) |
| 6 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo phiên âm |
| 7 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật phiên âm gần nhất |

### 2.9 Bảng user_card_states

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh trạng thái học thẻ của người dùng |
| 2 | card_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> cards(id) ON DELETE CASCADE, UNIQUE (cùng user_id) | Tham chiếu đến thẻ từ vựng được học |
| 3 | user_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> users(id) ON DELETE CASCADE, UNIQUE (cùng card_id) | Tham chiếu đến người dùng học thẻ |
| 4 | srs_ease_factor | DECIMAL(4,2) | NOT NULL, DEFAULT = 2.50 | Hệ số dễ nhớ trong thuật toán lặp lại ngắt quãng SM-2 |
| 5 | srs_interval | INT UNSIGNED | NOT NULL, DEFAULT = 0 | Khoảng thời gian (tính theo ngày) đến lần ôn tập tiếp theo |
| 6 | srs_last_grade | TINYINT UNSIGNED | NULL | Mức đánh giá lần ôn tập gần nhất (0..3: Again/Hard/Good/Easy) |
| 7 | srs_next_review_at | DATETIME | NULL, INDEX | Thời điểm cần ôn tập lại thẻ từ vựng |
| 8 | flags_starred | BOOLEAN | NOT NULL, DEFAULT = FALSE | Đánh dấu người dùng đã gắn sao thẻ từ vựng |
| 9 | flags_hidden | BOOLEAN | NOT NULL, DEFAULT = FALSE, INDEX | Đánh dấu người dùng đã ẩn/bỏ qua thẻ khi ôn tập |
| 10 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo trạng thái học thẻ |
| 11 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật trạng thái học thẻ gần nhất |

---

## 3. Learning — Lesson (Video, Dictation, Shadowing)

### 3.1 Bảng lessons

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh duy nhất của bài học |
| 2 | title | VARCHAR(255) | NOT NULL | Tiêu đề bài học |
| 3 | slug | VARCHAR(255) | NOT NULL, UNIQUE | Đường dẫn tĩnh duy nhất của bài học |
| 4 | description | TEXT | NULL | Mô tả nội dung bài học |
| 5 | is_premium | BOOLEAN | NOT NULL, DEFAULT = FALSE | Đánh dấu bài học chỉ dành cho tài khoản Premium |
| 6 | status | ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') | NOT NULL, DEFAULT = 'DRAFT' | Trạng thái xuất bản của bài học |
| 7 | published_at | DATETIME | NULL | Thời điểm xuất bản bài học |
| 8 | duration_ms | INT UNSIGNED | NULL | Tổng thời lượng video bài học tính bằng mili-giây |
| 9 | source_url | VARCHAR(500) | NOT NULL | Đường dẫn nguồn video bài học (YouTube) |
| 10 | thumbnail_url | VARCHAR(500) | NULL | Đường dẫn ảnh thu nhỏ của bài học |
| 11 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo bài học |
| 12 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật bài học gần nhất |

### 3.2 Bảng lesson_tags

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | lesson_id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, FOREIGN KEY -> lessons(id) ON DELETE CASCADE | Tham chiếu đến bài học |
| 2 | tag_id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, FOREIGN KEY -> tags(id) ON DELETE CASCADE | Tham chiếu đến nhãn gắn cho bài học |

### 3.3 Bảng lesson_cefr_levels

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | lesson_id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, FOREIGN KEY -> lessons(id) ON DELETE CASCADE | Tham chiếu đến bài học |
| 2 | cefr_level_id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, FOREIGN KEY -> cefr_levels(id) ON DELETE CASCADE | Tham chiếu đến cấp độ CEFR của bài học |

### 3.4 Bảng lesson_segments

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh duy nhất của phân đoạn phụ đề |
| 2 | lesson_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> lessons(id) ON DELETE CASCADE, INDEX | Tham chiếu đến bài học chứa phân đoạn |
| 3 | start_ms | INT UNSIGNED | NOT NULL | Mốc thời gian bắt đầu phân đoạn (mili-giây) |
| 4 | end_ms | INT UNSIGNED | NOT NULL | Mốc thời gian kết thúc phân đoạn (mili-giây) |
| 5 | transcript_original | TEXT | NOT NULL | Nội dung lời thoại gốc hiển thị cho người học |
| 6 | transcript_normalized | TEXT | NOT NULL | Nội dung lời thoại đã chuẩn hóa (bỏ dấu câu) để chấm điểm dictation |
| 7 | translation | TEXT | NULL | Bản dịch tiếng Việt của phân đoạn |
| 8 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo phân đoạn |
| 9 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật phân đoạn gần nhất |

### 3.5 Bảng user_lesson_progress

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh tiến độ bài học của người dùng |
| 2 | lesson_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> lessons(id) ON DELETE CASCADE, UNIQUE (cùng user_id) | Tham chiếu đến bài học |
| 3 | user_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> users(id) ON DELETE CASCADE, UNIQUE (cùng lesson_id) | Tham chiếu đến người dùng |
| 4 | dictation_status | ENUM('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED') | NOT NULL, DEFAULT = 'NOT_STARTED' | Trạng thái hoàn thành chế độ nghe chép chính tả |
| 5 | dictation_progress_pct | DECIMAL(5,2) | NOT NULL, DEFAULT = 0 | Phần trăm hoàn thành chế độ nghe chép chính tả |
| 6 | dictation_last_start_ms | INT UNSIGNED | NULL | Mốc thời gian phân đoạn nghe chép gần nhất |
| 7 | shadowing_status | ENUM('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED') | NOT NULL, DEFAULT = 'NOT_STARTED' | Trạng thái hoàn thành chế độ luyện nói nhại theo |
| 8 | shadowing_progress_pct | DECIMAL(5,2) | NOT NULL, DEFAULT = 0 | Phần trăm hoàn thành chế độ luyện nói nhại theo |
| 9 | shadowing_last_start_ms | INT UNSIGNED | NULL | Mốc thời gian phân đoạn luyện nói gần nhất |
| 10 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo bản ghi tiến độ bài học |
| 11 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật tiến độ bài học gần nhất |

### 3.6 Bảng user_segment_progress

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh tiến độ theo từng phân đoạn |
| 2 | lesson_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> lessons(id) ON DELETE CASCADE | Tham chiếu đến bài học |
| 3 | segment_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> lesson_segments(id) ON DELETE CASCADE, UNIQUE (cùng user_id) | Tham chiếu đến phân đoạn bài học |
| 4 | user_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> users(id) ON DELETE CASCADE, UNIQUE (cùng segment_id) | Tham chiếu đến người dùng |
| 5 | dictation_attempt_count | INT UNSIGNED | NOT NULL, DEFAULT = 0 | Số lần người dùng thử làm bài nghe chép chính tả |
| 6 | dictation_best_score | DECIMAL(5,2) | NOT NULL, DEFAULT = 0 | Điểm cao nhất đạt được ở chế độ nghe chép chính tả |
| 7 | dictation_hint_used_count | INT UNSIGNED | NOT NULL, DEFAULT = 0 | Số lần người dùng sử dụng gợi ý ở phân đoạn này |
| 8 | shadowing_attempt_count | INT UNSIGNED | NOT NULL, DEFAULT = 0 | Số lần người dùng thử luyện nói nhại theo |
| 9 | shadowing_best_score | DECIMAL(5,2) | NOT NULL, DEFAULT = 0 | Điểm cao nhất đạt được ở chế độ luyện nói nhại theo |
| 10 | shadowing_latest_audio_url | VARCHAR(500) | NULL | Đường dẫn bản ghi âm luyện nói gần nhất của người dùng |
| 11 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo tiến độ phân đoạn |
| 12 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật tiến độ phân đoạn gần nhất |

### 3.7 Bảng segment_word_accuracy

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh độ chính xác phát âm từng từ |
| 2 | user_segment_progress_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> user_segment_progress(id) ON DELETE CASCADE, INDEX | Tham chiếu đến tiến độ phân đoạn của người dùng |
| 3 | word | VARCHAR(100) | NOT NULL, INDEX | Từ vựng được đánh giá phát âm trong phân đoạn |
| 4 | accuracy | DECIMAL(5,2) | NOT NULL | Điểm độ chính xác phát âm của từ (0–100) |
| 5 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo bản ghi đánh giá từ |
| 6 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi đánh giá từ gần nhất |

---

## 4. Battle

### 4.1 Bảng battle_matches

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh duy nhất của trận đấu từ vựng |
| 2 | mode | ENUM('MULTIPLE_CHOICE', 'TYPING') | NOT NULL | Chế độ chơi của trận đấu (trắc nghiệm hoặc gõ từ) |
| 3 | match_type | ENUM('RANDOM', 'ROOM') | NOT NULL | Hình thức ghép trận (ghép ngẫu nhiên hoặc vào phòng qua mã) |
| 4 | room_code | VARCHAR(20) | NULL, UNIQUE | Mã phòng đấu (chỉ có khi match_type = ROOM) |
| 5 | status | ENUM('WAITING', 'IN_PROGRESS', 'FINISHED', 'CANCELLED') | NOT NULL, DEFAULT = 'WAITING' | Trạng thái hiện tại của trận đấu |
| 6 | winner_id | BIGINT UNSIGNED | NULL, FOREIGN KEY -> users(id) ON DELETE SET NULL | Tham chiếu đến người chơi chiến thắng (NULL nếu hòa hoặc chưa xong) |
| 7 | total_rounds | TINYINT UNSIGNED | NOT NULL, DEFAULT = 10 | Tổng số câu hỏi/vòng đấu trong trận |
| 8 | started_at | DATETIME | NULL | Thời điểm trận đấu bắt đầu |
| 9 | finished_at | DATETIME | NULL | Thời điểm trận đấu kết thúc |
| 10 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo phòng/trận đấu |
| 11 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật thông tin trận đấu gần nhất |

### 4.2 Bảng battle_participants

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh người tham gia trong trận đấu |
| 2 | match_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> battle_matches(id) ON DELETE CASCADE, UNIQUE (cùng user_id) | Tham chiếu đến trận đấu |
| 3 | user_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> users(id) ON DELETE CASCADE, UNIQUE (cùng match_id) | Tham chiếu đến người dùng tham gia trận đấu |
| 4 | score | INT UNSIGNED | NOT NULL, DEFAULT = 0 | Tổng điểm người chơi đạt được trong trận |
| 5 | correct_count | INT UNSIGNED | NOT NULL, DEFAULT = 0 | Tổng số câu trả lời đúng của người chơi |
| 6 | is_winner | BOOLEAN | NOT NULL, DEFAULT = FALSE | Đánh dấu người chơi là người chiến thắng trận đấu |
| 7 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tham gia trận đấu |
| 8 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật kết quả người chơi gần nhất |

### 4.3 Bảng battle_questions

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh câu hỏi trong trận đấu |
| 2 | match_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> battle_matches(id) ON DELETE CASCADE, UNIQUE (cùng round_no) | Tham chiếu đến trận đấu chứa câu hỏi |
| 3 | card_id | BIGINT UNSIGNED | NULL, FOREIGN KEY -> cards(id) ON DELETE SET NULL | Tham chiếu đến thẻ từ vựng gốc sinh ra câu hỏi |
| 4 | round_no | TINYINT UNSIGNED | NOT NULL, UNIQUE (cùng match_id) | Số thứ tự vòng đấu của câu hỏi |
| 5 | term | VARCHAR(255) | NOT NULL | Từ/câu hỏi hiển thị cho người chơi |
| 6 | correct_answer | VARCHAR(255) | NOT NULL | Đáp án đúng của câu hỏi |
| 7 | time_limit_ms | INT UNSIGNED | NOT NULL, DEFAULT = 15000 | Thời gian giới hạn trả lời câu hỏi (mili-giây) |
| 8 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo câu hỏi |
| 9 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật câu hỏi gần nhất |

### 4.4 Bảng battle_question_options

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh lựa chọn đáp án của câu hỏi trắc nghiệm |
| 2 | question_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> battle_questions(id) ON DELETE CASCADE | Tham chiếu đến câu hỏi trong trận đấu |
| 3 | option_text | VARCHAR(255) | NOT NULL | Nội dung phương án trả lời |
| 4 | is_correct | BOOLEAN | NOT NULL, DEFAULT = FALSE | Đánh dấu phương án này là đáp án đúng hay sai |
| 5 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo phương án |
| 6 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật phương án gần nhất |

### 4.5 Bảng battle_answers

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh lượt trả lời câu hỏi của người chơi |
| 2 | question_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> battle_questions(id) ON DELETE CASCADE, UNIQUE (cùng participant_id) | Tham chiếu đến câu hỏi được trả lời |
| 3 | participant_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> battle_participants(id) ON DELETE CASCADE, UNIQUE (cùng question_id) | Tham chiếu đến người chơi thực hiện trả lời |
| 4 | selected_option_id | BIGINT UNSIGNED | NULL, FOREIGN KEY -> battle_question_options(id) ON DELETE SET NULL | Đáp án trắc nghiệm được chọn (dùng khi mode = MULTIPLE_CHOICE) |
| 5 | typed_answer | VARCHAR(255) | NULL | Chuỗi người chơi nhập vào (dùng khi mode = TYPING) |
| 6 | is_correct | BOOLEAN | NOT NULL | Kết quả trả lời đúng hay sai |
| 7 | response_time_ms | INT UNSIGNED | NOT NULL | Thời gian phản hồi của người chơi tính bằng mili-giây |
| 8 | answered_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm gửi câu trả lời |
| 9 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo bản ghi trả lời |
| 10 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi trả lời gần nhất |

---

## 5. Gamification

### 5.1 Bảng levels

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | level_no | TINYINT UNSIGNED | NOT NULL, PRIMARY KEY | Khóa chính, số thứ tự cấp độ |
| 2 | required_xp | INT UNSIGNED | NOT NULL | Mốc điểm kinh nghiệm tối thiểu để đạt cấp độ này |
| 3 | title | VARCHAR(100) | NULL | Danh hiệu tương ứng với cấp độ |
| 4 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo cấu hình cấp độ |
| 5 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật cấu hình cấp độ gần nhất |

### 5.2 Bảng user_xp

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | user_id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, FOREIGN KEY -> users(id) ON DELETE CASCADE | Khóa chính đồng thời tham chiếu đến người dùng |
| 2 | total_xp | INT UNSIGNED | NOT NULL, DEFAULT = 0 | Tổng điểm kinh nghiệm tích lũy của người dùng |
| 3 | level_no | TINYINT UNSIGNED | NOT NULL, DEFAULT = 1, FOREIGN KEY -> levels(level_no) | Cấp độ hiện tại của người dùng |
| 4 | last_xp_at | DATETIME | NULL | Thời điểm nhận điểm kinh nghiệm gần nhất |
| 5 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật thông tin XP gần nhất |

### 5.3 Bảng xp_events

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh sự kiện cộng/trừ điểm kinh nghiệm |
| 2 | user_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> users(id) ON DELETE CASCADE, INDEX | Tham chiếu đến người dùng nhận/bị trừ XP |
| 3 | source | ENUM('FLASHCARD_REVIEW', 'SEGMENT_DICTATION', 'SEGMENT_SHADOWING', 'BATTLE_WIN', 'BATTLE_LOSE', 'DAILY_CHECKIN', 'ADMIN_ADJUST') | NOT NULL, INDEX | Nguồn phát sinh sự kiện XP |
| 4 | ref_id | BIGINT UNSIGNED | NULL | Mã định danh đối tượng liên quan (card, segment, match, checkin...) |
| 5 | amount | INT | NOT NULL | Số XP thay đổi (cho phép giá trị âm khi quản trị viên điều chỉnh trừ XP) |
| 6 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, INDEX | Thời điểm ghi nhận sự kiện XP |
| 7 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật sự kiện XP gần nhất |

### 5.4 Bảng learning_streaks

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | user_id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, FOREIGN KEY -> users(id) ON DELETE CASCADE | Khóa chính đồng thời tham chiếu đến người dùng |
| 2 | current_streak | INT UNSIGNED | NOT NULL, DEFAULT = 0 | Chuỗi ngày học tập liên tiếp hiện tại |
| 3 | longest_streak | INT UNSIGNED | NOT NULL, DEFAULT = 0 | Chuỗi ngày học tập liên tiếp dài nhất từng đạt được |
| 4 | last_active_date | DATE | NULL | Ngày hoạt động học tập/điểm danh gần nhất |
| 5 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật chuỗi ngày học gần nhất |

### 5.5 Bảng daily_checkins

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh lượt điểm danh hằng ngày |
| 2 | user_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> users(id) ON DELETE CASCADE, UNIQUE (cùng checkin_date) | Tham chiếu đến người dùng điểm danh |
| 3 | checkin_date | DATE | NOT NULL, UNIQUE (cùng user_id) | Ngày thực hiện điểm danh |
| 4 | streak_day_no | INT UNSIGNED | NOT NULL | Số thứ tự ngày trong chuỗi streak tại thời điểm điểm danh |
| 5 | xp_rewarded | INT UNSIGNED | NOT NULL, DEFAULT = 0 | Số điểm kinh nghiệm được thưởng cho lần điểm danh |
| 6 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm ghi nhận lượt điểm danh |
| 7 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật lượt điểm danh gần nhất |

### 5.6 Bảng badges

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh duy nhất của huy hiệu |
| 2 | code | VARCHAR(100) | NOT NULL, UNIQUE | Mã định danh duy nhất của huy hiệu |
| 3 | name | VARCHAR(150) | NOT NULL | Tên hiển thị của huy hiệu |
| 4 | description | VARCHAR(500) | NULL | Mô tả điều kiện hoặc ý nghĩa huy hiệu |
| 5 | icon_url | VARCHAR(500) | NULL | Đường dẫn biểu tượng huy hiệu |
| 6 | condition_type | ENUM('STREAK_DAYS', 'TOTAL_XP', 'BATTLE_WINS', 'SEGMENT_COMPLETED', 'WORDS_LEARNED') | NOT NULL | Loại điều kiện xét trao huy hiệu |
| 7 | condition_value | INT UNSIGNED | NOT NULL | Ngưỡng giá trị cần đạt để nhận huy hiệu |
| 8 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo huy hiệu |
| 9 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật huy hiệu gần nhất |

### 5.7 Bảng user_badges

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh bản ghi sở hữu huy hiệu |
| 2 | user_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> users(id) ON DELETE CASCADE, UNIQUE (cùng badge_id) | Tham chiếu đến người dùng đạt được huy hiệu |
| 3 | badge_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> badges(id) ON DELETE CASCADE, UNIQUE (cùng user_id) | Tham chiếu đến huy hiệu đạt được |
| 4 | earned_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm người dùng đạt được huy hiệu |
| 5 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo bản ghi |
| 6 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất |

### 5.8 Bảng leaderboard_snapshots

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh bản ghi cache bảng xếp hạng |
| 2 | period_type | ENUM('WEEKLY', 'MONTHLY') | NOT NULL, UNIQUE (cùng period_key, user_id), INDEX | Chu kỳ xếp hạng (theo tuần hoặc theo tháng) |
| 3 | period_key | VARCHAR(20) | NOT NULL, UNIQUE (cùng period_type, user_id), INDEX | Khóa định danh chu kỳ (ví dụ '2026-W35', '2026-08') |
| 4 | user_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> users(id) ON DELETE CASCADE, UNIQUE (cùng period_type, period_key) | Tham chiếu đến người dùng trên bảng xếp hạng |
| 5 | rank | INT UNSIGNED | NOT NULL, INDEX | Thứ hạng của người dùng trong chu kỳ |
| 6 | total_xp | INT UNSIGNED | NOT NULL | Tổng điểm kinh nghiệm kiếm được trong chu kỳ |
| 7 | generated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tổng hợp và sinh dữ liệu xếp hạng |
| 8 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo bản ghi |
| 9 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất |

---

## 6. Community / Social

### 6.1 Bảng post_groups

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh nhóm/chủ đề thảo luận cộng đồng |
| 2 | group_name | VARCHAR(255) | NOT NULL | Tên nhóm bài viết |
| 3 | description | VARCHAR(500) | NULL | Mô tả mục đích và nội dung nhóm |
| 4 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo nhóm |
| 5 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật nhóm gần nhất |

### 6.2 Bảng posts

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh duy nhất của bài viết |
| 2 | user_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> users(id) ON DELETE CASCADE, INDEX | Tham chiếu đến tác giả bài viết |
| 3 | group_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> post_groups(id) ON DELETE RESTRICT, INDEX | Tham chiếu đến nhóm chứa bài viết |
| 4 | title | VARCHAR(255) | NOT NULL | Tiêu đề bài viết |
| 5 | content | TEXT | NOT NULL | Nội dung chi tiết bài viết |
| 6 | status | ENUM('PENDING', 'NEEDS_REVIEW', 'PUBLISHED', 'REJECTED', 'DELETED') | NOT NULL, DEFAULT = 'PENDING', INDEX | Trạng thái kiểm duyệt và hiển thị của bài viết |
| 7 | like_count | INT UNSIGNED | NOT NULL, DEFAULT = 0 | Tổng số lượt thích của bài viết |
| 8 | comment_count | INT UNSIGNED | NOT NULL, DEFAULT = 0 | Tổng số bình luận của bài viết |
| 9 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, INDEX | Thời điểm đăng bài viết |
| 10 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật bài viết gần nhất |

### 6.3 Bảng post_moderation_logs

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh bản ghi nhật ký kiểm duyệt bài viết |
| 2 | post_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> posts(id) ON DELETE CASCADE, INDEX | Tham chiếu đến bài viết được kiểm duyệt |
| 3 | actor_type | ENUM('AI', 'ADMIN') | NOT NULL | Đối tượng thực hiện kiểm duyệt (AI tự động hoặc quản trị viên) |
| 4 | actor_id | BIGINT UNSIGNED | NULL, FOREIGN KEY -> users(id) ON DELETE SET NULL | Tham chiếu đến quản trị viên duyệt (NULL nếu do AI thực hiện) |
| 5 | action | ENUM('AUTO_APPROVE', 'AUTO_REJECT', 'FLAG_FOR_REVIEW', 'MANUAL_APPROVE', 'MANUAL_REJECT') | NOT NULL | Hành động kiểm duyệt đã thực hiện |
| 6 | ai_label | VARCHAR(100) | NULL | Nhãn phân loại do AI gán (SPAM, HATE_SPEECH, CLEAN...) |
| 7 | ai_score | DECIMAL(5,4) | NULL | Điểm độ tin cậy do AI trả về |
| 8 | note | VARCHAR(500) | NULL | Ghi chú lý do khi quản trị viên duyệt thủ công |
| 9 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, INDEX | Thời điểm thực hiện kiểm duyệt |
| 10 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất |

### 6.4 Bảng post_media

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh tệp phương tiện đính kèm bài viết |
| 2 | post_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> posts(id) ON DELETE CASCADE | Tham chiếu đến bài viết chứa tệp đính kèm |
| 3 | media_type | ENUM('IMAGE', 'VIDEO') | NOT NULL | Loại tệp phương tiện (hình ảnh hoặc video) |
| 4 | media_url | VARCHAR(500) | NOT NULL | Đường dẫn lưu trữ tệp phương tiện |
| 5 | order | INT UNSIGNED | NOT NULL, DEFAULT = 0 | Thứ tự hiển thị tệp phương tiện trong bài viết |
| 6 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo bản ghi đính kèm |
| 7 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi đính kèm gần nhất |

### 6.5 Bảng comments

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh duy nhất của bình luận |
| 2 | post_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> posts(id) ON DELETE CASCADE, INDEX | Tham chiếu đến bài viết được bình luận |
| 3 | user_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> users(id) ON DELETE CASCADE | Tham chiếu đến người dùng viết bình luận |
| 4 | parent_comment_id | BIGINT UNSIGNED | NULL, FOREIGN KEY -> comments(id) ON DELETE CASCADE, INDEX | Tham chiếu đến bình luận cha (hỗ trợ trả lời lồng 1 cấp) |
| 5 | content | TEXT | NOT NULL | Nội dung bình luận |
| 6 | image_url | VARCHAR(500) | NULL | Đường dẫn ảnh đính kèm trong bình luận (nếu có) |
| 7 | like_count | INT UNSIGNED | NOT NULL, DEFAULT = 0 | Tổng số lượt thích của bình luận |
| 8 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, INDEX | Thời điểm tạo bình luận |
| 9 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật bình luận gần nhất |

### 6.6 Bảng comment_likes

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | comment_id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, FOREIGN KEY -> comments(id) ON DELETE CASCADE | Tham chiếu đến bình luận được thích |
| 2 | user_id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, FOREIGN KEY -> users(id) ON DELETE CASCADE, INDEX | Tham chiếu đến người dùng thích bình luận |
| 3 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm nhấn thích bình luận |

### 6.7 Bảng post_likes

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | post_id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, FOREIGN KEY -> posts(id) ON DELETE CASCADE | Tham chiếu đến bài viết được thích |
| 2 | user_id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, FOREIGN KEY -> users(id) ON DELETE CASCADE, INDEX | Tham chiếu đến người dùng thích bài viết |
| 3 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm nhấn thích bài viết |

---

## 7. Report

### 7.1 Bảng reports

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh duy nhất của báo cáo vi phạm |
| 2 | reporter_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> users(id) ON DELETE CASCADE, INDEX | Tham chiếu đến người dùng gửi báo cáo |
| 3 | target_type | ENUM('POST', 'COMMENT', 'USER', 'DECK', 'LESSON') | NOT NULL | Loại đối tượng bị báo cáo vi phạm |
| 4 | target_id | BIGINT UNSIGNED | NOT NULL | Mã định danh đối tượng bị báo cáo (kiểm tra hợp lệ ở tầng service) |
| 5 | description | VARCHAR(1000) | NULL | Mô tả chi tiết lý do báo cáo vi phạm |
| 6 | status | ENUM('PENDING', 'RESOLVED', 'REJECTED') | NOT NULL, DEFAULT = 'PENDING', INDEX | Trạng thái xử lý báo cáo |
| 7 | resolved_by | BIGINT UNSIGNED | NULL, FOREIGN KEY -> users(id) ON DELETE SET NULL | Tham chiếu đến quản trị viên xử lý báo cáo |
| 8 | resolved_at | DATETIME | NULL | Thời điểm hoàn tất xử lý báo cáo |
| 9 | resolution_note | VARCHAR(500) | NULL | Ghi chú kết quả xử lý của quản trị viên |
| 10 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, INDEX | Thời điểm gửi báo cáo |
| 11 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật báo cáo gần nhất |

### 7.2 Bảng report_images

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh ảnh minh chứng báo cáo |
| 2 | report_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> reports(id) ON DELETE CASCADE | Tham chiếu đến báo cáo vi phạm |
| 3 | image_url | VARCHAR(500) | NOT NULL | Đường dẫn ảnh minh chứng đính kèm |
| 4 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo bản ghi ảnh minh chứng |
| 5 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất |

---

## 8. Premium & Payment

### 8.1 Bảng payment_providers

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh cổng/nhà cung cấp thanh toán |
| 2 | code | VARCHAR(50) | NOT NULL, UNIQUE | Mã định danh cổng thanh toán (SEPAY, GPMPAY, VNPAY, MOMO...) |
| 3 | name | VARCHAR(150) | NOT NULL | Tên hiển thị của cổng thanh toán |
| 4 | is_active | BOOLEAN | NOT NULL, DEFAULT = TRUE | Trạng thái cổng thanh toán đang hoạt động hay tạm tắt |
| 5 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo cổng thanh toán |
| 6 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật cổng thanh toán gần nhất |

### 8.2 Bảng premium_plans

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh gói dịch vụ Premium |
| 2 | name | VARCHAR(150) | NOT NULL | Tên gói Premium |
| 3 | price | DECIMAL(12,2) | NOT NULL | Giá bán của gói dịch vụ |
| 4 | currency | VARCHAR(10) | NOT NULL, DEFAULT = 'VND' | Đơn vị tiền tệ |
| 5 | duration_days | INT UNSIGNED | NOT NULL | Thời hạn sử dụng của gói tính theo ngày |
| 6 | is_active | BOOLEAN | NOT NULL, DEFAULT = TRUE | Trạng thái gói đang mở bán hay ngừng bán |
| 7 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo gói Premium |
| 8 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật gói Premium gần nhất |

### 8.3 Bảng user_subscriptions

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh gói đăng ký Premium của người dùng |
| 2 | user_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> users(id) ON DELETE CASCADE, INDEX | Tham chiếu đến người dùng sở hữu gói đăng ký |
| 3 | plan_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> premium_plans(id) | Tham chiếu đến gói Premium đã đăng ký |
| 4 | status | ENUM('ACTIVE', 'EXPIRED', 'CANCELLED') | NOT NULL, DEFAULT = 'ACTIVE', INDEX | Trạng thái hiệu lực của gói đăng ký |
| 5 | start_at | DATETIME | NOT NULL | Thời điểm bắt đầu có hiệu lực |
| 6 | end_at | DATETIME | NOT NULL, INDEX | Thời điểm hết hạn gói đăng ký |
| 7 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo bản ghi đăng ký |
| 8 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi đăng ký gần nhất |

### 8.4 Bảng payment_transactions

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh duy nhất của giao dịch thanh toán |
| 2 | subscription_id | BIGINT UNSIGNED | NULL, FOREIGN KEY -> user_subscriptions(id) ON DELETE SET NULL | Tham chiếu đến gói đăng ký được kích hoạt sau giao dịch |
| 3 | user_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> users(id) ON DELETE CASCADE, INDEX | Tham chiếu đến người dùng thực hiện giao dịch |
| 4 | plan_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> premium_plans(id), INDEX | Tham chiếu đến gói Premium được thanh toán |
| 5 | provider_id | BIGINT UNSIGNED | NULL, FOREIGN KEY -> payment_providers(id) | Tham chiếu đến cổng thanh toán (NULL khi tạo đơn, cập nhật khi nhận webhook) |
| 6 | amount | DECIMAL(12,2) | NOT NULL, INDEX | Số tiền giao dịch |
| 7 | currency | VARCHAR(10) | NOT NULL, DEFAULT = 'VND' | Đơn vị tiền tệ của giao dịch |
| 8 | provider_ref_code | VARCHAR(100) | NOT NULL, UNIQUE | Mã đối soát giao dịch / nội dung chuyển khoản duy nhất |
| 9 | metadata | JSON | NULL | Dữ liệu bổ sung đặc thù theo từng cổng thanh toán |
| 10 | status | ENUM('PENDING', 'SUCCESS', 'FAILED', 'REFUNDED') | NOT NULL, DEFAULT = 'PENDING', INDEX | Trạng thái xử lý giao dịch |
| 11 | paid_at | DATETIME | NULL, INDEX | Thời điểm thanh toán thành công |
| 12 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, INDEX | Thời điểm khởi tạo giao dịch |
| 13 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật giao dịch gần nhất |

### 8.5 Bảng payment_webhook_logs

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh bản ghi log webhook thanh toán |
| 2 | provider_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> payment_providers(id), UNIQUE (cùng event_id) | Tham chiếu đến cổng thanh toán gửi webhook |
| 3 | transaction_id | BIGINT UNSIGNED | NULL, FOREIGN KEY -> payment_transactions(id) ON DELETE SET NULL, INDEX | Tham chiếu đến giao dịch khớp được (NULL nếu không đối soát được) |
| 4 | event_id | VARCHAR(150) | NULL, UNIQUE (cùng provider_id) | Mã sự kiện từ cổng thanh toán dùng để chống xử lý trùng lặp |
| 5 | payload | JSON | NOT NULL | Toàn bộ nội dung dữ liệu webhook nhận được |
| 6 | signature_valid | BOOLEAN | NULL | Kết quả xác thực chữ ký/token của webhook có hợp lệ hay không |
| 7 | status | ENUM('RECEIVED', 'PROCESSED', 'IGNORED', 'FAILED') | NOT NULL, DEFAULT = 'RECEIVED', INDEX | Trạng thái xử lý bản ghi webhook |
| 8 | received_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, INDEX | Thời điểm hệ thống nhận webhook |
| 9 | processed_at | DATETIME | NULL | Thời điểm hoàn tất xử lý webhook |
| 10 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo bản ghi log |
| 11 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi log gần nhất |

---

## 9. Speaking Room

### 9.1 Bảng speaking_rooms

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh duy nhất của phòng luyện nói |
| 2 | room_code | VARCHAR(20) | NOT NULL, UNIQUE | Mã phòng ngắn để người dùng tham gia phòng |
| 3 | host_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> users(id) ON DELETE CASCADE | Tham chiếu đến người dùng tạo/chủ phòng |
| 4 | topic | VARCHAR(255) | NULL | Chủ đề thảo luận của phòng luyện nói |
| 5 | max_participants | TINYINT UNSIGNED | NOT NULL, DEFAULT = 4 | Số lượng người tham gia tối đa trong phòng |
| 6 | status | ENUM('WAITING', 'ACTIVE', 'CLOSED') | NOT NULL, DEFAULT = 'WAITING', INDEX | Trạng thái hoạt động của phòng luyện nói |
| 7 | started_at | DATETIME | NULL | Thời điểm phiên luyện nói bắt đầu |
| 8 | ended_at | DATETIME | NULL | Thời điểm phòng luyện nói đóng lại |
| 9 | is_private | BOOLEAN | NOT NULL, DEFAULT = FALSE | Đánh dấu phòng riêng tư hay phòng công khai |
| 10 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, INDEX | Thời điểm tạo phòng |
| 11 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật thông tin phòng gần nhất |

### 9.2 Bảng speaking_participants

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh lượt tham gia phòng luyện nói |
| 2 | room_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> speaking_rooms(id) ON DELETE CASCADE, INDEX | Tham chiếu đến phòng luyện nói |
| 3 | user_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> users(id) ON DELETE CASCADE, INDEX | Tham chiếu đến người dùng tham gia phòng |
| 4 | role | ENUM('HOST', 'GUEST') | NOT NULL, DEFAULT = 'GUEST' | Vai trò của người dùng trong phòng (chủ phòng hoặc khách) |
| 5 | joined_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm người dùng vào phòng |
| 6 | left_at | DATETIME | NULL, INDEX | Thời điểm người dùng rời phòng (NULL nếu đang có mặt trong phòng) |
| 7 | kicked_at | DATETIME | NULL | Thời điểm bị chủ phòng mời ra khỏi phòng (nếu có) |
| 8 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo bản ghi lượt tham gia |
| 9 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật lượt tham gia gần nhất |

---

## 10. Notification

### 10.1 Bảng notifications

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh duy nhất của thông báo |
| 2 | user_id | BIGINT UNSIGNED | NOT NULL, FOREIGN KEY -> users(id) ON DELETE CASCADE, INDEX | Tham chiếu đến người dùng nhận thông báo |
| 3 | type | ENUM('POST_LIKED', 'POST_COMMENTED', 'COMMENT_REPLIED', 'BADGE_EARNED', 'SUBSCRIPTION_ACTIVATED', 'SUBSCRIPTION_EXPIRING', 'REPORT_RESOLVED') | NOT NULL | Loại sự kiện thông báo |
| 4 | title | VARCHAR(255) | NOT NULL | Nội dung tiêu đề thông báo đã render mặc định |
| 5 | params | JSON | NULL | Tham số động phục vụ đa ngôn ngữ (i18n) ở phía giao diện |
| 6 | ref_type | ENUM('POST', 'COMMENT', 'BADGE', 'SUBSCRIPTION', 'REPORT') | NULL | Loại đối tượng tham chiếu khi người dùng nhấn vào thông báo |
| 7 | ref_id | BIGINT UNSIGNED | NULL | Mã định danh đối tượng tham chiếu tương ứng |
| 8 | is_read | BOOLEAN | NOT NULL, DEFAULT = FALSE, INDEX | Trạng thái người dùng đã đọc thông báo hay chưa |
| 9 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, INDEX | Thời điểm phát sinh thông báo |
| 10 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật trạng thái thông báo gần nhất |

---

## 11. Admin Audit Log

### 11.1 Bảng admin_audit_logs

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh duy nhất bản ghi nhật ký quản trị |
| 2 | admin_id | BIGINT UNSIGNED | NOT NULL, INDEX | Mã định danh quản trị viên thực hiện thao tác |
| 3 | action | VARCHAR(50) | NOT NULL | Tên thao tác quản trị (AdminAuditAction) |
| 4 | target_type | VARCHAR(50) | NOT NULL, INDEX | Loại đối tượng chịu tác động (AdminAuditTargetType) |
| 5 | target_id | VARCHAR(64) | NULL, INDEX | Mã định danh đối tượng bị tác động |
| 6 | detail | VARCHAR(1000) | NULL | Chi tiết thao tác, lý do hoặc giá trị trước/sau thay đổi |
| 7 | ip_address | VARCHAR(45) | NULL | Địa chỉ IP thực hiện thao tác (hỗ trợ IPv4 và IPv6) |
| 8 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, INDEX | Thời điểm ghi nhận nhật ký (bảng chỉ thêm, không cập nhật) |

---

## 12. System Config

### 12.1 Bảng system_configs

| # | Thuộc tính | Loại | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| 1 | id | BIGINT UNSIGNED | NOT NULL, PRIMARY KEY, AUTO_INCREMENT | Khóa chính, định danh duy nhất của cấu hình hệ thống |
| 2 | config_key | VARCHAR(150) | NOT NULL, UNIQUE | Khóa định danh tham số cấu hình |
| 3 | config_value | TEXT | NOT NULL | Giá trị của tham số cấu hình |
| 4 | value_type | VARCHAR(20) | NOT NULL | Kiểu dữ liệu của giá trị ('STRING', 'INT', 'LONG', 'BOOLEAN', 'DECIMAL') |
| 5 | is_secret | BOOLEAN | NOT NULL, DEFAULT = FALSE | Đánh dấu cấu hình nhạy cảm cần che khi hiển thị |
| 6 | module | VARCHAR(50) | NOT NULL | Phân hệ áp dụng cấu hình ('PREMIUM', 'COMMUNITY', 'GAMIFICATION') |
| 7 | description | TEXT | NULL | Mô tả công dụng và ý nghĩa của tham số cấu hình |
| 8 | updated_by | BIGINT UNSIGNED | NULL | Mã định danh quản trị viên cập nhật cấu hình gần nhất |
| 9 | created_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP | Thời điểm tạo cấu hình |
| 10 | updated_at | DATETIME | DEFAULT = CURRENT_TIMESTAMP, ON UPDATE CURRENT_TIMESTAMP | Thời điểm cập nhật cấu hình gần nhất |
