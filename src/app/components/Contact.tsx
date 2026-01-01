import { motion } from 'motion/react';
import { useState } from 'react';
import { Mail, Github, Linkedin, Twitter } from 'lucide-react';
import { apiPostJson } from '../lib/api';

type ContactRequestPayload = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

const socials = [
  { icon: Github, label: 'GitHub', href: 'https://github.com/trueheadtop24', color: 'hover:text-gray-300' },
  { icon: Linkedin, label: 'LinkedIn', href: '#', color: 'hover:text-blue-400' },
  { icon: Twitter, label: 'Twitter', href: '#', color: 'hover:text-cyan-400' },
  { icon: Mail, label: 'Email', href: 'mailto:truewebdev@yahoo.com', color: 'hover:text-purple-400' },
];

export function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [status, setStatus] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);

    const name = formData.name.trim();
    const email = formData.email.trim();
    const subject = formData.subject.trim();
    const message = formData.message.trim();

    if (!name || !email || !message) {
      setStatus('Please enter your name, email, and message.');
      return;
    }

    const payload: ContactRequestPayload = {
      name,
      email,
      subject,
      message,
    };

    try {
      await apiPostJson<{ id: string }>('/api/contacts', payload);
      setFormData({ name: '', email: '', subject: '', message: '' });
      setStatus('Message sent. I will reach out soon.');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Failed to send message.');
    }
  };

  return (
    <section id="lets-connect" className="py-24 px-4 relative">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center"
        >
          <h2 className="text-4xl md:text-6xl bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-600 bg-clip-text text-transparent mb-4">
            Let's Connect
          </h2>
          <p className="text-gray-400 text-lg mb-12">
            Ready to bring your project to life? Let's make something amazing together!
          </p>
          <p className="text-gray-400 mb-12">
            Email: <a className="text-purple-300 hover:text-purple-200" href="mailto:truewebdev@yahoo.com">truewebdev@yahoo.com</a>
          </p>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-8 mb-8"
          >
            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="grid md:grid-cols-2 gap-6">
                <input
                  type="text"
                  placeholder="Your Name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500 transition-colors"
                />
                <input
                  type="email"
                  placeholder="Your Email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500 transition-colors"
                />
              </div>
              
              <input
                type="text"
                placeholder="Subject"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500 transition-colors"
              />
              
              <textarea
                rows={6}
                placeholder="Your Message"
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500 transition-colors resize-none"
              />
              
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                className="w-full py-4 bg-gradient-to-r from-cyan-500 via-blue-600 to-purple-600 rounded-lg text-white shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/50 transition-shadow"
              >
                Send Message to the Stars
              </motion.button>

              {status && <p className="text-sm text-gray-300">{status}</p>}
            </form>
          </motion.div>

          <div className="flex justify-center gap-6">
            {socials.map((social, index) => (
              <motion.a
                key={social.label}
                href={social.href}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
                whileHover={{ y: -5 }}
                className={`p-4 bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-full text-gray-400 ${social.color} transition-all hover:border-current`}
              >
                <social.icon className="w-6 h-6" />
              </motion.a>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
