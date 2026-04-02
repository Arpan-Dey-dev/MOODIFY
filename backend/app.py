import os
from flask import Flask
from utils.helpers import db
from sockets.events import socketio, register_events
from routes.auth import auth_bp
from routes.chat import chat_bp
from routes.api import api_bp
from dotenv import load_dotenv
from flask_cors import CORS

# Load env variables
load_dotenv()

def create_app():
    app = Flask(__name__)
    
    # Configuration
    app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'default-dev-key')
    app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URI', 'sqlite:///database.db')
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    
    # Enable CORS
    CORS(app)
    
    # Initialize Extensions
    db.init_app(app)
    socketio.init_app(app, cors_allowed_origins="*", async_mode='threading')
    
    # Register Blueprints
    app.register_blueprint(auth_bp, url_prefix='/auth')
    app.register_blueprint(chat_bp, url_prefix='/chat')
    app.register_blueprint(api_bp, url_prefix='/api')
    
    # Register Socket Events
    register_events(socketio)
    
    # Create DB tables
    with app.app_context():
        # Ensure instance directory exists if using sqlite
        os.makedirs(app.instance_path, exist_ok=True)
        db.create_all()
        
    return app

app = create_app()

if __name__ == '__main__':
    # Use eventlet or gevent for production, standard flask dev server otherwise
    # Defaulting to eventlet for socketio
    socketio.run(app, debug=False, host='0.0.0.0', port=5000, allow_unsafe_werkzeug=True)
