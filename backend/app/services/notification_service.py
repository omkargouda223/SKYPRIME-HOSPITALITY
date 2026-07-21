"""
Notification Service - Real SMTP email delivery with fallback to logging.

Provides both a class-based interface (NotificationService) and
module-level functions that match the existing notifications.py signatures.
"""

import logging
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.application import MIMEApplication
from typing import Optional

from ..config import settings

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class NotificationService:
    """
    Handles email and WhatsApp notifications.
    Uses real SMTP when credentials are configured, falls back to logging.
    """

    def __init__(self):
        self.smtp_host = settings.SMTP_HOST or "smtp.gmail.com"
        self.smtp_port = settings.SMTP_PORT or 587
        self.smtp_username = settings.SMTP_USERNAME
        self.smtp_password = settings.SMTP_PASSWORD
        self.smtp_from = settings.SMTP_FROM or self.smtp_username
        self._smtp_configured = bool(
            self.smtp_username
            and self.smtp_password
            and self.smtp_username != "your-email@gmail.com"
        )

    @property
    def is_smtp_configured(self) -> bool:
        """Check if real SMTP credentials are available."""
        return self._smtp_configured

    def send_email(self, to_email: str, subject: str, body: str, html: bool = False, pdf_attachment: Optional[bytes] = None, pdf_filename: Optional[str] = None) -> bool:
        """
        Send an email via SMTP. Falls back to logging if SMTP is not configured.

        Args:
            to_email: Recipient email address.
            subject: Email subject line.
            body: Email body content.
            html: If True, send as HTML email; otherwise plain text.
            pdf_attachment: Optional bytes of a PDF file to attach.
            pdf_filename: Optional filename for the PDF attachment.

        Returns:
            True if sent (or logged) successfully, False on error.
        """
        if not self.is_smtp_configured:
            logger.info("--- EMAIL (SMTP not configured, logging instead) ---")
            logger.info(f"To: {to_email}")
            logger.info(f"Subject: {subject}")
            logger.info(f"Body: {body}")
            if pdf_attachment:
                logger.info(f"Attachment: {pdf_filename} ({len(pdf_attachment)} bytes)")
            logger.info("-----------------------------------------------------")
            return True

        try:
            msg = MIMEMultipart("mixed")
            msg["From"] = self.smtp_from
            msg["To"] = to_email
            msg["Subject"] = subject

            content_type = "html" if html else "plain"
            msg.attach(MIMEText(body, content_type, "utf-8"))
            
            if pdf_attachment and pdf_filename:
                pdf_part = MIMEApplication(pdf_attachment, _subtype="pdf")
                pdf_part.add_header('Content-Disposition', 'attachment', filename=pdf_filename)
                msg.attach(pdf_part)

            with smtplib.SMTP(self.smtp_host, self.smtp_port) as server:
                server.ehlo()
                server.starttls()
                server.ehlo()
                server.login(self.smtp_username, self.smtp_password)
                server.sendmail(self.smtp_from, to_email, msg.as_string())

            logger.info(f"Email sent successfully to {to_email}: {subject}")
            return True

        except smtplib.SMTPAuthenticationError:
            logger.error(f"SMTP authentication failed for {self.smtp_username}. "
                         "Check your Gmail App Password.")
            return False
        except smtplib.SMTPException as e:
            logger.error(f"SMTP error sending email to {to_email}: {e}")
            return False
        except Exception as e:
            logger.error(f"Unexpected error sending email to {to_email}: {e}")
            return False

    def send_whatsapp(self, phone: str, message: str) -> bool:
        """
        Send a WhatsApp notification.
        Currently logs the message; integrate with Twilio/Meta API for production.
        """
        logger.info(f"--- WHATSAPP NOTIFICATION ---")
        logger.info(f"To: {phone}")
        logger.info(f"Message: {message}")
        logger.info(f"-----------------------------")
        return True

    def notify_booking_confirmation(
        self,
        email: str,
        phone: Optional[str],
        booking_data: dict,
    ) -> None:
        """Send booking confirmation notifications via email and WhatsApp."""
        booking_ref = booking_data.get('booking_reference', 'N/A')
        service_name = booking_data.get('service_name', 'Airport Service')
        total_amount = booking_data.get('total_amount', 0.0)
        currency = booking_data.get('currency', 'INR')

        subject = f"SkyPrime Booking Confirmed: {booking_ref}"
        body = f"""Dear Customer,
    
Your booking for {service_name} has been received and is currently being processed.

Booking Reference: {booking_ref}
Amount: {currency} {total_amount}

Please find your official Tax Invoice attached to this email.

Thank you for choosing SkyPrime Hospitality.
"""
        from ..utils.pdf_generator import generate_invoice_pdf
        import traceback
        try:
            pdf_bytes = generate_invoice_pdf(booking_data)
        except Exception as e:
            logger.error(f"Failed to generate PDF: {e}\\n{traceback.format_exc()}")
            pdf_bytes = None

        filename = f"Invoice_{booking_ref}.pdf"

        # 1. Send to Customer
        self.send_email(email, subject, body, pdf_attachment=pdf_bytes, pdf_filename=filename)
        
        # 2. Send to Admin
        admin_subject = f"New Booking Received - {booking_data['booking_reference']}"
        admin_body = f"A new booking has been created.\n\nBooking Reference: {booking_data['booking_reference']}\nTravel Date: {booking_data.get('travel_date', 'N/A')}\nCustomer: {email}\nTotal: {booking_data['currency']} {booking_data['total_amount']}\n\nPlease check the admin dashboard for details."
        self.send_email(settings.ADMIN_ALERT_EMAIL, admin_subject, admin_body, pdf_attachment=pdf_bytes, pdf_filename=filename)

        if phone:
            self.send_whatsapp(
                phone,
                f"SkyPrime: Your booking {booking_ref} for {service_name} is received. "
                f"Total: {currency} {total_amount}",
            )

    def notify_booking_cancellation(
        self,
        email: str,
        phone: Optional[str],
        booking_ref: str,
    ) -> None:
        """Send booking cancellation notifications via email and WhatsApp."""
        subject = f"SkyPrime Booking Cancelled: {booking_ref}"
        body = f"""Dear Customer,
    
Your booking with reference {booking_ref} has been successfully cancelled.

If this was a mistake, please contact our support team.

Regards,
SkyPrime Hospitality
"""
        self.send_email(email, subject, body)
        if phone:
            self.send_whatsapp(
                phone,
                f"SkyPrime: Your booking {booking_ref} has been cancelled.",
            )


# ---- Module-level singleton for backward compatibility ----
_service = NotificationService()


def send_email_notification(to_email: str, subject: str, body: str) -> bool:
    """Backward-compatible wrapper around NotificationService.send_email."""
    return _service.send_email(to_email, subject, body)


def send_whatsapp_notification(phone: str, message: str) -> bool:
    """Backward-compatible wrapper around NotificationService.send_whatsapp."""
    return _service.send_whatsapp(phone, message)


def notify_booking_confirmation(
    email: str,
    phone: Optional[str],
    booking_data: dict,
) -> None:
    """Backward-compatible wrapper."""
    _service.notify_booking_confirmation(email, phone, booking_data)


def notify_booking_cancellation(
    email: str,
    phone: Optional[str],
    booking_ref: str,
) -> None:
    """Backward-compatible wrapper."""
    _service.notify_booking_cancellation(email, phone, booking_ref)
