# LazyVim für DSH

LazyVim im vorhandenen Core-Terminal von DeepSeek Harness, mit dem Agenten am
selben Editor.

Die Startleiste zeigt eine **LazyVim | Lazygit**-Kapsel. Das Paket enthält die
dsh-lazygit-Host-/Client-Integration (0.2.2) und die gepinnten
Lazygit-0.69.0-Binaries, also einen eigenen Lazygit-Provider ohne zweite
Plugin-Installation. LazyVim öffnet ein normales Core-Terminal im
Session-Workspace, startet Neovim mit dem isolierten Profil `dsh-lazyvim` und
benennt den Tab in LazyVim um; die Lazygit-Hälfte öffnet den eingebetteten
Provider. dsh-lazyvim ersetzt nicht das Core-Terminal. Die Karte zeigt die
V-Plakette und endet mit dem LazyVim-Einstellungs-Zahnrad; sie nutzt die
eingebettete G-Plakette und über die Einstellungen ist auch der **Lazygit
info**-Tab erreichbar. Das eigenständige dsh-lazygit-Plugin bleibt ein separates
Git-only-Produkt; wenn es neben dsh-lazyvim installiert ist, bleibt sein Bundle
deaktiviert.

## Enthalten

- Die aus dsh-lazygit 0.2.2 übernommene Lazygit-Integration: Provider,
  G-Plakette, Launcher und Info-Tab sowie gepinnte Lazygit-0.69.0-Binaries für
  Linux x64 und arm64. Das eigenständige dsh-lazygit-Plugin bleibt ein separates
  Git-only-Produkt.
- Neovim 0.13.0, gepinnt für Linux x64 und arm64, mit Prüfsummen für Archiv und
  Binary. Ein kompatibles System-`nvim` ist der Fallback.
- Der gepinnte LazyVim-Starter, der Kern und die Standard-Extra-Plugins. Profil
  und Extras liegen in der normalen `lazyvim.json`; die guten Defaults laden
  ohne eigenes `lua/plugins/`-Verzeichnis.
- JetBrainsMono Nerd Font 3.5.1 Regular, über eine feste Host-Route
  ausgeliefert und über DSHs Terminal-Schriftart-Einstellung gewählt.
- Standard-Extras: TypeScript/JavaScript, JSON, YAML, Markdown, Python, Docker,
  TOML, Debugger-Kern, Prettier und ESLint.
- Starter-Optionen: Umbruch mit `+++`-Markierung, Maus und Leerzeichen mit
  Zwei-Space-Einrückung (Pythons empfohlener Vier-Space-Stil ist aus).
- Agentenwerkzeuge `vim_read`, `vim_notify`, `vim_show`, `vim_edit`, `vim_exec`
  und `vim_keysend` über den RPC-Socket der Session; die Vim-Tools dürfen auch
  den Live-Config-Root ansprechen. `vim_read`, `vim_notify` und `vim_show` sind
  read-only: Das erste liest den Editorzustand, das zweite zeigt eine Vorschau
  ohne Fokuswechsel, das dritte öffnet die echte Datei in einem neuen Tab.
  `vim_edit` ändert nur den Buffer und speichert nie. `vim_exec` und
  `vim_keysend` sind read/write und können speichern, beenden, eine Shell
  ausführen oder jede Tastatureingabe fahren. `lazyvim_health` führt LazyHealth
  aus und liefert einen gefilterten Kern-/Warnungsbericht; ohne laufenden
  Editor kann `vim_show` LazyVim in einem Core-Terminal starten.
- Ein Composer-Control, das die aktuelle visuelle Auswahl als Quote über die
  öffentliche Input-Action-Fläche einfügt; es ist kein Agentenwerkzeug.

## Grenzen

Das Plugin besitzt kein Terminal-Rendering, keine Window-Holds und keinen
Reconnect-Loop. Das bleibt beim Core-Terminal. Die Editor-Werkzeuge sind auf
Session und Workspace begrenzt; Änderungen sind ungespeicherte Buffer-Änderungen,
keine stillen Dateischreibvorgänge. JetBrainsMono Nerd Font wird mitgeliefert und über DSHs globale
Terminal-Schriftart-Einstellung gewählt. LazyVims eigenes `:checkhealth` meldet
fehlende optionale Sprachwerkzeuge.

`dsh-lazygit` ist keine Abhängigkeit dieses Pakets. Die Git-Hälfte ist hier
eingebettet, und das eigenständige dsh-lazygit-Plugin ist ein eigenes Produkt.
Installation und Erststart stehen im README.


## Einstellungen und Projektinfo

Das Zahnrad in der LazyVim-Guide-Karte öffnet den LazyVim-Einstellungs-Tab:
Konfiguration als `dsh-lazyvim-config.tar.gz` exportieren/importieren (mit
Sicherung), über ein optionales Dotfiles-Repository sichern/wiederherstellen und
einen immer sichtbaren Über-Abschnitt mit Projektlinks, Hinweis zur
Nicht-Zugehörigkeit und Lizenzlinks lesen. Beim Vim-Start wird nichts angezeigt.
