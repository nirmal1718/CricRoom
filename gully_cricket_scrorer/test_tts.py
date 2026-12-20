import os
from dotenv import load_dotenv
from cartesia import Cartesia

load_dotenv(".env.local")  # .env file se CARTESIA_API_KEY load karne ke liye

client = Cartesia(
    api_key=os.getenv("CARTESIA_API_KEY"),
)

response = client.tts.generate(
    model_id="sonic-3.6",
    transcript="Hello! I am Jacqueline, how can I help you today?",
    voice="9626c31c-bec5-4cca-baa8-f8ba9e84c8bc",
    language="en",
    output_format={
        "container": "wav",
        "encoding": "pcm_f32le",
        "sample_rate": 44100,
    },
)

response.write_to_file("output.wav")