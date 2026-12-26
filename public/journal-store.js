/* Versioned browser storage adapter. A later API/database adapter can preserve
   this envelope and implement the same readEntries/saveEntries/clear contract. */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'r007k17-paper-journal';
  const FORMAT = 'r007k17.paper-journal';
  const VERSION = 1;

  function isEntry(value) {
    return value && typeof value === 'object' &&
      ['symbol', 'side', 'entry', 'exit', 'result', 'date'].every(
        key => typeof value[key] === 'string'
      );
  }

  function readEntries() {
    const raw = global.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const value = JSON.parse(raw);
    // Phase 01 migration: accept the original unversioned array without data loss.
    const entries = Array.isArray(value) ? value :
      value?.format === FORMAT && value.schemaVersion === VERSION ? value.entries : null;
    if (!Array.isArray(entries) || !entries.every(isEntry)) {
      throw new Error('Journal storage has an unsupported or invalid format. Export it before migration.');
    }
    return entries;
  }

  function envelope(entries) {
    if (!Array.isArray(entries) || !entries.every(isEntry)) {
      throw new Error('Journal entries do not match the supported paper-journal schema.');
    }
    return { format: FORMAT, schemaVersion: VERSION, updatedAt: new Date().toISOString(), entries };
  }

  function saveEntries(entries) {
    const value = envelope(entries);
    global.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    return value;
  }

  function clear() {
    global.localStorage.removeItem(STORAGE_KEY);
  }

  function backupText() {
    return JSON.stringify(envelope(readEntries()), null, 2);
  }

  function restore(text) {
    const value = JSON.parse(text);
    const entries = Array.isArray(value) ? value :
      value?.format === FORMAT && value.schemaVersion === VERSION ? value.entries : null;
    if (!Array.isArray(entries) || !entries.every(isEntry)) {
      throw new Error('This is not a supported R007K17 paper journal backup.');
    }
    saveEntries(entries);
    return entries.length;
  }

  function downloadBackup() {
    const blob = new Blob([backupText()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `r007k17-paper-journal-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  global.R007K17JournalStore = Object.freeze({ readEntries, saveEntries, clear, backupText, restore, downloadBackup });
})(window);
