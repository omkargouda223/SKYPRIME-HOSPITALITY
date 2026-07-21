"""
Notifications utility module.

Delegates to the notification service for actual email/WhatsApp delivery.
Maintains backward-compatible function signatures.
"""

from typing import Optional
from ..config import settings
from ..services.notification_service import (
    NotificationService,
    send_email_notification,
    send_whatsapp_notification,
    _service,
)

def notify_booking_confirmation(
    email: str,
    phone: Optional[str],
    booking_data: dict,
) -> None:
    """Backward-compatible wrapper."""
    _service.notify_booking_confirmation(email, phone, booking_data)

from ..services.notification_service import (
    notify_booking_cancellation,
)

__all__ = [
    "NotificationService",
    "send_email_notification",
    "send_whatsapp_notification",
    "notify_booking_confirmation",
    "notify_booking_cancellation",
]
