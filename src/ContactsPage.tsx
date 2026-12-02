import React, { useState, useEffect } from 'react';
import { Plus, User, Phone, Trash2, ShieldCheck, Heart } from 'lucide-react';
import { Button, Card, Input } from './components/UI';
import api from './services/api';
import { motion, AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';

export default function ContactsPage() {
  const { t } = useTranslation();
  const [contacts, setContacts] = useState<any[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newContact, setNewContact] = useState({ name: '', phone: '', relation: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchContacts();
  }, []);

  const fetchContacts = async () => {
    try {
      const res = await api.get('/contacts');
      setContacts(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/contacts', newContact);
      setNewContact({ name: '', phone: '', relation: '' });
      setShowAddModal(false);
      fetchContacts();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm(t('confirm_delete_contact'))) return;
    try {
      await api.delete(`/contacts/${id}`);
      fetchContacts();
    } catch (err) {
      alert(t('cannot_delete_default'));
    }
  };

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto w-full h-full overflow-y-auto">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10">
        <div>
          <h1 className="text-3xl font-black text-primary-dark tracking-tight uppercase">{t('sos_contacts')}</h1>
          <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">{t('sos_contacts_desc')}</p>
        </div>
        <Button onClick={() => setShowAddModal(true)} className="rounded-full px-8">
          <Plus size={20} />
          {t('add_contact')}
        </Button>
      </header>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence mode="popLayout">
          {contacts.map((contact) => (
            <motion.div
              key={contact.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              layout
            >
              <Card className="relative group border-slate-200">
                {contact.isDefault ? (
                  <div className="absolute top-4 right-4 text-primary-blue">
                    <ShieldCheck size={20} />
                  </div>
                ) : (
                  <button 
                    onClick={() => handleDelete(contact.id)}
                    className="absolute top-4 right-4 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-smooth"
                  >
                    <Trash2 size={20} />
                  </button>
                )}
                
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 bg-primary-blue/10 text-primary-blue rounded-2xl flex items-center justify-center shadow-inner">
                    {contact.isDefault ? <ShieldCheck size={24} /> : <User size={24} />}
                  </div>
                  <div>
                    <h3 className="font-black text-primary-dark tracking-tight">{contact.name}</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                      <Heart size={10} className="text-red-400" />
                      {contact.relation}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="flex items-center gap-3">
                    <Phone size={16} className="text-primary-blue" />
                    <span className="font-mono font-bold text-xs text-primary-dark">{contact.phone}</span>
                  </div>
                  <Button variant="ghost" size="sm" className="text-primary-blue text-[10px] uppercase font-black tracking-widest">Call</Button>
                </div>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Add Contact Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-primary-dark/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white rounded-[32px] p-8 max-w-md w-full shadow-2xl border border-slate-200"
            >
              <h2 className="text-2xl font-black text-primary-dark tracking-tight uppercase mb-6">Add New Contact</h2>
              <form onSubmit={handleAdd} className="flex flex-col gap-5">
                <Input
                  label="Name"
                  placeholder="Full Name"
                  value={newContact.name}
                  onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
                  required
                  className=""
                />
                <Input
                  label="Phone Number"
                  placeholder="+1 (555) 000-0000"
                  value={newContact.phone}
                  onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })}
                  required
                  className=""
                />
                <Input
                  label="Relation"
                  placeholder="e.g. Daughter, Doctor, Neighbor"
                  value={newContact.relation}
                  onChange={(e) => setNewContact({ ...newContact, relation: e.target.value })}
                  required
                  className=""
                />
                <div className="flex gap-3 mt-4">
                  <Button variant="ghost" className="flex-1 rounded-full text-slate-400" type="button" onClick={() => setShowAddModal(false)}>Cancel</Button>
                  <Button className="flex-1 rounded-full" type="submit" disabled={loading}>
                    {loading ? 'Adding...' : 'Add Contact'}
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
