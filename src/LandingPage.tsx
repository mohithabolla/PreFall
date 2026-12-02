import React from 'react';
import { 
  ShieldCheck, 
  BellRing, 
  Bluetooth, 
  Globe, 
  ArrowRight,
  ShieldAlert,
  Activity,
  PhoneCall
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Card } from './components/UI';
import { motion } from 'motion/react';
import { useAuth } from './context/AuthContext';

export default function LandingPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const startDemo = () => {
    login('demo-token', {
      id: 999,
      name: 'Demo User',
      email: 'demo@fallguard.com',
      demo: true,
    });
    navigate('/device');
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Navigation */}
      <nav className="flex items-center justify-between px-6 py-6 max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
            <ShieldAlert className="text-white w-5 h-5" />
          </div>
          <span className="font-bold text-xl tracking-tight">Fall Protection</span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/login" className="text-sm font-medium hover:text-accent transition-smooth">Login</Link>
          <Link to="/login">
            <Button size="sm">Login</Button>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="flex-1 flex flex-col items-center justify-center px-6 py-20 text-center max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <span className="inline-block px-4 py-1.5 bg-accent/10 text-accent rounded-full text-sm font-semibold mb-6">
            Healthcare-Grade Protection
          </span>
          <h1 className="text-5xl md:text-6xl font-bold mb-6 leading-[1.1] tracking-tight">
            Advanced Fall Detection & <br/> Emergency Response
          </h1>
          <p className="text-lg text-text-main/70 mb-10 max-w-2xl mx-auto leading-relaxed">
            A professional monitoring system designed to provide peace of mind for seniors and their families. Real-time alerts, SOS integration, and medical-grade reliability.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/login">
              <Button size="lg" className="w-full sm:w-auto">
                Login <ArrowRight size={20} />
              </Button>
            </Link>
            <Button variant="secondary" size="lg" className="w-full sm:w-auto" onClick={startDemo}>
              Try Demo
            </Button>
          </div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="py-24 bg-card-bg/50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Comprehensive Safety Features</h2>
            <p className="text-text-main/60">Built with the latest technology to ensure maximum safety.</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Activity, title: 'Fall Detection', desc: 'AI-powered sensors detect falls instantly with high precision.' },
              { icon: BellRing, title: 'SOS Alerts', desc: 'Immediate notifications sent to emergency contacts and services.' },
              { icon: Bluetooth, title: 'Bluetooth Monitoring', desc: 'Seamless connection with wearable safety devices.' },
              { icon: Globe, title: 'Multi-language', desc: 'Support for multiple languages for global accessibility.' },
            ].map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <Card className="h-full hover:border-accent/30 transition-smooth group">
                  <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center text-accent mb-6 group-hover:bg-accent group-hover:text-white transition-smooth">
                    <feature.icon size={24} />
                  </div>
                  <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                  <p className="text-text-main/60 leading-relaxed">{feature.desc}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">How It Works</h2>
            <p className="text-text-main/60">Three simple steps to enhanced safety.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-12">
            {[
              { step: '01', title: 'Connect Device', desc: 'Pair your wearable device via Bluetooth to the mobile application.' },
              { step: '02', title: 'Set Contacts', desc: 'Add emergency contacts who will be notified in case of a fall.' },
              { step: '03', title: 'Stay Protected', desc: 'The system monitors 24/7 and triggers alerts automatically.' },
            ].map((item, i) => (
              <div key={i} className="relative">
                <span className="text-6xl font-black text-accent/5 absolute -top-10 -left-4 select-none">{item.step}</span>
                <h3 className="text-xl font-bold mb-4 relative z-10">{item.title}</h3>
                <p className="text-text-main/60 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-card-bg py-12 border-t border-black/5">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-4 gap-12">
          <div className="col-span-2">
            <div className="flex items-center gap-2 mb-6">
              <ShieldAlert className="text-accent w-6 h-6" />
              <span className="font-bold text-xl">Fall Protection</span>
            </div>
            <p className="text-text-main/60 max-w-sm mb-6">
              Dedicated to providing the highest level of safety monitoring for those who need it most.
            </p>
            <div className="flex gap-4">
              <Button variant="ghost" size="sm">Privacy Policy</Button>
              <Button variant="ghost" size="sm">Terms of Service</Button>
            </div>
          </div>
          <div>
            <h4 className="font-bold mb-6">Contact</h4>
            <ul className="space-y-4 text-text-main/60 text-sm">
              <li>support@fallprotection.com</li>
              <li>1-800-SAFETY-1</li>
              <li>123 Safety Ave, Tech City</li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold mb-6">About</h4>
            <ul className="space-y-4 text-text-main/60 text-sm">
              <li>Our Mission</li>
              <li>Technology</li>
              <li>Partners</li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 mt-12 pt-8 border-t border-black/5 text-center text-text-main/40 text-xs">
          © 2026 Fall Protection System. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
