// ============================================================
//  SATU file pusat data undangan — ubah semua konten di sini
// ============================================================

export interface WeddingEvent {
  id: string;
  title: string;
  dateLabel: string;
  timeLabel: string;
  description: string;
  venue: string;
  address: string;
  mapsUrl: string;
  // TODO: query pencarian Google Maps untuk tombol "Petunjuk Arah"
  mapsQuery?: string;
  // TODO: jam pasti — dipakai untuk status & Google Calendar
  dateIso?: string;
}

export const wedding = {
  couple: {
    // TODO: isi data asli mempelai (sudah dianonimkan untuk repo publik)
    groom: 'Mempelai Pria',
    groomNick: 'Pria',
    bride: 'Mempelai Wanita',
    brideNick: 'Wanita',
    display: 'Pria & Wanita',
    hashtag: '#PriaWanita',
    // TODO: isi nama lengkap orang tua kedua mempelai
    parentGroom: 'Putra dari Bapak ... & Ibu ...',
    parentBride: 'Putri dari Bapak ... & Ibu ...',
  },

  date: {
    akad: '2025-12-27T09:00:00+07:00', // TODO: sesuaikan jam pasti akad
    rsvpDeadline: '2026-01-31T09:00:00+07:00',
  },

  events: [
    {
      id: 'akad',
      title: 'Akad Nikah',
      dateLabel: 'Sabtu, 27 Desember 2025',
      timeLabel: 'Pukul 09.00 WIB', // TODO: jam pasti
      description:
        'Pemberkatan janji suci di hadapan Allah SWT dan para saksi. Mari saksikan ikatan suci kami.',
      venue: 'Baitul Muttaqien of Sirrul Albab Foundation',
      address: 'Nganjuk, Jawa Timur',
      mapsUrl:
        'https://maps.google.com/maps?q=Baitul+Muttaqien+Sirrul+Albab+Foundation+Nganjuk&output=embed',
      mapsQuery: 'Baitul Muttaqien Sirrul Albab Foundation Nganjuk',
      dateIso: '2025-12-27T09:00:00+07:00', // TODO: jam pasti akad
    },
    {
      id: 'kua-walimatul',
      title: 'Pencatatan KUA & Walimatul Ursy',
      dateLabel: 'Sabtu, 31 Januari 2026',
      timeLabel: 'Pukul 11.00 WIB - Selesai', // TODO: jam pasti
      description:
        'Resepsi dan syukuran pernikahan. Dengan penuh sukacita, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu.',
      venue: 'KUA Citeureup',
      address: 'Citeureup, Bogor, Jawa Barat',
      mapsUrl:
        'https://maps.google.com/maps?q=KUA+Citeureup+Bogor&output=embed',
      mapsQuery: 'KUA Citeureup Bogor',
      dateIso: '2026-01-31T11:00:00+07:00', // TODO: jam pasti walimah
    },
  ] as WeddingEvent[],

  gift: {
    title: 'Amplop Digital',
    note: 'Terima kasih atas doa, restu, dan kehadiran Bapak/Ibu/Saudara/i yang menjadi bagian dari kebahagiaan kami.',
    accounts: [
      // TODO: ganti dengan nomor rekening & QRIS resmi
      { bank: 'BNI', number: '0000000000', holder: 'Pria & Wanita' },
    ],
    // TODO: ganti qris.png dengan gambar QRIS resmi dari bank
    qrisImage: 'assets/img/qris.png',
  },

  rsvp: {
    // TODO: verifikasi nomor WhatsApp aktif tujuan RSVP (sudah dianonimkan)
    whatsapp: '',
    whatsappDisplay: '',
    email: '',
  },

  social: {
    // TODO: verifikasi handle resmi (sudah dianonimkan)
    handle: '',
    youtube: '#',
    tiktok: '#',
    instagram: '#',
  },

  story: {
    verse: '"Dan di antara tanda-tanda kebesaran-Nya ialah Dia menciptakan pasangan-pasangan untukmu…" — QS. Ar-Rum: 21',
    intro:
      'Kami pertama kali saling kenal lewat obrolan santai di WhatsApp. Waktu itu, aku (pria) cuma mau basa-basi, tapi dia (wanita) ternyata orangnya hangat dan sopan banget. Makin ngobrol, makin nyaman. Awalnya teman biasa, tapi entah kenapa hati ini makin tertarik.',
    points: [
      'Obrolan singkat yang jadi awal cerita panjang.',
      'Perasaan tumbuh perlahan tapi pasti.',
      'Kami sama-sama belajar saling memahami.',
    ],
    chapters: [
      {
        title: 'Momen Spesial Pertama',
        text: 'Pertama kali ketemu langsung, aku deg-degan sih. Tapi dia tetap jadi dirinya yang tenang dan sopan. Dari situ aku makin yakin, dia orang yang aku cari.',
        image: 'assets/img/featured-members-1.svg',
      },
      {
        title: 'Perjalanan Kami',
        text: 'Bukan selalu mulus. Ada saatnya kita saling diem, ada saatnya ketawa bareng. Tapi dari semua itu, kita belajar arti sabar dan komunikasi.',
        image: 'assets/img/featured-members-2.svg',
      },
      {
        title: 'Menuju Hari Bahagia',
        text: 'Setelah saling mengenal, ngobrol dari hati ke hati, dan tentu aja minta restu keluarga — akhirnya kami mantap. Semoga acara nanti jadi awal dari hidup baru yang penuh cinta dan keberkahan.',
        image: 'assets/img/featured-members-3.svg',
      },
    ],
    family: [
      {
        name: 'Ibu Mempelai Pria',
        role: 'Ibu',
        image: 'assets/img/member-1.svg',
        desc: 'Sosok hangat yang selalu mendoakan dan menjadi tempat pulang terbaik dalam hidup mempelai pria.',
      },
      {
        name: 'Ibu Mempelai Wanita',
        role: 'Ibu',
        image: 'assets/img/member-2.svg',
        desc: 'Sosok lembut yang selalu menyebarkan kasih dan cinta dalam kehidupan mempelai wanita.',
      },
      {
        name: 'Panitia',
        role: 'Juru Kunci & Intel',
        image: 'assets/img/member-3.svg',
        desc: 'Penjaga rahasia, pengamat diam-diam, sekaligus sahabat tempat berbagi cerita di balik layar.',
      },
    ],
  },

  gallery: [
    'assets/img/gallery/gallery-1.svg',
    'assets/img/gallery/gallery-2.svg',
    'assets/img/gallery/gallery-3.svg',
    'assets/img/gallery/gallery-4.svg',
    'assets/img/gallery/gallery-5.svg',
    'assets/img/gallery/gallery-6.svg',
    'assets/img/gallery/gallery-7.svg',
    'assets/img/gallery/gallery-8.svg',
  ],

  // Avatar pemain = sprite prosedural (kemeja batik + peci) di sprites.ts
} as const;
