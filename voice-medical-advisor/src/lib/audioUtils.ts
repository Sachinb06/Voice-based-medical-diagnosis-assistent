
export async function playPCM(
  base64Data: string, 
  sharedContext?: AudioContext,
  sampleRate: number = 24000
) {
  const audioContext = sharedContext || new (window.AudioContext || (window as any).webkitAudioContext)();
  
  if (audioContext.state === 'suspended') {
    await audioContext.resume();
  }

  // Convert base64 to Uint8Array
  const binaryString = atob(base64Data);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  
  // Gemini TTS returns 16-bit linear PCM at 24kHz
  // We need to ensure we have an even number of bytes for Int16
  const dataLen = Math.floor(bytes.length / 2);
  const pcmData = new Int16Array(bytes.buffer, 0, dataLen);
  
  // Create AudioBuffer
  const audioBuffer = audioContext.createBuffer(1, pcmData.length, sampleRate);
  const channelData = audioBuffer.getChannelData(0);
  
  // Normalize PCM to [-1.0, 1.0]
  for (let i = 0; i < pcmData.length; i++) {
    channelData[i] = pcmData[i] / 32768.0;
  }
  
  // Play the buffer
  const source = audioContext.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(audioContext.destination);
  
  return new Promise((resolve) => {
    source.onended = () => {
      // Don't close if it's shared
      if (!sharedContext) {
        audioContext.close();
      }
      resolve(true);
    };
    source.start();
  });
}
