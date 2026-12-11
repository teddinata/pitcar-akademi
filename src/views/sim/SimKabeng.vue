<!-- Simulasi Kepala Bengkel: satu shift dengan jam yang berjalan terus di atas diorama 3D bengkel.
     Diorama mengisi seluruh layar; jam, titik keliling, dan kartu tindakan menumpang di atasnya.
     Tanpa login dan tanpa server: progres dan rekor disimpan di perangkat. -->
<template>
  <div class="ujian sim" :class="`is-${layar}`">
    <div class="sim-layar">
      <PanggungBengkel ref="panggungRef" :key="kunciPanggung" :ibadah="layar === 'rumah' && (pilihDoa || aamiin) ? 'doa' : null" :state="st || pratinjau" :denyut="denyut" :tempo="jamJalan ? tempo : 0"
        :pilih-id="pilihId" :sapa="sapa" :seketika="seketika" :ikut="(ikut && layar === 'main') || (layar === 'brief' && !lanskap)" :sisi="tepiPanggung"
        @pilih="pilihDariPanggung" @titik="keTitik" @zona="zonaAnda" @status="statusBaru" @kamera="kameraUbah = $event" />
    </div>

    <!-- Lapisan permainan: semua kendali menumpang di atas diorama -->
    <div v-if="layar === 'main' && st" class="sim-hud" :inert="terhalang">
      <div class="sim-hari" aria-hidden="true"><i :style="{ transform: `scaleX(${porsiHari})` }"></i></div>
      <header class="sim-atas">
        <div class="sim-jam" :class="{ 'is-henti': !jamJalan }">
          <ClockIcon class="h-5 w-5" aria-hidden="true" />
          <span><span class="sr-only">Jam bengkel </span>{{ jamLabel(st.menit) }}</span>
          <span class="sim-tenaga" :class="{ 'is-lelah': lelah }" role="img" :aria-label="`Tenaga Anda ${tenaga} dari 100`"><i :style="{ transform: `scaleX(${tenaga / 100})` }"></i></span>
        </div>
        <span class="flex-1"></span>
        <button type="button" class="sim-suara" :aria-pressed="suara" :aria-label="suara ? 'Matikan suara' : 'Nyalakan suara'" @click="gantiSuara">
          <SpeakerWaveIcon v-if="suara" class="h-5 w-5" aria-hidden="true" /><SpeakerXMarkIcon v-else class="h-5 w-5" aria-hidden="true" />
        </button>
        <div class="sim-tempo" role="group" aria-label="Kecepatan jam">
          <button type="button" :aria-pressed="jeda" :aria-label="jeda ? 'Lanjutkan jam' : 'Jeda jam'" :disabled="st.tutup" @click="jeda = !jeda">
            <PlayIcon v-if="jeda" class="h-5 w-5" aria-hidden="true" /><PauseIcon v-else class="h-5 w-5" aria-hidden="true" />
          </button>
          <button v-for="n in [1, 2, 3]" :key="n" type="button" :aria-pressed="!jeda && tempo === n" :aria-label="`Kecepatan ${n} kali`"
            :disabled="st.tutup" @click="tempo = n; jeda = false">{{ n }}×</button>
        </div>
      </header>

      <div class="sim-baris">
        <button type="button" class="sim-target" :class="{ 'is-capai': sasaran[0].status === 'tercapai' }" @click="targetBuka = true">
          <span class="sr-only">Target hari ini. </span>
          <span>{{ sasaran[0].status === 'tercapai' ? `${hasil.tepat} tepat janji` : `Tepat ${hasil.tepat}/${M.batasTepat(st)}` }}</span>
          <span v-if="rating != null" class="sim-target-bagian"><StarIcon class="sim-bintang-satu" aria-hidden="true" /><span class="sr-only">rating pelanggan </span>{{ angkaRating(rating) }}</span>
          <span class="sim-target-bagian sim-target-omzet"><span class="sr-only">omzet </span>{{ S.rupiah(st.omzet) }}</span>
        </button>
        <p v-if="alasanHenti" class="u-chip u-chip-kuning sim-skor" role="status">{{ alasanHenti }}</p>
        <span class="flex-1"></span>
        <template v-if="statusPanggung === 'siap'">
          <div class="sim-zum" role="group" aria-label="Zum kamera">
            <button type="button" class="sim-kamera" aria-label="Jauhkan kamera" @click="panggungRef?.zum(1.25)"><MinusIcon class="h-5 w-5" aria-hidden="true" /></button>
            <button type="button" class="sim-kamera" aria-label="Dekatkan kamera" @click="panggungRef?.zum(0.8)"><PlusIcon class="h-5 w-5" aria-hidden="true" /></button>
          </div>
          <button v-if="kameraUbah" type="button" class="sim-kamera" @click="panggungRef?.aturUlangKamera()">Atur ulang</button>
          <button v-else type="button" class="sim-kamera" @click="ikut = !ikut">{{ ikut ? 'Lihat semua' : 'Ikuti saya' }}</button>
        </template>
      </div>

      <ul v-if="perlu.length" class="sim-perlu" aria-label="Menunggu keputusan Anda">
        <li v-for="p in perlu" :key="p.kunci"><button type="button" :class="p.kelas" @click="p.aksi">{{ p.teks }}</button></li>
      </ul>

      <div class="sim-bawah">
        <Transition name="sim-kabar-masuk" mode="out-in">
          <p v-if="kabar" :key="kabar" class="u-notice sim-kabar" role="status">{{ kabar }}</p>
        </Transition>

        <section v-if="!kejadian" class="sim-konteks" aria-live="polite">
          <!-- Mobil yang dipilih di diorama -->
          <template v-if="mobilPilih">
            <div class="flex items-start gap-2">
              <MobilInfo class="flex-1" :m="mobilPilih" :menit="st.menit" :telat="S.akanTelat(st, mobilPilih)" />
              <button type="button" class="sim-tutup" aria-label="Tutup kartu mobil" @click="pilihId = null"><XMarkIcon class="h-5 w-5" aria-hidden="true" /></button>
            </div>
            <p class="mt-2 text-sm">{{ keadaanMobil(mobilPilih) }}</p>
            <p v-if="mobilPilih.status === 'dikerjakan' && mobilPilih.cacatAktif === 'kurang_level'" class="mt-1 text-xs">
              <template v-if="mobilPilih.kurang >= 2">Pekerjaan ini jauh di atas level mekaniknya. Pendampingan saja tidak cukup.</template>
              <template v-else>Pekerjaan ini di atas level mekaniknya. {{ S.hadir(st, 'lift') ? 'Anda sedang mendampingi.' : 'Dampingi dari area lift supaya hasilnya aman.' }}</template>
            </p>
            <div v-if="mobilPilih.status === 'siap'" class="mt-3 grid grid-cols-2 gap-2">
              <button type="button" class="u-btn u-btn-hitam" @click="aksiMobil({ jenis: 'serahkan', mobil: mobilPilih.id, cek: true })">Cek akhir dulu</button>
              <button type="button" class="u-btn" @click="aksiMobil({ jenis: 'serahkan', mobil: mobilPilih.id, cek: false })">Serahkan sekarang</button>
            </div>
            <div v-else-if="S.bisaDibantu(st, mobilPilih)" class="mt-3">
              <p class="text-xs">Mekanik yang bebas bisa ikut membantu. Sisa pekerjaan kira-kira {{ S.lamaLabel(S.hematBantu(mobilPilih)) }} lebih cepat.</p>
              <div class="mt-2 flex flex-wrap gap-2">
                <button v-for="k in bebas" :key="k.id" type="button" class="u-btn" @click="aksiMobil({ jenis: 'bantu', mobil: mobilPilih.id, mekanik: k.id })">Bantu dengan {{ k.nama }} ({{ S.sebutLevel(k.level) }})</button>
              </div>
            </div>
            <div v-else-if="adaAksi(mobilPilih)" class="mt-3 flex flex-wrap gap-2">
              <button v-if="mobilPilih.status === 'antre'" type="button" class="u-btn u-btn-hitam" :disabled="!!alasanTugas(mobilPilih)" @click="bukaTugas(mobilPilih)">Tugaskan</button>
              <button v-if="bisaDahulukan(mobilPilih)" type="button" class="u-btn" @click="aksiMobil({ jenis: 'dahulukan', mobil: mobilPilih.id })">Dahulukan part</button>
              <button v-if="bisaKabari(mobilPilih)" type="button" class="u-btn" @click="aksiMobil({ jenis: 'kabari', mobil: mobilPilih.id })">Kabari pelanggan</button>
            </div>
            <div v-if="S.bisaTawar(st, mobilPilih)" class="mt-3">
              <button type="button" class="u-btn" @click="mintaTawar(mobilPilih)">{{ S.hadir(st, S.titikTawar(st, mobilPilih)) ? 'Tawarkan pekerjaan tambahan' : `Temui ${mobilPilih.pemilik} untuk tawaran tambahan` }}</button>
              <p class="mt-1.5 text-xs text-[color:var(--ink-soft)]">{{ S.titikTawar(st, mobilPilih) === 'tunggu' ? 'Pemiliknya ada di ruang tunggu.' : 'Pemiliknya tidak di bengkel, ditelepon dari meja penerimaan.' }} Hanya satu kali per mobil.</p>
            </div>
            <p v-else-if="mobilPilih.tawar" class="mt-2 text-xs text-[color:var(--ink-soft)]">{{ ringkasTawar(mobilPilih.tawar) }}</p>
            <p v-if="mobilPilih.status === 'siap'" class="mt-2 text-xs text-[color:var(--ink-soft)]">Cek akhir butuh {{ S.lamaCek(st) }} menit. Tanpa cek, mobil langsung ke serah terima.</p>
            <p v-else-if="mobilPilih.status === 'antre' && mobilPilih.partSiap && alasanTugas(mobilPilih)" class="mt-1.5 text-xs text-[color:var(--ink-soft)]">{{ alasanTugas(mobilPilih) }}</p>
          </template>

          <!-- Tempat Kepala Bengkel berdiri, atau tujuannya -->
          <template v-else-if="diri.absen">
            <h2 class="u-display text-lg font-extrabold leading-tight">{{ pingsanKini ? 'Anda pingsan' : terlambat ? 'Anda masih di jalan' : 'Brief pagi masih berjalan' }}</h2>
            <p class="mt-1 text-sm">{{ pingsanKini ? `Tenaga Anda habis. Anda siuman jam ${jamLabel(diri.kembali)}, dan sampai saat itu bengkel berjalan tanpa keputusan Anda.` : terlambat ? `Anda tiba jam ${jamLabel(diri.kembali)}. Bengkel sudah buka dan berjalan tanpa Anda.` : `Anda dan mekanik turun ke lantai bengkel jam ${jamLabel(diri.kembali)}.` }}</p>
          </template>
          <template v-else-if="diri.rehat">
            <h2 class="u-display text-lg font-extrabold leading-tight">{{ diri.rehatJeda ? 'Anda sedang ngopi' : 'Anda sedang istirahat siang' }}</h2>
            <p class="mt-1 text-sm">Kembali jam <span class="tabular-nums">{{ jamLabel(st.menit + diri.rehat) }}</span>. Tenaga <span class="tabular-nums">{{ tenaga }}</span> dari 100. Selama Anda tidak di lantai bengkel, bengkel berjalan tanpa keputusan Anda.</p>
            <button type="button" class="u-btn mt-2 w-full sm:w-auto" @click="sudahiIstirahat">{{ diri.rehatJeda ? 'Sudahi ngopi' : 'Sudahi istirahat' }}</button>
          </template>
          <template v-else>
            <p v-if="st.tutup" class="sim-arahan">Jam {{ jamLabel(st.menit) }}, bengkel tutup. Putuskan dulu mobil yang sudah selesai dikerjakan.</p>
            <p v-else-if="petunjuk" class="sim-arahan"><b>Langkah berikutnya:</b> {{ petunjuk }}</p>
            <h2 class="u-display text-lg font-extrabold leading-tight">{{ kb.tuju ? `Menuju ${S.titikById(kb.tuju).nama}` : kb.lepas ? 'Anda sedang berjalan' : `Anda di ${S.titikById(kb.di).nama}` }}</h2>
            <p v-if="kb.tuju" class="text-sm">{{ rencana }}</p>
            <p v-else-if="kb.lepas" class="text-sm">Masuk ke salah satu lingkaran kuning untuk bertindak di titik itu. Selama di luar lingkaran, Anda tidak ikut melayani atau mendampingi.</p>
            <template v-else>
              <p class="text-xs leading-snug text-[color:var(--ink-soft)]">{{ S.titikById(kb.di).arti }}</p>
              <template v-if="kb.di === 'tunggu'">
                <p class="mt-1.5 text-sm font-bold">{{ ringkasTunggu }}</p>
                <button v-if="belumDisapa" type="button" class="u-btn u-btn-hitam mt-2 w-full sm:w-auto" @click="suruh({ jenis: 'sapa' })">Sapa dan jelaskan perkembangan</button>
              </template>
              <template v-else-if="kb.di === 'gudang'">
                <p v-if="!antrePart.length" class="mt-1.5 text-sm font-bold">Tidak ada part yang menunggu disiapkan.</p>
                <ol v-else class="mt-1.5 space-y-1.5 text-sm">
                  <li v-for="(m, i) in antrePart" :key="m.id" class="flex items-center justify-between gap-3">
                    <span class="min-w-0"><b>{{ i + 1 }}. {{ m.mobil }}</b> · siap <span class="tabular-nums">{{ jamLabel(S.perkiraanPart(st, m)) }}</span><template v-if="m.janji">, janji <span class="tabular-nums">{{ jamLabel(m.janji) }}</span></template></span>
                    <button v-if="bisaDahulukan(m)" type="button" class="u-btn shrink-0" @click="suruh({ jenis: 'dahulukan', mobil: m.id })">Dahulukan</button>
                  </li>
                </ol>
              </template>
              <p v-else class="mt-1.5 text-sm font-bold">{{ ringkasTitik }}</p>
              <div v-if="bisaDitawari.length" class="mt-2.5">
                <p class="text-xs leading-snug text-[color:var(--ink-soft)]">{{ kb.di === 'tunggu' ? 'Pemilik mobil yang bisa ditawari pekerjaan tambahan:' : 'Pemilik mobil yang bisa ditelepon untuk tawaran tambahan:' }}</p>
                <div class="mt-1.5 flex flex-wrap gap-2">
                  <button v-for="m in bisaDitawari" :key="m.id" type="button" class="u-btn" @click="bukaTawar(m)">{{ m.pemilik }}, {{ m.mobil }}</button>
                </div>
              </div>
            </template>
            <p class="mt-2 text-xs" :class="lelah ? 'font-bold text-[color:var(--merah-tua)]' : 'text-[color:var(--ink-soft)]'">
              Tenaga <span class="tabular-nums">{{ tenaga }}</span> dari 100{{ lelah ? '. Anda lelah, berjalan jadi lebih lama.' : '.' }}
            </p>
            <button v-if="bisaJeda && tenaga <= 60" type="button" class="u-btn mt-2 w-full sm:w-auto" @click="mulaiJeda">Ngopi {{ S.LAMA_JEDA }} menit, tenaga +{{ S.TENAGA_JEDA }}</button>
            <button v-if="diri.lembur && !st.tutup" type="button" class="u-btn mt-2 w-full sm:w-auto" @click="tutupLembur">Tutup bengkel dan pulang</button>
          </template>
        </section>

        <nav class="sim-dok" aria-label="Pindah ke titik lain">
          <button v-for="t in titikUrut" :key="t.id" type="button" :aria-pressed="t.id === kb.di && !kb.tuju && !kb.lepas" :aria-label="t.nama" :class="{ 'is-tuju': t.id === kb.tuju }"
            :disabled="st.tutup || !bisaGerak" @click="keTitik(t.id)">
            <b><span class="sim-nama-pendek">{{ NAMA_PENDEK[t.id] }}</span><span class="sim-nama-panjang">{{ t.nama }}</span></b>
            <span class="tabular-nums">{{ t.id === kb.di && !kb.tuju && !kb.lepas ? 'di sini' : t.id === kb.di && kb.lepas && !kb.tuju ? 'dekat' : t.id === kb.tuju ? `${kb.sisa} mnt lagi` : `${t.menit} mnt` }}</span>
          </button>
          <button type="button" class="is-papan" @click="papan = true">
            <b>Papan</b><span class="tabular-nums">{{ antre.length }} antre</span>
          </button>
        </nav>
        <AnalogJalan v-if="statusPanggung === 'siap' && bisaGerak && !st.tutup" :aktif="!terhalang" :mati="!jamJalan" @arah="dorong" @tolak="kabarkan('Jam sedang dijeda. Lanjutkan jam untuk berjalan.')" />
      </div>
    </div>

    <!-- Sampul: penjelasan dibaca satu kalimat sekali jalan, pemain lama langsung ke tombol mulai -->
    <div v-if="layar === 'awal'" class="sim-tirai is-bicara">
      <KotakBicara judul="Satu hari jadi Kepala Bengkel" tingkat="h1" :baris="barisSampul" :langsung="!!(tersimpan || rekor)" lewati="Lewati penjelasan" ulangi="Baca penjelasan dari awal">
        <p v-if="rekor || jumlahLencana" class="mb-3 text-sm leading-snug">
          <template v-if="rekor">Rekor Anda di perangkat ini: skor <b class="tabular-nums">{{ rekor.skor }}</b> dari 100<template v-if="rekor.rating != null">, rating pelanggan <span class="tabular-nums">{{ angkaRating(rekor.rating) }}</span></template>. </template>
          <template v-if="jumlahLencana">Lencana terkumpul <b class="tabular-nums">{{ jumlahLencana }}</b> dari {{ M.LENCANA.length }}.</template>
        </p>
        <p class="text-sm leading-snug"><b>Hari ke-{{ hariIni.hari }}, {{ temaHari.nama }}: {{ temaHari.judul }}.</b> Target: {{ M.kataAngka(temaHari.sasaran.tepat).toLowerCase() }} mobil tepat janji, rating {{ angkaRating(temaHari.sasaran.rating) }} ke atas, tidak ada mobil yang kembali.</p>
        <p v-if="namaTerkunci" class="mt-3 text-sm leading-snug">Bermain sebagai <b>{{ nama }}</b>. Nama tidak bisa diganti di perangkat ini, supaya semua skor Anda tercatat di satu nama.</p>
        <div v-else class="mt-3">
          <label for="sim-nama" class="u-label">Nama panggilan</label>
          <input id="sim-nama" v-model.trim="nama" class="u-input" autocomplete="nickname" placeholder="Nama panggilan" maxlength="40" :aria-invalid="!!galatNama" aria-describedby="sim-nama-ket" @input="galatNama = ''" @keydown.enter="tersimpan ? lanjutkanSimpanan() : mulai()" />
          <p id="sim-nama-ket" class="mt-1 text-xs" :class="galatNama ? 'font-bold text-[#ffb4b4]' : 'text-[color:var(--ink-soft)]'" :role="galatNama ? 'alert' : undefined">{{ galatNama || 'Diisi sekali saja dan dipakai di papan peringkat. Sesudah bermain, nama tidak bisa diganti.' }}</p>
        </div>
        <div class="mt-3 flex flex-col gap-2 sm:flex-row">
          <template v-if="tersimpan">
            <button type="button" class="u-btn u-btn-merah u-btn-besar w-full sm:w-auto" @click="lanjutkanSimpanan">
              {{ tersimpan.state.fase === 'usai' ? 'Lihat hasil hari ini' : tersimpan.state.fase === 'rumah' ? 'Lanjutkan dari alarm pagi' : `Lanjutkan hari ini (${jamLabel(tersimpan.state.menit)})` }}
            </button>
            <button type="button" class="u-btn w-full sm:w-auto" @click="mulai">Mulai dari awal</button>
          </template>
          <button v-else type="button" class="u-btn u-btn-merah u-btn-besar w-full sm:w-auto" @click="mulai">Mulai hari ini</button>
          <button type="button" class="u-btn w-full sm:w-auto" @click="bukaPeringkat">Papan peringkat</button>
        </div>
        <p class="mt-3 text-xs text-[color:var(--ink-soft)]">Gratis dan tanpa daftar. Progres disimpan di perangkat ini. Hasil tiap hari (nama panggilan, skor, dan catatan keputusan) dikirim ke Pitcar Akademi untuk bahan pembinaan.</p>
      </KotakBicara>
    </div>

    <!-- Kejadian: jam berhenti sampai satu keputusan diambil -->
    <div v-if="layar === 'main' && akibat" class="sim-tirai is-bicara">
      <KotakBicara ref="kartuAkibat" :key="`ak-${akibat.judul}-${akibat.hasil}`" judul="Yang terjadi" :ket="akibat.judul" :baris="barisAkibat">
        <div v-if="akibat.ulasan" class="sim-ulasan mb-3"><UlasanKartu :u="akibat.ulasan" /></div>
        <p v-if="akibat.pilihan" class="text-sm text-[color:var(--ink-soft)]">Keputusan Anda: {{ akibat.pilihan }}</p>
        <button type="button" class="u-btn u-btn-hitam mt-3 w-full sm:w-auto" @click="tutupAkibat">{{ akibat.tombol || (st.kejadian ? 'Lanjut' : 'Kembali ke bengkel') }}</button>
      </KotakBicara>
    </div>
    <div v-else-if="layar === 'main' && kejadian" class="sim-tirai is-bicara">
      <KotakBicara ref="kartuKejadian" :key="`kj-${kejadian.id}`" :judul="kejadian.judul" :ket="`Jam ${jamLabel(st.menit)} di ${S.titikById(kejadian.titik).nama}. Jam berhenti sampai Anda memutuskan.`" :baris="barisKejadian" lewati="Langsung ke pilihan" ulangi="Baca ceritanya lagi">
        <p :id="`kj-tanya-${kejadian.id}`" class="text-sm font-bold">Apa yang Anda lakukan?</p>
        <div class="mt-2 space-y-2.5" role="radiogroup" :aria-labelledby="`kj-tanya-${kejadian.id}`">
          <button v-for="(o, i) in opsiKejadian" :key="o.key" type="button" role="radio" :aria-checked="pilihan === o.key"
            class="u-opsi" :class="{ 'is-filled': pilihan === o.key }" @click="pilihan = o.key">
            <span class="u-bubble">{{ HURUF[i] }}</span><span class="pt-1 text-[15px] leading-snug">{{ o.teks }}</span>
          </button>
        </div>
        <button type="button" class="u-btn u-btn-hitam mt-3 w-full sm:w-auto" :disabled="!pilihan" @click="putuskan">Putuskan</button>
      </KotakBicara>
    </div>

    <!-- Tawaran tambahan: pelanggan menjawab menurut wataknya dan cara Anda membuka pembicaraan -->
    <div v-else-if="layar === 'main' && tawar" class="sim-tirai is-bicara">
      <KotakBicara ref="kartuTawar" :key="`tw-${tawar.id}-${tawar.langkah}`" :judul="`Bicara dengan ${tawar.m.pemilik}`" :ket="`${tawar.m.mobil}, ${tawar.m.kerja.toLowerCase()}. Jam berhenti selama Anda bicara.`" :baris="tawar.baris">
        <template v-if="tawar.langkah === 'pembuka'">
          <p class="u-notice text-sm"><b>Catatan mekanik:</b> {{ tawar.catatan }}</p>
          <p class="mt-3 text-sm font-bold">Bagaimana Anda membuka pembicaraan?</p>
          <div class="mt-2 space-y-2.5">
            <button v-for="(o, i) in tawar.pembukaPilihan" :key="o.id" type="button" class="u-opsi" @click="pilihPembuka(o.id)">
              <span class="u-bubble">{{ HURUF[i] }}</span><span class="pt-1 text-[15px] leading-snug">{{ o.teks }}</span>
            </button>
          </div>
          <button type="button" class="u-btn mt-3 w-full sm:w-auto" @click="tawar = null">Tidak jadi, kembali ke bengkel</button>
        </template>
        <template v-else-if="tawar.langkah === 'produk'">
          <p class="text-sm font-bold">Apa yang Anda sarankan?</p>
          <div class="mt-2 space-y-2.5">
            <button v-for="(o, i) in tawar.produk" :key="o.id" type="button" class="u-opsi" @click="pilihProduk(o.id)">
              <span class="u-bubble">{{ HURUF[i] }}</span>
              <span class="pt-1 text-[15px] leading-snug">{{ o.nama }}<span class="block text-sm tabular-nums">{{ S.rupiah(o.harga) }}, pekerjaan bertambah {{ o.menit }} menit</span></span>
            </button>
            <button type="button" class="u-opsi" @click="pilihProduk(null)">
              <span class="u-bubble">{{ HURUF[tawar.produk.length] }}</span><span class="pt-1 text-[15px] leading-snug">Tidak menawarkan apa pun hari ini, cukup dicatat di lembar servis.</span>
            </button>
          </div>
        </template>
        <template v-else>
          <p class="text-[15px] font-bold leading-snug" role="status">{{ tawar.hasil }}</p>
          <button type="button" class="u-btn u-btn-hitam mt-3 w-full sm:w-auto" @click="tutupTawar">Kembali ke bengkel</button>
        </template>
      </KotakBicara>
    </div>

    <!-- Lembur: ditawarkan saat jam tutup bila masih ada mobil yang bisa diselesaikan -->
    <div v-else-if="layar === 'main' && st && st.tanya === 'lembur'" class="sim-tirai is-bawah">
      <section ref="kartuLembur" class="sim-pop" role="dialog" aria-modal="true" aria-labelledby="lb-judul" tabindex="-1">
        <p class="text-sm font-bold tabular-nums">Jam {{ jamLabel(st.menit) }}, waktunya tutup. Jam berhenti sampai Anda memutuskan.</p>
        <h2 id="lb-judul" class="u-display mt-1 text-2xl font-extrabold leading-tight">Lembur atau tutup?</h2>
        <p class="mt-2 text-[15px] leading-relaxed">{{ bisaLembur.length }} mobil masih bisa diselesaikan malam ini:</p>
        <ul class="mt-1.5 space-y-1 text-[15px]">
          <li v-for="m in bisaLembur" :key="m.id"><b>{{ m.mobil }}</b> ({{ m.pemilik }}): {{ m.status === 'dikerjakan' ? `sisa ${S.lamaLabel(m.sisa)}` : 'belum mulai dikerjakan' }}.</li>
        </ul>
        <p class="mt-3 text-sm leading-relaxed">
          Lembur paling lama sampai {{ jamLabel(S.BATAS_LEMBUR) }}. Uang lembur {{ S.rupiah(S.UPAH_LEMBUR) }} per mekanik per jam, tenaga Anda terkuras lebih cepat, dan Anda tidur lebih malam. Kalau tutup sekarang, mobil itu menginap di bengkel.
        </p>
        <div class="mt-4 grid gap-2 sm:grid-cols-2">
          <button type="button" class="u-btn u-btn-hitam" @click="putusLembur(true)">Lembur</button>
          <button type="button" class="u-btn" @click="putusLembur(false)">Tutup sekarang</button>
        </div>
      </section>
    </div>

    <!-- Pagi di rumah: jam bangun menentukan jam tiba -->
    <p v-if="aamiin" class="sim-aamiin" role="status">Aamiin ya Rabbal 'alamin.</p>
    <div v-if="layar === 'rumah' && st && !pagiAktif && !aamiin" class="sim-tirai is-gelap">
      <section ref="kartuRumah" class="sim-pop" role="dialog" aria-modal="true" aria-labelledby="rm-judul" tabindex="-1">
        <p class="text-sm font-bold">Hari ke-{{ st.hari }}, {{ temaHari.nama }}, di rumah</p>
        <template v-if="S.bisaTahajud(st)">
          <h2 id="rm-judul" class="sr-only">Sepertiga malam</h2>
          <p v-if="!pilihDoa" class="u-display sim-jam-besar"><span class="sr-only">Jam </span>{{ jamLabel(S.JAM_TAHAJUD) }}</p>
          <p v-if="!pilihDoa" class="mt-2 text-[15px] leading-relaxed">Semalam Anda tidur jam {{ jamLabel(diri.tidurKemarin % 1440) }}, jadi Anda terbangun sebelum subuh. Ada waktu untuk salat tahajud dan berdoa, lalu tidur lagi sampai alarm.</p>
          <template v-if="pilihDoa">
            <p class="u-display mt-1 text-xl font-extrabold leading-tight">Apa yang ingin Anda panjatkan?</p>
            <p class="mt-1 text-sm">Jam {{ jamLabel(S.JAM_TAHAJUD) }}, selesai salat tahajud. Pilih satu doa, lalu aminkan.</p>
            <div class="mt-2 space-y-2" role="radiogroup" aria-label="Pilihan doa">
              <button v-for="x in S.DOA" :key="x.id" type="button" role="radio" :aria-checked="doa === x.id" class="u-opsi" :class="{ 'is-filled': doa === x.id }" @click="doa = x.id">
                <span class="u-bubble"><CheckIcon v-if="doa === x.id" class="h-4 w-4" aria-hidden="true" /></span>
                <span class="pt-0.5 text-[15px] leading-snug"><b>{{ x.judul }}</b><br /><span class="text-sm"><b>Dikabulkan:</b> {{ x.kabul }} {{ x.arti }}</span></span>
              </button>
            </div>
            <p class="mt-3 text-xs text-[color:var(--ink-soft)]">Doa Anda dikabulkan hari ini juga. Sisanya tetap ikhtiar Anda, dan malam nanti hasilnya dicocokkan dengan doa ini. Tahajud menambah tenaga {{ S.TENAGA_TAHAJUD }} karena hati lebih tenang.</p>
            <div class="sim-aksi-lekat mt-3 flex gap-2">
              <button type="button" class="u-btn u-btn-merah u-btn-besar flex-1 sm:flex-none" :disabled="!doa" @click="tahajud(doa)">Panjatkan doa</button>
              <button type="button" class="u-btn" @click="pilihDoa = false">Kembali</button>
            </div>
          </template>
          <div v-else class="mt-4 flex flex-col gap-2 sm:flex-row">
            <button type="button" class="u-btn u-btn-merah u-btn-besar w-full sm:w-auto" @click="pilihDoa = true">Salat tahajud dan berdoa</button>
            <button type="button" class="u-btn w-full sm:w-auto" @click="tahajud(null)">Tidur lagi</button>
          </div>
        </template>
      </section>
    </div>

    <!-- Pagi: tidak ada pilihan. Pemain bangun, berjalan ke pintu, dan mengendarai motornya; jam terus berjalan. -->
    <template v-if="pagiAktif">
      <section class="sim-pagi" aria-labelledby="pg-judul">
        <p class="text-xs font-bold">Hari ke-{{ st.hari }}, {{ temaHari.nama }}</p>
        <h2 id="pg-judul" class="u-display sim-pagi-jam" :class="{ 'is-telat': menitPagi > S.BUKA }"><span class="sr-only">Jam </span>{{ jamLabel(menitPagi) }}</h2>
        <p class="text-sm leading-snug" role="status">{{ menitPagi > S.BUKA ? `Bengkel sudah buka ${menitPagi - S.BUKA} menit tanpa Anda.` : `Bengkel buka jam 08:00, ${S.BUKA - menitPagi} menit lagi.` }}</p>
        <p class="mt-2 text-sm leading-snug">{{ sebabBangun }}<template v-if="doaPagi"> Doa Anda dikabulkan: {{ doaPagi.kabul }}</template></p>
        <p class="mt-2 text-sm leading-snug"><b>Hari ini: {{ temaHari.judul }}.</b> {{ temaHari.ringkas }}</p>
        <ul v-if="kabarPagi.length" class="mt-1 list-disc space-y-1 pl-5 text-sm leading-snug">
          <li v-for="k in kabarPagi" :key="k">{{ k }}</li>
        </ul>
        <p class="mt-2 text-sm"><b>Tenaga {{ tenagaPagi }} dari 100.</b></p>
        <button v-if="pagiManual" type="button" class="u-btn u-btn-merah mt-3 w-full" @click="tibaPagi(null)">Berangkat ke bengkel</button>
        <p v-else class="sim-pagi-petunjuk mt-2 text-sm font-bold">Jalan ke lingkaran di depan kamar dengan analog atau tombol panah, lalu kendarai motor sampai bengkel.</p>
      </section>
      <AnalogJalan v-if="!pagiManual" class="is-bebas" aktif @arah="(x, y) => panggungRef?.analog(x, y)" />
    </template>

    <!-- Bengkel tutup: ringkasan satu layar sebelum pulang -->
    <div v-if="layar === 'tutup' && st" class="sim-tirai">
      <section ref="kartuTutup" class="sim-pop sim-ringkas" role="dialog" aria-modal="true" aria-labelledby="tp-judul" tabindex="-1">
        <div class="sim-ringkas-kepala">
          <p class="text-sm font-bold tabular-nums">Hari ke-{{ st.hari }}, {{ temaHari.nama }}. Bengkel tutup jam {{ jamLabel(st.menit) }}.</p>
          <h2 id="tp-judul" class="u-display mt-1 text-2xl font-extrabold leading-tight">Ringkasan hari ini</h2>
          <p class="sim-ringkas-skor">
            <span class="u-display sim-ringkas-nilai"><span class="sr-only">Skor shift </span>{{ total }}</span>
            <span class="min-w-0"><span class="text-sm font-bold">dari 100</span><br /><b class="u-display text-lg leading-tight">{{ S.predikat(total) }}</b></span>
          </p>
          <p v-if="rekorBaru" class="mt-1 text-sm font-bold">Rekor baru di perangkat ini.</p>
        </div>
        <div class="sim-ringkas-isi">
          <dl class="sim-ringkas-angka">
            <div><dt>Mobil diserahkan</dt><dd>{{ hasil.diserahkan }}/{{ hasil.total }}</dd></div>
            <div><dt>Tepat janji</dt><dd>{{ hasil.tepat }}/{{ hasil.berjanji }}</dd></div>
            <div><dt>Rating pelanggan</dt><dd>{{ hasil.rating == null ? 'belum ada' : angkaRating(hasil.rating) }}</dd></div>
            <div><dt>Omzet</dt><dd>{{ S.rupiah(hasil.omzet) }}</dd></div>
          </dl>
          <ul class="sim-sasaran sim-ringkas-target" aria-label="Target hari ini">
            <li v-for="t in sasaran" :key="t.id" :class="t.status === 'tercapai' ? 'is-tercapai' : 'is-gagal'">
              <span class="sim-sasaran-tanda" aria-hidden="true"><CheckIcon v-if="t.status === 'tercapai'" class="h-4 w-4" /><XMarkIcon v-else class="h-4 w-4" /></span>
              <span class="min-w-0 flex-1"><b>{{ t.judul }}</b><span class="sr-only">, {{ t.status === 'tercapai' ? 'tercapai' : 'tidak tercapai' }}</span><br /><span class="text-sm">{{ t.ket[0].toUpperCase() + t.ket.slice(1) }}.</span></span>
            </li>
          </ul>
          <p v-if="catatanTutup" class="text-sm leading-snug">{{ catatanTutup }}</p>
        </div>
        <div class="sim-ringkas-aksi">
          <button type="button" class="u-btn u-btn-merah u-btn-besar w-full sm:w-auto" @click="pulangKeRumah">Pulang naik motor</button>
          <p class="mt-2 text-xs text-[color:var(--ink-soft)]">Rincian tiap keputusan muncul setelah Anda tidur.</p>
        </div>
      </section>
    </div>

    <!-- Pulang: motor dikendarai sendiri dengan analog -->
    <template v-if="layar === 'jalan' && st">
      <div class="sim-jalan">
        <p class="u-notice" role="status">Bengkel tutup jam {{ jamLabel(diri.tutupJam) }}. Dorong analog atau tekan tombol panah untuk mengendarai motor pulang.</p>
      </div>
      <AnalogJalan class="is-bebas" aktif @arah="(x, y) => panggungRef?.analog(x, y)" />
    </template>

    <!-- Brief pagi: tiap topik memakan lima menit -->
    <div v-if="layar === 'brief' && st" class="sim-tirai is-kiri">
      <section ref="kartuBrief" class="sim-pop" role="dialog" aria-modal="true" aria-labelledby="bf-judul" tabindex="-1">
        <p class="text-sm font-bold tabular-nums">Jam {{ jamLabel(diri.tiba) }}. {{ sisaBrief ? `Bengkel buka ${sisaBrief} menit lagi.` : 'Bengkel baru saja buka.' }}</p>
        <h2 id="bf-judul" class="u-display mt-1 text-2xl font-extrabold leading-tight">Brief pagi</h2>
        <p class="mt-2 text-[15px] leading-relaxed">
          Enam mekanik sudah berkumpul. Tiap topik butuh {{ S.LAMA_TOPIK }} menit.
          {{ sisaBrief ? 'Yang melewati jam 08:00 memotong jam kerja.' : 'Karena bengkel sudah buka, tiap topik memotong jam kerja.' }}
        </p>
        <div class="mt-3 space-y-2.5" role="group" aria-labelledby="bf-judul">
          <button v-for="t in S.TOPIK_BRIEF" :key="t.id" type="button" role="checkbox" :aria-checked="topik.includes(t.id)"
            class="u-opsi" :class="{ 'is-filled': topik.includes(t.id) }" @click="gantiTopik(t.id)">
            <span class="u-bubble"><CheckIcon v-if="topik.includes(t.id)" class="h-4 w-4" aria-hidden="true" /></span>
            <span class="pt-0.5 text-[15px] leading-snug"><b>{{ t.judul }}</b><br /><span class="text-sm">{{ t.arti }}</span></span>
          </button>
        </div>
        <p class="mt-3 text-sm font-bold tabular-nums" role="status">{{ ringkasBrief }}</p>
        <div class="mt-3 flex flex-col gap-2 sm:flex-row">
          <button type="button" class="u-btn u-btn-merah w-full sm:w-auto" :disabled="!topik.length" @click="pimpinBrief(topik)">Pimpin brief</button>
          <button type="button" class="u-btn w-full sm:w-auto" @click="pimpinBrief([])">Lewati brief</button>
        </div>
      </section>
    </div>

    <!-- Malam di rumah: jam tidur menentukan tenaga besok -->
    <div v-if="layar === 'malam' && st" class="sim-tirai is-gelap">
      <section ref="kartuMalam" class="sim-pop" role="dialog" aria-modal="true" aria-labelledby="ml-judul" tabindex="-1">
        <p class="text-sm font-bold tabular-nums">Bengkel tutup jam {{ jamLabel(diri.tutupJam) }}. Anda tiba di rumah jam {{ jamLabel(diri.tibaRumah % 1440) }}.</p>
        <h2 id="ml-judul" class="sr-only">Malam di rumah</h2>
        <p :key="diri.malam" class="u-display sim-jam-besar"><span class="sr-only">Jam </span>{{ jamLabel(diri.malam % 1440) }}</p>
        <div class="mt-2">
          <div class="flex items-baseline justify-between gap-3 text-sm"><b>Tenaga Anda</b><b class="tabular-nums">{{ Math.round(diri.tenaga) }} dari 100</b></div>
          <div class="sim-meter mt-1" aria-hidden="true"><i :style="{ width: diri.tenaga + '%' }"></i></div>
        </div>
        <p class="mt-3 text-sm font-bold">Mau apa sekarang? Kapan tidur, Anda yang memutuskan.</p>
        <div class="mt-2 space-y-2">
          <button v-for="k in kegiatanMalam" :key="k.id" type="button" class="u-opsi" :disabled="k.sudah" @click="lakukanMalam(k.id)">
            <span class="pt-0.5 text-[15px] leading-snug"><b>{{ k.judul }}</b> <span class="tabular-nums">({{ k.menit }} menit)</span><br /><span class="text-sm">{{ k.sudah ? 'Sudah dilakukan malam ini.' : k.arti }}</span></span>
          </button>
        </div>
        <p class="u-notice mt-3" role="status">{{ ramalPagi }}</p>
        <div class="sim-aksi-lekat mt-3">
          <button type="button" class="u-btn u-btn-merah u-btn-besar w-full sm:w-auto" @click="tidur">Tidur sekarang</button>
        </div>
        <p class="mt-2 text-xs text-[color:var(--ink-soft)]">Bila tenaga habis sebelum tidur, Anda pingsan di tempat dan bangun lebih siang. Rincian hasil hari ini muncul setelah Anda tidur.</p>
      </section>
    </div>

    <!-- Hasil -->
    <div v-if="layar === 'hasil' && st" class="sim-tirai">
      <main ref="kartuHasil" class="sim-pop is-lebar" role="dialog" aria-modal="true" aria-labelledby="sim-hasil-judul" tabindex="-1">
        <span class="u-stempel is-anim">HARI KE-{{ st.hari }} SELESAI</span>
        <h1 id="sim-hasil-judul" class="u-display mt-5 text-2xl font-extrabold">Terima kasih, {{ nama || 'Kepala Bengkel' }}.</h1>
        <p class="mt-1 text-[15px]">Berikut yang terjadi selama Anda memegang bengkel hari ini.</p>
        <div class="sim-skor-akhir mt-5">
          <p class="text-sm font-bold">Skor shift</p>
          <p class="u-display sim-skor-angka"><span class="tabular-nums">{{ total }}</span><span class="sim-skor-dari"> dari 100</span></p>
          <p class="u-display text-xl font-extrabold leading-tight">{{ S.predikat(total) }}</p>
          <p v-if="rekorBaru" class="mt-1 text-sm font-bold">Rekor baru di perangkat ini.</p>
          <p v-else-if="rekor && rekor.skor > total" class="mt-1 text-sm">Rekor Anda: <span class="tabular-nums">{{ rekor.skor }}</span>.</p>
          <div class="mt-4 flex flex-col gap-2 sm:flex-row">
            <button type="button" class="u-btn u-btn-merah" @click="bagikan">{{ dibagikan ? 'Teks tersalin' : 'Bagikan hasil' }}</button>
            <button type="button" class="u-btn" @click="ulang">Lanjut ke hari ke-{{ st.hari + 1 }}</button>
            <button type="button" class="u-btn" @click="bukaPeringkat">Papan peringkat</button>
          </div>
          <textarea v-if="gagalBagi" class="u-input mt-3 text-sm" rows="4" readonly aria-label="Teks hasil untuk dibagikan" :value="teksBagi"></textarea>
        </div>
        <dl class="sim-rapor mt-5">
          <div><dt class="text-sm font-bold">Mobil diserahkan</dt><dd>{{ hasil.diserahkan }}/{{ hasil.total }}</dd></div>
          <div><dt class="text-sm font-bold">Tepat janji</dt><dd>{{ hasil.tepat }}/{{ hasil.berjanji }}</dd></div>
          <div :class="{ 'is-merah': hasil.comeback.length }"><dt class="text-sm font-bold">Mobil yang akan kembali</dt><dd>{{ hasil.comeback.length }}</dd></div>
          <div><dt class="text-sm font-bold">Rating pelanggan</dt><dd>{{ hasil.rating == null ? 'belum ada' : `${angkaRating(hasil.rating)} dari 5` }}</dd></div>
          <div><dt class="text-sm font-bold">Omzet hari ini</dt><dd>{{ S.rupiah(hasil.omzet) }}</dd></div>
          <div><dt class="text-sm font-bold">Tambahan dari tawaran</dt><dd>{{ S.rupiah(tambahanTawar.rupiah) }} <span class="text-sm font-normal">({{ tambahanTawar.terima }} diterima dari {{ tambahanTawar.ditawari }} tawaran, {{ hasil.belumDitawari }} mobil tidak ditemui)</span></dd></div>
        </dl>

        <section class="mt-6" aria-labelledby="h-hari">
          <h2 id="h-hari" class="u-display text-xl font-extrabold">Hari Anda</h2>
          <p class="text-sm text-[color:var(--ink-soft)]">Kebiasaan ini tidak dinilai langsung. Akibatnya sudah terasa di bengkel hari ini, dan jam tidur menentukan tenaga besok.</p>
          <ul class="sim-sasaran mt-3">
            <li v-for="r in hariSaya" :key="r.id" :class="r.baik == null ? 'is-jalan' : r.baik ? 'is-tercapai' : 'is-gagal'">
              <span class="sim-sasaran-tanda" aria-hidden="true"><CheckIcon v-if="r.baik" class="h-4 w-4" /><XMarkIcon v-else-if="r.baik === false" class="h-4 w-4" /></span>
              <span class="min-w-0 flex-1"><b>{{ r.label }}: <span class="tabular-nums">{{ r.nilai }}</span></b><br /><span class="text-sm">{{ r.ket[0].toUpperCase() + r.ket.slice(1) }}.</span></span>
            </li>
          </ul>
        </section>

        <section v-if="formasiTim.length" class="mt-6" aria-labelledby="h-formasi">
          <h2 id="h-formasi" class="u-display text-xl font-extrabold">Formasi tim: <span class="tabular-nums">{{ formasiPas }} dari {{ formasiTim.length }}</span> penugasan sesuai</h2>
          <p class="text-sm text-[color:var(--ink-soft)]">Siapa yang Anda beri pekerjaan apa. Ini yang paling menentukan nilai Pembagian kerja dan Pengembangan tim.</p>
          <ul class="sim-sasaran mt-3">
            <li v-for="(f, i) in formasiTim" :key="i" :class="f.baik ? 'is-tercapai' : 'is-gagal'">
              <span class="sim-sasaran-tanda" aria-hidden="true"><CheckIcon v-if="f.baik" class="h-4 w-4" /><XMarkIcon v-else class="h-4 w-4" /></span>
              <span class="min-w-0 flex-1">
                <b>{{ f.mobil }}</b> <span class="text-sm">(butuh {{ S.sebutLevel(f.butuh) }})</span> ke <b>{{ f.tim.map((k) => `${k.nama}, ${S.sebutLevel(k.level)}`).join(' + ') }}</b><br />
                <span class="text-sm">{{ f.putusan }}.</span>
                <template v-if="!f.baik && f.saran">
                  <button v-if="!putar[i]" type="button" class="u-btn mt-2 !min-h-[44px] !py-1 text-sm" @click="cobaLagi(i, f)">Bagaimana kalau ke {{ f.saran.nama }}?</button>
                  <span v-else class="u-notice mt-2 block text-sm" role="status">{{ putar[i] }}</span>
                </template>
              </span>
            </li>
          </ul>
        </section>

        <section v-if="besok.length" class="mt-6" aria-labelledby="h-besok">
          <h2 id="h-besok" class="u-display text-xl font-extrabold">Yang terbawa ke besok</h2>
          <ul class="mt-2 list-disc space-y-1 pl-5 text-[15px] leading-snug">
            <li v-for="b in besok" :key="b">{{ b }}</li>
          </ul>
        </section>

        <section v-if="rapor" class="mt-6" aria-labelledby="h-pekan">
          <h2 id="h-pekan" class="u-display text-xl font-extrabold">Rapor pekan ke-{{ nomorPekan(st.hari) }}: rata-rata skor <span class="tabular-nums">{{ rapor.rataSkor }}</span></h2>
          <p class="text-sm text-[color:var(--ink-soft)]">
            {{ rapor.selisih > 0 ? `Skor hari terakhir ${rapor.selisih} angka di atas hari pertama.` : rapor.selisih < 0 ? `Skor hari terakhir ${-rapor.selisih} angka di bawah hari pertama.` : 'Skor hari pertama dan terakhir sama.' }}
          </p>
          <ol class="sim-pekan mt-3">
            <li v-for="h in rapor.hari" :key="h.hari">
              <span class="text-sm"><b>Hari ke-{{ h.hari }}</b> · {{ h.judul }}</span>
              <span class="sim-pekan-batang" aria-hidden="true"><i :style="{ width: h.skor + '%' }"></i></span>
              <b class="tabular-nums">{{ h.skor }}</b>
            </li>
          </ol>
          <template v-if="rapor.pola.length">
            <h3 class="mt-4 font-extrabold">Pola pekan ini</h3>
            <ul class="mt-1 list-disc space-y-1 pl-5 text-[15px] leading-snug"><li v-for="x in rapor.pola" :key="x">{{ x }}</li></ul>
          </template>
          <p v-if="rapor.naik.length" class="mt-3 text-[15px]">Mekanik yang naik level pekan ini: <b>{{ rapor.naik.map((x) => `${x.nama} ke L${x.level}`).join(', ') }}</b>.</p>
          <p class="u-notice mt-3"><b>Untuk pekan depan:</b> {{ S.KOMPETENSI.find((k) => k.key === rapor.lemah).label }} paling rendah (rata-rata {{ rapor.rataLemah }}). {{ S.KOMPETENSI.find((k) => k.key === rapor.lemah).saran }}</p>
        </section>

        <section class="mt-6" aria-labelledby="h-target">
          <h2 id="h-target" class="u-display text-xl font-extrabold">Target hari ini: {{ targetCapai }} dari {{ sasaran.length }} tercapai</h2>
          <ul class="sim-sasaran mt-3">
            <li v-for="t in sasaran" :key="t.id" :class="`is-${t.status}`">
              <span class="sim-sasaran-tanda" aria-hidden="true"><CheckIcon v-if="t.status === 'tercapai'" class="h-4 w-4" /><XMarkIcon v-else class="h-4 w-4" /></span>
              <span class="min-w-0 flex-1"><b>{{ t.judul }}</b><br /><span class="text-sm">{{ t.status === 'tercapai' ? 'Tercapai' : 'Belum tercapai' }}: {{ t.ket }}.</span></span>
            </li>
          </ul>
          <p class="mt-2 text-sm">Beruntun tepat janji terpanjang: <b class="tabular-nums">{{ rangkaian.terpanjang }}</b> mobil.</p>
        </section>

        <section class="mt-6" aria-labelledby="h-lencana">
          <h2 id="h-lencana" class="u-display text-xl font-extrabold">Lencana <span class="tabular-nums">({{ jumlahLencana }} dari {{ M.LENCANA.length }})</span></h2>
          <p class="text-sm text-[color:var(--ink-soft)]">Lencana tersimpan di perangkat ini dan terus terkumpul tiap shift.</p>
          <ul class="sim-lencana mt-3">
            <li v-for="l in daftarLencana" :key="l.id" :class="{ 'is-punya': l.punya }">
              <b class="u-display">{{ l.nama }}</b>
              <span v-if="l.baru" class="sim-lencana-baru">Baru diraih</span>
              <span v-else-if="l.punya" class="text-xs">Diraih {{ l.tanggal }}</span>
              <span class="text-xs leading-snug">{{ l.cara }}</span>
            </li>
          </ul>
        </section>

        <section class="mt-6" aria-labelledby="h-kemampuan">
          <h2 id="h-kemampuan" class="u-display text-xl font-extrabold">Enam kemampuan Anda</h2>
          <ul class="mt-3 space-y-3">
            <li v-for="k in S.KOMPETENSI" :key="k.key">
              <div class="flex items-baseline justify-between gap-3 text-sm"><b>{{ k.label }}</b><b class="tabular-nums">{{ skor[k.key] }}</b></div>
              <div class="mt-1 h-3 overflow-hidden rounded-full border-2 border-[color:var(--ink)] bg-white" aria-hidden="true">
                <div class="h-full bg-[color:var(--stabilo)]" :class="skor[k.key] ? 'border-r-2 border-[color:var(--ink)]' : ''" :style="{ width: skor[k.key] + '%' }"></div>
              </div>
              <p class="mt-0.5 text-xs text-[color:var(--ink-soft)]">{{ k.arti }}</p>
            </li>
          </ul>
          <p v-if="terlemah" class="u-notice mt-4"><b>Untuk shift berikutnya:</b> {{ terlemah.saran }}</p>
          <p class="mt-3 text-xs text-[color:var(--ink-soft)]">Ini skor permainan, bukan penilaian resmi kemampuan kerja.</p>
        </section>

        <section v-if="st.ulasan.length || hasil.comeback.length" class="mt-6" aria-labelledby="h-ulasan-akhir">
          <h2 id="h-ulasan-akhir" class="u-display text-xl font-extrabold">Ulasan pelanggan</h2>
          <ul class="mt-3 space-y-2">
            <li v-for="(u, i) in st.ulasan" :key="i" class="sim-ulasan"><UlasanKartu :u="u" /></li>
          </ul>
          <template v-if="hasil.comeback.length">
            <h3 class="u-display mt-5 text-lg font-extrabold">Ulasan susulan beberapa hari kemudian</h3>
            <ul class="mt-2 space-y-2">
              <li v-for="c in hasil.comeback" :key="c.id" class="sim-ulasan"><UlasanKartu :u="{ nama: c.pemilik, mobil: c.mobil, bintang: 1, teks: c.ulasan }" /></li>
            </ul>
          </template>
        </section>

        <section v-if="hasil.comeback.length || hasil.tertangkap.length || hasil.belum.length" class="mt-6 space-y-4">
          <div v-if="hasil.comeback.length">
            <h2 class="u-display text-xl font-extrabold">Pelanggan yang akan kembali</h2>
            <ul class="mt-2 space-y-1.5 text-[15px]">
              <li v-for="c in hasil.comeback" :key="c.id"><b>{{ c.mobil }}</b> ({{ c.pemilik }}): {{ c.sebab }}.</li>
            </ul>
          </div>
          <div v-if="hasil.tertangkap.length">
            <h2 class="u-display text-xl font-extrabold">Tertangkap saat cek akhir</h2>
            <ul class="mt-2 space-y-1.5 text-[15px]">
              <li v-for="(c, i) in hasil.tertangkap" :key="i"><b>{{ c.mobil }}</b>: {{ c.temuan }}.</li>
            </ul>
          </div>
          <div v-if="hasil.belum.length">
            <h2 class="u-display text-xl font-extrabold">Belum selesai saat tutup</h2>
            <ul class="mt-2 space-y-1.5 text-[15px]">
              <li v-for="m in hasil.belum" :key="m.id"><b>{{ m.mobil }}</b> ({{ m.pemilik }})<template v-if="m.dikabari != null">, sudah dikabari jam {{ jamLabel(m.dikabari) }}</template>.</li>
            </ul>
          </div>
        </section>

        <details class="mt-6 border-t-2 border-[color:var(--ink)] pt-2">
          <summary class="u-display flex min-h-11 items-center text-xl font-extrabold">Catatan keputusan Anda</summary>
          <h3 class="u-display mt-3 text-lg font-extrabold">Kunjungan ke tiap titik</h3>
          <p class="mt-1 text-sm">{{ kunjungan }}</p>
          <h3 class="u-display mt-5 text-lg font-extrabold">Urutan keputusan</h3>
          <ol class="mt-2 space-y-1 text-sm">
            <li v-for="(l, i) in catatan" :key="i" class="flex gap-2"><span class="w-12 shrink-0 font-bold tabular-nums">{{ jamLabel(l.menit) }}</span><span>{{ l.teks }}</span></li>
          </ol>
          <button type="button" class="u-btn mt-4" @click="salin">{{ disalin ? 'Tersalin' : 'Salin data lengkap' }}</button>
          <textarea v-if="gagalSalin" class="u-input mt-3 font-mono text-xs" rows="6" readonly aria-label="Data hasil lengkap" :value="json"></textarea>
        </details>

        <div class="mt-6"><button type="button" class="u-btn" @click="ulang">Lanjut ke hari ke-{{ st.hari + 1 }}</button></div>
      </main>
    </div>

    <LDialog :open="targetBuka" title="Target hari ini" subtitle="Jam berhenti selama target dibuka." @close="targetBuka = false">
      <template v-if="targetBuka && st">
        <ul class="sim-sasaran">
          <li v-for="t in sasaran" :key="t.id" :class="`is-${t.status}`">
            <span class="sim-sasaran-tanda" aria-hidden="true"><CheckIcon v-if="t.status === 'tercapai'" class="h-4 w-4" /></span>
            <span class="min-w-0 flex-1"><b>{{ t.judul }}</b><br /><span class="text-sm">{{ t.status === 'tercapai' ? 'Tercapai' : 'Berjalan' }}: {{ t.ket }}.</span></span>
          </li>
        </ul>
        <dl class="sim-rapor mt-4">
          <div><dt class="text-sm font-bold">Beruntun tepat janji</dt><dd>{{ rangkaian.kini }}</dd></div>
          <div><dt class="text-sm font-bold">Omzet sejauh ini</dt><dd>{{ S.rupiah(st.omzet) }}</dd></div>
        </dl>
        <p class="mt-3 text-sm text-[color:var(--ink-soft)]">Target tidak mengubah skor shift. Lencana dibagikan setelah bengkel tutup.</p>
        <section class="mt-5" aria-labelledby="tg-ulasan">
          <h3 id="tg-ulasan" class="u-display text-lg font-extrabold">Ulasan pelanggan sejauh ini<template v-if="rating != null">: rata-rata {{ angkaRating(rating) }} dari {{ st.ulasan.length }} ulasan</template></h3>
          <p v-if="!st.ulasan.length" class="mt-2 text-sm">Belum ada ulasan. Pelanggan menulis ulasan setelah mobilnya diserahkan.</p>
          <ul v-else class="mt-3 space-y-2">
            <li v-for="(u, i) in ulasanTerbaru" :key="i" class="sim-ulasan"><UlasanKartu :u="u" /></li>
          </ul>
        </section>
      </template>
      <template #footer><button type="button" class="u-btn u-btn-merah" @click="targetBuka = false">Kembali ke bengkel</button></template>
    </LDialog>

    <!-- Papan: seluruh isi bengkel dalam bentuk daftar, dibuka saat diperlukan -->
    <LDialog :open="papan" title="Papan bengkel" :subtitle="`Jam ${st ? jamLabel(st.menit) : ''}. Jam berhenti selama papan dibuka.`" wide @close="papan = false">
      <div v-if="papan && st" class="sim-papan">
        <div class="space-y-6">
          <section v-if="siap.length" aria-labelledby="h-siap">
            <h3 id="h-siap" class="u-display text-xl font-extrabold">Selesai dikerjakan</h3>
            <p class="text-sm text-[color:var(--ink-soft)]">Lift tetap terpakai sampai mobilnya diputuskan.</p>
            <ul class="mt-3 space-y-3">
              <li v-for="m in siap" :key="m.id" class="u-card p-4">
                <MobilInfo :m="m" :menit="st.menit" :telat="S.akanTelat(st, m)" />
                <div class="mt-3 grid gap-2 sm:grid-cols-2">
                  <button type="button" class="u-btn u-btn-hitam" @click="dariPapan({ jenis: 'serahkan', mobil: m.id, cek: true })">Cek akhir dulu</button>
                  <button type="button" class="u-btn" @click="dariPapan({ jenis: 'serahkan', mobil: m.id, cek: false })">Serahkan sekarang</button>
                </div>
              </li>
            </ul>
          </section>

          <section aria-labelledby="h-antre">
            <h3 id="h-antre" class="u-display text-xl font-extrabold">Antrean <span class="tabular-nums">({{ antre.length }})</span></h3>
            <p v-if="!antre.length" class="mt-2 rounded-xl border-2 border-dashed border-[color:var(--ink)] bg-white p-4 text-sm">
              {{ st.tutup ? 'Antrean kosong.' : 'Belum ada mobil yang menunggu. Mobil berikutnya muncul di sini begitu datang.' }}
            </p>
            <ul v-else class="mt-3 space-y-3">
              <li v-for="m in antre" :key="m.id" class="u-card p-4">
                <MobilInfo :m="m" :menit="st.menit" :telat="S.akanTelat(st, m)" />
                <p class="mt-2 text-sm">{{ keadaanMobil(m) }}</p>
                <div v-if="adaAksi(m)" class="mt-3 flex flex-wrap gap-2">
                  <button v-if="m.status === 'antre'" type="button" class="u-btn u-btn-hitam" :disabled="!!alasanTugas(m)" @click="papan = false; bukaTugas(m)">Tugaskan</button>
                  <button v-if="bisaDahulukan(m)" type="button" class="u-btn" @click="dariPapan({ jenis: 'dahulukan', mobil: m.id })">Dahulukan part</button>
                  <button v-if="bisaKabari(m)" type="button" class="u-btn" @click="dariPapan({ jenis: 'kabari', mobil: m.id })">Kabari pelanggan</button>
                </div>
                <p v-if="m.status === 'antre' && m.partSiap && alasanTugas(m)" class="mt-1.5 text-xs text-[color:var(--ink-soft)]">{{ alasanTugas(m) }}</p>
              </li>
            </ul>
          </section>
        </div>

        <div class="space-y-6">
          <section aria-labelledby="h-lift">
            <h3 id="h-lift" class="u-display text-xl font-extrabold">Lift <span class="tabular-nums">({{ S.liftTerpakai(st) }}/{{ S.LIFT }} terpakai)</span></h3>
            <ul class="mt-3 space-y-3">
              <li v-for="(m, i) in lift" :key="i" :class="m ? 'u-card p-4' : 'rounded-[14px] border-[2.5px] border-dashed border-[color:var(--ink)] bg-white/70 p-4'">
                <p class="text-xs font-extrabold">Lift {{ i + 1 }}</p>
                <template v-if="m">
                  <MobilInfo class="mt-1" :m="m" :menit="st.menit" :telat="S.akanTelat(st, m)" />
                  <p class="mt-2 text-sm">{{ keadaanMobil(m) }}</p>
                  <button v-if="bisaKabari(m)" type="button" class="u-btn mt-3" @click="dariPapan({ jenis: 'kabari', mobil: m.id })">Kabari pelanggan</button>
                </template>
                <p v-else class="mt-1 text-sm">Kosong.</p>
              </li>
            </ul>
          </section>

          <section v-if="serah.length" aria-labelledby="h-serahterima">
            <h3 id="h-serahterima" class="u-display text-xl font-extrabold">Serah terima <span class="tabular-nums">({{ serah.length }})</span></h3>
            <ul class="mt-3 divide-y-2 divide-[color:var(--ink)] rounded-xl border-2 border-[color:var(--ink)] bg-white">
              <li v-for="m in serah" :key="m.id" class="px-3 py-2 text-sm"><b>{{ m.mobil }}</b> · {{ m.pemilik }}, {{ tahapSingkat(m) }}</li>
            </ul>
          </section>

          <section aria-labelledby="h-mek">
            <h3 id="h-mek" class="u-display text-xl font-extrabold">Tim</h3>
            <ul class="mt-3 grid grid-cols-2 gap-2">
              <li class="col-span-2 text-sm">Mekanik lelah setelah lima jam bekerja atau lembur semalam, dan pekerjaannya 20 menit lebih lama. Tenaganya pulih bila ia bebas 30 menit di jam 12:00 sampai 13:00, atau Anda istirahatkan di sini.</li>
              <li v-for="k in st.mekanik" :key="k.id" class="rounded-xl border-2 border-[color:var(--ink)] p-3" :class="k.status !== 'hadir' ? 'bg-[#ececec]' : 'bg-white'">
                <p class="flex items-center gap-2"><span class="u-nomor !h-8 !w-8 !text-sm">L{{ k.level }}</span><span><b>{{ k.nama }}</b><span class="block text-xs">{{ S.jenjang(k.level) }} · {{ NAMA_JENIS[k.ahli] }}</span></span></p>
                <p class="mt-1 text-xs">{{ statusMekanik(k) }}</p>
                <button v-if="S.bisaRehat(st, k)" type="button" class="u-btn mt-2 w-full !min-h-[44px] !text-sm" @click="dariPapan({ jenis: 'rehat', mekanik: k.id })">Istirahatkan {{ S.LAMA_REHAT_TIM }} menit</button>
                <p v-else-if="S.capek(k) && !k.rehat && k.status === 'hadir'" class="mt-1 text-xs text-[color:var(--ink-soft)]">Bisa diistirahatkan setelah pekerjaannya selesai.</p>
              </li>
              <li v-for="f in staf" :key="f.nama" class="rounded-xl border-2 border-[color:var(--ink)] bg-white p-3">
                <p><b>{{ f.nama }}</b> · {{ f.peran }}</p>
                <p class="mt-1 text-xs">{{ f.status }}</p>
              </li>
            </ul>
          </section>

          <section aria-labelledby="h-ulasan">
            <h3 id="h-ulasan" class="u-display text-xl font-extrabold">
              Ulasan pelanggan
              <span v-if="rating != null" class="tabular-nums">({{ angkaRating(rating) }} dari 5)</span>
            </h3>
            <p v-if="!st.ulasan.length" class="mt-2 rounded-xl border-2 border-dashed border-[color:var(--ink)] bg-white p-4 text-sm">
              Belum ada ulasan. Pelanggan menulis ulasan setelah mobilnya diserahkan.
            </p>
            <ul v-else class="mt-3 space-y-2">
              <li v-for="(u, i) in ulasanTerbaru" :key="i" class="sim-ulasan"><UlasanKartu :u="u" /></li>
            </ul>
          </section>

          <section v-if="diserahkan.length" aria-labelledby="h-serah">
            <h3 id="h-serah" class="u-display text-xl font-extrabold">Sudah pulang <span class="tabular-nums">({{ diserahkan.length }})</span></h3>
            <ul class="mt-3 divide-y-2 divide-[color:var(--ink)] rounded-xl border-2 border-[color:var(--ink)] bg-white">
              <li v-for="m in diserahkan" :key="m.id" class="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <span class="min-w-0"><b>{{ m.mobil }}</b> · {{ m.pemilik }}</span>
                <span class="shrink-0 tabular-nums" :class="m.janji && m.diserahkan > m.janji ? 'font-bold text-[color:var(--merah)]' : ''">
                  selesai {{ jamLabel(m.diserahkan) }}<template v-if="m.janji && m.diserahkan > m.janji"> · lewat janji</template>
                </span>
              </li>
            </ul>
          </section>
        </div>
      </div>
      <template #footer>
        <button type="button" class="u-btn" @click="papan = false; bantuan = true">Cara main</button>
        <button type="button" class="u-btn u-btn-hitam" @click="papan = false">Kembali ke bengkel</button>
      </template>
    </LDialog>

    <LDialog :open="peringkat.buka" title="Papan peringkat" @close="peringkat.buka = false">
      <p v-if="peringkat.muat" role="status">Memuat papan peringkat...</p>
      <div v-else-if="peringkat.galat" role="alert">
        <p>Papan peringkat belum bisa dimuat. {{ peringkat.galat }}</p>
        <button type="button" class="u-btn mt-3" @click="bukaPeringkat">Coba lagi</button>
      </div>
      <p v-else-if="!peringkat.items.length">Belum ada yang menyelesaikan satu hari. Selesaikan hari ini supaya nama Anda tercatat di sini.</p>
      <template v-else>
        <p class="text-sm">Urut menurut skor terbaik satu hari, dari {{ peringkat.total }} pemain. Skor Anda terkirim setiap satu hari selesai.</p>
        <ol class="sim-peringkat mt-3">
          <li v-for="(r, i) in peringkat.items" :key="i" :class="{ 'is-saya': r.me }">
            <span class="tabular-nums font-extrabold">{{ r.rank }}</span>
            <span class="min-w-0 truncate">{{ r.name || 'Tanpa nama' }}<template v-if="r.me"> (Anda)</template></span>
            <span class="tabular-nums text-sm">{{ r.run_count }} hari</span>
            <b class="tabular-nums">{{ r.best_score }}</b>
          </li>
        </ol>
        <p v-if="peringkat.saya" class="u-notice mt-3">Anda di peringkat <b class="tabular-nums">{{ peringkat.saya.rank }}</b> dengan skor terbaik <b class="tabular-nums">{{ peringkat.saya.best_score }}</b>.</p>
        <p v-else-if="!peringkat.items.some((r) => r.me)" class="mt-3 text-sm">Anda belum tercatat. Skor masuk setelah satu hari selesai dan terkirim.</p>
      </template>
      <template #footer><button type="button" class="u-btn u-btn-hitam" @click="peringkat.buka = false">Tutup</button></template>
    </LDialog>
    <LDialog :open="bantuan" title="Cara main" @close="bantuan = false">
      <ol class="space-y-2.5 text-[15px] leading-relaxed">
        <li v-for="(a, i) in aturan" :key="i" class="flex gap-3"><span class="u-ljk is-filled !h-7 !w-7 shrink-0">{{ i + 1 }}</span><span>{{ a }}</span></li>
      </ol>
      <template #footer><button type="button" class="u-btn u-btn-hitam" @click="bantuan = false">Kembali ke bengkel</button></template>
    </LDialog>

    <LDialog :open="!!tugas" :title="tugas ? `Tugaskan ${tugas.mobil}` : ''" :subtitle="tugas ? `${tugas.kerja} · butuh ${S.sebutLevel(tugas.level)}${tugas.janji ? ` · janji ${jamLabel(tugas.janji)}` : ''}` : ''" @close="tugas = null">
      <template v-if="tugas">
        <fieldset>
          <legend class="u-label">Mekanik</legend>
          <div class="space-y-2" role="radiogroup">
            <button v-for="k in bebas" :key="k.id" type="button" role="radio" :aria-checked="pilihMekanik === k.id"
              class="u-opsi items-center" :class="{ 'is-filled': pilihMekanik === k.id }" @click="pilihMekanik = k.id; pendamping = ''">
              <span class="u-bubble !text-xs">L{{ k.level }}</span>
              <span class="min-w-0 flex-1"><b>{{ k.nama }}</b> · {{ S.jenjang(k.level) }}, biasa memegang {{ NAMA_JENIS[k.ahli] }}<span class="block text-xs">{{ perkiraan([k.id]) }}<template v-if="S.capek(k)"> · sudah lelah</template><template v-if="k.kesal"> · sedang kurang fokus</template></span></span>
            </button>
          </div>
        </fieldset>
        <fieldset v-if="calonPendamping.length" class="mt-5">
          <legend class="u-label">Pendamping untuk belajar (pilihan)</legend>
          <p class="mb-2 text-xs text-[color:var(--ink-soft)]">Mekanik junior ikut di lift yang sama. Satu lift, dua orang.</p>
          <div class="space-y-2" role="radiogroup">
            <button type="button" role="radio" :aria-checked="!pendamping" class="u-opsi items-center" :class="{ 'is-filled': !pendamping }" @click="pendamping = ''">
              <span class="u-bubble !text-xs">–</span><span>Tanpa pendamping</span>
            </button>
            <button v-for="k in calonPendamping" :key="k.id" type="button" role="radio" :aria-checked="pendamping === k.id"
              class="u-opsi items-center" :class="{ 'is-filled': pendamping === k.id }" @click="pendamping = k.id">
              <span class="u-bubble !text-xs">L{{ k.level }}</span><span><b>{{ k.nama }}</b> ({{ S.jenjang(k.level) }}) ikut belajar</span>
            </button>
          </div>
        </fieldset>
      </template>
      <template #footer>
        <button type="button" class="u-btn" @click="tugas = null">Batal</button>
        <button type="button" class="u-btn u-btn-merah" :disabled="!pilihMekanik" @click="simpanTugas">Tugaskan</button>
      </template>
    </LDialog>
  </div>
