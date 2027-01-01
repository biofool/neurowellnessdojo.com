#!/usr/bin/env python3
"""Regenerate KC-dds-ref/NeuroWellnessReferral.pdf (the Dr. Clemans referral
card). Rebuilt 2027-01-01 (#348): the original .odt source is lost and the
card carried a misspelled email domain, a dead link, a wrong session length
and spelling errors. Data correctness over art: clean layout, same content.

Deps: reportlab, qrcode (pip). Run: python3 scripts/build_referral_card.py
"""
import qrcode
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader

OUT = 'KC-dds-ref/NeuroWellnessReferral.pdf'
W, H = 792, 612  # landscape letter, matches the original card
URL = 'https://neurowellnessdojo.com/referral/'
EMAIL = 'coach@neurowellnessdojo.com'

c = canvas.Canvas(OUT, pagesize=(W, H))
c.setTitle('NeuroWellnessCard')
c.setAuthor('Kenneth Kron')

ink = HexColor('#2f3a36')
c.setFillColor(HexColor('#eef3ef'))
c.rect(0, 0, W, H, stroke=0, fill=1)
c.setFillColor(HexColor('#dfe9e2'))
c.rect(0, 0, 60, H, stroke=0, fill=1)
c.rect(W - 60, 0, 60, H, stroke=0, fill=1)

cx = W / 2
c.setFillColor(ink)
c.setFont('Times-Roman', 22)
c.drawCentredString(cx, H - 80, 'Kenneth Kron')
c.setFont('Times-Roman', 20)
c.drawCentredString(cx, H - 108, 'Neuro Wellness Coach')
c.drawCentredString(cx, H - 136, '1.650.388.0881')
c.setFillColor(HexColor('#2a4d8f'))
c.drawCentredString(cx, H - 164, EMAIL)
c.setFillColor(ink)
c.drawCentredString(cx, H - 192, URL)

# Session length matches referral/index.php — twenty minutes, free.
rows = [
    ('Stress Reduction, Relaxation, And', 'Mindfulness'),
    ('Personalized Neuro Wellness Coaching', '(Building Resilience and Habit Changing)'),
    ('Somatic Practices', '(Breath Work & Integrative Movement)'),
]
y = H - 260
for line1, line2 in rows:
    c.setFillColor(HexColor('#ffffff'))
    c.roundRect(100, y - 46, 430, 64, 8, stroke=0, fill=1)
    c.setFillColor(ink)
    c.setFont('Times-Roman', 17)
    c.drawString(130, y - 12, line1)
    c.drawString(130, y - 36, line2)
    y -= 100

c.saveState()
c.translate(612, 240)
c.rotate(14)
c.setFont('Times-Bold', 15)
c.setFillColor(ink)
c.drawCentredString(0, 30, 'Mention Dr Clemans referral and')
c.drawCentredString(0, 8, 'your first 20 minute session is free')
c.restoreState()

qr = qrcode.make(URL, box_size=8, border=1)
qr.save('/tmp/nwd_qr.png')
c.drawImage(ImageReader('/tmp/nwd_qr.png'), W - 150, 40, width=96, height=96)
c.setFont('Times-Roman', 10)
c.drawCentredString(W - 102, 28, 'scan or visit the link above')

c.showPage()
c.save()
print(f'written {OUT}')
