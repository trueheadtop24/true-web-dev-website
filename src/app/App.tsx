import { StarField } from './components/StarField';
import { Hero } from './components/Hero';
import { Skills } from './components/Skills';
import { Projects } from './components/Projects';
import { QuoteCalculator } from './components/QuoteCalculator';
import { HostingPortal } from './components/HostingPortal';
import { Contact } from './components/Contact';

export default function App() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-950 via-gray-900 to-black text-white overflow-x-hidden">
      <StarField />
      
      {/* Cosmic gradient overlays */}
      <div className="fixed inset-0 bg-gradient-to-br from-cyan-500/5 via-purple-500/5 to-pink-500/5 pointer-events-none" />
      <div className="fixed top-0 left-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="fixed bottom-0 right-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="relative z-10">
        <Hero />
        <HostingPortal />
        <Skills />
        <Projects />
        <QuoteCalculator />
        <Contact />
        
        <footer className="py-8 text-center text-gray-500 border-t border-gray-800/50">
          <p>© 2026 True Web Dev. Crafted with 💙 across the cosmos</p>
        </footer>
      </div>
    </div>
  );
}