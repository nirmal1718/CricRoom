import os
from dotenv import load_dotenv
from cartesia import Cartesia

load_dotenv(".env.local")

with Cartesia(api_key=os.environ["CARTESIA_API_KEY"]) as client:
    audio = client.tts.generate(
        model_id="sonic-3.6",
        transcript="Namaste! Ye mera Indian accent voice test hai Cartesia ke saath.",
        voice="9626c31c-bec5-4cca-baa8-f8ba9e84c8bc",
        output_format={
            "container": "wav",
            "encoding": "pcm_s16le",
            "sample_rate": 44100,
        },
    )
    audio.write_to_file("speech.wav")