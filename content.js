// Sticky Notes - Content Script
(function() {
  'use strict';

  // Evitar múltiples inicializaciones
  if (window.__stickyNotesInitialized) {
    console.log('Sticky Notes: Ya inicializado');
    return;
  }
  window.__stickyNotesInitialized = true;

  const COLORS = ['yellow', 'pink', 'blue', 'green', 'purple'];
  let notes = [];
  let notesContainer = null;

  // Inicializar
  init();

  async function init() {
    console.log('Sticky Notes: Inicializando...');
    createNotesContainer();
    await loadNotesForCurrentPage();
    setupMessageListener();
    console.log('Sticky Notes: Listo! Contenedor:', notesContainer);
  }

  function createNotesContainer() {
    // Verificar si ya existe el contenedor
    const existing = document.getElementById('sticky-notes-container');
    if (existing) {
      notesContainer = existing;
      console.log('Sticky Notes: Contenedor existente encontrado');
      return;
    }
    
    // Esperar a que el body exista
    if (!document.body) {
      console.log('Sticky Notes: Esperando body...');
      document.addEventListener('DOMContentLoaded', createNotesContainer);
      return;
    }
    
    notesContainer = document.createElement('div');
    notesContainer.id = 'sticky-notes-container';
    document.body.appendChild(notesContainer);
    console.log('Sticky Notes: Contenedor creado y añadido al body');
  }

  async function loadNotesForCurrentPage() {
    const currentUrl = normalizeUrl(window.location.href);
    const result = await chrome.storage.local.get(['stickyNotes']);
    const allNotes = result.stickyNotes || {};
    notes = allNotes[currentUrl] || [];

    notes.forEach(note => renderNote(note));
  }

  function setupMessageListener() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      console.log('Sticky Notes: Mensaje recibido', message);
      switch (message.action) {
        case 'createNote':
          console.log('Sticky Notes: Creando nueva nota...');
          createNewNote();
          sendResponse({ success: true });
          break;
        case 'removeNote':
          removeNoteElement(message.noteId);
          sendResponse({ success: true });
          break;
        case 'scrollToNote':
          scrollToNote(message.noteId);
          sendResponse({ success: true });
          break;
      }
      return true;
    });
  }

  function createNewNote() {
    const note = {
      id: generateId(),
      content: '',
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      x: Math.min(window.innerWidth - 280, Math.max(20, (window.innerWidth / 2) - 130)),
      y: Math.min(window.innerHeight - 220, Math.max(20, (window.innerHeight / 2) - 100)),
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    notes.push(note);
    saveNotes();
    renderNote(note, true);
    
    console.log('Sticky Notes: Nota creada', note);
  }

  function renderNote(note, focus = false) {
    console.log('Sticky Notes: Renderizando nota', note.id, 'en posición', note.x, note.y);
    
    if (!notesContainer) {
      console.error('Sticky Notes: ERROR - notesContainer no existe!');
      createNotesContainer();
    }
    
    const noteEl = document.createElement('div');
    noteEl.className = `sticky-note sticky-note-${note.color}`;
    noteEl.dataset.noteId = note.id;
    noteEl.style.cssText = `left: ${note.x}px !important; top: ${note.y}px !important;`;

    noteEl.innerHTML = `
      <div class="sticky-note-header">
        <div class="sticky-note-colors">
          ${COLORS.map(color => `
            <button class="sticky-note-color-btn ${color === note.color ? 'active' : ''}" 
                    data-color="${color}" 
                    style="background: var(--sticky-${color})">
            </button>
          `).join('')}
        </div>
        <button class="sticky-note-close" title="Eliminar nota">×</button>
      </div>
      <textarea class="sticky-note-content" placeholder="Escribe tu nota aquí...">${note.content}</textarea>
      <div class="sticky-note-footer">
        <span class="sticky-note-date">${formatDate(note.createdAt)}</span>
        <span class="sticky-note-drag">⋮⋮</span>
      </div>
    `;

    // Drag functionality
    makeDraggable(noteEl, note);

    // Event listeners
    const textarea = noteEl.querySelector('.sticky-note-content');
    textarea.addEventListener('input', () => {
      note.content = textarea.value;
      note.updatedAt = Date.now();
      saveNotes();
    });

    const closeBtn = noteEl.querySelector('.sticky-note-close');
    closeBtn.addEventListener('click', () => {
      deleteNote(note.id);
    });

    const colorBtns = noteEl.querySelectorAll('.sticky-note-color-btn');
    colorBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const newColor = btn.dataset.color;
        note.color = newColor;
        noteEl.className = `sticky-note sticky-note-${newColor}`;
        colorBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        saveNotes();
      });
    });

    notesContainer.appendChild(noteEl);
    console.log('Sticky Notes: Nota añadida al DOM', noteEl);

    if (focus) {
      textarea.focus();
    }
  }

  function makeDraggable(element, note) {
    const header = element.querySelector('.sticky-note-header');
    const dragHandle = element.querySelector('.sticky-note-drag');
    let isDragging = false;
    let startX, startY, initialX, initialY;

    const startDrag = (e) => {
      if (e.target.classList.contains('sticky-note-color-btn') || 
          e.target.classList.contains('sticky-note-close')) {
        return;
      }
      isDragging = true;
      element.classList.add('dragging');
      
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      
      startX = clientX;
      startY = clientY;
      initialX = element.offsetLeft;
      initialY = element.offsetTop;
    };

    const drag = (e) => {
      if (!isDragging) return;
      e.preventDefault();
      
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      
      const dx = clientX - startX;
      const dy = clientY - startY;
      
      const newX = Math.max(0, initialX + dx);
      const newY = Math.max(0, initialY + dy);
      
      element.style.left = `${newX}px`;
      element.style.top = `${newY}px`;
      
      note.x = newX;
      note.y = newY;
    };

    const stopDrag = () => {
      if (isDragging) {
        isDragging = false;
        element.classList.remove('dragging');
        saveNotes();
      }
    };

    [header, dragHandle].forEach(el => {
      el.addEventListener('mousedown', startDrag);
      el.addEventListener('touchstart', startDrag, { passive: true });
    });

    document.addEventListener('mousemove', drag);
    document.addEventListener('touchmove', drag, { passive: false });
    document.addEventListener('mouseup', stopDrag);
    document.addEventListener('touchend', stopDrag);
  }

  async function deleteNote(noteId) {
    notes = notes.filter(n => n.id !== noteId);
    await saveNotes();
    removeNoteElement(noteId);
  }

  function removeNoteElement(noteId) {
    const noteEl = notesContainer.querySelector(`[data-note-id="${noteId}"]`);
    if (noteEl) {
      noteEl.classList.add('removing');
      setTimeout(() => noteEl.remove(), 300);
    }
  }

  function scrollToNote(noteId) {
    const noteEl = notesContainer.querySelector(`[data-note-id="${noteId}"]`);
    if (noteEl) {
      noteEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      noteEl.classList.add('highlight');
      setTimeout(() => noteEl.classList.remove('highlight'), 2000);
    }
  }

  async function saveNotes() {
    const currentUrl = normalizeUrl(window.location.href);
    const result = await chrome.storage.local.get(['stickyNotes']);
    const allNotes = result.stickyNotes || {};

    if (notes.length === 0) {
      delete allNotes[currentUrl];
    } else {
      allNotes[currentUrl] = notes;
    }

    await chrome.storage.local.set({ stickyNotes: allNotes });
  }

  function normalizeUrl(url) {
    try {
      const urlObj = new URL(url);
      return urlObj.origin + urlObj.pathname;
    } catch {
      return url;
    }
  }

  function generateId() {
    return 'note_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  function formatDate(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleDateString('es', { 
      day: 'numeric', 
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
})();
