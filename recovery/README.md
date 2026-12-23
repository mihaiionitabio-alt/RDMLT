# MISSY one-click offline installer — browser-native

Replaces the Python + terminal recovery kit. Nothing to install, nothing to extract.
Built against the frozen `e991c26` payload (1,838 files, 377.7 MB on disk).

## Where the files go

    RDMLT/sw.js                 <- site ROOT. Must not live under recovery/.
    RDMLT/recovery/index.html
    RDMLT/recovery/install.js
    RDMLT/recovery/export.js
    RDMLT/recovery/manifest.json
    RDMLT/recovery/StreamSaver.js  mitm.html  zip-stream.js  STREAMSAVER-LICENSE

`sw.js` has to sit at the site root: a worker under `recovery/` can only ever control
`recovery/`, so it could never serve the site offline. GitHub Pages cannot set the
`Service-Worker-Allowed` header that would otherwise permit it.

## What it does

One button. Fetches each file, checks its SHA-256, stores it in Cache Storage.
A service worker then serves the ordinary site URLs from that copy — so after
installing, `…/RDMLT/console.html` works with no connection at all. There is no
folder to choose and nothing to open afterwards.

Progress is reported in bytes, not file counts: percent, MB done of MB total,
live KB/s, time remaining, files, verified, retries, and the file in flight.

Resume is the point. Close the tab, lose the link, reboot — every byte already
fetched is kept and the next run continues from exactly where it stopped.

Transfer policy, and the reason for it:

* files <= 2 MB are fetched whole, compressed. Cheap to retry, ~33% fewer bytes.
* files >  2 MB are fetched in 1 MB ranges. A range request forces identity
  encoding so it costs more bytes, but a drop at 90% of the 28 MB document would
  otherwise discard all of it. On a constrained link, resumability wins.

`Save to a folder or USB` uses the File System Access API; `Save as one ZIP` uses
StreamSaver. Both stream to disk, so the heap stays flat — the old ZIP button
assembled the whole archive in memory, which is what risked failing at ~300 MB.

## Measured, not claimed

Headless Chrome against a throttled server with Range support, 25-file profile
including one 2.49 MB file on the ranged path.

| test | result |
| --- | --- |
| cold install | 25/25 files, 25 verified, 0 retries, 0 errors; rate and ETA both live |
| re-run when complete | 1 request total (the manifest). Nothing re-fetched |
| damaged file | verify found exactly 1; repair re-fetched only it; 25 ok / 0 bad after |
| interrupted at 1.41 MB | 24 files + 1 partial chunk retained |
| resume in a brand-new page | "resuming - 24 of 25 already here", 5 requests, 25 verified, 0 missing |
| network off | cached file served by the service worker, ok |

## Sizes

Runtime 633 files, 199.1 MB over the wire (298.4 MB on disk).
Complete 1,838 files, 254.3 MB over the wire (377.7 MB on disk).

These are compressed transfer sizes from the repo payload. The published page
quotes 313 MB / 396 MB, which are on-disk sizes taken from the local
`publish-RDMLT` tree - that tree has 52 files the repo does not, so an index
built from it will not validate against what Pages actually serves.

## Not done

The module loader is untouched. Opening one destination still queues all four
modules, and each still arrives as one unresumable request. That is the other
half of the problem and the larger one, because it affects every visit rather
than only the optional offline copy.
