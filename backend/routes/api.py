from flask import Blueprint, jsonify, request
from models import User, Message
from sqlalchemy import or_, and_

api_bp = Blueprint('api', __name__)

@api_bp.route('/contacts', methods=['GET'])
def get_contacts():
    user_id = request.args.get('user_id')
    if not user_id:
        return jsonify({"error": "Unauthorized."}), 401
        
    users = User.query.filter(User.id != user_id).all()
    
    result = []
    for u in users:
        result.append({
            "id": u.id,
            "name": u.phone,
            "avatar": "👤",
            "online": u.is_online,
            "time": "Just now",
            "unread": 0
        })
    return jsonify(result), 200

@api_bp.route('/messages', methods=['GET'])
def get_messages():
    user_id = request.args.get('user_id')
    contact_id = request.args.get('contact_id')
    if not user_id or not contact_id:
        return jsonify([]), 200
        
    messages = Message.query.filter(
        or_(
            and_(Message.sender_id == user_id, Message.receiver_id == contact_id),
            and_(Message.sender_id == contact_id, Message.receiver_id == user_id)
        )
    ).order_by(Message.created_at.asc()).all()
    
    result = []
    for msg in messages:
        d = msg.to_dict()
        d['isMine'] = str(msg.sender_id) == str(user_id)
        d['isToxic'] = msg.toxicity_score > 0.8 if msg.toxicity_score else False
        d['translated'] = msg.translated_text
        d['time'] = msg.created_at.strftime("%H:%M")
        result.append(d)
        
    return jsonify(result), 200

@api_bp.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "ok", "message": "Backend is running!"}), 200
