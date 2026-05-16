"""
╔══════════════════════════════════════════════════════════════╗
║  Sweet Food — mailer.py                                      ║
║  Email notification system using Gmail SMTP                  ║
║  Completely free — no payment required                       ║
╚══════════════════════════════════════════════════════════════╝

Emails sent:
  1. To DONOR  — when someone requests their food
  2. To RECEIVER — confirmation when enquiry submitted
  3. To ADMIN  — when new food listing added
  4. To ADMIN  — when new enquiry received
"""

import smtplib
import os
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime

# ─── Load from .env ───────────────────────────────────────────
MAIL_EMAIL    = os.environ.get('MAIL_EMAIL', '')
MAIL_PASSWORD = os.environ.get('MAIL_PASSWORD', '')
ADMIN_EMAIL   = os.environ.get('ADMIN_EMAIL', MAIL_EMAIL)


def _send(to_email: str, subject: str, html: str, text: str = '') -> bool:
    """
    Core send function.
    Returns True on success, False on failure (never raises).
    """
    if not MAIL_EMAIL or not MAIL_PASSWORD:
        print('   ⚠️  Mailer: MAIL_EMAIL or MAIL_PASSWORD not set in .env — skipping email.')
        return False

    try:
        msg = MIMEMultipart('alternative')
        msg['Subject'] = subject
        msg['From']    = f'Sweet Food <{MAIL_EMAIL}>'
        msg['To']      = to_email

        # Plain text fallback
        if text:
            msg.attach(MIMEText(text, 'plain'))

        # HTML version
        msg.attach(MIMEText(html, 'html'))

        # Connect to Gmail SMTP
        with smtplib.SMTP_SSL('smtp.gmail.com', 465) as server:
            server.login(MAIL_EMAIL, MAIL_PASSWORD)
            server.sendmail(MAIL_EMAIL, to_email, msg.as_string())

        print(f'   ✅ Email sent → {to_email} | {subject}')
        return True

    except smtplib.SMTPAuthenticationError:
        print('   ❌ Email auth failed — check MAIL_EMAIL and MAIL_PASSWORD in .env')
        return False
    except Exception as e:
        print(f'   ❌ Email failed: {e}')
        return False


# ─── Email Templates ──────────────────────────────────────────

def _base_template(content: str) -> str:
    """Wrap content in a clean branded HTML email layout."""
    return f"""
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <style>
    * {{ margin:0; padding:0; box-sizing:border-box; }}
    body {{ font-family: 'Segoe UI', Arial, sans-serif; background:#f5f0e8; color:#1c1c1c; }}
    .wrapper {{ max-width:600px; margin:0 auto; padding:24px 16px; }}
    .card {{ background:#ffffff; border-radius:16px; overflow:hidden; box-shadow:0 4px 24px rgba(0,0,0,0.08); }}
    .header {{ background:linear-gradient(135deg,#e8903a,#e8614a); padding:32px 32px 24px; text-align:center; }}
    .header .logo {{ font-size:28px; font-weight:700; color:#fff; letter-spacing:-0.5px; }}
    .header .logo span {{ opacity:0.85; font-weight:300; }}
    .header .tagline {{ color:rgba(255,255,255,0.85); font-size:13px; margin-top:6px; }}
    .body {{ padding:32px; }}
    .greeting {{ font-size:20px; font-weight:600; margin-bottom:12px; color:#1c1c1c; }}
    .text {{ font-size:15px; color:#4a4a4a; line-height:1.7; margin-bottom:16px; }}
    .info-box {{ background:#fff8f0; border:1px solid rgba(232,144,58,0.2); border-radius:12px; padding:20px; margin:20px 0; }}
    .info-row {{ display:flex; gap:10px; padding:8px 0; border-bottom:1px solid rgba(232,224,213,0.6); font-size:14px; }}
    .info-row:last-child {{ border-bottom:none; }}
    .info-label {{ color:#6b6b6b; min-width:130px; font-weight:500; }}
    .info-value {{ color:#1c1c1c; font-weight:400; }}
    .highlight {{ color:#e8903a; font-weight:600; }}
    .ref-badge {{ display:inline-block; background:#f5f0e8; border:1px solid #e8d5b7; border-radius:8px; padding:6px 14px; font-family:monospace; font-size:14px; color:#6b6b6b; margin:8px 0; }}
    .cta-btn {{ display:inline-block; background:linear-gradient(135deg,#e8903a,#e8614a); color:#fff !important; text-decoration:none; padding:14px 28px; border-radius:50px; font-size:15px; font-weight:600; margin:16px 0; }}
    .divider {{ border:none; border-top:1px solid #f0e8dc; margin:24px 0; }}
    .footer {{ background:#f5f0e8; padding:20px 32px; text-align:center; }}
    .footer p {{ font-size:12px; color:#9b9b9b; line-height:1.6; }}
    .footer .brand {{ color:#e8903a; font-weight:600; }}
    .green-box {{ background:#f0f9f5; border:1px solid rgba(61,107,89,0.2); border-radius:12px; padding:20px; margin:20px 0; }}
    .urgent {{ background:#fff3f0; border:1px solid rgba(232,97,74,0.2); border-radius:8px; padding:10px 14px; font-size:13px; color:#c0392b; margin-top:12px; }}
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="card">
      <div class="header">
        <div class="logo">🌾 Sweet <span>Food</span></div>
        <div class="tagline">Sharing warmth, one meal at a time</div>
      </div>
      <div class="body">
        {content}
      </div>
      <div class="footer">
        <p>This email was sent by <span class="brand">Sweet Food Platform</span>.<br/>
        Connecting food donors with people in need across India.</p>
      </div>
    </div>
  </div>
</body>
</html>"""


