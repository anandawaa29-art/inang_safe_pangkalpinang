# INANG SAFE Pangkalpinang

Prototipe web rumah perlindungan perempuan dan anak dengan React, Tailwind CSS, Express, dan MySQL 8. Frontend dan API dijalankan pada terminal terpisah.

## Struktur

- `frontend/` — React + TypeScript + Vite + Tailwind.
  - `metadata.json`, `index.html`, `vite.config.ts`, dan `tsconfig*.json` — metadata dan konfigurasi build.
  - `src/components/` — komponen bersama, termasuk peta dan identitas aplikasi.
  - `src/pages/` — halaman sambutan, beranda, peta perlindungan, panduan aman, tentang aplikasi, donasi, laporan, profil, pelacakan, akun, dan admin.
  - `src/services/` — komunikasi API dan tipe data yang dipakai frontend.
- `backend/` — REST API Express dan file SQL instalasi awal MySQL.
  - `config/`, `controllers/`, `middlewares/`, `routes/` — konfigurasi database, handler, autentikasi, dan endpoint API.
  - `server.js` dan `app.js` — entry point serta konfigurasi Express.
  - `database/` — skema instalasi awal; `scripts/` — utilitas admin awal.

## Instalasi database satu kali

1. Pastikan MySQL 8.0+ aktif (Laragon dapat digunakan).
2. Impor `backend/database/inang_safe_pangkalpinang.sql` **satu kali** ke server MySQL. Contoh melalui terminal:

   ```powershell
   cmd /c "mysql -u root -p < backend\database\inang_safe_pangkalpinang.sql"
   ```

   Alternatif: buka file SQL tersebut di phpMyAdmin lalu pilih **Import**. Skrip membuat database jika belum ada dan tidak menyertakan akun/laporan contoh. Impor hanya pada database kosong.
   Jika database sudah dibuat dari dump SQL awal, cadangkan dahulu lalu jalankan skrip upgrade yang belum pernah diterapkan, berurutan: `upgrade_existing_database.sql`, `upgrade_profile_fields.sql`, `upgrade_public_service_points.sql`, `upgrade_donations.sql`, lalu `upgrade_report_location_description.sql` (semuanya di `backend/database/`). Upgrade hanya untuk skema lama; jangan jalankan pada database baru yang telah diimpor dari SQL final. Migrasi donasi mengubah data uji lama menjadi `CANCELLED`, bukan pembayaran berhasil.
3. Dump awal berisi akun contoh dan titik koordinat yang belum diverifikasi. Versi final sengaja tidak memasukkan akun, laporan, shelter, hotspot, atau titik layanan contoh. Tambahkan hanya data yang sudah dikonfirmasi oleh pengelola.
4. Salin `backend\.env.example` menjadi `backend\.env`, isi kredensial MySQL dan `JWT_SECRET` acak dengan panjang minimal 32 karakter.
5. Untuk memakai fitur donasi, konfigurasi kanal pembayaran dan rekening/QRIS resmi melalui pengelola di luar aplikasi. Permintaan yang dicatat aplikasi berstatus `WAITING_PAYMENT`; admin hanya boleh mengubahnya menjadi `PAID` setelah memeriksa dana masuk. Kode referensi aplikasi bukan nomor virtual account, instruksi transfer, atau bukti pembayaran. Integrasi pembayaran otomatis memerlukan penyedia resmi.
6. Buat akun admin awal secara interaktif setelah database siap:

   ```powershell
   cd backend
   npm install
   npm run create-admin
   ```

   Perintah ini menolak membuat admin kedua. Kata sandi disimpan sebagai bcrypt hash.
   Untuk mengganti kata sandi admin yang sudah ada, jalankan `npm run reset-admin`, masukkan username admin (misalnya `admin_uptd`) dan kata sandi baru minimal 12 karakter. Kata sandi dimasukkan di terminal dan tidak ditampilkan.

## Menjalankan aplikasi

Buka dua terminal terpisah dari direktori repository.

**Terminal 1 — API**

```powershell
cd backend
npm install
npm run dev
```

API: `http://localhost:4000`; health check: `http://localhost:4000/api/health`. Health check juga memastikan skema database lengkap (`schema: ready`), bukan hanya bahwa MySQL dapat dihubungi.

**Terminal 2 — frontend**

```powershell
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:5173`. Saat pengembangan, permintaan `/api` otomatis diproxy Vite ke API di `http://127.0.0.1:4000`; ini juga menghindari CORS browser saat frontend dibuka melalui IP LAN. Jika API berjalan di alamat/port lain, atur target proxy di `frontend/vite.config.ts`. Untuk frontend production yang mengakses API lintas origin secara langsung, atur `VITE_API_URL` ke URL API dan cantumkan origin frontend yang tepat di `FRONTEND_ORIGIN` pada `backend\.env` (pisahkan beberapa origin dengan koma). Setelah mengubah konfigurasi, restart server yang terkait.

## Fitur prototipe

