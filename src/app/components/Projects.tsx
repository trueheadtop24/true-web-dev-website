import { motion } from 'motion/react';
import { ExternalLink, Github } from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';

const projects = [
  {
    title: 'Galactic Dashboard',
    description: 'A futuristic admin dashboard with real-time analytics and cosmic-themed visualizations.',
    tags: ['React', 'TypeScript', 'Recharts'],
    gradient: 'from-cyan-500 to-blue-600',
  },
  {
    title: 'Nebula Commerce',
    description: 'E-commerce platform with stunning animations and seamless user experience.',
    tags: ['Next.js', 'Stripe', 'Tailwind'],
    gradient: 'from-purple-500 to-pink-600',
  },
  {
    title: 'Stellar Chat',
    description: 'Real-time messaging app with end-to-end encryption and space-themed UI.',
    tags: ['WebSockets', 'Node.js', 'MongoDB'],
    gradient: 'from-orange-500 to-red-600',
  },
  {
    title: 'Cosmic Portfolio',
    description: 'Interactive 3D portfolio showcasing creative works with WebGL animations.',
    tags: ['Three.js', 'GSAP', 'React'],
    gradient: 'from-green-500 to-emerald-600',
  },
];

export function Projects() {
  return (
    <section id="featured-projects" className="py-24 px-4 relative">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-6xl bg-gradient-to-r from-orange-400 to-pink-600 bg-clip-text text-transparent mb-4">
            Featured Projects
          </h2>
          <p className="text-gray-400 text-lg">
            Explore the universe of possibilities
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-8">
          {projects.map((project, index) => (
            <motion.div
              key={project.title}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ y: -10 }}
              className="group relative"
            >
              <div className={`absolute inset-0 bg-gradient-to-r ${project.gradient} opacity-0 group-hover:opacity-20 transition-opacity duration-300 rounded-xl blur-xl`} />
              
              <div className="relative bg-gray-900/70 backdrop-blur-sm border border-gray-800 rounded-xl overflow-hidden hover:border-opacity-50 transition-all">
                <div className={`h-48 bg-gradient-to-br ${project.gradient} relative overflow-hidden`}>
                  <div className="absolute inset-0 bg-black/20" />
                  <motion.div
                    className="absolute inset-0"
                    animate={{
                      backgroundPosition: ['0% 0%', '100% 100%'],
                    }}
                    transition={{
                      duration: 20,
                      repeat: Infinity,
                      repeatType: 'reverse',
                    }}
                    style={{
                      backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.1) 1px, transparent 1px)',
                      backgroundSize: '50px 50px',
                    }}
                  />
                </div>
                
                <div className="p-6">
                  <h3 className="text-2xl text-white mb-2">{project.title}</h3>
                  <p className="text-gray-400 mb-4">{project.description}</p>
                  
                  <div className="flex flex-wrap gap-2 mb-4">
                    {project.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-3 py-1 bg-gray-800/50 text-cyan-400 rounded-full text-sm border border-cyan-500/30"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  
                  <div className="flex gap-4">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-lg text-white text-sm"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Live Demo
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="flex items-center gap-2 px-4 py-2 border border-gray-700 rounded-lg text-gray-300 text-sm hover:border-purple-500 transition-colors"
                    >
                      <Github className="w-4 h-4" />
                      Code
                    </motion.button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
