(()=>{
const dict={
 "Star Chime downloaden…": ["Downloading Star Chime…", "Descargando Star Chime…", "Star Chime wird heruntergeladen…"],
 "Star Chime downloaden is mislukt. Controleer je verbinding en probeer het opnieuw.": ["Star Chime could not be downloaded. Check your connection and try again.", "No se pudo descargar Star Chime. Comprueba tu conexión e inténtalo de nuevo.", "Star Chime konnte nicht heruntergeladen werden. Prüfe deine Verbindung und versuche es erneut."],
 "Log in om PocketFold te beheren.": ["Sign in to manage PocketFold.", "Inicia sesión para administrar PocketFold.", "Melde dich an, um PocketFold zu verwalten."],
 "Bezoekers": ["Visitors", "Visitantes", "Besucher"],
 "bezoekers": ["visitors", "visitantes", "Besucher"],
 "geopend": ["opened", "abierto", "geöffnet"],
 "Vernieuwen": ["Refresh", "Actualizar", "Aktualisieren"],
 "Vandaag": ["Today", "Hoy", "Heute"],
 "Gisteren": ["Yesterday", "Ayer", "Gestern"],
 "Laatste 7 dagen": ["Last 7 days", "Últimos 7 días", "Letzte 7 Tage"],
 "Laatste 30 dagen": ["Last 30 days", "Últimos 30 días", "Letzte 30 Tage"],
 "Totaal": ["Total", "Total", "Gesamt"],
 "Bezoekers per dag": ["Visitors per day", "Visitantes por día", "Besucher pro Tag"],
 "Cijfers per dag": ["Figures per day", "Datos por día", "Zahlen pro Tag"],
 "Dag": ["Day", "Día", "Tag"],
 "Geopend": ["Opened", "Abierto", "Geöffnet"],
 "Geopend per console, laatste 30 dagen": ["Opened per console, last 30 days", "Abierto por consola, últimos 30 días", "Geöffnet pro Konsole, letzte 30 Tage"],
 "GBA is de startpagina en staat daarom meestal bovenaan.": ["GBA is the start page, so it is usually at the top.", "GBA es la página de inicio, por eso suele estar arriba.", "GBA ist die Startseite und steht daher meist oben."],
 "Geteld sinds": ["Counted since", "Contado desde", "Gezählt seit"],
 "Elk apparaat telt één keer per dag. Wie hier is ingelogd, telt niet mee. Tellen gaat zonder cookies. IP-adressen staan alleen versleuteld op de server, tot de volgende dag dat er bezoek is.": ["Each device counts once a day. Anyone signed in here is not counted. Counting uses no cookies. IP addresses are only on the server in encrypted form, until the next day with visitors.", "Cada dispositivo cuenta una vez al día. Quien ha iniciado sesión aquí no cuenta. El recuento no usa cookies. Las direcciones IP solo están cifradas en el servidor, hasta el siguiente día con visitas.", "Jedes Gerät zählt einmal pro Tag. Wer hier angemeldet ist, zählt nicht mit. Gezählt wird ohne Cookies. IP-Adressen liegen nur verschlüsselt auf dem Server, bis zum nächsten Tag mit Besuch."],
 "Taal": [
  "Language",
  "Idioma",
  "Sprache"
 ],
 "Jouw GBA-games. Klap open en speel.": [
  "Your GBA library. Unfold and play.",
  "Tus juegos de GBA. Despliega y juega.",
  "Deine GBA-Spiele. Aufklappen und losspielen."
 ],
 "Games": [
  "Games",
  "Juegos",
  "Spiele"
 ],
 "Skins": [
  "Skins",
  "Diseños",
  "Skins"
 ],
 "Opties": [
  "Options",
  "Opciones",
  "Optionen"
 ],
 "Beheer": [
  "Admin",
  "Administración",
  "Verwaltung"
 ],
 "App installeren": [
  "Install app",
  "Instalar aplicación",
  "App installieren"
 ],
 "Uitloggen": [
  "Sign out",
  "Cerrar sesión",
  "Abmelden"
 ],
 "Open in Chrome het menu ⋮ → Add to Home screen → Install. Open daarna PocketFold via het nieuwe app-icoon.": [
  "In Chrome, tap ⋮ → Add to Home screen → Install. Then open PocketFold from the new app icon.",
  "En Chrome, toca ⋮ → Añadir a pantalla de inicio → Instalar. Abre PocketFold desde el nuevo icono.",
  "Tippe in Chrome auf ⋮ → Zum Startbildschirm hinzufügen → Installieren. Öffne PocketFold über das neue App-Symbol."
 ],
 "⛶ Volledig scherm": [
  "⛶ Full screen",
  "⛶ Pantalla completa",
  "⛶ Vollbild"
 ],
 "Volledig scherm": [
  "Full screen",
  "Pantalla completa",
  "Vollbild"
 ],
 "Richtingen": [
  "D-pad",
  "Cruceta",
  "Steuerkreuz"
 ],
 "Menu": [
  "Menu",
  "Menú",
  "Menü"
 ],
 "Verder spelen": [
  "Resume",
  "Continuar",
  "Weiterspielen"
 ],
 "Bewaren": [
  "Save state",
  "Guardar partida",
  "Spielstand speichern"
 ],
 "Laden": [
  "Load state",
  "Cargar partida",
  "Spielstand laden"
 ],
 "« Spoel": [
  "« Rewind",
  "« Rebobinar",
  "« Zurück"
 ],
 "Terugspoelen, ingedrukt houden": [
  "Hold to rewind",
  "Mantén pulsado para rebobinar",
  "Zum Zurückspulen gedrückt halten"
 ],
 "Snel »": [
  "Fast »",
  "Avanzar »",
  "Schnell »"
 ],
 "Sneller": [
  "Faster",
  "Más rápido",
  "Schneller"
 ],
 "Stil": [
  "Mute",
  "Silenciar",
  "Stumm"
 ],
 "Volgende skin": [
  "Next skin",
  "Siguiente diseño",
  "Nächster Skin"
 ],
 "Draaien": [
  "Rotate",
  "Girar",
  "Drehen"
 ],
 "Spelstand verlaten": [
  "Exit play mode",
  "Salir del modo de juego",
  "Spielmodus verlassen"
 ],
 "Snel vooruit": [
  "Fast forward",
  "Avance rápido",
  "Vorspulen"
 ],
 "Spelen": [
  "Play",
  "Jugar",
  "Spielen"
 ],
 "Speel fullscreen": [
  "Play full screen",
  "Jugar a pantalla completa",
  "Im Vollbild spielen"
 ],
 "Opnieuw beginnen": [
  "Restart",
  "Reiniciar",
  "Neu starten"
 ],
 "Mijn games": [
  "My Library",
  "Mi biblioteca",
  "Meine Bibliothek"
 ],
 "ROM openen": [
  "Open ROM",
  "Abrir ROM",
  "ROM öffnen"
 ],
 "Nu spelen": [
  "Play now",
  "Jugar ahora",
  "Jetzt spielen"
 ],
 ".gba of .zip · blijft op dit apparaat": [
  ".gba or .zip · stays on this device",
  ".gba o .zip · se guarda en este dispositivo",
  ".gba oder .zip · bleibt auf diesem Gerät"
 ],
 "Zoek een game": [
  "Find a game",
  "Buscar un juego",
  "Spiel suchen"
 ],
 "Apparaat controleren": [
  "Check device",
  "Comprobar dispositivo",
  "Gerät prüfen"
 ],
 "Controle starten": [
  "Run checks",
  "Iniciar prueba",
  "Prüfung starten"
 ],
 "Scherm en vouwlijn": [
  "Display and hinge",
  "Pantalla y pliegue",
  "Bildschirm und Falz"
 ],
 "Beeld": [
  "Display filter",
  "Filtro de imagen",
  "Bildfilter"
 ],
 "Scherp": [
  "Sharp",
  "Nítido",
  "Scharf"
 ],
 "Lcd-raster": [
  "LCD grid",
  "Cuadrícula LCD",
  "LCD-Raster"
 ],
 "Oude tv": [
  "Retro TV",
  "TV antigua",
  "Röhrenfernseher"
 ],
 "Glad": [
  "Smooth",
  "Suave",
  "Weich"
 ],
 "Beeldvulling": [
  "Scaling",
  "Ajuste de imagen",
  "Skalierung"
 ],
 "Vullen": [
  "Fill",
  "Rellenar",
  "Ausfüllen"
 ],
 "Origineel 3:2": [
  "Original 3:2",
  "Original 3:2",
  "Original 3:2"
 ],
 "Fold-stand vastzetten": [
  "Lock Fold layout",
  "Fijar modo Fold",
  "Fold-Layout fixieren"
 ],
 "Splitsing": [
  "Split screen",
  "Pantalla dividida",
  "Bildschirm teilen"
 ],
 "Automatisch": [
  "Auto",
  "Automático",
  "Automatisch"
 ],
 "Altijd": [
  "Always",
  "Siempre",
  "Immer"
 ],
 "Uit": [
  "Off",
  "Desactivado",
  "Aus"
 ],
 "Vouwpositie": [
  "Hinge position",
  "Posición del pliegue",
  "Position der Falz"
 ],
 "Helderheid": [
  "Brightness",
  "Brillo",
  "Helligkeit"
 ],
 "Contrast": [
  "Contrast",
  "Contraste",
  "Kontrast"
 ],
 "Geluid en bediening": [
  "Sound and controls",
  "Sonido y controles",
  "Ton und Steuerung"
 ],
 "Volume": [
  "Volume",
  "Volumen",
  "Lautstärke"
 ],
 "Knoppen zichtbaar": [
  "Button opacity",
  "Opacidad de botones",
  "Deckkraft der Tasten"
 ],
 "Fast-forward": [
  "Fast forward",
  "Avance rápido",
  "Vorspulen"
 ],
 "Doelsnelheid": [
  "Target speed",
  "Velocidad objetivo",
  "Zieltempo"
 ],
 "Automatisch vertragen bij haperingen": [
  "Slow down automatically if playback stutters",
  "Reducir la velocidad si hay tirones",
  "Bei Rucklern automatisch verlangsamen"
 ],
 "Stil bij snel vooruit": [
  "Mute during fast forward",
  "Silenciar al avanzar rápido",
  "Beim Vorspulen stummschalten"
 ],
 "De gekozen snelheid geldt direct. Automatisch vertragen kan het doel bij haperingen verlagen.": [
  "Speed changes take effect immediately. Auto slowdown can lower the target if playback stutters.",
  "La velocidad cambia de inmediato. El ajuste automático puede reducirla si hay tirones.",
  "Das gewählte Tempo gilt sofort. Bei Rucklern kann die Automatik es senken."
 ],
 "Extra opties": [
  "More options",
  "Más opciones",
  "Weitere Optionen"
 ],
 "Terugspoelen bij volgende start": [
  "Enable rewind on next launch",
  "Activar rebobinado al volver a iniciar",
  "Zurückspulen beim nächsten Start aktivieren"
 ],
 "Originele kleuren": [
  "Original colors",
  "Colores originales",
  "Originalfarben"
 ],
 "Trillen": [
  "Vibration",
  "Vibración",
  "Vibration"
 ],
 "Licht": [
  "Light",
  "Suave",
  "Leicht"
 ],
 "Middel": [
  "Medium",
  "Media",
  "Mittel"
 ],
 "Sterk": [
  "Strong",
  "Fuerte",
  "Stark"
 ],
 "Dit toestel of deze browser kan niet trillen.": [
  "Vibration is unavailable on this device or browser.",
  "Este dispositivo o navegador no admite vibración.",
  "Dieses Gerät oder dieser Browser unterstützt keine Vibration."
 ],
 "Knopgrootte": [
  "Button size",
  "Tamaño de botones",
  "Tastengröße"
 ],
 "Spelen en opslaan": [
  "Play and save",
  "Juego y guardado",
  "Spielen und speichern"
 ],
 "Spelen start fullscreen": [
  "Start games in full screen",
  "Iniciar a pantalla completa",
  "Spiele im Vollbild starten"
 ],
 "Automatisch opslaan": [
  "Auto-save",
  "Guardado automático",
  "Automatisch speichern"
 ],
 "Pauze bij appwissel": [
  "Pause when switching apps",
  "Pausar al cambiar de aplicación",
  "Bei App-Wechsel pausieren"
 ],
 "Fold-indeling herstellen": [
  "Reset Fold layout",
  "Restablecer diseño Fold",
  "Fold-Layout zurücksetzen"
 ],
 "Tik om een skin direct te gebruiken.": [
  "Tap a skin to apply it immediately.",
  "Toca un diseño para aplicarlo al instante.",
  "Tippe auf einen Skin, um ihn sofort zu verwenden."
 ],
 "Skin kiezen": [
  "Choose skin",
  "Elegir diseño",
  "Skin auswählen"
 ],
 "Back-up": [
  "Backup",
  "Copia de seguridad",
  "Sicherung"
 ],
 "Bewaart de stand van de gekozen game, zonder de game zelf.": [
  "Saves your progress without including the game itself.",
  "Guarda el progreso sin incluir el juego.",
  "Speichert den Spielstand ohne das Spiel selbst."
 ],
 "Back-up maken": [
  "Create backup",
  "Crear copia",
  "Sicherung erstellen"
 ],
 "Terugzetten": [
  "Restore",
  "Restaurar",
  "Wiederherstellen"
 ],
 "Admin": [
  "Admin",
  "Administración",
  "Verwaltung"
 ],
 "STEEK EEN CARTRIDGE IN": [
  "INSERT CARTRIDGE",
  "INSERTA UN CARTUCHO",
  "SPIELMODUL EINLEGEN"
 ],
 "PocketFold · Inloggen": [
  "PocketFold · Sign in",
  "PocketFold · Iniciar sesión",
  "PocketFold · Anmelden"
 ],
 "Toegang controleren…": [
  "Checking access…",
  "Comprobando acceso…",
  "Zugriff wird geprüft…"
 ],
 "Installatiecode": [
  "Setup code",
  "Código de instalación",
  "Einrichtungscode"
 ],
 "Wachtwoord": [
  "Password",
  "Contraseña",
  "Passwort"
 ],
 "Herhaal wachtwoord": [
  "Repeat password",
  "Repite la contraseña",
  "Passwort wiederholen"
 ],
 "Inloggen": [
  "Sign in",
  "Iniciar sesión",
  "Anmelden"
 ],
 "Verbinding mislukt.": [
  "Connection failed.",
  "Error de conexión.",
  "Verbindung fehlgeschlagen."
 ],
 "Kies een wachtwoord van minimaal 10 tekens.": [
  "Choose a password with at least 10 characters.",
  "Elige una contraseña de al menos 10 caracteres.",
  "Wähle ein Passwort mit mindestens 10 Zeichen."
 ],
 "Log in om te spelen en je instellingen te beheren.": [
  "Sign in to play and manage your settings.",
  "Inicia sesión para jugar y gestionar tus ajustes.",
  "Melde dich an, um zu spielen und deine Einstellungen zu verwalten."
 ],
 "Wachtwoord maken": [
  "Create password",
  "Crear contraseña",
  "Passwort erstellen"
 ],
 "Kan de server niet bereiken.": [
  "Cannot reach the server.",
  "No se puede conectar al servidor.",
  "Server nicht erreichbar."
 ],
 "De wachtwoorden verschillen.": [
  "Passwords do not match.",
  "Las contraseñas no coinciden.",
  "Die Passwörter stimmen nicht überein."
 ],
 "Sta cookies toe en open de site via HTTPS.": [
  "Allow cookies and open the site over HTTPS.",
  "Permite las cookies y abre el sitio mediante HTTPS.",
  "Erlaube Cookies und öffne die Seite über HTTPS."
 ],
 "Naar de site": [
  "Back to site",
  "Volver al sitio",
  "Zur Website"
 ],
 "Dit doe je één keer. De installatiecode staat in de privémap op de server.": [
  "One-time setup. Find the setup code in the private folder on the server.",
  "Solo se hace una vez. El código está en la carpeta privada del servidor.",
  "Einmalige Einrichtung. Der Code liegt im privaten Ordner auf dem Server."
 ],
 "Nieuw wachtwoord (minstens 10 tekens)": [
  "New password (at least 10 characters)",
  "Nueva contraseña (mínimo 10 caracteres)",
  "Neues Passwort (mindestens 10 Zeichen)"
 ],
 "Maken": [
  "Create",
  "Crear",
  "Erstellen"
 ],
 "Site": [
  "Site",
  "Sitio",
  "Website"
 ],
 "Naam": [
  "Name",
  "Nombre",
  "Name"
 ],
 "Ondertitel": [
  "Subtitle",
  "Subtítulo",
  "Untertitel"
 ],
 "Standaard voor nieuwe spelers": [
  "Defaults for new players",
  "Ajustes para nuevos jugadores",
  "Vorgaben für neue Spieler"
 ],
 "Skin": [
  "Skin",
  "Diseño",
  "Skin"
 ],
 "Opslaan": [
  "Save",
  "Guardar",
  "Speichern"
 ],
 "Eigen skin": [
  "Custom skin",
  "Diseño propio",
  "Eigener Skin"
 ],
 "Gebruik dezelfde indeling als nu: de game komt in het rode kader.": [
  "Keep the current layout. The game appears in the red frame.",
  "Mantén la distribución actual. El juego aparece en el marco rojo.",
  "Behalte das Layout bei. Das Spiel erscheint im roten Rahmen."
 ],
 "Huidige skin": [
  "Current skin",
  "Diseño actual",
  "Aktueller Skin"
 ],
 "Nieuwe skin kiezen": [
  "Choose new skin",
  "Elegir nuevo diseño",
  "Neuen Skin wählen"
 ],
 "Skin gebruiken": [
  "Apply skin",
  "Aplicar diseño",
  "Skin anwenden"
 ],
 "Eigen skin weghalen": [
  "Remove custom skin",
  "Quitar diseño propio",
  "Eigenen Skin entfernen"
 ],
 "Wachtwoord wijzigen": [
  "Change password",
  "Cambiar contraseña",
  "Passwort ändern"
 ],
 "Huidig wachtwoord": [
  "Current password",
  "Contraseña actual",
  "Aktuelles Passwort"
 ],
 "Nieuw wachtwoord": [
  "New password",
  "Nueva contraseña",
  "Neues Passwort"
 ],
 "Herhaal nieuw wachtwoord": [
  "Repeat new password",
  "Repite la nueva contraseña",
  "Neues Passwort wiederholen"
 ],
 "Wijzigen": [
  "Change",
  "Cambiar",
  "Ändern"
 ],
 "De PHP-adminserver is niet bereikbaar. Controleer de installatie.": [
  "Cannot reach the PHP admin server. Check your installation.",
  "No se puede acceder al servidor PHP. Comprueba la instalación.",
  "PHP-Verwaltungsserver nicht erreichbar. Prüfe die Installation."
 ],
 "De wachtwoorden zijn niet gelijk.": [
  "Passwords do not match.",
  "Las contraseñas no coinciden.",
  "Die Passwörter stimmen nicht überein."
 ],
 "Wachtwoord gemaakt. Je bent ingelogd.": [
  "Password created. You are signed in.",
  "Contraseña creada. Has iniciado sesión.",
  "Passwort erstellt. Du bist angemeldet."
 ],
 "Opgeslagen.": [
  "Saved.",
  "Guardado.",
  "Gespeichert."
 ],
 "Wachtwoord gewijzigd. Andere apparaten zijn uitgelogd.": [
  "Password changed. Other devices signed out.",
  "Contraseña cambiada. Se cerró la sesión en los demás dispositivos.",
  "Passwort geändert. Andere Geräte wurden abgemeldet."
 ],
 "Controleer of het rode kader op het speelvak ligt.": [
  "Check that the red frame covers the game area.",
  "Comprueba que el marco rojo coincida con el área de juego.",
  "Prüfe, ob der rote Rahmen auf dem Spielfeld liegt."
 ],
 "De nieuwe skin staat op de site en is nu de standaard.": [
  "The new skin is now the site default.",
  "El nuevo diseño ya es el predeterminado del sitio.",
  "Der neue Skin ist jetzt der Standard der Website."
 ],
 "De eigen skin is weggehaald.": [
  "Custom skin removed.",
  "Diseño propio eliminado.",
  "Eigener Skin entfernt."
 ],
 "Dit bestand is te groot.": [
  "File too large.",
  "Archivo demasiado grande.",
  "Datei zu groß."
 ],
 "Kan de aanvraag niet lezen.": [
  "Cannot read request.",
  "No se puede leer la solicitud.",
  "Anfrage nicht lesbar."
 ],
 "Verkeerd formaat.": [
  "Wrong format.",
  "Formato incorrecto.",
  "Falsches Format."
 ],
 "Ongeldig wachtwoord.": [
  "Invalid password.",
  "Contraseña no válida.",
  "Ungültiges Passwort."
 ],
 "Kies een wachtwoord van 10 tot 200 tekens.": [
  "Choose a password with 10 to 200 characters.",
  "Elige una contraseña de 10 a 200 caracteres.",
  "Wähle ein Passwort mit 10 bis 200 Zeichen."
 ],
 "Te veel pogingen. Wacht een kwartier.": [
  "Too many attempts. Wait 15 minutes.",
  "Demasiados intentos. Espera 15 minutos.",
  "Zu viele Versuche. Warte 15 Minuten."
 ],
 "De privémap van PocketFold ontbreekt of is niet schrijfbaar.": [
  "PocketFold private folder missing or not writable.",
  "Falta la carpeta privada de PocketFold o no se puede escribir en ella.",
  "Der private PocketFold-Ordner fehlt oder ist schreibgeschützt."
 ],
 "Ongeldige aanvraag.": [
  "Invalid request.",
  "Solicitud no válida.",
  "Ungültige Anfrage."
 ],
 "Deze aanvraag komt niet van deze site.": [
  "Request from another site.",
  "Solicitud de otro sitio.",
  "Anfrage von einer anderen Website."
 ],
 "Log eerst in.": [
  "Sign in first.",
  "Primero inicia sesión.",
  "Melde dich zuerst an."
 ],
 "Niet gevonden.": [
  "Not found.",
  "No encontrado.",
  "Nicht gefunden."
 ],
 "Er is al een wachtwoord.": [
  "Password already set.",
  "Ya hay una contraseña.",
  "Passwort bereits festgelegt."
 ],
 "De installatiecode klopt niet.": [
  "Incorrect setup code.",
  "Código de instalación incorrecto.",
  "Falscher Einrichtungscode."
 ],
 "Maak eerst een wachtwoord.": [
  "Create a password first.",
  "Primero crea una contraseña.",
  "Erstelle zuerst ein Passwort."
 ],
 "Het wachtwoord klopt niet.": [
  "Incorrect password.",
  "Contraseña incorrecta.",
  "Falsches Passwort."
 ],
 "Je huidige wachtwoord klopt niet.": [
  "Incorrect current password.",
  "La contraseña actual es incorrecta.",
  "Das aktuelle Passwort ist falsch."
 ],
 "Kies een geldige PNG-, JPG- of WebP-afbeelding.": [
  "Choose a valid PNG, JPG or WebP image.",
  "Elige una imagen PNG, JPG o WebP válida.",
  "Wähle ein gültiges PNG-, JPG- oder WebP-Bild."
 ],
 "Er ging iets mis op de server.": [
  "Server error.",
  "Error del servidor.",
  "Serverfehler."
 ],
 "Instellingen konden niet worden opgeslagen.": [
  "Could not save settings.",
  "No se pudieron guardar los ajustes.",
  "Einstellungen konnten nicht gespeichert werden."
 ],
 "Bestand niet gevonden.": [
  "File not found.",
  "Archivo no encontrado.",
  "Datei nicht gefunden."
 ],
 "Gebruiken": [
  "Apply",
  "Aplicar",
  "Anwenden"
 ],
 "Actief": [
  "Active",
  "Activo",
  "Aktiv"
 ],
 "Favoriet": [
  "Favorite",
  "Favorito",
  "Favorit"
 ],
 "Filter skins": [
  "Filter skins",
  "Filtrar diseños",
  "Skins filtern"
 ],
 "Alle skins": [
  "All skins",
  "Todos los diseños",
  "Alle Skins"
 ],
 "Favorieten": [
  "Favorites",
  "Favoritos",
  "Favoriten"
 ],
 "Groot scherm": [
  "Large screen",
  "Pantalla grande",
  "Großer Bildschirm"
 ],
 "Klassiek": [
  "Classic",
  "Clásico",
  "Klassisch"
 ],
 "Markeer een skin met de ster.": [
  "Star a skin to add it here.",
  "Marca un diseño con la estrella.",
  "Markiere einen Skin mit dem Stern."
 ],
 "Blauw": [
  "Blue",
  "Azul",
  "Blau"
 ],
 "Paars": [
  "Purple",
  "Morado",
  "Lila"
 ],
 "Rood": [
  "Red",
  "Rojo",
  "Rot"
 ],
 "Wit": [
  "White",
  "Blanco",
  "Weiß"
 ],
 "Zwart": [
  "Black",
  "Negro",
  "Schwarz"
 ],
 "Chibi rood": [
  "Red Chibi",
  "Chibi rojo",
  "Chibi rot"
 ],
 "Verwijderen": [
  "Delete",
  "Eliminar",
  "Löschen"
 ],
 "Zeker weten?": [
  "Are you sure?",
  "¿Seguro?",
  "Wirklich löschen?"
 ],
 "Skin alleen tijdelijk gewijzigd.": [
  "Skin changed for this session only.",
  "Diseño cambiado solo para esta sesión.",
  "Skin nur für diese Sitzung geändert."
 ],
 "Normale snelheid": [
  "Normal speed",
  "Velocidad normal",
  "Normales Tempo"
 ],
 "Opslaan mislukt.": [
  "Save failed.",
  "Error al guardar.",
  "Speichern fehlgeschlagen."
 ],
 "Opslaan mislukt. Controleer vrije ruimte.": [
  "Save failed. Check free space.",
  "Error al guardar. Comprueba el espacio disponible.",
  "Speichern fehlgeschlagen. Prüfe den freien Speicherplatz."
 ],
 "Fold-indeling hersteld.": [
  "Fold layout reset.",
  "Diseño Fold restablecido.",
  "Fold-Layout zurückgesetzt."
 ],
 "Bestand controleren…": [
  "Checking file…",
  "Comprobando archivo…",
  "Datei wird geprüft…"
 ],
 "Klaar om te spelen.": [
  "Ready to play.",
  "Todo listo para jugar.",
  "Spielbereit."
 ],
 "Onvoldoende opslag op dit apparaat.": [
  "Not enough space on this device.",
  "No hay espacio suficiente en el dispositivo.",
  "Nicht genug Speicherplatz auf diesem Gerät."
 ],
 "Probeer een lokaal .gba-bestand.": [
  "Try a local .gba file.",
  "Prueba con un archivo .gba local.",
  "Versuche es mit einer lokalen .gba-Datei."
 ],
 "Game laden…": [
  "Loading game…",
  "Cargando juego…",
  "Spiel wird geladen…"
 ],
 "Je gaat verder waar je was.": [
  "Resuming where you left off.",
  "Continúas donde lo dejaste.",
  "Du spielst dort weiter, wo du aufgehört hast."
 ],
 "Veel plezier!": [
  "Have fun!",
  "¡Diviértete!",
  "Viel Spaß!"
 ],
 "Chrome houdt de balk zichtbaar. Kies Meer → App installeren.": [
  "Chrome still shows the bar. Choose More → Install app.",
  "Chrome sigue mostrando la barra. Elige Más → Instalar aplicación.",
  "Chrome zeigt die Leiste weiterhin an. Wähle Mehr → App installieren."
 ],
 "Gebruik de draaiknop van je telefoon.": [
  "Use your phone’s rotation control.",
  "Usa el control de giro del teléfono.",
  "Nutze die Drehfunktion deines Smartphones."
 ],
 "Stand bewaard.": [
  "State saved.",
  "Partida guardada.",
  "Spielstand gespeichert."
 ],
 "Nog geen stand bewaard.": [
  "No saved state yet.",
  "Aún no hay una partida guardada.",
  "Noch kein Spielstand gespeichert."
 ],
 "Stand geladen.": [
  "State loaded.",
  "Partida cargada.",
  "Spielstand geladen."
 ],
 "Deze game opnieuw starten?": [
  "Restart this game?",
  "¿Reiniciar este juego?",
  "Dieses Spiel neu starten?"
 ],
 "Opnieuw gestart.": [
  "Restarted.",
  "Reiniciado.",
  "Neu gestartet."
 ],
 "Back-up teruggezet. Start de game opnieuw.": [
  "Backup restored. Restart the game.",
  "Copia restaurada. Reinicia el juego.",
  "Sicherung wiederhergestellt. Starte das Spiel neu."
 ],
 "De back-up is beschadigd.": [
  "Corrupt backup.",
  "Copia dañada.",
  "Sicherung beschädigt."
 ],
 "Deze game staat niet in de lijst.": [
  "Game not in library.",
  "El juego no está en la lista.",
  "Spiel nicht in der Liste."
 ],
 "Dit is geen geldig back-upbestand.": [
  "Invalid backup file.",
  "Archivo de copia no válido.",
  "Ungültige Sicherungsdatei."
 ],
 "Dit is geen back-up van deze app.": [
  "Backup from another app.",
  "La copia no es de esta aplicación.",
  "Sicherung aus einer anderen App."
 ],
 "Voeg eerst de game toe waar deze back-up bij hoort.": [
  "Add the game for this backup first.",
  "Primero añade el juego de esta copia.",
  "Füge zuerst das zugehörige Spiel hinzu."
 ],
 "Kies een lokaal bestand tot 40 MB.": [
  "Choose a local file up to 40 MB.",
  "Elige un archivo local de hasta 40 MB.",
  "Wähle eine lokale Datei bis 40 MB."
 ],
 "Geen GBA-ROM. Pak .7z of .rar eerst uit. DS-games werken hier niet.": [
  "Not a GBA ROM. Extract .7z or .rar first. DS games are unsupported.",
  "No es una ROM de GBA. Extrae primero el .7z o .rar. Los juegos de DS no son compatibles.",
  "Keine GBA-ROM. Entpacke zuerst .7z oder .rar. DS-Spiele werden nicht unterstützt."
 ],
 "Ongeldig of te groot ZIP-archief.": [
  "Invalid or oversized ZIP.",
  "ZIP no válido o demasiado grande.",
  "Ungültige oder zu große ZIP-Datei."
 ],
 "Beschadigde ZIP.": [
  "Corrupt ZIP.",
  "ZIP dañado.",
  "ZIP beschädigt."
 ],
 "Meerdere games in de ZIP. Pak hem uit en kies één .gba.": [
  "Multiple games in ZIP. Extract and select one .gba file.",
  "Hay varios juegos. Extrae el ZIP y elige un archivo .gba.",
  "Mehrere Spiele im ZIP. Entpacke es und wähle eine .gba-Datei."
 ],
 "Geen .gba in de ZIP.": [
  "No .gba file in ZIP.",
  "No hay ningún .gba en el ZIP.",
  "Keine .gba-Datei im ZIP."
 ],
 "Pak de ZIP eerst uit en open het .gba-bestand.": [
  "Extract the ZIP and open the .gba file.",
  "Extrae el ZIP y abre el archivo .gba.",
  "Entpacke das ZIP und öffne die .gba-Datei."
 ],
 "Onvolledige ZIP.": [
  "Incomplete ZIP.",
  "ZIP incompleto.",
  "ZIP unvollständig."
 ],
 "Pak de ZIP uit op je telefoon en kies de .gba.": [
  "Extract the ZIP on your phone and select the .gba file.",
  "Extrae el ZIP en el teléfono y elige el .gba.",
  "Entpacke das ZIP auf dem Smartphone und wähle die .gba-Datei."
 ],
 "ZIP te groot.": [
  "ZIP too large.",
  "ZIP demasiado grande.",
  "ZIP zu groß."
 ],
 "Onvolledige game.": [
  "Incomplete game.",
  "Juego incompleto.",
  "Spiel unvollständig."
 ],
 "Beschadigde game in ZIP.": [
  "Corrupt game in ZIP.",
  "Juego dañado en el ZIP.",
  "Spiel im ZIP beschädigt."
 ],
 "Open de app via https of localhost.": [
  "Open the app over HTTPS or localhost.",
  "Abre la aplicación mediante HTTPS o localhost.",
  "Öffne die App über HTTPS oder localhost."
 ],
 "Kies een bestand dat eindigt op .gba.": [
  "Choose a .gba file.",
  "Elige un archivo .gba.",
  "Wähle eine .gba-Datei."
 ],
 "Dit bestand heeft geen geldige grootte voor een GBA-ROM.": [
  "Invalid GBA ROM size.",
  "Tamaño de ROM de GBA no válido.",
  "Ungültige Größe für eine GBA-ROM."
 ],
 "Dit bestand is geen geldige GBA-ROM.": [
  "Invalid GBA ROM.",
  "ROM de GBA no válida.",
  "Ungültige GBA-ROM."
 ],
 "Er draait geen game.": [
  "No game running.",
  "No hay ningún juego en marcha.",
  "Kein Spiel aktiv."
 ],
 "Herlaad de pagina voor een andere game.": [
  "Reload the page to change games.",
  "Recarga la página para cambiar de juego.",
  "Lade die Seite für ein anderes Spiel neu."
 ],
 "Emulator niet bereikbaar. Controleer je sessie en start de apparaatcontrole.": [
  "Emulator unavailable. Check your session and run device checks.",
  "Emulador no disponible. Revisa tu sesión y comprueba el dispositivo.",
  "Emulator nicht verfügbar. Prüfe deine Sitzung und starte die Geräteprüfung."
 ],
 "De emulator kon niet laden.": [
  "Emulator failed to load.",
  "No se pudo cargar el emulador.",
  "Emulator konnte nicht geladen werden."
 ],
 "Beveiligde verbinding": [
  "Secure connection",
  "Conexión segura",
  "Sichere Verbindung"
 ],
 "Opslag": [
  "Storage",
  "Almacenamiento",
  "Speicher"
 ],
 "niet beschikbaar": [
  "unavailable",
  "no disponible",
  "nicht verfügbar"
 ],
 "aanraakpunten": [
  "touch points",
  "puntos táctiles",
  "Berührungspunkte"
 ],
 "Fold-stand": [
  "Fold mode",
  "Modo Fold",
  "Fold-Modus"
 ],
 "Browsermodus": [
  "Browser mode",
  "Modo navegador",
  "Browsermodus"
 ],
 "automatisch": [
  "automatic",
  "automático",
  "automatisch"
 ],
 "vast": [
  "fixed",
  "fijo",
  "fest"
 ],
 "Uitloggen mislukt. Controleer je verbinding.": [
  "Sign-out failed. Check your connection.",
  "No se pudo cerrar sesión. Comprueba tu conexión.",
  "Abmeldung fehlgeschlagen. Prüfe deine Verbindung."
 ],
 "Opstarten mislukt.": [
  "Startup failed.",
  "Error al iniciar.",
  "Start fehlgeschlagen."
 ],
 "Opnieuw laden": [
  "Reload",
  "Recargar",
  "Neu laden"
 ],
 "Lokale opslag geblokkeerd. Open in een normale Chrome-tab met sitegegevens toegestaan.": [
  "Storage blocked. Allow site data in a regular Chrome tab.",
  "Almacenamiento bloqueado. Permite los datos del sitio en una pestaña normal de Chrome.",
  "Speicher blockiert. Erlaube Websitedaten in einem normalen Chrome-Tab."
 ],
 "Failed to fetch": [
  "Connection failed.",
  "Error de conexión.",
  "Verbindung fehlgeschlagen."
 ],
 "Speel je eigen GBA-games in de browser, met splitscreen voor de Fold.": [
  "Play your GBA games in the browser with split screen for Fold.",
  "Juega a tus juegos de GBA en el navegador con pantalla dividida para Fold.",
  "Spiele deine GBA-Spiele im Browser mit geteiltem Bildschirm für Fold."
 ],
 "Draai je toestel voor scherm boven, knoppen onder.": [
  "Rotate your device for the game above and controls below.",
  "Gira el dispositivo para ver el juego arriba y los controles abajo.",
  "Drehe dein Gerät für das Spiel oben und die Steuerung unten."
 ],
 "5 sec": [
  "5 s",
  "5 s",
  "5 Sek."
 ],
 "15 sec": [
  "15 s",
  "15 s",
  "15 Sek."
 ],
 "30 sec": [
  "30 s",
  "30 s",
  "30 Sek."
 ],
 "60 sec": [
  "60 s",
  "60 s",
  "60 Sek."
 ],
 "1,5×": [
  "1.5×",
  "1,5×",
  "1,5×"
 ],
 "2,5×": [
  "2.5×",
  "2,5×",
  "2,5×"
 ],
 "3,5×": [
  "3.5×",
  "3,5×",
  "3,5×"
 ],
 "4,5×": [
  "4.5×",
  "4,5×",
  "4,5×"
 ],
 "Naam: ongeldige tekst.": [
  "Name: invalid text.",
  "Nombre: texto no válido.",
  "Name: ungültiger Text."
 ],
 "Naam: vul 1 tot 24 tekens in.": [
  "Name: enter 1 to 24 characters.",
  "Nombre: escribe de 1 a 24 caracteres.",
  "Name: 1 bis 24 Zeichen eingeben."
 ],
 "Ondertitel: ongeldige tekst.": [
  "Subtitle: invalid text.",
  "Subtítulo: texto no válido.",
  "Untertitel: ungültiger Text."
 ],
 "Ondertitel: vul 1 tot 80 tekens in.": [
  "Subtitle: enter 1 to 80 characters.",
  "Subtítulo: escribe de 1 a 80 caracteres.",
  "Untertitel: 1 bis 80 Zeichen eingeben."
 ],
 "PocketFold gebruikt de mGBA-core via EmulatorJS en RetroArch. Ik heb geen van de emulatorcores zelf ontwikkeld. De rechten liggen bij de oorspronkelijke makers.": [
  "PocketFold uses the mGBA core through EmulatorJS and RetroArch. I did not develop any of the emulator cores. The rights belong to their original creators.",
  "PocketFold usa el núcleo mGBA mediante EmulatorJS y RetroArch. No he desarrollado ninguno de los núcleos de emulación. Los derechos pertenecen a sus creadores originales.",
  "PocketFold nutzt den mGBA-Core über EmulatorJS und RetroArch. Ich habe keinen der Emulator-Cores selbst entwickelt. Die Rechte liegen bei den ursprünglichen Entwicklern."
 ],
 "Credits en licenties": [
  "Credits and licenses",
  "Créditos y licencias",
  "Mitwirkende und Lizenzen"
 ],
 "Emulatorcore": [
  "Emulator core",
  "Núcleo de emulación",
  "Emulator-Core"
 ],
 "Webinterface voor emulatie": [
  "Emulation web interface",
  "Interfaz web de emulación",
  "Weboberfläche für die Emulation"
 ],
 "Emulatie en beeldfilters": [
  "Emulation and video filters",
  "Emulación y filtros de vídeo",
  "Emulation und Bildfilter"
 ],
 "Lettertypen": [
  "Fonts",
  "Fuentes",
  "Schriftarten"
 ],
 "Extra onderdelen": [
  "Additional components",
  "Componentes adicionales",
  "Weitere Komponenten"
 ],
 "Starten duurt te lang. Herlaad en probeer opnieuw.": [
  "Startup timed out. Reload and try again.",
  "El inicio tarda demasiado. Recarga e inténtalo de nuevo.",
  "Start dauert zu lange. Lade neu und versuche es erneut."
 ],
 "Meer": [
  "More",
  "Más",
  "Mehr"
 ],
 "Acties": [
  "Actions",
  "Acciones",
  "Aktionen"
 ],
 "Open een .gba- of .zip-bestand om te beginnen.": [
  "Open a .gba or .zip file to get started.",
  "Abre un archivo .gba o .zip para empezar.",
  "Öffne zum Start eine .gba- oder .zip-Datei."
 ],
 "Geen games gevonden.": [
  "No games found.",
  "No se encontraron juegos.",
  "Keine Spiele gefunden."
 ],
 "ROM’s lokaal": [
  "Local ROMs",
  "ROM locales",
  "Lokale ROMs"
 ],
 "Op dit apparaat": [
  "On this device",
  "En este dispositivo",
  "Auf diesem Gerät"
 ],
 "Geselecteerd": [
  "Selected",
  "Seleccionado",
  "Ausgewählt"
 ],
 "Hervatten": [
  "Resume",
  "Continuar",
  "Fortsetzen"
 ],
 "Sluiten": [
  "Close",
  "Cerrar",
  "Schließen"
 ],
 "Sorteren": [
  "Sort",
  "Ordenar",
  "Sortieren"
 ],
 "Recent gespeeld": [
  "Recently played",
  "Jugados recientemente",
  "Zuletzt gespielt"
 ],
 "Nieuwste eerst": [
  "Newest first",
  "Más recientes",
  "Neueste zuerst"
 ],
 "Selecteren voor back-up": [
  "Select for backup",
  "Seleccionar para copia",
  "Für Sicherung auswählen"
 ],
 "Eigen hoes kiezen": [
  "Choose cover",
  "Elegir portada",
  "Cover wählen"
 ],
 "Hoes opnieuw zoeken": [
  "Find cover again",
  "Volver a buscar portada",
  "Cover erneut suchen"
 ],
 "Kies een PNG, JPG of WebP tot 5 MB.": [
  "Choose a PNG, JPG or WebP up to 5 MB.",
  "Elige un PNG, JPG o WebP de hasta 5 MB.",
  "Wähle eine PNG-, JPG- oder WebP-Datei bis 5 MB."
 ],
 "Huidige hoes vervangen?": [
  "Replace the current cover?",
  "¿Reemplazar la portada actual?",
  "Aktuelles Cover ersetzen?"
 ],
 "Game en opgeslagen voortgang verwijderen?": [
  "Delete the game and its saves?",
  "¿Eliminar el juego y las partidas guardadas?",
  "Spiel und Spielstände löschen?"
 ],
 "Automatisch hoesjes ophalen": [
  "Fetch covers automatically",
  "Descargar portadas automáticamente",
  "Cover automatisch laden"
 ],
 "Alleen hoesjes worden online opgezocht. Je ROM’s en saves blijven hier.": [
  "Only cover art is looked up online. Your ROMs and saves stay here.",
  "Solo se buscan portadas en línea. Las ROM y partidas se quedan aquí.",
  "Nur Cover werden online gesucht. ROMs und Spielstände bleiben hier."
 ],
 "Beeldvulling, vouwpositie en helderheid": [
  "Screen scaling, hinge position and brightness",
  "Escala, pliegue y brillo",
  "Skalierung, Falzposition und Helligkeit"
 ],
 "Volume, trillingen en knopgrootte": [
  "Volume, vibration and button size",
  "Volumen, vibración y tamaño de botones",
  "Lautstärke, Vibration und Tastengröße"
 ],
 "Snelheid, automatisch vertragen en geluid": [
  "Speed, auto slowdown and sound",
  "Velocidad, ajuste automático y sonido",
  "Tempo, Automatik und Ton"
 ],
 "Fullscreen, automatisch opslaan en pauzeren": [
  "Full screen, auto-save and pause",
  "Pantalla completa, guardado y pausa",
  "Vollbild, Autospeichern und Pause"
 ],
 "Skin uploaden": [
  "Upload skin",
  "Subir diseño",
  "Skin hochladen"
 ],
 "Maximaal 4 MB": [
  "Up to 4 MB",
  "Máximo 4 MB",
  "Maximal 4 MB"
 ],
 "Gebruik 900 × 926 of 1800 × 1852 px.": [
  "Use 900 × 926 or 1800 × 1852 px.",
  "Usa 900 × 926 o 1800 × 1852 px.",
  "Verwende 900 × 926 oder 1800 × 1852 px."
 ],
 "Eén afbeelding met bovenaan het spel en onderaan de bediening. Plaats het midden van het scharnier op 459 px, of 918 px bij dubbele resolutie.": [
  "One image with the game above and controls below. Center the hinge at 459 px or 918 px at double resolution.",
  "Una imagen con el juego arriba y los controles abajo. Centra la bisagra a 459 px o a 918 px con resolución doble.",
  "Ein Bild mit Spiel oben und Steuerung unten. Die Scharniermitte liegt bei 459 px oder 918 px bei doppelter Auflösung."
 ],
 "Kies Breed voor een breed scherm of Klassiek voor een smaller scherm in het midden.": [
  "Choose Wide for a wide screen or Classic for a narrower screen in the center.",
  "Elige Ancho para una pantalla amplia o Clásico para una pantalla más estrecha y centrada.",
  "Wähle Breit für einen breiten Bildschirm oder Klassisch für einen schmaleren Bildschirm in der Mitte."
 ],
 "Afbeelding kiezen": [
  "Choose image",
  "Elegir imagen",
  "Bild auswählen"
 ],
 "Annuleren": [
  "Cancel",
  "Cancelar",
  "Abbrechen"
 ],
 "Speelvak": [
  "Game screen",
  "Pantalla de juego",
  "Spielfläche"
 ],
 "Breed · 855 × 356": [
  "Wide · 855 × 356",
  "Ancho · 855 × 356",
  "Breit · 855 × 356"
 ],
 "Klassiek · 441 × 331": [
  "Classic · 441 × 331",
  "Clásico · 441 × 331",
  "Klassisch · 441 × 331"
 ],
 "Het paarse kader toont het speelvak. De gele lijn hoort midden op het scharnier. Bij dubbele resolutie verdubbelen de maten.": [
  "The purple frame marks the game screen. The yellow line should cross the center of the hinge. Double all dimensions at double resolution.",
  "El marco morado indica la pantalla. La línea amarilla debe pasar por el centro de la bisagra. Duplica las medidas con resolución doble.",
  "Der violette Rahmen zeigt die Spielfläche. Die gelbe Linie sollte mittig auf dem Scharnier liegen. Bei doppelter Auflösung gelten doppelte Maße."
 ],
 "De hulplijnen staan alleen in het voorbeeld.": [
  "Guides only appear in the preview.",
  "Las guías solo aparecen en la vista previa.",
  "Die Hilfslinien erscheinen nur in der Vorschau."
 ],
 "De site bewaart één eigen skin voor alle gebruikers. Vervangen verandert die skin voor iedereen.": [
  "The site has one shared custom skin. Replacing it changes it for everyone.",
  "El sitio guarda un diseño personalizado compartido. Al sustituirlo se cambia para todos.",
  "Die Website speichert einen gemeinsamen eigenen Skin. Ersetzen ändert ihn für alle."
 ],
 "Als standaard voor nieuwe spelers instellen": [
  "Set as default for new players",
  "Usar por defecto para nuevos jugadores",
  "Als Standard für neue Spieler festlegen"
 ],
 "Uploaden en gebruiken": [
  "Upload and use",
  "Subir y usar",
  "Hochladen und verwenden"
 ],
 "Uploaden als standaard": [
  "Upload as default",
  "Subir como predeterminado",
  "Als Standard hochladen"
 ],
 "Dit bestand is leeg.": [
  "This file is empty.",
  "El archivo está vacío.",
  "Die Datei ist leer."
 ],
 "De skin is groter dan 4 MB.": [
  "The skin exceeds 4 MB.",
  "El diseño supera los 4 MB.",
  "Der Skin ist größer als 4 MB."
 ],
 "De afbeelding kan niet worden geopend.": [
  "Cannot open this image.",
  "No se puede abrir la imagen.",
  "Das Bild lässt sich nicht öffnen."
 ],
 "Afbeelding controleren…": [
  "Checking image…",
  "Comprobando imagen…",
  "Bild wird geprüft…"
 ],
 "Formaat goed. Controleer het kader en de vouwlijn.": [
  "Valid size. Check the frame and fold line.",
  "Tamaño válido. Comprueba el marco y el pliegue.",
  "Größe stimmt. Prüfe Rahmen und Faltlinie."
 ],
 "De huidige eigen skin op de server vervangen?": [
  "Replace the custom skin on the server?",
  "¿Sustituir el diseño personalizado del servidor?",
  "Den eigenen Skin auf dem Server ersetzen?"
 ],
 "Skin uploaden…": [
  "Uploading skin…",
  "Subiendo diseño…",
  "Skin wird hochgeladen…"
 ],
 "Upload mislukt. Probeer opnieuw.": [
  "Upload failed. Try again.",
  "Error de subida. Inténtalo de nuevo.",
  "Upload fehlgeschlagen. Versuche es erneut."
 ],
 "Kies een geldige schermindeling.": [
  "Choose a valid layout.",
  "Elige una disposición válida.",
  "Wähle ein gültiges Layout."
 ],
 "De tien originele skins van 951 × 1056 px staan al in de galerij. Als je zo’n bestand kiest, selecteert PocketFold de bijbehorende skin.": [
  "The ten original 951 × 1056 px skins are in the gallery. Choosing an original file selects its matching skin.",
  "Los diez diseños originales de 951 × 1056 px están en la galería. Elegir un archivo original selecciona el diseño correspondiente.",
  "Die zehn Originalskins mit 951 × 1056 px findest du in der Galerie. Eine Originaldatei wählt den passenden Skin aus."
 ],
 "Voor dit formaat zijn alleen de tien originele skins ondersteund.": [
  "Only the ten original skins work at this size.",
  "Con este tamaño solo funcionan los diez diseños originales.",
  "In dieser Größe funktionieren nur die zehn Originalskins."
 ],
 "Skin geselecteerd. Klik op Opslaan om de standaard te wijzigen.": [
  "Skin selected. Click Save to change the default.",
  "Diseño seleccionado. Pulsa Guardar para cambiar el predeterminado.",
  "Skin ausgewählt. Klicke auf Speichern, um den Standard zu ändern."
 ],
 "Scharnier uitlijnen": [
  "Align hinge",
  "Alinear bisagra",
  "Scharnier ausrichten"
 ],
 "Automatische vouwpositie": [
  "Automatic hinge position",
  "Posición automática de la bisagra",
  "Automatische Scharnierposition"
 ],
 "Leg de gele lijn op de vouw. Dit geldt voor alle skins.": [
  "Align the yellow line with the fold. This applies to every skin.",
  "Alinea la línea amarilla con el pliegue. Se aplica a todos los diseños.",
  "Richte die gelbe Linie an der Falte aus. Das gilt für alle Skins."
 ],
 "Omhoog": [
  "Up",
  "Arriba",
  "Nach oben"
 ],
 "Omlaag": [
  "Down",
  "Abajo",
  "Nach unten"
 ]
};
const langs=['nl','en','es','de'],key='foldgba-language',doc=document;
// 10.26: bij het eerste bezoek de taal van de browser. Kent PocketFold die niet, dan Engels. Een eigen keuze blijft staan.
try{if(!localStorage.getItem('foldgba-language'))localStorage.setItem('foldgba-language',(navigator.languages||[navigator.language]).map(l=>String(l).slice(0,2).toLowerCase()).find(l=>['nl','en','es','de'].includes(l))||'en')}catch{}
let lang='nl';
try{const saved=localStorage.getItem(key);if(langs.includes(saved))lang=saved}catch{}
doc.documentElement.lang=lang;
const choose=(nl,en,es,de)=>[nl,en,es,de][langs.indexOf(lang)];
function tr(s){
 if(!s||lang==='nl')return s;
 const exact=dict[s]?.[langs.indexOf(lang)-1];
 if(typeof exact==='string')return exact;
 if(s.includes('\n'))return s.split('\n').map(tr).join('\n');
 if(/^[✓✗] /.test(s))return s.slice(0,2)+s.slice(2).split(' · ').map(tr).join(' · ');
 if(s.startsWith('★ '))return '★ '+tr(s.slice(2));
 let m;
 if((m=s.match(/^(.+) verwijderen$/)))return choose(s,'Delete '+m[1],'Eliminar '+m[1],m[1]+' löschen');
 if((m=s.match(/^(.+) is verwijderd\.$/)))return choose(s,m[1]+' deleted.',m[1]+' eliminado.',m[1]+' gelöscht.');
 if((m=s.match(/^(.+) is geladen\.$/)))return choose(s,m[1]+' loaded.',m[1]+' cargado.',m[1]+' geladen.');
 if((m=s.match(/^(.+) actief$/)))return tr(m[1])+' · '+tr('Actief');
 if((m=s.match(/^(Fold-stand|Browsermodus)(.+)boven (\d+) \/ onder (\d+) px$/)))return tr(m[1])+m[2]+choose('boven','top','arriba','oben')+' '+m[3]+' / '+choose('onder','bottom','abajo','unten')+' '+m[4]+' px';
 if((m=s.match(/^(Doel|Fast-forward) ([\d.]+)× · (vast|automatisch)$/)))return (m[1]==='Doel'?tr('Doelsnelheid'):tr('Fast-forward'))+' '+Number(m[2]).toLocaleString(lang)+'× · '+tr(m[3]);
 if((m=s.match(/^Browser (\d+) Hz · (\d+) trage frames · doel ([\d.]+)×$/)))return m[1]+' Hz · '+m[2]+choose(' trage frames',' slow frames',' fotogramas lentos',' langsame Frames')+' · '+tr('Doelsnelheid')+' '+Number(m[3]).toLocaleString(lang)+'×';
 if(s.endsWith(' aanraakpunten'))return s.replace('aanraakpunten',tr('aanraakpunten'));
 for(const pre of ['Kan de server niet bereiken.','Opstarten mislukt.'])if(s.startsWith(pre+' '))return tr(pre)+' '+tr(s.slice(pre.length+1));
 const tail='Probeer een lokaal .gba-bestand.';
 if(s.endsWith(' '+tail))return tr(s.slice(0,-tail.length-1))+' '+tr(tail);
 return s;
}
window.foldText=tr;
const history=new WeakMap(),attrs=['aria-label','placeholder','alt','title','content'];
function update(node,k,value,write){
 if(!value?.trim())return;
 let state=history.get(node);
 if(!state){state=new Map();history.set(node,state)}
 const prev=state.get(k),base=prev?.out===value?prev.base:value;
 const out=base.replace(/^(\s*)([\s\S]*?)(\s*)$/,(_,a,t,b)=>a+tr(t)+b);
 state.set(k,{base,out});if(value!==out)write(out);
}
function visit(n){
 const el=n.nodeType===3?n.parentElement:n;
 if(!el?.closest||el.closest('script,style,noscript,.rom-select,#screen,[data-no-lang],input[type=password]'))return;
 if(n.nodeType===3){update(n,'text',n.data,v=>n.data=v);return}
 for(const a of attrs)if(n.hasAttribute(a))update(n,a,n.getAttribute(a),v=>n.setAttribute(a,v));
 for(const child of n.childNodes)visit(child);
}
function redraw(){
 doc.documentElement.lang=lang;
 visit(doc.documentElement);
 for(const select of doc.querySelectorAll('[data-locale]'))select.value=lang;
 doc.getElementById('screen')?.setAttribute('data-empty',tr('STEEK EEN CARTRIDGE IN'));
}
doc.addEventListener('change',e=>{
 if(!e.target.matches('[data-locale]')||!langs.includes(e.target.value))return;
 lang=e.target.value;try{localStorage.setItem(key,lang)}catch{}redraw();
});
doc.addEventListener('DOMContentLoaded',()=>{
 redraw();
 new MutationObserver(records=>{
  for(const rec of records){
   if(rec.type==='childList'){for(const n of rec.addedNodes)visit(n)}
   else if(rec.type==='attributes'){const a=rec.attributeName,n=rec.target;if(!n.closest('#screen'))update(n,a,n.getAttribute(a),v=>n.setAttribute(a,v))}
   else visit(rec.target);
  }
 }).observe(doc.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
});
})();