- Pendaftaran/login warga tanpa batas jumlah akun, profil yang dapat diedit (nama, nama pengguna, nomor handphone, umur opsional, dan foto profil), pemantauan riwayat laporan akun tanpa kode, serta pelaporan anonim. Laporan anonim menampilkan ringkasan hanya setelah dikirim dan tidak dapat dibuka kembali dari riwayat. Nama pengguna tetap harus unik.
- Layar sambutan sebelum beranda, halaman Tentang INANG SAFE, serta panduan keamanan digital dan pelaporan.
- Navigasi halaman mendukung tautan hash dan tombol kembali/maju browser, termasuk pembatasan akses ke halaman akun/admin.
- Menu donasi mulai Rp1.000 dengan pilihan kanal BNI, BRI, BCA, Mandiri, atau QRIS; sistem mencatat permintaan dengan kode referensi dan status menunggu pembayaran. Admin dapat memverifikasi atau membatalkannya. Sistem tidak membuat nomor rekening/VA/QRIS dan tidak menerima pembayaran otomatis.
- Menu Pantau Laporan hanya menampilkan laporan milik akun yang sedang masuk; kategori, status, dan waktu pembaruan ditampilkan tanpa kode pelacak. Laporan anonim tidak masuk ke riwayat akun.
- Form laporan menyediakan keterangan lokasi tambahan yang opsional (maksimal 500 karakter), disimpan terpisah dari kronologi dan hanya ditampilkan di panel admin.
- Admin dapat meninjau antrean, memfilter status, melihat kronologi dan titik presisi, mengubah status dengan jejak audit, mencatat penugasan tim/shelter, dan memperbarui informasi shelter/zona.
- Menu peta membuka halaman khusus yang hanya berisi peta dan marker layanan publik di Pangkalpinang dan Belitung: DPPPAKB Kota Pangkalpinang, RSUD Depati Hamzah, Puskesmas Melintang, Puskesmas Taman Sari, Dinas Sosial/Pemberdayaan Perempuan dan Perlindungan Anak Kabupaten Belitung, Polres Belitung sektor Tanjung Pandan, dan Puskesmas Tanjung Pandan. Peta menyesuaikan tampilan agar seluruh titik yang terdaftar terlihat. Koordinat DPPPAKB Pangkalpinang serta alamat dan koordinat dinas Kabupaten Belitung diberikan pemilik proyek; fasilitas lain di Belitung bersumber dari OpenStreetMap (tautan objek tercantum di SQL). Nomor kontak belum terverifikasi dan tidak dicantumkan. Konfirmasikan alamat/pintu layanan dan kontak sebelum pemakaian nyata. Alamat rumah aman tetap dirahasiakan dan lokasi presisi laporan hanya tersedia bagi admin.
- Admin dapat menambah/menyembunyikan titik layanan publik. Masukkan hanya alamat publik dan nomor kontak yang sudah diverifikasi beserta sumber HTTPS; nomor telepon boleh dikosongkan jika belum terverifikasi. Jangan masukkan rumah aman atau tempat tinggal korban. Database tidak diisi dengan kontak rekaan.
- Tidak ada pengiriman petugas, notifikasi darurat, atau integrasi hotline otomatis. Status pada aplikasi bukan jaminan respons darurat.

## Hasil audit database terlampir

Dump awal merupakan fondasi yang sesuai untuk prototipe pemetaan: `sys_credential` mengatur role, `incident_logs` merekam laporan dan lokasi, `rescue_operations` menyimpan penugasan, `emergency_shelters` menyimpan layanan perlindungan, dan `spatial_cluster_zones` menyimpan poligon risiko. Foreign key, indeks spasial, kategori laporan, dan status penanganan sudah tersedia.

Dump awal belum siap sebagai database final aplikasi: `reporter_credential_id` wajib sehingga pelaporan anonim tidak mungkin; belum ada riwayat audit perubahan status; belum menyimpan kapasitas shelter yang sedang digunakan; skrip dump tidak membuat/memilih database; dan data akun contoh tidak aman dijadikan kredensial awal. Paket final menambahkan dukungan tersebut dan menghilangkan seluruh akun/laporan contoh. Koordinat dan hotline di dump harus diverifikasi sebelum dimasukkan ulang. Tidak ada lampiran bukti, notifikasi, atau integrasi layanan darurat otomatis pada prototipe.

## Catatan privasi dan operasional

- Batasi akses server dan database; koordinat dan kronologi laporan adalah data sangat sensitif.
- Biodata profil hanya tersedia untuk akun yang sedang masuk. Umur dan foto profil bersifat opsional; hindari mengunggah foto wajah pada perangkat yang tidak aman.
- Gunakan hanya hotline dan koordinat yang sudah dikonfirmasi, serta tinjau kebijakan retensi/penghapusan data sebelum penggunaan nyata.
- Peta dasar memakai tile OpenStreetMap dan memerlukan koneksi internet. Jangan menaruh identitas atau lokasi korban dalam data publik.
- Sebelum dipakai untuk layanan langsung, lengkapi peninjauan keamanan, kebijakan perlindungan anak/perempuan, prosedur respons petugas, backup terenkripsi, dan pengujian operasional.

## Pemeriksaan

```powershell
cd frontend
npm run build
```

Pemeriksaan sintaks API dapat dilakukan dengan:

```powershell
cd backend
node --check server.js
```
