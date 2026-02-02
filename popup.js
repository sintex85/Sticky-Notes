document.addEventListener('DOMContentLoaded', async () => {
  const currentUrlEl = document.getElementById('currentUrl');
  const noteCountEl = document.getElementById('noteCount');
  const notesListEl = document.getElementById('notesList');
  const totalNotesEl = document.getElementById('totalNotes');
  const addNoteBtnEl = document.getElementById('addNoteBtn');

  // Obtener la URL actual
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const currentUrl = normalizeUrl(tab.url);
  currentUrlEl.textContent = currentUrl;

  // Cargar notas
  await loadNotes();

  // Event listener para agregar nota
  addNoteBtnEl.addEventListener('click', async () => {
    try {
      // Inyectar el content script si no está cargado
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js']
      });
    } catch (e) {
      // Ya está inyectado, ignorar error
    }
    
    // Esperar un momento y enviar el mensaje
    setTimeout(() => {
      chrome.tabs.sendMessage(tab.id, { action: 'createNote' });
      window.close();
    }, 100);
  });

  async function loadNotes() {
    const result = await chrome.storage.local.get(['stickyNotes']);
    const allNotes = result.stickyNotes || {};
    const pageNotes = allNotes[currentUrl] || [];

    // Contar total de notas
    let totalCount = 0;
    Object.values(allNotes).forEach(notes => {
      totalCount += notes.length;
    });
    totalNotesEl.textContent = totalCount;

    // Mostrar notas de esta página
    noteCountEl.textContent = pageNotes.length;

    if (pageNotes.length === 0) {
      notesListEl.innerHTML = '<p class="empty-state">No hay notas en esta página. ¡Crea una!</p>';
      return;
    }

    notesListEl.innerHTML = pageNotes.map((note, index) => `
      <div class="note-item color-${note.color || 'yellow'}">
        <div class="note-content">${escapeHtml(note.content)}</div>
        <div class="note-meta">
          <span>${formatDate(note.createdAt)}</span>
          <div class="note-actions">
            <button data-action="goto" data-index="${index}" title="Ir a la nota">📍</button>
            <button data-action="delete" data-index="${index}" title="Eliminar">🗑️</button>
          </div>
        </div>
      </div>
    `).join('');

    // Event listeners para acciones
    notesListEl.querySelectorAll('button[data-action]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const action = e.target.dataset.action;
        const index = parseInt(e.target.dataset.index);

        if (action === 'delete') {
          await deleteNote(index);
        } else if (action === 'goto') {
          chrome.tabs.sendMessage(tab.id, { 
            action: 'scrollToNote', 
            noteId: pageNotes[index].id 
          });
          window.close();
        }
      });
    });
  }

  async function deleteNote(index) {
    const result = await chrome.storage.local.get(['stickyNotes']);
    const allNotes = result.stickyNotes || {};
    const pageNotes = allNotes[currentUrl] || [];

    if (pageNotes[index]) {
      const noteId = pageNotes[index].id;
      pageNotes.splice(index, 1);

      if (pageNotes.length === 0) {
        delete allNotes[currentUrl];
      } else {
        allNotes[currentUrl] = pageNotes;
      }

      await chrome.storage.local.set({ stickyNotes: allNotes });

      // Notificar al content script
      chrome.tabs.sendMessage(tab.id, { action: 'removeNote', noteId });

      await loadNotes();
    }
  }

  function normalizeUrl(url) {
    try {
      const urlObj = new URL(url);
      return urlObj.origin + urlObj.pathname;
    } catch {
      return url;
    }
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function formatDate(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return 'Hoy ' + date.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
    } else if (diffDays === 1) {
      return 'Ayer';
    } else if (diffDays < 7) {
      return `Hace ${diffDays} días`;
    } else {
      return date.toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' });
    }
  }
});
