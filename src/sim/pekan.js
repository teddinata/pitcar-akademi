// Pekan kerja: tujuh hari bertema, Senin sampai Minggu, tidak ada yang berulang. Tiap hari punya daftar mobil, kejadian, dan keadaan tim sendiri,
// supaya hari kedua tidak bisa dihafal dari hari pertama. Setelah hari ketujuh, pekan berulang.

export const HARI_PEKAN = [
  {
    tema: 'biasa', kabarTim: 'Dimas bercerita anaknya demam sejak semalam. Ia mungkin harus menjemputnya siang ini.', sasaran: { tepat: 7, rating: 4.3 }, nama: 'Senin', judul: 'Hari biasa',
    ringkas: 'Sepuluh mobil terjadwal dan satu Innova turun mesin yang menginap sejak kemarin.',
    mobil: ['A', 'B', 'C', 'D', 'H', 'E', 'F', 'I', 'K', 'G'],
    kejadian: [['part', 10], ['temuan', 11], ['izin', 12], ['comeback', 13], ['vip', 14]],
  },
  {
    tema: 'sakit', kabarTim: 'Rina mengabari lewat pesan: demamnya belum turun. Joko terlihat tegang karena pekerjaan kelistrikan hari ini jatuh ke dia.', sasaran: { tepat: 5, rating: 4.1 }, nama: 'Selasa', judul: 'Rina sakit',
    ringkas: 'Rina, mekanik senior kelistrikan, tidak masuk. Dua pekerjaan kelistrikan tetap datang hari ini.',
    sakit: ['rina'],
    mobil: ['N', 'S', 'O', 'Q', 'M', 'F', 'P', 'K', 'T'],
    kejadian: [['marah', 11], ['sop', 14]],
  },
  {
    tema: 'part', kabarTim: 'Dimas mengeluh kunci momen sering tidak ada di tempatnya. Bayu diam saja saat itu disebut.', sasaran: { tepat: 6, rating: 4.3 }, nama: 'Rabu', judul: 'Pemasok telat',
    ringkas: 'Dua mobil menunggu part dari pemasok. Lift bisa kosong di pagi hari dan menumpuk di sore hari.',
    mobil: ['A', 'B', 'C', 'R', 'H', 'I', 'K', 'L', 'G'],
    kejadian: [['part', 10], ['sop', 13]],
  },
  {
    tema: 'tenang', kabarTim: 'Anak Dimas belum sembuh betul, ia mungkin dipanggil sekolah lagi siang ini. Eko dan Bayu bertanya kapan mereka boleh memegang pekerjaan yang lebih sulit.', sasaran: { tepat: 5, rating: 4.4 }, nama: 'Kamis', judul: 'Hari tenang',
    ringkas: 'Hanya tujuh mobil di tengah pekan. Ada waktu untuk mendampingi mekanik junior, dan tidak ada alasan untuk janji yang meleset.',
    mobil: ['A', 'B', 'D', 'H', 'F', 'K', 'G'],
    kejadian: [['tolak', 10], ['izin', 12]],
  },
  {
    tema: 'jumat', kabarTim: 'Arif bercerita ada pelanggan yang suka menyelipkan uang supaya didahulukan. Ia bingung harus menolak dengan cara apa.', sasaran: { tepat: 5, rating: 4.1 }, nama: 'Jumat', judul: 'Dimas tidak masuk',
    ringkas: 'Dimas, mekanik rem dan kaki-kaki, menjaga anaknya yang dirawat. Empat pekerjaan kaki-kaki tetap datang, dua di antaranya berat.',
    sakit: ['dimas'],
    mobil: ['N', 'B', 'S', 'H', 'L', 'F', 'K', 'T', 'G'],
    kejadian: [['titip', 10], ['temuan', 11], ['comeback', 13]],
  },
  {
    tema: 'sabtu', kabarTim: 'Bayu bilang ia sering diburu-buru saat ramai, sampai ada langkah yang ia lewati. Hari ini ruang tunggu akan penuh sejak pagi.', sasaran: { tepat: 5, rating: 4.0 }, nama: 'Sabtu', judul: 'Sabtu ramai',
    ringkas: 'Libur kantor: dua belas mobil datang dan hampir semua pemiliknya menunggu di ruang tunggu sampai selesai.',
    semuaMenunggu: true,
    mobil: ['A', 'H', 'N', 'D', 'O', 'F', 'I', 'Q', 'P', 'B', 'K', 'T'],
    kejadian: [['selisih', 10], ['marah', 12], ['comeback', 14]],
  },
  {
    tema: 'minggu', kabarTim: 'Semua mekanik masuk, tetapi sudah enam hari bekerja. Joko mengingatkan bahwa hari Minggu selalu yang paling padat.', sasaran: { tepat: 5, rating: 3.9 }, nama: 'Minggu', judul: 'Puncak akhir pekan',
    ringkas: 'Hari paling ramai: tiga belas mobil untuk enam lift. Tidak semuanya bisa selesai tanpa formasi yang rapi dan kabar yang cepat ke pelanggan.',
    semuaMenunggu: true,
    mobil: ['A', 'N', 'Q', 'O', 'D', 'M', 'T', 'I', 'H', 'F', 'S', 'G', 'P'],
    kejadian: [['garansi', 11], ['vip', 13], ['sop', 15]],
  },
]

