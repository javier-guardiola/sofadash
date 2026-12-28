<div align="center">
  <img src="src-tauri/icons/128x128@2x.png" alt="Logo de SofaDash" width="110" />
  <h1>SofaDash</h1>
  <p><strong>Convierte tu PC con Windows 10/11 conectado a la TV en una consola de verdad — controlado 100% con mando o desde tu móvil.</strong></p>
  <p>
    Launcher gratuito y open-source (GPLv3) con menú rápido flotante, teclado virtual automático y mando remoto local por QR.<br />
    Soporte nativo para <strong>PS5 DualSense</strong>, <strong>PS4 DualShock 4</strong>, <strong>Switch Pro &amp; Joy-Con</strong> y <strong>Xbox</strong> — conecta tu mando y úsalo al instante.
  </p>

  <p>
    <a href="https://github.com/javier-guardiola/sofadash/releases/latest"><img src="https://img.shields.io/github/v/release/javier-guardiola/sofadash?style=for-the-badge&color=38bdf8&label=Descargar" alt="Última versión" /></a>
    <a href="https://github.com/javier-guardiola/sofadash/releases"><img src="https://img.shields.io/github/downloads/javier-guardiola/sofadash/total?style=for-the-badge&color=10b981&label=Descargas" alt="Descargas" /></a>
    <a href="https://github.com/javier-guardiola/sofadash/stargazers"><img src="https://img.shields.io/github/stars/javier-guardiola/sofadash?style=for-the-badge&color=f59e0b" alt="GitHub Stars" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/Licencia-GPLv3-a855f7?style=for-the-badge" alt="Licencia GPLv3" /></a>
    <img src="https://img.shields.io/badge/Windows-10%20%2F%2011-0ea5e9?style=for-the-badge&logo=windows" alt="Windows 10/11" />
  </p>

  <p>
    <a href="https://github.com/javier-guardiola/sofadash/releases/latest"><strong>⬇ Descargar instalador</strong></a> ·
    <a href="#por-qué-sofadash">¿Por qué SofaDash?</a> ·
    <a href="#qué-incluye">Características</a> ·
    <a href="#capturas">Capturas</a> ·
    <a href="#controles">Controles</a> ·
    <a href="README.md">🇬🇧 English</a>
  </p>

  <br />
  <img src="docs/screenshots/sofadash-demo.gif" alt="Demo animada de SofaDash" width="100%" />
</div>

---

## ¿Por qué SofaDash?

Conectar un PC con Windows a la tele del salón te da lo mejor de los dos mundos para jugar y ver streaming, hasta que toca levantarse a por el ratón, pelearse con pestañas diminutas o abrir la configuración de Windows solo para cambiar la salida de audio o los hercios.

**SofaDash** añade una pantalla de inicio ligera estilo consola sobre Windows. Detecta automáticamente tus juegos, emuladores y bibliotecas (Steam, Playnite, Epic Games, Hydra…) y *tú* decides qué añadir, junto a accesos rápidos de streaming según tu región o cualquier atajo web que quieras, todo abierto limpiamente a pantalla completa.

Cuando lo necesites, el **menú rápido flotante** se abre sobre cualquier juego o app para volver al inicio, cerrar o cambiar de aplicación y ajustar audio, HDR o Hz con cualquier mando. ¿Un juego no es compatible con tu mando? Gracias al driver integrado, puedes cambiar el tipo de emulación (Xbox 360 o DualShock 4) directamente desde el menú rápido para ajustarlo al juego que quieras.

Cuando usas mando y necesitas escribir, el **teclado virtual para mando** aparece automáticamente en cuanto detecta que haces clic en un cuadro de texto. ¿Prefieres no usar mando o no tienes uno a mano? Escanea el QR por Wi-Fi local desde uno o varios móviles (sin instalar ninguna app) para tener mando completo, trackpad, el teclado real de tu teléfono y atajos directos a tus apps — una opción especialmente recomendada para navegar y ver streaming desde el sofá.

---

## Qué incluye

