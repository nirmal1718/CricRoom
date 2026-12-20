// Deepgram Aura TTS helper with instant browser fallback

let currentAudio = null;

export async function speakCommentary(text) {
  if (typeof window === 'undefined' || !text) return;

  try {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio = null;
    }

    // Speak the punchy commentary part after ":" for faster synthesis
    const spokenText = text.includes(': ') ? text.split(': ').slice(1).join(': ') : text;

    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: spokenText }),
    });

    if (!res.ok) throw new Error('Deepgram TTS failed');

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    currentAudio = audio;
    audio.onended = () => URL.revokeObjectURL(url);
    await audio.play();
  } catch {
    // Fallback to browser speechSynthesis if Deepgram fails
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.05;
      window.speechSynthesis.speak(utter);
    }
  }
}
