window.LETTER_CONTENT = Object.freeze({
  assets: {
    background: './assets/Couple.MP4', // background video: replace the file, or point to a new path
    music: './assets/MyBeatingHeart.FLAC',
  },

  animation: {
    envelopeScale: 1,     // 1.5 = เปิดซองและเลื่อนการ์ดช้าลง 50%
    textRevealMs: 1450,   // เวลาที่ประโยคใหม่ค่อย ๆ ชัดขึ้น
    textFadeMs: 500,      // เวลาที่ข้อความเดิมค่อย ๆ จาง
    textBlankMs: 240,     // เว้นกระดาษว่างก่อนขึ้นข้อความใหม่
  },

  cover: {
    title: 'For Pang',
    teaser: 'พี่มีอะไรอยากจะบอกหนูแหละ',
    hint: 'please click the envelope ♡',
    envelopeLabel: 'ซองจดหมาย กดเพื่อเปิด', // read by screen readers only
  },

  letter: {
    greeting: 'To Pang',
    // Edit these five entries. Each tap replaces the sentence on the card.
    lines: [
      'พิมพ์โค้ดมาตั้งหลายบรรทัด',
      'เพิ่งมาเขินเอาตรงบรรทัดนี้แหละ',
      'เวลาเจออะไรน่ารัก ๆ เรามักคิดว่า “อันนี้ต้องส่งให้เธอดู”',
      { text: 'แค่เราชอบเธอนะ', style: 'highlight' },
      'ตั้งแต่นี้ไป พี่ขอดูแลหนูได้มั้ยครับ',
    ],
    nextHint: 'please click ♡',
  },

  question: {
    title: 'เรามาเป็นแฟนกันนะ',
    yes: 'เป็นสิ',
    later: 'ขอคิดก่อนนะ',
  },

  celebration: {
    title: 'เย้ เป็นแฟนกันแล้วนะ',
    text: 'ตอนนี้เธอคงเห็นแล้วว่าเรายิ้มกว้างแค่ไหน',
    callout: 'บอกเราผ่านวิดีโอคอลนี้ด้วยนะ',
  },

  ui: {
    // The music button is an icon now; these are only its tooltip / screen-reader labels.
    musicPlay: 'เปิดเพลง',
    musicPause: 'พักเพลง',
    musicRetry: 'ลองเปิดเพลง',
    shareLabel: 'แชร์หน้าอ่านให้คนส่งดู และส่งอีเมลแจ้งเมื่อเรากด “เป็นสิ”',
  },
});