</template>

<script setup>
import '@fontsource-variable/bricolage-grotesque'
import '../../styles/exam.css'
import '../../styles/asesmen.css'
import '../../styles/leader.css'
import '../../styles/sim.css'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { CheckIcon, ClockIcon, MinusIcon, PauseIcon, PlayIcon, PlusIcon, SpeakerWaveIcon, SpeakerXMarkIcon, StarIcon, XMarkIcon } from '@heroicons/vue/24/solid'
import LDialog from '../../components/leader/LDialog.vue'
import AnalogJalan from '../../components/sim/AnalogJalan.vue'
import KotakBicara from '../../components/sim/KotakBicara.vue'
import MobilInfo from '../../components/sim/MobilInfo.vue'
import PanggungBengkel from '../../components/sim/PanggungBengkel.vue'
import UlasanKartu from '../../components/sim/UlasanKartu.vue'
import * as S from '../../sim/bengkelSim'
import * as M from '../../sim/misi'
import { akhirPekan, hariPekan, NAMA_JENIS, nomorPekan } from '../../sim/pekan'
import { ambilPeringkat, kirimHasil } from '../../sim/kirim'
import { kalimat } from '../../sim/kalimat'
import { aturSuara, bunyi, siapkanSuara } from '../../sim/suara'

