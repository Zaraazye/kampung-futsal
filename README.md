# Kampung Futsal — 5-a-side street futsal

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Zaraazye/kampung-futsal/rank.svg)](https://make.fun)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Zaraazye/kampung-futsal/reward.svg)](https://make.fun)

Futsal jalanan 5 lawan 5 di lapangan kampung — menangkan season 3 laga dan angkat piala. Dibuat untuk kompetisi [Make the best soccer game](https://make.fun/competitions/best-soccer-game-20261207-1600) di make.fun. Lihat bounty-nya di [make.fun/bounty/best-soccer-game-20261207-1600](https://make.fun/bounty/best-soccer-game-20261207-1600).

## Cara main

Buka `game/index.html` di browser desktop (atau jalankan `node serve.ts` lalu buka alamatnya). Tanpa network request — semua file lokal.

- **Gerak:** WASD / panah
- **Sprint:** Shift (pakai stamina)
- **Pass:** X atau klik mouse ke arah titik
- **Tembak:** tahan Spasi untuk charge, lepas untuk menendang
- **Ganti pemain:** Tab / Q (otomatis pindah ke pemain terdekat bola saat bola lepas)
- **Jeda:** P / Esc

## Isi game

- Match 5v5 lengkap: pitch, dua gawang, dua tim, bola, scoreboard, jam 02:30, match bisa berakhir
- Mode Season: 3 laga (vs RW 05, Gang Mawar, FC Lapangan), klasemen, poin, piala juara
- 3 difficulty: Santai, Pro, Legenda (tekan 1 / 2 / 3 di layar judul)
- Passing, pressing AI, stamina, charged shot, kiper loncat, throw-in, sepak pojok, tendangan gawang
- Nama pemain (Budi, Agus, Bambang, ...) — komentator menyebut pencetak gol; klasemen season tampil di layar juara
- Crowd + komentator ticker, statistik full-time, grade S / A / B / C
- Game ori — lapangan, nama tim dan komentator dibuat sendiri, bukan klon game komersial

## Lisensi

MIT — lihat `LICENSE`.