# ─── 1. Notify Donor — food requested ─────────────────────────
def notify_donor_food_requested(donor_contact: str, enquiry: dict, listing: dict) -> bool:
    """
    Send email to donor when someone requests their food.
    donor_contact: donor's email address (if available)
    """
    if not donor_contact or '@' not in donor_contact:
        # Donor has no email — skip silently
        return False

    food_name    = listing.get('food_name', 'your food')
    donor_name   = listing.get('donor_name', 'there')
    req_name     = enquiry.get('name', 'Someone')
    req_contact  = enquiry.get('contact', 'N/A')
    req_location = enquiry.get('location', 'N/A')
    req_people   = enquiry.get('people', 'N/A')
    req_urgency  = enquiry.get('urgency', 'today')
    req_message  = enquiry.get('message', '')
    ref          = f"ENQ-{str(enquiry.get('id', '00000')).zfill(5)}"

    content = f"""
    <div class="greeting">Hello {donor_name}! 🎉</div>
    <p class="text">
      Great news — someone has requested your food listing on Sweet Food.
      Please contact them as soon as possible to arrange pickup.
    </p>

    <div class="info-box">
      <div style="font-size:13px;font-weight:600;color:#e8903a;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:12px;">
        📦 Your Listing
      </div>
      <div class="info-row">
        <span class="info-label">Food Name</span>
        <span class="info-value highlight">{food_name}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Quantity</span>
        <span class="info-value">{listing.get('quantity', 'N/A')}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Pickup Time</span>
        <span class="info-value">{listing.get('pickup_time', 'N/A')}</span>
      </div>
    </div>

    <div class="green-box">
      <div style="font-size:13px;font-weight:600;color:#2d4a3e;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:12px;">
        🙏 Requested By
      </div>
      <div class="info-row">
        <span class="info-label">Name / Org</span>
        <span class="info-value highlight">{req_name}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Contact Number</span>
        <span class="info-value">{req_contact}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Location</span>
        <span class="info-value">{req_location}</span>
      </div>
      <div class="info-row">
        <span class="info-label">People to Feed</span>
        <span class="info-value">{req_people}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Urgency</span>
        <span class="info-value">{req_urgency}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Message</span>
        <span class="info-value">{req_message}</span>
      </div>
    </div>

    <p class="text">
      <strong>Reference Number:</strong><br/>
      <span class="ref-badge">{ref}</span>
    </p>

    <div class="urgent">
      ⚡ Please call or WhatsApp <strong>{req_contact}</strong> as soon as possible
      to confirm pickup arrangements.
    </div>
    """

    return _send(
        to_email=donor_contact,
        subject=f'🍱 Someone requested your "{food_name}" — Sweet Food',
        html=_base_template(content),
        text=f'Hi {donor_name}, {req_name} has requested your food listing "{food_name}". Contact them at {req_contact}. Reference: {ref}'
    )


