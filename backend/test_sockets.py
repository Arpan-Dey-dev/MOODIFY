import socketio
import time
import requests

# Example of testing the backend
BASE_URL = 'http://localhost:5000'

sio = socketio.Client()

@sio.event
def connect():
    print("Connected to server")
    sio.emit('register_user', {'phone': '+1234567890'})

@sio.event
def disconnect():
    print("Disconnected from server")

@sio.on('system_message')
def on_system_message(data):
    print(f"System: {data['msg']}")

@sio.on('error')
def on_error(data):
    print(f"Error: {data['msg']}")

@sio.on('receive_message')
def on_receive_message(data):
    print(f"\\n--- New Message from {data['sender']} ---")
    print(f"Text: {data['text']}")
    print(f"Translated: {data.get('translated_text')}")
    print(f"Sentiment: {data.get('sentiment')}")
    print(f"Emotion: {data.get('emotion')}")
    print(f"Toxicity Score: {data.get('toxicity_score')}")
    print(f"Music Recommendation: {data.get('music_recommendation')}")
    print("-" * 30 + "\\n")

def run_test():
    try:
        # Check health
        res = requests.get(f'{BASE_URL}/api/health')
        print(f"Health Check: {res.json()}")
        
        # Connect socket
        sio.connect(BASE_URL)
        
        # Join room
        sio.emit('join_chat', {'my_phone': '+1234567890', 'other_phone': '+0987654321'})
        time.sleep(1)
        
        # Send a normal message
        print("Sending normal message...")
        sio.emit('send_message', {
            'sender': '+1234567890',
            'receiver': '+0987654321',
            'text': "I am feeling so incredibly happy and joyous today! This is amazing.",
            'target_lang': 'es' # test translation to Spanish
        })
        time.sleep(3)
        
        # Send a toxic message
        print("Sending toxic message...")
        sio.emit('send_message', {
            'sender': '+1234567890',
            'receiver': '+0987654321',
            'text': "You are an absolute idiot and I hate you.",
            'target_lang': 'en'
        })
        time.sleep(3)
        
        sio.disconnect()
        
    except Exception as e:
        print(f"Test failed: {e}\\nMake sure the server is running on {BASE_URL}")

if __name__ == '__main__':
    run_test()
