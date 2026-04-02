from flask_socketio import SocketIO, emit
from flask import request
from models import Message, User
from utils.helpers import db
from services.sentiment import analyze_sentiment
from services.emotion import detect_emotion
from services.toxicity import get_toxicity
from services.translator import translate_text
from services.recommendation import recommend_music

socketio = SocketIO(cors_allowed_origins="*", manage_session=False)

def register_events(socketio):
    @socketio.on('register')
    def handle_register(data):
        user_id = data.get('user_id')
        if user_id:
            user = User.query.get(user_id)
            if user:
                user.is_online = True
                db.session.commit()
                emit('user_status_changed', {'id': user_id, 'online': True}, broadcast=True)

    @socketio.on('typing')
    def handle_typing(data):
        emit('user_typing_status', data, broadcast=True, include_self=False)

    @socketio.on('send_message')
    def handle_send_message(data):
        print(f"[SOCKET] send_message received data: {data}")
        
        def process_message_background(payload, original_sid):
            from app import app
            with app.app_context():
                try:
                    sender_id = payload.get('sender_id')
                    receiver_id = payload.get('receiver_id')
                    text = payload.get('text', '')
                    target_lang = 'en'
                    
                    if not sender_id or not receiver_id:
                        print(f"[SOCKET] Missing sender or receiver ID!")
                        return
                        
                    print(f"[SOCKET] Running AI pipeline on text: {text}")
                    toxicity_score, is_toxic = get_toxicity(text)
                    print(f"[SOCKET] Toxicity: {is_toxic}")
                    translated_text = translate_text(text, dest_language=target_lang)
                    sentiment = analyze_sentiment(text)
                    print(f"[SOCKET] Sentiment: {sentiment}")
                    emotion = detect_emotion(text)
                    music = recommend_music(emotion, sentiment)
                    
                    print(f"[SOCKET] Saving message to DB...")
                    new_msg = Message(
                        sender_id=int(sender_id),
                        receiver_id=int(receiver_id),
                        text=text,
                        sentiment=sentiment,
                        emotion=emotion,
                        toxicity_score=toxicity_score,
                        translated_text=translated_text
                    )
                    db.session.add(new_msg)
                    db.session.commit()
                    print(f"[SOCKET] Message saved with ID: {new_msg.id}")
                    
                    message_data = new_msg.to_dict()
                    message_data['music_recommendation'] = music
                    message_data['isToxic'] = is_toxic
                    message_data['translated'] = translated_text
                    message_data['time'] = new_msg.created_at.strftime("%H:%M")
                    
                    # Broadcast immediately to receiver
                    message_data['isMine'] = False
                    message_data['sender'] = f"User {sender_id}"
                    socketio.emit('receive_message', message_data)
                    
                    # Emit confirmation back to sender
                    message_data['isMine'] = True
                    socketio.emit('message_sent', message_data, to=original_sid)
                    print(f"[SOCKET] Message entirely dispatched!")
                except Exception as e:
                    print(f"[SOCKET] Fatal Error in send_message thread: {e}")

        # Start the background task immediately so we return control to the websocket ping/pong loop
        socketio.start_background_task(process_message_background, data, request.sid)

