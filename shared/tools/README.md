# Native radial console

Restore the supplied .f90 files to the corresponding workspace's fortran directory. R2 and CATRINA both include the framebuffer and UI sources. CATRINA also includes prame_scene.f90 and its matched build_wasm_modular.py, which belongs in the workspace's tools directory. The script runs the LLVM 19 default<O2> optimization pipeline on the scene renderer and records its compiler versions in build-info.json. Partial transparency continues to use the native per-pixel blend. Opaque frame regions use contiguous copies. The ABI uses a stable integer code for each destination. native_console_view returns 1 for an accepted target. R2 returns 0 while its startup checks run, -1 for an invalid target or startup failure, and -2 while an active run prevents a settings change. native_console_location returns the currently mapped view. The catalog in native-destinations.js maps these codes to English labels.

In the complete MISSY development checkout, use the workspace builds:

```sh
for product in R2 CATRINA; do
  cmake -S "workspaces/$product" -B "workspaces/$product/build/cmake-native"
  cmake --build "workspaces/$product/build/cmake-native"
  ctest --test-dir "workspaces/$product/build/cmake-native" --output-on-failure
  python3 "workspaces/$product/tools/build_wasm_modular.py"
done
```

Set LFORTRAN to the installed compiler path and use the project's Emscripten/LLVM toolchain. Copy native-engine.js and build-info.json from each workspace to its participant module directory, and copy R2's build-info.js. The browser package embeds the compiled runtime in native-engine.js.

To reproduce the menu paths from within the participant folder:

```sh
gfortran -std=f2018 -Wall -Wextra -fcheck=all shared/tools/radial_layout.f90 -o radial-layout
./radial-layout > radial-layout.js
```

The geometry generator uses double precision for polar endpoints, annular sweeps and label anchors. The single-sector ring uses a large SVG arc with a narrow break at the top. Browser scaling reuses the same geometry for the topic and destination rings.

The presentation bridge exports native_console_camera(write_mode, pose) with an integer C return code, an integer C mode passed by value, and nine contiguous double-precision C values. Mode 0 reads and mode 1 restores the active view's supported presentation fields. A return value of zero means that the view or input is unsupported. The shell saves a copy at departure under the visit identifier. Navigation never restores the Fortran acquisition model from this buffer.

Four-sector topic labels use separate anchors in the generated geometry to make room for horizontal task questions. Selecting a module with a single topic keeps the middle band as a label and makes the outer destinations directly selectable.

Each product subdirectory also contains its corresponding `r2_framebuffer.f90`. Copy both Fortran modules into the selected workspace’s `fortran` directory before rebuilding. Opaque rectangles use clipped contiguous row fills. Translucent rectangles retain per-pixel blending. The review toolkit includes `native/test-rectangle-equivalence.f90` for checking both paths against the reference renderer.
