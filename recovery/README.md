# MISSY P10w offline copies

## Recovering a simulation

Open Status in the console. Use Save R2 backup or Save CATRINA backup to download a private JSON file for each saved run. Check your download folder. Keep the original inputs required for replay separately. An offline website ZIP includes the application only.

If a browser evicts cached application files, open Install, verify or repair from Status. Use the same address and browser profile to access the local simulation journal. If the entire origin has been removed, reconnect or start the participant ZIP first. Open Status and expand Simulation backups. Restore your own file, save any other open work and reload. Open the saved module from Status and choose Resume simulation. A backup can only be imported into an empty slot. The engine checks replay before resuming. Use a separate browser profile to keep two different saves for the same workspace.

Request persistent storage can reduce automatic eviction when the browser grants it. It cannot prevent intentional clearing of site data or disk failure. A forced stop can lose changes after the last committed checkpoint. With no remaining journal or separate backup, the simulation cannot be reconstructed.

## Checking local files

Select Runtime or Complete and choose Verify. Report (JSON) records the release, profile, UTC check time, counts, affected file sizes and expected and observed SHA-256 values. A missing file has no observed digest. Only application paths are recorded. The report is a snapshot of the check. It excludes user inputs, simulations and storage locations. After repair run Verify again for a new report. A runtime repair covers the executable website only. Select Complete to repair additional resources.

## Website installation

The full participant archive includes a browser installer and a separate local Python repair kit. See README-python-kit.md for the latter. In the console use Status to review progress and Download speed to set the slow and normal rates. Defaults are 1 and 4 KiB/s. The browser installer also supports manual verification and repair. Keep the original ZIP as a separate backup.



    RDMLT/sw.js                 <- site ROOT. Must not live under recovery/.
    RDMLT/recovery/index.html
    RDMLT/recovery/install.js
    RDMLT/recovery/export.js
    RDMLT/recovery/manifest.json
    RDMLT/recovery/StreamSaver.js  mitm.html  zip-stream.js  STREAMSAVER-LICENSE

`sw.js` has to sit at the site root: a worker under `recovery/` can only ever control
`recovery/`, so it could never serve the site offline. GitHub Pages cannot set the
`Service-Worker-Allowed` header that would otherwise permit it.

