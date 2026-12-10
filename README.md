# PROJECT 76

Chạy `npm ci` và `npm run dev` với Node.js 22.12 trở lên. Vite phục vụ giao diện. Wrangler mô phỏng Worker, D1 và R2 trên máy. Dữ liệu thử nghiệm nằm trong .wrangler/state.

## Đưa lên Cloudflare

1. Đăng nhập bằng `npx wrangler login`.
2. Chạy `npx wrangler d1 create project-76` và điền database_id nhận được vào wrangler.jsonc.
3. Chạy `npx wrangler r2 bucket create project-76-photos`.
4. Tạo bảng bằng `npx wrangler d1 execute project-76 --remote --file schema.sql`.
5. Chạy `npm run build` rồi `npx wrangler deploy`.
6. Trên mỗi thiết bị, mở địa chỉ HTTPS đã triển khai rồi đăng nhập cùng tài khoản. Trên iOS, chọn Chia sẻ → Thêm vào màn hình chính.

Dữ liệu khách lưu trong trình duyệt. Tài khoản cá nhân lưu checklist và kết quả trong D1, ảnh trong R2. Báo cáo cho phép tải Excel và sao lưu JSON.
