# TH03 — Ứng dụng quản lý công việc bằng SQLite

Ứng dụng React Native (Expo) quản lý công việc lưu cục bộ trên thiết bị bằng `expo-sqlite`: thêm, đọc, sửa, xóa, tìm kiếm; tắt hẳn ứng dụng rồi mở lại dữ liệu vẫn còn.

https://snack.expo.dev/@tienprosieucap/th03-task-sqlite

## Trạng thái

Đã viết xong mã nguồn cho toàn bộ chức năng bên dưới. Phần chạy thử trên điện thoại thật đang để **CHƯA THỬ** (em tự chạy rồi điền kết quả vào bảng "Tự kiểm thử").

## Chức năng (đã hoàn thành trong code)

- Tạo bảng `tasks (id, title, completed, created_at)` bằng `CREATE TABLE IF NOT EXISTS` khi mở ứng dụng.
- **Thêm** công việc: nhập tên vào `TextInput`, bấm **Thêm** → `INSERT` vào SQLite, sau đó `SELECT` lại để hiển thị.
- **Đọc** danh sách bằng `FlatList`, mỗi dòng là component `TaskRow` (tiêu đề, trạng thái, ngày tạo).
- **Sửa** tên công việc: bấm **Sửa** → tên đưa lên ô nhập → bấm **Lưu** → `UPDATE` → tải lại danh sách.
- **Xóa** công việc: bấm **Xóa** → có hộp thoại xác nhận (Hủy / Xóa) → `DELETE` → tải lại danh sách.
- **Đánh dấu hoàn thành**: bấm ô vuông ở đầu mỗi dòng → `UPDATE completed` (1/0).
- **Tìm kiếm** theo tên công việc: truy vấn `SELECT ... WHERE title LIKE ?` (có thoát ký tự `%` và `_`), chờ 250ms sau khi ngừng gõ.
- Lọc nhanh theo trạng thái: **Tất cả / Chưa xong / Đã xong**.
- Hiển thị thống kê số công việc và số đã xong, trạng thái danh sách rỗng.
- Kiểm tra dữ liệu vào: không cho tiêu đề trống hoặc chỉ có khoảng trắng; giới hạn tối đa 200 ký tự (`maxLength` + kiểm tra trong `validateTitle`).
- Mọi câu lệnh SQL dùng tham số `?`, không ghép trực tiếp dữ liệu người dùng vào chuỗi SQL.
- Có thông báo lỗi rõ ràng khi mở CSDL hoặc thao tác SQLite thất bại.

## Công nghệ và dữ liệu

- React Native, Expo, JavaScript (`.js`).
- `expo-sqlite` (CSDL cục bộ `tasks.db`, không cần Internet).
- Bảng `tasks`:

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| `id` | INTEGER PRIMARY KEY AUTOINCREMENT | Mã công việc |
| `title` | TEXT NOT NULL | Tên công việc |
| `completed` | INTEGER NOT NULL DEFAULT 0 | 1 = đã xong, 0 = chưa xong |
| `created_at` | TEXT NOT NULL | Thời điểm tạo (ISO 8601) |

## Cấu trúc thư mục

```
th03-task-sqlite/
├── App.js
├── index.js
├── app.json
├── package.json
├── README.md
└── src/
    ├── db/
    │   └── tasksDb.js
    └── components/
        └── TaskRow.js
```

## Cách chạy

```bash
npm install
npx expo start
```

Nếu muốn cài lại đúng bản `expo-sqlite` theo bản Expo của dự án:

```bash
npx expo install expo-sqlite
```

**Môi trường đã thử:** chưa chạy trên thiết bị thật (em chạy bằng Expo Go trên Android/iOS rồi ghi vào đây, ví dụ: Android 14 + Expo Go, hoặc iOS 18 + Expo Go).

Quét mã QR bằng ứng dụng **Expo Go** trên điện thoại Android/iOS (điện thoại và máy tính cùng một mạng Wi-Fi).
Nếu khác mạng thì chạy `npx expo start --tunnel`.

Lưu ý: nên thử SQLite trên điện thoại thật (Android/iOS), không chỉ trình duyệt web.

## Tự kiểm thử

Điền kết quả thực tế sau khi chạy trên máy/điện thoại của em:

- Mở app lần đầu, CSDL tạo bảng thành công: CHƯA THỬ
- Thêm 2 công việc, danh sách hiện đúng: CHƯA THỬ
- Sửa tên công việc, danh sách cập nhật: CHƯA THỬ
- Đánh dấu hoàn thành, đổi màu/gạch ngang: CHƯA THỬ
- Xóa công việc, có hộp thoại xác nhận, danh sách cập nhật: CHƯA THỬ
- Tìm kiếm có kết quả / không có kết quả: CHƯA THỬ
- Nhập tên rỗng hoặc toàn khoảng trắng, bấm Thêm: bị chặn, hiện thông báo: CHƯA THỬ
- Thêm vài công việc → thoát hẳn app (vuốt khỏi đa nhiệm) → mở lại: dữ liệu vẫn còn: CHƯA THỬ
- Lọc "Chưa xong" / "Đã xong": CHƯA THỬ

## Ghi chú thực hành với PLAI

- PC1: phân tích yêu cầu TH03 (bảng `tasks`, CRUD, tìm kiếm, lưu bền vững).
- PC2: lập phương án tách `src/db/tasksDb.js` và `src/components/TaskRow.js`, luồng đọc/ghi CSDL.
- PC3: hỏi trợ lý gợi ý cách dùng `openDatabaseAsync`, `runAsync`, `getAllAsync` với tham số `?`.
- PC4: hỏi cách gỡ lỗi không cập nhật danh sách sau khi thêm/sửa/xóa → đã cho `reload()` truy vấn lại CSDL sau mỗi thao tác.
- PC5: nhờ trợ lý gợi ý kịch bản kiểm thử, tự chạy trên thiết bị và ghi kết quả vào bảng "Tự kiểm thử" bên trên.
