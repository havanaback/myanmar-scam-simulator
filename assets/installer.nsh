!macro customInstall
  IfFileExists "$EXEDIR\LocalAI\manifests-v2\ollama.com\library\qwen3\4b" 0 doneModelPath
  FileOpen $0 "$INSTDIR\resources\model-path.txt" w
  FileWriteUTF16LE $0 "$EXEDIR\LocalAI"
  FileClose $0
  doneModelPath:
!macroend