export const hariPekan = (hari) => HARI_PEKAN[(hari - 1) % HARI_PEKAN.length]
export const nomorPekan = (hari) => Math.floor((hari - 1) / HARI_PEKAN.length) + 1
export const akhirPekan = (hari) => hari % HARI_PEKAN.length === 0

// Keahlian tiap mekanik. Pekerjaan yang sesuai keahliannya selesai lebih cepat.
export const AHLI = { joko: 'mesin', rina: 'listrik', dimas: 'kaki', arif: 'mesin', bayu: 'servis', eko: 'kaki' }
export const NAMA_JENIS = { mesin: 'mesin', listrik: 'kelistrikan dan AC', kaki: 'rem dan kaki-kaki', servis: 'servis berkala' }
export const JENIS_MOBIL = { A: 'servis', B: 'kaki', C: 'kaki', D: 'listrik', H: 'servis', E: 'mesin', F: 'servis', I: 'listrik', K: 'kaki', G: 'listrik', J: 'kaki', V: 'servis' }

// Mobil di luar daftar hari Senin.
export const MOBIL_PEKAN = [
  { id: 'N', datang: 8, mobil: 'Agya', bodi: 'hatch', warna: '#d94f3d', plat: 'R 2610 AN', pemilik: 'Mbak Dewi', kerja: 'Servis berkala 10.000 km', jenis: 'servis', level: 1, jam: 1, janji: 10, tunggu: true, biaya: 550 },
  { id: 'S', datang: 8, mobil: 'Raize', bodi: 'suv', warna: '#2c6e7f', plat: 'R 9034 RS', pemilik: 'Pak Imam', kerja: 'Rem dalam sebelah, ganti master rem', jenis: 'kaki', level: 3, jam: 2, janji: 12, tunggu: false, biaya: 1650, cacat: 'Udara di saluran rem belum dibuang tuntas' },
  { id: 'O', datang: 8, mobil: 'Terios', bodi: 'suv', warna: '#6b6f76', plat: 'R 4471 OT', pemilik: 'Pak Slamet', kerja: 'Ganti V-belt dan tensioner', jenis: 'mesin', level: 2, jam: 2, janji: 12, tunggu: true, biaya: 900 },
  { id: 'Q', datang: 9, mobil: 'Yaris', bodi: 'hatch', warna: '#f0efe9', plat: 'R 3308 YQ', pemilik: 'Mas Galih', kerja: 'Ganti dua ban depan dan balancing', jenis: 'kaki', level: 1, jam: 1, janji: 11, tunggu: true, biaya: 1800 },
  { id: 'M', datang: 10, mobil: 'Alphard', bodi: 'mpv', warna: '#101216', plat: 'R 88 MA', pemilik: 'Bu Hartini', kerja: 'AC belakang tidak dingin, cek blower dan kelistrikan', jenis: 'listrik', level: 3, jam: 2, janji: 14, tunggu: false, biaya: 1900 },
  { id: 'P', datang: 11, mobil: 'Mobilio', bodi: 'mpv', warna: '#7d8894', plat: 'R 5127 PM', pemilik: 'Pak Agus', kerja: 'Lampu indikator mesin menyala, scan dan perbaiki', jenis: 'listrik', level: 3, jam: 1, janji: 14, tunggu: true, biaya: 750 },
  { id: 'T', datang: 13, mobil: 'Karimun', bodi: 'hatch', warna: '#4b7f52', plat: 'R 6790 TK', pemilik: 'Bu Marni', kerja: 'Ganti oli dan cek rem', jenis: 'servis', level: 1, jam: 1, janji: 15, tunggu: true, biaya: 380 },
  { id: 'R', datang: 8, mobil: 'Livina', bodi: 'mpv', warna: '#8a5a3c', plat: 'R 7215 RL', pemilik: 'Pak Wahyu', kerja: 'Mesin panas, ganti radiator', jenis: 'mesin', level: 3, jam: 2, janji: 15, partJam: 11, tunggu: false, biaya: 2100 },
  { id: 'L', datang: 9, mobil: 'Sigra', bodi: 'mpv', warna: '#c7b8a1', plat: 'R 1943 LS', pemilik: 'Bu Endang', kerja: 'Kopling selip, ganti kampas kopling', jenis: 'kaki', level: 3, jam: 3, janji: 16, tunggu: false, biaya: 2300 },
]

