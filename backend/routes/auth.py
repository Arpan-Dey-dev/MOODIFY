import os
from flask import Blueprint, request, jsonify, session
from twilio.rest import Client
from models import User
from utils.helpers import db, format_phone_number
from datetime import datetime

auth_bp = Blueprint('auth', __name__)

def get_twilio_client():
    account_sid = os.environ.get('TWILIO_ACCOUNT_SID')
    auth_token = os.environ.get('TWILIO_AUTH_TOKEN')
    if not account_sid or not auth_token:
        print("Warning: Twilio credentials not set up.")
        return None
    return Client(account_sid, auth_token)

@auth_bp.route('/send-otp', methods=['POST'])
def send_otp():
    data = request.json
    phone = data.get('phone')
    
    if not phone:
        return jsonify({"error": "Phone number is required."}), 400
        
    clean_phone = phone.replace('+1', '').replace('+', '')
    if len(clean_phone) != 10 or not clean_phone.isdigit():
        return jsonify({"error": "Please provide a valid 10-digit phone number."}), 400
        
    phone = format_phone_number(phone)
    service_sid = os.environ.get('TWILIO_VERIFY_SERVICE_SID')
    client = get_twilio_client()
    
    if not client or not service_sid:
        return jsonify({"success": True, "mock_otp": "123456", "message": f"Twilio not configured. Pretend OTP sent to {phone}."}), 200

    try:
        verification = client.verify.services(service_sid).verifications.create(to=phone, channel='sms')
        return jsonify({"success": True, "message": "OTP sent successfully", "status": verification.status}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@auth_bp.route('/verify-otp', methods=['POST'])
def verify_otp():
    data = request.json
    phone = data.get('phone')
    code = data.get('otp')
    
    if not phone or not code:
        return jsonify({"error": "Phone number and OTP code are required."}), 400

    clean_phone = phone.replace('+1', '').replace('+', '')
    if len(clean_phone) != 10 or not clean_phone.isdigit():
        return jsonify({"error": "Please provide a valid 10-digit phone number."}), 400

    phone = format_phone_number(phone)
    service_sid = os.environ.get('TWILIO_VERIFY_SERVICE_SID')
    client = get_twilio_client()

    # Mock success if missing credentials
    if not client or not service_sid:
        if code == "123456":
            verification_status = "approved"
        else:
            return jsonify({"error": "Invalid mock OTP (use 123456)"}), 400
    else:
        try:
            verification_check = client.verify.services(service_sid).verification_checks.create(to=phone, code=code)
            verification_status = verification_check.status
        except Exception as e:
            return jsonify({"error": str(e)}), 500

    if verification_status == 'approved':
        # Log in the user or create if they don't exist
        user = User.query.filter_by(phone=phone).first()
        if not user:
            user = User(phone=phone)
            db.session.add(user)
        
        user.last_seen = datetime.utcnow()
        user.is_online = True
        db.session.commit()
        
        session['user_id'] = user.id
        session['phone'] = user.phone
        
        return jsonify({
            "success": True,
            "message": "Login successful",
            "user": user.to_dict()
        }), 200
        
    return jsonify({"error": "Invalid OTP code"}), 400

@auth_bp.route('/logout', methods=['POST'])
def logout():
    user_id = session.get('user_id')
    if user_id:
        user = User.query.get(user_id)
        if user:
            user.is_online = False
            user.last_seen = datetime.utcnow()
            db.session.commit()
    session.clear()
    return jsonify({"message": "Logged out successfully"}), 200