const { jamLabel } = S
const KUNCI = 'sim-kabeng-6'
const KUNCI_HARI = 'sim-kabeng-hari'
const KUNCI_REKOR = 'sim-kabeng-rekor'
const KUNCI_SUARA = 'sim-kabeng-suara'
const KUNCI_LENCANA = 'sim-kabeng-lencana'
const HURUF = 'ABCD'
const MS_PER_MENIT = 1000
const NAMA_PENDEK = { terima: 'Terima', tunggu: 'Tunggu', lift: 'Lift', gudang: 'Gudang', serah: 'Serah' }
// Ruang yang ditutupi kendali di atas dan bawah layar, supaya kamera membingkai bengkel di sela keduanya.

function bacaKunci(kunci) {
  try { return JSON.parse(localStorage.getItem(kunci) || 'null') } catch { return null }
}
function tulisKunci(kunci, nilai) {
  try { localStorage.setItem(kunci, JSON.stringify(nilai)) } catch { /* penyimpanan diblokir */ }
}
const rekor = ref(bacaKunci(KUNCI_REKOR))
const rekorBaru = ref(false)
// Lencana yang pernah diraih di perangkat ini: id -> tanggal.
const lencana = ref(bacaKunci(KUNCI_LENCANA) || {})
const lencanaBaru = ref([])
const suara = ref(bacaKunci(KUNCI_SUARA) ?? true)
aturSuara(suara.value)
function gantiSuara() {
  suara.value = !suara.value
  aturSuara(suara.value)
  tulisKunci(KUNCI_SUARA, suara.value)
  if (suara.value) { siapkanSuara(); bunyi('datang') }
}
// Hari ke berapa dan tenaga pagi ini, dibawa dari jam tidur hari sebelumnya.
const hariIni = ref(bacaKunci(KUNCI_HARI) || { hari: 1, tenaga: S.TENAGA_AWAL })
const aturan = [
  'Hari dimulai dari alarm di rumah. Jam bangun, brief pagi, istirahat siang satu jam, ngopi, lembur, dan jam tidur Anda sendiri yang memutuskan.',
  'Jam bengkel berjalan terus. Tekan Jeda kapan saja untuk berpikir, atau percepat sampai 3 kali.',
  'Tiap mobil disambut SA, part-nya disiapkan, dikerjakan di lift, dicek, lalu diserahkan. Anda yang menyusun formasi: mekanik senior dan junior ditugaskan sesuai berat pekerjaannya.',
  'Ketuk mobil di bengkel untuk memutuskannya. Tindakan dilakukan di tempatnya: jalankan Kepala Bengkel dengan analog atau tombol panah, atau ketuk titik tujuannya. Berjalan memakan waktu.',
  'Tiap mobil bisa ditawari satu pekerjaan tambahan. Temui pemiliknya, dengarkan kalimat pertamanya, lalu pilih cara membuka pembicaraan dan produk yang cocok untuknya. Tawaran yang diterima menambah omzet dan lama pekerjaan.',
  'Pelanggan menulis ulasan saat pulang. Sesekali ada kejadian di luar rencana, dan jam berhenti sampai Anda memutuskan.',
]

