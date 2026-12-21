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
}

export const wedding = {
  couple: {
    groom: 'Mempelai Pria',
    bride: 'Mempelai Wanita',
    display: 'Pria & Wanita',
    hashtag: '#PriaWanita',
    parentGroom: 'Putra dari Bapak ... & Ibu ...',
    parentBride: 'Putri dari Bapak ... & Ibu ...',
  },

  date: {
    akad: '2025-07-13T09:00:00+07:00',
    rsvpDeadline: '2025-07-13T09:00:00+07:00',
  },

  events: [
    {
      id: 'tunangan',
      title: 'Acara Tunangan',
      dateLabel: 'Kamis, 13 Juni 2025',
      timeLabel: 'Pukul 09.00 WIB',
      description:
        'Momen awal perjalanan kami, mempertemukan dua keluarga untuk saling mengenal dan mengikat janji menuju masa depan bersama.',
      venue: 'Rumah Kediaman Mempelai Wanita',
      address: 'Jl. Jupiter 11 No.8, Lamongan',
      mapsUrl:
        'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d989.7211723385142!2d112.42495446961121!3d-7.13933096884685!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e77f75ef076a107%3A0x1d55735c674a82f3!2sJl.%20Jupiter%2011%20No.8%2C%20Tambakboyo%2C%20Tambakrigadung%2C%20Kec.%20Tikung%2C%20Kabupaten%20Lamongan%2C%20Jawa%20Timur%2062281!5e0!3m2!1sid!2sid!4v1747661830656!5m2!1sid!2sid',
    },
    {
      id: 'akad-resepsi',
      title: 'Akad & Resepsi Pernikahan',
      dateLabel: 'Minggu, 13 Juli 2025',
      timeLabel: 'Pukul 09.00 WIB - Selesai',
      description:
        'Dengan penuh syukur dan cinta, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu di hari bahagia kami.',
      venue: 'Rumah Kediaman Mempelai Wanita',
      address: 'Jl. Jupiter 11 No.8, Lamongan',
      mapsUrl:
        'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d989.7211723385142!2d112.42495446961121!3d-7.13933096884685!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e77f75ef076a107%3A0x1d55735c674a82f3!2sJl.%20Jupiter%2011%20No.8%2C%20Tambakboyo%2C%20Tambakrigadung%2C%20Kec.%20Tikung%2C%20Kabupaten%20Lamongan%2C%20Jawa%20Timur%2062281!5e0!3m2!1sid!2sid!4v1747661830656!5m2!1sid!2sid',
    },
  ] as WeddingEvent[],

  gift: {
    title: 'Amplop Digital',
    note: 'Terima kasih atas doa, restu, dan kehadiran Bapak/Ibu/Saudara/i yang menjadi bagian dari kebahagiaan kami.',
    accounts: [
      { bank: 'BNI', number: '1348542066', holder: 'Pria & Wanita' },
    ],
    trakteerUrl: 'https://trakteer.id/hunty/tip/embed/modal',
    trakteerEmbed:
      'https://edge-cdn.trakteer.id/js/trbtn-overlay.min.js?v=14-05-2025',
    qrisImage: 'assets/img/qris.png', // taruh gambar QRIS di sini (opsional)
  },

  rsvp: {
    whatsapp: '6281290320438',
    whatsappDisplay: '081 290 320 438',
    email: 'bot.hunting101@gmail.com',
  },

  story: {
    intro:
      'Kami pertama kali saling kenal lewat obrolan santai di WhatsApp. Waktu itu, aku cuma mau basa-basi, tapi pasangan hidupku ternyata orangnya hangat dan sopan banget. Makin ngobrol, makin nyaman. Awalnya teman biasa, tapi entah kenapa hati ini makin tertarik.',
    points: [
      'Obrolan singkat yang jadi awal cerita panjang.',
      'Perasaan tumbuh perlahan tapi pasti.',
      'Kami sama-sama belajar saling memahami.',
    ],
    chapters: [
      {
        title: 'Momen Spesial Pertama',
        text: 'Pertama kali ketemu langsung, aku deg-degan sih. Tapi dia tetap jadi dirinya yang tenang dan sopan. Dari situ aku makin yakin, dia orang yang aku cari.',
        image: 'assets/img/featured-members-1.jpg',
      },
      {
        title: 'Perjalanan Kami',
        text: 'Bukan selalu mulus. Ada saatnya kita saling diem, ada saatnya ketawa bareng. Tapi dari semua itu, kita belajar arti sabar dan komunikasi.',
        image: 'assets/img/featured-members-2.jpg',
      },
      {
        title: 'Menuju Hari Bahagia',
        text: 'Setelah saling mengenal, ngobrol dari hati ke hati, dan tentu aja minta restu keluarga — akhirnya kami mantap. Semoga acara nanti jadi awal dari hidup baru yang penuh cinta dan keberkahan.',
        image: 'assets/img/featured-members-3.jpg',
      },
    ],
    family: [
      {
        name: 'Ibu Mempelai Pria',
        role: 'Ibu',
        image: 'assets/img/member-1.jpg',
        desc: 'Sosok hangat yang selalu mendoakan dan menjadi tempat pulang terbaik dalam hidup mempelai pria.',
      },
      {
        name: 'Ibu Mempelai Wanita',
        role: 'Ibu',
        image: 'assets/img/member-2.jpg',
        desc: 'Sosok lembut yang selalu menyebarkan kasih dan cinta dalam kehidupan mempelai wanita.',
      },
      {
        name: 'Kak Anik',
        role: 'Juru Kunci & Intel',
        image: 'assets/img/member-3.jpg',
        desc: 'Penjaga rahasia, pengamat diam-diam, sekaligus sahabat tempat berbagi cerita di balik layar.',
      },
    ],
  },

  gallery: [
    'assets/img/gallery/gallery-1.jpg',
    'assets/img/gallery/gallery-2.jpg',
    'assets/img/gallery/gallery-3.jpg',
    'assets/img/gallery/gallery-4.jpg',
    'assets/img/gallery/gallery-5.jpg',
    'assets/img/gallery/gallery-6.jpg',
    'assets/img/gallery/gallery-7.jpg',
    'assets/img/gallery/gallery-8.jpg',
  ],

  // Avatar pemain (pengantin pria)
  playerAvatar: 'assets/img/avatar-player.png', // opsional; fallback = sprite prosedural
} as const;
