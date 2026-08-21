import React from 'react';
import { motion } from 'motion/react';
import { Heart, Activity, Stethoscope, Pill, Thermometer, BriefcaseMedical } from 'lucide-react';

const MEDICAL_ICONS = [
  { Icon: Heart, size: 24, color: 'text-cyan-400/20' },
  { Icon: Activity, size: 32, color: 'text-cyan-400/20' },
  { Icon: Stethoscope, size: 28, color: 'text-cyan-400/20' },
  { Icon: Pill, size: 20, color: 'text-cyan-400/20' },
  { Icon: Thermometer, size: 24, color: 'text-cyan-400/20' },
  { Icon: BriefcaseMedical, size: 26, color: 'text-cyan-400/20' },
];

interface FloatingIconProps {
  Icon: any;
  size: number;
  color: string;
  delay: number;
}

const FloatingIcon: React.FC<FloatingIconProps> = ({ Icon, size, color, delay }) => {
  const randomX = Math.random() * 100;
  const randomY = Math.random() * 100;
  
  return (
    <motion.div
      className={`absolute ${color}`}
      initial={{ x: `${randomX}vw`, y: `${randomY}vh`, opacity: 0 }}
      animate={{
        y: [`${randomY}vh`, `${randomY - 10}vh`, `${randomY}vh`],
        opacity: [0, 0.4, 0],
      }}
      transition={{
        duration: 10 + Math.random() * 10,
        repeat: Infinity,
        delay,
        ease: "easeInOut"
      }}
    >
      <Icon size={size} />
    </motion.div>
  );
};

const HeartbeatLine = () => {
  return (
    <div className="absolute inset-0 overflow-hidden opacity-10 pointer-events-none">
      <svg className="w-full h-full" viewBox="0 0 1000 100">
        <motion.path
          d="M0 50 L100 50 L120 20 L140 80 L160 50 L1000 50"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="text-cyan-500"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{
            duration: 2,
            repeat: Infinity,
            repeatType: 'loop',
            ease: "linear"
          }}
        />
      </svg>
    </div>
  );
};

export const MedicalBackground: React.FC = () => {
  return (
    <div className="fixed inset-0 bg-slate-950 -z-10 overflow-hidden">
      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-cyan-950/20 via-slate-950 to-blue-950/20" />
      
      {/* Visual Decor Elements from Theme */}
      <div className="absolute top-1/4 right-20 w-64 h-64 border border-cyan-900 rounded-full opacity-30 pointer-events-none" />
      <div className="absolute bottom-1/4 -left-10 w-96 h-96 border border-cyan-900 rounded-full opacity-20 pointer-events-none" />
      
      {/* Top right decorative icons */}
      <div className="absolute top-10 right-10 flex flex-col gap-4 text-cyan-900/40 pointer-events-none">
        <Heart size={32} />
        <Activity size={32} />
      </div>

      {/* Floating Elements */}
      {Array.from({ length: 15 }).map((_, i) => {
        const iconData = MEDICAL_ICONS[i % MEDICAL_ICONS.length];
        return (
          <FloatingIcon
            key={i}
            Icon={iconData.Icon}
            size={iconData.size + Math.random() * 10}
            color={iconData.color}
            delay={Math.random() * 5}
          />
        );
      })}

      {/* Heartbeat Lines */}
      <div className="absolute top-1/4 left-0 w-full opacity-30">
        <HeartbeatLine />
      </div>
      <div className="absolute bottom-1/4 left-0 w-full transform rotate-180 opacity-10">
        <HeartbeatLine />
      </div>

      {/* Subtle Grid */}
      <div 
        className="absolute inset-0 opacity-[0.03]" 
        style={{ 
          backgroundImage: 'radial-gradient(circle, #22d3ee 1px, transparent 1px)', 
          backgroundSize: '40px 40px' 
        }} 
      />
    </div>
  );
};
