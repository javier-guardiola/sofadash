!macro NSIS_HOOK_POSTINSTALL
  ; Keep silent auto-updates (/S) uninterrupted
  IfSilent _sofadash_vigem_done

  ; Skip ONLY if ViGEmBus service is active (not marked for deletion/disabled) AND ViGEmBus.sys exists
  SetRegView 64
  StrCpy $0 ""
  StrCpy $1 "0"
  StrCpy $2 "0"
  ReadRegStr $0 HKLM "SYSTEM\CurrentControlSet\Services\ViGEmBus" "ImagePath"
  ReadRegDWORD $1 HKLM "SYSTEM\CurrentControlSet\Services\ViGEmBus" "DeleteFlag"
  ReadRegDWORD $2 HKLM "SYSTEM\CurrentControlSet\Services\ViGEmBus" "Start"
  ClearErrors
  SetRegView lastused
  StrCmp $0 "" _sofadash_vigem_need 0
  IntCmp $1 1 _sofadash_vigem_need 0 0
  IntCmp $2 4 _sofadash_vigem_need 0 0
  IfFileExists "$WINDIR\Sysnative\drivers\ViGEmBus.sys" _sofadash_vigem_done 0
  IfFileExists "$WINDIR\System32\drivers\ViGEmBus.sys" _sofadash_vigem_done 0
  _sofadash_vigem_need:

  ; Locate bundled ViGEmBus installer
  StrCpy $R0 ""
  IfFileExists "$INSTDIR\drivers\ViGEmBus_1.22.0_x64_x86_arm64.exe" 0 +2
    StrCpy $R0 "$INSTDIR\drivers\ViGEmBus_1.22.0_x64_x86_arm64.exe"
  StrCmp $R0 "" 0 _sofadash_vigem_found
  IfFileExists "$INSTDIR\resources\drivers\ViGEmBus_1.22.0_x64_x86_arm64.exe" 0 _sofadash_vigem_done
    StrCpy $R0 "$INSTDIR\resources\drivers\ViGEmBus_1.22.0_x64_x86_arm64.exe"

  _sofadash_vigem_found:
  ; Select localized prompt message based on installer LCID
  StrCpy $R1 "Do you also want to install the official ViGEmBus controller driver (Nefarius)?$\r$\n$\r$\nThis optional driver lets SofaDash emulate Xbox 360 and DualShock 4 controllers directly from the Quick Menu without needing DS4Windows."
  IntCmp $LANGUAGE 1034 _sofadash_vigem_es 0 0
  IntCmp $LANGUAGE 3082 _sofadash_vigem_es 0 0
  IntCmp $LANGUAGE 1036 _sofadash_vigem_fr 0 0
  IntCmp $LANGUAGE 1031 _sofadash_vigem_de 0 0
  IntCmp $LANGUAGE 1046 _sofadash_vigem_pt 0 0
  IntCmp $LANGUAGE 1040 _sofadash_vigem_it 0 0
  Goto _sofadash_vigem_ask

  _sofadash_vigem_es:
    StrCpy $R1 "¿Quieres instalar también el driver oficial ViGEmBus (Nefarius)?$\r$\n$\r$\nEs opcional y permite emular mandos Xbox 360 y DualShock 4 directamente desde el Menú rápido de SofaDash sin usar DS4Windows."
    Goto _sofadash_vigem_ask

  _sofadash_vigem_fr:
    StrCpy $R1 "Voulez-vous également installer le pilote officiel ViGEmBus (Nefarius) ?$\r$\n$\r$\nCe pilote optionnel permet à SofaDash d'émuler des manettes Xbox 360 et DualShock 4 depuis le menu rapide sans DS4Windows."
    Goto _sofadash_vigem_ask

  _sofadash_vigem_de:
    StrCpy $R1 "Möchten Sie auch den offiziellen ViGEmBus-Treiber (Nefarius) installieren?$\r$\n$\r$\nDieser optionale Treiber ermöglicht es SofaDash, Xbox 360- und DualShock 4-Controller direkt im Schnellmenü ohne DS4Windows zu emulieren."
    Goto _sofadash_vigem_ask

  _sofadash_vigem_pt:
    StrCpy $R1 "Deseja instalar também o driver oficial ViGEmBus (Nefarius)?$\r$\n$\r$\nEste driver opcional permite que o SofaDash emule controles Xbox 360 e DualShock 4 direto pelo Menu rápido sem precisar do DS4Windows."
    Goto _sofadash_vigem_ask

  _sofadash_vigem_it:
    StrCpy $R1 "Vuoi installare anche il driver ufficiale ViGEmBus (Nefarius)?$\r$\n$\r$\nQuesto driver opzionale consente a SofaDash di emulare controller Xbox 360 e DualShock 4 dal Menu rapido senza DS4Windows."
    Goto _sofadash_vigem_ask

  _sofadash_vigem_ask:
  MessageBox MB_YESNO|MB_ICONQUESTION "$R1" /SD IDNO IDYES _sofadash_vigem_install IDNO _sofadash_vigem_done

  _sofadash_vigem_install:
  ExecShellWait "runas" "$R0" "/passive /norestart" SW_SHOWNORMAL

  _sofadash_vigem_done:

  ; Optional FakerInput driver (enables native controller input on UAC Yes/No popups)
  IfSilent _sofadash_faker_done

  ; Skip ONLY if FakerInput WUDF entry exists AND FakerInput.dll is actually present on disk
  SetRegView 64
  StrCpy $0 ""
  ReadRegStr $0 HKLM "SOFTWARE\Microsoft\Windows NT\CurrentVersion\WUDF\Services\FakerInput" "ImagePath"
  ClearErrors
  SetRegView lastused
  StrCmp $0 "" _sofadash_faker_need 0
  IfFileExists "$WINDIR\Sysnative\drivers\UMDF\FakerInput.dll" _sofadash_faker_done 0
  IfFileExists "$WINDIR\System32\drivers\UMDF\FakerInput.dll" _sofadash_faker_done 0
  _sofadash_faker_need:

  StrCpy $R0 ""
  IfFileExists "$INSTDIR\drivers\FakerInput_Setup_0.1.1_x64.msi" 0 +2
    StrCpy $R0 "$INSTDIR\drivers\FakerInput_Setup_0.1.1_x64.msi"
  StrCmp $R0 "" 0 _sofadash_faker_found
  IfFileExists "$INSTDIR\resources\drivers\FakerInput_Setup_0.1.1_x64.msi" 0 _sofadash_faker_done
    StrCpy $R0 "$INSTDIR\resources\drivers\FakerInput_Setup_0.1.1_x64.msi"

  _sofadash_faker_found:
  StrCpy $R1 "Do you also want to install the official open-source FakerInput driver (Ryochan7, MIT)?$\r$\n$\r$\nRecommended: lets SofaDash control Windows Yes/No (UAC) prompts and elevated dialogs directly with your native controller."
  IntCmp $LANGUAGE 1034 _sofadash_faker_es 0 0
  IntCmp $LANGUAGE 3082 _sofadash_faker_es 0 0
  IntCmp $LANGUAGE 1036 _sofadash_faker_fr 0 0
  IntCmp $LANGUAGE 1031 _sofadash_faker_de 0 0
  IntCmp $LANGUAGE 1046 _sofadash_faker_pt 0 0
  IntCmp $LANGUAGE 1040 _sofadash_faker_it 0 0
  Goto _sofadash_faker_ask

  _sofadash_faker_es:
    StrCpy $R1 "¿Quieres instalar también el driver oficial open-source FakerInput (Ryochan7, MIT)?$\r$\n$\r$\nRecomendado: permite pulsar Sí/No en los popups de administrador de Windows (UAC) y ventanas elevadas con tu mando nativo."
    Goto _sofadash_faker_ask

  _sofadash_faker_fr:
    StrCpy $R1 "Voulez-vous également installer le pilote open-source officiel FakerInput (Ryochan7, MIT) ?$\r$\n$\r$\nRecommandé : permet à SofaDash de contrôler les fenêtres Oui/Non (UAC) de Windows avec votre manette native."
    Goto _sofadash_faker_ask

  _sofadash_faker_de:
    StrCpy $R1 "Möchten Sie auch den offiziellen Open-Source-Treiber FakerInput (Ryochan7, MIT) installieren?$\r$\n$\r$\nEmpfohlen: ermöglicht die Steuerung von Windows Ja/Nein-Dialogen (UAC) mit Ihrem nativen Controller."
    Goto _sofadash_faker_ask

  _sofadash_faker_pt:
    StrCpy $R1 "Deseja instalar também o driver open-source oficial FakerInput (Ryochan7, MIT)?$\r$\n$\r$\nRecomendado: permite controlar os popups Sim/Não (UAC) do Windows com seu controle nativo."
    Goto _sofadash_faker_ask

  _sofadash_faker_it:
    StrCpy $R1 "Vuoi installare anche il driver open-source ufficiale FakerInput (Ryochan7, MIT)?$\r$\n$\r$\nConsigliato: consente di controllare i popup Sì/No (UAC) di Windows con il tuo controller nativo."
    Goto _sofadash_faker_ask

  _sofadash_faker_ask:
  MessageBox MB_YESNO|MB_ICONQUESTION "$R1" /SD IDNO IDYES _sofadash_faker_install IDNO _sofadash_faker_done

  _sofadash_faker_install:
  ExecShellWait "runas" "msiexec.exe" '/i "$R0" /passive /norestart' SW_SHOWNORMAL

  _sofadash_faker_done:
!macroend
