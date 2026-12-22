# MISSY offline installation and recovery

Extract the entire kit. Use Python 3.10+ and run `python missy_transfer.py` from the extracted folder. The desktop interface needs Tk. No administrator access is required. Keep this kit for future repairs. Download it only from the official project.

Use Runtime for the website. Complete adds the pinned public development sources, tests, dependencies and examples. Choose a new installation folder, separate from any existing mirror. Click Install / Resume. To reuse an existing copy, choose Reuse local files and select the extracted directory containing console.html. For offline repair, select the same profile and choose Repair from USB. The USB must have the missing files for this version. Never overwrite your working mirror.

Open installed version starts the local server on port 8027. Keep this installer open. Close other servers on that port first. To start manually, use Start-MISSY.py inside the verified folder reported by the installer. Your previous installation stays under sites. The active.json pointer changes only after verification. An existing server keeps serving its original folder until restarted.

## Command line

- python missy_transfer.py install
- python missy_transfer.py install --profile complete
- python missy_transfer.py verify
- python missy_transfer.py repair --mirror "E:\MISSY" --offline
- python missy_transfer.py open

Use --home to select the same dedicated directory for all commands. Default is MISSY-Offline under your home folder. Use --profile complete when verifying or repairing Complete. Pause or Ctrl+C preserves staged progress. A blocked read may take a minute to stop. If a repair fails, rerun with the original kit. Keep free space for a second installation. The software never uploads experiments.

Each 64 KiB block is checked against the bundled index. The first source is GitHub Pages with a release query. The fallback is the exact Git commit on GitHub. Different releases cannot silently mix. Hosts ignoring Range may retransmit a prefix. Interrupted power or disk failure can require rechecking or refetching bytes. Keep independent backup copies. Hashes detect corruption and cannot reconstruct bytes without a source. The installer cannot authenticate itself if the entire kit is replaced.

For maintainers, freeze the website and manifests in a commit, then run python recovery/build_kit.py COMMIT from its checkout. Publish the kit separately from that payload. Update the download checksum and sizes on the recovery page. The indexes intentionally exclude the recovery kit to prevent circular checksums.
