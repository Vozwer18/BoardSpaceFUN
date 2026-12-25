// Capture at the device rate. Average samples into 16 kHz, 20 ms frames.
// The output remains silent so a speaker never hears their own microphone.
class VoiceCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.packet = new Int16Array(320);
    this.index = this.phase = this.sum = this.count = 0;
  }
  process(inputs) {
    const samples = inputs[0]?.[0];
    if (!samples) return true;
    for (const sample of samples) {
      this.sum += sample;
      this.count++;
      this.phase += 16000;
      if (this.phase < sampleRate) continue;
      this.phase -= sampleRate;
      this.packet[this.index++] =
        Math.max(-1, Math.min(1, this.sum / this.count)) * 32767;
      this.sum = this.count = 0;
      if (this.index === this.packet.length) {
        this.port.postMessage(this.packet.buffer, [this.packet.buffer]);
        this.packet = new Int16Array(320);
        this.index = 0;
      }
    }
    return true;
  }
}
registerProcessor("voice-capture", VoiceCapture);
