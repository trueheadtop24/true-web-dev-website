import { motion } from 'motion/react';
import { useState } from 'react';
import { Check, Sparkles, Calculator } from 'lucide-react';
import { apiPostJson } from '../lib/api';

type QuoteService = {
  id: string;
  name: string;
  icon: string;
};

type QuoteRequestPayload = {
  name: string;
  email: string;
  phone: string;
  company: string;
  details: string;
  projectType: string;
  timeline: string;
  services: QuoteService[];
};

type Service = {
  id: string;
  name: string;
  icon: string;
  price: number;
};

const services: Service[] = [
  { id: 'landing', name: 'Landing Page', icon: '🚀', price: 800 },
  { id: 'website', name: 'Multi-Page Website', icon: '🌐', price: 2500 },
  { id: 'ecommerce', name: 'E-Commerce Store', icon: '🛒', price: 4500 },
  { id: 'webapp', name: 'Web Application', icon: '⚡', price: 6000 },
  { id: 'api', name: 'Backend & API', icon: '🔧', price: 3500 },
  { id: 'design', name: 'UI/UX Design', icon: '🎨', price: 1200 },
  { id: 'maintenance', name: 'Monthly Maintenance', icon: '🔄', price: 300 },
  { id: 'seo', name: 'SEO Optimization', icon: '📈', price: 900 },
];

const projectTypes = [
  { id: 'startup', name: 'Startup MVP', multiplier: 1.0 },
  { id: 'business', name: 'Business Website', multiplier: 1.2 },
  { id: 'enterprise', name: 'Enterprise Solution', multiplier: 1.5 },
];

const timelines = [
  { id: 'rush', name: '1-2 Weeks (Rush)', multiplier: 1.5 },
  { id: 'standard', name: '3-4 Weeks (Standard)', multiplier: 1.0 },
  { id: 'flexible', name: '5+ Weeks (Flexible)', multiplier: 0.9 },
];