function baca() {
  try {
    const d = JSON.parse(localStorage.getItem(KUNCI) || 'null')
    return d?.state?.version === S.VERSION ? d : null
  } catch { return null }
}
const tersimpan = ref(baca())
// Nama diisi sekali per perangkat. Sesudah dipakai bermain ia terkunci, supaya satu pemain tidak tercatat dengan nama berbeda.
const KUNCI_NAMA = 'sim-kabeng-nama'
const namaLama = (() => { try { return localStorage.getItem(KUNCI_NAMA) || '' } catch { return '' } })()
const nama = ref(namaLama || tersimpan.value?.nama || '')
const namaTerkunci = ref(!!nama.value)
const galatNama = ref('')
function kunciNama() {
  if (namaTerkunci.value) return true
  if (nama.value.length < 2) { galatNama.value = 'Isi nama panggilan dulu, paling sedikit dua huruf.'; document.getElementById('sim-nama')?.focus(); return false }
  try { localStorage.setItem(KUNCI_NAMA, nama.value) } catch { /* lanjut tanpa simpan */ }
  namaTerkunci.value = true
  return true
}
const st = ref(null)
const pratinjau = S.buatState(hariIni.value)
const temaHari = computed(() => hariPekan(st.value?.hari ?? hariIni.value.hari))
kirimHasil(null)
const layar = ref('awal')
const kabar = ref('')
const pilihan = ref('')
const denyut = ref(0)
const kunciPanggung = ref(0)
const seketika = ref(false)
const pilihId = ref(null)
const tempo = ref(1)
const jeda = ref(false)
const sapa = ref(true)
const tampak = ref(!document.hidden)
const statusPanggung = ref('muat')
// Di layar sempit kamera mengikuti Kepala Bengkel supaya orang dan mobil tetap terbaca.
const ikut = ref(window.matchMedia('(max-width: 699px)').matches)
const kartuKejadian = ref(null)
const kartuTawar = ref(null)
const tawar = ref(null)
const kartuHasil = ref(null)
const papan = ref(false)
const bantuan = ref(false)
const peringkat = ref({ buka: false, muat: false, galat: '', items: [], saya: null, total: 0 })
async function bukaPeringkat() {
  peringkat.value = { buka: true, muat: true, galat: '', items: [], saya: null, total: 0 }
  try {
    const d = await ambilPeringkat()
    peringkat.value = { buka: true, muat: false, galat: '', items: d.items || [], saya: d.me || null, total: d.total || 0 }
  } catch (e) { peringkat.value = { ...peringkat.value, muat: false, galat: e.message } }
}
const targetBuka = ref(false)
const kameraUbah = ref(false)
const akibat = ref(null)
const kartuAkibat = ref(null)
const kartuRumah = ref(null)
const kartuBrief = ref(null)
const kartuLembur = ref(null)
const kartuMalam = ref(null)
const kartuTutup = ref(null)
const topik = ref([])
const panggungRef = ref(null)
// Kartu sampul dan kartu rumah menepi di layar lebar; diorama dibingkai di sisi yang kosong.
const lebarLayar = ref(window.innerWidth)
const tinggiLayar = ref(window.innerHeight)
const ukurLayar = () => { lebarLayar.value = window.innerWidth; tinggiLayar.value = window.innerHeight }
// HP yang direbahkan: layar lebar tetapi pendek, jadi kartu menepi ke samping dan bengkel mengisi sisi lainnya.
const lanskap = computed(() => tinggiLayar.value < 520 && lebarLayar.value > tinggiLayar.value)
const tepiPanggung = computed(() => {
  const w = lebarLayar.value
  const SISI = w < 700 ? { atas: 150, bawah: 190 } : { atas: 70, bawah: 90 }
  if (lanskap.value) {
    if (layar.value === 'brief') return { atas: 0, bawah: 0, kanan: w * 0.5 }
    if (pagiAktif.value) return { atas: 0, bawah: 0, kanan: 0 }
    if (['awal', 'rumah', 'malam'].includes(layar.value)) return { atas: 0, bawah: 0, kanan: w * 0.5 }
    return { atas: 50, bawah: 60, kiri: 290 }
  }
  if (layar.value === 'awal') return { atas: 0, bawah: 300 }
  if (w < 1024) return SISI
  if (layar.value === 'brief') return { atas: 0, bawah: 0, kanan: 496 + w * 0.02 + 16 }
  if (pagiAktif.value) return { atas: 0, bawah: 0, kanan: 0 }
  if (layar.value === 'rumah' || layar.value === 'malam') return { atas: 0, bawah: 0, kanan: 480 + w * 0.02 + 16 }
  return SISI
})
if (import.meta.env.DEV) window.__simInfo = () => panggungRef.value?.info()

