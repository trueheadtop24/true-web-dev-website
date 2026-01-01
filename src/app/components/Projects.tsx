import { motion } from 'motion/react';
import { ExternalLink, Github } from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';

import trueWebDevImg from '../../assets/True Web Dev Logo.PNG';
import graphicVisualizationImg from '../../assets/graphic visualization project.png';
import trulyCleanImg from '../../assets/Screenshot 2025-12-31 150507 - Copy.png';
import travlrImg from '../../assets/Screenshot 2026-01-01 095922.png';

const projects: Array<{
  title: string;
  description: string;
  tags: string[];
  gradient: string;
  imageSrc: string;
  liveUrl?: string;
  codeUrl: string;
}> = [
  {
    title: 'True Web Dev Website',
    description: 'My portfolio site built with modern React + Vite and a cosmic theme.',
    tags: ['React', 'TypeScript', 'Vite'],
    gradient: 'from-cyan-500 to-blue-600',
    imageSrc: trueWebDevImg,
    codeUrl: 'https://github.com/trueheadtop24/true-web-dev-website',
  },
  {
    title: 'Truly Clean Vegas',
    description: 'A professional services website layout for a cleaning business.',
    tags: ['HTML', 'CSS', 'Responsive'],
    gradient: 'from-purple-500 to-pink-600',
    imageSrc: trulyCleanImg,
    liveUrl: 'https://www.trulycleanvegas.com',
    codeUrl: 'https://github.com/trueheadtop24/truly-clean-website',
  },
  {
    title: '3D Final Project',
    description: 'A 3D scene project showcasing modeling/scene composition work.',
    tags: ['3D', 'Graphics', 'Project'],
    gradient: 'from-orange-500 to-red-600',
    imageSrc: graphicVisualizationImg,
    codeUrl: 'https://github.com/trueheadtop24/CS-330-Graphic-Visualization-Project',
  },
  {
    title: 'Travlr Getaways',
    description: 'A travel-themed website project with classic layout and content sections.',
    tags: ['HTML', 'CSS', 'Web Project'],
    gradient: 'from-green-500 to-emerald-600',
    imageSrc: travlrImg,
    codeUrl: 'https://github.com/trueheadtop24/travlr',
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
                  <ImageWithFallback
                    src={project.imageSrc}
                    alt={project.title}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/30" />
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
                    {project.liveUrl ? (
                      <motion.a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-lg text-white text-sm"
                      >
                        <ExternalLink className="w-4 h-4" />
                        Live Demo
                      </motion.a>
                    ) : (
                      <motion.button
                        type="button"
                        disabled
                        className="flex items-center gap-2 px-4 py-2 bg-gray-800/40 rounded-lg text-gray-400 text-sm cursor-not-allowed"
                      >
                        <ExternalLink className="w-4 h-4" />
                        Live Demo
                      </motion.button>
                    )}
                    <motion.a
                      href={project.codeUrl}
                      target="_blank"
                      rel="noreferrer"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="flex items-center gap-2 px-4 py-2 border border-gray-700 rounded-lg text-gray-300 text-sm hover:border-purple-500 transition-colors"
                    >
                      <Github className="w-4 h-4" />
                      Code
                    </motion.a>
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
