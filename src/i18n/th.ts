import type { Dict } from './vi';

export const th: Dict = {
  'nav.main': 'เมนูหลัก', 'nav.kanji': 'คันจิ', 'nav.tango': 'คำศัพท์', 'nav.bunpo': 'ไวยากรณ์', 'nav.jlpt': 'JLPT', 'nav.roadmap': 'แผนเรียน',
  'nav.review': 'ทบทวน', 'nav.write': 'ฝึกเขียน', 'nav.notebooks': 'สมุดโน้ต', 'nav.print': 'ใบงาน', 'nav.leaderboard': 'อันดับ', 'nav.settings': 'ตั้งค่า', 'nav.more': 'เพิ่มเติม', 'nav.personal': 'ส่วนตัว', 'nav.widget': 'วิดเจ็ต',

  'c.login': 'เข้าสู่ระบบ', 'c.register': 'สมัครสมาชิก', 'c.logout': 'ออกจากระบบ', 'c.save': 'บันทึก', 'c.saved': 'บันทึกแล้ว', 'c.cancel': 'ยกเลิก', 'c.delete': 'ลบ',
  'c.rename': 'เปลี่ยนชื่อ', 'c.create': 'สร้าง', 'c.close': 'ปิด', 'c.check': 'ตรวจคำตอบ', 'c.next': 'ข้อต่อไป', 'c.correct': 'ถูกต้อง', 'c.wrong': 'ยังไม่ถูก',
  'c.answer': 'เฉลย', 'c.skip': 'ยอมแพ้ข้อนี้', 'c.start': 'เริ่ม', 'c.restart': 'เริ่มใหม่', 'c.retryWrong': 'ทำข้อที่ผิดอีกครั้ง {n} ข้อ', 'c.score': 'ถูก {n}/{total} ข้อ',
  'c.loginToSave': 'เข้าสู่ระบบเพื่อบันทึก', 'c.failed': 'บันทึกไม่สำเร็จ ลองอีกครั้ง', 'c.words': '{n} คำ', 'c.chars': '{n} ตัว', 'c.kanjiLevel': 'คันจิ N{n}',

  'auth.loginSub': 'บันทึกความคืบหน้าและตารางทบทวน', 'auth.registerTitle': 'สร้างบัญชี', 'auth.registerSub': 'เข้าสู่ระบบเพื่อดูเนื้อหาทั้งหมดและบันทึกความคืบหน้า',
  'auth.email': 'อีเมล', 'auth.password': 'รหัสผ่าน', 'auth.confirm': 'ยืนยันรหัสผ่าน', 'auth.name': 'ชื่อที่แสดง', 'auth.nameHint': 'ไม่บังคับ แสดงในตารางอันดับ',
  'auth.passwordHint': 'อย่างน้อย 8 ตัวอักษร', 'auth.noAccount': 'ยังไม่มีบัญชี?', 'auth.haveAccount': 'มีบัญชีแล้ว?',

  'acc.open': 'เปิดเมนูบัญชี', 'acc.account': 'บัญชี', 'acc.admin': 'แก้ไขเนื้อหา', 'acc.streak': 'ต่อเนื่อง {n} วัน', 'acc.xpToday': 'วันนี้ {n} XP',

  'disp.title': 'การแสดงผล', 'disp.theme': 'ธีม', 'disp.light': 'สว่าง', 'disp.dark': 'มืด', 'disp.system': 'ตามระบบ', 'disp.language': 'ภาษา',
  'disp.furigana': 'ฟุริงานะ', 'disp.on': 'เปิด', 'disp.off': 'ปิด',

  'mode.list': 'รายการ', 'mode.flashcard': 'แฟลชการ์ด', 'mode.quiz': 'แบบทดสอบ', 'mode.cram': 'ท่องจำ', 'mode.cloze': 'เติมคำ', 'mode.listen': 'ฝึกฟัง', 'mode.game': 'เกม',
  'cram.reading': 'คำอ่าน', 'cram.hanviet': 'เสียงฮั่นเหวียด', 'cram.placeReading': 'พิมพ์โรมาจิ ระบบจะแปลงเป็นคานะ', 'cram.placeHanviet': 'พิมพ์เสียงฮั่นเหวียด (ไม่ต้องใส่วรรณยุกต์)',
  'cram.hint': 'คำใบ้ ({n}/{max})', 'cram.note': 'คำที่ผิดจะกลับมาท้ายรอบจนกว่าจะตอบถูก', 'cram.left': 'เหลือ {n} คำ',
  'cloze.title': 'เลือกคำเติมในช่องว่าง', 'sent.none': 'บทนี้ยังไม่มีประโยคตัวอย่างที่เหมาะสม',
  'listen.title': 'ฟังแล้วเรียงประโยค', 'listen.arrange': 'เรียงคำ', 'listen.type': 'พิมพ์ตาม', 'listen.play': 'เล่น', 'listen.speed': 'ความเร็ว', 'listen.empty': 'แตะคำด้านล่างตามลำดับที่ได้ยิน',
  'listen.place': 'พิมพ์ประโยคที่ได้ยิน (คานะหรือคันจิ)', 'listen.noVoice': 'เบราว์เซอร์นี้ไม่มีเสียงภาษาญี่ปุ่น ติดตั้งในการตั้งค่าระบบแล้วโหลดหน้าใหม่',

  'lb.title': 'ตารางอันดับ', 'lb.sub': 'XP จากการทบทวน ฝึกฝน ทำข้อสอบ และเรียนคันจิ สัปดาห์เริ่มวันจันทร์ (เวลาเวียดนาม)', 'lb.week': 'สัปดาห์นี้', 'lb.month': 'เดือนนี้', 'lb.all': 'ทั้งหมด',
  'lb.empty': 'ยังไม่มีใครได้คะแนนในช่วงนี้', 'lb.you': 'คุณ',

  'set.profile': 'โปรไฟล์', 'set.timezone': 'เขตเวลา', 'set.timezoneHint': 'ใช้นับวันเรียนต่อเนื่อง', 'set.best': 'ต่อเนื่องนานที่สุด', 'set.total': 'XP รวม', 'set.streak': 'ต่อเนื่องตอนนี้', 'set.today': 'XP วันนี้',

  'home.lookup': 'ค้นหาคันจิ', 'home.draw': 'หรือวาดคันจิ', 'home.title': 'คันจิตามระดับ JLPT', 'home.sub': 'เลือกตัวอักษรเพื่อดูวิธีเขียน คำอ่าน และเพิ่มในการทบทวน', 'home.radicals': 'บุชุ', 'home.roadmap': 'แผนเรียนวันละ 10 ตัว',
  'tango.title': 'คำศัพท์ JLPT', 'tango.alphabet': 'ตารางคานะ', 'bunpo.title': 'ไวยากรณ์ JLPT', 'bunpo.conjugation': 'ผันกริยา', 'bunpo.sentence': 'วิเคราะห์ประโยค', 'bunpo.particles': 'คำช่วย',
  'jlpt.title': 'ข้อสอบฝึก JLPT', 'road.title': 'แผนเรียนคันจิ', 'road.days': 'วันที่เรียนแล้ว', 'road.kanji': 'คันจิที่ดูแล้ว', 'road.progress': 'ความคืบหน้า', 'road.streak': 'วันต่อเนื่อง',
  'rev.due': 'ถึงกำหนด', 'rev.new': 'การ์ดใหม่', 'rev.total': 'การ์ดทั้งหมด', 'rev.show': 'ดูเฉลย', 'rev.words': 'คำศัพท์', 'rev.grammar': 'ไวยากรณ์',
};