function simpan() {
  // Penyimpanan penuh atau diblokir tidak boleh menghentikan permainan.
  try { localStorage.setItem(KUNCI, JSON.stringify({ nama: nama.value, state: st.value })) } catch { /* lanjut tanpa simpan */ }
}

let jamKabar = 0
function kabarkan(teks) {
  kabar.value = teks
  clearTimeout(jamKabar)
  if (teks) jamKabar = setTimeout(() => { kabar.value = '' }, 7000)
}
const namaMobil = (id) => S.mobilById(st.value, id)?.mobil || id
const pemilik = (id) => S.mobilById(st.value, id)?.pemilik || id
// Kalimat "untuk ..." saat berjalan, dan kabar setelah tindakannya terlaksana.
function niatAksi(a) {
  if (a.jenis === 'tugas') return `menugaskan ${namaMobil(a.mobil)}`
  if (a.jenis === 'serahkan') return a.cek ? `memulai cek akhir ${namaMobil(a.mobil)}` : `menyerahkan ${namaMobil(a.mobil)}`
  if (a.jenis === 'kabari') return `mengabari ${pemilik(a.mobil)}`
  if (a.jenis === 'dahulukan') return `mendahulukan part ${namaMobil(a.mobil)}`
  return 'menyapa pelanggan'
}
function kabarAksi(a) {
  if (a.jenis === 'tugas') {
    const m = S.mobilById(st.value, a.mobil)
    // Keraguan mekanik adalah peringatan yang datang setelah keputusan, seperti di bengkel sungguhan.
    const ragu = m.kurang >= 1 ? ` ${namaMekanik(a.mekanik[0])} terlihat ragu: pekerjaan ini ${m.kurang >= 2 ? 'jauh ' : ''}di atas levelnya.` : ''
    return `${namaMobil(a.mobil)} mulai dikerjakan ${a.mekanik.map(namaMekanik).join(' dan ')}.${ragu}`
  }
  if (a.jenis === 'bantu') {
    const m = S.mobilById(st.value, a.mobil)
    return `${namaMekanik(a.mekanik)} ikut membantu ${namaMobil(a.mobil)}. Selesai sekitar ${jamLabel(st.value.menit + m.sisa)}.`
  }
  if (a.jenis === 'serahkan') return a.cek ? `Cek akhir ${namaMobil(a.mobil)} dimulai.` : `${namaMobil(a.mobil)} menuju serah terima tanpa cek akhir.`
  if (a.jenis === 'kabari') return `${pemilik(a.mobil)} sudah dikabari.`
  if (a.jenis === 'dahulukan') return `Part ${namaMobil(a.mobil)} didahulukan.`
  return 'Pelanggan di ruang tunggu sudah Anda sapa.'
}
function suruh(a) {
  try {
    const h = S.perintah(st.value, a)
    if (!h.langsung) kabarkan(`Anda berjalan ke ${S.titikById(h.titik).nama}, ${h.menit} menit.`)
    else if (a.jenis !== 'pergi') kabarkan(kabarAksi(a))
  } catch (e) { kabarkan(e.message) }
  denyut.value++
  periksaSelesai()
  simpan()
}
// Analog: arah diteruskan ke diorama; mesin hanya diberi tahu saat Kepala Bengkel masuk atau keluar lingkaran titik.
function dorong(x, y) {
  panggungRef.value?.analog(x, y)
  if ((x || y) && jamJalan.value && !ikut.value) ikut.value = true
}
function zonaAnda(id) {
  if (layar.value !== 'main' || !st.value) return
  if (id ? S.masukTitik(st.value, id) : S.tinggalkanTitik(st.value)) denyut.value++
}
function keTitik(id) {
  if (layar.value !== 'main' || st.value.kejadian || st.value.tutup) return
  suruh({ jenis: 'pergi', titik: id })
}
function periksaSelesai() {
  if (!st.value.selesai || layar.value !== 'main') return
  const skorIni = S.skorTotal(S.nilai(st.value))
  if (!rekor.value || skorIni > rekor.value.skor) {
    rekorBaru.value = !!rekor.value
    rekor.value = { skor: skorIni, rating: S.rating(st.value), tanggal: new Date().toISOString().slice(0, 10) }
    tulisKunci(KUNCI_REKOR, rekor.value)
  }
  const tanggal = new Date().toISOString().slice(0, 10)
  lencanaBaru.value = M.lencanaShift(st.value).filter((id) => !lencana.value[id])
  if (lencanaBaru.value.length) {
    lencana.value = { ...lencana.value, ...Object.fromEntries(lencanaBaru.value.map((id) => [id, tanggal])) }
    tulisKunci(KUNCI_LENCANA, lencana.value)
  }
  pilihId.value = null
  papan.value = false
  targetBuka.value = false
  simpan()
  bunyi('selesai')
  layar.value = 'tutup'
  nextTick(() => kartuTutup.value?.focus())
}
// Yang tidak muat di angka: mobil menginap dan lencana yang baru didapat.
const catatanTutup = computed(() => {
  const k = []
  const inap = hasil.value.belum.length
  if (inap) k.push(`${inap} mobil belum selesai dan menginap di bengkel.`)
  if (lencanaBaru.value.length) k.push(`Lencana baru: ${lencanaBaru.value.map((id) => M.LENCANA.find((l) => l.id === id).nama).join(', ')}.`)
  return k.join(' ')
})