// Kasus tim dan pelanggan. Beberapa berlanjut ke langkah kedua (lanjut), seperti percakapan sungguhan.
// kesal: mekanik yang bekerja lebih lambat setelah keputusan ini. tumbuh: tambahan pengalaman untuk mekanik.
// lalai: mobil yang sedang dipegang mekanik ini membawa cacat tersembunyi. lambat: tambahan menit untuk pekerjaannya.
export const KEJADIAN_PEKAN = [
  {
    id: 'titip', judul: 'Uang supaya didahulukan', titik: 'lift',
    cerita: 'Arif mendatangi Anda sambil memegang selembar uang. Seorang pelanggan menyelipkannya supaya mobilnya dikerjakan lebih dulu dari antrean. Arif bertanya harus bagaimana.',
    opsi: [
      { key: 'A', teks: 'Kembalikan uangnya lewat SA dengan sopan, sampaikan urutan antrean dan perkiraan jam selesainya, lalu ucapkan terima kasih kepada Arif karena melapor.', nilai: { jujur: 100, tim: 100, janji: 90 }, tumbuh: { arif: 1 }, hasil: 'Uangnya dikembalikan. Pelanggan itu mendapat perkiraan jam yang jelas, dan Arif terlihat lega.' },
      { key: 'B', teks: 'Terima saja dan dahulukan mobilnya. Pelanggan lain tidak akan tahu.', nilai: { jujur: 0, janji: 20, tim: 20 }, geser: -8, hasil: 'Mobil itu naik lebih dulu. Mobil lain yang sudah antre mundur semua.' },
      { key: 'C', teks: 'Biarkan Arif menyimpan uangnya, tetapi mobil tetap dikerjakan sesuai antrean.', nilai: { jujur: 25, tim: 30 }, hasil: 'Arif mengantongi uangnya. Pelanggan itu mengira mobilnya akan didahulukan.' },
      { key: 'D', teks: 'Kembalikan uangnya, lalu tegur Arif karena sempat menerimanya.', nilai: { jujur: 80, tim: 35 }, kesal: ['arif'], hasil: 'Uangnya dikembalikan. Arif menyesal sudah melapor.' },
    ],
  },
  {
    id: 'garansi', judul: 'Minta diperbaiki gratis', titik: 'serah',
    cerita: 'Bu Ratna datang ke meja serah terima: AC mobil yang diservis dua minggu lalu kembali tidak dingin, dan ia minta diperbaiki gratis. Catatan servis menunjukkan waktu itu ia menolak ganti kompresor yang sudah disarankan.',
    opsi: [
      { key: 'A', teks: 'Tunjukkan catatan servisnya dengan tenang, periksa ulang tanpa biaya, lalu jelaskan mana yang ditanggung bengkel dan mana yang tidak.', nilai: { jujur: 100, janji: 90, mutu: 90 }, hasil: 'Pemeriksaan ulang menunjukkan kompresornya memang sudah lemah. Bu Ratna setuju menggantinya dengan biaya sendiri.' },
      { key: 'B', teks: 'Perbaiki gratis seluruhnya supaya tidak ribut di depan pelanggan lain.', nilai: { jujur: 50, janji: 60 }, hasil: 'Bu Ratna pulang puas. Bengkel menanggung biaya yang bukan kesalahannya.' },
      { key: 'C', teks: 'Tolak permintaannya: sudah lewat dua minggu, dan dulu ia sendiri yang menolak saran bengkel.', nilai: { jujur: 45, janji: 20 }, ulasan: { nama: 'Bu Ratna', mobil: 'serah terima', bintang: 2, teks: 'Baru dua minggu diservis, AC rusak lagi. Saya malah disalahkan.' }, hasil: 'Bu Ratna pergi dengan kesal tanpa mobilnya diperiksa.' },
      { key: 'D', teks: 'Minta SA yang menghadapinya. Anda kembali ke area lift.', nilai: { jujur: 30, janji: 30 }, ulasan: { nama: 'Bu Ratna', mobil: 'serah terima', bintang: 2, teks: 'Saya minta bicara dengan kepala bengkel, yang datang hanya admin.' }, hasil: 'Sari mencoba menjelaskan sendirian. Bu Ratna meminta bicara dengan Anda.' },
    ],
  },
  {
    id: 'tolak', judul: 'Senior menolak mendampingi', titik: 'lift',
    cerita: 'Anda meminta Joko mengajak Bayu melihat pekerjaannya. Joko menjawab cukup keras, di depan mekanik lain: "Saya sedang dikejar jam, Pak. Kalau sambil mengajari, tidak akan selesai."',
    opsi: [
      { key: 'A', teks: 'Ajak Joko bicara berdua sebentar. Tanyakan pekerjaan mana yang membuatnya terdesak, lalu sepakati satu pekerjaan hari ini yang ia kerjakan bersama Bayu.', nilai: { tim: 100 }, tumbuh: { bayu: 1 }, lanjut: 'tolak2', hasil: 'Joko menyebut satu pekerjaan yang jamnya paling sempit. Sisanya ia bersedia berbagi.' },
      { key: 'B', teks: 'Tegur Joko saat itu juga di depan yang lain supaya semua tahu perintah Kepala Bengkel tidak ditawar.', nilai: { tim: 20 }, kesal: ['joko'], hasil: 'Joko diam dan kembali bekerja. Sepanjang hari ia tidak banyak bicara.' },
      { key: 'C', teks: 'Biarkan saja. Joko mekanik paling cepat, dan Bayu bisa belajar sendiri dari pekerjaan ringan.', nilai: { tim: 30 }, hasil: 'Bayu kembali ke pekerjaan ringan tanpa pendamping.' },
      { key: 'D', teks: 'Pindahkan tugas mendampingi ke mekanik lain tanpa membahasnya lagi dengan Joko.', nilai: { tim: 55 }, hasil: 'Bayu didampingi mekanik lain. Penolakan Joko tidak pernah dibahas.' },
    ],
  },
  {
    id: 'tolak2', judul: 'Senior menolak mendampingi', titik: 'lift', lanjutan: true,
    cerita: 'Joko menambahkan: "Jujur saja, Pak. Bulan lalu saya mengajari, lalu mobilnya telat dan saya yang ditegur." Ia menunggu jawaban Anda.',
    opsi: [
      { key: 'A', teks: 'Akui bahwa itu tidak adil. Sepakati: waktu mendampingi dihitung dalam jam janji, dan bila telat karena mengajari, Anda yang menjelaskan ke pelanggan.', nilai: { tim: 100, jujur: 100 }, tumbuh: { bayu: 1 }, hasil: 'Joko mengangguk dan memanggil Bayu ke lift-nya.' },
      { key: 'B', teks: 'Katakan bahwa itu sudah lewat dan tidak perlu diungkit. Yang penting hari ini ia mau mendampingi.', nilai: { tim: 45 }, hasil: 'Joko menurut, tetapi mendampingi seperlunya saja.' },
      { key: 'C', teks: 'Janjikan bonus khusus tiap kali ia mau mendampingi junior, walau Anda belum tahu apakah pemilik menyetujuinya.', nilai: { tim: 35, jujur: 10 }, hasil: 'Joko bersedia. Janji bonusnya belum tentu bisa Anda penuhi.' },
    ],
  },
  {
    id: 'selisih', judul: 'Dua mekanik berselisih', titik: 'lift',
    cerita: 'Suara Dimas dan Bayu terdengar sampai meja penerimaan. Dimas menuduh Bayu memakai kunci momennya lalu tidak mengembalikan ke tempatnya. Bayu bilang ia hanya disuruh cepat. Dua pelanggan di ruang tunggu menoleh.',
    opsi: [
      { key: 'A', teks: 'Hentikan dulu, minta keduanya melanjutkan pekerjaan, lalu panggil satu per satu ke belakang untuk mendengar ceritanya.', nilai: { tim: 100 }, lanjut: 'selisih2', hasil: 'Keduanya kembali bekerja. Anda mendengar dua cerita yang tidak sepenuhnya sama.' },
      { key: 'B', teks: 'Tegur Bayu di tempat. Ia yang junior, dan alat memang harus dikembalikan.', nilai: { tim: 25 }, kesal: ['bayu'], hasil: 'Bayu meminta maaf dengan wajah tertunduk. Dimas masih terlihat kesal.' },
      { key: 'C', teks: 'Suruh keduanya diam dan lanjut bekerja. Urusan pribadi diselesaikan sendiri setelah bengkel tutup.', nilai: { tim: 35 }, kesal: ['dimas', 'bayu'], hasil: 'Bengkel kembali tenang, tetapi keduanya bekerja tanpa saling bicara.' },
      { key: 'D', teks: 'Pisahkan lift keduanya untuk sisa hari ini supaya tidak bertemu.', nilai: { tim: 50 }, hasil: 'Keduanya dipisah. Penyebab selisihnya belum tersentuh.' },
    ],
  },
  {
    id: 'selisih2', judul: 'Dua mekanik berselisih', titik: 'lift', lanjutan: true,
    cerita: 'Ternyata kunci momen di bengkel hanya dua, dan satu sedang rusak. Bayu memang memakainya tanpa izin, tetapi Dimas juga sudah tiga kali menyimpannya di laci pribadinya.',
    opsi: [
      { key: 'A', teks: 'Kumpulkan keduanya: alat bersama disimpan di papan alat, bukan di laci. Minta Admin Part memesan pengganti kunci yang rusak hari ini juga.', nilai: { tim: 100, mutu: 100 }, hasil: 'Kunci momen kembali ke papan alat. Yanto memesan penggantinya.' },
      { key: 'B', teks: 'Beri peringatan tertulis untuk keduanya supaya ada efek jera.', nilai: { tim: 40 }, kesal: ['dimas'], hasil: 'Keduanya menandatangani peringatan. Kunci yang rusak belum diganti.' },
      { key: 'C', teks: 'Serahkan kunci momen ke Dimas sebagai penanggung jawab. Siapa pun yang butuh harus meminta kepadanya.', nilai: { tim: 55, mutu: 50 }, hasil: 'Dimas memegang kuncinya. Mekanik lain harus menunggu tiap kali butuh.' },
    ],
  },
  {
    id: 'sop', judul: 'Langkah SOP dilompati', titik: 'lift',
    cerita: 'Saat lewat di area lift, Anda melihat Bayu mengencangkan baut roda dengan kunci biasa, tanpa kunci momen. Ia bilang semua mekanik juga begitu kalau sedang ramai. Mobilnya hampir selesai.',
    opsi: [
      { key: 'A', teks: 'Minta Bayu mengulang pengencangan dengan kunci momen sekarang, tunjukkan angkanya di buku servis, lalu bahas di brief besok untuk semua mekanik.', nilai: { mutu: 100, tim: 100 }, lambat: { bayu: 10 }, tumbuh: { bayu: 1 }, hasil: 'Bayu mengulang pengencangan dengan kunci momen. Pekerjaannya bertambah 10 menit.' },
      { key: 'B', teks: 'Biarkan untuk kali ini karena antrean sedang padat. Ingatkan Bayu supaya lain kali memakai kunci momen.', nilai: { mutu: 10, tim: 40 }, lalai: 'bayu', hasil: 'Mobil dilanjutkan tanpa pengencangan ulang.' },
      { key: 'C', teks: 'Marahi Bayu di depan mekanik lain supaya semua kapok.', nilai: { mutu: 60, tim: 10 }, lambat: { bayu: 10 }, kesal: ['bayu'], hasil: 'Bayu mengulang pekerjaannya dengan tangan gemetar.' },
      { key: 'D', teks: 'Ambil kunci momen dan kencangkan sendiri bautnya supaya cepat beres.', nilai: { mutu: 70, tim: 30 }, hasil: 'Bautnya Anda kencangkan sendiri. Bayu tidak ikut memegang kuncinya.' },
    ],
  },
  {
    id: 'marah', judul: 'Pelanggan marah di ruang tunggu', titik: 'tunggu',
    cerita: 'Seorang pelanggan berdiri dan bicara keras di ruang tunggu: sudah satu jam lebih menunggu dan tidak ada yang memberi tahu mobilnya sampai mana. Pelanggan lain ikut memperhatikan.',
    opsi: [
      { key: 'A', teks: 'Datangi, perkenalkan diri, dan dengarkan sampai selesai tanpa memotong. Setelah itu baru cek keadaan mobilnya.', nilai: { jujur: 100, janji: 100 }, lanjut: 'marah2', hasil: 'Suaranya mulai turun. Ia menunggu Anda memeriksa mobilnya.' },
      { key: 'B', teks: 'Minta SA menenangkannya. Anda tetap di area lift supaya pekerjaan tidak terganggu.', nilai: { jujur: 40, janji: 30 }, ulasan: { nama: 'Pak Gunawan', mobil: 'ruang tunggu', bintang: 2, teks: 'Satu jam menunggu tanpa kabar. Saya protes, kepala bengkelnya tidak muncul sama sekali.' }, hasil: 'Sari berusaha menenangkan. Pelanggan itu tetap berdiri.' },
      { key: 'C', teks: 'Jelaskan dari jauh bahwa semua pelanggan juga sedang menunggu dan bengkel bekerja sesuai antrean.', nilai: { jujur: 30, janji: 10 }, ulasan: { nama: 'Pak Gunawan', mobil: 'ruang tunggu', bintang: 1, teks: 'Saya bertanya baik-baik soal mobil saya, jawabannya malah disuruh sabar seperti yang lain.' }, hasil: 'Pelanggan itu duduk lagi sambil menggeleng.' },
      { key: 'D', teks: 'Tawarkan potongan harga saat itu juga supaya ia cepat tenang.', nilai: { jujur: 35, janji: 40 }, hasil: 'Ia menerima potongannya, tetapi masih belum tahu kabar mobilnya.' },
    ],
  },
  {
    id: 'marah2', judul: 'Pelanggan marah di ruang tunggu', titik: 'tunggu', lanjutan: true,
    cerita: 'Anda sudah memeriksa: mobilnya memang belum mulai dikerjakan karena lift masih penuh. Pelanggan itu bertanya langsung: "Jadi jam berapa selesainya?"',
    opsi: [
      { key: 'A', teks: 'Katakan apa adanya: mobilnya belum mulai, sebutkan jam selesai yang realistis, dan tawarkan pilihan menunggu atau diantar ke rumah.', nilai: { jujur: 100, janji: 100 }, ulasan: { nama: 'Pak Gunawan', mobil: 'ruang tunggu', bintang: 4, teks: 'Sempat kesal karena lama. Tetapi kepala bengkelnya datang sendiri, jujur soal jamnya, dan menawarkan antar.' }, hasil: 'Ia memilih menunggu dan berterima kasih karena diberi tahu.' },
      { key: 'B', teks: 'Katakan mobilnya sedang dikerjakan dan sebentar lagi selesai, supaya ia tenang dulu.', nilai: { jujur: 0, janji: 20 }, ulasan: { nama: 'Pak Gunawan', mobil: 'ruang tunggu', bintang: 1, teks: 'Dibilang sedang dikerjakan, ternyata mobil saya masih di parkiran. Saya lihat sendiri.' }, hasil: 'Ia duduk lagi. Dua puluh menit kemudian ia melihat mobilnya masih di parkiran.' },
      { key: 'C', teks: 'Sebutkan jam selesai tercepat yang mungkin, walau Anda sendiri tidak yakin bisa menepatinya.', nilai: { jujur: 40, janji: 30 }, ulasan: { nama: 'Pak Gunawan', mobil: 'ruang tunggu', bintang: 3, teks: 'Dijanjikan jam tertentu, mundur lagi. Setidaknya ada yang menjelaskan.' }, hasil: 'Ia menerima jamnya dan mulai melihat jam tangan.' },
    ],
  },
]
