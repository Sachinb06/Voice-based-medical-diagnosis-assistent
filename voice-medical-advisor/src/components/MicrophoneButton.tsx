import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, Loader2, Volume2 } from 'lucide-react';

interface MicrophoneButtonProps {
  state: 'idle' | 'listening' | 'processing' | 'responding';
  onClick: () => void;
  language?: string;
}

export const MicrophoneButton: React.FC<MicrophoneButtonProps> = ({ state, onClick, language = 'Tamil' }) => {
  return (
    <div className="relative flex flex-col items-center justify-center">
      {/* Waveform/Ripple effects */}
      <AnimatePresence>
        {state === 'listening' && (
          <motion.div
            className="absolute inset-0 z-0 flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
             <div className="absolute w-[300px] h-[300px] bg-cyan-500/20 blur-[80px] rounded-full" />
             <motion.div 
               className="absolute w-[200px] h-[200px] border border-cyan-500/10 rounded-full"
               animate={{ scale: [1, 1.2, 1], opacity: [0.1, 0.2, 0.1] }}
               transition={{ duration: 3, repeat: Infinity }}
             />
             <motion.div 
               className="absolute w-[250px] h-[250px] border border-cyan-500/5 rounded-full"
               animate={{ scale: [1, 1.3, 1], opacity: [0.05, 0.1, 0.05] }}
               transition={{ duration: 4, repeat: Infinity, delay: 0.5 }}
             />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main button container */}
      <div className="relative">
        {/* Ripple rings */}
        <AnimatePresence>
          {state === 'listening' && (
            <>
              <motion.div
                className="absolute inset-0 rounded-full border-2 border-cyan-500 opacity-20"
                animate={{ scale: [1.1, 1.3, 1.1], opacity: [0.1, 0.3, 0.1] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
              <motion.div
                className="absolute inset-0 rounded-full border-2 border-cyan-500 opacity-10"
                animate={{ scale: [1.25, 1.45, 1.25], opacity: [0.05, 0.15, 0.05] }}
                transition={{ duration: 2, repeat: Infinity, delay: 0.3 }}
              />
            </>
          )}
        </AnimatePresence>

        {/* The Microphone Button */}
        <motion.button
          id="mic-button"
          onClick={onClick}
          disabled={state === 'processing' || state === 'responding'}
          className={`relative z-10 w-48 h-48 rounded-full flex items-center justify-center border-4 border-slate-800 shadow-2xl transition-all duration-500 overflow-hidden group
            ${state === 'idle' ? 'bg-slate-900' : ''}
            ${state === 'listening' ? 'bg-slate-800' : ''}
            ${state === 'processing' ? 'bg-slate-800' : ''}
            ${state === 'responding' ? 'bg-slate-800' : ''}
          `}
          whileHover={{ scale: state === 'idle' ? 1.02 : 1 }}
          whileTap={{ scale: 0.98 }}
        >
          {/* Inner Glow Center */}
          <div className={`w-40 h-40 rounded-full flex items-center justify-center transition-all duration-500 shadow-inner
            ${state === 'idle' ? 'bg-gradient-to-tr from-slate-800 to-slate-700' : 'bg-gradient-to-tr from-cyan-600 to-blue-500 shadow-[0_0_50px_rgba(34,211,238,0.4)]'}
          `}>
             <AnimatePresence mode="wait">
              {state === 'idle' && (
                <motion.div
                  key="idle"
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.5 }}
                  transition={{ duration: 0.3 }}
                >
                  <Mic className="text-white w-16 h-16" />
                </motion.div>
              )}

              {state === 'listening' && (
                <motion.div
                  key="listening"
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.5 }}
                  transition={{ duration: 0.3 }}
                >
                  <Mic className="text-white w-16 h-16" />
                </motion.div>
              )}

              {state === 'processing' && (
                <motion.div
                  key="processing"
                  initial={{ opacity: 0, rotate: 0 }}
                  animate={{ opacity: 1, rotate: 360 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                >
                  <Loader2 className="text-white w-16 h-16" />
                </motion.div>
              )}

              {state === 'responding' && (
                <motion.div
                  key="responding"
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <Volume2 className="text-white w-16 h-16 animate-pulse" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          {/* Glossy overlay */}
          <div className="absolute inset-0 bg-gradient-to-tr from-white/5 to-transparent pointer-events-none" />
        </motion.button>
      </div>

      {/* Subtitle / Status Text */}
      <div className="mt-12 text-center h-16 flex flex-col items-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={state}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex flex-col items-center"
          >
            <p className="text-cyan-400 font-mono tracking-tighter text-sm uppercase mb-3">
              {state === 'idle' && 'மருத்துவ ஆலோசனையைத் தொடங்க அழுத்தவும்'}
              {state === 'listening' && 'Listening...'}
              {state === 'processing' && 'Processing...'}
              {state === 'responding' && 'Responding...'}
            </p>
            
            {state === 'listening' && (
              <div className="flex justify-center gap-1.5 h-8 items-center">
                {[3, 6, 4, 8, 4, 6, 3].map((h, i) => (
                  <motion.div
                    key={i}
                    className={`w-1 bg-cyan-400 rounded-full ${i === 3 ? 'bg-cyan-200' : i % 2 === 0 ? 'bg-cyan-400' : 'bg-cyan-300'}`}
                    animate={{ height: [`${h * 4}px`, `${h * 8}px`, `${h * 4}px`] }}
                    transition={{
                      duration: 0.6,
                      repeat: Infinity,
                      delay: i * 0.05
                    }}
                  />
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {state === 'idle' && (
        <motion.div
          className="absolute -bottom-16 text-slate-500 text-sm italic"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.6 }}
        >
          (Press the mic to start medical advice in Tamil)
        </motion.div>
      )}
    </div>
  );
};
