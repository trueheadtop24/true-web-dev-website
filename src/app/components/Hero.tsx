import { motion } from 'motion/react';
import logo from '../../assets/30503280af4563ccf9a817a96f78147a1179d264.png';

export function Hero() {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openHostingPortal = (mode: 'signup' | 'signin') => {
    scrollToSection('hosting-portal');
    window.dispatchEvent(new CustomEvent('tw:portal', { detail: { mode } }));
  };

  return (
    <section className="min-h-screen flex items-center justify-center relative overflow-hidden px-4">
      <div className="absolute inset-0 bg-gradient-radial from-purple-900/20 via-transparent to-transparent" />
      
      <div className="max-w-6xl mx-auto text-center z-10">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="mb-8"
        >
          <img 
            src={logo} 
            alt="True Web Dev Logo" 
            className="w-full max-w-2xl mx-auto drop-shadow-[0_0_50px_rgba(59,130,246,0.5)]"
          />
        </motion.div>

        <motion.div
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="space-y-6"
        >
          <h1 className="text-5xl md:text-7xl bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text text-transparent">
            Welcome to the Future
          </h1>
          <p className="text-xl md:text-2xl text-gray-300 max-w-3xl mx-auto">
            Reginald True — Full-Stack Developer crafting epic digital experiences across the cosmos
          </p>
          <p className="text-gray-400 max-w-3xl mx-auto">
            Southern New Hampshire University (SNHU) graduate in Software Engineering
          </p>
          
          <div className="flex gap-4 justify-center mt-8">
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-8 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-full text-white shadow-lg shadow-cyan-500/50 hover:shadow-cyan-500/75 transition-shadow"
              onClick={() => scrollToSection('featured-projects')}
            >
              View Projects
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-8 py-4 border-2 border-purple-500 rounded-full text-purple-300 hover:bg-purple-500/10 transition-colors"
              onClick={() => scrollToSection('lets-connect')}
            >
              Contact Me
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-8 py-4 border-2 border-cyan-500 rounded-full text-cyan-200 hover:bg-cyan-500/10 transition-colors"
              onClick={() => openHostingPortal('signin')}
            >
              Sign In
            </motion.button>
          </div>
        </motion.div>
      </div>

      {/* Floating particles */}
      {[...Array(5)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 bg-cyan-400 rounded-full"
          animate={{
            y: [0, -100, 0],
            x: [0, Math.random() * 100 - 50, 0],
            opacity: [0, 1, 0],
          }}
          transition={{
            duration: 3 + Math.random() * 2,
            repeat: Infinity,
            delay: i * 0.5,
          }}
          style={{
            left: `${20 + i * 15}%`,
            top: '60%',
          }}
        />
      ))}
    </section>
  );
}
