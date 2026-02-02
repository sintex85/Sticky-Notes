// Sticky Notes - Background Service Worker

// Listener para cuando se instala la extensión
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('Sticky Notes instalado correctamente');
    
    // Inicializar storage
    chrome.storage.local.set({ stickyNotes: {} });
  }
});

// Listener para mensajes del popup o content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'getNotesCount') {
    chrome.storage.local.get(['stickyNotes'], (result) => {
      const allNotes = result.stickyNotes || {};
      let count = 0;
      Object.values(allNotes).forEach(notes => {
        count += notes.length;
      });
      sendResponse({ count });
    });
    return true; // Indica que la respuesta será asíncrona
  }
  
  if (message.action === 'exportNotes') {
    chrome.storage.local.get(['stickyNotes'], (result) => {
      sendResponse({ notes: result.stickyNotes || {} });
    });
    return true;
  }
  
  if (message.action === 'importNotes') {
    chrome.storage.local.set({ stickyNotes: message.notes }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
});

// Actualizar badge con el número de notas cuando cambia el tab
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  updateBadgeForTab(activeInfo.tabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete') {
    updateBadgeForTab(tabId);
  }
});

async function updateBadgeForTab(tabId) {
  try {
    const tab = await chrome.tabs.get(tabId);
    if (!tab.url || tab.url.startsWith('chrome://')) {
      chrome.action.setBadgeText({ text: '', tabId });
      return;
    }

    const currentUrl = normalizeUrl(tab.url);
    const result = await chrome.storage.local.get(['stickyNotes']);
    const allNotes = result.stickyNotes || {};
    const pageNotes = allNotes[currentUrl] || [];
    
    if (pageNotes.length > 0) {
      chrome.action.setBadgeText({ text: pageNotes.length.toString(), tabId });
      chrome.action.setBadgeBackgroundColor({ color: '#667eea', tabId });
    } else {
      chrome.action.setBadgeText({ text: '', tabId });
    }
  } catch (error) {
    // Tab might not exist anymore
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
