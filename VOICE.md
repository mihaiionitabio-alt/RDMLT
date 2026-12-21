# MISSY voice controls

Choose **Mic** and allow microphone access on localhost. Use one complete phrase, such as **Computer status report** in MISSY R2 F90 or **Missy check the controls** in MISSY. A wake word alone does nothing. English recognition uses the bundled local model.

While the application speaks, **Mic paused** means that audio is being discarded. Wait until **Mic on** returns before giving another command. The microphone stays enabled and resumes after playback and a short quiet interval. To release it, click the microphone again or leave the active workspace. No microphone recordings are saved.

**Escape** and **Stop** interrupt speech. They do not stop a virtual instrument run. Voice interruption is disabled during playback to prevent replies from triggering commands. R2 help and unknown commands use visual feedback instead of reading command examples aloud.

The level meter shows relative input during listening. Dynamic spoken answers require an installed local English voice. The bundled English model is for recognition.