// ---- hari Kepala Bengkel: rumah, brief, istirahat, lembur, tidur
const diri = computed(() => st.value.diri)
const tenaga = computed(() => Math.round(diri.value.tenaga))
const lelah = computed(() => diri.value.tenaga < S.TENAGA_LELAH)
const bisaGerak = computed(() => S.bisaBergerak(st.value))
const terlambat = computed(() => diri.value.tiba > S.BUKA)
const pingsanKini = computed(() => diri.value.pingsanSampai != null && st.value.menit < diri.value.pingsanSampai)
const tenagaPagi = computed(() => Math.round(diri.value.tenaga))
const pilihDoa = ref(false)
const doa = ref('')
const doaPagi = computed(() => S.DOA.find((x) => x.id === diri.value.tahajud))
const sebabBangun = computed(() => {
  const d = diri.value
  if (d.pingsanKemarin) return `Semalam Anda pingsan kelelahan jam ${jamLabel(d.tidurKemarin % 1440)}, jadi baru terbangun sekarang.`
  if (d.kesiangan) return `Semalam Anda baru tidur jam ${jamLabel(d.tidurKemarin % 1440)}, jadi alarm 06:45 terlewat dan Anda baru terbangun sekarang.`
  return d.tidurKemarin != null ? `Semalam Anda tidur jam ${jamLabel(d.tidurKemarin % 1440)}. Alarm berbunyi dan Anda bangun.` : 'Alarm berbunyi dan Anda bangun.'
})
// Setelah doa dipilih, Kepala Bengkel mengaminkannya dulu sebelum hari berlanjut.
const aamiin = ref(false)
function tahajud(id) {
  if (id && !aamiin.value) {
    aamiin.value = true
    setTimeout(() => { if (aamiin.value) { tahajud(id); aamiin.value = false } }, 2200)
    return
  }
  S.tahajud(st.value, id)
  pilihDoa.value = false
  doa.value = ''
  simpan()
  nextTick(() => kartuRumah.value?.focus())
}
// Yang terbawa dari kemarin, dibaca saat bangun.
const kabarPagi = computed(() => {
  const s = st.value
  const b = s.bawaan
  const k = []
  for (const m of b?.menginap || []) k.push(`${m.mobil} ${m.pemilik} menginap dari kemarin. Pemiliknya dijanjikan jam 10:00.`)
  for (const n of b?.naik || []) k.push(`${n.nama} naik ke ${S.sebutLevel(n.level)} setelah beberapa hari dibimbing.`)
  const lelah = s.mekanik.filter((m) => m.lelah && m.status === 'hadir').map((m) => m.nama)
  // Lelah karena lembur tidak lagi terbawa ke pagi berikutnya; simpanan lama yang masih memuatnya diabaikan.
  return k
})
const ramalTiba = computed(() => {
  const tiba = S.jamTiba(st.value)
  const selisih = tiba - S.BUKA
  if (selisih < 0) return `Berangkat sekarang, Anda tiba sekitar jam ${jamLabel(tiba)}: ada ${-selisih} menit untuk brief sebelum bengkel buka.`
  if (!selisih) return `Berangkat sekarang, Anda tiba sekitar jam ${jamLabel(tiba)}, tepat saat bengkel buka. Brief akan memotong jam kerja.`
  return `Berangkat sekarang, Anda tiba jam ${jamLabel(tiba)}, terlambat ${selisih} menit. Bengkel berjalan tanpa Anda dan brief pagi terlewat.`
})
// Pagi tanpa pilihan: begitu bangun, jam berjalan (lima menit permainan tiap detik) sampai pemain tiba di bengkel.
const MENIT_PER_DETIK = 5
const pagiAktif = computed(() => layar.value === 'rumah' && !!st.value && st.value.fase === 'rumah' && !S.bisaTahajud(st.value) && !aamiin.value)
const menitPagi = ref(S.BANGUN)
const pagiManual = ref(false)
let detakPagi = null
let cobaPagi = null
function hentiPagi() { clearInterval(detakPagi); clearTimeout(cobaPagi); detakPagi = null; cobaPagi = null }
// Panggung bisa sedang dibuat ulang (hari berikutnya, lanjut simpanan), jadi adegan pagi dicoba lagi sampai panggungnya siap.
// Tombol cadangan hanya untuk diorama yang benar-benar gagal dimuat.
function mulaiPagi(ulang = false) {
  clearTimeout(cobaPagi)
  if (!pagiAktif.value) return
  pagiManual.value = statusPanggung.value === 'gagal'
  if (pagiManual.value) return
  if (!panggungRef.value?.pagi(tibaPagi)) { cobaPagi = setTimeout(() => mulaiPagi(ulang), 250); return }
  if (detakPagi && ulang) return
  clearInterval(detakPagi)
  menitPagi.value = S.jamAlarm(st.value)
  const batas = S.jamAlarm(st.value) + 240
  detakPagi = setInterval(() => { if (!document.hidden && menitPagi.value < batas) menitPagi.value++ }, 1000 / MENIT_PER_DETIK)
}
watch(pagiAktif, (v) => (v ? nextTick(() => mulaiPagi()) : hentiPagi()), { immediate: true, flush: 'post' })
function statusBaru(v) {
  statusPanggung.value = v
  if (pagiAktif.value) nextTick(() => mulaiPagi(true))
}
function tibaPagi(detik) {
  if (st.value.fase !== 'rumah') return
  hentiPagi()
  panggungRef.value?.analog(0, 0)
  S.berangkat(st.value, detik == null ? S.LAMA_BERANGKAT : menitPagi.value - S.jamAlarm(st.value))
  const d = diri.value
  if (st.value.fase === 'brief') {
    topik.value = []
    layar.value = 'brief'
    denyut.value++
    simpan()
    nextTick(() => kartuBrief.value?.focus())
    return
  }
  // Terlambat: bengkel sudah berjalan tanpa Anda sejak jam buka sampai Anda tiba.
  for (let i = 0; i < 300 && st.value.menit < d.kembali && !st.value.kejadian; i++) S.maju(st.value)
  denyut.value++
  layar.value = 'main'
  simpan()
  kabarkan(`Anda tiba jam ${jamLabel(d.tiba)}, terlambat ${d.tiba - S.BUKA} menit. Bengkel sudah berjalan tanpa brief dan tanpa Anda.`)
}
function pulangNaikMotor(selesai) {
  layar.value = 'jalan'
  let sudah = false
  const usai = (detik) => { if (sudah) return; sudah = true; panggungRef.value?.analog(0, 0); selesai(detik == null ? S.LAMA_BERANGKAT : detik * MENIT_PER_DETIK) }
  nextTick(() => {
    if (panggungRef.value && statusPanggung.value === 'siap') panggungRef.value.perjalanan(usai, { kendali: true, pulang: true })
    else usai(null)
  })
}
function pulangKeRumah() {
  pulangNaikMotor((lama) => {
    S.pulang(st.value, lama)
    denyut.value++
    layar.value = 'malam'
    simpan()
    nextTick(() => kartuMalam.value?.focus())
  })
}
const sisaBrief = computed(() => Math.max(0, S.BUKA - diri.value.tiba))
const ringkasBrief = computed(() => {
  const n = topik.value.length
  if (!n) return 'Belum ada topik yang dipilih.'
  const usai = diri.value.tiba + n * S.LAMA_TOPIK
  return `Brief ${n * S.LAMA_TOPIK} menit, selesai jam ${jamLabel(usai)}${usai > S.BUKA ? `. Jam kerja terpotong ${usai - S.BUKA} menit` : ''}.`
})
function gantiTopik(id) {
  topik.value = topik.value.includes(id) ? topik.value.filter((x) => x !== id) : [...topik.value, id]
}
function pimpinBrief(ids) {
  const h = S.brief(st.value, ids)
  const punya = (id) => diri.value.brief.includes(id)
  const tambahan = []
  if (punya('kabar')) tambahan.push(temaHari.value.kabarTim)
  if (!punya('rencana')) tambahan.push('Tanpa daftar pekerjaan, tiap mekanik butuh 10 menit lebih lama untuk pekerjaan pertamanya.')
  if (!punya('sop')) tambahan.push(`Alat ukur belum disiapkan, jadi cek akhir hari ini butuh ${S.lamaCek(st.value)} menit.`)
  if (h.usai > S.BUKA) tambahan.push(`Brief melewati jam buka. Anda dan mekanik baru turun ke lantai bengkel jam ${jamLabel(h.usai)}.`)
  akibat.value = {
    judul: 'Brief pagi', pilihan: '', tombol: 'Mulai bekerja', ulasan: null, tambahan,
    hasil: ids.length ? `Brief selesai jam ${jamLabel(diri.value.tiba + ids.length * S.LAMA_TOPIK)}. Mekanik bubar ke lift masing-masing.` : 'Anda melewati brief. Mekanik mulai bekerja tanpa arahan.',
  }
  layar.value = 'main'
  denyut.value++
  simpan()
  nextTick(() => kartuAkibat.value?.focus())
}
function mulaiIstirahat() {
  try {
    S.istirahat(st.value)
    pilihId.value = null
    kabarkan(`Anda istirahat siang sampai jam ${jamLabel(st.value.menit + S.LAMA_ISTIRAHAT)}. Mekanik istirahat bergantian, jadi bengkel tetap berjalan.`)
  } catch (e) { kabarkan(e.message) }
  denyut.value++
  simpan()
}
const bisaJeda = computed(() => bisaGerak.value && !st.value.tutup && !st.value.kejadian && (diri.value.jeda || 0) < S.MAKS_JEDA)
function mulaiJeda() {
  try {
    S.jeda(st.value)
    pilihId.value = null
    const sisa = S.MAKS_JEDA - diri.value.jeda
    kabarkan(`Anda ngopi ${S.LAMA_JEDA} menit. Bengkel tetap berjalan. ${sisa ? `Masih bisa ngopi ${sisa} kali lagi hari ini.` : 'Ini kopi terakhir hari ini.'}`)
    simpan()
  } catch (e) { kabarkan(e.message) }
}
function sudahiIstirahat() {
  const jeda = diri.value.rehatJeda
  S.sudahiIstirahat(st.value)
  kabarkan(jeda ? 'Kopi belum habis, Anda kembali ke lantai bengkel.' : `Istirahat disudahi setelah ${diri.value.istirahat.lama} menit.`)
  denyut.value++
  simpan()
}
const bisaLembur = computed(() => S.bisaLembur(st.value))
function putusLembur(ya) {
  S.putusLembur(st.value, ya)
  kabarkan(ya ? `Lembur dimulai. Bengkel tutup paling lambat jam ${jamLabel(S.BATAS_LEMBUR)}.` : `Jam ${jamLabel(st.value.menit)}, bengkel tutup.`)
  denyut.value++
  periksaSelesai()
  simpan()
}
function tutupLembur() {
  S.tutupBengkel(st.value)
  kabarkan(`Jam ${jamLabel(st.value.menit)}, bengkel tutup.`)
  denyut.value++
  periksaSelesai()
  simpan()
}
const tenagaBesok = computed(() => Math.max(20, S.tenagaDariTidur(S.jamTidur(st.value)) - (diri.value.tenaga < S.TENAGA_LELAH ? 15 : 0)))
const kegiatanMalam = computed(() => S.KEGIATAN_MALAM.map((k) => ({ ...k, sudah: !k.ulang && diri.value.malamIni.includes(k.id) })))
const ramalPagi = computed(() => {
  const s = st.value
  const bangunBesok = S.jamBangunBesok(s)
  const tahajud = S.jamTidur(s) <= 21 * 60 + 30 && S.tenagaBesok(s) >= 65
  return `Tidur sekarang: tenaga besok ${S.tenagaBesok(s)}, ${bangunBesok > S.BANGUN ? `alarm terlewat dan Anda baru bangun jam ${jamLabel(bangunBesok)}` : 'bangun jam 06:45'}${tahajud ? ', dan Anda sempat terbangun sebelum subuh untuk tahajud' : ''}.`
})
function lakukanMalam(id) {
  const h = S.kegiatanMalam(st.value, id)
  if (h?.pingsan) { usaiTidur(); kabarkan('Tenaga Anda habis. Anda pingsan kelelahan sebelum sempat tidur.'); return }
  simpan()
}
function tidur() {
  S.tidur(st.value)
  usaiTidur()
}
function usaiTidur() {
  const s = st.value
  const bawaan = S.hasilBawaan(s)
  const r = S.ringkasan(s)
  const n = S.nilai(s)
  const d = s.diri
  const catatan = {
    hari: s.hari, judul: temaHari.value.judul, skor: S.skorTotal(n), nilai: n, tepat: r.tepat, berjanji: r.berjanji, rating: r.rating, kembali: r.comeback.length,
    telat: Math.max(0, d.tiba - S.BUKA), topik: d.brief?.length || 0, istirahat: !!d.istirahat, lembur: !!d.lembur, tidur: d.tidur,
    menginap: bawaan.menginap.length, formasiPas: formasiPas.value, formasiTotal: formasiTim.value.length, naik: bawaan.naik,
  }
  const riwayat = [...(hariIni.value.riwayat || []), catatan].slice(-10)
  hariIni.value = { hari: s.hari + 1, tenaga: d.tenagaBesok, tidur: d.tidur, pingsan: !!d.pingsanMalam, rencana: !!d.malamIni?.includes('rencana'), bawaan, riwayat }
  tulisKunci(KUNCI_HARI, hariIni.value)
  kirim(catatan, r, bawaan)
  layar.value = 'hasil'
  simpan()
  nextTick(() => kartuHasil.value?.focus())
}
// Hasil hari ini untuk pengelola Akademi. Dikirim di latar; kegagalan tidak mengganggu permainan.
function kirim(c, r, bawaan) {
  const s = st.value
  const jam = (l) => jamLabel(l.menit)
  kirimHasil({
    nama: nama.value || 'Tanpa nama', hari: s.hari, tema: c.judul, versi: S.VERSION, skor: c.skor, predikat: S.predikat(c.skor),
    tepat: r.tepat, serah: r.diserahkan, total: r.total, rating: r.rating ?? 0, omzet: r.omzet, kembali: c.kembali,
    durasi_detik: s.dimulai ? Math.round((Date.now() - new Date(s.dimulai).getTime()) / 1000) : 0,
    data: {
      nilai: c.nilai,
      target: sasaran.value.map((t) => ({ label: t.judul, tercapai: t.status === 'tercapai' })),
      rutinitas: hariSaya.value.map(({ label, nilai, baik, ket }) => ({ label, nilai, baik, ket })),
      formasi: formasiTim.value.map((f) => ({ jam: jamLabel(f.menit), mobil: f.mobil, butuh: S.sebutLevel(f.butuh), tim: f.tim.map((k) => `${k.nama}, ${S.sebutLevel(k.level)}`).join(' + '), putusan: f.putusan, baik: f.baik })),
      kejadian: s.log.filter((l) => l.jenis === 'kejadian').map((l) => {
        const k = S.KEJADIAN.find((e) => e.id === l.kejadian)
        const o = k.opsi.find((x) => x.key === l.opsi)
        const angka = Object.values(o.nilai)
        return { jam: jam(l), judul: k.judul, pilihan: o.teks, nilai: Math.round(angka.reduce((a, x) => a + x, 0) / angka.length) }
      }),
      keputusan: s.log.filter((l) => l.jenis !== 'keliling').map((l) => ({ jam: jam(l), teks: teksLog(l) })).filter((x) => x.teks),
      ulasan: s.ulasan.map((u) => ({ jam: jamLabel(u.menit), pemilik: u.nama, mobil: u.mobil, bintang: u.bintang })),
      tim: s.mekanik.map((m) => ({ nama: m.nama, level: m.level, naik: bawaan.naik.some((x) => x.id === m.id) })),
      menginap: bawaan.menginap.map((m) => m.mobil),
    },
  }).catch(() => {})
}
const hariSaya = computed(() => S.rutinitas(st.value))
const formasiTim = computed(() => S.formasi(st.value))
const formasiPas = computed(() => formasiTim.value.filter((f) => f.baik).length)
// Hasil putar ulang per penugasan: hari yang sama dijalankan lagi dengan mekanik yang levelnya sesuai.
const putar = ref({})
function cobaLagi(i, f) {
  const alt = S.putarUlang(st.value, { mobil: f.id, mekanik: [f.saran.id] })
  if (!alt) { putar.value[i] = 'Keputusan ini tidak bisa diputar ulang.'; return }
  const a = S.ringkasan(st.value)
  const b = S.ringkasan(alt)
  const skorA = S.skorTotal(S.nilai(st.value))
  const skorB = S.skorTotal(S.nilai(alt))
  const pemegang = S.formasi(alt).find((x) => x.id === f.id)?.tim.map((k) => k.nama).join(' dan ') || f.saran.nama
  putar.value[i] = `Perkiraan bila ${f.mobil} dipegang ${pemegang}: ${b.tepat} mobil tepat janji (tadi ${a.tepat}), rating ${b.rating == null ? '-' : angkaRating(b.rating)} (tadi ${a.rating == null ? '-' : angkaRating(a.rating)}), skor ${skorB} (tadi ${skorA}). Mekanik yang tergeser bertukar pekerjaan, keputusan lain diulang apa adanya.`
}
const besok = computed(() => {
  const b = hariIni.value.bawaan
  if (!b || layar.value !== 'hasil') return []
  const k = b.menginap.map((m) => `${m.mobil} ${m.pemilik} menginap. Besok pagi sudah menunggu di antrean, dan pemiliknya sudah kecewa.`)
  for (const n of b.naik) k.push(`${n.nama} naik ke ${S.sebutLevel(n.level)} mulai besok.`)
  for (const m of st.value.mekanik) {
    const t = b.tim[m.id]
    if (t.tumbuh && !b.naik.some((x) => x.id === m.id) && t.level < 3) k.push(`${m.nama} mengumpulkan ${t.tumbuh} dari ${S.TUMBUH_NAIK} pengalaman dibimbing untuk naik level.`)
  }
  const lelah = b.lelah.map((id) => namaMekanik(id))
  if (lelah.length) k.push(`${lelah.join(' dan ')} ikut lembur, jadi besok datang lelah.`)
  return k
})
const rapor = computed(() => (layar.value === 'hasil' && akhirPekan(st.value.hari) ? M.raporPekan(hariIni.value.riwayat || []) : null))

