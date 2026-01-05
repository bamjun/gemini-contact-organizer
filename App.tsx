
import React, { useState, useEffect } from 'react';
import { Contact, ProcessingStatus } from './types';
import { extractContactFromInput } from './geminiService';
import { googleSync } from './googleContactsService';
import Header from './components/Header';
import InputArea from './components/InputArea';
import ContactTable from './components/ContactTable';
import SettingsModal from './components/SettingsModal';

const App: React.FC = () => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [status, setStatus] = useState<ProcessingStatus>(ProcessingStatus.IDLE);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('contacts_data');
    if (saved) {
      setContacts(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('contacts_data', JSON.stringify(contacts));
  }, [contacts]);

  const handleProcessInput = async (input: string | { data: string; mimeType: string }) => {
    setStatus(ProcessingStatus.PROCESSING);
    setErrorMessage(null);

    try {
      const extracted = await extractContactFromInput(input);
      if (extracted) {
        const newContact: Contact = {
          ...extracted,
          id: crypto.randomUUID(),
          timestamp: Date.now(),
        };
        
        setContacts((prev) => [newContact, ...prev]);
        setStatus(ProcessingStatus.SUCCESS);
        
        if (isLoggedIn) {
          syncSingleContact(newContact);
        }

        setTimeout(() => setStatus(ProcessingStatus.IDLE), 2000);
      } else {
        throw new Error("Could not extract contact information.");
      }
    } catch (err: any) {
      console.error(err);
      setStatus(ProcessingStatus.ERROR);
      setErrorMessage(err.message || "An unexpected error occurred.");
    }
  };

  const syncSingleContact = async (contact: Contact) => {
    try {
      const success = await googleSync.syncContact(contact);
      if (success) {
        setContacts(prev => prev.map(c => 
          c.id === contact.id ? { ...c, syncedAt: Date.now() } : c
        ));
        return true;
      }
    } catch (e) {
      console.error("Sync single error:", e);
    }
    return false;
  };

  const handleSyncToGoogle = async () => {
    setStatus(ProcessingStatus.SYNCING);
    setErrorMessage(null);
    try {
      await googleSync.requestToken();
      setIsLoggedIn(true);

      const unsynced = contacts.filter(c => !c.syncedAt);
      if (unsynced.length === 0) {
        alert("All contacts are already synced!");
        setStatus(ProcessingStatus.IDLE);
        return;
      }

      let successCount = 0;
      for (const contact of unsynced) {
        const success = await syncSingleContact(contact);
        if (success) successCount++;
      }

      alert(`Successfully synced ${successCount} contacts to your Google account.`);
      setStatus(ProcessingStatus.SUCCESS);
      setTimeout(() => setStatus(ProcessingStatus.IDLE), 2000);
    } catch (err: any) {
      console.error(err);
      setStatus(ProcessingStatus.ERROR);
      if (err.message === "VALID_CLIENT_ID_REQUIRED") {
        setErrorMessage("구글 Client ID 설정이 필요합니다. 설정 메뉴(톱니바퀴)를 확인해주세요.");
        setIsSettingsOpen(true);
      } else {
        setErrorMessage(`Sync failed: ${err.message}`);
      }
    }
  };

  const handleDeleteContact = (id: string) => {
    setContacts((prev) => prev.filter((c) => c.id !== id));
  };

  const handleExportToCSV = () => {
    if (contacts.length === 0) return;
    const headers = ["Name", "Email", "Phone", "Company", "Position", "Address", "Synced"];
    const rows = contacts.map(c => [
      c.name, c.email, c.phone, c.company, c.position, c.address, 
      c.syncedAt ? "Yes" : "No"
    ]);
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers, ...rows].map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "contacts_export.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header 
        onSync={handleSyncToGoogle} 
        onExport={handleExportToCSV} 
        onOpenSettings={() => setIsSettingsOpen(true)}
        isLoggedIn={isLoggedIn}
        isSyncing={status === ProcessingStatus.SYNCING}
      />
      
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h3 className="text-slate-500 text-sm font-medium">Total Contacts</h3>
            <p className="text-3xl font-bold text-indigo-600">{contacts.length}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h3 className="text-slate-500 text-sm font-medium">Synced with Google</h3>
            <p className="text-3xl font-bold text-emerald-600">
              {contacts.filter(c => c.syncedAt).length}
            </p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h3 className="text-slate-500 text-sm font-medium">Auto-Sync Status</h3>
            <div className="mt-1 flex items-center space-x-2">
              <div className={`w-3 h-3 rounded-full ${isLoggedIn ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></div>
              <span className="text-sm font-semibold text-slate-600">
                {isLoggedIn ? 'Active (Linked)' : 'Disconnected'}
              </span>
            </div>
          </div>
        </div>

        <section className="bg-white rounded-3xl shadow-lg border border-slate-100 overflow-hidden">
          <div className="p-6 bg-slate-50 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-800">Quick Capture</h2>
            <p className="text-sm text-slate-500">텍스트(이메일 서명 등)를 붙여넣거나 비즈니스 카드 스크린샷을 붙여넣으세요.</p>
          </div>
          <InputArea 
            onProcess={handleProcessInput} 
            status={status} 
            error={errorMessage} 
          />
        </section>

        <section className="bg-white rounded-3xl shadow-lg border border-slate-100 overflow-hidden">
          <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-800">Organized Contacts</h2>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold px-2 py-1 bg-indigo-100 text-indigo-700 rounded-full">
                Spreadsheet View
              </span>
            </div>
          </div>
          <ContactTable contacts={contacts} onDelete={handleDeleteContact} />
        </section>
      </main>

      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
      />

      <footer className="py-8 text-center text-slate-400 text-sm">
        Powered by Google Gemini AI & People API &bull; Built with React & Tailwind
      </footer>
    </div>
  );
};

export default App;
