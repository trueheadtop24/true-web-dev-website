import { motion } from 'motion/react';
import { Code2, Database, Palette, Rocket, Zap, Globe } from 'lucide-react';

const skills = [
  {
    icon: Code2,
    title: 'Frontend Development',
    description: 'React, TypeScript, Next.js, Tailwind CSS',
    color: 'from-cyan-500 to-blue-600',
  },
  {
    icon: Database,
    title: 'Backend & Databases',
    description: 'Node.js, PostgreSQL, MongoDB, REST APIs',
    color: 'from-purple-500 to-pink-600',
  },
  {
    icon: Palette,
    title: 'UI/UX Design',
    description: 'Figma, Responsive Design, Animations',
    color: 'from-orange-500 to-red-600',
  },
  {
    icon: Rocket,
    title: 'DevOps & Cloud',
    description: 'Docker, AWS, CI/CD, Vercel',
    color: 'from-green-500 to-emerald-600',
  },
  {
    icon: Zap,
    title: 'Performance',
    description: 'Optimization, SEO, Web Vitals',
    color: 'from-yellow-500 to-orange-600',
  },
  {
    icon: Globe,
    title: 'Web3 & Blockchain',
    description: 'Ethereum, Smart Contracts, DApps',
    color: 'from-indigo-500 to-purple-600',
  },
];

export function Skills() {
  return (
    <section className="py-24 px-4 relative">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-6xl bg-gradient-to-r from-cyan-400 to-purple-600 bg-clip-text text-transparent mb-4">
            Skills & Expertise
          </h2>
          <p className="text-gray-400 text-lg">
            Powered by cutting-edge technology
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {skills.map((skill, index) => (
            <motion.div
              key={skill.title}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ y: -10, transition: { duration: 0.2 } }}
              className="group relative"
            >
              <div className="absolute inset-0 bg-gradient-to-r opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-xl" 
                   style={{ background: `linear-gradient(to right, var(--tw-gradient-stops))` }} />
              
              <div className="relative bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 hover:border-cyan-500/50 transition-colors">
                <div className={`inline-flex p-3 rounded-lg bg-gradient-to-r ${skill.color} mb-4`}>
                  <skill.icon className="w-6 h-6 text-white" />
                </div>
                
                <h3 className="text-xl text-white mb-2">{skill.title}</h3>
                <p className="text-gray-400">{skill.description}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