function mulai() {
  if (!kunciNama()) return
  rekorBaru.value = false
  lencanaBaru.value = []
  tepatLalu = 0
  siapkanSuara()
  const s = S.buatState(hariIni.value)
  putar.value = {}
  s.dimulai = new Date().toISOString()
  // Tanpa simpanan, panggung sampul sudah menampilkan keadaan jam 08:00 yang sama, jadi tidak perlu dibuat ulang.
  if (tersimpan.value) { seketika.value = false; kunciPanggung.value++ }
  st.value = s
  tersimpan.value = null
  kabar.value = ''
  jeda.value = false
  tempo.value = 1
  sapa.value = false
  akibat.value = null
  layar.value = 'rumah'
  bunyi('alarm')
  simpan()
  nextTick(() => kartuRumah.value?.focus())
}
function lanjutkanSimpanan() {
  if (!kunciNama()) return
  siapkanSuara()
  seketika.value = true
  kunciPanggung.value++
  st.value = tersimpan.value.state
  tepatLalu = S.ringkasan(st.value).tepat
  sapa.value = false
  const s = st.value
  jeda.value = s.fase === 'kerja' && !s.selesai
  // Dimuat ulang setelah bengkel tutup tetapi belum pulang: ringkasan hari ditampilkan lagi.
  layar.value = s.fase === 'usai' ? 'hasil' : s.selesai ? (s.diri.tibaRumah == null ? 'tutup' : 'malam') : s.fase === 'kerja' ? 'main' : s.fase
  if (layar.value === 'tutup') nextTick(() => kartuTutup.value?.focus())
  nextTick(() => { seketika.value = false })
}

const kejadian = computed(() => (st.value?.kejadian ? S.KEJADIAN.find((k) => k.id === st.value.kejadian) : null))
const opsiKejadian = computed(() => (kejadian.value ? S.opsiTampil(st.value, kejadian.value) : []))
const sasaran = computed(() => M.target(st.value))
const targetCapai = computed(() => sasaran.value.filter((t) => t.status === 'tercapai').length)
const rangkaian = computed(() => M.beruntun(st.value))
const jumlahLencana = computed(() => M.LENCANA.filter((l) => lencana.value[l.id]).length)
const tanggalPendek = (iso) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
const daftarLencana = computed(() => M.LENCANA.map((l) => ({
  ...l, punya: !!lencana.value[l.id], baru: lencanaBaru.value.includes(l.id), tanggal: lencana.value[l.id] ? tanggalPendek(lencana.value[l.id]) : '',
})))
const urutJanji = (a, b) => (a.janji || Infinity) - (b.janji || Infinity)
const siap = computed(() => st.value.mobil.filter((m) => m.status === 'siap'))
const antre = computed(() => st.value.mobil.filter((m) => ['datang', 'terima', 'antre', 'tertahan'].includes(m.status)))
const serah = computed(() => st.value.mobil.filter((m) => m.status === 'serah'))
const diserahkan = computed(() => st.value.mobil.filter((m) => m.status === 'diserahkan'))
const mejaSA = computed(() => st.value.mobil.filter((m) => m.status === 'datang' || m.status === 'terima'))
const ruangTunggu = computed(() => S.diRuangTunggu(st.value))
const antrePart = computed(() => st.value.gudang.antre.map((id) => S.mobilById(st.value, id)))
const kb = computed(() => st.value.kabeng)
const titikUrut = computed(() => S.TITIK.map((t) => ({ ...t, menit: S.lamaJalan(kb.value.tuju || kb.value.di, t.id) })))
const rencana = computed(() => {
  const k = kb.value
  return `${k.aksi ? `Untuk ${niatAksi(k.aksi)}, ` : ''}${k.sisa} menit lagi${jeda.value ? '. Jam sedang dijeda' : ''}.`
})
const rating = computed(() => S.rating(st.value))
const angkaRating = (n) => n.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const ulasanTerbaru = computed(() => [...st.value.ulasan].reverse())
const pelayan = (m) => (m.pelayan === 'kabeng' ? 'Anda' : S.STAF.sa)

function bisaDahulukan(m) {
  const g = st.value.gudang
  const depan = g.sisa > 0 && g.sisa < S.LAMA_PART ? 1 : 0
  return !st.value.tutup && g.antre.indexOf(m.id) > depan
}
const bisaKabari = (m) => !['serah', 'diserahkan'].includes(m.status) && S.akanTelat(st.value, m) && m.dikabari == null
const adaAksi = (m) => m.status === 'antre' || bisaDahulukan(m) || bisaKabari(m)
// Satu kalimat keadaan mobil, dipakai kartu di diorama dan di papan.
function keadaanMobil(m) {
  if (m.status === 'dikerjakan') return `${m.mekanik.map(namaMekanik).join(' + ')} mengerjakan, sisa ${S.lamaLabel(m.sisa)}, selesai sekitar ${jamLabel(st.value.menit + m.sisa)}.`
  if (m.status === 'antre' && m.partSiap) return m.sisa != null ? `Sisa pekerjaan ${S.lamaLabel(m.sisa)}.` : 'Part siap, menunggu lift dan mekanik.'
  if (['datang', 'terima', 'antre'].includes(m.status)) return tahapPanjang(m)
  const t = tahapSingkat(m)
  return `${t[0].toUpperCase()}${t.slice(1)}.`
}
const mobilPilih = computed(() => {
  const m = pilihId.value && S.mobilById(st.value, pilihId.value)
  return m && m.status !== 'diserahkan' ? m : null
})
function aksiMobil(a) {
  pilihId.value = null
  suruh(a)
}
function dariPapan(a) {
  papan.value = false
  suruh(a)
}
const belumDisapa = computed(() => ruangTunggu.value.some((m) => m.disapa == null))
const ringkasTunggu = computed(() => {
  const n = ruangTunggu.value.length
  if (!n) return 'Ruang tunggu sedang kosong.'
  const belum = ruangTunggu.value.filter((m) => m.disapa == null).length
  return `${n} pelanggan menunggu, ${belum ? `${belum} belum disapa` : 'semua sudah disapa'}.`
})
const ringkasTitik = computed(() => {
  const di = kb.value.di
  if (di === 'lift') return `${S.liftTerpakai(st.value)} dari ${S.LIFT} lift terpakai, ${bebas.value.length} mekanik bebas.`
  if (di === 'terima') return mejaSA.value.length ? `${mejaSA.value.length} pelanggan di meja penerimaan.` : 'Tidak ada pelanggan di meja penerimaan.'
  return serah.value.length ? `${serah.value.length} mobil di serah terima.` : 'Belum ada mobil yang siap diserahkan.'
})
// Keputusan yang menahan bengkel: mobil selesai menunggu diputuskan, dan mobil yang sudah bisa ditugaskan.
const perlu = computed(() => {
  const satu = (m) => m.mobil.split(' ')[0]
  if (!bisaGerak.value) return []
  const s = st.value
  const rehat = !s.tutup && !s.diri.istirahat && s.menit >= S.MULAI_ISTIRAHAT
    ? [{ kunci: 'rehat', teks: 'Istirahat siang 1 jam', kelas: s.menit <= S.BATAS_ISTIRAHAT - 30 ? 'is-kuning' : '', aksi: mulaiIstirahat }]
    : []
  return [
    ...rehat,
    ...siap.value.map((m) => ({ kunci: `s${m.id}`, teks: `${satu(m)} selesai`, kelas: 'is-kuning', aksi: () => { pilihId.value = m.id } })),
    ...st.value.mobil.filter((m) => m.status === 'antre' && !alasanTugas(m)).map((m) => ({ kunci: `t${m.id}`, teks: `Tugaskan ${satu(m)}`, kelas: '', aksi: () => bukaTugas(m) })),
  ]
})
// Selama ada lapisan di atasnya, kendali permainan tidak bisa difokus atau ditekan.
const bisaDitawari = computed(() => st.value.mobil.filter((m) => S.bisaTawar(st.value, m) && S.titikTawar(st.value, m) === st.value.kabeng.di && S.hadir(st.value, st.value.kabeng.di)))
const terhalang = computed(() => !!kejadian.value || !!akibat.value || !!tawar.value || !!tugas.value || papan.value || bantuan.value || targetBuka.value || !!st.value?.tanya)

// Keterangan tahap untuk daftar ringkas.
function tahapSingkat(m) {
  if (m.status === 'datang') return 'menunggu giliran'
  if (m.status === 'terima') return `didaftarkan ${pelayan(m)}, ${m.sisaTerima} menit lagi`
  if (m.status === 'antre') return m.partSiap ? 'menunggu lift dan mekanik' : 'part sedang disiapkan'
  if (m.status === 'dikerjakan') return `dikerjakan, selesai sekitar ${jamLabel(st.value.menit + m.sisa)}`
  if (m.status === 'siap') return 'selesai dikerjakan, menunggu keputusan Anda'
  if (m.status === 'cek') return `cek akhir, selesai sekitar ${jamLabel(st.value.menit + m.sisaCek)}`
  if (m.status === 'tertahan') return 'tertahan sampai besok'
  if (m.sisaSerah != null) return `diserahkan ${pelayan(m)}, ${m.sisaSerah} menit lagi`
  return m.bay == null ? 'menunggu petak serah terima kosong' : `menunggu ${S.STAF.sa} selesai melayani`
}
function tahapPanjang(m) {
  if (m.status === 'datang') return `Menunggu giliran di meja SA. ${S.STAF.sa} melayani satu pelanggan sekali waktu.`
  if (m.status === 'terima') return `Sedang didaftarkan ${pelayan(m)}, ${m.sisaTerima} menit lagi.`
  if (m.pemasok) return 'Menunggu part dari pemasok.'
  return `Part disiapkan ${S.STAF.part}, siap sekitar ${jamLabel(S.perkiraanPart(st.value, m))}.`
}
const staf = computed(() => {
  const s = st.value
  const dilayani = s.mobil.find((m) => m.pelayan === 'sa')
  const part = s.gudang.antre.length ? S.mobilById(s, s.gudang.antre[0]) : null
  return [
    { nama: S.STAF.sa, peran: 'SA', status: dilayani ? `${dilayani.status === 'terima' ? 'Menyambut' : 'Menyerahkan ke'} ${dilayani.pemilik}` : 'Bebas' },
    { nama: S.STAF.part, peran: 'Admin Part', status: part ? `Menyiapkan part ${part.mobil}${s.gudang.antre.length > 1 ? `, ${s.gudang.antre.length - 1} menunggu` : ''}` : 'Bebas' },
  ]
})
const lift = computed(() => Array.from({ length: S.LIFT }, (_, i) => st.value.mobil.find((m) => m.lift === i) || null))
const bebas = computed(() => S.mekanikBebas(st.value))
const namaMekanik = (id) => S.mekanikById(st.value, id)?.nama || id
const sebut = (id) => { const m = S.mobilById(st.value, id); return `${m.mobil} ${m.pemilik}` }

function statusMekanik(k) {
  if (k.status === 'izin') return 'Izin pulang'
  if (k.status === 'sakit') return 'Tidak masuk hari ini'
  const m = st.value.mobil.find((x) => x.status === 'dikerjakan' && x.mekanik.includes(k.id))
  if (k.rehat) return `Istirahat, kembali ${k.rehat} menit lagi`
  const fokus = (k.kesal ? ' · kurang fokus' : '') + (S.capek(k) ? ' · lelah' : '')
  return (m ? `Mengerjakan ${m.mobil}` : 'Bebas') + fokus
}
function alasanTugas(m) {
  if (st.value.tutup) return 'Bengkel sudah tutup.'
  if (m.status !== 'antre' || !m.partSiap) return 'Belum bisa ditugaskan.'
  if (S.liftTerpakai(st.value) >= S.LIFT) return 'Semua lift sedang terpakai.'
  if (!bebas.value.length) return 'Tidak ada mekanik yang bebas.'
  return ''
}

// ---- jam berjalan
const tugas = ref(null)
const jamJalan = computed(() => layar.value === 'main' && !!st.value && !st.value.kejadian && !st.value.tutup && !st.value.tanya && !akibat.value && !tawar.value && !tugas.value && !papan.value && !bantuan.value && !targetBuka.value && !jeda.value && tampak.value)
const porsiHari = computed(() => Math.min(1, (st.value.menit - S.BUKA) / (S.TUTUP - S.BUKA)))
const alasanHenti = computed(() => {
  if (st.value.tutup) return 'Bengkel tutup'
  if (terhalang.value) return ''
  if (jeda.value) return 'Jam dijeda'
  if (diri.value.absen) return terlambat.value ? 'Anda belum tiba' : 'Brief pagi'
  if (diri.value.rehat) return diri.value.rehatJeda ? 'Ngopi' : 'Istirahat siang'
  if (diri.value.lembur) return 'Lembur'
  return ''
})

function olah(peristiwa) {
  const pesan = []
  for (const p of peristiwa) {
    if (p.jenis === 'datang') { pesan.push(`${sebut(p.id)} datang.`); bunyi('datang') }
    if (p.jenis === 'siap') bunyi('siap')
    if (p.jenis === 'pulang_mobil') bunyi(S.mobilById(st.value, p.id).ulasan.bintang >= 4 ? 'ulasan_baik' : 'ulasan_buruk')
    if (p.jenis === 'kejadian') bunyi('kejadian')
    if (p.jenis === 'siap') pesan.push(`${sebut(p.id)} selesai dikerjakan. Cek akhir atau serahkan?`)
    if (p.jenis === 'ulang') { pesan.push(`Cek akhir menemukan hasil kerja ${namaMobil(p.id)} harus diulang. Mobilnya kembali ke antrean, butuh 1 jam lagi dari mekanik yang levelnya sesuai.`); bunyi('ulasan_buruk') }
    if (p.jenis === 'serah') pesan.push(`${sebut(p.id)} lolos cek akhir, menuju serah terima.`)
    if (p.jenis === 'part') pesan.push(`Part untuk ${sebut(p.id)} sudah datang.`)
    if (p.jenis === 'part_siap') pesan.push(`Part ${namaMobil(p.id)} siap, bisa ditugaskan.`)
    if (p.jenis === 'pulang_mobil') pesan.push(`${sebut(p.id)} pulang. Ulasannya ${S.mobilById(st.value, p.id).ulasan.bintang} bintang.`)
    if (p.jenis === 'dampingi') pesan.push(`Pekerjaan ${namaMobil(p.id)} aman setelah Anda dampingi.`)
    if (p.jenis === 'tiba' && p.galat) pesan.push(p.galat)
    if (p.jenis === 'tiba' && !p.galat && p.aksi) pesan.push(kabarAksi(p.aksi))
    if (p.jenis === 'pulang') pesan.push(`${namaMekanik(p.id)} pulang setelah pekerjaannya selesai.`)
    if (p.jenis === 'tutup') pesan.push(`Jam ${jamLabel(st.value.menit)}, bengkel tutup.`)
    const siuman = p.jenis === 'hadir' && diri.value.pingsanSampai != null && st.value.menit >= diri.value.pingsanSampai && st.value.menit <= diri.value.pingsanSampai + 1
    if (p.jenis === 'pingsan') pesan.push(`Tenaga Anda habis dan Anda pingsan. Bengkel berjalan tanpa Anda selama ${S.LAMA_PINGSAN} menit.`)
    if (siuman) pesan.push('Anda siuman. Tenaga masih rendah, jadi istirahat atau ngopi dulu.')
    else if (p.jenis === 'hadir' && terlambat.value) panggungRef.value?.perjalanan(null, { dekat: true })
    if (p.jenis === 'hadir' && !siuman) pesan.push(terlambat.value ? `Anda tiba di bengkel jam ${jamLabel(st.value.menit)}.` : 'Brief selesai. Anda turun ke lantai bengkel.')
    if (p.jenis === 'jam_istirahat') pesan.push('Jam 12:00, waktunya istirahat siang sampai 13:00. Tombol Istirahat muncul di daftar keputusan.')
    if (p.jenis === 'usai_istirahat') pesan.push(`Istirahat selesai. Tenaga Anda ${tenaga.value} dari 100.`)
    if (p.jenis === 'istirahat_terpotong') pesan.push('Istirahat Anda terpotong.')
    if (p.jenis === 'lelah') pesan.push('Anda mulai lelah. Berjalan sekarang lebih lama.')
    if (p.jenis === 'mekanik_lelah') pesan.push(`${namaMekanik(p.id)} sudah lima jam bekerja hari ini. Pekerjaan berikutnya di tangannya lebih lama. Istirahatkan ia lewat Papan setelah pekerjaannya selesai.`)
    if (p.jenis === 'mekanik_segar') pesan.push(`${namaMekanik(p.id)} sudah segar lagi.`)
    if (p.jenis === 'tanya_lembur') {
      bunyi('kejadian')
      pilihId.value = null
      papan.value = false
      bantuan.value = false
      targetBuka.value = false
      tugas.value = null
      nextTick(() => kartuLembur.value?.focus())
    }
    if (p.jenis === 'kejadian') {
      pilihan.value = ''
      const k = S.KEJADIAN.find((e) => e.id === p.id)
      pilihId.value = k.mobil || null
      papan.value = false
      bantuan.value = false
      targetBuka.value = false
      nextTick(() => kartuKejadian.value?.focus())
    }
  }
  // Tepat janji dihitung saat mobil masuk serah terima, jadi diperiksa tiap ada peristiwa.
  const tepat = S.ringkasan(st.value).tepat
  if (tepat > tepatLalu) {
    const n = M.beruntun(st.value).kini
    if (tepat === M.batasTepat(st.value)) { pesan.push(`Target tercapai: ${M.kataAngka(tepat).toLowerCase()} mobil tepat janji.`); bunyi('target') }
    else if (n >= 3) pesan.push(`${n} mobil beruntun tepat janji.`)
  }
  tepatLalu = tepat
  if (pesan.length) kabarkan(pesan.join(' '))
  denyut.value++
}

