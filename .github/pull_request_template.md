## Ringkasan

Jelaskan perubahan yang dilakukan dan alasannya.

## Jenis perubahan

- [ ] Fitur baru
- [ ] Perbaikan bug
- [ ] Refactor / pembersihan
- [ ] Dokumentasi / aset desain
- [ ] Perubahan Android / widget

## Verifikasi

- [ ] `npm run verify`
- [ ] `cargo test --manifest-path src-tauri/Cargo.toml`
- [ ] `npm run android:apk` (wajib bila menyentuh Kotlin, Android, atau widget)

## Catatan

- [ ] Tidak mengubah kontrak Tauri/JNI, skema `sakku.json`, atau ID SharedPreferences tanpa persetujuan.
- [ ] Tidak menambahkan dependensi atau request jaringan baru.
- [ ] Tidak menyertakan data pribadi, keystore, atau artefak build.
