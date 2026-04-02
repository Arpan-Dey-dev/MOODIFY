from flask import Blueprint, request, jsonify, session
from models import Message, User
from utils.helpers import db, format_phone_number
from sqlalchemy import or_, and_

chat_bp = Blueprint('chat', __name__)

@chat_bp.route('/history', methods=['GET'])
def get_chat_history():
    """
    Fetch chat history between the logged-in user and another user.
    Requires 'with_phone' as query parameter.
    """
    if 'phone' not in session:
        return jsonify({"error": "Unauthorized. Please log in first."}), 401
        
    my_phone = session['phone']
    other_phone = request.args.get('with_phone')
    
    if not other_phone:
        return jsonify({"error": "'with_phone' parameter is required."}), 400
        
    other_phone = format_phone_number(other_phone)
    
    # Query messages where sender is me and receiver is them, or vice versa
    messages = Message.query.filter(
        or_(
            and_(Message.sender == my_phone, Message.receiver == other_phone),
            and_(Message.sender == other_phone, Message.receiver == my_phone)
        )
    ).order_by(Message.created_at.asc()).all()
    
    return jsonify({
        "messages": [msg.to_dict() for msg in messages]
    }), 200
