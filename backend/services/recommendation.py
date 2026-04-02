import random

def recommend_music(emotion: str, sentiment: str) -> dict:
    """
    Mock music recommendation service based on emotion and sentiment.
    In a real app, this would call Spotify or Apple Music API.
    """
    # Simple mapping for demonstration
    recommendations = {
        'joy': [
            {"title": "Happy", "artist": "Pharrell Williams"},
            {"title": "Walking On Sunshine", "artist": "Katrina & The Waves"}
        ],
        'sadness': [
            {"title": "Someone Like You", "artist": "Adele"},
            {"title": "Fix You", "artist": "Coldplay"}
        ],
        'anger': [
            {"title": "Break Stuff", "artist": "Limp Bizkit"},
            {"title": "Killing in the Name", "artist": "Rage Against the Machine"}
        ],
        'fear': [
            {"title": "Fear of the Dark", "artist": "Iron Maiden"},
            {"title": "Breathe", "artist": "The Prodigy"}
        ],
        'neutral': [
            {"title": "Weightless", "artist": "Marconi Union"},
            {"title": "Watermark", "artist": "Enya"}
        ]
    }
    
    emotion_key = emotion.lower()
    
    if emotion_key in recommendations:
        tracks = recommendations[emotion_key]
    elif sentiment.lower() == 'positive':
        tracks = recommendations.get('joy', [])
    elif sentiment.lower() == 'negative':
        tracks = recommendations.get('sadness', [])
    else:
        tracks = recommendations.get('neutral', [])
        
    if tracks:
        return random.choice(tracks)
    return {}