- **Detección automática de juegos, launchers y emuladores:** Steam, Epic, GOG, EA, Ubisoft, Battle.net, Playnite, Hydra, RetroArch, PCSX2, Dolphin, RPCS3, Ryujinx, Cemu, PPSSPP, Kodi, Stremio, VLC, Discord y Spotify.
- **Paquetes de streaming por región:** 8 packs regionales (`ES`, `MX`, `LATAM`, `US`, `UK`, `FR`, `DE`, `BR`) + `GLOBAL`, abiertos a pantalla completa sin pestañas ni barras.
- **Soporte nativo de mandos listo para usar:** lectura directa Win32 HID para PS5 DualSense, PS4 DualShock 4, Nintendo Switch Pro y Joy-Con (individual o pareja L+R) y Xbox, con iconos dinámicos e indicador de batería.
- **Emulación Xbox 360 / DualShock 4 en un toque:** ¿un juego solo reconoce mando de Xbox? Activa la emulación virtual desde el menú rápido (usando el driver open-source ViGEmBus integrado).
- **Menú rápido flotante (`PS` / `Xbox` / `HOME`):** Gaming HUD en tiempo real, cambio rápido de salida/entrada de audio, volumen, HDR, Hz, resolución, escalado, gestión/cierre de apps y temporizador de apagado.
- **Giroscopio y teclado virtual automático:** puntero en el aire con pausa rápida (`R3`), volumen con `L2`/`R2` en streaming y teclado flotante en 6 distribuciones reales (`ES`, `EN`, `FR`, `DE`, `PT/BR`, `IT`).
- **Mando móvil por Wi-Fi local (QR / PIN, sin instalar apps):** uno o varios móviles a la vez con mando, trackpad (incluso en avisos UAC de Windows), teclado del propio teléfono, atajos y desconexión/desactivación en 1 toque.
- **Smart Resume y Modo Solo TV:** reanuda apps ya abiertas sin duplicar ventanas, permite pasar la imagen solo a la TV y restaura tus monitores al salir.

---

## Capturas

![Inicio de SofaDash](docs/screenshots/home.jpg)

| Menú rápido flotante | Emulación y ratón |
| :---: | :---: |
| <img src="docs/screenshots/quick-menu.png" alt="Menú rápido flotante" width="380" /> | <img src="docs/screenshots/controller-mouse.png" alt="Mando y ratón" width="380" /> |

| Teclado virtual automático | Primer inicio — Mando + QR en vivo |
| :---: | :---: |
| ![Teclado virtual](docs/screenshots/virtual-keyboard.jpg) | ![Onboarding paso 1](docs/screenshots/onboarding.jpg) |

<p align="center">
  <strong>Mando remoto móvil por Wi-Fi local</strong><br />
  <img src="docs/screenshots/mobile-remote.jpg" alt="Mando móvil de SofaDash" width="100%" />
</p>

---

## Instalación rápida

1. Descarga **`SofaDash_<versión>_x64-setup.exe`** desde [**GitHub Releases**](https://github.com/javier-guardiola/sofadash/releases/latest) *(incluye `SHA256SUMS.txt` para verificar integridad)*.
2. Ejecuta el instalador (los drivers open-source opcionales **ViGEmBus** y **FakerInput** vienen integrados y verificados por SHA-256).
3. Abre **SofaDash** y sigue el asistente de 7 pasos con tu mando o tu móvil.
4. *(Opcional)* Desactiva la captura del botón Guide de Xbox Game Bar en **Ajustes → Mando**.

> [!NOTE]
> **Aviso de SmartScreen:** al ser una release open-source sin firma comercial aún, Windows puede mostrar *"Windows protegió su PC"*. Pulsa **Más información → Ejecutar de todas formas**. Todo se compila públicamente en GitHub Actions desde el código GPLv3.

---

## Controles

| Acción | PlayStation (PS5 / PS4) | Xbox | Nintendo Switch | Teclado |
| --- | :---: | :---: | :---: | :---: |
| Navegar | Cruceta / Stick izq. | Cruceta / Stick izq. | Cruceta / Stick izq. | Flechas |
| Abrir / Confirmar | `✕` | `A` | `A` | `Enter` |
| Atrás / Cerrar app | `○` | `B` | `B` | `Esc` / `Retroceso` |
| Cambiar pestaña | `L1` / `R1` | `LB` / `RB` | `L` / `R` | `Q` / `E` |
| Editar / Cerrar (Overlay) | `□` | `X` | `X` | `X` |
| Subir / Forzar cierre | `△` | `Y` | `Y` | `Y` |
| **Menú rápido (Home global)** | **Botón PS** | **Botón Xbox** | **Botón HOME** | `F1` / `Home` |
| **Teclado virtual (Streaming)** | `Create` / `Share` | `View` | `−` | — |
| **Puntero giroscopio (Streaming)** | `R3` | `R3` | `R3` | — |
| **Volumen / Silencio (Streaming)** | `L2` / `R2` / `L3` | `LT` / `RT` / `L3` | `ZL` / `ZR` / `L3` | — |

---

## Licencia, drivers y aviso legal

- **Licencia:** **[GNU GPLv3 (`GPL-3.0-only`)](LICENSE)** — creado por [Javier Guardiola (@javier-guardiola)](https://github.com/javier-guardiola).
- **Drivers open-source incluidos:** [ViGEmBus](https://github.com/nefarius/ViGEmBus) (BSD-3-Clause) y [FakerInput](https://github.com/Ryochan7/FakerInput) (MIT), sin modificar y verificados por SHA-256.
- **Marcas registradas:** SofaDash es un proyecto independiente y no está afiliado, patrocinado ni respaldado por Netflix, Amazon, Disney, Google/YouTube, Twitch, Valve/Steam, Sony/PlayStation, Microsoft/Xbox ni ningún otro fabricante mencionado.

Si SofaDash te resulta útil, ¡déjale una **⭐ Star** en GitHub o abre un Issue/PR con tus ideas!
