from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

def format_phone_number(phone: str) -> str:
    """
    Helper function to ensure standard format.
    E.g. ensure + prefix exists.
    """
    phone = phone.strip()
    if not phone.startswith("+"):
        phone = "+" + phone
    return phone

def get_room_id(phone1: str, phone2: str) -> str:
    """
    Returns a consistent room ID for private chat between two users.
    """
    return "_".join(sorted([phone1, phone2]))