# ─── 2. Notify Receiver — enquiry confirmation ─────────────────
def notify_receiver_confirmation(receiver_email: str, enquiry: dict, listing: dict) -> bool:
    """
    Send confirmation email to the receiver after submitting an enquiry.
    """
    if not receiver_email or '@' not in receiver_email:
        return False

    food_name   = listing.get('food_name', 'the requested food')
    req_name    = enquiry.get('name', 'there')
    ref         = f"ENQ-{str(enquiry.get('id', '00000')).zfill(5)}"
    donor_loc   = listing.get('location', 'N/A')
    pickup_time = listing.get('pickup_time', 'N/A')

    content = f"""
    <div class="greeting">Hi {req_name}! ✅</div>
    <p class="text">
      Your food request has been successfully submitted on Sweet Food.
      Our team will connect you with the donor within <strong>2 hours</strong>.
    </p>

    <div class="info-box">
      <div style="font-size:13px;font-weight:600;color:#e8903a;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:12px;">
        📋 Your Request Details
      </div>
      <div class="info-row">
        <span class="info-label">Reference No.</span>
        <span class="info-value highlight">{ref}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Food Requested</span>
        <span class="info-value">{food_name}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Donor Location</span>
        <span class="info-value">{donor_loc}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Pickup Time</span>
        <span class="info-value">{pickup_time}</span>
      </div>
      <div class="info-row">
        <span class="info-label">People to Feed</span>
        <span class="info-value">{enquiry.get('people', 'N/A')}</span>
      </div>
    </div>

    <p class="text">
      Save your reference number <strong>{ref}</strong> — you may need it
      if you contact our support team.
    </p>
    <p class="text">
      Thank you for using Sweet Food. Together we can make sure no meal goes to waste! 🌾
    </p>
    """

    return _send(
        to_email=receiver_email,
        subject=f'✅ Request Confirmed — {ref} | Sweet Food',
        html=_base_template(content),
        text=f'Hi {req_name}, your food request has been submitted. Reference: {ref}. Food: {food_name}. We will contact you within 2 hours.'
    )


# ─── 3. Notify Admin — new food listing ───────────────────────
def notify_admin_new_listing(listing: dict) -> bool:
    """Send admin email when a new food listing is added."""
    if not ADMIN_EMAIL:
        return False

    food_name  = listing.get('food_name', 'Unknown')
    donor_name = listing.get('donor_name', 'Unknown')
    ref        = f"FOOD-{str(listing.get('id', '00000')).zfill(5)}"
    now        = datetime.now().strftime('%d %b %Y, %I:%M %p')

    content = f"""
    <div class="greeting">New Food Listing Added 📦</div>
    <p class="text">A new food listing has been submitted on the Sweet Food platform.</p>

    <div class="info-box">
      <div class="info-row">
        <span class="info-label">Reference</span>
        <span class="info-value highlight">{ref}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Food Name</span>
        <span class="info-value">{food_name}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Food Type</span>
        <span class="info-value">{listing.get('food_type','N/A')}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Quantity</span>
        <span class="info-value">{listing.get('quantity','N/A')}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Serves</span>
        <span class="info-value">{listing.get('serves','N/A')} people</span>
      </div>
      <div class="info-row">
        <span class="info-label">Donor Name</span>
        <span class="info-value">{donor_name}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Contact</span>
        <span class="info-value">{listing.get('contact','N/A')}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Location</span>
        <span class="info-value">{listing.get('location','N/A')}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Pickup Time</span>
        <span class="info-value">{listing.get('pickup_time','N/A')}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Submitted At</span>
        <span class="info-value">{now}</span>
      </div>
    </div>
    """

    return _send(
        to_email=ADMIN_EMAIL,
        subject=f'📦 New Listing: {food_name} by {donor_name} | Sweet Food',
        html=_base_template(content),
        text=f'New listing {ref}: {food_name} by {donor_name}. Contact: {listing.get("contact")}. Location: {listing.get("location")}.'
    )


# ─── 4. Notify Admin — new enquiry ────────────────────────────
def notify_admin_new_enquiry(enquiry: dict, listing: dict) -> bool:
    """Send admin email when a new food request / enquiry is submitted."""
    if not ADMIN_EMAIL:
        return False

    ref  = f"ENQ-{str(enquiry.get('id', '00000')).zfill(5)}"
    now  = datetime.now().strftime('%d %b %Y, %I:%M %p')

    content = f"""
    <div class="greeting">New Food Request Received 🙏</div>
    <p class="text">A new food request has been submitted on the Sweet Food platform.</p>

    <div class="info-box">
      <div class="info-row">
        <span class="info-label">Reference</span>
        <span class="info-value highlight">{ref}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Requested By</span>
        <span class="info-value">{enquiry.get('name','N/A')}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Contact</span>
        <span class="info-value">{enquiry.get('contact','N/A')}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Location</span>
        <span class="info-value">{enquiry.get('location','N/A')}</span>
      </div>
      <div class="info-row">
        <span class="info-label">People to Feed</span>
        <span class="info-value">{enquiry.get('people','N/A')}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Urgency</span>
        <span class="info-value">{enquiry.get('urgency','N/A')}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Food Requested</span>
        <span class="info-value">{listing.get('food_name','General request')}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Message</span>
        <span class="info-value">{enquiry.get('message','N/A')}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Submitted At</span>
        <span class="info-value">{now}</span>
      </div>
    </div>
    """

    return _send(
        to_email=ADMIN_EMAIL,
        subject=f'🙏 New Request {ref} from {enquiry.get("name","Unknown")} | Sweet Food',
        html=_base_template(content),
        text=f'New enquiry {ref} from {enquiry.get("name")}. Contact: {enquiry.get("contact")}. People: {enquiry.get("people")}.'
    )