export function QuoteCalculator() {
  const [selectedServices, setSelectedServices] = useState<Set<string>>(new Set());
  const [projectType, setProjectType] = useState('startup');
  const [timeline, setTimeline] = useState('standard');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    details: '',
  });
  const [requestMessage, setRequestMessage] = useState<string | null>(null);

  const toggleService = (serviceId: string) => {
    const newSelected = new Set(selectedServices);
    if (newSelected.has(serviceId)) {
      newSelected.delete(serviceId);
    } else {
      newSelected.add(serviceId);
    }
    setSelectedServices(newSelected);
  };

  const calculateTotal = () => {
    let basePrice = 0;
    selectedServices.forEach(serviceId => {
      const service = services.find(s => s.id === serviceId);
      if (service) basePrice += service.price;
    });

    const typeMultiplier = projectTypes.find(p => p.id === projectType)?.multiplier || 1;
    const timeMultiplier = timelines.find(t => t.id === timeline)?.multiplier || 1;

    return Math.round(basePrice * typeMultiplier * timeMultiplier);
  };

  const total = calculateTotal();

  const handleRequestQuote = async () => {
    setRequestMessage(null);

    const name = formData.name.trim();
    const email = formData.email.trim();
    const phone = formData.phone.trim();
    const company = formData.company.trim();
    const details = formData.details.trim();

    if (!name || !email || !phone) {
      setRequestMessage('Please add your name, email, and phone number.');
      return;
    }

    if (selectedServices.size === 0) {
      setRequestMessage('Please select at least one service.');
      return;
    }

    const selected = services
      .filter(s => selectedServices.has(s.id))
      .map((s) => ({ id: s.id, name: s.name, icon: s.icon } satisfies QuoteService));

    const payload: QuoteRequestPayload = {
      name,
      email,
      phone,
      company,
      details,
      projectType,
      timeline,
      services: selected,
    };

    try {
      await apiPostJson<{ id: string }>('/api/quotes', payload);

      setSelectedServices(new Set());
      setProjectType('startup');
      setTimeline('standard');
      setFormData({ name: '', email: '', phone: '', company: '', details: '' });
      setRequestMessage('Quote request sent. I will reach out soon.');
    } catch (e) {
      setRequestMessage(e instanceof Error ? e.message : 'Failed to send quote request.');
    }
  };

  return (
    <section className="py-24 px-4 relative">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-6xl bg-gradient-to-r from-green-400 via-cyan-500 to-blue-600 bg-clip-text text-transparent mb-4">
            Get Your Quote
          </h2>
          <p className="text-gray-400 text-lg">
            Build your perfect project package and see instant pricing
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Services Selection */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-2 space-y-6"
          >
            <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
              <h3 className="text-2xl text-white mb-6 flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-cyan-400" />
                Select Services
              </h3>
              
              <div className="grid md:grid-cols-2 gap-4">
                {services.map((service) => {
                  const isSelected = selectedServices.has(service.id);
                  return (
                    <motion.button
                      key={service.id}
                      onClick={() => toggleService(service.id)}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className={`relative p-4 rounded-lg border-2 transition-all text-left ${
                        isSelected
                          ? 'border-cyan-500 bg-cyan-500/10'
                          : 'border-gray-700 bg-gray-800/30 hover:border-gray-600'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-2xl">{service.icon}</span>
                            <h4 className="text-white">{service.name}</h4>
                          </div>
                        </div>
                        {isSelected && (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="w-6 h-6 bg-cyan-500 rounded-full flex items-center justify-center"
                          >
                            <Check className="w-4 h-4 text-white" />
                          </motion.div>
                        )}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Project Type */}
            <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
              <h3 className="text-xl text-white mb-4">Project Type</h3>
              <div className="grid md:grid-cols-3 gap-4">
                {projectTypes.map((type) => (
                  <button
                    key={type.id}
                    onClick={() => setProjectType(type.id)}
                    className={`p-4 rounded-lg border-2 transition-all ${
                      projectType === type.id
                        ? 'border-purple-500 bg-purple-500/10'
                        : 'border-gray-700 bg-gray-800/30 hover:border-gray-600'
                    }`}
                  >
                    <p className="text-white">{type.name}</p>
                    <p className="text-sm text-gray-400 mt-1">
                      {type.multiplier === 1 ? 'Standard' : `${type.multiplier}x`}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Timeline */}
            <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
              <h3 className="text-xl text-white mb-4">Timeline</h3>
              <div className="grid md:grid-cols-3 gap-4">
                {timelines.map((time) => (
                  <button
                    key={time.id}
                    onClick={() => setTimeline(time.id)}
                    className={`p-4 rounded-lg border-2 transition-all ${
                      timeline === time.id
                        ? 'border-orange-500 bg-orange-500/10'
                        : 'border-gray-700 bg-gray-800/30 hover:border-gray-600'
                    }`}
                  >
                    <p className="text-white">{time.name}</p>
                    <p className="text-sm text-gray-400 mt-1">
                      {time.multiplier > 1 ? `+${((time.multiplier - 1) * 100).toFixed(0)}%` : 
                       time.multiplier < 1 ? `-${((1 - time.multiplier) * 100).toFixed(0)}%` : 
                       'Base price'}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Contact Form */}
            <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
              <h3 className="text-xl text-white mb-4">Your Information</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Your Name *"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500 transition-colors"
                />
                <input
                  type="email"
                  placeholder="Email Address *"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500 transition-colors"
                />
                <input
                  type="tel"
                  placeholder="Phone Number *"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500 transition-colors"
                />
              </div>
              <input
                type="text"
                placeholder="Company Name (Optional)"
                value={formData.company}
                onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                className="w-full mt-4 px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500 transition-colors"
              />
              <textarea
                rows={4}
                placeholder="Project Details (Optional)"
                value={formData.details}
                onChange={(e) => setFormData({ ...formData, details: e.target.value })}
                className="w-full mt-4 px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500 transition-colors resize-none"
              />
            </div>
          </motion.div>

          {/* Price Summary */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-1"
          >
            <div className="sticky top-8 bg-gradient-to-br from-cyan-500/10 via-purple-500/10 to-pink-500/10 backdrop-blur-sm border border-cyan-500/30 rounded-xl p-6">
              <div className="flex items-center gap-2 mb-6">
                <Calculator className="w-6 h-6 text-cyan-400" />
                <h3 className="text-2xl text-white">Estimate</h3>
              </div>

              <div className="space-y-4 mb-6">
                {Array.from(selectedServices).map(serviceId => {
                  const service = services.find(s => s.id === serviceId);
                  if (!service) return null;
                  return (
                    <div key={serviceId} className="text-gray-300">
                      <span>{service.icon} {service.name}</span>
                    </div>
                  );
                })}
                
                {selectedServices.size === 0 && (
                  <p className="text-gray-500 text-center py-8">
                    Select services to see pricing
                  </p>
                )}

                {selectedServices.size > 0 && (
                  <>
                    <div className="border-t border-gray-700 pt-4 space-y-2">
                      <div className="flex justify-between text-sm text-gray-400">
                        <span>Project Type Modifier</span>
                        <span>{projectTypes.find(p => p.id === projectType)?.multiplier}x</span>
                      </div>
                      <div className="flex justify-between text-sm text-gray-400">
                        <span>Timeline Modifier</span>
                        <span>{timelines.find(t => t.id === timeline)?.multiplier}x</span>
                      </div>
                    </div>

                    <div className="border-t border-cyan-500/50 pt-4">
                      <div className="flex justify-between items-center">
                        <span className="text-xl text-white">Estimated Total</span>
                        <motion.span
                          key={total}
                          initial={{ scale: 1.2, color: '#22d3ee' }}
                          animate={{ scale: 1, color: '#ffffff' }}
                          className="text-3xl bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent"
                        >
                          Contact for pricing
                        </motion.span>
                      </div>
                      <p className="text-xs text-gray-500 mt-2">
                        * Final price may vary based on project scope
                      </p>
                    </div>
                  </>
                )}
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleRequestQuote}
                disabled={selectedServices.size === 0 || !formData.name || !formData.email || !formData.phone}
                className="w-full py-4 bg-gradient-to-r from-cyan-500 via-blue-600 to-purple-600 rounded-lg text-white shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/50 transition-shadow disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Request Detailed Quote
              </motion.button>

              {requestMessage && (
                <p className="mt-3 text-sm text-gray-300">{requestMessage}</p>
              )}

              <div className="mt-6 space-y-3">
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <Check className="w-4 h-4 text-green-400" />
                  <span>Free consultation included</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <Check className="w-4 h-4 text-green-400" />
                  <span>No commitment required</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <Check className="w-4 h-4 text-green-400" />
                  <span>Response within 24 hours</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
