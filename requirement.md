# Smart Network Manager – BRI WiFi Automation

Buat aplikasi desktop macOS untuk mengatur perpindahan jaringan WiFi secara otomatis berdasarkan aplikasi dan tujuan koneksi.

## 1. Network Configuration

Saya memiliki dua jaringan WiFi yang sudah digunakan pada MacBook:

**WiFi Development**
- SSID: bri-digitalal-development
- Digunakan untuk Postman, internal API, database, dan kebutuhan development/testing.

**WiFi Default**
- SSID: bri-digital
- Digunakan untuk aktivitas umum, browsing, GitHub, Git, Kiro, VS Code, dan aplikasi lainnya.

Kedua SSID harus dapat diubah melalui halaman Settings.

## 2. Automatic Network Rules

| Application / Activity | Target WiFi |
|---|---|
| Postman | bri-digitalal-development |
| DBeaver | bri-digitalal-development |
| Database Connection | bri-digitalal-development |
| Internal API | bri-digitalal-development |
| Internal cURL | bri-digitalal-development |
| Git | bri-digital |
| GitHub | bri-digital |
| Chrome | bri-digital |
| Kiro | bri-digital |
| VS Code | bri-digital |
| Public API | bri-digital |
| Default Application | bri-digital |

Sediakan pengaturan untuk menambah exception berdasarkan domain, IP address, port, dan aplikasi.

## 3. Expected Behavior

### Scenario 1 – Postman

- Pengguna melakukan Send Request di Postman.
- Local proxy mendeteksi tujuan request.
- Aplikasi memeriksa routing rule.
- Otomatis berpindah ke bri-digitalal-development apabila diperlukan.
- Menunggu koneksi siap.
- Meneruskan request ke API.
- Tidak mengulang request yang sudah dikirim.

### Scenario 2 – Database

- Pengguna membuka koneksi database melalui DBeaver.
- Aplikasi memilih bri-digitalal-development melalui integrasi yang didukung atau preflight connection.
- Menunggu jaringan siap sebelum koneksi database dimulai.
- Mempertahankan jaringan selama database connection dilindungi.
- Tidak memutus koneksi database secara otomatis.

### Scenario 3 – Git

- Pengguna menjalankan git pull, push, clone, atau fetch melalui CLI wrapper atau proxy yang telah dikonfigurasi.
- Aplikasi memilih bri-digital.
- Menunggu jaringan siap.
- Melanjutkan command Git.

### Scenario 4 – Browsing

- Pengguna membuka website melalui browser.
- Gunakan bri-digital sebagai default.
- Jangan berpindah jaringan apabila masih terdapat protected connection pada jaringan development.
- Sediakan antrean atau notifikasi apabila terjadi konflik.

## 4. Smart Network Management

Implementasikan:

- Automatic WiFi switching.
- Application-based rules.
- Domain-based rules.
- IP-based rules.
- Connection queue.
- Connection lock.
- Auto reconnect.
- Auto return to default network setelah aktivitas development selesai.
- Configurable idle timeout.
- Switching cooldown.
- Manual network override.
- Active connection protection.
- Network conflict detection.
- Network availability check.
- Connection health check.
- Emergency disable.

Jangan melakukan switching hanya karena aplikasi sedang terbuka. Prioritaskan aktivitas koneksi yang terdeteksi melalui integrasi yang didukung.

## 5. Application Integration

Gunakan metode integrasi yang benar-benar berfungsi:

- Postman: Local HTTP/HTTPS proxy.
- Git: CLI wrapper dan Git proxy configuration.
- cURL: CLI wrapper atau local proxy.
- DBeaver: preflight connection, IP routing, atau proxy yang kompatibel.
- Chrome: optional companion extension atau proxy.
- Kiro dan VS Code: proxy configuration jika didukung.

Jangan mengklaim dapat mendeteksi seluruh request aplikasi secara transparan tanpa API dan permission yang diperlukan.

## 6. User Interface

Buat UI modern dengan dark mode, purple-blue gradient, dan midnight navy background.

Sediakan:

- Dashboard.
- Network Profiles.
- Application Rules.
- Domain & IP Rules.
- Active Connections.
- Activity Logs.
- Diagnostics.
- Settings.
- macOS Menu Bar.

Dashboard harus menampilkan jaringan aktif, status koneksi, aplikasi yang sedang menggunakan jaringan, dan riwayat perpindahan WiFi.

Tambahkan tiga mode:

- AUTO: Memilih jaringan berdasarkan rules.
- DEVELOPMENT: Mengunci jaringan bri-digitalal-development.
- DEFAULT: Mengunci jaringan bri-digital.

## 7. Technical Stack

- Electron.
- React.
- TypeScript.
- Tailwind CSS.
- Node.js.
- Swift Native Helper.
- macOS CoreWLAN.
- Local HTTP/HTTPS Proxy.
- SQLite.
- Chrome Native Messaging jika diperlukan.

Periksa versi macOS, tipe authentication WiFi, permission, dan kompatibilitas CoreWLAN sebelum implementasi.

Gunakan profil jaringan yang sudah dikonfigurasi secara sah di macOS. Jangan menyimpan password atau mengambil kredensial perusahaan tanpa izin.

## 8. Security

- Seluruh aplikasi berjalan secara lokal.
- Tidak menggunakan cloud.
- Tidak menggunakan API berbayar.
- Tidak menyimpan password WiFi.
- Tidak menyimpan API token.
- Tidak menyimpan request body.
- Tidak menyimpan database credentials.
- Tidak melakukan HTTPS interception.
- Tidak melewati firewall, VPN, MDM, atau kebijakan keamanan perusahaan.
- Tidak menghubungkan atau menjembatani kedua jaringan perusahaan tanpa persetujuan IT.
- Meminta konfirmasi sebelum mengubah konfigurasi jaringan sistem.
- Tidak mengulang transaksi pembayaran secara otomatis.

## 9. Limitations

Apabila MacBook hanya memiliki satu WiFi adapter, gunakan Automatic WiFi Switching.

Jangan mengklaim kedua WiFi dapat digunakan bersamaan dengan satu adapter.

Apabila terdapat dua network interface aktif dan konfigurasi diizinkan oleh IT, sediakan optional Dual Network Routing agar kedua jaringan dapat digunakan bersamaan.

Jika jaringan menggunakan Enterprise Authentication atau MDM dan perpindahan otomatis tidak didukung, tampilkan informasi keterbatasan secara jelas.

## 10. Deliverables

Buat project lengkap di workspace:

- Full source code.
- Functional desktop application.
- macOS menu bar application.
- Native networking helper.
- Local proxy.
- CLI tools.
- Automated tests.
- Installer.
- Uninstaller.
- macOS .app build.
- README.md.
- Installation guide.
- Troubleshooting guide.

Mulai dari environment checking, architecture, implementation plan, kemudian langsung implementasikan project.

Prioritaskan fitur WiFi switching, Postman, DBeaver, Git, dan cURL.

Pastikan aplikasi benar-benar berfungsi, bukan sekadar UI prototype. Jalankan automated testing menggunakan mock network terlebih dahulu. Minta persetujuan sebelum melakukan pengujian pada jaringan WiFi asli.

Seluruh fitur utama harus gratis dan tidak membutuhkan subscription.
