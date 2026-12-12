import React, { useRef, useState } from 'react';
import {
  Users,
  Search,
  Star,
  Plus,
  Upload,
  Download,
  Phone,
  MessageSquare,
  Mail,
  MapPin,
  ExternalLink,
  Trash2,
  Edit3,
  X,
  FileSpreadsheet,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { Contact } from '../types/models';
import {
  SAMPLE_GOOGLE_CONTACTS_CSV,
  exportContactsToGoogleCsv,
} from '../utils/googleContactsCsvParser';

export const ContactsScreen: React.FC = () => {
  const {
    tr,
    contacts,
    filteredContacts,
    contactsSearchQuery,
    setContactsSearchQuery,
    filterStarredOnly,
    setFilterStarredOnly,
    addContact,
    updateContact,
    deleteContact,
    toggleContactStar,
    importContactsFromCsv,
    showToast,
  } = useAudioSync();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showAddEditModal, setShowAddEditModal] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [showCsvPasteModal, setShowCsvPasteModal] = useState(false);
  const [csvTextDraft, setCsvTextDraft] = useState(SAMPLE_GOOGLE_CONTACTS_CSV);

  const [formState, setFormState] = useState({
    firstName: '',
    lastName: '',
    organization: '',
    phoneNumber: '',
    phoneLabel: 'Mobile',
    email: '',
    addressFormatted: '',
    profileUrl: '',
    notes: '',
    isStarred: false,
  });

  const openCreateModal = () => {
    setEditingContact(null);
    setFormState({
      firstName: '',
      lastName: '',
      organization: '',
      phoneNumber: '',
      phoneLabel: 'Mobile',
      email: '',
      addressFormatted: '',
      profileUrl: '',
      notes: '',
      isStarred: false,
    });
    setShowAddEditModal(true);
  };

  const openEditModal = (c: Contact) => {
    setEditingContact(c);
    setFormState({
      firstName: c.firstName,
      lastName: c.lastName,
      organization: c.organization,
      phoneNumber: c.phoneNumber,
      phoneLabel: c.phoneLabel || 'Mobile',
      email: c.email,
      addressFormatted: c.addressFormatted,
      profileUrl: c.profileUrl,
      notes: c.notes,
      isStarred: c.isStarred,
    });
    setShowAddEditModal(true);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingContact) {
      updateContact({
        ...editingContact,
        ...formState,
      });
    } else {
      addContact({
        firstName: formState.firstName,
        middleName: '',
        lastName: formState.lastName,
        organization: formState.organization,
        phoneNumber: formState.phoneNumber,
        phoneLabel: formState.phoneLabel,
        email: formState.email,
        addressFormatted: formState.addressFormatted,
        street: '',
        city: '',
        region: '',
        postalCode: '',
        country: '',
        extendedAddress: '',
        notes: formState.notes,
        profileUrl: formState.profileUrl,
        labels: formState.isStarred ? '* myContacts ::: * starred' : '* myContacts',
        isStarred: formState.isStarred,
      });
    }
    setShowAddEditModal(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    importContactsFromCsv(text);
    e.target.value = '';
  };

  const handleExportCsv = () => {
    const csv = exportContactsToGoogleCsv(contacts);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `google_contacts_export_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(tr('Export Google CSV téléchargé', 'Google CSV export downloaded'), 'success');
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--ash-primary)]/15 flex items-center justify-center">
            <Users className="w-5 h-5 text-[var(--ash-primary)]" />
          </div>
          <div>
            <h2 className="font-extrabold text-base text-[var(--ash-text-primary)]">
              {tr('Contacts & Annuaire Google CSV', 'Contacts & Google CSV Directory')}
            </h2>
            <p className="text-xs text-[var(--ash-text-secondary)]">
              {contacts.length} {tr('contact(s) enregistrés', 'saved contact(s)')} • RFC-4180 CSV
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--ash-outline)]/50 text-xs font-bold hover:bg-white/5"
          >
            <Upload className="w-3.5 h-3.5 text-cyan-400" />
            {tr('Importer CSV', 'Import CSV')}
          </button>
          <button
            type="button"
            onClick={() => {
              setCsvTextDraft(SAMPLE_GOOGLE_CONTACTS_CSV);
              setShowCsvPasteModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--ash-outline)]/50 text-xs font-bold hover:bg-white/5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            {tr('Coller CSV', 'Paste CSV')}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--ash-outline)]/50 text-xs font-bold hover:bg-white/5"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--ash-primary)] text-slate-950 text-xs font-extrabold"
          >
            <Plus className="w-4 h-4" />
            {tr('Nouveau', 'New')}
          </button>
        </div>
      </div>

      {/* Search & Starred Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[var(--ash-text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={contactsSearchQuery}
            onChange={(e) => setContactsSearchQuery(e.target.value)}
            placeholder={tr('Rechercher nom, numéro, adresse...', 'Search name, phone, address...')}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--ash-surface)] border border-[var(--ash-outline)]/40 text-xs text-[var(--ash-text-primary)]"
          />
        </div>
        <button
          type="button"
          onClick={() => setFilterStarredOnly(!filterStarredOnly)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold ${
            filterStarredOnly
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
              : 'bg-[var(--ash-surface)] text-[var(--ash-text-secondary)] border-[var(--ash-outline)]/40'
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${filterStarredOnly ? 'fill-amber-400' : ''}`} />
          {tr('Favoris uniquement', 'Starred Only')}
        </button>
      </div>

      {/* Contacts List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filteredContacts.map((c) => (
          <div
            key={c.id}
            className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center font-extrabold text-sm text-white shrink-0"
                  style={{ backgroundColor: c.avatarColorHex || '#00838F' }}
                >
                  {c.initials}
                </div>
                <div className="min-w-0">
                  <h3 className="font-extrabold text-sm text-[var(--ash-text-primary)] truncate">
                    {c.displayName}
                  </h3>
                  {c.organization && (
                    <p className="text-[11px] text-[var(--ash-text-secondary)] truncate">
                      {c.organization}
                    </p>
                  )}
                  <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 text-[10px] font-mono">
                    {c.phoneLabel || 'Mobile'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleContactStar(c.id)}
                  className="p-1.5 rounded-lg hover:bg-white/5"
                >
                  <Star
                    className={`w-4 h-4 ${
                      c.isStarred ? 'text-amber-400 fill-amber-400' : 'text-slate-500'
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(c)}
                  className="p-1.5 rounded-lg hover:bg-white/5 text-[var(--ash-text-secondary)]"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteContact(c.id)}
                  className="p-1.5 rounded-lg hover:bg-red-500/10 text-red-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-[var(--ash-text-secondary)]">
              {c.phoneNumber && (
                <div className="font-mono text-[var(--ash-text-primary)] flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{c.phoneNumber}</span>
                </div>
              )}
              {c.email && (
                <div className="flex items-center gap-2 truncate">
                  <Mail className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="truncate">{c.email}</span>
                </div>
              )}
              {c.addressFormatted && (
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <span className="leading-snug">{c.addressFormatted}</span>
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--ash-outline)]/25">
              {c.phoneNumber && (
                <>
                  <a
                    href={`tel:${c.phoneNumber.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 text-[11px] font-bold"
                  >
                    <Phone className="w-3 h-3" /> {tr('Appeler', 'Call')}
                  </a>
                  <a
                    href={`sms:${c.phoneNumber.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500/15 text-cyan-300 text-[11px] font-bold"
                  >
                    <MessageSquare className="w-3 h-3" /> SMS
                  </a>
                </>
              )}
              {c.addressFormatted && (
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(c.addressFormatted)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500/15 text-amber-300 text-[11px] font-bold"
                >
                  <MapPin className="w-3 h-3" /> Maps
                </a>
              )}
              {c.profileUrl && (
                <a
                  href={c.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-500/15 text-indigo-300 text-[11px] font-bold"
                >
                  <ExternalLink className="w-3 h-3" /> Profil
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit Contact Modal */}
      {showAddEditModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveForm}
            className="bg-[var(--ash-surface)] border border-[var(--ash-outline)]/50 rounded-2xl max-w-lg w-full p-5 space-y-3 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-[var(--ash-text-primary)]">
                {editingContact ? tr('Modifier Contact', 'Edit Contact') : tr('Nouveau Contact', 'New Contact')}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddEditModal(false)}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <input
                type="text"
                placeholder={tr('Prénom', 'First Name')}
                value={formState.firstName}
                onChange={(e) => setFormState((s) => ({ ...s, firstName: e.target.value }))}
                className="px-3 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40"
              />
              <input
                type="text"
                placeholder={tr('Nom', 'Last Name')}
                value={formState.lastName}
                onChange={(e) => setFormState((s) => ({ ...s, lastName: e.target.value }))}
                className="px-3 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <input
                type="text"
                placeholder="Label (Mobile)"
                value={formState.phoneLabel}
                onChange={(e) => setFormState((s) => ({ ...s, phoneLabel: e.target.value }))}
                className="px-3 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40"
              />
              <input
                type="tel"
                placeholder="+1 438-985-5041"
                value={formState.phoneNumber}
                onChange={(e) => setFormState((s) => ({ ...s, phoneNumber: e.target.value }))}
                className="col-span-2 px-3 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 font-mono"
              />
            </div>

            <input
              type="email"
              placeholder="Email"
              value={formState.email}
              onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 text-xs"
            />
            <input
              type="text"
              placeholder={tr('Organisation', 'Organization')}
              value={formState.organization}
              onChange={(e) => setFormState((s) => ({ ...s, organization: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 text-xs"
            />
            <input
              type="text"
              placeholder={tr('Adresse complète', 'Full Address')}
              value={formState.addressFormatted}
              onChange={(e) => setFormState((s) => ({ ...s, addressFormatted: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 text-xs"
            />
            <input
              type="url"
              placeholder={tr('URL Profil', 'Profile URL')}
              value={formState.profileUrl}
              onChange={(e) => setFormState((s) => ({ ...s, profileUrl: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 text-xs"
            />

            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={formState.isStarred}
                onChange={(e) => setFormState((s) => ({ ...s, isStarred: e.target.checked }))}
                className="accent-amber-400"
              />
              {tr('Marquer comme favori (* starred)', 'Mark as starred')}
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddEditModal(false)}
                className="px-3.5 py-2 rounded-xl border border-[var(--ash-outline)]/50 text-xs font-semibold"
              >
                {tr('Annuler', 'Cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[var(--ash-primary)] text-slate-950 text-xs font-extrabold"
              >
                {tr('Enregistrer', 'Save')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Paste CSV Modal */}
      {showCsvPasteModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[var(--ash-surface)] border border-[var(--ash-outline)]/50 rounded-2xl max-w-xl w-full p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-[var(--ash-text-primary)]">
                {tr('Importer Google Contacts CSV', 'Import Google Contacts CSV')}
              </h3>
              <button
                type="button"
                onClick={() => setShowCsvPasteModal(false)}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={7}
              value={csvTextDraft}
              onChange={(e) => setCsvTextDraft(e.target.value)}
              className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-cyan-200"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCsvPasteModal(false)}
                className="px-3.5 py-2 rounded-xl border border-[var(--ash-outline)]/50 text-xs font-semibold"
              >
                {tr('Annuler', 'Cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  importContactsFromCsv(csvTextDraft);
                  setShowCsvPasteModal(false);
                }}
                className="px-4 py-2 rounded-xl bg-[var(--ash-primary)] text-slate-950 text-xs font-extrabold"
              >
                {tr('Parser & Importer', 'Parse & Import')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
