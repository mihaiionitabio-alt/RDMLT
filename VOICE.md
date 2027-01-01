# Voice controls · OI15.54-P10as

Open **Commands** for shortcuts you can click or say. The first row contains navigation actions. The next four buttons switch workspaces. The larger text names a page and the smaller text gives its spoken phrase. For single-line buttons, say the label. Use the search field to narrow long page lists.

- **Open analysis** goes to Load files in MISSY.
- **Open qualification** opens equipment qualification without loading demos.
- **Open instrument** returns to the R2 instrument home.
- **Open workbench** switches to the CATRINA workbench.

**What else can I say?** explains commands for the current workspace. Expand **Zoom, movement and voice controls** for magnification, panning, command tones and speech filtering. In MISSY, the footer also shows status, memory and render timing as space permits. Details opens diagnostics, **?** opens Ask MISSY and Audio opens the sound settings.

## Shared phrases

- **Workspace** — Where am I, Workspace status, Open menu, Open settings, Open alerts, Go back.
- **View** — Zoom in, Zoom out, Fit page, Move left, Move right, Move up, Move down.
- **Data** — Status report, Check the controls, Show results, Show graphs.
- **Voice** — Voice help, Stop speaking, Stop listening.

Say one command at a time. View commands use the visible toolbar. Data commands depend on the current run and workspace. R2 opens the fluorescence view and CATRINA uses its workbench curves. A simulation must have a run to show run data. Open dialogs suspend listening. Close them with the on-screen controls or Escape.

Open **Commands** beside **Stop**, or press F1 or **?**, to see examples for the active workspace. Use **Listen once** to say a single command without a name. Wait for **Listening** before speaking. This mode times out after 15 seconds of waiting once the audio input is prepared. The browser releases the microphone after the response is dispatched, the confirmation ends or the request times out.

**Mic** starts continuous listening. Wait for **Mic on**, then say **Missy** or **Computer** and the command in the same phrase. A name alone does nothing. **Missy voice help** opens the command examples. **Missy stop listening** or another click on the microphone releases it.

- MISSY analysis supports **Missy status report**, **Missy check the controls** and **Missy compare**. Answer a clarification with **Missy yes** or **Missy cancel** within 30 seconds in the same context. In single-command mode choose Listen once again to answer.
- MISSY IXO IQ supports **Missy show the plate map**, **Missy well A one** and **Missy next chart** when applicable. Out-of-range numbered charts leave the current view intact.
- MISSY R2 F90 supports **Missy status report**, **Missy show live run**, **Missy start run** and **Missy stop run**.
- MISSY CATRINA supports **Missy status report** and, in its workbench, **Missy show the plate map**. In an available curves view use **Missy show markers** or **Missy hide markers** for Cq marks.

## Review a simulation command

Starting or ending a simulated run by voice requires a separate button action. Read the proposed operation and target. Confirm with the labeled button or choose Cancel. Escape cancels the request. Speech cannot confirm it. A changed target or a 15-second confirmation timeout invalidates the pending request. Use the existing manual controls whenever preferred.

## Speech and privacy

**Stop** silences speech. It does not stop a simulation. Escape can also close the current dialog or leave a scenario. When **Mic paused** appears, incoming audio is ignored. Wait until listening resumes. The microphone cannot interrupt narration during this pause. Use the Stop button.

Serve the site over localhost or HTTPS and allow microphone access. Recognition uses the bundled English model in the browser, downloaded and verified automatically after the page loads. The recognizer starts on first use, which can add a few seconds. Wait for Listening before speaking. The console starts the engine script and audio processor downloads on page load. The larger English model starts automatically after 1.5 seconds of quiet navigation. Selecting Mic or Listen once starts a queued model immediately. Background preparation waits up to one minute if a menu remains open or a workspace stalls. The separate offline copy waits for voice preparation and keeps its own speed limit. On a first visit the voice engine, English model and capture processor total about 48.4 MB. They do not require a complete offline installation. Only Mic or Listen once requests microphone access. Open Commands to see readiness. If the connection fails, reconnect or select Mic to retry. The site does not store microphone recordings. Command feedback may contain local workspace details. Spoken replies depend on available audio clips and speech services. Manual controls remain available without speech. The recognizer focuses on shared and active workspace commands. Names and unusual wording can be missed. Exact recognition depends on the voice and environment. If the software misunderstands you, cancel and repeat a single command, or use the controls.


## Browser support and audio checks


If the microphone is unavailable, check the selected input and browser permission. Use localhost or HTTPS. The Windows WebKit test browser lacks the Web Audio capture interface required by the English model. The same workspace controls remain accessible manually.

Wait for the listening indicator before speaking. If the wake word is missed, try “Computer” or choose Listen once and omit the wake word. The default echo cancellation can suppress speech from the same computer's speakers.

## Local listening and recovery

Open the address printed by `python Start-MISSY.py` from the extracted website folder. Opening the HTML file directly can prevent Chrome from loading the speech model.

- **Cancel** ends setup while waiting for permission or the English model. If permission is still pending after 15 seconds, the app ends its request. The browser may still show its own question. A late audio stream is released.
- **Stop** interrupts speech. **Stop listening** closes the microphone.
- If the wake word is missed, choose **Listen once** and repeat just the command when Listening appears. The fallback never executes a guessed phrase.
- Give one instruction at a time. In Analysis, use a complete command or a numbered control. Switching workspaces cancels unanswered comparison prompts.
- In CATRINA, **All samples** changes only sample visibility. **All genes** separately clears the gene filter.

## Command tones

When listening, a short tone marks a recognized “Missy” or “Computer”. Say the name and command together. A wake word alone runs nothing. In Listen once, the name is optional.

A rising pair acknowledges a recognized shared command. A falling pair signals a blocked or unclear request. Workspace commands can also use their own spoken replies or cues. The visible result tells you what happened. A tone never authorizes a simulation. Start and stop still require on-screen confirmation. Use Commands → Command tones to mute this feedback separately from narration.

## Speech filter

Commands > Speech filter is on by default. It checks for speech locally while the microphone is active. It keeps up to 300 ms of preceding input in memory so short words can reach the recognizer. Listening still requires a microphone action. Turning off the filter restores continuous input to the recognizer. Try this if your voice is missed in a quiet room. The choice is saved for this browser.

The filter uses the bundled WebRTC detector. If the detector cannot start, standard recognition remains available. It cannot identify the speaker or guarantee rejection of background speech. The command rules, wake words and manual confirmations still apply.

## Voice download

Select Mic or Listen once during preparation to see download progress, current rate and estimated download time remaining. Commands also shows progress. The percentage counts decoded file bytes. Download time excludes final verification and engine startup. A stalled transfer temporarily hides the estimate. The browser and network determine actual speed.

Cancel ends the microphone request and leaves the voice download running. If preparation takes longer than 85 seconds after a click, the microphone request expires. Progress remains visible until dismissed or finished. Select Mic again when ready. A single shared transfer serves the four console workspaces.
