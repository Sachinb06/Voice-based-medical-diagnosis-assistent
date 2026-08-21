import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Volume2 } from 'lucide-react';
import { MedicalBackground } from './components/MedicalBackground';
import { MicrophoneButton } from './components/MicrophoneButton';
import { MedicalAdvisorService } from './services/medicalService';
import { playPCM } from './lib/audioUtils';

type AppState = 'idle' | 'listening' | 'processing' | 'responding';

export default function App() {
  const [state, setState] = useState<AppState>('idle');
  const [transcript, setTranscript] = useState('');
  const [response, setResponse] = useState('');
  const [error, setError] = useState<string | null>(null);
  
  const advisorService = useRef(new MedicalAdvisorService());
  const recognitionRef = useRef<any>(null);
  const isRecognitionActive = useRef(false);
  const stateRef = useRef<AppState>(state);
  const availableVoices = useRef<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Pre-load voices (fallback)
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (synth) {
      const loadVoices = () => {
        availableVoices.current = synth.getVoices();
      };
      loadVoices();
      if (synth.onvoiceschanged !== undefined) {
        synth.onvoiceschanged = loadVoices;
      }
    }
  }, []);

  const currentUtterance = useRef<SpeechSynthesisUtterance | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const speak = useCallback(async (text: string) => {
    if (!text) return;

    // Initialize AudioContext if not exists
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    // Stop recognition if it's running
    if (recognitionRef.current && isRecognitionActive.current) {
      try { 
        recognitionRef.current.onend = null;
        recognitionRef.current.abort(); 
      } catch (e) {}
    }

    setState('responding');

    try {
      // 1. Try Gemini high-quality TTS first
      const audioBase64 = await advisorService.current.generateSpeech(text);
      
      if (audioBase64) {
        console.log('Using Gemini High-Quality TTS');
        await playPCM(audioBase64, audioContextRef.current);
        setState('idle');
        return;
      }
      
      // 2. Fallback to browser Synthesis if Gemini TTS fails
      console.log('Gemini TTS failed, falling back to browser synthesis');
      const synth = window.speechSynthesis;
      if (!synth) {
        setError('இந்த உலாவியில் பேசும் வசதி இல்லை.');
        setState('idle');
        return;
      }

      synth.cancel();
      synth.resume();
      
      const chunks = text.match(/[^.!?]+[.!?]*/g) || [text];
      
      const speakChunk = (index: number) => {
        if (index >= chunks.length) {
          setState('idle');
          return;
        }

        const utterance = new SpeechSynthesisUtterance(chunks[index].trim());
        utterance.lang = 'ta-IN';
        
        const voices = synth.getVoices();
        const tamilVoice = voices.find(v => v.lang.toLowerCase().includes('ta'));
        if (tamilVoice) utterance.voice = tamilVoice;

        utterance.onend = () => speakChunk(index + 1);
        utterance.onerror = () => setState('idle');
        
        synth.speak(utterance);
      };

      speakChunk(0);

    } catch (err) {
      console.error('Speech error:', err);
      setState('idle');
    }
  }, []);

  const processUserInput = async (text: string) => {
    if (!text.trim()) {
      setState('idle');
      return;
    }

    // Clear any pending STT retries when we successfully move to processing
    if (retryTimeoutRef.current) {
      window.clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }
    retryCountRef.current = 0;
    
    setState('processing');
    try {
      const advice = await advisorService.current.getAdvice(text);
      if (advice) {
        setResponse(advice);
        // Call speak immediately to maintain user gesture context as much as possible
        speak(advice);
      } else {
        throw new Error('Empty advice');
      }
    } catch (err) {
      console.error('Advisor logic error:', err);
      setState('idle');
      setError('பதிலைத் தயார் செய்வதில் சிக்கல் ஏற்பட்டது.');
    }
  };

  const retryCountRef = useRef(0);
  const retryTimeoutRef = useRef<number | null>(null);
  const isStartingRef = useRef(false);
  const MAX_RETRIES = 100;
  const MAX_NO_SPEECH_RETRIES = 100;

  const startRecognition = () => {
    if (isStartingRef.current) return;
    isStartingRef.current = true;

    // Clear any pending retry
    if (retryTimeoutRef.current) {
      window.clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }

    // Check connectivity first
    if (!navigator.onLine) {
      setError('இணைய இணைப்பு இல்லை. உங்கள் இணையத் தொடர்பைச் சரிபார்க்கவும்.');
      setState('idle');
      isStartingRef.current = false;
      return;
    }

    const synth = window.speechSynthesis;
    if (synth) {
      const silent = new SpeechSynthesisUtterance(' ');
      silent.volume = 0;
      synth.speak(silent);
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('உங்கள் உலாவி பேச்சு அங்கீகாரத்தை ஆதரிக்கவில்லை.');
      setState('idle');
      isStartingRef.current = false;
      return;
    }

    // Small cleanup before starting
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onstart = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      } catch (e) {}
      recognitionRef.current = null;
    }

    // Delay to allow browser resources to settle
    setTimeout(() => {
      if (!window.navigator.onLine) {
        setState('idle');
        setError('இணைய இணைப்பு இல்லை. தயவுசெய்து உங்கள் இணைப்பைச் சரிபார்த்து மீண்டும் முயலவும்.');
        isStartingRef.current = false;
        return;
      }

      try {
        const recognition = new SpeechRecognition();
        recognition.lang = 'ta-IN'; 
        recognition.continuous = true; 
        recognition.interimResults = true; 
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
          isRecognitionActive.current = true;
          isStartingRef.current = false;
          setError(null);
          // Don't reset retryCount here, wait for result success
          console.log('Voice session active');
        };

        recognition.onresult = (event: any) => {
          retryCountRef.current = 0; // Speech detected, reset retries
          let finalTranscript = '';
          let currentInterim = '';

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            } else {
              currentInterim += event.results[i][0].transcript;
            }
          }

          if (finalTranscript) {
            console.log('Final Transcript:', finalTranscript);
            retryCountRef.current = 0; // Success! Reset retries
            setTranscript(finalTranscript);
            processUserInput(finalTranscript);
          } else if (currentInterim) {
            setTranscript(currentInterim);
          }
        };

        recognition.onerror = (event: any) => {
          console.error('STT Error Event:', event.error);
          isStartingRef.current = false;
          
          if (event.error === 'network' && retryCountRef.current < MAX_RETRIES) {
            retryCountRef.current++;
            // Exponential backoff with jitter
            const delay = Math.min(2000 * Math.pow(1.1, retryCountRef.current), 15000) + (Math.random() * 800); 
            console.log(`STT: Network error. Retrying ${retryCountRef.current}/${MAX_RETRIES} in ${Math.round(delay)}ms...`);
            
            setError(`இணையத் தொடர்பு மெதுவாக உள்ளது... மீண்டும் இணைக்கிறோம்... (${retryCountRef.current}/${MAX_RETRIES})`);
            
            isRecognitionActive.current = false;
            // Set timeout BEFORE aborting
            retryTimeoutRef.current = window.setTimeout(() => {
              retryTimeoutRef.current = null;
              if (stateRef.current === 'listening') {
                console.log('STT: Attempting network recovery logic...');
                startRecognition();
              }
            }, delay);

            try { 
              recognition.onend = null;
              recognition.abort(); 
            } catch(e) {}
            if (recognitionRef.current === recognition) {
              recognitionRef.current = null;
            }
            return;
          }

          // No-speech error: Robust retry
          if (event.error === 'no-speech' && retryCountRef.current < MAX_NO_SPEECH_RETRIES) {
            retryCountRef.current++;
            console.log(`STT: No speech detected. Retry ${retryCountRef.current}/${MAX_NO_SPEECH_RETRIES}...`);
            
            // Only show UI message if it's been several failed attempts
            if (retryCountRef.current > 4) {
              setError(`நாங்கள் கேட்டுக் கொண்டிருக்கிறோம்... தயவுசெய்து பேசுங்கள்.`);
            }
            
            try { recognition.abort(); } catch(e) {}
            isRecognitionActive.current = false;
            
            retryTimeoutRef.current = window.setTimeout(() => {
              retryTimeoutRef.current = null;
              if (stateRef.current === 'listening') {
                startRecognition();
              }
            }, 100); // Very fast restart for no-speech
            return;
          }

          isRecognitionActive.current = false;
          setState('idle');
          if (event.error === 'network') {
            setError('இணையத் தொடர்பு துண்டிக்கப்பட்டது. தயவுசெய்து உங்கள் சிக்னலைச் சரிபார்த்து மீண்டும் முயலவும்.');
          } else if (event.error === 'no-speech') {
            setError('பேசுவது கேட்கவில்லை. மீண்டும் மைக்ரோஃபோனை அழுத்திப் பேசவும்.');
          } else if (event.error === 'not-allowed') {
            setError('மைக்ரோஃபோன் அனுமதி தேவை.');
          } else if (event.error === 'aborted') {
            // Normal termination
          } else {
            setError(`பிழை (${event.error}). மீண்டும் முயலவும்.`);
          }
          
          if (recognitionRef.current === recognition) {
            recognitionRef.current = null;
          }
        };

        recognition.onend = () => {
          isRecognitionActive.current = false;
          isStartingRef.current = false;
          if (stateRef.current === 'listening' && !retryTimeoutRef.current) {
            setState('idle');
          }
          if (recognitionRef.current === recognition) {
            recognitionRef.current = null;
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch (e) {
        console.error('Recognition instantiation error:', e);
        isStartingRef.current = false;
        setState('idle');
        setError('பேச்சுத் திறனைத் தொடங்க முடியவில்லை.');
      }
    }, 800);
  };

  const handleMicClick = () => {
    // Clear any pending recovery timeouts
    if (retryTimeoutRef.current) {
      window.clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }

    // Initialize AudioContext if not exists
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    // Resume AudioContext if it exists to prime it for future playing
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }

    const synth = window.speechSynthesis;
    if (synth) {
      synth.cancel();
      synth.resume();
      // Immediate priming on click is the most reliable for mobile audio
      // We speak a very short silent utterance to "unblock" the audio context
      const p = new SpeechSynthesisUtterance(' ');
      p.volume = 0;
      synth.speak(p);
    }

    if (state === 'idle') {
      retryCountRef.current = 0; // Reset retries on manual click
      setState('listening');
      setError(null);
      setTranscript('');
      setResponse('');
      startRecognition();
    } else if (state === 'listening') {
      if (recognitionRef.current && isRecognitionActive.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          console.error('Stop error:', e);
        }
      }
      setState('processing');
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-white font-sans overflow-hidden">
      <MedicalBackground />

      <main className="flex flex-col items-center justify-between w-full max-w-4xl px-6 py-12 relative flex-grow">
        <header className="z-10 text-center w-full max-w-2xl mb-12">
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3 py-1 bg-cyan-950/50 border border-cyan-800 rounded-full mb-6"
          >
            <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></div>
            <span className="text-[10px] uppercase tracking-widest text-cyan-400 font-bold">System Active: Tamil Medical Assistant</span>
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl lg:text-5xl font-light tracking-tight text-slate-100 italic"
          >
            வணக்கம், நான் உங்கள் <span className="text-cyan-400 font-semibold">மருத்துவ உதவியாளர்</span>
          </motion.h1>
        </header>

        <MicrophoneButton state={state} onClick={handleMicClick} />

        <AnimatePresence>
          {(transcript || response) && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              className="w-full max-w-lg mt-8"
            >
              <div className="bg-slate-950/40 backdrop-blur-xl border border-white/5 p-6 rounded-3xl shadow-3xl text-center">
                {transcript && state === 'listening' && (
                  <p className="text-cyan-400/80 text-sm italic mb-2">"{transcript}..."</p>
                )}
                
                {response && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="space-y-4"
                  >
                    <div className="flex justify-center gap-1.5 mb-2 h-4">
                      {state === 'responding' && [1, 2, 3, 4, 5].map((i) => (
                        <motion.div
                          key={i}
                          animate={{ height: [4, 12, 4] }}
                          transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.1 }}
                          className="w-1 bg-cyan-400 rounded-full"
                        />
                      ))}
                    </div>
                    
                    <p className="text-white text-lg font-medium leading-relaxed leading-relaxed">
                      {response}
                    </p>

                    <div className="flex flex-col items-center gap-4 pt-4 border-t border-white/5">
                      <button
                        onClick={() => speak(response)}
                        className="flex items-center gap-2 px-6 py-2 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 rounded-full text-cyan-400 text-sm transition-all active:scale-95"
                      >
                        <Volume2 size={16} />
                        மீண்டும் கேட்க (Play Audio)
                      </button>
                      <p className="text-[10px] text-slate-500 uppercase tracking-widest">குரல் வழி பதில் (Audio Response)</p>
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="absolute bottom-10 bg-red-950/30 border border-red-500/30 text-red-400 px-6 py-2 rounded-full text-sm backdrop-blur-sm"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="fixed bottom-4 text-[10px] text-slate-600 uppercase tracking-widest text-center w-full pointer-events-none opacity-40">
        AI Generated Medical Advice • Consult a physical doctor for emergencies
      </footer>
    </div>
  );
}
