# 📝 Sticky Notes por Web

Una extensión de Chrome que te permite pegar notas adhesivas virtuales en cualquier página web. Las notas persisten y aparecerán automáticamente cuando vuelvas a visitar esa página, ¡incluso meses después!

## ✨ Características

- **Notas persistentes**: Las notas se guardan localmente y aparecen cada vez que visitas la misma URL
- **Arrastrables**: Mueve las notas a cualquier posición en la página
- **5 colores**: Amarillo, rosa, azul, verde y morado
- **Interfaz moderna**: Diseño limpio y fácil de usar
- **Badge contador**: Muestra cuántas notas hay en la página actual
- **Sin cuenta requerida**: Todo se guarda localmente en tu navegador

## 🚀 Instalación

### Paso 1: Preparar los íconos

Antes de instalar, necesitas convertir los íconos SVG a PNG. Puedes hacerlo de varias formas:

**Opción A - Usar un convertidor online:**
1. Ve a [svgtopng.com](https://svgtopng.com/) o similar
2. Convierte cada archivo SVG en la carpeta `icons/`
3. Guarda los PNG con los nombres `icon16.png`, `icon48.png`, `icon128.png`

**Opción B - Usar ImageMagick (si lo tienes instalado):**
```bash
cd icons
convert icon16.svg icon16.png
convert icon48.svg icon48.png
convert icon128.svg icon128.png
```

### Paso 2: Instalar la extensión

1. Abre Chrome y ve a `chrome://extensions/`
2. Activa el **Modo de desarrollador** (esquina superior derecha)
3. Haz clic en **Cargar extensión sin empaquetar**
4. Selecciona la carpeta `Sticky Notes`
5. ¡Listo! La extensión aparecerá en tu barra de herramientas

## 📖 Uso

### Crear una nota
1. Haz clic en el ícono de Sticky Notes en la barra de herramientas
2. Presiona el botón **+ Nueva Nota**
3. La nota aparecerá en la página - ¡escribe lo que quieras!

### Gestionar notas
- **Mover**: Arrastra desde la parte superior de la nota
- **Cambiar color**: Haz clic en los círculos de colores
- **Eliminar**: Haz clic en la X o desde el popup
- **Ver todas**: Abre el popup para ver un resumen de las notas en esa página

## 🔧 Estructura del proyecto

```
Sticky Notes/
├── manifest.json          # Configuración de la extensión
├── popup.html             # Interfaz del popup
├── popup.css              # Estilos del popup
├── popup.js               # Lógica del popup
├── content.js             # Script que se inyecta en las páginas
├── content-styles.css     # Estilos de las notas en la página
├── background.js          # Service worker
├── icons/                 # Íconos de la extensión
│   ├── icon16.svg
│   ├── icon48.svg
│   └── icon128.svg
└── README.md
```

## 💾 Almacenamiento

Las notas se guardan usando `chrome.storage.local`, lo que significa:
- Persisten entre sesiones del navegador
- No requieren conexión a internet
- Se mantienen incluso si cierras Chrome
- Se eliminan solo si desinstalar la extensión o borras los datos

## 🛡️ Permisos

- **storage**: Para guardar las notas localmente
- **activeTab**: Para acceder a la URL de la pestaña actual
- **host_permissions (<all_urls>)**: Para poder mostrar notas en cualquier página

## 📝 Notas técnicas

- Las URLs se normalizan (sin parámetros de query) para asociar notas
- Las notas se guardan con su posición X, Y en la página
- El contenido soporta texto plano (no HTML)

---

Hecho con ❤️ para organizar tus pensamientos mientras navegas.
