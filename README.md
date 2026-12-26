# Petit Planet Daily Checklist

Checklist nhiệm vụ hằng ngày cho **Petit Planet** theo lộ trình **4 chặng chuẩn `gameta.gg`** (`Trên điện thoại` · `Trên hành tinh của bạn` · `Hàng Xóm của bạn` · `Nếu còn thời gian`), tích hợp **mặt 11 Hàng Xóm + 5 cư dân đảo**, **Sổ tay Quà Chuẩn Gu & Độ Thân Thiết (Lv. 1–7)**, chọn máy chủ (`Châu Á`, `Châu Âu`, `Châu Mỹ`, `TW, HK, MO`, `Tự chỉnh`) và đồng bộ đa thiết bị bằng **Mã đồng bộ** qua Upstash Redis trên Vercel. Không cần tạo tài khoản hay cấu hình OAuth.

## Deploy lên Vercel (2 bước)

### 1. Deploy dự án
```bash
npx vercel --prod
```
(Hoặc đẩy lên GitHub rồi bấm **Import** trên [vercel.com](https://vercel.com), giữ nguyên cấu hình mặc định).

### 2. Nối Upstash Redis để bật đồng bộ bằng mã
1. Mở dự án trên **Vercel Dashboard** > tab **Storage**.
2. Bấm **Create Database** > chọn **Upstash Redis** (gói miễn phí) > chọn vùng gần nhất (ví dụ Singapore) > **Create** rồi **Connect to Project**.
3. Vercel sẽ tự động thêm 2 biến môi trường `UPSTASH_REDIS_REST_URL` và `UPSTASH_REDIS_REST_TOKEN`.
4. Vào tab **Deployments** bấm **Redeploy** một lần để kích hoạt.

Xong! Mở web lên, bấm **Đồng bộ** > **Tạo mã đồng bộ mới**, rồi gửi mã hoặc link sang điện thoại là tự đồng bộ tiến độ.