let tepatLalu = 0
let jamDetak = 0
let waktuLalu = 0
let sisaMenit = 0
function detak() {
  const kini = performance.now()
  const selang = Math.min(500, kini - waktuLalu)
  waktuLalu = kini
  if (!jamJalan.value) return
  sisaMenit += (selang * tempo.value) / MS_PER_MENIT
  while (sisaMenit >= 1 && jamJalan.value) {
    sisaMenit -= 1
    const peristiwa = S.maju(st.value)
    if (peristiwa.length) olah(peristiwa)
    if (st.value.menit % 15 === 0) simpan()
  }
  cekTawarNanti()
  periksaSelesai()
}
const lihatTampak = () => { tampak.value = !document.hidden }
// Muat ulang atau menutup tab tidak memicu unmount, jadi simpan juga saat halaman ditinggalkan.
const simpanSaatPergi = () => { if (st.value && layar.value === 'main') simpan() }
onMounted(() => {
  waktuLalu = performance.now()
  jamDetak = setInterval(detak, 200)
  document.addEventListener('visibilitychange', lihatTampak)
  window.addEventListener('pagehide', simpanSaatPergi)
  window.addEventListener('resize', ukurLayar)
  // Lambaian sambutan dibatasi beberapa detik supaya tidak bergerak tanpa henti.
  setTimeout(() => { sapa.value = false }, 4500)
})
onBeforeUnmount(() => {
  hentiPagi()
  clearInterval(jamDetak)
  clearTimeout(jamKabar)
  window.removeEventListener('resize', ukurLayar)
  document.removeEventListener('visibilitychange', lihatTampak)
  window.removeEventListener('pagehide', simpanSaatPergi)
  if (st.value && layar.value === 'main') simpan()
})

function putuskan() {
  const k = kejadian.value
  const o = k.opsi.find((x) => x.key === pilihan.value)
  const hasilnya = S.jawab(st.value, k.id, o.key)
  const tambahan = Object.entries(o.biaya || {}).map(([id, ribu]) => `Tagihan ${namaMobil(id)} bertambah ${S.rupiah(ribu)}.`)
  // Akibat yang langsung terlihat ditampilkan dulu; sisanya baru terasa lewat ulasan.
  akibat.value = { judul: k.judul, pilihan: o.teks, hasil: hasilnya, tambahan, ulasan: o.ulasan || null }
  pilihan.value = ''
  pilihId.value = null
  kabarkan('')
  denyut.value++
  simpan()
  nextTick(() => kartuAkibat.value?.focus())
}
const barisAkibat = computed(() => (akibat.value ? [...kalimat(akibat.value.hasil), ...akibat.value.tambahan].map((teks) => ({ teks })) : []))
const barisKejadian = computed(() => (kejadian.value ? kalimat(kejadian.value.cerita).map((teks) => ({ teks })) : []))
const barisSampul = computed(() => [
  ...kalimat('Kepala bengkel sedang cuti, dan Anda yang memegang bengkel selama satu pekan kerja, 08:00 sampai 17:00. Tiap hari berbeda keadaannya, dan yang tidak selesai hari ini terbawa ke besok. Satu hari kira-kira 10 menit bermain.'),
  `Hari ke-${hariIni.value.hari}, ${temaHari.value.nama}: ${temaHari.value.judul}. ${temaHari.value.ringkas}`,
  ...aturan.flatMap((a) => kalimat(a, 60)),
].map((teks) => ({ teks })))

// Tawaran tambahan. Pembuka yang sudah diucapkan tidak bisa ditarik, jadi sesudahnya hanya ada pilihan produk.
let tawarNanti = null
function bukaTawar(m) {
  tawarNanti = null
  pilihId.value = null
  const t = S.tawaranMobil(m)
  tawar.value = { id: m.id, m, langkah: 'pembuka', baris: S.obrolanTawar(m, null), produk: t.produk, pembukaPilihan: t.pembuka, catatan: t.catatan, perlu: t.perlu }
  nextTick(() => kartuTawar.value?.focus())
}
function mintaTawar(m) {
  const titik = S.titikTawar(st.value, m)
  if (S.hadir(st.value, titik)) return bukaTawar(m)
  tawarNanti = m.id
  aksiMobil({ jenis: 'pergi', titik })
}
function cekTawarNanti() {
  if (!tawarNanti || terhalang.value) return
  const m = S.mobilById(st.value, tawarNanti)
  if (!S.bisaTawar(st.value, m)) { tawarNanti = null; return }
  const titik = S.titikTawar(st.value, m)
  const kb = st.value.kabeng
  if (S.hadir(st.value, titik)) bukaTawar(m)
  else if (kb.tuju !== titik) tawarNanti = null
}
function pilihPembuka(id) {
  const t = tawar.value
  tawar.value = { ...t, langkah: 'produk', pembuka: id, baris: S.obrolanTawar(t.m, id).slice(1) }
}
function pilihProduk(id) {
  const t = tawar.value
  try {
    const h = S.tawarkan(st.value, t.id, t.pembuka, id)
    const hasil = !h.produk ? (t.perlu ? 'Anda tidak menawarkan tambahan. Tagihan tidak berubah.' : 'Anda mencatat temuan itu tanpa menjualnya. Menurut mekanik memang belum perlu.')
      : h.terima && !t.perlu ? `${t.m.pemilik} setuju, padahal menurut catatan mekanik pekerjaan itu belum perlu. Tagihan ${t.m.mobil} bertambah ${S.rupiah(h.produk.harga)}.`
      : h.terima ? `${t.m.pemilik} setuju. Tagihan ${t.m.mobil} bertambah ${S.rupiah(h.produk.harga)} dan pekerjaannya ${h.produk.menit} menit lebih lama.`
        : `${t.m.pemilik} menolak. Tagihan ${t.m.mobil} tidak berubah.`
    tawar.value = { ...t, langkah: 'akhir', baris: h.baris.slice(-2), hasil }
    if (h.terima) bunyi('siap')
  } catch (e) { tawar.value = null; kabarkan(e.message) }
  denyut.value++
  simpan()
}
function tutupTawar() {
  kabarkan(tawar.value.hasil)
  tawar.value = null
}
const ringkasTawar = (t) => (!t.produk ? 'Tidak ditawari tambahan.' : t.terima ? `Tambahan disetujui: ${t.nama}, ${S.rupiah(t.harga)}.` : `Tawaran ditolak: ${t.nama}.`)
const tambahanTawar = computed(() => {
  const t = hasil.value?.tawaran || []
  const terima = t.filter((x) => x.terima)
  return { rupiah: terima.reduce((a, x) => a + x.harga, 0), terima: terima.length, ditawari: t.filter((x) => x.produk).length }
})

function tutupAkibat() {
  akibat.value = null
}

function pilihDariPanggung(id) {
  pilihId.value = id
  if (!id || layar.value !== 'main' || st.value.kejadian) return
  const m = S.mobilById(st.value, id)
  if (!m) return
  if (m.status === 'antre' && !alasanTugas(m)) bukaTugas(m)
}

// ---- dialog tugaskan
const pilihMekanik = ref('')
const pendamping = ref('')
function bukaTugas(m) {
  papan.value = false
  tugas.value = m
  pilihMekanik.value = ''
  pendamping.value = ''
}
const calonPendamping = computed(() => {
  const utama = bebas.value.find((k) => k.id === pilihMekanik.value)
  return utama ? bebas.value.filter((k) => k.id !== utama.id && k.level < utama.level) : []
})
function perkiraan(ids) {
  const lama = S.lamaKerja(st.value, tugas.value, ids)
  return `${S.lamaLabel(lama)}, selesai sekitar ${jamLabel(st.value.menit + lama)}`
}
function simpanTugas() {
  const ids = [pilihMekanik.value, pendamping.value].filter(Boolean)
  const m = tugas.value
  tugas.value = null
  suruh({ jenis: 'tugas', mobil: m.id, mekanik: ids })
}

// Satu arahan singkat selama pemain belum pernah melakukan tindakan itu.
const petunjuk = computed(() => {
  const s = st.value
  const pernah = (jenis) => s.log.some((l) => l.jenis === jenis)
  if (!pernah('tugas')) {
    const bisa = s.mobil.find((m) => m.status === 'antre' && m.partSiap)
    return bisa ? `Part ${bisa.mobil} sudah siap. Ketuk mobilnya atau tombol Tugaskan di atas, lalu pilih mekanik.` : `Mobil sedang didaftarkan ${S.STAF.sa} dan part-nya disiapkan ${S.STAF.part}. Begitu part siap, tombol Tugaskan muncul di atas.`
  }
  if (siap.value.length && !pernah('cek_akhir') && !pernah('serahkan_langsung')) return `${siap.value[0].mobil} selesai dikerjakan. Ketuk mobilnya, lalu pilih cek akhir dulu atau langsung serahkan.`
  if (ruangTunggu.value.length && !pernah('sapa') && s.menit >= S.BUKA + 60) return 'Ada pelanggan di ruang tunggu. Datangi lewat tombol Tunggu di bawah dan jelaskan perkembangan mobilnya.'
  return ''
})

// ---- hasil
const hasil = computed(() => S.ringkasan(st.value))
const skor = computed(() => S.nilai(st.value))
const total = computed(() => S.skorTotal(skor.value))
const terlemah = computed(() => {
  const k = [...S.KOMPETENSI].sort((a, b) => skor.value[a.key] - skor.value[b.key])[0]
  return skor.value[k.key] < 90 ? k : null
})
const teksBagi = computed(() => {
  const r = hasil.value.rating
  return `Skor saya ${total.value} dari 100 di Simulasi Kepala Bengkel (${S.predikat(total.value)})${r == null ? '' : `, rating pelanggan ${angkaRating(r)} dari 5`}, ${targetCapai.value} dari ${sasaran.value.length} target tercapai. Coba pegang bengkelnya sendiri: ${window.location.origin}/simulasi-kabeng`
})
const dibagikan = ref(false)
const gagalBagi = ref(false)
async function bagikan() {
  try {
    // Lembar bagikan hanya di layar sentuh; di desktop teksnya disalin supaya selalu ada tanda berhasil.
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) { await navigator.share({ text: teksBagi.value }); return }
    await navigator.clipboard.writeText(teksBagi.value)
    dibagikan.value = true
    setTimeout(() => { dibagikan.value = false }, 2000)
  } catch (e) {
    // Pemain menutup lembar bagikan: bukan kegagalan.
    if (e?.name !== 'AbortError') gagalBagi.value = true
  }
}
const json = computed(() => JSON.stringify(S.laporan(st.value, nama.value), null, 2))
const disalin = ref(false)
const gagalSalin = ref(false)
async function salin() {
  try {
    await navigator.clipboard.writeText(json.value)
    disalin.value = true
    setTimeout(() => { disalin.value = false }, 2000)
  } catch { gagalSalin.value = true }
}
const catatan = computed(() => st.value.log.map((l) => ({ menit: l.menit, teks: teksLog(l) })).filter((l) => l.teks))
function teksLog(l) {
  const mobil = (id) => S.mobilById(st.value, id)?.mobil || id
  if (l.jenis === 'tugas') {
    const tim = l.mekanik.map((id) => `${namaMekanik(id)} (${S.sebutLevel(S.mekanikById(st.value, id).level)})`).join(' + ')
    return `${mobil(l.mobil)} (butuh ${S.sebutLevel(l.levelMobil)}) ke ${tim}${l.didahului.length ? `, padahal ${l.didahului.map(mobil).join(', ')} janjinya lebih dekat` : ''}`
  }
  if (l.jenis === 'kabari') return `Mengabari pemilik ${mobil(l.mobil)}`
  if (l.jenis === 'cek_akhir') return `Cek akhir ${mobil(l.mobil)}${l.cacat ? ', ada temuan' : ''}`
  if (l.jenis === 'serahkan_langsung') return `Serahkan ${mobil(l.mobil)} tanpa cek akhir${l.cacat ? ', ada kerusakan yang lolos' : ''}`
  if (l.jenis === 'kejadian') {
    const k = S.KEJADIAN.find((e) => e.id === l.kejadian)
    return `${k.judul}: ${k.opsi.find((o) => o.key === l.opsi).teks}`
  }
  if (l.jenis === 'dahulukan') return `Mendahulukan part ${mobil(l.mobil)}${l.terdekat ? '' : ', padahal ada mobil lain yang janjinya lebih dekat'}`
  if (l.jenis === 'sapa') return `Menyapa ${l.jumlah} pelanggan di ruang tunggu`
  if (l.jenis === 'dampingi') return `Mendampingi pekerjaan ${mobil(l.mobil)} sampai aman`
  if (l.jenis === 'kerja_ulang') return `${mobil(l.mobil)} harus dikerjakan ulang setelah cek akhir`
  if (l.jenis === 'tiba') return l.telat ? `Tiba di bengkel, terlambat ${l.telat} menit` : 'Tiba di bengkel'
  if (l.jenis === 'brief') return l.topik.length ? `Memimpin brief pagi, ${l.topik.length} topik` : 'Melewati brief pagi'
  if (l.jenis === 'jeda') return `Ngopi ${S.LAMA_JEDA} menit (ke-${l.ke})`
  if (l.jenis === 'bantu') return `${namaMekanik(l.mekanik)} diminta membantu ${namaMobil(l.mobil)}${l.menutup ? ', menutup kekurangan level' : ''}`
  if (l.jenis === 'istirahat') return l.tepat ? 'Mulai istirahat' : 'Mulai istirahat, lewat dari jam istirahat'
  if (l.jenis === 'lembur') return l.ya ? `Memutuskan lembur, ${l.sisa} mobil belum selesai` : `Memutuskan tutup, ${l.sisa} mobil belum selesai`
  if (l.jenis === 'menganggur') return `${l.jumlah} mekanik menganggur padahal ada mobil yang bisa dikerjakan`
  return ''
}
const kunjungan = computed(() => {
  const n = {}
  for (const l of st.value.log) if (l.jenis === 'keliling') n[l.titik] = (n[l.titik] || 0) + 1
  return S.TITIK.map((t) => `${t.nama} ${n[t.id] || 0} kali`).join(', ') + '.'
})
function ulang() {
  lencanaBaru.value = []
  akibat.value = null
  try { localStorage.removeItem(KUNCI) } catch { /* penyimpanan diblokir */ }
  rekorBaru.value = false
  gagalBagi.value = false
  tersimpan.value = null
  st.value = null
  pilihId.value = null
  seketika.value = true
  kunciPanggung.value++
  layar.value = 'awal'
  nextTick(() => { seketika.value = false })
}
</script>
