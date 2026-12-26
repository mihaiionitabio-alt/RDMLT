# MISSY P10l offline copies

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

